// Verdict for a perf run: node perf/compare.mjs <run.json> [--ref name] [--md out.md] [--json verdict.json]
// The checks are in gate.mjs. Exit code 1 on FAIL, 2 when the run is incomplete.
import fs from 'node:fs'
import { ENG, outcome, verdict } from './gate.mjs'
const argv = process.argv.slice(2)
const opt = name => { const i = argv.indexOf(`--${name}`); return i >= 0 ? argv[i + 1] : undefined }
const file = argv[0]
if (!file || file.startsWith('--')) throw new Error('usage: compare.mjs <run.json> [--md out.md] [--json verdict.json]')
const run = JSON.parse(fs.readFileSync(file, 'utf8'))
const { ratio: RATIO, exponent: EXP, minMs: MIN } = run.config.limits
const doc = f => f.replace(/\.crv$/, '').replace(/^real-/, '')
const fmt = v => v === undefined ? '-' : v >= 100 ? v.toFixed(0) : v >= 10 ? v.toFixed(1) : v.toFixed(2)
const result = verdict(run)
const { failures, notes, rows, sums, growth, compared } = result
const { status, problems } = outcome(run, result)
const pass = status === 'PASS'
const counted = run.metric === 'instructions'
const measure = counted ? 'user-space instructions per call' : 'milliseconds per call'
const unit = counted ? 'instructions' : 'ms'
const S = run.setup, short = c => c.slice(0, 8), ref = opt('ref') || 'local'
const heads = ENG.filter(e => S.head[e]).map(e => `carve-${e} \`${short(S.head[e].commit)}\``).join(', ')
const L = []
L.push(`# Perf gate: ${status} on ${ref}`, '')
if (problems.length) L.push('Incomplete run, so it cannot pass:', '', ...problems.map(p => `- ${p}`), '')
L.push(`Head: ${heads}. Baseline ${S.baseline.label}: carve-js ${S.baseline.js}, carve-php ${S.baseline.php}, carve-rs ${S.baseline.rs}.`, '')
const where = run.shards ? `${run.shards.length} parallel runners; each shard records its own load` : `${run.host.cpus} CPUs (${run.host.model}), load at round ends ${run.load.map(l => l[0].toFixed(1)).join(', ')}`
L.push(`Run ${run.started} to ${run.ended || '(unfinished)'}, ${run.rounds} rounds, ${where}. Gate metric: ${measure}${counted ? ` (${run.counter})` : ''}.`, '')
if (run.shards?.length) {
  L.push('| shard | counter | cells |', '|---|---|---:|')
  for (const shard of run.shards) L.push(`| ${shard.name || '(unnamed)'} | ${shard.counter} | ${shard.cells} |`)
  L.push('')
}
L.push(`Limits: ${counted ? 'median of paired head/base round ratios' : 'head/base median'} at most ${RATIO}x by default, with per-cell overrides shown below; 32 to 128 KB growth exponent (both trimmed and fastest-call estimates) at most ${EXP} unless the baseline grows as fast; no crash, panic or timeout. ${counted ? 'Every cell, including 2 KB, is gated by instructions.' : `2 KB cells under ${MIN} ms do not gate.`} Elapsed time is informational only.`, '')
L.push(pass ? `${compared} head/base cells, ${sums.length} ordinary-file sums and ${growth.length} growth pairs within limits.` : `${failures.length} failures (${compared} head/base cells, ${sums.length} ordinary-file sums, ${growth.length} growth pairs checked).`, '')
const remeasured = growth.filter(g => g.remeasure)
if (remeasured.length) {
  L.push(`Re-measured ${remeasured.length} initially failing growth ${remeasured.length === 1 ? 'pair' : 'pairs'}; both estimates in both measurements must fail the growth limit.`, '')
  L.push('| engine | op | shape | first exponent | second exponent | first base | second base | second rounds |', '|---|---|---|---:|---:|---:|---:|---:|')
  for (const g of remeasured) {
    const second = g.remeasure.err ? `error: ${g.remeasure.err.replace(/\|/g, '\\|')}` : !g.remeasure.complete ? 'incomplete' : g.remeasure.exp.toFixed(2)
    L.push(`| ${g.engine} | ${g.op} | ${g.shape} | ${g.exp.toFixed(2)} | ${second} | ${g.baseExp?.toFixed(2) ?? '-'} | ${g.remeasure.baseExp?.toFixed(2) ?? '-'} | ${g.remeasure.rounds} |`)
  }
  L.push('')
}
if (failures.length) {
  L.push(`| check | engine | op | document | head ${unit} | base ${unit} | value | limit | counter |`, '|---|---|---|---|---:|---:|---:|---:|---|')
  for (const x of failures) {
    if (x.check === 'error') L.push(`| error | ${x.engine} | ${x.op} | ${x.doc} | - | - | ${x.detail.replace(/\|/g, '\\|').slice(0, 120)} | - | ${x.counter || '-'} |`)
    else if (x.check === 'growth') L.push(`| growth | ${x.engine} | ${x.op} | ${x.doc} | ${fmt(x.head)} (128k) | ${fmt(x.base)} (32k) | trimmed exp ${x.value.toFixed(2)}, fastest exp ${x.fastExp.toFixed(2)}${x.baseExp === undefined ? '' : `, base ${x.baseExp.toFixed(2)}/${x.fastBaseExp.toFixed(2)}`} | ${EXP} | ${x.counter || '-'} |`)
    else L.push(`| ${x.check} | ${x.engine} | ${x.op} | ${x.doc} | ${fmt(x.head)} | ${fmt(x.base)} | ${x.value.toFixed(2)}x${x.detail ? ` (${x.detail})` : ''} | ${x.limit}x | ${x.counter || '-'} |`)
  }
  L.push('')
}
// issue.mjs keeps only the text before the first <details>, so the notes come first.
for (const n of notes) L.push(`- ${n}`)
if (notes.length) L.push('')
if (sums.length) {
  L.push('Ordinary files, one sum per engine, op and set:', '')
  L.push(`| engine | op | set | files | head ${unit} | base ${unit} | ratio | limit | hold |`, '|---|---|---|---:|---:|---:|---:|---:|---|')
  for (const s of sums) L.push(`| ${s.engine} | ${s.op} | ${s.doc} | ${s.files} | ${fmt(s.head)} | ${fmt(s.base)} | ${s.ratio === undefined ? '-' : `${s.ratio.toFixed(3)}x`} | ${s.limit}x | ${s.hold?.ticket ?? '-'} |`)
  L.push('', '<details><summary>Ordinary files: the five highest ratios per sum (information only)</summary>', '')
  L.push(`| engine | op | file | head ${unit} | base ${unit} | ratio |`, '|---|---|---|---:|---:|---:|')
  for (const s of sums) for (const f of s.worst) L.push(`| ${s.engine} | ${s.op} | ${f.file.replace('ordinary/', '')} | ${fmt(f.head)} | ${fmt(f.base)} | ${f.ratio.toFixed(2)}x |`)
  L.push('', '</details>', '')
}
L.push(`<details><summary>All cells (median ${unit}, head/base; elapsed ms in run artifact)</summary>`, '')
L.push('| op | document | js | js base | js x | js limit | php | php base | php x | php limit | rs | rs base | rs x | rs limit |', '|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|')
for (const r of rows) {
  const c = e => { const v = r[e]; return [fmt(v.head), fmt(v.base), v.ratio === undefined ? '-' : `${v.ratio.toFixed(2)}${v.quiet ? ' (quiet)' : ''}`, `${v.limit}x`] }
  L.push(`| ${r.op} | ${doc(r.file)} | ${ENG.flatMap(c).join(' | ')} |`)
}
L.push('', '</details>', '')
if (counted) {
  L.push('<details><summary>Elapsed time (median ms per call, informational only)</summary>', '')
  L.push('| op | document | js | js base | php | php base | rs | rs base |', '|---|---|---:|---:|---:|---:|---:|---:|')
  for (const r of rows) L.push(`| ${r.op} | ${doc(r.file)} | ${ENG.flatMap(e => [fmt(r[e].headMs), fmt(r[e].baseMs)]).join(' | ')} |`)
  L.push('', '</details>', '')
}
L.push('<details><summary>Growth 32 to 128 KB (trimmed exponent, head and base; fastest-call estimate also guards the verdict)</summary>', '')
L.push('| op | shape | js trimmed | js fastest | js base trimmed | js base fastest | php trimmed | php fastest | php base trimmed | php base fastest | rs trimmed | rs fastest | rs base trimmed | rs base fastest |', '|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|')
const gk = [...new Set(growth.map(g => `${g.op}|${g.shape}`))]
for (const k of gk) {
  const [op, shape] = k.split('|')
  const g = e => { const x = growth.find(y => y.op === op && y.shape === shape && y.engine === e); return [x?.exp?.toFixed(2) ?? '-', x?.fastExp?.toFixed(2) ?? '-', x?.baseExp?.toFixed(2) ?? '-', x?.fastBaseExp?.toFixed(2) ?? '-'] }
  L.push(`| ${op} | ${shape} | ${ENG.flatMap(g).join(' | ')} |`)
}
L.push('', '</details>', '')
const md = L.join('\n')
if (opt('md')) fs.writeFileSync(opt('md'), md)
else console.log(md)
if (opt('json')) fs.writeFileSync(opt('json'), JSON.stringify({ pass, status, problems, ref, failures, notes, compared, heads: S.head, baseline: S.baseline, started: run.started }, null, 2) + '\n')
console.error(`perf gate: ${status}${failures.length ? ` (${failures.length})` : ''}`)
process.exitCode = { PASS: 0, FAIL: 1, INCOMPLETE: 2 }[status]
