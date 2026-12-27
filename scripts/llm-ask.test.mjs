import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { join } from 'node:path'
import { test } from 'node:test'

test('a worker count that would send nothing is refused', () => {
  for (const count of ['0', '-1', '1.5', 'nan']) {
    const { status, stderr } = spawnSync(process.execPath, [join(import.meta.dirname, '../llm/ask.mjs'), '--model', 'test', `--parallel=${count}`], { encoding: 'utf8' })
    assert.equal(status, 1)
    assert.match(stderr, /--parallel must be a positive integer/)
  }
})
