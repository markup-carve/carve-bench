import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { spawnSync } from 'node:child_process'
import { cells, verdict } from './gate.mjs'
import { ORDINARY, ordinaryFiles, readyOrdinaryFiles } from './ordinary.mjs'

const file = (name, set = 'carve') => `ordinary/${set}/repo/${name}.crv`
const limits = { ratio: 1.1, exponent: 1.2, minMs: 0.5, ordinary: { ratio: 1.1, holds: { php: { 'fmt|ordinary-carve': { limit: 2.2, ticket: 'owner/repo#1' } } } } }
const run = (engine, op, counts) => ({
  metric: 'instructions', counter: 'perf', config: { limits },
  cells: Object.fromEntries(Object.entries(counts).flatMap(([name, [head, base]]) => [['head', head], ['base', base]].map(([side, n]) => [
    `${op}|${file(name)}|${engine}-${side}`,
    { op, file: file(name), engine: `${engine}-${side}`, ns: [1, 1, 1], ...(typeof n === 'string' ? { err: n, instructions: [] } : { instructions: [n, n, n] }) },
  ]))),
})
const failures = r => verdict(r).failures.map(f => [f.check, f.engine, f.op, f.doc])

test('the pinned files match their hashes and name a repository commit', () => {
  const manifest = JSON.parse(fs.readFileSync(path.join(ORDINARY, 'manifest.json'), 'utf8'))
  assert.equal(ordinaryFiles().length, 76)
  assert.equal(new Set(ordinaryFiles().map(f => f.name)).size, 76)
  assert.equal(manifest.files.filter(f => f.set === 'carve').length, 12)
  for (const f of manifest.files) assert.match(manifest.repositories[f.repository], /^[0-9a-f]{40}$/)
})

test('a changed copy of a pinned file is refused', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'carve-bench-ordinary-'))
  fs.mkdirSync(path.join(root, 'carve/repo'), { recursive: true })
  fs.writeFileSync(path.join(root, 'carve/repo/a.crv'), 'changed')
  fs.writeFileSync(path.join(root, 'manifest.json'), JSON.stringify({ files: [{ set: 'carve', repository: 'owner/repo', path: 'a.crv', sha256: '0'.repeat(64) }] }))
  assert.throws(() => ordinaryFiles(root), /differs from its pinned hash/)
})

test('a run selects whole sets and refuses a stale or missing generated copy', () => {
  const corpus = fs.mkdtempSync(path.join(os.tmpdir(), 'carve-bench-corpus-'))
  assert.throws(() => readyOrdinaryFiles(corpus), /missing or stale/)
  for (const { name, bytes } of ordinaryFiles()) {
    fs.mkdirSync(path.dirname(path.join(corpus, name)), { recursive: true })
    fs.writeFileSync(path.join(corpus, name), bytes)
  }
  assert.equal(readyOrdinaryFiles(corpus).length, 76)
  assert.equal(readyOrdinaryFiles(corpus, 'ordinary-carve').length, 12)
  assert.equal(readyOrdinaryFiles(corpus, 'prose').length, 0)
  fs.appendFileSync(path.join(corpus, ordinaryFiles()[0].name), 'x')
  assert.throws(() => readyOrdinaryFiles(corpus), /missing or stale/)
})

test('the reports show a crash as a failure and the notes before the first details block', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'carve-bench-report-'))
  const r = { ...run('js', 'fmt', { a: [1000, 1000], b: ['panic', 1000], c: ['refused', 1000] }), started: 'now', rounds: 3, load: [[0, 0, 0]], host: { cpus: 1, model: 'test' } }
  r.setup = { head: { js: { commit: 'a'.repeat(40) } }, baseline: { label: 'x', js: 'x', php: 'x', rs: 'x' } }
  fs.writeFileSync(path.join(dir, 'run.json'), JSON.stringify(r))
  const compared = spawnSync(process.execPath, [path.join(import.meta.dirname, 'compare.mjs'), path.join(dir, 'run.json')], { encoding: 'utf8' })
  assert.equal(compared.status, 1)
  assert.match(compared.stdout.split('<details>')[0], /c\.crv: left out of the sum/)
  assert.match(compared.stdout, /\| error \| js \| fmt \| ordinary\/carve\/repo\/b\.crv \|/)
})

