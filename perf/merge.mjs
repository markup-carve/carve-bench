// Combine disjoint operation shards before applying the one nightly verdict.
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { cells as select, driversFor, ENG } from './gate.mjs'

export function mergeRuns(runs, sources = []) {
  if (!runs.length) throw new Error('no perf shards')
  const first = runs[0]
  const cells = {}, parseShares = {}, growthRemeasure = {}
  for (const [index, run] of runs.entries()) {
    if (!run.ended || run.metric !== 'instructions') throw new Error(`shard ${index} is incomplete`)
    if (JSON.stringify(run.config) !== JSON.stringify(first.config) || JSON.stringify(run.setup.baseline) !== JSON.stringify(first.setup.baseline))
      throw new Error(`shard ${index} uses a different config or baseline`)
    if (JSON.stringify(run.files) !== JSON.stringify(first.files)) throw new Error(`shard ${index} uses a different corpus`)
    for (const engine of Object.keys(first.setup.head)) {
      if (run.setup.head[engine]?.commit !== first.setup.head[engine].commit) throw new Error(`shard ${index} uses a different ${engine} head`)
    }
    for (const [key, cell] of Object.entries(run.cells)) {
      if (run.supplementalOps?.includes(cell.op)) continue
      if (key in cells) throw new Error(`duplicate perf cell ${key}`)
      cells[key] = { ...cell, counter: run.counter, shard: sources[index] ?? `shard-${index + 1}` }
      if ((cell.op === 'render' || cell.op === 'ext') && cell.engine.endsWith('-base')) {
        const parse = run.cells[`parse|${cell.file}|${cell.engine}`]
        if (parse) parseShares[`${cell.op}|${cell.file}|${cell.engine.slice(0, -5)}`] = { ...parse, counter: run.counter, shard: sources[index] ?? `shard-${index + 1}` }
      }
    }
    for (const [key, retry] of Object.entries(run.growthRemeasure || {})) {
      if (key in growthRemeasure) throw new Error(`duplicate growth retry ${key}`)
      growthRemeasure[key] = retry
    }
  }
  return {
    ...first,
    started: runs.map(r => r.started).sort()[0],
    ended: runs.map(r => r.ended).sort().at(-1),
    counter: [...new Set(runs.map(r => r.counter))].join('+'),
    rounds: [...new Set(runs.map(r => r.rounds))].join(', '),
    shards: runs.map((r, index) => ({ name: sources[index] ?? `shard-${index + 1}`, counter: r.counter, rounds: r.rounds, host: r.host, cells: Object.keys(r.cells).length })),
    cells,
    parseShares,
    supplementalOps: [],
    growthRemeasure,
  }
}

export function assertFull(run) {
  if (!Array.isArray(run.files) || !run.files.length) throw new Error('merged run has no corpus manifest')
  const names = ENG.flatMap(e => [`${e}-head`, `${e}-base`])
  const expected = new Set(select(run.files).flatMap(c => driversFor(c, names).map(name => `${c.op}|${c.src}|${name}`)))
  const actual = Object.keys(run.cells)
  if (actual.length !== expected.size || actual.some(key => !expected.has(key)))
    throw new Error(`incomplete perf run: ${actual.length} cells, expected ${expected.size}`)
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [out, ...files] = process.argv.slice(2)
  if (!out || !files.length) throw new Error('usage: merge.mjs <out.json> <shard.json files>')
  const run = mergeRuns(files.map(file => JSON.parse(fs.readFileSync(file, 'utf8'))), files.map(file => path.basename(path.dirname(file))))
  assertFull(run)
  fs.writeFileSync(out, JSON.stringify(run) + '\n')
}
