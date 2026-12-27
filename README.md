# carve-bench: Carve 0.2 and Carve 0.1

This branch measures the three Carve 0.2 engines against their Carve 0.1 engines and against the
peers of their own language. The parse and HTML measures use the normal path: parse the source to
the full tree, then render HTML from that tree. The harness also measures each Carve version's
default one-call API with its shortcuts enabled.

The numbers below are from a laptop with a desktop session open and no other jobs running (load
average 2 to 4 on 16 threads, given with the results).

## What is measured

| Language | Carve 0.2 | Carve 0.1, tree route | Peers (default configuration) |
|---|---|---|---|
| JavaScript | `parse(src)` and `render(src)` of the carve-js package build (`dist/index.js`) | `resolve(parse(src))`, and `renderHtml(resolve(parse(src, { positions })))` | markdown-it, commonmark.js, djot.js |
| Rust | `carve::parse_resolved_in` (the arena tree the renderer works on) and `carve::render` | `carve::parse`, and `carve::render_html(&carve::parse(src))` of the 0.1 crate | pulldown-cmark, comrak, jotdown |
| PHP | `Carve::parse` and `Carve::render` | `CarveConverter::parse`, and `render(parse(src))` | league/commonmark (GFM converter), php-collective/djot (`parse`, then `render`) |

Two tree-route measures per engine and document: **parse to tree** (source to the tree the engine renders
from) and **parse plus HTML**. Each is given in microseconds per document and in MB/s of the
engine's own input (1 MB = 10^6 bytes). The tables here show MB/s from the median; every median
and minimum in microseconds is in [`results/RESULTS.md`](results/RESULTS.md), every sample in the
JSON files next to it. A third measure compares the Carve 0.2 and 0.1 default calls.

Documents (see [`documents/SOURCE.md`](documents/SOURCE.md)): the four document triples of carve-js
`next2`, each in Carve (`.crv`), Markdown (`.md`) and Djot (`.dj`) with the same content, and a
`1mb` document built from their concatenation. Each engine reads its own language.

## Not like for like: what each engine builds

The peers do not all do the same job, and the fastest ones do the least. Read every comparison with
this table next to it.

| Engine | What "parse" gives | Tree? |
|---|---|---|
| Carve 0.2, Carve 0.1 | a typed document tree with a source span on every block and inline node, then a resolve step (references, heading ids, footnote and caption numbers, sections) | yes |
| commonmark.js | a node tree | yes |
| djot.js | a node tree | yes |
| comrak | a node tree in an arena | yes |
| league/commonmark | a node tree | yes |
| php-collective/djot | a node tree | yes |
| markdown-it | a flat list of tokens; inline content hangs below block tokens | **no tree** |
| pulldown-cmark | a stream of events, pulled by the renderer | **no tree** |
| jotdown | a stream of events, pulled by the renderer | **no tree** |

What follows from it:

- **pulldown-cmark and jotdown are a different kind of program.** They never hold the document.
  Their HTML is written while the source is read, which is what the fast paths of Carve 0.1 did and
  what the default-call measure allows for Carve. Their "parse to tree" number here is the event stream
  collected into a list, so that there is a number at all. Part of their lead over Carve 0.2 in Rust
  (pulldown-cmark 3.7x to 5.8x, jotdown 1.5x to 2.3x) is the tree they do not build; this benchmark cannot say how large that part is. No tree
  also means no formatter, no linter with positions, no round trip and nothing for other tools to
  work on. They are in the tables as a ceiling, marked "(no tree)".
- **The like-for-like peers are the ones with a tree:** commonmark.js and djot.js in JavaScript,
  comrak in Rust, league/commonmark and php-collective/djot in PHP.
- **Even those do less per node.** Carve 0.2 keeps a source span on every node, inline nodes
  included, keeps the facts a writer needs to give the source back, and runs a resolve step before
  it renders. The CommonMark engines also read a smaller language in their default configuration
  (no attributes, no footnotes, no captions or cross-references; tables only where the engine has
  them on). This benchmark does not try to equalize that; it says so here instead.

## Tree-route measure

- **JavaScript.** `carveToHtml` first tries `tryFastHtml`, then `tryFastAstDocument` and an internal
  HTML-only parse. The benchmark calls the public `parse`, `resolve` and `renderHtml` instead, none
  of which reaches those functions. For the HTML measure, positions are on only when the source
  holds an image, the rule `carveToHtml` itself applies; the parse measure uses the default
  (positions on), as Carve 0.2's `parse` does.
- **Rust.** `carve::to_html` first tries `try_layout_html`. The benchmark calls `carve::parse` and
  then `carve::render_html(&doc)`, which takes only the tree and has no source to lay out from.
