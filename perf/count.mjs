// Count user-space instructions inside an already warm driver, around its engine call.
import fs from 'node:fs'
import path from 'node:path'
import { execFileSync } from 'node:child_process'
const source = path.join(import.meta.dirname, 'drivers/count-native.c')
// Deterministic single-threaded V8 without tier-up. drv-js.mjs runs gc() before each counted call, and
// a 256 MB young generation keeps the largest cells free of scavenges: a scavenge inside the call
// promotes into old space that is still being swept lazily, which made 128 KB counts flip by 2-3%.
export const NODE_FLAGS = ['--jitless', '--predictable', '--expose-gc', '--min-semi-space-size=256', '--max-semi-space-size=256']

export function available() {
  try {
    const r = execFileSync('perf', ['stat', '-e', 'instructions:u', '-x,', '--', 'true'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] })
    void r
    return 'perf'
  } catch {
    try { execFileSync('valgrind', ['--version'], { stdio: 'ignore' }); execFileSync('cc', ['--version'], { stdio: 'ignore' }); return 'callgrind' }
    catch { throw new Error('Neither perf instructions:u nor Valgrind Callgrind is available') }
  }
}

export class Counter {
  constructor(mode, work) {
    this.mode = mode
    this.dumps = new Map()
    if (mode === 'callgrind') process.env.DEBUGINFOD_URLS = ''
    fs.mkdirSync(work, { recursive: true })
    this.work = fs.mkdtempSync(path.join(work, 'run-'))
    this.buildNative()
  }

  buildNative() {
    const so = path.join(this.work, 'count.so')
    const flags = this.mode === 'callgrind' ? ['-DCALLGRIND'] : []
    execFileSync('cc', ['-O2', '-shared', '-fPIC', ...flags, '-o', so, source], { stdio: 'inherit' })
    process.env.PERF_COUNT_SO = so
  }

  buildNodeAddon() {
    if (this.addonBuilt) return
    const nodeRoot = path.resolve(path.dirname(process.execPath), '..')
    const include = [path.join(nodeRoot, 'include/node'), '/usr/include/node'].find(p => fs.existsSync(path.join(p, 'node_api.h')))
    if (!include) throw new Error('Node N-API headers are required for JavaScript instruction counting')
    const addon = path.join(this.work, 'count.node')
    const flags = this.mode === 'callgrind' ? ['-DCALLGRIND'] : []
    execFileSync('cc', ['-O2', '-shared', '-fPIC', ...flags, '-DNODE_ADDON', `-I${include}`, '-o', addon, source], { stdio: 'inherit' })
    process.env.PERF_COUNT_NODE = addon
    this.addonBuilt = true
  }

  driverCommand(name, cmd, args) {
    if (cmd === 'node') this.buildNodeAddon()
    const driverArgs = [...(cmd === 'node' ? NODE_FLAGS : []), ...(cmd === 'php' ? ['-d', 'extension=ffi', '-d', 'ffi.enable=true'] : []), ...args]
    return this.mode === 'callgrind'
      ? ['valgrind', ['--tool=callgrind', '--instr-atstart=no', `--callgrind-out-file=${path.join(this.work, `callgrind-${name}.%p`)}`, cmd, ...driverArgs]]
      : [cmd, driverArgs]
  }

  async measure(name, driver, request) {
    if (this.mode === 'callgrind') return this.callgrind(name, driver, request)
    return this.perf(name, driver, request)
  }

  async perf(name, driver, request) {
    const reply = await driver.ask({ ...request, measure: true })
    if (reply.err) return reply
    // A driver that counts calls separately reports the fewest: natively, a JS call now and then
    // carries a few percent of unrelated work, and the minimum leaves that out.
    const instructions = reply.calls ? Math.min(...reply.calls) : reply.instructions / request.reps
    if (!Number.isFinite(instructions)) throw new Error(`driver ${name} returned no instruction count`)
    return { ...reply, instructions }
  }

  async callgrind(name, driver, request) {
    const pid = driver.p.pid
    const dump = (this.dumps.get(pid) || 0) + 2
    const reply = await driver.ask({ ...request, measure: true })
    this.dumps.set(pid, dump)
    if (reply.err) return reply
    const file = path.join(this.work, `callgrind-${name}.${pid}.${dump}`)
    const raw = fs.readFileSync(file, 'utf8')
    const match = raw.match(/^summary: (\d+)/m)
    if (!match) throw new Error(`Callgrind dump ${file} has no summary`)
    return { ...reply, instructions: Number(match[1]) / request.reps }
  }
}
