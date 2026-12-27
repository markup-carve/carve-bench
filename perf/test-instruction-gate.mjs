import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { cells, compositeOps, orderForWarmup, verdict } from './gate.mjs'

const config = JSON.parse(fs.readFileSync(path.join(import.meta.dirname, 'config.json'), 'utf8'))
const sample = (op, file, engine, side, count, ms) => ({
  key: `${op}|${file}|${engine}-${side}`,
  value: { op, file, engine: `${engine}-${side}`, instructions: [count, count, count], ns: [ms * 1e6, ms * 1e6, ms * 1e6] },
})
const make = (...items) => ({ metric: 'instructions', config, cells: Object.fromEntries(items.map(x => [x.key, x.value])) })

test('small corpus cells warm each document shape before large cells', () => {
  const selected = orderForWarmup(cells(['prose-128k.crv', 'prose-32k.crv', 'prose-2k.crv', 'prose-8k.crv'], { ops: ['parse'] }))
  assert.deepEqual(selected.map(c => c.src), ['prose-2k.crv', 'prose-8k.crv', 'prose-32k.crv', 'prose-128k.crv'])
})

test('a 15 percent instruction increase fails exactly its cell', () => {
  const normal = [sample('parse', 'prose-8k.crv', 'js', 'base', 1e6, 2), sample('parse', 'prose-8k.crv', 'js', 'head', 1e6, 9)]
  const injected = [sample('lint', 'table-32k.crv', 'rs', 'base', 10e6, 10), sample('lint', 'table-32k.crv', 'rs', 'head', 11.5e6, 10)]
  const v = verdict(make(...normal, ...injected))
  assert.deepEqual(v.failures.map(f => [f.check, f.engine, f.op, f.doc]), [['ratio', 'rs', 'lint', 'table-32k']])
  assert.equal(v.rows.find(r => r.op === 'parse').js.headMs, 9)
})

test('PHP typed parse uses its engine-operation limit for every document size', () => {
  const items = ['prose-2k.crv', 'table-128k.crv'].flatMap(file => [
    sample('parse', file, 'php', 'base', 1e6, 2), sample('parse', file, 'php', 'head', 1.5e6, 2),
  ])
  items.push(sample('render', 'prose-8k.crv', 'php', 'base', 1e6, 2), sample('render', 'prose-8k.crv', 'php', 'head', 1.5e6, 2))
  items.push(sample('parse', 'prose-8k.crv', 'js', 'base', 1e6, 2), sample('parse', 'prose-8k.crv', 'js', 'head', 1.5e6, 2))
  const v = verdict(make(...items))
  assert.deepEqual(v.failures.map(f => [f.engine, f.op]), [['js', 'parse'], ['php', 'render']])
  assert.equal(v.rows.find(r => r.file === 'prose-2k.crv').php.limit, 1.6)
  assert.equal(v.rows.find(r => r.file === 'table-128k.crv').php.limit, 1.6)
  assert.equal(v.rows.find(r => r.op === 'render').php.limit, 1.1)
})

test('PHP source render and extension cells use their measured parse and render shares', () => {
  const items = ['render', 'ext'].flatMap(op => [
    sample(op, 'prose-8k.crv', 'php', 'base', 10e6, 2),
    sample(op, 'prose-8k.crv', 'php', 'head', 12.5e6, 2),
    sample(op, 'table-32k.crv', 'php', 'base', 20e6, 2),
    sample(op, 'table-32k.crv', 'php', 'head', 24e6, 2),
  ])
  items.push(sample('parse', 'prose-8k.crv', 'php', 'base', 5e6, 2))
  items.push(sample('parse', 'table-32k.crv', 'php', 'base', 4e6, 2))
  const v = verdict(make(...items))
  assert.deepEqual(v.failures.map(f => [f.op, f.doc]), [['render', 'table-32k'], ['ext', 'table-32k']])
  for (const op of ['render', 'ext']) {
    assert.ok(Math.abs(v.rows.find(r => r.op === op && r.file === 'prose-8k.crv').php.limit - 19 / 15) < 1e-12)
    assert.ok(Math.abs(v.rows.find(r => r.op === op && r.file === 'table-32k.crv').php.limit - 28.4 / 24) < 1e-12)
  }
})

test('composite cells collect parse in a render-only PHP run without changing other engines', () => {
  assert.deepEqual(compositeOps(['render', 'ext'], config.limits, ['php']), ['render', 'ext', 'parse'])
  assert.deepEqual(compositeOps(['render', 'ext'], config.limits, ['js']), ['render', 'ext'])
  assert.deepEqual(compositeOps(['fmt'], config.limits, ['php']), ['fmt'])
})

test('a render-only verdict uses parse counts without gating parse', () => {
  const run = make(
    sample('parse', 'prose-8k.crv', 'php', 'base', 5e6, 2),
    sample('parse', 'prose-8k.crv', 'php', 'head', 8.5e6, 2),
    sample('render', 'prose-8k.crv', 'php', 'base', 10e6, 2),
    sample('render', 'prose-8k.crv', 'php', 'head', 12.5e6, 2),
  )
  run.supplementalOps = ['parse']
  const v = verdict(run)
  assert.equal(v.pass, true)
  assert.deepEqual(v.rows.map(row => row.op), ['render'])
  assert.ok(Math.abs(v.rows[0].php.limit - 19 / 15) < 1e-12)
})

