// Run with `node perf/test-injection.mjs` on a host with perf counters.
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import readline from 'node:readline'
import { spawn } from 'node:child_process'
import { Counter } from './count.mjs'
import { verdict } from './gate.mjs'

const H = import.meta.dirname
const config = JSON.parse(fs.readFileSync(path.join(H, 'config.json'), 'utf8'))
const counter = new Counter('perf', fs.mkdtempSync(path.join(os.tmpdir(), 'perf-injection-')))
const drivers = {}
for (const side of ['head', 'base']) {
  const p = spawn('node', [path.join(H, 'drivers/drv-injection.mjs'), side], { stdio: ['pipe', 'pipe', 'inherit'] })
  const rl = readline.createInterface({ input: p.stdout })
  const pending = []
  rl.on('line', line => pending.shift()(JSON.parse(line)))
  drivers[side] = { p, ask: req => new Promise(resolve => { pending.push(resolve); p.stdin.write(JSON.stringify(req) + '\n') }) }
}
const run = { metric: 'instructions', config, cells: {} }
for (let round = 0; round < 3; round++) {
  for (const [op, file] of [['parse', 'prose-8k.crv'], ['fmt', 'table-32k.crv']]) {
    for (const side of round % 2 ? ['base', 'head'] : ['head', 'base']) {
      const d = drivers[side], key = `${op}|${file}|js-${side}`
      await d.ask({ op, file, reps: 0, warm: round === 0 ? 5 : 0 })
      const a = await counter.measure(`js-${side}`, d, { op, file, reps: 5, warm: 0 })
      const c = run.cells[key] ??= { op, file, engine: `js-${side}`, instructions: [], ns: [] }
      c.instructions.push(a.instructions)
      c.ns.push(a.ns.reduce((s, n) => s + n, 0) / a.ns.length)
    }
  }
}
for (const d of Object.values(drivers)) d.p.stdin.end()
const v = verdict(run)
console.log(JSON.stringify({ ratios: v.rows.map(r => [r.op, r.file, r.js.ratio]), failures: v.failures }, null, 2))
if (v.failures.length !== 1 || v.failures[0].op !== 'fmt' || v.failures[0].doc !== 'table-32k') process.exitCode = 1
