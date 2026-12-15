// Rust driver: perf-carve-rs-<head|base> <head|base> <corpus dir> <lint-rules.json>
// Each binary links one engine version. The feature `base-api-01`
// selects the 0.1 API for the base; `head-format-options` / `base-format-options` select the
// `FormatOptions` argument of `Carve::format` (carve-rs after 0.2.0) over `WriteOptions`;
// `head-rule-setting` / `base-rule-setting` select typed `LintOptions::rules` values (`RuleSetting`)
// over strings; `head-render-diff` / `base-render-diff` add the diff op where the crate has `render_diff`;
// `head-split-options` / `base-split-options` select `ParseOptions` and `RenderOptions` (carve-rs after
// 0.2.0) over the single `Options`; `head-include-answer` / `base-include-answer` select `IncludeAnswer`
// over a `(bytes, id)` tuple as the include resolver's answer;
// `head-typed-standard` / `base-typed-standard` select typed standard extension names.
// JSON lines {op,file,reps,warm} in, {ns:[...]} or {err} out.
use std::collections::HashMap;
use std::ffi::{c_void, CString};
use std::io::{BufRead, Write};
use std::sync::{Arc, Mutex};
use std::time::Instant;

type Op = Box<dyn Fn(&str) -> Result<(), String>>;
type Reader = Arc<dyn Fn(&str) -> Result<String, ()> + Send + Sync>;

#[link(name = "dl")]
extern "C" {
    fn dlopen(path: *const i8, flags: i32) -> *mut c_void;
    fn dlsym(handle: *mut c_void, name: *const i8) -> *mut c_void;
}

struct NativeCounter {
    _handle: *mut c_void,
    begin: unsafe extern "C" fn(),
    end: unsafe extern "C" fn() -> u64,
}

impl NativeCounter {
    fn open() -> Option<Self> {
        let path = CString::new(std::env::var("PERF_COUNT_SO").ok()?).ok()?;
        let handle = unsafe { dlopen(path.as_ptr(), 2) };
        assert!(!handle.is_null(), "cannot load instruction counter");
        let symbol = |name| unsafe { dlsym(handle, name) };
        let begin = symbol(c"count_begin".as_ptr());
        let end = symbol(c"count_end".as_ptr());
        assert!(!begin.is_null() && !end.is_null(), "counter symbols missing");
        Some(Self { _handle: handle, begin: unsafe { std::mem::transmute(begin) }, end: unsafe { std::mem::transmute(end) } })
    }
}

const STANDARD: [&str; 11] = ["carve.cite", "carve.codeGroup", "carve.details", "carve.fencedRender.mermaid",
    "carve.imgFence.image", "carve.imgFence.img", "carve.mathBlock", "carve.spoiler", "carve.spoilerBlock",
    "carve.tabs", "carve.wiki"];