- **PHP.** `CarveConverter::convert` first tries the borrowed HTML layout and hands the source to
  the renderer. The benchmark calls `parse` and then `render($document)`; `render` alone has no
  source, so the renderer takes its tree route.

Carve 0.2 can render some inputs without building a tree. The 0.2.2 harness uses
`render(src, {})` in JavaScript to skip `denseListHtml` and `fastCoreHtml`. PHP uses
`Carve::render(Carve::parse($src))` because even explicit default options can take a shortcut.
The default calls are `render(src)` and `Carve::render($src)`, respectively.

The published 0.2.0 measurements used `toHtml($src, ['extensions' => []])` in PHP to bypass
shortcuts. Without that, `commonmark-core` measured 2.4x (JavaScript) and 13x to
15x (PHP) faster for parse plus HTML than for parse alone. carve-rs has a `fast_plain` route in
`carve::render`; it declines all five documents, so the Rust harness is unchanged.

Each harness proves the route on the input `# Title\n\nHello *world*.\n`, which the JavaScript and
PHP fast paths serve (checked through their internal planners): it parses, edits the first text
node of the tree, renders again, and records that the edit shows in the HTML and that the unedited
HTML equals the engine's one-call output. The records are the `route` fields of the result files.

## Results

<!-- results:start -->

Measured 2026-12-05T00:27:38.471Z to 2026-12-05T00:37:48.675Z on AMD Ryzen 9 PRO 7940HS w/ Radeon 780M Graphics (16 threads), Linux 7.0.0-42-generic. v22.22.2, PHP 8.5.13, rustc 1.97.1 (8bab26f4f 2026-07-14). Harness commit `419d626734a7e015fe7b276ef6de6675a242a216`. Engine commits: carve-js `fc8cca6d3563d386087542dac097d4b1c020b2cc`, carve-rs `74f3af6b1b4a228555e52029e556a1579d557c59`, carve-php `fb0f83e82be9c780810c3625022c67361e889140`, carve-js-0.1 `794d96425355a309765c5ca254ee4f19b6bacfca`, carve-rs-0.1 `0a56283f1e745643bc78cdd6fb11ac7344fb88c7`, carve-php-0.1 `540daa81c1afb562cd5980c89f9cddf53bfb4fb8`, djot.js-main `fd0c3af998bc33dd2ba25f63186c556ba902cdc6`. Load average at start 6.43, 5.29, 4.33, at end 3.25, 4.12, 4.27.

### Parse plus HTML, normal path

| JavaScript: parse plus HTML, MB/s | commonmark-core | prose | lists-tables | reference-heavy | 1mb |
|---|--:|--:|--:|--:|--:|
| Carve 0.2 | 13.7 | 32.6 | 20.1 | 23.6 | 13.4 |
| Carve 0.1 | 0.6 | 7.3 | 2.0 | 1.9 | 1.1 |
| markdown-it (token list) | 7.0 | 17.9 | 11.3 | 14.0 | 7.9 |
| commonmark.js | 15.8 | 44.8 | 36.0 | 32.0 | 11.2 |
| djot.js | 5.8 | 21.7 | 12.0 | 16.9 | 7.6 |
| djot.js main (unreleased) | 13.2 | 41.1 | 20.8 | 31.0 | 13.0 |

| Rust: parse plus HTML, MB/s | commonmark-core | prose | lists-tables | reference-heavy | 1mb |
|---|--:|--:|--:|--:|--:|
| Carve 0.2 | 38.2 | 85.7 | 64.9 | 63.2 | 30.8 |
| Carve 0.1 | 8.4 | 34.9 | 30.2 | 9.2 | 2.6 |
| pulldown-cmark (no tree) | 132.4 | 275.1 | 232.9 | 209.6 | 161.6 |
| comrak | 57.8 | 129.7 | 107.1 | 103.8 | 47.4 |
| comrak + extensions | 48.4 | 106.5 | 82.0 | 77.3 | 35.5 |
| jotdown (no tree) | 51.7 | 115.6 | 87.8 | 102.0 | 67.7 |

| PHP, JIT off: parse plus HTML, MB/s | commonmark-core | prose | lists-tables | reference-heavy | 1mb |
|---|--:|--:|--:|--:|--:|
| Carve 0.2 | 2.1 | 6.1 | 4.4 | 5.6 | 2.4 |
| Carve 0.1 | 0.3 | 3.3 | 1.1 | 1.5 | 0.4 |
| league/commonmark GFM | 1.2 | 3.2 | 2.2 | 3.2 | 1.7 |
| php-collective/djot | 2.3 | 5.9 | 3.8 | 5.5 | 2.3 |

