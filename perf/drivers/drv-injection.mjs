// Test-only protocol driver. The selected head cell executes 15% more loop work.
import readline from 'node:readline'
const side = process.argv[2]
let sink = 0
const run = (op, file) => {
  const extra = side === 'head' && op === 'fmt' && file === 'table-32k.crv'
  const limit = extra ? 1_150_000 : 1_000_000
  for (let i = 0; i < limit; i++) sink += i & 1
}
const input = readline.createInterface({ input: process.stdin })
const lines = input[Symbol.asyncIterator]()
const mark = async token => {
  for (;;) {
    const line = await lines.next()
    if (line.done) throw new Error(`expected ${token}`)
    if (line.value === token) return
    if (line.value !== 'P') throw new Error(`expected ${token}, got ${line.value}`)
  }
}
for (;;) {
  const line = await lines.next()
  if (line.done) break
  const { op, file, reps, warm = 0, measure = false } = JSON.parse(line.value)
  for (let i = 0; i < warm; i++) run(op, file)
  if (measure) { console.log('READY'); await mark('G') }
  const ns = []
  for (let i = 0; i < reps; i++) {
    const t = process.hrtime.bigint()
    run(op, file)
    ns.push(Number(process.hrtime.bigint() - t))
  }
  if (measure) { console.log('DONE'); await mark('R') }
  console.log(JSON.stringify({ ns, sink }))
}
