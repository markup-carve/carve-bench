import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { execFileSync } from 'node:child_process'

test('Rust head and release manifests have independent dependency graphs', () => {
  const work = fs.mkdtempSync(path.join(os.tmpdir(), 'carve-bench-rs-manifests-'))
  const checkout = path.join(work, 'checkout')
  fs.mkdirSync(checkout)
  execFileSync(process.execPath, [path.join(import.meta.dirname, 'setup.mjs'), '--rs', checkout, '--work', work, '--rs-manifest-only'])

  const head = fs.readFileSync(path.join(work, 'rs-head/Cargo.toml'), 'utf8')
  const base = fs.readFileSync(path.join(work, 'rs-base/Cargo.toml'), 'utf8')
  assert.match(head, /^head = \{ package = "carve-lang", path = /m)
  assert.doesNotMatch(head, /^base = /m)
  assert.match(base, /^base = \{ package = "carve-lang", version = "=0\.2\.0" \}/m)
  assert.doesNotMatch(base, /^head = /m)
})