| PHP, opcache.jit=tracing: parse plus HTML, MB/s | commonmark-core | prose | lists-tables | reference-heavy | 1mb |
|---|--:|--:|--:|--:|--:|
| Carve 0.2 | 3.1 | 10.6 | 6.3 | 8.5 | 2.9 |
| Carve 0.1 | 0.3 | 3.5 | 1.2 | 1.8 | 0.5 |
| league/commonmark GFM | 1.2 | 3.7 | 2.4 | 3.3 | 1.7 |
| php-collective/djot | 2.2 | 6.0 | 3.8 | 5.1 | 2.3 |

### Parse to tree

| JavaScript: parse to tree, MB/s | commonmark-core | prose | lists-tables | reference-heavy | 1mb |
|---|--:|--:|--:|--:|--:|
| Carve 0.2 | 13.1 | 32.9 | 19.4 | 23.1 | 14.1 |
| Carve 0.1 | 0.6 | 7.9 | 1.6 | 2.2 | 1.3 |
| markdown-it (token list) | 8.0 | 18.7 | 12.1 | 14.9 | 7.9 |
| commonmark.js | 25.3 | 64.8 | 49.4 | 47.8 | 18.4 |
| djot.js | 7.3 | 26.1 | 13.2 | 20.3 | 9.1 |
| djot.js main (unreleased) | 17.6 | 51.9 | 28.4 | 42.5 | 17.6 |

| Rust: parse to tree, MB/s | commonmark-core | prose | lists-tables | reference-heavy | 1mb |
|---|--:|--:|--:|--:|--:|
| Carve 0.2 | 51.5 | 100.5 | 88.9 | 93.5 | 46.8 |
| Carve 0.2, no resolve | 64.1 | 121.1 | 109.1 | 123.7 | 76.0 |
| Carve 0.1 | 9.6 | 42.2 | 39.8 | 11.3 | 3.4 |
| pulldown-cmark (no tree) | 131.5 | 301.7 | 259.6 | 241.8 | 161.5 |
| comrak | 74.5 | 167.9 | 136.7 | 126.9 | 84.8 |
| comrak + extensions | 65.3 | 145.5 | 107.6 | 103.6 | 46.5 |
| jotdown (no tree) | 58.2 | 133.6 | 99.3 | 124.8 | 72.1 |

| PHP, JIT off: parse to tree, MB/s | commonmark-core | prose | lists-tables | reference-heavy | 1mb |
|---|--:|--:|--:|--:|--:|
| Carve 0.2 | 2.4 | 7.3 | 5.7 | 7.7 | 3.7 |
| Carve 0.1 | 0.4 | 5.3 | 1.4 | 2.0 | 0.6 |
| league/commonmark GFM | 1.4 | 4.2 | 2.6 | 3.8 | 2.1 |
| php-collective/djot | 2.8 | 7.7 | 4.9 | 6.4 | 3.9 |

| PHP, opcache.jit=tracing: parse to tree, MB/s | commonmark-core | prose | lists-tables | reference-heavy | 1mb |
|---|--:|--:|--:|--:|--:|
| Carve 0.2 | 3.5 | 14.1 | 8.3 | 11.4 | 4.9 |
| Carve 0.1 | 0.4 | 6.4 | 1.7 | 2.5 | 0.7 |
| league/commonmark GFM | 1.4 | 4.3 | 2.9 | 3.8 | 2.1 |
| php-collective/djot | 2.9 | 7.4 | 4.8 | 6.6 | 3.9 |

### Carve 0.2 against Carve 0.1 (speed ratio of the medians, above 1x means 0.2 is faster)

| Lane | Measure | commonmark-core | prose | lists-tables | reference-heavy | 1mb |
|---|---|--:|--:|--:|--:|--:|
| JavaScript | parse to tree | 20.68x | 4.17x | 12.23x | 10.68x | 10.78x |
| JavaScript | parse plus HTML | 21.24x | 4.47x | 10.16x | 12.39x | 12.30x |
| Rust | parse to tree | 5.38x | 2.38x | 2.23x | 8.26x | 13.70x |
| Rust | parse plus HTML | 4.53x | 2.45x | 2.15x | 6.89x | 11.77x |
| PHP, JIT off | parse to tree | 6.76x | 1.38x | 3.96x | 3.83x | 6.20x |
| PHP, JIT off | parse plus HTML | 6.74x | 1.86x | 4.06x | 3.65x | 5.93x |
| PHP, opcache.jit=tracing | parse to tree | 7.98x | 2.20x | 4.99x | 4.57x | 6.83x |
| PHP, opcache.jit=tracing | parse plus HTML | 8.84x | 3.02x | 5.22x | 4.82x | 6.46x |

