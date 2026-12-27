// node --test perf/test-gate.mjs: the verdict fails on each check it claims, the issue step's dry run,
// and bench-cells' subset selection and verdict.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { spawnSync } from 'node:child_process'
import { OPS, cells, outcome, shape, verdict } from './gate.mjs'
const H = path.dirname(new URL(import.meta.url).pathname)
const config = JSON.parse(fs.readFileSync(path.join(H, 'config.json'), 'utf8'))
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'perf-gate-test-'))
const commit = c => ({ commit: c.repeat(40), ref: 'next2' })

function runFile(name, cells) {
  const run = {
    started: '2026-11-20T00:00:00Z', ended: '2026-11-20T00:10:00Z', rounds: 3, load: [[1, 1, 1]],
    host: { cpus: 4, model: 'test', node: 'v0' }, config,
    setup: { head: { js: commit('a'), php: commit('b'), rs: commit('c') }, baseline: { label: '0.1', api: '0.1', js: '0.1.17', php: '0.1.17', rs: '0.1.14' } },
    cells: {},
  }
  for (const [key, val] of Object.entries(cells)) {
    const [op, file, engine] = key.split('|')
    run.cells[key] = typeof val === 'string' ? { op, file, engine, err: val, ns: [] } : { op, file, engine, ns: [val * 1e6, val * 1e6, val * 1e6] }
  }
  const p = path.join(dir, `${name}.json`)
  fs.writeFileSync(p, JSON.stringify(run))
  return p
}
function compare(name, cells) {
  const p = runFile(name, cells)
  const r = spawnSync('node', [path.join(H, 'compare.mjs'), p, '--ref', 'next2', '--md', `${p}.md`, '--json', `${p}.verdict.json`], { encoding: 'utf8' })
  return { status: r.status, verdict: JSON.parse(fs.readFileSync(`${p}.verdict.json`, 'utf8')), md: fs.readFileSync(`${p}.md`, 'utf8'), files: { verdict: `${p}.verdict.json`, md: `${p}.md` } }
}
const ok = {
  'parse|prose-32k.crv|rs-head': 2, 'parse|prose-32k.crv|rs-base': 2,
  'parse|prose-128k.crv|rs-head': 8, 'parse|prose-128k.crv|rs-base': 8,
  'ext|prose-32k.crv|rs-base': 'unsupported', 'ext|prose-32k.crv|rs-head': 5,
}

