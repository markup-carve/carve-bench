// Shared by the nightly gate (orch.mjs, compare.mjs) and bench-cells (cells.mjs): which cells a run
// measures and the verdict over them. A subset run must judge its cells exactly as the full run does.
import { median } from './median.mjs'
import { ORDINARY_OPS, ordinaryFailure, ordinarySet, ordinarySums, usable } from './ordinary.mjs'
export const ENG = ['js', 'php', 'rs']
// diff: renderDiff of parse(before) against parse(after); the pair is diff/<doc>.crv (gen.mjs).
export const OPS = ['parse', 'render', 'ext', 'lint', 'fmt', 'fix', 'import', 'include', 'diff']

// Document name of a corpus file: `table-128k.crv` -> `table`, `real-conformance.crv` -> `conformance`,
// `ordinary/carve/...` -> `ordinary-carve`.
export const shape = f => ordinarySet(f) ?? f.replace(/\.crv$/, '').replace(/^real-/, '').replace(/-\d+k$/, '')

// Stress inputs check the absolute growth limit on each head. A quadratic release would
// time out in warm-up and could mask an equally steep regression in the growth comparison.
const growthOnly = file => shape(file) === 'incomplete-attributes'
export const driversFor = (cell, names) => growthOnly(cell.src) ? names.filter(name => name.endsWith('-head')) : names

// Measure short members of a document family first so their warm calls prime shared engine paths.
export const orderForWarmup = list => {
  const size = f => +(f.match(/-(\d+)k\.crv$/)?.[1] || Infinity)
  return [...list].sort((a, b) => shape(a.src).localeCompare(shape(b.src)) || size(a.src) - size(b.src) || a.src.localeCompare(b.src))
}

// Ops that run on fewer documents unless docs are named. renderDiff grows superlinearly on the other
// shapes until markup-carve/carve#7953 lands in every engine.
export const DEFAULT_DOCS = { diff: ['prose', 'conformance'] }

// Keep release-specific allowances only for the installed versions they were approved against.
export function limitsForBaseline(limits, baseline) {
  const active = structuredClone(limits)
  for (const [engine, version] of Object.entries(limits.overrideBaseline ?? {})) {
    if (baseline[engine] === version) continue
    delete active.ratioByEngineOperation?.[engine]
    for (const [cell, { baseline: own }] of Object.entries(active.ratioByEngineCell?.[engine] ?? {})) {
      if (own === undefined) delete active.ratioByEngineCell[engine][cell]
    }
  }
  for (const [engine, cells] of Object.entries(active.ratioByEngineCell ?? {})) {
    for (const [cell, { baseline: own }] of Object.entries(cells)) {
      if (own !== undefined && own !== baseline[engine]) delete cells[cell]
    }
  }
  return active
}

export const ratioLimit = (limits, engine, op) => limits.ratioByEngineOperation?.[engine]?.[op] ?? limits.ratio

// A maintainer-accepted exception for one engine, op and document (`fmt|conformance`); its reason is kept in config.
export const cellException = (limits, engine, op, doc) => limits.ratioByEngineCell?.[engine]?.[`${op}|${doc}`]?.limit

export const compositeOps = (ops, limits, engines) => {
  if (!ops || !ops.some(op => op === 'render' || op === 'ext')) return ops
  return engines.some(engine => ratioLimit(limits, engine, 'parse') !== limits.ratio)
    ? [...new Set([...ops, 'parse'])] : ops
}

// Weight the ruled parse and render limits by their measured release instruction counts.
export function cellRatioLimit(limits, engine, op, baseline, parseBaseline, metric, doc) {
  const exception = doc === undefined ? undefined : cellException(limits, engine, op, doc)
  if (exception !== undefined) return exception
  const normal = ratioLimit(limits, engine, op)
  if (metric !== 'instructions' || !['render', 'ext'].includes(op)) return normal
  const parseLimit = ratioLimit(limits, engine, 'parse')
  if (parseLimit === limits.ratio || !(parseBaseline > 0) || !(baseline > 0)) return normal
  return (parseLimit * parseBaseline + normal * baseline) / (parseBaseline + baseline)
}

// files: corpus .crv names. ops / docs: optional lists; a doc matches by shape or full name.
export function cells(files, { ops = OPS, docs } = {}) {
  const single = docs?.find(d => d.startsWith('ordinary/'))
  if (single) throw new Error(`${single}: ordinary files are gated as a whole set, use ${ordinarySet(single) ?? 'ordinary'}`)
  const out = []
  for (const f of [...files].sort()) {
    if (docs && !docs.some(d => d === shape(f) || (d === 'ordinary' && ordinarySet(f)) || d === f.replace(/\.crv$/, '') || d === f)) continue
    for (const op of OPS) {
      if (!ops.includes(op) || (growthOnly(f) && op !== 'parse') || (ordinarySet(f) && !ORDINARY_OPS.includes(op))) continue
      if (op === 'include' ? !f.startsWith('includes-') : f.startsWith('includes-') && op !== 'parse') continue
      if (!docs && DEFAULT_DOCS[op] && !DEFAULT_DOCS[op].includes(shape(f))) continue
      out.push({ op, file: op === 'import' ? 'html/' + f.replace(/\.crv$/, '.html') : op === 'diff' ? 'diff/' + f : f, src: f })
    }
  }
  return out
}