### Default call: Carve 0.2 against Carve 0.1, shortcuts on

Speed ratio of the medians (0.1 time / 0.2 time; above 1x means 0.2 is faster).

| Lane | commonmark-core | prose | lists-tables | reference-heavy | 1mb |
|---|--:|--:|--:|--:|--:|
| JavaScript | 1.75x | 2.65x | 9.68x | 10.52x | 12.65x |
| Rust | 4.62x | 2.54x | 2.27x | 5.65x | 8.92x |
| PHP, JIT off | 2.32x | 1.86x | 3.76x | 3.55x | 5.65x |
| PHP, opcache.jit=tracing | 2.38x | 2.47x | 5.16x | 3.85x | 6.37x |

JavaScript: Carve 0.2 `render(src)`; Carve 0.1 `carveToHtml(src)`.

Rust: Carve 0.2 `carve::render(src, &carve::Options::default())`; Carve 0.1 `carve01::to_html(src)`.

PHP, JIT off: Carve 0.2 `Carve::toHtml($s)`; Carve 0.1 `CarveConverter::convert($s)`.

PHP, opcache.jit=tracing: Carve 0.2 `Carve::toHtml($s)`; Carve 0.1 `CarveConverter::convert($s)`.

Byte-identical to the same version's tree-route HTML:

| Lane | Engine | commonmark-core | prose | lists-tables | reference-heavy | 1mb |
|---|---|--:|--:|--:|--:|--:|
| JavaScript | Carve 0.2 | true | true | true | true | true |
| JavaScript | Carve 0.1 | true | true | true | true | true |
| Rust | Carve 0.2 | true | true | true | true | true |
| Rust | Carve 0.1 | true | true | true | true | true |
| PHP, JIT off | Carve 0.2 | true | true | true | true | true |
| PHP, JIT off | Carve 0.1 | false | false | false | false | false |
| PHP, opcache.jit=tracing | Carve 0.2 | true | true | true | true | true |
| PHP, opcache.jit=tracing | Carve 0.1 | false | false | false | false | false |

### Element counts of the 0.1 and the 0.2 HTML of the `.crv` documents

| JavaScript: document | p 0.1 / 0.2 | li 0.1 / 0.2 | h1-h6 0.1 / 0.2 | a 0.1 / 0.2 | td/th 0.1 / 0.2 | code 0.1 / 0.2 | Within 1% |
|---|--:|--:|--:|--:|--:|--:|---|
| commonmark-core | 600 / 300 | 600 / 600 | 151 / 151 | 300 / 300 | 0 / 0 | 300 / 300 | **does not agree** (largest difference 50.0%) |
| prose | 55 / 55 | 0 / 0 | 20 / 20 | 109 / 109 | 0 / 0 | 118 / 118 | agrees (largest difference 0.0%) |
| lists-tables | 34 / 34 | 96 / 96 | 19 / 19 | 59 / 59 | 86 / 86 | 81 / 81 | agrees (largest difference 0.0%) |
| reference-heavy | 53 / 53 | 30 / 30 | 16 / 16 | 154 / 154 | 0 / 0 | 41 / 41 | agrees (largest difference 0.0%) |
| 1mb | 6438 / 3738 | 6294 / 6294 | 1854 / 1854 | 5422 / 5422 | 774 / 774 | 4748 / 4748 | **does not agree** (largest difference 41.9%) |

| Rust: document | p 0.1 / 0.2 | li 0.1 / 0.2 | h1-h6 0.1 / 0.2 | a 0.1 / 0.2 | td/th 0.1 / 0.2 | code 0.1 / 0.2 | Within 1% |
|---|--:|--:|--:|--:|--:|--:|---|
| commonmark-core | 600 / 300 | 600 / 600 | 151 / 151 | 300 / 300 | 0 / 0 | 300 / 300 | **does not agree** (largest difference 50.0%) |
| prose | 55 / 55 | 0 / 0 | 20 / 20 | 109 / 109 | 0 / 0 | 118 / 118 | agrees (largest difference 0.0%) |
| lists-tables | 34 / 34 | 96 / 96 | 19 / 19 | 59 / 59 | 86 / 86 | 81 / 81 | agrees (largest difference 0.0%) |
| reference-heavy | 53 / 53 | 30 / 30 | 16 / 16 | 154 / 154 | 0 / 0 | 41 / 41 | agrees (largest difference 0.0%) |
| 1mb | 6438 / 3738 | 6294 / 6294 | 1854 / 1854 | 5422 / 5422 | 774 / 774 | 4748 / 4748 | **does not agree** (largest difference 41.9%) |

