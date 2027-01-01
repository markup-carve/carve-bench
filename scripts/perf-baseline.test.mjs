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

test('a cell exception with its own baseline applies to that cell and release only', () => {
  const limits = { ratio: 1.1, ratioByEngineCell: {
    js: { 'import|table-2k': { limit: 1.15, baseline: '0.2.3' } },
    rs: { 'import|chat-128k': { limit: 1.11, baseline: '0.2.3' } },
  } }
  const limit = (version, engine, op, doc) =>
    cellRatioLimit(limitsForBaseline(limits, { js: version, php: version, rs: version }), engine, op, 10, 5, 'instructions', doc)
  for (const [engine, doc, value] of [['js', 'table-2k', 1.15], ['rs', 'chat-128k', 1.11]]) {
    assert.equal(limit('0.2.3', engine, 'import', doc), value)
    assert.equal(limit('0.2.4', engine, 'import', doc), 1.1)
    assert.equal(limit('0.2.3', engine, 'fmt', doc), 1.1)
  }
  assert.equal(limit('0.2.3', 'js', 'import', 'lists-2k'), 1.1)
})
