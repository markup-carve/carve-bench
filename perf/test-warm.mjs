import assert from 'node:assert/strict'
import { test } from 'node:test'
import { warmCount } from './warm.mjs'

test('Rust warms both sides for every document size before the first count', () => {
  for (const side of ['head', 'base']) {
    for (let shape = 0; shape < 250; shape++) {
      for (const size of [2, 8, 32, 128]) {
        const file = `shape-${shape}-${size}k.crv`
        assert.equal(warmCount(`rs-${side}`, 0, file), 10)
        assert.equal(warmCount(`rs-${side}`, 1, file), 0)
      }
    }
  }
})

test('other engines keep their warm-up policy', () => {
  assert.equal(warmCount('js-head', 0, 'shape-2k.crv'), 10)
  assert.equal(warmCount('js-base', 0, 'shape-8k.crv'), 2)
  assert.equal(warmCount('php-head', 0, 'shape-2k.crv'), 1)
})
