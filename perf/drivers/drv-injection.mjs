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
for await (const line of input) {
  const { op, file, reps, warm = 0 } = JSON.parse(line)
  for (let i = 0; i < warm; i++) run(op, file)
  const ns = []
  for (let i = 0; i < reps; i++) {
    const t = process.hrtime.bigint()
    run(op, file)
    ns.push(Number(process.hrtime.bigint() - t))
  }
  console.log(JSON.stringify({ ns, sink }))
}