| PHP, JIT off: document | p 0.1 / 0.2 | li 0.1 / 0.2 | h1-h6 0.1 / 0.2 | a 0.1 / 0.2 | td/th 0.1 / 0.2 | code 0.1 / 0.2 | Within 1% |
|---|--:|--:|--:|--:|--:|--:|---|
| commonmark-core | 600 / 300 | 600 / 600 | 151 / 151 | 300 / 300 | 0 / 0 | 300 / 300 | **does not agree** (largest difference 50.0%) |
| prose | 55 / 55 | 0 / 0 | 20 / 20 | 109 / 109 | 0 / 0 | 118 / 118 | agrees (largest difference 0.0%) |
| lists-tables | 34 / 34 | 96 / 96 | 19 / 19 | 59 / 59 | 86 / 86 | 81 / 81 | agrees (largest difference 0.0%) |
| reference-heavy | 53 / 53 | 30 / 30 | 16 / 16 | 154 / 154 | 0 / 0 | 41 / 41 | agrees (largest difference 0.0%) |
| 1mb | 6438 / 3738 | 6294 / 6294 | 1854 / 1854 | 5422 / 5422 | 774 / 774 | 4748 / 4748 | **does not agree** (largest difference 41.9%) |

<!-- results:end -->

### Reading the results (run of 2026-12-05)

- **JavaScript.** Carve 0.2 is faster than Carve 0.1 on every document, 4.2x to 21x. It is faster
  than markdown-it (which builds no tree) and djot.js everywhere, 1.4x to 2.4x for parse plus HTML.
  commonmark.js parses 1.3x to 2.6x faster than Carve 0.2 and is 1.2x to 1.8x faster to HTML on four
  of five documents (Carve 0.2 leads on `1mb`); commonmark.js reads no tables or footnotes.
- **Rust.** Carve 0.2 is faster than Carve 0.1 on every document, 2.2x to 12x for parse plus HTML.
  Of the peers, only comrak builds a tree. In its default configuration it is 1.5x to 1.6x faster
  than Carve 0.2. With tables, footnotes, task lists, strikethrough and heading ids switched on
  ("comrak + extensions"), which is closer to what Carve reads, it is 1.15x to 1.3x faster.
  pulldown-cmark (3.2x to 5.2x) and jotdown (1.4x to 2.2x) build no tree; both lead most on `1mb`.
- **What the resolve step costs (Rust).** "Carve 0.2, no resolve" is the parse without the resolve
  step (references, heading ids, footnote and caption numbers, sections); it is in the parse tables
  only. Resolve takes 17% to 24% of the parse time on the four small documents and 38% on `1mb`.
  Without it, Carve 0.2 parses faster than comrak with extensions on three documents, about level on
  `commonmark-core` and 17% slower on `prose`.
- **PHP.** Carve 0.2 is faster than Carve 0.1 everywhere, least on `prose` (1.4x to 3.0x). The tracing
  JIT makes Carve 0.2 1.2x to 1.7x faster for parse plus HTML. Carve 0.2 is faster than
  league/commonmark everywhere (1.4x to 3.3x). Against php-collective/djot it is level or up to 1.2x
  faster to HTML with the JIT off, except on `commonmark-core` (9% slower), and 1.3x to 1.8x faster
  with the tracing JIT.
- **The 0.2 engines against each other.** Rust is 2.3x to 3.2x faster than JavaScript for parse
  plus HTML. PHP with the JIT off is 4.2x to 6.5x slower than JavaScript and 11x to 18x slower
  than Rust.
- **Default calls.** The large JavaScript ratios come from Carve 0.1's slow tree route. With each
  version's shortcuts on, Carve 0.2 is still faster on every document: 1.8x to 13x in JavaScript, 2.3x
  to 8.9x in Rust and 1.9x to 6.4x in PHP.

## HTML to Markdown fidelity

[fidelity/html-to-markdown](fidelity/html-to-markdown/README.md) compares how much of the HTML Carve and
eight other converters keep when they turn HTML into Markdown. It measures output, not speed.

## Carve and language models

[`llm/`](llm/README.md) compares Carve, HTML, Markdown and LTEM as formats for language models: tokens per table, reading
and writing.

## Charts