macro_rules! ops_02 {
    ($c:ident, $opts:ident, $read:expr, $rules:expr, $fmt:ident, $on:expr, $standard:expr) => {{
        use $c::api;
        let mut ops: HashMap<&'static str, Op> = HashMap::new();
        let o = <$opts::Parse>::default();
        ops.insert("parse", Box::new(move |s| api::parse(s, &o).map(drop).map_err(|e| format!("{e:?}"))));
        let o = <$opts::Render>::default();
        ops.insert("render", Box::new(move |s| api::render(s, &o).map(drop).map_err(|e| format!("{e:?}"))));
        let mut host = api::Carve::new();
        for n in STANDARD {
            if let Err(e) = host.enable_standard($standard(n), n != "carve.cite") {
                eprintln!("enable {n}: {e:?}");
            }
        }
        let o = <$opts::Render>::default();
        ops.insert("ext", Box::new(move |s| host.render(s, &o).map(drop).map_err(|e| format!("{e:?}"))));
        let lo = api::LintOptions::default();
        ops.insert("lint", Box::new(move |s| api::lint(s, &lo).map(drop).map_err(|e| format!("{e:?}"))));
        let w = api::$fmt::default();
        let fhost = api::Carve::new();
        ops.insert("fmt", Box::new(move |s| fhost.format(s, &w).map(drop).map_err(|e| format!("{e:?}"))));
        // fix: carve-rs has no library fix API; the CLI's apply_fixes is one lint pass with every
        // fixable rule on when nothing needs fixing, which is the case on the generated shapes.
        // The rule list is the head checkout's; a rule the crate does not know (base) is left out.
        let mut fo = api::LintOptions::default();
        for r in $rules["rules"].as_array().into_iter().flatten() {
            if r.get("fix").is_some() {
                let id: String = r["id"].as_str().unwrap().into();
                let mut one = api::LintOptions::default();
                one.rules.insert(id.clone(), $on);
                if api::lint("", &one).is_ok() {
                    fo.rules.insert(id, $on);
                }
            }
        }
        ops.insert("fix", Box::new(move |s| api::lint(s, &fo).map(drop).map_err(|e| format!("{e:?}"))));
        // Each driver links one crate. Published 0.2.2 exposes only target-specific options.
        #[cfg(any(feature = "head-html-import", feature = "base-html-import"))]
        let io = api::HtmlImportOptions::default();
        #[cfg(not(any(feature = "head-html-import", feature = "base-html-import")))]
        let io = api::ImportOptions::default();
        ops.insert("import", Box::new(move |s| api::import_document(s, &io).map(drop).map_err(|e| format!("{e:?}"))));
        let r2: Reader = $read;
        let resolver: api::Resolver = Arc::new(move |req: &api::Request<'_>| {
            r2(req.path).map(|t| $opts::answer(t.into_bytes(), req.path.to_string())).map_err(|_| api::Cause::NotFound)
        });
        let mut inc = api::Includes::new(resolver);
        inc.file = Some("entry.crv".into());
        let mut io2 = <$opts::Render>::default();
        io2.includes = Some(inc);
        ops.insert("include", Box::new(move |s| api::render(s, &io2).map(drop).map_err(|e| format!("{e:?}"))));
        ops
    }};
}

// renderDiff of the two halves of a diff/<doc>.crv pair, each parsed in the call (carve-rs after 0.2.0).
#[allow(unused_macros)]
macro_rules! diff_op {
    ($c:ident, $opts:ident) => {{
        use $c::api;
        let po = <$opts::Parse>::default();
        let ro = <$opts::Render>::default();
        let op: Op = Box::new(move |s| {
            let (before, after) = s.split_once('\0').ok_or("not a diff pair")?;
            let before = api::parse(before, &po).map_err(|e| format!("{e:?}"))?;
            let after = api::parse(after, &po).map_err(|e| format!("{e:?}"))?;
            api::render_diff(&before, &after, &ro).map(drop).map_err(|e| format!("{e:?}"))
        });
        op
    }};
}

#[cfg(all(feature = "head-driver", feature = "head-split-options"))]
mod head_opts {
    pub use super::head_answer::answer;
    pub type Parse = head::api::ParseOptions;
    pub type Render = head::api::RenderOptions;
}

#[cfg(all(feature = "head-driver", not(feature = "head-split-options")))]
mod head_opts {
    pub use super::head_answer::answer;
    pub type Parse = head::api::Options;
    pub type Render = head::api::Options;
}

#[cfg(all(feature = "head-driver", feature = "head-include-answer"))]
mod head_answer {
    pub fn answer(text: Vec<u8>, id: String) -> head::api::IncludeAnswer {
        head::api::IncludeAnswer::new(text, id)
    }
}

#[cfg(all(feature = "head-driver", not(feature = "head-include-answer")))]
mod head_answer {
    pub fn answer(text: Vec<u8>, id: String) -> (Vec<u8>, String) {
        (text, id)
    }
}

#[cfg(all(feature = "base-driver", not(feature = "base-api-01"), feature = "base-split-options"))]
mod base_opts {
    pub use super::base_answer::answer;
    pub type Parse = base::api::ParseOptions;
    pub type Render = base::api::RenderOptions;
}

#[cfg(all(feature = "base-driver", not(feature = "base-api-01"), not(feature = "base-split-options")))]
mod base_opts {
    pub use super::base_answer::answer;
    pub type Parse = base::api::Options;
    pub type Render = base::api::Options;
}

