// Prepares a perf gate run: installs the pinned baselines from config.json, builds the engine
// checkouts and the Rust driver, generates the corpus, and writes <work>/setup.json for orch.mjs.
//
// node perf/setup.mjs --js <carve-js> --php <carve-php> --rs <carve-rs> [--work perf/.work]
//   Any subset of the three checkouts works (bench-cells sets up one engine).
//   [--no-engine-build]   skip npm/composer in the checkouts (already built)
//   [--keep-deps]         build carve-js, but keep node_modules and vendor that are already installed
//   [--rs-manifest-only]  only write the Rust driver manifest (CI runs it before restoring the cache)
import fs from 'node:fs'
import path from 'node:path'
import { execFileSync } from 'node:child_process'
const H = path.dirname(new URL(import.meta.url).pathname)
const argv = process.argv.slice(2)
const opt = name => { const i = argv.indexOf(`--${name}`); return i >= 0 ? argv[i + 1] : undefined }
const flag = name => argv.includes(`--${name}`)
const abs = p => p && path.resolve(p)
const work = abs(opt('work') || path.join(H, '.work'))
const engines = Object.fromEntries(['js', 'php', 'rs'].filter(k => opt(k)).map(k => [k, abs(opt(k))]))
if (!Object.keys(engines).length) throw new Error('give at least one of --js, --php, --rs <checkout>')
for (const [k, v] of Object.entries(engines)) if (!fs.existsSync(v)) throw new Error(`--${k} <checkout> does not exist (got ${v})`)
const config = JSON.parse(fs.readFileSync(path.join(H, 'config.json'), 'utf8'))
const base = config.baseline
const run = (cmd, args, cwd) => { console.error(`$ (${path.relative(process.cwd(), cwd) || '.'}) ${cmd} ${args.join(' ')}`); execFileSync(cmd, args, { cwd, stdio: ['ignore', 'inherit', 'inherit'] }) }
const git = (dir, ...a) => execFileSync('git', ['-C', dir, ...a], { encoding: 'utf8' }).trim()
fs.mkdirSync(work, { recursive: true })

// Build each side in its own Cargo graph: the checkout and release can require incompatible
// exact versions of a dependency while retaining the same package version.
const rsDirs = Object.fromEntries(['head', 'base'].map(side => [side, path.join(work, `rs-${side}`)]))
const toml = s => JSON.stringify(s)
for (const [side, rsDir] of Object.entries(engines.rs ? rsDirs : {})) {
  fs.mkdirSync(rsDir, { recursive: true })
  fs.writeFileSync(path.join(rsDir, 'Cargo.toml'), `[package]
name = "perf-carve-rs-${side}"
version = "0.0.0"
edition = "2021"
publish = false

[workspace]

[[bin]]
name = "perf-carve-rs-${side}"
path = ${toml(path.join(H, 'drivers/rs/src/main.rs'))}

[features]
head-driver = []
base-driver = []
base-api-01 = []
head-format-options = []
base-format-options = []
head-rule-setting = []
base-rule-setting = []
head-render-diff = []
base-render-diff = []
head-split-options = []
base-split-options = []
head-include-answer = []
base-include-answer = []
head-typed-standard = []
base-typed-standard = []
head-html-import = []
base-html-import = []

[dependencies]
${side} = { package = ${toml(base.rs.crate)}, ${side === 'head' ? `path = ${toml(engines.rs)}` : `version = ${toml('=' + base.rs.version)}`} }
serde_json = "1"

[profile.release]
lto = "thin"
codegen-units = 1
`)
}
if (flag('rs-manifest-only')) process.exit(0)

if (!flag('no-engine-build')) {
  const keep = flag('keep-deps')
  // A symlinked node_modules is shared with other checkouts; never reinstall into it.
  const nm = engines.js && path.join(engines.js, 'node_modules')
  if (engines.js && !(keep && fs.existsSync(nm)) && !(fs.existsSync(nm) && fs.lstatSync(nm).isSymbolicLink())) run('npm', ['ci', '--no-audit', '--no-fund'], engines.js)
  if (engines.js) run('npm', ['run', 'build'], engines.js)
  if (engines.php && !(keep && fs.existsSync(path.join(engines.php, 'vendor/autoload.php')))) run('composer', ['install', '--no-dev', '--no-interaction', '--prefer-dist'], engines.php)
}

const baseJs = path.join(work, 'base-js')
fs.mkdirSync(baseJs, { recursive: true })
fs.writeFileSync(path.join(baseJs, 'package.json'), JSON.stringify({ private: true, dependencies: { [base.js.package]: base.js.version } }, null, 2) + '\n')
run('npm', ['install', '--no-audit', '--no-fund', '--ignore-scripts'], baseJs)
const basePhp = path.join(work, 'base-php')
if (engines.php) {
  fs.mkdirSync(basePhp, { recursive: true })
  fs.writeFileSync(path.join(basePhp, 'composer.json'), JSON.stringify({ require: { [base.php.package]: base.php.version }, config: { 'optimize-autoloader': true } }, null, 2) + '\n')
  run('composer', ['update', '--no-dev', '--no-interaction', '--prefer-dist'], basePhp)
}