test('missing or invalid parse counts keep the ordinary limit', () => {
  const v = verdict(make(
    sample('parse', 'prose-8k.crv', 'php', 'base', 0, 2),
    sample('render', 'prose-8k.crv', 'php', 'base', 10e6, 2),
    sample('render', 'prose-8k.crv', 'php', 'head', 12e6, 2),
    sample('ext', 'table-32k.crv', 'php', 'base', 10e6, 2),
    sample('ext', 'table-32k.crv', 'php', 'head', 12e6, 2),
  ))
  assert.deepEqual(v.failures.map(f => f.op), ['render', 'ext'])
  assert.equal(v.rows.find(r => r.op === 'render').php.limit, 1.1)
  assert.equal(v.rows.find(r => r.op === 'ext').php.limit, 1.1)
})

test('elapsed time cannot fail an instruction-count cell', () => {
  const v = verdict(make(sample('render', 'prose-32k.crv', 'php', 'base', 5e6, 2), sample('render', 'prose-32k.crv', 'php', 'head', 5e6, 20)))
  assert.equal(v.pass, true)
  assert.equal(v.rows[0].php.ratio, 1)
})

test('2 KB instruction regressions gate even when the call is under 0.5 ms', () => {
  const v = verdict(make(sample('parse', 'prose-2k.crv', 'js', 'base', 1e6, 0.1), sample('parse', 'prose-2k.crv', 'js', 'head', 1.15e6, 0.1)))
  assert.equal(v.pass, false)
  assert.equal(v.failures[0].doc, 'prose-2k')
})

test('an even number of rounds averages the two middle ratios', () => {
  const head = sample('parse', 'prose-8k.crv', 'js', 'head', 100, 1)
  const base = sample('parse', 'prose-8k.crv', 'js', 'base', 100, 1)
  head.value.instructions = [100, 115]
  base.value.instructions = [100, 100]
  const v = verdict(make(head, base))
  assert.equal(v.rows[0].js.ratio, 1.075)
  assert.equal(v.pass, true)
})

test('paired rounds resist one baseline runtime spike', () => {
  const head = sample('parse', 'prose-8k.crv', 'js', 'head', 3e6, 1)
  const base = sample('parse', 'prose-8k.crv', 'js', 'base', 3e6, 1)
  head.value.instructions = [3.8e6, 3.1e6, 3.6e6]
  base.value.instructions = [3.2e6, 3.2e6, 5.6e6]
  const v = verdict(make(head, base))
  assert.equal(v.pass, true)
  assert.ok(v.rows[0].js.ratio < 1)
})

test('three rounds resist one Callgrind garbage collection spike in head', () => {
  const head = sample('parse', 'chat-2k.crv', 'js', 'head', 14e6, 1)
  const base = sample('parse', 'chat-2k.crv', 'js', 'base', 14e6, 1)
  head.value.instructions = [14.4e6, 81.3e6, 14.5e6]
  base.value.instructions = [14.4e6, 14.8e6, 14.6e6]
  const v = verdict(make(head, base))
  assert.equal(v.pass, true)
  assert.ok(v.rows[0].js.ratio < 1.1)
})

test('seven paired rounds resolve alternating garbage collections without hiding steady work', () => {
  const head = sample('fix', 'chat-2k.crv', 'js', 'head', 53e6, 1)
  const base = sample('fix', 'chat-2k.crv', 'js', 'base', 53e6, 1)
  head.value.instructions = [59e6, 53e6, 78e6]
  base.value.instructions = [53e6, 78e6, 53e6]
  assert.equal(verdict(make(head, base)).pass, false)
  head.value.instructions.push(53e6, 53e6, 53e6, 53e6)
  base.value.instructions.push(53e6, 53e6, 53e6, 53e6)
  assert.equal(verdict(make(head, base)).pass, true)
  head.value.instructions = Array(7).fill(60.95e6)
  base.value.instructions = Array(7).fill(53e6)
  assert.equal(verdict(make(head, base)).pass, false)
})

test('a stopped baseline uses the median of all head samples', () => {
  const head = sample('parse', 'prose-8k.crv', 'js', 'head', 100, 1)
  const base = sample('parse', 'prose-8k.crv', 'js', 'base', 210, 1)
  head.value.instructions = [100, 250, 250]
  base.value.instructions = [210]
  const v = verdict(make(head, base))
  assert.equal(v.pass, false)
  assert.equal(v.rows[0].js.ratio, 250 / 210)
})

test('a failed baseline cannot supply stale instruction samples', () => {
  const head = sample('parse', 'prose-8k.crv', 'js', 'head', 115, 1)
  const base = sample('parse', 'prose-8k.crv', 'js', 'base', 100, 1)
  base.value.err = 'timeout'
  const v = verdict(make(head, base))
  assert.equal(v.rows[0].js.ratio, undefined)
  assert.equal(v.failures.length, 0)
})

test('instruction growth above 1.2 still fails after confirmation', () => {
  const run = make(sample('fmt', 'table-32k.crv', 'rs', 'head', 1e6, 3), sample('fmt', 'table-128k.crv', 'rs', 'head', 6e6, 12))
  run.growthRemeasure = { 'fmt|table-32k.crv|rs': { rounds: 3, instructions: { head32: [1e6, 1e6, 1e6], head128: [6e6, 6e6, 6e6] } } }
  const v = verdict(run)
  assert.equal(v.failures[0].check, 'growth')
  assert.ok(v.failures[0].value > 1.2)
})