![JavaScript, parse plus HTML](charts/js-html.svg)
![Rust, parse plus HTML](charts/rust-html.svg)
![PHP JIT off, parse plus HTML](charts/php-jit-off-html.svg)
![PHP JIT tracing, parse plus HTML](charts/php-jit-tracing-html.svg)
![JavaScript, parse to tree](charts/js-parse.svg)
![Rust, parse to tree](charts/rust-parse.svg)
![PHP JIT off, parse to tree](charts/php-jit-off-parse.svg)
![PHP JIT tracing, parse to tree](charts/php-jit-tracing-parse.svg)
![Carve 0.2 against Carve 0.1](charts/carve02-vs-carve01.svg)
![The three Carve 0.2 engines](charts/carve02-engines.svg)

## Method

The same in all three languages:

- One process per language (PHP: one process with the JIT off, one with `opcache.jit=tracing`),
  run one after another.
- Engines are built once, outside the timed loop, with their default options.
- Each cell (engine, document, measure) is warmed up with one loop of at least 200 ms, then
  measured for 15 rounds (`--rounds N` changes the count; the committed run used 7). In a round every cell runs a timed loop of at least 200 ms; the order of
  the cells rotates from round to round so that drift hits every engine alike. The median and the
  minimum of the rounds are reported.
- Before every timed loop the garbage collector runs once, untimed (PHP `gc_collect_cycles()`, Node
  `gc()` through `--expose-gc`), so that garbage one cell leaves behind is not collected inside the
  loop of another. A first run without it gave league/commonmark cells a median up to seven times
  their minimum.
- Every output is kept or read (string lengths and node counts go into a sink that is written to
  the result file), so no engine can skip work.
- Rust: release build with the release profile of carve-rs (`lto = "thin"`, `codegen-units = 1`).
- PHP: CLI with `-n` and only `ctype`, `mbstring`, `intl`, `dom` and `tokenizer` loaded (no pcov, no
  xdebug: the harness refuses to run with either), opcache on for the CLI, measured with
  `opcache.jit=disable` and with `opcache.jit=tracing`. OPcache is loaded as an extension where PHP does not
  have it built in (before 8.5), and the run stops before it builds when PHP does not report the JIT state a
  lane asks for.
- Node: the installed version.
- The run records versions, the commit of every engine and of this harness, the CPU model and the
  load average at the start and end of the run and of every lane (`results/environment.json` and
  the `load` field of each lane file).

Engines are pinned by commit in [`pins.json`](pins.json): Carve 0.2.2 at the release tags of carve-js,
carve-rs and carve-php, Carve 0.1 at their latest 0.1 release tags. `scripts/fetch.mjs` checks them
out into `.engines/` (not committed) and builds both JavaScript engines. The Rust lane takes Carve
0.1 from crates.io (`carve-lang =0.1.14`, the release the pin names): two path dependencies with one
package name and version collide in the lockfile. Carve 0.1 and 0.2 share the `MarkupCarve\Carve`
namespace in PHP, so the PHP lane measures Carve 0.1 in a second process (`engines/php01`) and
`scripts/run.mjs` merges it into the lane file. The peers are pinned by the lock files in `engines/`.

## Rerun

Needs git, Node 22 or later, PHP 8.2 or later with Composer, and Rust.

```sh
npm run bench            # fetch, build, measure, rewrite results/, charts/ and the tables above
npm run bench:quick      # 2 short rounds into build/quick, to check that everything runs
npm run report           # tables and charts again from the committed results
```

A full run takes about 20 minutes. Set `CARGO_TARGET_DIR` to reuse a Rust build directory.

## Perf gate

`.github/workflows/perf-nightly.yml` measures carve-js, carve-php and carve-rs
at an engine ref (default `main`) against the release baselines pinned in
`perf/config.json` (the published 0.2.3 packages from npm, Packagist, and
crates.io). It runs nightly at 02:30 UTC and by hand
from Actions > perf-nightly > Run workflow, which is how a release cut uses it.

