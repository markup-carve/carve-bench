import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import test from 'node:test'

const driver = path.join(path.dirname(new URL(import.meta.url).pathname), 'drivers/drv-php.php')

test('PHP driver collects cyclic garbage before the next cell warms up', t => {
  if (spawnSync('php', ['-v']).error) return t.skip('PHP is unavailable')
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'carve-php-driver-'))
  fs.writeFileSync(path.join(dir, 'first.crv'), 'first')
  fs.writeFileSync(path.join(dir, 'second.crv'), 'second')
  const autoload = path.join(dir, 'autoload.php')
  const counterSource = path.join(dir, 'counter.c')
  const counter = path.join(dir, 'counter.so')
  const calls = path.join(dir, 'calls.txt')
  fs.writeFileSync(counterSource, 'void count_begin(void) {} unsigned long long count_end(void) { return 1; }\n')
  const compiled = spawnSync('cc', ['-shared', '-fPIC', '-o', counter, counterSource], { encoding: 'utf8' })
  assert.equal(compiled.status, 0, compiled.stderr)
  fs.writeFileSync(autoload, `<?php
namespace MarkupCarve\\Carve;
class FakeFFI {
    public static function cdef(string $signature, string $library): object {
        return new class {
            public function count_begin(): void {}
            public function count_end(): int { return 1; }
        };
    }
}
if (!class_exists('FFI')) class_alias(FakeFFI::class, 'FFI');
class Sentinel {
    public function __destruct() { CarveConverter::$collected = true; }
}
class CarveConverter {
    public static bool $collected = false;
    public static function toCarve(string $source): string {
        if ($source === 'second' && !self::$collected) {
            throw new \\RuntimeException('previous cell garbage remains');
        }
        if ($source === 'second') {
            file_put_contents(getenv('CALL_LOG'), "call\\n", FILE_APPEND);
        }
        $cycle = new \\stdClass();
        $cycle->self = $cycle;
        $cycle->sentinel = new Sentinel();
        return $source;
    }
}
namespace MarkupCarve\\Carve\\Lint;
class DocumentLinter {}
`)
  const requests = [
    JSON.stringify({ op: 'fmt', file: 'first.crv', warm: 1, reps: 1 }),
    JSON.stringify({ op: 'fmt', file: 'second.crv', warm: 0, reps: 1, measure: true }),
    'G',
    'R',
  ].join('\n') + '\n'
  const run = spawnSync('php', ['-d', 'zend.enable_gc=1', '-d', 'ffi.enable=1', driver, '0.1', autoload, dir], {
    input: requests, encoding: 'utf8', env: { ...process.env, PERF_COUNT_SO: counter, CALL_LOG: calls },
  })
  assert.equal(run.status, 0, run.stderr)
  const replies = run.stdout.trim().split('\n').filter(line => !['READY', 'DONE'].includes(line)).map(line => JSON.parse(line))
  assert.equal(replies.length, 2)
  for (const reply of replies) assert.equal(reply.ns?.length, 1, JSON.stringify(reply))
  assert.equal(replies[1].instructions, 1)
  assert.equal(fs.readFileSync(calls, 'utf8'), 'call\ncall\n')
})
