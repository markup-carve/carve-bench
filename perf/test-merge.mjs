import { test } from 'node:test'
import assert from 'node:assert/strict'
import { assertFull, mergeRuns } from './merge.mjs'
import { verdict } from './gate.mjs'

const config = { limits: { ratio: 1.1, exponent: 1.2, minMs: 0.5 } }
const setup = { baseline: { label: '0.2.0' }, head: { js: { commit: 'abc' } } }
const cell = (op, side, count) => ({ op, file: `${op}-8k.crv`, engine: `js-${side}`, instructions: [count, count], ns: [1e6, 1e6] })
const shard = (op, head, base) => ({
  started: '2026-12-05T00:00:00Z', ended: '2026-12-05T00:01:00Z', metric: 'instructions', counter: 'callgrind',
  host: { cpus: 4, model: 'test' }, rounds: 2, config, setup, engines: ['js-head', 'js-base'], load: [[0, 0, 0]],
  cells: { [`${op}|${op}-8k.crv|js-head`]: cell(op, 'head', head), [`${op}|${op}-8k.crv|js-base`]: cell(op, 'base', base) },
})

test('one merged verdict catches a regression in only one shard', () => {
  const run = mergeRuns([shard('parse', 100, 100), shard('lint', 115, 100)])
  const result = verdict(run)
  assert.equal(Object.keys(run.cells).length, 4)
  assert.deepEqual(result.failures.map(f => [f.engine, f.op]), [['js', 'lint']])
  assert.equal(run.shards.length, 2)
  assert.equal(run.cells['lint|lint-8k.crv|js-head'].counter, 'callgrind')
})

test('a mixed-counter head and baseline pair is rejected', () => {
  const run = mergeRuns([shard('parse', 100, 100)])
  run.cells['parse|parse-8k.crv|js-base'].counter = 'perf'
  assert.throws(() => verdict(run), /unlike instruction counters/)
})

test('a direct unmerged run reports its counter', () => {
  const run = shard('parse', 115, 100)
  run.counter = 'perf'
  assert.equal(verdict(run).failures[0].counter, 'perf')
})

test('a mixed-counter growth pair is rejected', () => {
  const small = shard('parse', 100, 100)
  const large = shard('parse', 100, 100)
  small.cells = Object.fromEntries(Object.entries(small.cells).map(([key, value]) => [key.replace('-8k.', '-32k.'), { ...value, file: 'parse-32k.crv' }]))
  large.cells = Object.fromEntries(Object.entries(large.cells).map(([key, value]) => [key.replace('-8k.', '-128k.'), { ...value, file: 'parse-128k.crv' }]))
  large.counter = 'perf'
  assert.throws(() => verdict(mergeRuns([small, large])), /unlike instruction counters/)
})

test('merge rejects duplicate cells and mismatched engine refs', () => {
  assert.throws(() => mergeRuns([shard('parse', 100, 100), shard('parse', 100, 100)]), /duplicate perf cell/)
  const other = shard('lint', 100, 100)
  other.setup = { ...setup, head: { js: { commit: 'different' } } }
  assert.throws(() => mergeRuns([shard('parse', 100, 100), other]), /different js head/)
})

test('merge discards duplicate supplemental parse cells from render shards', () => {
  const parse = shard('parse', 150, 100)
  const render = shard('render', 125, 100)
  render.cells['parse|render-8k.crv|js-base'] = { ...cell('parse', 'base', 40), file: 'render-8k.crv' }
  render.supplementalOps = ['parse']
  const otherRender = shard('ext', 130, 100)
  otherRender.cells['parse|render-8k.crv|js-base'] = render.cells['parse|render-8k.crv|js-base']
  otherRender.supplementalOps = ['parse']
  const merged = mergeRuns([parse, render, otherRender])
  assert.equal(Object.keys(merged.cells).length, 6)
  assert.deepEqual(merged.supplementalOps, [])
})

test('a merged render limit uses its own shard parse count when counters differ', () => {
  const phpConfig = { limits: { ratio: 1.1, ratioByEngineOperation: { php: { parse: 1.6 } }, exponent: 1.2, minMs: 0.5 } }
  const parse = shard('parse', 750, 500)
  const render = shard('render', 125, 100)
  for (const run of [parse, render]) {
    run.config = phpConfig
    run.setup = { baseline: setup.baseline, head: { php: { commit: 'abc' } } }
  }
  parse.counter = 'callgrind'
  render.counter = 'perf'
  parse.cells = Object.fromEntries(['head', 'base'].map(side => [`parse|prose-8k.crv|php-${side}`, {
    op: 'parse', file: 'prose-8k.crv', engine: `php-${side}`, instructions: [500, 500], ns: [1e6, 1e6],
  }]))
  render.cells = Object.fromEntries(['head', 'base'].map(side => [`render|prose-8k.crv|php-${side}`, {
    op: 'render', file: 'prose-8k.crv', engine: `php-${side}`, instructions: [side === 'head' ? 125 : 100, side === 'head' ? 125 : 100], ns: [1e6, 1e6],
  }]))
  render.cells['parse|prose-8k.crv|php-base'] = {
    op: 'parse', file: 'prose-8k.crv', engine: 'php-base', instructions: [50, 50], ns: [1e6, 1e6],
  }
  render.supplementalOps = ['parse']
  const merged = mergeRuns([parse, render])
  const result = verdict(merged)
  assert.ok(Math.abs(result.rows.find(row => row.op === 'render').php.limit - 1.2666666666666666) < 1e-12)
  assert.equal(result.pass, true)
})

test('a partial set of operation shards cannot become a full verdict', () => {
  const run = mergeRuns([shard('parse', 100, 100), shard('lint', 100, 100)])
  run.files = ['parse-8k.crv', 'lint-8k.crv']
  assert.throws(() => assertFull(run), /incomplete perf run/)
})