test('ordinary files run parse and fmt only, and are selected by set or together', () => {
  const files = [file('a'), file('b', 'published'), 'prose-8k.crv']
  assert.deepEqual(cells(files).filter(c => c.src === file('a')).map(c => c.op), ['parse', 'fmt'])
  assert.equal(cells(files, { docs: ['ordinary'] }).length, 4)
  assert.deepEqual(cells(files, { docs: ['ordinary-published'], ops: ['fmt'] }).map(c => c.src), [file('b', 'published')])
  assert.ok(cells(files, { docs: ['prose'] }).every(c => c.src === 'prose-8k.crv'))
})

test('a single ordinary file cannot be selected for a limit of the whole set', () => {
  assert.throws(() => cells([file('a'), file('b')], { docs: ['prose', file('a')] }), /gated as a whole set, use ordinary-carve/)
})

test('an even number of rounds averages the middle counts of a file', () => {
  const r = run('js', 'fmt', { a: [1000, 1000] })
  for (const c of Object.values(r.cells)) c.instructions = [1000, 1200]
  assert.equal(verdict(r).sums[0].head, 1100)
})

test('the sum decides, not one slow file, and the slow file is listed', () => {
  const v = verdict(run('js', 'fmt', { small: [300, 100], large: [10000, 10000] }))
  assert.equal(v.pass, true)
  assert.equal(v.rows.length, 0)
  assert.deepEqual([v.sums[0].files, v.sums[0].head, v.sums[0].base], [2, 10300, 10100])
  assert.deepEqual(v.sums[0].worst.map(f => f.ratio), [3, 1])
})

test('a sum above 1.10 fails', () => {
  assert.deepEqual(failures(run('js', 'parse', { a: [1140, 1000], b: [1140, 1000] })), [['sum', 'js', 'parse', 'ordinary-carve']])
  assert.deepEqual(failures(run('js', 'parse', { a: [1100, 1000] })), [])
})

test('a hold passes at its value, fails above it and fails once it is not needed', () => {
  assert.deepEqual(failures(run('php', 'fmt', { a: [2150, 1000] })), [])
  assert.deepEqual(failures(run('php', 'fmt', { a: [2210, 1000] })), [['sum', 'php', 'fmt', 'ordinary-carve']])
  const { failures: [stale] } = verdict(run('php', 'fmt', { a: [1050, 1000] }))
  assert.equal(stale.check, 'hold')
  assert.match(stale.detail, /remove the hold for owner\/repo#1/)
  assert.deepEqual(failures(run('php', 'parse', { a: [1200, 1000] })), [['sum', 'php', 'parse', 'ordinary-carve']])
})

test('a file without both counts leaves the sum on both sides and is reported', () => {
  const v = verdict(run('rs', 'fmt', { a: [1000, 1000], b: ['refused', 5000] }))
  assert.equal(v.pass, true)
  assert.equal(v.sums[0].base, 1000)
  assert.match(v.notes[0], /b\.crv: left out of the sum \(head errors: refused\)/)
  assert.deepEqual(failures(run('rs', 'fmt', { a: [1000, 1000], b: ['panic', 5000] })), [['error', 'rs', 'fmt', file('b')]])
  assert.deepEqual(failures(run('rs', 'fmt', { a: ['refused', 1000] })), [['error', 'rs', 'fmt', 'ordinary-carve']])
})

test('a set with an unusable sample is not judged on the files that are left', () => {
  const r = run('php', 'fmt', { a: [1400, 1000], b: [1000, 1000] })
  r.cells[`fmt|${file('a')}|php-head`].instructions = [1400, 0, 1400]
  const v = verdict(r)
  assert.deepEqual([v.failures, v.gated, v.sums[0].ratio], [[], 0, undefined])
  assert.match(v.incomplete[0], /a sample is zero or missing/)
  r.cells[`fmt|${file('b')}|php-head`] = { ...r.cells[`fmt|${file('b')}|php-head`], err: 'panic' }
  assert.deepEqual(failures(r), [['error', 'php', 'fmt', file('b')]])
})

test('one sum never mixes instruction counters', () => {
  const r = run('js', 'fmt', { a: [1000, 1000], b: [1000, 1000] })
  r.cells[`fmt|${file('b')}|js-head`].counter = 'callgrind'
  assert.throws(() => verdict(r), /unlike instruction counters/)
})