Each engine and side runs as one long-lived driver process. Warm calls precede
measurements in interleaved rounds. The gate probes hardware support with
`perf stat -e instructions:u` and counts the operation itself with
`perf_event_open`; when the runner cannot use hardware
counters, it uses Valgrind Callgrind's `Ir` count. JavaScript runs with
`node --jitless --predictable` in both modes, so V8 compilation thresholds and
background threads do not add unrelated instructions to a cell. The driver loads
the whole corpus at start and forces a garbage collection before each counted
call, and the young generation is pinned at 256 MB so no counted call runs a
collection of its own: the heap left by earlier cells does not change what a
call costs. Collection work is therefore not part of a JS count; allocation is. Under perf each JS call is counted on its own
and a round keeps the fewest of its repetitions: natively, a call now and then
carries a few percent of unrelated work. Elapsed milliseconds stay in
the run and job summary as information only. Ops: `parse`, `render`, `ext` (render with code groups, math blocks,
Mermaid, details, spoilers, citations, wiki links, image fences and tabs; other standard extensions such as
color swatches, bare URL links and list tables are not measured), `lint`, `fmt`,
`fix`, `import` (HTML rendered by the baseline), `include` and `diff`. `diff` is
`renderDiff` of an earlier version of the document (`diff/<doc>.crv`: lines
dropped, words changed, paragraphs added) against the document, with both parses
inside the counted call. All three baselines support `renderDiff`. Without `--doc` it runs on `prose` and `conformance`
(`DEFAULT_DOCS` in `perf/gate.mjs`). Documents: seven
generated shapes at 2, 8, 32 and 128 KB (`perf/gen.mjs`, deterministic) plus
the committed real documents in `perf/corpus/real/`.

Generated shapes miss slowdowns that only show on ordinary writing, so `parse`
and `fmt` also run on 76 published `.crv` files in `perf/corpus/ordinary/`: 12
from the carve repository and 64 from other markup-carve repositories. Its
`manifest.json` names the repository, commit and SHA-256 hash of each file, and
the corpus generator refuses a copy that differs. Single small files are too
uneven to gate, so each set is one summed cell per engine and op. The five files
with the highest ratio are listed for information. `--doc ordinary` selects both
sets, `--doc ordinary-carve` or `--doc ordinary-published` one of them; a single file is
refused, because its limits describe the whole set.