// FAIL when a head cell's median is more than limits.ratio x its baseline cell's, when a head cell
// grows from 32 to 128 KB with an exponent above limits.exponent and above the baseline's own
// exponent by both trimmed and fastest samples (so one unusual call cannot decide growth),
// when the sum over a set of ordinary documents is above its own limit (ordinary.mjs),
// or when a head cell crashes,
// panics or times out. A head error the baseline does not raise is reported, not gated: engines
// refuse some input on purpose. 2 KB cells under limits.minMs are reported but do not gate.
export function verdict(run) {
  const { ratio: RATIO, exponent: EXP, minMs: MIN } = run.config.limits
  const metric = run.metric === 'instructions' ? 'instructions' : 'ns'
  const unit = metric === 'instructions' ? 1 : 1e6
  const med = a => median(a) / unit
  const growthValue = a => {
    const s = [...a].sort((x, y) => x - y)
    const kept = s.length >= 3 ? s.slice(1, -1) : s
    return kept.reduce((sum, n) => sum + n, 0) / kept.length / unit
  }
  const cell = (op, f, e) => run.cells[`${op}|${f}|${e}`]
  const sameCounter = (label, ...samples) => {
    const counters = [...new Set(samples.filter(Boolean).map(sample => sample.counter).filter(Boolean))]
    if (counters.length > 1) throw new Error(`${label}: unlike instruction counters (${counters.join(', ')})`)
    return counters[0] ?? run.counter
  }
  const value = c => c && !c.err && usable(c[metric]) ? med(c[metric]) : undefined
  const wall = c => c && !c.err && c.ns?.length ? med(c.ns) * unit / 1e6 : undefined
  const measuredGrowth = c => c && !c.err && usable(c[metric]) ? growthValue(c[metric]) : undefined
  const fastest = c => c && !c.err && usable(c[metric]) ? Math.min(...c[metric]) / unit : undefined
  const exponent = (small, large) => small !== undefined && large !== undefined ? Math.log(large / small) / Math.log(4) : undefined
  const aboveLimit = (head, base) => head > EXP && !(base >= head)
  const realErr = c => c && c.err && c.err !== 'unsupported' ? c.err : undefined
  const crash = e => /^(panic|timeout|driver died)$/.test(e)
  const doc = f => f.replace(/\.crv$/, '').replace(/^real-/, '')
  const keys = [...new Set(Object.values(run.cells).filter(c => !run.supplementalOps?.includes(c.op) && !ordinarySet(c.file)).map(c => `${c.op}|${c.file}`))]
  keys.sort((a, b) => { const [oa, fa] = a.split('|'), [ob, fb] = b.split('|'); return OPS.indexOf(oa) - OPS.indexOf(ob) || fa.localeCompare(fb, 'en', { numeric: true }) })
  const failures = [], notes = [], rows = [], incomplete = []
  const baselines = new Map()
  for (const c of Object.values(run.cells)) {
    if (run.supplementalOps?.includes(c.op)) continue
    if (!c.err && !usable(c[metric])) incomplete.push(`${c.engine} ${c.op} ${doc(c.file)}: a sample is zero or missing`)
    if (!c.engine.endsWith('-base') || ordinarySet(c.file)) continue
    const name = `${c.engine.slice(0, -5)} ${c.op}`, seen = baselines.get(name) ?? { measured: 0, errors: 0 }
    baselines.set(name, seen)
    if (realErr(c)) seen.errors++
    else if (!c.err) seen.measured++
  }
  for (const [name, { measured, errors }] of baselines) if (errors && !measured) incomplete.push(`${name}: no document compared, the baseline errors on ${errors}`)
  let compared = 0, gated = 0
  for (const k of keys) {
    const [op, f] = k.split('|')
    const row = { op, file: f }
    for (const e of ENG) {
      const h = cell(op, f, `${e}-head`), b = cell(op, f, `${e}-base`)
      const counter = sameCounter(`${e} ${op} ${f}`, h, b)
      const hm = value(h), bm = value(b)
      const paired = metric === 'instructions' && hm !== undefined && bm !== undefined && h.instructions.length === b.instructions.length
        ? med(h.instructions.map((count, i) => count / b.instructions[i]))
        : undefined
      const parseBase = value(run.parseShares?.[`${op}|${f}|${e}`] ?? cell('parse', f, `${e}-base`))
      const limit = cellRatioLimit(run.config.limits, e, op, bm, parseBase, metric, doc(f))
      row[e] = { head: hm, base: bm, headMs: wall(h), baseMs: wall(b), limit, counter, ratio: paired ?? (hm !== undefined && bm !== undefined ? hm / bm : undefined) }
      const he = realErr(h)
      if (he) {
        row[e].err = he
        if (crash(he)) failures.push({ check: 'error', engine: e, op, doc: doc(f), counter, detail: he })
        else notes.push(`${e} ${op} ${doc(f)}: head errors${realErr(b) ? ', baseline too' : ', baseline does not'} (${he})`)
        continue
      }
      if (hm !== undefined && realErr(b)) notes.push(`${e} ${op} ${doc(f)}: not compared, baseline errors (${realErr(b)})`)
      if (row[e].ratio === undefined) continue
      compared++
      if (metric !== 'instructions' && /-2k\.crv$/.test(f) && row[e].headMs !== undefined && row[e].headMs < MIN) { row[e].quiet = true; continue }
      gated++
      if (row[e].ratio > limit) failures.push({ check: 'ratio', engine: e, op, doc: doc(f), counter, head: hm, base: bm, value: row[e].ratio, limit })
    }
    rows.push(row)
  }
  const sums = ordinarySums(run, run.config.limits)
  for (const s of sums) {
    if (s.counters.length > 1) throw new Error(`${s.engine} ${s.op} ${s.doc}: unlike instruction counters (${s.counters.join(', ')})`)
    for (const { file, err } of s.skipped) {
      if (err && crash(err)) failures.push({ check: 'error', engine: s.engine, op: s.op, doc: file, counter: s.counters[0], detail: err })
      else notes.push(`${s.engine} ${s.op} ${file}: left out of the sum (${err ? `head errors: ${err}` : 'no baseline or head count'})`)
    }
    const failure = ordinaryFailure(s)
    if (failure) failures.push(failure)
  }
  const growth = []
  for (const k of keys) {
    const [op, f] = k.split('|')
    if (!/-32k\.crv$/.test(f)) continue
    const big = f.replace('-32k.crv', '-128k.crv')
    for (const e of ENG) {
      const counter = sameCounter(`${e} ${op} ${f} growth`, cell(op, f, `${e}-head`), cell(op, big, `${e}-head`), cell(op, f, `${e}-base`), cell(op, big, `${e}-base`))
      const s = measuredGrowth(cell(op, f, `${e}-head`)), l = measuredGrowth(cell(op, big, `${e}-head`))
      if (s === undefined || l === undefined) continue
      const x = exponent(s, l)
      const fastX = exponent(fastest(cell(op, f, `${e}-head`)), fastest(cell(op, big, `${e}-head`)))
      const bs = measuredGrowth(cell(op, f, `${e}-base`)), bl = measuredGrowth(cell(op, big, `${e}-base`))
      const bx = exponent(bs, bl)
      const fastBx = exponent(fastest(cell(op, f, `${e}-base`)), fastest(cell(op, big, `${e}-base`)))
      const initialFails = aboveLimit(x, bx) && aboveLimit(fastX, fastBx)
      const retry = initialFails ? run.growthRemeasure?.[`${op}|${f}|${e}`] : undefined
      const sample = key => retry?.[metric]?.[key]?.length ? growthValue(retry[metric][key]) : undefined
      const rs = sample('head32'), rl = sample('head128'), rbs = sample('base32'), rbl = sample('base128')
      const rx = exponent(rs, rl)
      const rbx = exponent(rbs, rbl)
      const retryFast = key => retry?.[metric]?.[key]?.length ? Math.min(...retry[metric][key]) / unit : undefined
      const fastRx = exponent(retryFast('head32'), retryFast('head128'))
      const fastRbx = exponent(retryFast('base32'), retryFast('base128'))
      const complete = retry && ['head32', 'head128', ...(bx === undefined ? [] : ['base32', 'base128'])]
        .every(key => retry[metric]?.[key]?.length >= retry.rounds && usable(retry[metric][key]))
      const remeasure = retry && { rounds: retry.rounds, head32: rs, head128: rl, exp: rx, fastExp: fastRx, baseExp: rbx, fastBaseExp: fastRbx, err: retry.err, complete }
      growth.push({ engine: e, op, shape: f.replace('-32k.crv', ''), counter, head32: s, head128: l, exp: x, fastExp: fastX, baseExp: bx, fastBaseExp: fastBx, remeasure })
      if (initialFails && (!complete || remeasure.err || aboveLimit(rx, rbx) && aboveLimit(fastRx, fastRbx)))
        failures.push({ check: 'growth', engine: e, op, doc: f.replace('-32k.crv', '-{32,128}k'), counter, head: l, base: s, value: x, fastExp: fastX, baseExp: bx, fastBaseExp: fastBx, remeasure })
    }
  }
  gated += growth.length + sums.filter(s => s.ratio !== undefined).length
  return { pass: failures.length === 0, failures, notes, incomplete, gated, rows, sums, growth, compared, metric, limits: { ratio: RATIO, exponent: EXP, minMs: MIN } }
}

// PASS needs a run that finished and compared something: orch.mjs saves snapshots while it measures,
// so an interrupted run leaves a readable file without `ended`.
export function outcome(run, v) {
  const problems = [
    ...(run.ended ? [] : ['the run did not finish']),
    ...(v.gated ? [] : ['nothing was compared']),
    ...v.incomplete,
  ]
  return { status: v.failures.length ? 'FAIL' : problems.length ? 'INCOMPLETE' : 'PASS', problems }
}
