import assert from 'node:assert/strict'
import { test } from 'node:test'
import { cells, driversFor, ENG, verdict } from './gate.mjs'
import { assertFull } from './merge.mjs'

const files = ['incomplete-attributes-32k.crv', 'incomplete-attributes-128k.crv']
const names = ENG.flatMap(e => [`${e}-head`, `${e}-base`])

test('only the head parse drivers read the incomplete attribute family', () => {
  const stress = cells(files)
  assert.deepEqual(stress.map(c => c.op), ['parse', 'parse'])
  for (const c of stress) assert.deepEqual(driversFor(c, names), ['js-head', 'php-head', 'rs-head'])
  assert.deepEqual(cells(files, { ops: ['render'], docs: ['incomplete-attributes'] }), [])
  for (const c of cells(['prose-32k.crv'])) assert.deepEqual(driversFor(c, names), names)
})

test('the full run requires every head and catches a quadratic parser without a release sample', () => {
  const run = { files, metric: 'instructions', config: { limits: { exponent: 1.2, ratio: 1.1 } }, cells: {} }
  for (const engine of ['js-head', 'php-head', 'rs-head']) {
    for (const file of files) {
      const n = file === files[0] ? 1 : 4
      const count = engine === 'php-head' ? n * n : n
      run.cells[`parse|${file}|${engine}`] = { op: 'parse', file, engine, instructions: [count, count, count] }
    }
  }
  assertFull(run)
  const result = verdict(run)
  assert.equal(result.growth.length, 3)
  assert.deepEqual(result.failures.map(f => [f.check, f.engine, f.value]), [['growth', 'php', 2]])
  delete run.cells[`parse|${files[0]}|js-head`]
  assert.throws(() => assertFull(run), /incomplete perf run/)
})