test('a run within the limits passes', () => {
  const r = compare('pass', ok)
  assert.equal(r.status, 0)
  assert.equal(r.verdict.pass, true)
  assert.match(r.md, /^# Perf gate: PASS on next2/)
})

// Rewrites a stored run and returns the exit code, the report and the verdict file.
function compareEdited(name, cells, edit) {
  const p = runFile(name, cells)
  const run = JSON.parse(fs.readFileSync(p, 'utf8'))
  edit(run)
  fs.writeFileSync(p, JSON.stringify(run))
  const r = spawnSync('node', [path.join(H, 'compare.mjs'), p, '--md', `${p}.md`, '--json', `${p}.verdict.json`], { encoding: 'utf8' })
  return { status: r.status, verdict: JSON.parse(fs.readFileSync(`${p}.verdict.json`, 'utf8')), md: fs.readFileSync(`${p}.md`, 'utf8') }
}

test('an interrupted run is incomplete, and a regression in it still fails', () => {
  const r = compareEdited('unfinished', ok, run => { delete run.ended })
  assert.equal(r.status, 2)
  assert.deepEqual([r.verdict.pass, r.verdict.status, r.verdict.problems], [false, 'INCOMPLETE', ['the run did not finish']])
  assert.match(r.md, /^# Perf gate: INCOMPLETE on local\n\nIncomplete run[^\n]*\n\n- the run did not finish/)
  const slow = { ...ok, 'lint|prose-32k.crv|rs-head': 20, 'lint|prose-32k.crv|rs-base': 10 }
  assert.equal(compareEdited('unfinished-slow', slow, run => { delete run.ended }).status, 1)
})

test('a run that compared nothing is incomplete', () => {
  for (const cells of [{}, { 'parse|prose-8k.crv|rs-head': 2 }, { 'parse|prose-2k.crv|rs-head': 0.2, 'parse|prose-2k.crv|rs-base': 0.2 }]) {
    const r = compareEdited('nothing', cells, () => {})
    assert.deepEqual([r.status, r.verdict.problems], [2, ['nothing was compared']])
  }
})

test('an operation whose baseline errors on every document is incomplete; a single error is only noted', () => {
  const cells = { ...ok, 'fix|prose-32k.crv|rs-head': 5, 'fix|prose-32k.crv|rs-base': 'unknown option', 'fix|table-32k.crv|rs-head': 5, 'fix|table-32k.crv|rs-base': 'unknown option' }
  const r = compareEdited('base-errors', cells, () => {})
  assert.deepEqual([r.status, r.verdict.problems], [2, ['rs fix: no document compared, the baseline errors on 2']])
  const one = compareEdited('base-error', { ...cells, 'fix|table-32k.crv|rs-base': 5 }, () => {})
  assert.equal(one.status, 0)
  assert.deepEqual(one.verdict.notes, ['rs fix prose-32k: not compared, baseline errors (unknown option)'])
})

test('baseline coverage does not depend on whether the head succeeded', () => {
  const lost = { ...ok, 'fmt|prose-8k.crv|rs-head': 'refused', 'fmt|prose-8k.crv|rs-base': 'timeout' }
  assert.deepEqual(compareEdited('base-lost', lost, () => {}).verdict.problems, ['rs fmt: no document compared, the baseline errors on 1'])
  const seen = { ...lost, 'fmt|table-8k.crv|rs-head': 'refused', 'fmt|table-8k.crv|rs-base': 5 }
  assert.equal(compareEdited('base-seen', seen, () => {}).status, 0)
})

test('one zero or missing sample makes the run incomplete, whatever the median says', () => {
  const at = (key, ns, cells = {}) => {
    const run = JSON.parse(fs.readFileSync(runFile('zero', { ...ok, 'lint|prose-8k.crv|rs-head': 3, 'lint|prose-8k.crv|rs-base': 3, ...cells }), 'utf8'))
    run.cells[key].ns = ns
    return outcome(run, verdict(run))
  }
  for (const side of ['head', 'base']) for (const ns of [[0, 6e6], [0, 0, 0], [3e6, null, 3e6], []])
    assert.deepEqual(at(`lint|prose-8k.crv|rs-${side}`, ns), { status: 'INCOMPLETE', problems: [`rs-${side} lint prose-8k: a sample is zero or missing`] })
  assert.equal(at('parse|prose-128k.crv|rs-head', [0, 0, 0]).status, 'INCOMPLETE')
  const file = name => ({ [`fmt|ordinary/carve/r/${name}.crv|rs-head`]: 3, [`fmt|ordinary/carve/r/${name}.crv|rs-base`]: 3 })
  assert.equal(at('fmt|ordinary/carve/r/a.crv|rs-head', [0, 0, 0], { ...file('a'), ...file('b') }).status, 'INCOMPLETE')
})

test('a zero sample in a growth remeasurement cannot clear the failure', () => {
  const run = JSON.parse(fs.readFileSync(runFile('growth-zero', { ...ok, 'fix|lists-32k.crv|php-head': 10, 'fix|lists-128k.crv|php-head': 80 }), 'utf8'))
  run.growthRemeasure = { 'fix|lists-32k.crv|php': { rounds: 3, ns: { head32: [10e6, 10e6, 10e6], head128: [0, 0, 0] } } }
  assert.equal(verdict(run).pass, false)
})

test('a fabricated slow cell fails with exit code 1', () => {
  const r = compare('slow', { ...ok, 'lint|prose-32k.crv|rs-head': 20, 'lint|prose-32k.crv|rs-base': 10 })
  assert.equal(r.status, 1)
  assert.deepEqual(r.verdict.failures.map(f => [f.check, f.engine, f.op, f.doc]), [['ratio', 'rs', 'lint', 'prose-32k']])
  assert.match(r.md, /\| ratio \| rs \| lint \| prose-32k \| 20\.0 \| 10\.0 \| 2\.00x \| 1\.1x \|/)
})

test('the report prints the applied ratio limit for PHP parse and default cells', () => {
  const r = compare('typed-parse-limit', {
    'parse|prose-8k.crv|php-head': 15,
    'parse|prose-8k.crv|php-base': 10,
    'render|prose-8k.crv|php-head': 15,
    'render|prose-8k.crv|php-base': 10,
  })
  assert.equal(r.status, 1)
  assert.deepEqual(r.verdict.failures.map(f => [f.engine, f.op]), [['php', 'render']])
  assert.match(r.md, /\| parse \| prose-8k \|[^\n]*\| 1\.50 \| 1\.6x \|/)
  assert.match(r.md, /\| render \| prose-8k \|[^\n]*\| 1\.50 \| 1\.1x \|/)
})

test('the accepted carve-php fmt|conformance exception applies to that cell only', () => {
  const pass = compare('cell-exception', {
    'fmt|real-conformance.crv|php-head': 14.8, 'fmt|real-conformance.crv|php-base': 10,
  })
  assert.equal(pass.status, 0)
  assert.match(pass.md, /\| fmt \| conformance \|[^\n]*\| 1\.48 \| 1\.5x \|/)
  const r = compare('cell-exception-bounds', {
    'fmt|real-conformance.crv|php-head': 15.2, 'fmt|real-conformance.crv|php-base': 10,
    'fmt|real-conformance.crv|js-head': 14.8, 'fmt|real-conformance.crv|js-base': 10,
    'fmt|prose-8k.crv|php-head': 14.8, 'fmt|prose-8k.crv|php-base': 10,
    'lint|real-conformance.crv|php-head': 14.8, 'lint|real-conformance.crv|php-base': 10,
  })
  assert.equal(r.status, 1)
  assert.deepEqual(r.verdict.failures.map(f => [f.engine, f.op, f.doc, f.limit]).sort(), [
    ['js', 'fmt', 'conformance', 1.1],
    ['php', 'fmt', 'conformance', 1.5],
    ['php', 'fmt', 'prose-8k', 1.1],
    ['php', 'lint', 'conformance', 1.1],
  ])
})

test('a 2 KB cell under minMs reports but does not gate', () => {
  const r = compare('quiet', { ...ok, 'parse|prose-2k.crv|js-head': 0.2, 'parse|prose-2k.crv|js-base': 0.1 })
  assert.equal(r.status, 0)
  assert.match(r.md, /2\.00 \(quiet\)/)
})

test('superlinear growth from 32 to 128 KB fails', () => {
  const r = compare('growth', { ...ok, 'fix|lists-32k.crv|php-head': 10, 'fix|lists-128k.crv|php-head': 80 })
  assert.equal(r.status, 1)
  assert.equal(r.verdict.failures[0].check, 'growth')
  assert.equal(r.verdict.failures[0].value.toFixed(2), '1.50')
})

test('one unusually fast 32 KB call cannot create a growth failure', () => {
  const p = runFile('fast-small-call', { ...ok, 'fix|lists-32k.crv|php-head': 25, 'fix|lists-128k.crv|php-head': 100 })
  const run = JSON.parse(fs.readFileSync(p, 'utf8'))
  run.cells['fix|lists-32k.crv|php-head'].ns[0] = 10e6
  run.growthRemeasure = { 'fix|lists-32k.crv|php': {
    rounds: 7, ns: { head32: [10e6, ...Array(6).fill(25e6)], head128: Array(7).fill(100e6) },
  } }
  const v = verdict(run)
  assert.equal(v.pass, true)
  assert.equal(v.growth.find(g => g.engine === 'php').exp.toFixed(2), '1.00')
})

test('one slow 128 KB call cannot create a growth failure', () => {
  const p = runFile('slow-large-call', { ...ok, 'fix|lists-32k.crv|php-head': 25, 'fix|lists-128k.crv|php-head': 100 })
  const run = JSON.parse(fs.readFileSync(p, 'utf8'))
  run.cells['fix|lists-128k.crv|php-head'].ns[2] = 200e6
  const v = verdict(run)
  assert.equal(v.pass, true)
  assert.equal(v.growth.find(g => g.engine === 'php').fastExp.toFixed(2), '1.00')
})

test('a genuine exponent of 1.3 still fails after seven rounds', () => {
  const p = runFile('true-growth', { ...ok, 'fix|lists-32k.crv|php-head': 10, 'fix|lists-128k.crv|php-head': 10 * 4 ** 1.3 })
  const run = JSON.parse(fs.readFileSync(p, 'utf8'))
  run.growthRemeasure = { 'fix|lists-32k.crv|php': {
    rounds: 7, ns: { head32: Array(7).fill(10e6), head128: Array(7).fill(10e6 * 4 ** 1.3) },
  } }
  const v = verdict(run)
  assert.equal(v.pass, false)
  assert.equal(v.failures.find(f => f.check === 'growth').remeasure.exp.toFixed(2), '1.30')
})

test('a head crash, panic or timeout fails; a refusal is only reported', () => {
  const r = compare('err', { ...ok, 'fmt|real-conformance.crv|php-head': 'ImportInputError: nesting', 'fmt|real-conformance.crv|php-base': 2, 'import|prose-32k.crv|js-head': 'timeout', 'import|prose-32k.crv|js-base': 3, 'render|prose-32k.crv|rs-head': 'panic' })
  assert.equal(r.status, 1)
  assert.deepEqual(r.verdict.failures.map(f => [f.check, f.engine, f.op]), [['error', 'rs', 'render'], ['error', 'js', 'import']])
  assert.deepEqual(r.verdict.notes, ['php fmt conformance: head errors, baseline does not (ImportInputError: nesting)'])
})

test('growth the baseline shares does not gate', () => {
  const r = compare('shared-growth', { ...ok, 'fix|lists-32k.crv|php-head': 10, 'fix|lists-128k.crv|php-head': 80, 'fix|lists-32k.crv|php-base': 20, 'fix|lists-128k.crv|php-base': 200 })
  assert.equal(r.status, 0)
})

test('an initially failing growth pair passes after a seven-round remeasurement', () => {
  const p = runFile('growth-recovered', { ...ok, 'fix|lists-32k.crv|php-head': 10, 'fix|lists-128k.crv|php-head': 80 })
  const run = JSON.parse(fs.readFileSync(p, 'utf8'))
  run.growthRemeasure = { 'fix|lists-32k.crv|php': {
    rounds: 7, ns: { head32: Array(7).fill(10e6), head128: Array(7).fill(45e6), base32: Array(7).fill(10e6), base128: Array(7).fill(40e6) },
  } }
  fs.writeFileSync(p, JSON.stringify(run))
  const v = verdict(run)
  assert.equal(v.pass, true)
  assert.equal(v.growth.find(g => g.engine === 'php').remeasure.exp.toFixed(2), '1.08')
  const r = spawnSync('node', [path.join(H, 'compare.mjs'), p, '--md', `${p}.md`], { encoding: 'utf8' })
  assert.equal(r.status, 0)
  assert.match(fs.readFileSync(`${p}.md`, 'utf8'), /\| php \| fix \| lists \| 1\.50 \| 1\.08 \| - \| 1\.00 \| 7 \|/)
})

test('confirmed growth still fails and a remeasurement does not alter ratio cells', () => {
  const p = runFile('growth-confirmed', { ...ok, 'fix|lists-32k.crv|php-head': 10, 'fix|lists-128k.crv|php-head': 80,
    'fix|lists-32k.crv|php-base': 10, 'fix|lists-128k.crv|php-base': 40 })
  const run = JSON.parse(fs.readFileSync(p, 'utf8'))
  run.growthRemeasure = { 'fix|lists-32k.crv|php': {
    rounds: 7, ns: { head32: Array(7).fill(10e6), head128: Array(7).fill(80e6), base32: Array(7).fill(10e6), base128: Array(7).fill(40e6) },
  } }
  const beforeRatio = verdict({ ...run, growthRemeasure: undefined }).rows.map(r => r.php.ratio)
  const after = verdict(run)
  assert.deepEqual(after.rows.map(r => r.php.ratio), beforeRatio)
  assert.ok(after.failures.some(f => f.check === 'growth' && f.remeasure.exp.toFixed(2) === '1.50'))
})

test('an incomplete growth remeasurement cannot clear a failure', () => {
  const p = runFile('growth-retry-error', { ...ok, 'fix|lists-32k.crv|php-head': 10, 'fix|lists-128k.crv|php-head': 80 })
  const run = JSON.parse(fs.readFileSync(p, 'utf8'))
  run.growthRemeasure = { 'fix|lists-32k.crv|php': { rounds: 7, ns: { head32: [10e6], head128: [] }, err: 'head128: timeout' } }
  const v = verdict(run)
  assert.equal(v.pass, false)
  assert.equal(v.failures.find(f => f.check === 'growth').remeasure.err, 'head128: timeout')
})

test('a partial retry without an error still cannot clear the initial growth failure', () => {
  const p = runFile('growth-partial', { ...ok, 'fix|lists-32k.crv|php-head': 10, 'fix|lists-128k.crv|php-head': 80 })
  const run = JSON.parse(fs.readFileSync(p, 'utf8'))
  run.growthRemeasure = { 'fix|lists-32k.crv|php': { rounds: 7, ns: { head32: [10e6], head128: [40e6] } } }
  const v = verdict(run)
  assert.equal(v.pass, false)
  assert.equal(v.failures.find(f => f.check === 'growth').remeasure.complete, false)
})

test('the issue dry run names the title and the engine commit range', () => {
  const r = compare('issue', { ...ok, 'lint|prose-32k.crv|rs-head': 20, 'lint|prose-32k.crv|rs-base': 10 })
  const prev = path.join(dir, 'prev.json')
  fs.writeFileSync(prev, JSON.stringify({ pass: true, ref: 'next2', started: '2026-11-19T02:30:00Z', heads: { js: commit('a'), php: commit('d'), rs: commit('e') } }))
  const out = spawnSync(process.execPath, [path.join(H, 'issue.mjs'), '--verdict', r.files.verdict, '--report', r.files.md, '--repo', 'markup-carve/carve-bench', '--previous', prev, '--run-url', 'https://example.invalid/run/1', '--dry-run'],
    { encoding: 'utf8', env: { ...process.env, GH_TOKEN: '', GITHUB_TOKEN: '', PATH: '' } })
  assert.equal(out.status, 0, out.stderr)
  assert.match(out.stdout, /^DRY RUN: would run\n {2}gh issue create --repo markup-carve\/carve-bench --title "Perf gate: regression on next2"/)
  assert.match(out.stdout, /carve-rs: \[`eeeeeeee\.\.\.cccccccc`\]\(https:\/\/github\.com\/markup-carve\/carve-rs\/compare\/e{40}\.\.\.c{40}\)/)
  assert.match(out.stdout, /carve-js: `aaaaaaaa`, unchanged since the last green run/)
  assert.match(out.stdout, /\| ratio \| rs \| lint \| prose-32k \|/)
})

test('bench-cells selects the cells the nightly runs for the chosen ops and documents', () => {
  const files = ['includes-2k.crv', 'real-conformance.crv', 'table-2k.crv', 'table-128k.crv', 'prose-2k.crv']
  assert.deepEqual(cells(files, { ops: ['fmt', 'import', 'include'], docs: ['table', 'includes'] }).map(c => `${c.op}|${c.file}`),
    ['include|includes-2k.crv', 'fmt|table-128k.crv', 'import|html/table-128k.html', 'fmt|table-2k.crv', 'import|html/table-2k.html'])
  assert.deepEqual(cells(files, { docs: ['conformance'] }).map(c => c.op), OPS.filter(o => o !== 'include'))
  assert.deepEqual(cells(files, { ops: ['diff'] }).map(c => c.src), ['prose-2k.crv', 'real-conformance.crv'])
  assert.equal(cells(files).length, 2 + 4 * 7 + 2)
  assert.deepEqual(cells(files, { ops: ['diff'], docs: ['table', 'includes'] }).map(c => `${c.op}|${c.file}|${c.src}`),
    ['diff|diff/table-128k.crv|table-128k.crv', 'diff|diff/table-2k.crv|table-2k.crv'])
})

test('a subset run gets the full run\'s verdict for its cells', () => {
  const files = ['table-2k.crv', 'table-32k.crv', 'table-128k.crv', 'nesting-32k.crv', 'nesting-128k.crv', 'prose-2k.crv', 'real-conformance.crv']
  const full = {}
  let i = 0
  for (const c of cells(files)) for (const e of ['js', 'php', 'rs']) {
    // Deterministic spread: some cells over the ratio limit, quiet 2 KB cells, superlinear growth, one crash.
    const base = /128k/.test(c.src) ? 40 : /32k/.test(c.src) ? 10 : /-2k/.test(c.src) ? 0.3 : 3
    const head = base * [0.9, 1.05, 1.3, 1.6][(i++) % 4] * (c.op === 'fix' && /128k/.test(c.src) ? 1.8 : 1)
    full[`${c.op}|${c.src}|${e}-base`] = base
    full[`${c.op}|${c.src}|${e}-head`] = c.op === 'lint' && e === 'php' && /conformance/.test(c.src) ? 'panic' : head
  }
  const all = JSON.parse(fs.readFileSync(runFile('full', full), 'utf8'))
  const whole = verdict(all)
  assert.ok(['ratio', 'growth', 'error'].every(k => whole.failures.some(f => f.check === k)))
  const pick = [['js', ['fix', 'fmt'], ['nesting', 'table']], ['php', ['lint'], ['conformance', 'prose']], ['rs', undefined, ['table']], ['js', ['import'], undefined]]
  for (const [engine, ops, docs] of pick) {
    const keys = new Set(cells(files, { ops, docs }).map(c => `${c.op}|${c.src}|`))
    const sub = { ...all, cells: Object.fromEntries(Object.entries(all.cells).filter(([k]) => keys.has(k.replace(/[^|]*$/, '')) && k.split('|')[2].startsWith(`${engine}-`))) }
    const inSub = f => f.engine === engine && (!ops || ops.includes(f.op)) && (!docs || docs.includes(shape(f.doc.replace(/-\{32,128\}k$/, '-32k'))))
    const got = verdict(sub)
    assert.deepEqual(got.failures, whole.failures.filter(inSub), `${engine} ${ops} ${docs}`)
    assert.ok(got.failures.length > 0, `${engine} ${ops} ${docs} exercises a failure`)
    assert.equal(got.pass, got.failures.length === 0)
  }
})
