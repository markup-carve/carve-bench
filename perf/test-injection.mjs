// Run with `node perf/test-injection.mjs` on a host with perf counters.
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import readline from 'node:readline'
import { execFileSync, spawn } from 'node:child_process'
import { Counter } from './count.mjs'
import { verdict } from './gate.mjs'

const H = import.meta.dirname
const config = JSON.parse(fs.readFileSync(path.join(H, 'config.json'), 'utf8'))
const mode = process.argv[2] || 'perf'
const work = fs.mkdtempSync(path.join(os.tmpdir(), 'perf-injection-'))
const counter = new Counter(mode, work)
const binary = path.join(work, 'drv-injection')
execFileSync('cc', ['-O2', ...(mode === 'callgrind' ? ['-DCALLGRIND'] : []), '-o', binary, path.join(H, 'drivers/drv-injection.c'), path.join(H, 'drivers/count-native.c')], { stdio: 'inherit' })
const drivers = {}
for (const side of ['head', 'base']) {
  const [cmd, args] = counter.driverCommand(`js-${side}`, binary, [side])
  const p = spawn(cmd, args, { stdio: ['pipe', 'pipe', 'inherit'] })
  const rl = readline.createInterface({ input: p.stdout })
  const pending = []
  rl.on('line', line => pending.shift()(line))
  const next = () => new Promise(resolve => pending.push(resolve))
  drivers[side] = { p, pulse: () => p.stdin.write('P\n'), ask: async (req, hooks = {}) => {
    const first = next()
    p.stdin.write(JSON.stringify(req) + '\n')
    const initial = await first
    if (!req.measure || initial !== 'READY') return JSON.parse(initial)
    await hooks.start?.()
    const done = next()
    p.stdin.write('G\n')
    if (await done !== 'DONE') throw new Error('test driver did not finish')
    await hooks.stop?.()
    const last = next()
    p.stdin.write('R\n')
    return JSON.parse(await last)
  } }
}
const run = { metric: 'instructions', config, cells: {} }
for (let round = 0; round < 3; round++) {
  for (const [op, file] of [['parse', 'prose-8k.crv'], ['fmt', 'table-32k.crv']]) {
    for (const side of round % 2 ? ['base', 'head'] : ['head', 'base']) {
      const d = drivers[side], key = `${op}|${file}|js-${side}`
      await d.ask({ op, file, reps: 0, warm: round === 0 ? 10 : 0 })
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