The `incomplete-attributes` family checks parse growth on each engine head at
32 and 128 KB. Each opening brace can start an assignment that shares the
same tail of bare keys. The 0.2.2 JavaScript and PHP parsers rescan that
tail for every opening brace ([carve#8316](https://github.com/markup-carve/carve/issues/8316)).
This family checks the 1.2 exponent limit directly. It skips release calls
and HTML generation to keep the quadratic work out of setup and sampling.

The nightly splits operations and large document families across parallel
runners, then combines their cell data into one verdict. The merge checks that
every engine ref matches before
the gate compares the combined run. The run fails when any of these holds:

- a cell's median paired head/base instruction ratio is more than 1.1x, or
  more than the override `perf/config.json` sets for that engine and op
  (`ratioByEngineOperation`) or that engine, op and document
  (`ratioByEngineCell`, a maintainer-accepted exception that records its
  reason). The PHP parse and formatter exceptions apply only against 0.2.0
  (`overrideBaseline`, see #166 and carve-php#7369). A cell exception with its own
  `baseline` applies only against that release, such as the 13 import cells accepted
  against 0.2.3. All other cells use 1.1x;
- the sum over a set of ordinary files is more than 1.1x its baseline, or more
  than the hold in `limits.ordinary.holds`. A hold names the ticket it waits
  for, and also fails once the sum is at or below 1.1x, so that it is removed
  together with the fix;
- a head cell grows from 32 to 128 KB with an exponent above 1.2 and above
  the baseline's own exponent in both trimmed and fastest-call estimates,
  confirmed by another interleaved measurement;
- a head cell crashes, panics or times out.

The verdict is `INCOMPLETE` (exit code 2) instead of `PASS` when the run did not
finish, when it compared nothing, when a sample is zero or missing, or when the baseline of one
engine and op errors on every document. An op the baseline does not support is no error.

A head error that is a deliberate refusal (an exception or `Err` from the
engine, such as a nesting limit) is listed under the verdict but does not
gate.

The instruction ratio gates 2 KB cells too; elapsed time does not decide the
verdict. A baseline cell already twice as costly as its head may stop being
sampled after one round; later head samples are compared with its available
baseline samples. The job summary carries the verdict and every cell; the JSON
run, the Markdown report and `verdict.json` are uploaded as the `perf-report`
artifact. A failed nightly run creates or updates the issue
"Perf gate: regression on <ref>" with the failures and the engine commit range
since the last green run. A dispatched run with `issue_dry_run` prints that
issue instead. A pull request that changes `perf/` or the workflow runs the
gate too, reports the verdict without failing on it, and prints the issue as a
dry run.

Local run, with the three engines checked out side by side:

```bash
node perf/setup.mjs --js ../carve-js --php ../carve-php --rs ../carve-rs
node perf/orch.mjs perf/.work/run.json --rounds 3
node perf/compare.mjs perf/.work/run.json --ref main --md perf/.work/report.md --json perf/.work/verdict.json
node --test perf/test-gate.mjs
```

Hardware samples batch three calls by default; a previously slow call takes one.
The count is divided by calls in that batch. Callgrind measures one call per round
and runs the six engine sides concurrently to stay within the nightly job budget.
An initial Callgrind ratio failure gets four more interleaved pairs; the gate uses
the median of all seven so an isolated garbage collection cannot fail a cell.
Both paths warm the driver before counted calls and measure 2 KB members of each
document family first, warming those JavaScript paths ten times and larger cells
once. Callgrind's per-call timeout allows for instrumentation
overhead while still failing stalled operations.
The harness builds a small C counter helper on demand. The JavaScript addon,
PHP FFI call, and Rust dynamic call bracket the engine operation for both
hardware and Callgrind counts. The nightly probes `perf` and tries a permitted kernel
setting before installing Valgrind when needed.

### bench-cells: gate cells against a local checkout

`perf/cells.mjs` runs a subset of the gate against one local engine checkout
instead of the `main` head: same setup, drivers, warmup, rounds, sampling,
baselines, limits and verdict (`perf/gate.mjs`, shared with `orch.mjs` and
`compare.mjs`). Only the engine, the ops and the documents are narrowed.

```bash
node perf/cells.mjs --engine carve-rs --path ../carve-rs --command import,fmt --doc table,prose
```

`--command` takes ops from the list above, `--doc` takes a shape (`table`,
`lists`, ...) or a real document (`conformance`); a shape runs at every size,
so the 32 to 128 KB growth check is included. It prints one line per cell
(ratio or growth, value, limit, PASS or FAIL) and exits 1 on any FAIL, or 2
when the run is incomplete or no selected cell can be gated. An
existing `node_modules` or `vendor` in the checkout is kept; carve-js is
rebuilt unless `--no-build` is given. `--no-setup` skips `setup.mjs` when the
caller has already run it on the same `--work` directory. The wrapper at `~/work/bin/bench-cells.sh`
uses this same runner and verdict.

After a release, move the baselines in `perf/config.json` to the published packages.
The same file sets the API version, limits and run sizes.

## Caveats

- **One run on a laptop.** A desktop session was open (load average 3 to 4 on 16 threads). An
  earlier run under heavy load gave the same order of engines with lower numbers throughout; the
  ratios between engines measured in the same round move less than the absolute numbers.
- **The 0.1 and 0.2 HTML do not agree on `commonmark-core`** (and so on `1mb`, which contains it):
  0.1 renders its lists as loose lists with a `<p>` in each item, 0.2 renders tight items, so 600
  against 300 paragraphs. The other element counts agree exactly. The speed numbers of these two
  documents compare engines that do not produce the same HTML.
- **Three peers build no tree** (pulldown-cmark, jotdown, markdown-it): see "Not like for like" above.
- **Peers run in their default configuration.** comrak and pulldown-cmark then read the GFM tables
  and footnotes of the `.md` documents as paragraphs, commonmark.js too, so on `lists-tables` and
  `reference-heavy` they do less work than the engines that support those. markdown-it's default
  preset has tables but no footnotes. league/commonmark runs its GFM converter (tables, no
  footnotes). The main branch enabled tables in comrak and pulldown-cmark; this branch does not.
- **marked is not measured**: the main branch does not measure it.
- **league/commonmark is 2.10.11**, pinned in `engines/php/composer.lock`.
- **Carve 0.1 in Rust** is built with its default features, which include the experimental event
  parser that `carve::parse` tries first. It returns the same full tree.
- **The committed results are the run of 5 December 2026**, 7 rounds, with the Carve 0.2.0 releases
  of carve-js, carve-rs and carve-php and Carve 0.1 at carve-js 0.1.17, carve-rs 0.1.14 and
  carve-php 0.1.18. [The run environment](results/environment.json) records those commits.

## What this branch removed

Everything of the 0.1 benchmark: the fast-path, borrowed-route and PHP tier rows and harnesses, the
tier and history reports, `reports/`, the comparison and feature documents, the 0.1 corpus and
charts, and the HTML import comparison. The 0.1 workflows are replaced by `check`, which measures
nothing: it checks the scripts and that the committed tables and charts follow from the committed
results.

## Benchmark site

`node scripts/site/build.mjs` builds the site into `_site` from `results/` and `charts/`: Carve 0.2
is the landing page, and the 0.1 site is kept as an archive under `0.1/`. The archive is built by
the 0.1 site builder from a checkout of the `0.1` branch, taken from `CARVE_BENCH_ARCHIVE` or
`.archive-0.1/`; without one, `0.1/` holds a page that links to the branch. See
[`site/README.md`](site/README.md) for the browser tests. GitHub Pages publishes `main`.