#[cfg(all(feature = "base-driver", not(feature = "base-api-01"), feature = "base-include-answer"))]
mod base_answer {
    pub fn answer(text: Vec<u8>, id: String) -> base::api::IncludeAnswer {
        base::api::IncludeAnswer::new(text, id)
    }
}

#[cfg(all(feature = "base-driver", not(feature = "base-api-01"), not(feature = "base-include-answer")))]
mod base_answer {
    pub fn answer(text: Vec<u8>, id: String) -> (Vec<u8>, String) {
        (text, id)
    }
}

#[cfg(all(feature = "head-driver", feature = "head-rule-setting"))]
fn head_on() -> head::api::RuleSetting {
    head::api::RuleSetting::On
}

#[cfg(all(feature = "head-driver", feature = "head-typed-standard"))]
fn head_standard(name: &str) -> head::api::StandardExtension {
    name.parse().unwrap_or_else(|e| panic!("unknown standard extension {name}: {e:?}"))
}

#[cfg(all(feature = "head-driver", not(feature = "head-typed-standard")))]
fn head_standard(name: &str) -> &str {
    name
}

#[cfg(all(feature = "base-driver", not(feature = "base-api-01"), feature = "base-typed-standard"))]
fn base_standard(name: &str) -> base::api::StandardExtension {
    name.parse().unwrap_or_else(|e| panic!("unknown standard extension {name}: {e:?}"))
}

#[cfg(all(feature = "base-driver", not(feature = "base-api-01"), not(feature = "base-typed-standard")))]
fn base_standard(name: &str) -> &str {
    name
}

#[cfg(all(feature = "head-driver", not(feature = "head-rule-setting")))]
fn head_on() -> String {
    "on".into()
}

#[cfg(all(feature = "base-driver", not(feature = "base-api-01"), feature = "base-rule-setting"))]
fn base_on() -> base::api::RuleSetting {
    base::api::RuleSetting::On
}

#[cfg(all(feature = "base-driver", not(feature = "base-api-01"), not(feature = "base-rule-setting")))]
fn base_on() -> String {
    "on".into()
}

#[cfg(all(feature = "base-driver", feature = "base-api-01"))]
fn base_ops(_read: Reader, _rules: &serde_json::Value) -> HashMap<&'static str, Op> {
    let mut ops: HashMap<&'static str, Op> = HashMap::new();
    ops.insert("parse", Box::new(|s| { let _ = base::parse(s); Ok(()) }));
    ops.insert("render", Box::new(|s| { let _ = base::to_html(s); Ok(()) }));
    ops.insert("lint", Box::new(|s| { let _ = base::lint_carve(s); Ok(()) }));
    ops.insert("fmt", Box::new(|s| { let _ = base::to_carve(s); Ok(()) }));
    let ho = base::HtmlImportOptions::default();
    ops.insert("import", Box::new(move |s| { let _ = base::html_to_carve(s, &ho); Ok(()) }));
    ops
}

#[cfg(all(feature = "base-driver", not(feature = "base-api-01"), feature = "base-format-options"))]
fn base_ops(read: Reader, rules: &serde_json::Value) -> HashMap<&'static str, Op> {
    ops_02!(base, base_opts, read, rules, FormatOptions, base_on(), base_standard)
}

#[cfg(all(feature = "base-driver", not(feature = "base-api-01"), not(feature = "base-format-options")))]
fn base_ops(read: Reader, rules: &serde_json::Value) -> HashMap<&'static str, Op> {
    ops_02!(base, base_opts, read, rules, WriteOptions, base_on(), base_standard)
}

#[cfg(all(feature = "head-driver", feature = "head-format-options"))]
fn head_ops(read: Reader, rules: &serde_json::Value) -> HashMap<&'static str, Op> {
    ops_02!(head, head_opts, read, rules, FormatOptions, head_on(), head_standard)
}

#[cfg(all(feature = "head-driver", not(feature = "head-format-options")))]
fn head_ops(read: Reader, rules: &serde_json::Value) -> HashMap<&'static str, Op> {
    ops_02!(head, head_opts, read, rules, WriteOptions, head_on(), head_standard)
}

