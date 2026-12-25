// Round-robin orchestrator: node perf/orch.mjs <out.json> [--work perf/.work] [--rounds N] [--reps N] [--filter s]
//   [--engines js,php,rs] [--ops fmt,import,...] [--docs table,prose,...]
// One long-lived driver per engine and side (head checkout, pinned base), interleaved per cell.
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { spawn } from 'node:child_process'
import readline from 'node:readline'
import { cells as select, compositeOps, driversFor, limitsForBaseline, orderForWarmup, verdict } from './gate.mjs'
import { available, Counter } from './count.mjs'
import { warmCount } from './warm.mjs'
import { ordinaryFiles, ordinarySet } from './ordinary.mjs'
const H = path.dirname(new URL(import.meta.url).pathname)
const argv = process.argv.slice(2)
const opt = (name, d) => { const i = argv.indexOf(`--${name}`); return i >= 0 ? argv[i + 1] : d }
const out = argv[0]
if (!out || out.startsWith('--')) throw new Error('usage: orch.mjs <out.json> [--work dir] [--rounds N] [--reps N] [--filter s] [--engines list] [--ops list] [--docs list]')
const config = JSON.parse(fs.readFileSync(path.join(H, 'config.json'), 'utf8'))
const work = path.resolve(opt('work', path.join(H, '.work')))
const mode = opt('counter') || available()
if (!['perf', 'callgrind'].includes(mode)) throw new Error(`unknown counter ${mode}`)
const counter = new Counter(mode, path.join(work, 'counts'))
const setup = JSON.parse(fs.readFileSync(path.join(work, 'setup.json'), 'utf8'))
config.limits = limitsForBaseline(config.limits, setup.baseline)
const requestedRounds = +opt('rounds', config.run.rounds)
if (!Number.isInteger(requestedRounds) || requestedRounds < 1) throw new Error('--rounds must be a positive integer')
const rounds = requestedRounds
const per = +opt('reps', config.run.reps), filter = opt('filter', '')
const { slowSeconds, settleFactor } = config.run
const list = name => opt(name) ? opt(name).split(',').map(s => s.trim()).filter(Boolean) : undefined
const only = list('engines')
const C = setup.corpus, D = setup.drivers, api = setup.baseline.api
const php = ['-d', 'memory_limit=4G', '-d', 'opcache.enable_cli=1', '-d', 'opcache.jit=disable', '-d', 'default_socket_timeout=-1']
const ALL = {
  'js-head': ['node', [path.join(H, 'drivers/drv-js.mjs'), '0.2', D.js?.head, C]],
  'js-base': ['node', [path.join(H, 'drivers/drv-js.mjs'), api, D.js?.base, C]],
  'php-head': ['php', [...php, path.join(H, 'drivers/drv-php.php'), '0.2', D.php?.head, C]],
  'php-base': ['php', [...php, path.join(H, 'drivers/drv-php.php'), api, D.php?.base, C]],
  'rs-head': [D.rs?.head, ['head', C, D.rs?.rules]],
  'rs-base': [D.rs?.base, ['base', C, D.rs?.rules]],
}
for (const e of only || []) if (!setup.head[e]) throw new Error(`--engines ${e}: not in ${path.join(work, 'setup.json')}`)
const ENGINES = Object.fromEntries(Object.entries(ALL).filter(([n]) => (only || Object.keys(setup.head)).includes(n.split('-')[0])))
let closing = false
function start(name) {
  const [cmd, args] = ENGINES[name]
  const [measuredCmd, measuredArgs] = counter.driverCommand(name, cmd, args)
  const p = spawn(measuredCmd, measuredArgs, { stdio: ['pipe', 'pipe', 'inherit'] })
  const rl = readline.createInterface({ input: p.stdout })
  const d = { p, waiters: [] }
  rl.on('line', l => { const w = d.waiters.shift(); if (w) w(l) })
  p.on('exit', (code, sig) => {
    for (const w of d.waiters.splice(0)) w(JSON.stringify({ err: d.timedOut ? 'timeout' : 'driver died' }))
    if (closing) return
    console.error(`driver ${name} exited code ${code} signal ${sig}${d.timedOut ? ' (timeout)' : ''}, restarting`)
    drivers[name] = start(name)
  })
  d.pulse = () => p.stdin.write('P\n')
  d.ask = async (req, hooks = {}) => {
    // Valgrind multiplies elapsed time; keep a bounded timeout without calling that an engine hang.
    const deadline = mode === 'callgrind' ? 240000 : 60000
    // Counted PHP requests warm once more after resetting their allocator outside the counter.
    const warm = (req.warm || 0) + (req.measure && name.startsWith('php-') && !req.warm ? 1 : 0)
    const t = setTimeout(() => { d.timedOut = true; p.kill('SIGKILL') }, deadline * Math.max(1, req.reps + warm))
    const line = () => new Promise(resolve => d.waiters.push(resolve))
    try {
      const first = line()
      p.stdin.write(JSON.stringify(req) + '\n')
      const initial = await first
      if (!req.measure || initial !== 'READY') return JSON.parse(initial)
      await hooks.start?.()
      const done = line()
      p.stdin.write('G\n')
      const result = await done
      if (result !== 'DONE') return JSON.parse(result)
      await hooks.stop?.()
      const final = line()
      p.stdin.write('R\n')
      return JSON.parse(await final)
    } finally { clearTimeout(t) }
  }
  return d
}
const drivers = {}
for (const n of Object.keys(ENGINES)) drivers[n] = start(n)
const files = [...fs.readdirSync(C).filter(f => f.endsWith('.crv')), ...ordinaryFiles().map(f => f.name)].filter(f => f.includes(filter)).sort()
const requestedOps = list('ops')
const measuredOps = compositeOps(requestedOps, config.limits, Object.keys(setup.head))
const cells = orderForWarmup(select(files, { ops: measuredOps, docs: list('docs') }))
if (!cells.length) throw new Error('no cells selected')
const res = { started: new Date().toISOString(), metric: 'instructions', counter: mode, host: { cpus: os.cpus().length, model: os.cpus()[0]?.model, node: process.version }, setup: { head: setup.head, baseline: setup.baseline }, config, rounds, engines: Object.keys(ENGINES), files, load: [os.loadavg()], cells: {}, supplementalOps: measuredOps?.filter(op => !requestedOps?.includes(op)) || [] }
const skip = new Set()
const names = Object.keys(ENGINES)
const med = a => { const s = [...a].sort((x, y) => x - y); return s[s.length >> 1] }
// The first JS call after one warm call still settles the heap; the second is steady.
const failed = (key, c, e, err) => { skip.add(key); res.cells[key] = { op: c.op, file: c.src, engine: e, err, ns: [], instructions: [] } }
async function warmUp(e, c) {
  const key = `${c.op}|${c.src}|${e}`
  const warm = await drivers[e].ask({ op: c.op, file: c.file, reps: 0, warm: warmCount(e, 0, c.src) })
  if (warm.err) failed(key, c, e, warm.err)
}
async function sample(e, c) {
  const key = `${c.op}|${c.src}|${e}`
  if (skip.has(key)) return
  const warm = await drivers[e].ask({ op: c.op, file: c.file, reps: 0, warm: 0 })
  if (warm.err) return failed(key, c, e, warm.err)
  const previous = res.cells[key]?.ns?.at(-1)
  // JS keeps its repetitions on slow cells under perf: the count is the fewest of them.
  const reps = mode === 'callgrind' ? 1 : e.startsWith('js-') ? per : previous && previous > slowSeconds * 1e9 ? 1 : per
  const a = await counter.measure(e, drivers[e], { op: c.op, file: c.file, reps, warm: 0 })
  const cell = res.cells[key] ??= { op: c.op, file: c.src, engine: e, ns: [], instructions: [] }
  if (a.err) { skip.add(key); cell.err = a.err; return }
  cell.ns.push(a.ns.reduce((sum, n) => sum + n, 0) / reps)
  cell.instructions.push(a.instructions)
}
// Warm every cell before the first counted round. A JS cell counted right after its own warm calls,
// before the driver has run the other cells, read up to 7% below its later rounds.
for (const c of cells) await Promise.all(driversFor(c, names).map(e => warmUp(e, c)))
console.error(`warm-up done ${new Date().toISOString()}`)
for (let r = 0; r < rounds; r++) {
  for (const [ci, c] of cells.entries()) {
    const active = driversFor(c, names)
    const order = active.map((_, i) => active[(i + r + ci) % active.length])
    if (mode === 'callgrind') await Promise.all(order.map(e => sample(e, c)))
    else for (const e of order) await sample(e, c)
    // A base cell already settleFactor x slower than its head cannot decide the ratio; stop sampling it.
    // An ordinary file adds to a sum over all rounds of both sides, so it keeps its baseline.
    for (const eng of ordinarySet(c.src) ? [] : ['js', 'php', 'rs']) {
      const h = res.cells[`${c.op}|${c.src}|${eng}-head`], b = res.cells[`${c.op}|${c.src}|${eng}-base`]
      if (h?.instructions.length && b?.instructions.length && Math.min(...b.instructions) > settleFactor * med(h.instructions)) skip.add(`${c.op}|${c.src}|${eng}-base`)
    }
    if (ci % 20 === 0) { fs.writeFileSync(out, JSON.stringify(res)); console.error(`r${r} cell ${ci}/${cells.length} ${new Date().toISOString()}`) }
  }
  res.load.push(os.loadavg())
  fs.writeFileSync(out, JSON.stringify(res))
  console.error(`round ${r + 1}/${rounds} done ${new Date().toISOString()} load ${os.loadavg().map(x => x.toFixed(1)).join(' ')}`)
}
// Callgrind can count an incidental garbage collection in one warm call. Retry only ratio
// failures, using seven interleaved pairs in total so the median reflects the usual call.
// Stable increases still fail; the extra work is limited to cells that need confirmation.
if (mode === 'callgrind' && rounds < 7) {
  const failingRatio = verdict(res).failures.filter(f => f.check === 'ratio')
  for (const f of failingRatio) {
    const c = cells.find(x => x.op === f.op && x.src.replace(/\.crv$/, '').replace(/^real-/, '') === f.doc)
    if (!c) throw new Error(`missing ratio cell for ${f.engine} ${f.op} ${f.doc}`)
    const head = `${f.engine}-head`, base = `${f.engine}-base`
    const h = res.cells[`${f.op}|${c.src}|${head}`], b = res.cells[`${f.op}|${c.src}|${base}`]
    if (h?.instructions.length !== rounds || b?.instructions.length !== rounds) continue
    const retry = (res.ratioRemeasure ??= {})[`${f.op}|${c.src}|${f.engine}`] = { initial: f.value, rounds: 7 }
    for (let r = rounds; r < retry.rounds; r++) {
      for (const e of r % 2 ? [head, base] : [base, head]) {
        skip.delete(`${f.op}|${c.src}|${e}`)
        await sample(e, c)
      }
      fs.writeFileSync(out, JSON.stringify(res))
    }
    console.error(`ratio remeasure ${f.engine} ${f.op} ${f.doc}: ${h.instructions.length} pairs ${new Date().toISOString()}`)
  }
}
// Growth requires both trimmed and fastest-call exponents to fail. Confirm initial failures with
// more interleaved rounds; keep these samples separate from median ratio measurements.
const failingGrowth = verdict(res).failures.filter(f => f.check === 'growth')
const retryRounds = mode === 'callgrind' ? Math.max(3, rounds) : Math.max(7, rounds)
for (const f of failingGrowth) {
  const small = cells.find(c => c.op === f.op && c.src === f.doc.replace('-{32,128}k', '-32k') + '.crv')
  const large = cells.find(c => c.op === f.op && c.src === f.doc.replace('-{32,128}k', '-128k') + '.crv')
  if (!small || !large) throw new Error(`missing growth pair for ${f.engine} ${f.op} ${f.doc}`)
  const key = `${f.op}|${small.src}|${f.engine}`
  const retry = (res.growthRemeasure ??= {})[key] = { rounds: retryRounds, instructions: { head32: [], head128: [], base32: [], base128: [] } }
  const calls = [
    [`${f.engine}-head`, small, 'head32'], [`${f.engine}-head`, large, 'head128'],
  ]
  // Only retry a baseline when both sizes contributed to the initial growth comparison.
  if (res.cells[`${f.op}|${small.src}|${f.engine}-base`]?.instructions.length && res.cells[`${f.op}|${large.src}|${f.engine}-base`]?.instructions.length)
    calls.push([`${f.engine}-base`, small, 'base32'], [`${f.engine}-base`, large, 'base128'])
  for (let r = 0; r < retryRounds; r++) {
    for (let i = 0; i < calls.length; i++) {
      const [engine, c, slot] = calls[(i + r) % calls.length]
      const warmed = await drivers[engine].ask({ op: c.op, file: c.file, reps: 0, warm: warmCount(engine, r, c.src) })
      if (warmed.err) { retry.err = `${slot}: ${warmed.err}`; break }
      const a = await counter.measure(engine, drivers[engine], { op: c.op, file: c.file, reps: 1, warm: 0 })
      if (a.err || !Number.isFinite(a.instructions)) { retry.err = `${slot}: ${a.err || 'no sample'}`; break }
      retry.instructions[slot].push(a.instructions)
    }
    fs.writeFileSync(out, JSON.stringify(res))
    if (retry.err) break
  }
  console.error(`growth remeasure ${f.engine} ${f.op} ${f.doc}: ${retry.err || `${retryRounds} rounds`} ${new Date().toISOString()}`)
}
res.ended = new Date().toISOString()
fs.writeFileSync(out, JSON.stringify(res))
closing = true
for (const d of Object.values(drivers)) d.p.stdin.end()
