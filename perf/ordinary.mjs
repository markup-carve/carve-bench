// Ordinary documents: published .crv files, pinned in corpus/ordinary/manifest.json. Each set is judged
// as one summed cell per engine and op, because single small files are too uneven to gate.
import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import { median } from './median.mjs'
export const ORDINARY_OPS = ['parse', 'fmt']
export const ORDINARY = path.join(import.meta.dirname, 'corpus/ordinary')

// `ordinary/<set>/<repository>/<path>` -> `ordinary-<set>`, undefined for every other corpus file.
export const ordinarySet = file => { const set = file.match(/^ordinary\/([^/]+)\//)?.[1]; return set && `ordinary-${set}` }

// Corpus names and bytes of the pinned files; throws when a copy differs from its pinned hash.
export function ordinaryFiles(root = ORDINARY) {
  const { files } = JSON.parse(fs.readFileSync(path.join(root, 'manifest.json'), 'utf8'))
  return files.map(({ set, repository, path: file, sha256 }) => {
    const relative = `${set}/${repository.split('/')[1]}/${file}`
    const bytes = fs.readFileSync(path.join(root, relative))
    if (crypto.createHash('sha256').update(bytes).digest('hex') !== sha256) throw new Error(`${relative} differs from its pinned hash`)
    return { name: `ordinary/${relative}`, bytes }
  })
}

// Names of the ordinary files a run measures. `filter` takes a whole set or none, because a limit and a
// hold describe the full set. The generated copies are compared too: a reused work directory can be stale.
export function readyOrdinaryFiles(corpus, filter = '') {
  return ordinaryFiles().filter(f => ordinarySet(f.name).includes(filter)).map(({ name, bytes }) => {
    const copy = path.join(corpus, name)
    if (!fs.existsSync(copy) || !fs.readFileSync(copy).equals(bytes)) throw new Error(`${copy} is missing or stale; run setup.mjs again`)
    return name
  })
}

// A counted call always runs instructions, so a zero or missing sample means the counter failed.
export const usable = samples => samples?.length > 0 && samples.every(n => n > 0)

// One result per engine, op and set. A file counts only when both sides measured it; `skipped` lists the rest.
export function ordinarySums(run, limits) {
  const metric = run.metric === 'instructions' ? 'instructions' : 'ns'
  const groups = new Map()
  for (const c of Object.values(run.cells)) {
    const set = ordinarySet(c.file)
    if (!set || run.supplementalOps?.includes(c.op)) continue
    const [engine, side] = c.engine.split('-')
    const key = `${engine}|${c.op}|${set}`
    if (!groups.has(key)) groups.set(key, new Map())
    const files = groups.get(key)
    if (!files.has(c.file)) files.set(c.file, {})
    files.get(c.file)[side] = c
  }
  return [...groups].map(([key, files]) => {
    const [engine, op, doc] = key.split('|')
    const measured = c => c && !c.err && usable(c[metric]) ? median(c[metric]) : undefined
    const all = [...files].map(([file, { head, base }]) => ({ file, head: measured(head), base: measured(base), err: head?.err }))
    const used = all.filter(f => f.head !== undefined && f.base !== undefined).map(f => ({ ...f, ratio: f.head / f.base }))
    const cells = [...files.values()].flatMap(f => [f.head, f.base]).filter(Boolean)
    const broken = cells.some(c => !c.err && !usable(c[metric]))
    const total = side => used.reduce((sum, f) => sum + f[side], 0)
    const normal = limits.ordinary?.ratio ?? limits.ratio
    const hold = limits.ordinary?.holds?.[engine]?.[`${op}|${doc}`]
    return {
      engine, op, doc, hold, normal, broken, limit: hold?.limit ?? normal,
      counters: [...new Set(cells.map(c => c.counter ?? run.counter).filter(Boolean))],
      files: used.length, skipped: all.filter(f => !used.some(u => u.file === f.file)),
      head: total('head'), base: total('base'), ratio: used.length && !broken ? total('head') / total('base') : undefined,
      worst: used.sort((a, b) => b.ratio - a.ratio).slice(0, 5),
    }
  }).sort((a, b) => a.engine.localeCompare(b.engine) || b.op.localeCompare(a.op) || a.doc.localeCompare(b.doc))
}

// The hold also fails when it is no longer needed, so that it is removed with the fix it waits for.
export function ordinaryFailure({ engine, op, doc, counters, head, base, ratio, limit, normal, hold, broken }) {
  if (broken) return // the run is incomplete, and the rest of the set does not stand for all of it
  const failure = { engine, op, doc, counter: counters[0], head, base, value: ratio, limit }
  if (ratio === undefined) return { ...failure, check: 'error', detail: 'no file was measured on both sides' }
  if (ratio > limit) return { ...failure, check: 'sum' }
  if (hold && ratio <= normal) return { ...failure, check: 'hold', limit: normal, detail: `at or below ${normal}x: remove the hold for ${hold.ticket} from perf/config.json` }
}