fn wait_mark<R: BufRead>(lines: &mut std::io::Lines<R>, mark: &str) {
    loop {
        match lines.next().expect("control EOF").expect("control input").as_str() {
            "P" => continue,
            got if got == mark => return,
            got => panic!("expected {mark}, got {got}"),
        }
    }
}

fn main() {
    let args: Vec<String> = std::env::args().collect();
    let (which, corpus, rules_path) = (args[1].clone(), args[2].clone(), args[3].clone());
    let cache: Arc<Mutex<HashMap<String, String>>> = Arc::default();
    let read: Reader = Arc::new(move |f: &str| {
        let mut c = cache.lock().unwrap();
        if let Some(s) = c.get(f) {
            return Ok(s.clone());
        }
        let s = std::fs::read_to_string(format!("{corpus}/{f}")).map_err(|_| ())?;
        c.insert(f.into(), s.clone());
        Ok(s)
    });
    let rules: serde_json::Value = serde_json::from_str(&std::fs::read_to_string(&rules_path).unwrap()).unwrap();
    #[allow(unused_mut)]
    #[cfg(feature = "head-driver")]
    let mut ops = { assert_eq!(which, "head"); head_ops(read.clone(), &rules) };
    #[allow(unused_mut)]
    #[cfg(feature = "base-driver")]
    let mut ops = { assert_eq!(which, "base"); base_ops(read.clone(), &rules) };
    #[cfg(all(feature = "head-driver", feature = "head-render-diff"))]
    if which == "head" {
        ops.insert("diff", diff_op!(head, head_opts));
    }
    #[cfg(all(feature = "base-driver", not(feature = "base-api-01"), feature = "base-render-diff"))]
    if which == "base" {
        ops.insert("diff", diff_op!(base, base_opts));
    }
    let native = NativeCounter::open();
    let stdin = std::io::stdin();
    let mut out = std::io::stdout();
    let mut lines = stdin.lock().lines();
    while let Some(line) = lines.next() {
        let line = line.unwrap();
        let req: serde_json::Value = serde_json::from_str(&line).unwrap();
        let op = req["op"].as_str().unwrap();
        let reps = req["reps"].as_u64().unwrap();
        let warm = req["warm"].as_u64().unwrap_or(0);
        let measure = req["measure"].as_bool().unwrap_or(false);
        let reply = match (ops.get(op), read(req["file"].as_str().unwrap())) {
            (None, _) => serde_json::json!({ "err": "unsupported" }),
            (_, Err(())) => serde_json::json!({ "err": "unreadable" }),
            (Some(f), Ok(s)) => {
                let pre = std::panic::catch_unwind(std::panic::AssertUnwindSafe(|| -> Result<(), String> {
                    for _ in 0..warm { f(&s)?; }
                    Ok(())
                }));
                match pre {
                    Ok(Ok(())) => {
                        if measure { writeln!(out, "READY").unwrap(); out.flush().unwrap(); wait_mark(&mut lines, "G"); }
                        if measure { unsafe { (native.as_ref().expect("instruction counter missing").begin)() } }
                        let done = std::panic::catch_unwind(std::panic::AssertUnwindSafe(|| -> Result<Vec<u64>, String> {
                            (0..reps).map(|_| { let t = Instant::now(); f(&s)?; Ok(t.elapsed().as_nanos() as u64) }).collect()
                        }));
                        let instructions = if measure { unsafe { (native.as_ref().unwrap().end)() } } else { 0 };
                        if measure { writeln!(out, "DONE").unwrap(); out.flush().unwrap(); wait_mark(&mut lines, "R"); }
                        match done {
                            Ok(Ok(ns)) => serde_json::json!({ "ns": ns, "instructions": instructions }),
                            Ok(Err(e)) => serde_json::json!({ "err": e.chars().take(200).collect::<String>() }),
                            Err(_) => serde_json::json!({ "err": "panic" }),
                        }
                    }
                    Ok(Err(e)) => serde_json::json!({ "err": e.chars().take(200).collect::<String>() }),
                    Err(_) => serde_json::json!({ "err": "panic" }),
                }
            }
        };
        writeln!(out, "{reply}").unwrap();
        out.flush().unwrap();
    }
}