// Copy both driver binaries into the work dir: a shared CARGO_TARGET_DIR can be rebuilt by
// another checkout while this run measures.
if (engines.rs) {
  // carve-rs after 0.2.0 takes FormatOptions in Carve::format, RuleSetting values in
  // LintOptions::rules and split ParseOptions/RenderOptions; probe each crate's source for them.
  const declares = re => dir => fs.readdirSync(path.join(dir, 'src'), { recursive: true })
    .some(f => f.endsWith('.rs') && re.test(fs.readFileSync(path.join(dir, 'src', f), 'utf8')))
  const formatOptions = declares(/pub struct FormatOptions\b/)
  const ruleSetting = declares(/pub enum RuleSetting\b/)
  const renderDiff = declares(/pub fn render_diff\b/)
  const splitOptions = declares(/pub struct RenderOptions\b/)
  const includeAnswer = declares(/pub struct IncludeAnswer\b/)
  const htmlImport = declares(/pub struct HtmlImportOptions\b/)
  const typedStandard = declares(/pub (?:use standard_extension::StandardExtension|enum StandardExtension)\b/)
  const meta = JSON.parse(execFileSync('cargo', ['metadata', '--format-version', '1'], { cwd: rsDirs.base, encoding: 'utf8', maxBuffer: 64 << 20 }))
  const basePkg = meta.packages.find(p => p.name === base.rs.crate && p.version === base.rs.version && p.source)
  const baseDir = path.dirname(basePkg.manifest_path)
  const rsFeatures = {
    head: ['head-driver', formatOptions(engines.rs) && 'head-format-options', ruleSetting(engines.rs) && 'head-rule-setting', renderDiff(engines.rs) && 'head-render-diff', splitOptions(engines.rs) && 'head-split-options', includeAnswer(engines.rs) && 'head-include-answer', typedStandard(engines.rs) && 'head-typed-standard', htmlImport(engines.rs) && 'head-html-import'],
    base: ['base-driver', base.api === '0.1' && 'base-api-01', base.api !== '0.1' && formatOptions(baseDir) && 'base-format-options', base.api !== '0.1' && ruleSetting(baseDir) && 'base-rule-setting', base.api !== '0.1' && renderDiff(baseDir) && 'base-render-diff', base.api !== '0.1' && splitOptions(baseDir) && 'base-split-options', base.api !== '0.1' && includeAnswer(baseDir) && 'base-include-answer', base.api !== '0.1' && typedStandard(baseDir) && 'base-typed-standard', base.api !== '0.1' && htmlImport(baseDir) && 'base-html-import'],
  }
  for (const [side, rsDir] of Object.entries(rsDirs)) {
    run('cargo', ['build', '--release', '--features', rsFeatures[side].filter(Boolean).join(',')], rsDir)
    const sideTarget = process.env.CARGO_TARGET_DIR ? path.resolve(process.env.CARGO_TARGET_DIR) : path.join(rsDir, 'target')
    const sideBin = path.join(work, `perf-carve-rs-${side}`)
    fs.copyFileSync(path.join(sideTarget, 'release', `perf-carve-rs-${side}`), sideBin)
    fs.chmodSync(sideBin, 0o755)
  }
}

const baseJsDist = path.join(baseJs, 'node_modules', base.js.package, 'dist')
const corpus = path.join(work, 'corpus')
run('node', [path.join(H, 'gen.mjs'), corpus, baseJsDist], H)

const installed = JSON.parse(fs.readFileSync(path.join(baseJs, 'node_modules', base.js.package, 'package.json'), 'utf8')).version
const phpLock = engines.php ? JSON.parse(fs.readFileSync(path.join(basePhp, 'composer.lock'), 'utf8')).packages.find(p => p.name === base.php.package) : undefined
const setup = {
  corpus,
  head: Object.fromEntries(Object.entries(engines).map(([k, dir]) => [k, { dir, commit: git(dir, 'rev-parse', 'HEAD'), ref: git(dir, 'describe', '--always', '--all') }])),
  baseline: { label: base.label, api: base.api, js: installed, php: phpLock ? phpLock.version.replace(/^v/, '') : base.php.version, rs: base.rs.version },
  drivers: {
    js: engines.js && { head: path.join(engines.js, 'dist'), base: baseJsDist },
    php: engines.php && { head: path.join(engines.php, 'vendor/autoload.php'), base: path.join(basePhp, 'vendor/autoload.php') },
    rs: engines.rs && { head: path.join(work, 'perf-carve-rs-head'), base: path.join(work, 'perf-carve-rs-base'), rules: path.join(engines.rs, 'spec-data/lint-rules.json') },
  },
}
fs.writeFileSync(path.join(work, 'setup.json'), JSON.stringify(setup, null, 2) + '\n')
console.error(`setup: ${path.join(work, 'setup.json')}`)
