import assert from 'node:assert/strict'
import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { phpLanes, roundsOption } from './bench-options.mjs'
import { loadLanes } from './report.mjs'

test('--rounds takes a positive integer only', () => {
  assert.equal(roundsOption([]), 15)
  assert.equal(roundsOption(['--rounds', '7']), 7)
  for (const value of ['0', '-1', '1.5', 'nan', '', undefined]) assert.throws(() => roundsOption(['--rounds', value]), /positive integer/)
})

// A PHP whose -n run has OPcache or not; the JIT is on only with OPcache loaded and the tracing flags.
const php = (builtIn) => (args) => {
  if (args.at(-1).startsWith('echo (int) extension_loaded')) return builtIn ? '1' : '0'
  const loaded = builtIn || args.includes('zend_extension=opcache')
  return loaded && args.includes('opcache.jit=tracing') ? 'tracing' : 'off'
}

test('OPcache is loaded only where PHP does not have it built in', () => {
  assert.ok(phpLanes(php(false)).tracing.includes('zend_extension=opcache'))
  assert.ok(phpLanes(php(false)).off.includes('zend_extension=opcache'))
  assert.ok(!phpLanes(php(true)).tracing.includes('zend_extension=opcache'))
})

test('a lane without the requested JIT state stops the run', () => {
  assert.throws(() => phpLanes(() => 'off'), /JIT tracing: PHP reports off/)
})

test('a missing extension stops the run', () => {
  assert.throws(() => phpLanes(() => 'no intl'), /PHP reports no intl/)
})

test('the report refuses a tracing lane that was measured without the JIT', () => {
  const dir = mkdtempSync(join(tmpdir(), 'carve-bench-lanes-'))
  writeFileSync(join(dir, 'php-jit-tracing.json'), JSON.stringify({ jit: 'off' }))
  assert.throws(() => loadLanes(dir), /php-jit-tracing\.json was measured with JIT off/)
  writeFileSync(join(dir, 'php-jit-tracing.json'), JSON.stringify({ jit: 'tracing' }))
  assert.equal(loadLanes(dir).length, 1)
})
