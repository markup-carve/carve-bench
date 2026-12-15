import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { cellRatioLimit, compositeOps, limitsForBaseline } from '../perf/gate.mjs'

test('PHP allowances apply only to the release that predates the typed parser and writer', () => {
  const { limits, baseline } = JSON.parse(readFileSync(new URL('../perf/config.json', import.meta.url)))
  const current = limitsForBaseline(limits, { php: baseline.php.version })
  const previous = limitsForBaseline(limits, { php: '0.2.0' })
  const limit = (rules, op) => cellRatioLimit(rules, 'php', op, 10, 5, 'instructions', 'conformance')
  for (const op of ['parse', 'render', 'ext', 'fmt']) assert.equal(limit(current, op), 1.1)
  assert.deepEqual(compositeOps(['render'], current, ['php']), ['render'])
  assert.equal(limit(previous, 'parse'), 1.6)
  assert.equal(limit(previous, 'fmt'), 1.5)
  assert.deepEqual(compositeOps(['render'], previous, ['php']), ['render', 'parse'])
})
