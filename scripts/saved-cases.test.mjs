import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { gzipSync } from 'node:zlib'
import { savedCases } from '../fidelity/html-to-markdown/saved-cases.mjs'

test('the committed fidelity archive can be replayed', () => {
  const cases = savedCases(readFileSync(new URL('../fidelity/html-to-markdown/results/outputs.json.gz', import.meta.url)))
  assert.deepEqual(new Set(cases.map(c => c.set)), new Set(['commonmark', 'gfm', 'readmes']))
})

test('replay rejects empty or malformed input before conversion', () => {
  const item = { id: 'example', set: 'commonmark', section: '', html: '' }
  const archive = cases => gzipSync(JSON.stringify({ cases }))
  assert.deepEqual(savedCases(archive([item])), [item])
  for (const cases of [null, [], [null], [item, {}], [{ ...item, html: undefined }], [{ ...item, set: 'other' }]]) {
    assert.throws(() => savedCases(archive(cases)), /Invalid or empty saved fidelity corpus/)
  }
})
