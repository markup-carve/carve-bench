// The tables in llm/README.md are typed by hand; this keeps them equal to the committed results.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import test from 'node:test'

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
