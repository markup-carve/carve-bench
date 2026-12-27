// The tables in llm/README.md are typed by hand; this keeps them equal to the committed results.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import test from 'node:test'

import { contains } from '../llm/match.mjs'

const folder = join(import.meta.dirname, '../llm')
const readme = readFileSync(join(folder, 'README.md'), 'utf8')
const results = (name) => JSON.parse(readFileSync(join(folder, `results/${name}.json`), 'utf8'))
const has = (line) => assert.ok(readme.includes(line), `llm/README.md lacks: ${line}`)

test('round trip and token figures match the results', () => {
  const trip = results('round-trip')
  has(`${trip.exactRoundTrips.toLocaleString('en-US')} of ${trip.tables.toLocaleString('en-US')} tables`)
  has(`for the ${trip.withMergedCells} tables with merged cells`)
  for (const [name, t] of Object.entries(results('tokens').averageTokens)) {
    has(`| ${name} | ${['html', 'html-min', 'markdown', 'ltem', 'carve'].map((format) => Math.round(t[format])).join(' | ')} |`)
  }
})

test('model figures match the results', () => {
  const names = { 'claude-haiku-5-5': 'Claude Haiku 5.5', 'claude-sonnet-5-6': 'Claude Sonnet 5.6' }
  for (const [model, { reading, writing }] of Object.entries(results('models'))) {
    const name = names[model] ?? model
    has(`| ${name} | ${['html', 'gfm', 'ltem', 'carve'].map((format) => reading[format].correct).join(' | ')} |`)
    if (model.startsWith('qwen')) {
      const { html, gfm, ltem, carve } = reading
      has(`${html.containing} with HTML, ${gfm.containing} with Markdown, ${ltem.containing} with LTEM and ${carve.containing} with Carve`)
    }
    has(`| ${name} | ${[writing.withoutCard, writing.withCard].map((arm) => `${arm.complete} of ${arm.documents}`).join(' | ')} |`)
  }
})

test('an answer contains its reference only as a whole number', () => {
  for (const said of ['705 units', '$705', '705.', 'approx. 705 units', '705. 3 items remain']) assert.ok(contains(said, '705'), said)
  for (const said of ['1705', '7051', '705.5', '0.705', '.705', '1,705', '705e3', '2e705']) assert.ok(!contains(said, '705'), said)
  assert.ok(contains('$2,847.5 B', '2847.5'))
  for (const said of ['-12.8%', '\u221212.8%', 'a return of -12.8']) assert.ok(!contains(said, '12.8'), said)
  for (const said of ['10-12.8', '12.8-14', 'gain - 12.8%']) assert.ok(contains(said, '12.8'), said)
  assert.ok(contains('-12.8%', '-12.8'))
  for (const said of ['1.898 × 10²⁷⁵ kg', '2.898 × 10²⁷']) assert.ok(!contains(said, '1.898×10²⁷'), said)
  for (const said of ['1 × 10^3', '3 × 10^5', '3 × 10⁵', '3²']) assert.ok(!contains(said, '3'), said)
  assert.ok(contains('1.898 × 10²⁷ kg', '1.898×10²⁷'))
  // U+212B, the angstrom sign, lowercases to the letter å.
  assert.ok(contains('5.998 \u212b', '5.998å'))
})
