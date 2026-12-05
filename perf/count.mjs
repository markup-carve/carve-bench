// Count user-space instructions around a request to an already warm driver.
// perf attaches to the driver PID, not to the whole machine or the harness.
import fs from 'node:fs'
import path from 'node:path'
import { execFileSync, spawn } from 'node:child_process'

const waitExit = child => new Promise(resolve => child.once('exit', (code, signal) => resolve({ code, signal })))
async function control(driver, request, ...args) {
  const child = spawn('callgrind_control', [...args, String(driver.p.pid)], { stdio: ['ignore', 'pipe', 'pipe'] })
  let output = ''
  child.stdout.on('data', x => { output += x })
  child.stderr.on('data', x => { output += x })
  let finished = false, code
  child.on('exit', c => { finished = true; code = c })
  const deadline = Date.now() + 30000
  while (!finished && Date.now() < deadline) {
    await driver.ask({ ...request, reps: 0, warm: 0 })
    await new Promise(resolve => setTimeout(resolve, 10))
  }
  if (!finished) { child.kill('SIGTERM'); throw new Error(`callgrind_control timed out: ${output}`) }
  if (code !== 0) throw new Error(`callgrind_control failed: ${output}`)
}

export function available() {
  try {
    const r = execFileSync('perf', ['stat', '-e', 'instructions:u', '-x,', '--', 'true'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] })
    void r
    return 'perf'
  } catch {
    try { execFileSync('valgrind', ['--version'], { stdio: 'ignore' }); execFileSync('callgrind_control', ['--version'], { stdio: 'ignore' }); return 'callgrind' }
    catch { throw new Error('Neither perf instructions:u nor Valgrind Callgrind is available') }
  }
}

export class Counter {
  constructor(mode, work) {
    this.mode = mode; this.serial = 0
    this.instrumented = new Set()
    if (mode === 'callgrind') process.env.DEBUGINFOD_URLS = ''
    fs.mkdirSync(work, { recursive: true })
    this.work = fs.mkdtempSync(path.join(work, 'run-'))
  }

  driverCommand(name, cmd, args) {
    return this.mode === 'callgrind'
      ? ['valgrind', ['--tool=callgrind', '--instr-atstart=no', `--callgrind-out-file=${path.join(this.work, `callgrind-${name}.%p`)}`, cmd, ...args]]
      : [cmd, args]
  }

  async measure(name, driver, request) {
    if (this.mode === 'callgrind') return this.callgrind(name, driver, request)
    return this.perf(name, driver, request)
  }

  async perf(name, driver, request) {
    const dir = path.join(this.work, `${++this.serial}-${name}`)
    fs.mkdirSync(dir)
    const ctl = path.join(dir, 'ctl'), ack = path.join(dir, 'ack'), output = path.join(dir, 'stat.csv')
    execFileSync('mkfifo', [ctl, ack])
    const ctlFd = fs.openSync(ctl, 'r+'), ackFd = fs.openSync(ack, fs.constants.O_RDWR | fs.constants.O_NONBLOCK)
    const p = spawn('perf', ['stat', '-e', 'instructions:u', '-x,', '-o', output, '--delay=-1', `--control=fifo:${ctl},${ack}`, '-p', String(driver.p.pid)], { stdio: ['ignore', 'ignore', 'pipe'] })
    let stderr = ''
    p.stderr.on('data', x => { stderr += x })
    const ackLine = async () => {
      const b = Buffer.alloc(64)
      const deadline = Date.now() + 10000
      while (Date.now() < deadline) {
        if (p.exitCode !== null || p.signalCode !== null) throw new Error(`perf stat exited before acknowledgement: ${stderr}`)
        try {
          const n = fs.readSync(ackFd, b, 0, b.length, null)
          if (b.subarray(0, n).toString().includes('ack')) return
        } catch (e) { if (e.code !== 'EAGAIN') throw e }
        await new Promise(resolve => setTimeout(resolve, 5))
      }
      throw new Error(`perf control timed out: ${stderr}`)
    }
    try {
      fs.writeSync(ctlFd, 'enable\n'); await ackLine()
      const reply = await driver.ask(request)
      fs.writeSync(ctlFd, 'disable\n'); await ackLine()
      p.kill('SIGINT')
      if (p.exitCode === null && p.signalCode === null) await waitExit(p)
      if (reply.err) return reply
      const raw = fs.readFileSync(output, 'utf8')
      const match = raw.match(/^([\d,]+),,instructions:u,/m)
      if (!match) throw new Error(`perf stat has no instruction count: ${raw} ${stderr}`)
      return { ...reply, instructions: Number(match[1].replaceAll(',', '')) / request.reps }
    } finally {
      fs.closeSync(ctlFd); fs.closeSync(ackFd)
      if (p.exitCode === null && p.signalCode === null) { p.kill('SIGINT'); await waitExit(p) }
    }
  }

  async callgrind(name, driver, request) {
    const pid = driver.p.pid
    if (!this.instrumented.has(pid)) { await control(driver, request, '--instr=on'); this.instrumented.add(pid) }
    await control(driver, request, `--dump=warm-${++this.serial}-${name}`)
    const reply = await driver.ask(request)
    await control(driver, request, `--dump=${++this.serial}-${name}`)
    if (reply.err) return reply
    const prefix = `callgrind-${name}.${pid}.`
    const dumps = fs.readdirSync(this.work).filter(f => f.startsWith(prefix) && /\.\d+$/.test(f))
    const last = dumps.sort((a, b) => Number(a.slice(prefix.length)) - Number(b.slice(prefix.length))).at(-1)
    if (!last) throw new Error(`Callgrind did not dump ${name}`)
    const raw = fs.readFileSync(path.join(this.work, last), 'utf8')
    const match = raw.match(/^summary: (\d+)/m)
    if (!match) throw new Error(`Callgrind dump ${last} has no summary`)
    return { ...reply, instructions: Number(match[1]) / request.reps }
  }
}
