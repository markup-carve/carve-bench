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
  fs.writeFileSync(autoload, `<?php
namespace MarkupCarve\\Carve;
class Sentinel {
    public function __destruct() { CarveConverter::$collected = true; }
}
class CarveConverter {
    public static bool $collected = false;
    public static function toCarve(string $source): string {
        if ($source === 'second' && !self::$collected) {
            throw new \\RuntimeException('previous cell garbage remains');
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
  const requests = ['first.crv', 'second.crv'].map(file => JSON.stringify({ op: 'fmt', file, warm: 1, reps: 1 })).join('\n') + '\n'
  const run = spawnSync('php', ['-d', 'zend.enable_gc=1', driver, '0.1', autoload, dir], { input: requests, encoding: 'utf8' })
  assert.equal(run.status, 0, run.stderr)
  const replies = run.stdout.trim().split('\n').map(line => JSON.parse(line))
  assert.equal(replies.length, 2)
  for (const reply of replies) assert.equal(reply.ns?.length, 1, JSON.stringify(reply))
})
