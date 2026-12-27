// Corpus generator: node perf/gen.mjs <outDir> <baseline js dist dir>
// Writes the generated shapes at every configured size, the include parts, the committed real
// documents, the pinned ordinary documents, and html/<name>.html for every other document (rendered
// by the pinned baseline, so the import input is the same on every run).
import fs from 'node:fs'
import path from 'node:path'
import { ordinaryFiles } from './ordinary.mjs'
const H = path.dirname(new URL(import.meta.url).pathname)
const [OUT, baseDist] = process.argv.slice(2)
if (!OUT || !baseDist) throw new Error('usage: gen.mjs <outDir> <baseline js dist dir>')
const config = JSON.parse(fs.readFileSync(path.join(H, 'config.json'), 'utf8'))
fs.mkdirSync(path.join(OUT, 'parts'), { recursive: true })
fs.mkdirSync(path.join(OUT, 'html'), { recursive: true })
fs.mkdirSync(path.join(OUT, 'diff'), { recursive: true })
const BT = '`'
const words = 'alpha beta gamma delta epsilon zeta eta theta iota kappa lambda mu nu xi omicron pi rho sigma tau upsilon'.split(' ')
const w = (i, n) => Array.from({ length: n }, (_, k) => words[(i * 7 + k * 3) % words.length]).join(' ')
function fill(unit, kb, head = '') {
  const target = kb * 1024
  const parts = [head]
  for (let i = 0, bytes = Buffer.byteLength(head); bytes < target; i++) {
    const part = unit(i)
    parts.push(part)
    bytes += Buffer.byteLength(part)
  }
  return parts.join('')
}
const shapes = {
  nesting: i => `> - item ${i} ${w(i, 4)}\n>\n>   > ::: note\n>   > para *strong ${i}* and _em_ text\n>   >\n>   > 1. inner ${w(i, 3)}\n>   >\n>   >    - deeper ${BT}code ${i}${BT}\n>   > :::\n\n`,
  links: i => `Para ${i} with [link ${i}](https://example.com/p/${i}) and [ref ${i}][r${i}] then <https://auto.example/${i}> and ${w(i, 5)}.\n\n[r${i}]: https://example.org/r/${i}\n\n`,
  lists: i => `- item ${i} ${w(i, 6)} *em* ${BT}c${i}${BT}\n${i % 5 === 0 ? `  - nested ${w(i, 3)}\n  - nested two\n` : ''}`,
  chat: i => `### ${i % 2 ? 'Assistant' : 'User'}\n\n${w(i, 12)}, see ${BT}fn_${i}()${BT} and *note* this.\n\n${i % 3 === 0 ? BT.repeat(3) + 'js\nconst x' + i + ' = compute(' + i + ')\nconsole.log(x' + i + ')\n' + BT.repeat(3) + '\n\n' : ''}${i % 4 === 1 ? `- step one ${w(i, 3)}\n- step two\n- step three\n\n` : ''}`,
  prose: i => `## Section ${i}\n\n${w(i, 30)}. ${w(i + 1, 25)} with *strong*, _emphasis_, ${BT}code${BT} and a [link](https://example.com/${i}).\n\n`,
}
const docs = []
const write = (name, text) => { fs.writeFileSync(path.join(OUT, name), text); if (!name.startsWith('includes-')) docs.push(name) }
let maxParts = 0
for (const kb of config.run.sizes) {
  // One paragraph, with both the assignment count and the shared suffix growing (carve#8316).
  // Parse growth only. Rendering this through the pinned release during setup is itself quadratic.
  if (kb === 32 || kb === 128) {
    const repeats = Math.floor((kb * 1024 - 1) / 6)
    fs.writeFileSync(path.join(OUT, `incomplete-attributes-${kb}k.crv`), '{a=x'.repeat(repeats) + ' b'.repeat(repeats) + '!')
  }
  for (const [name, unit] of Object.entries(shapes)) write(`${name}-${kb}k.crv`, fill(unit, kb))
  write(`table-${kb}k.crv`, fill(i => `| r${i} | ${w(i, 2)} | *v${i}* | ${BT}c${BT} |\n`, kb, '|= Key |= Name |= Value |= Code |\n'))
  let n = 0
  let s = fill(i => { n = i + 1; return `Claim ${i} ${w(i, 4)}[^n${i}].\n\n` }, kb * 0.6)
  for (let i = 0; i < n; i++) s += `[^n${i}]: Note ${i} ${w(i, 3)}.\n\n`
  write(`footnotes-${kb}k.crv`, s)
  const nParts = Math.max(1, Math.round(kb))
  maxParts = Math.max(maxParts, nParts)
  let entry = ''
  for (let p = 0; p < nParts; p++) entry += `## Part ${p}\n\n{{ parts/p${p}.crv }}\n\n`
  write(`includes-${kb}k.crv`, entry)
}
for (let p = 0; p < maxParts; p++) fs.writeFileSync(path.join(OUT, 'parts', `p${p}.crv`), fill(i => `Part ${p} line ${i} ${w(i + p, 10)} *x*.\n\n`, 1))
const REAL = path.join(H, 'corpus/real')
for (const f of fs.readdirSync(REAL).filter(f => f.endsWith('.crv')).sort()) write(`real-${f}`, fs.readFileSync(path.join(REAL, f), 'utf8'))
for (const { name, bytes } of ordinaryFiles()) {
  fs.mkdirSync(path.dirname(path.join(OUT, name)), { recursive: true })
  fs.writeFileSync(path.join(OUT, name), bytes)
}
const m = await import(path.join(path.resolve(baseDist), 'index.js'))
const toHtml = config.baseline.api === '0.1' ? s => m.carveToHtml(s) : s => m.render(s)
for (const f of docs) fs.writeFileSync(path.join(OUT, 'html', f.replace(/\.crv$/, '.html')), toHtml(fs.readFileSync(path.join(OUT, f), 'utf8')))
// renderDiff input: an earlier version of each document (lines dropped, words changed, paragraphs added)
// and the document itself, joined by NUL. Every engine's diff op splits on it.
const earlier = text => {
  const out = []
  let blank = 0
  for (const [i, line] of text.split('\n').entries()) {
    if (i % 10 === 3) continue
    out.push(i % 4 === 1 ? line.replace(/(\w+)(\W*)$/, 'old$1$2') : line)
    if (line === '' && blank++ % 12 === 5) out.push(`Earlier paragraph ${i} ${w(i, 6)}.`, '')
  }
  return out.join('\n')
}
for (const f of docs) {
  const text = fs.readFileSync(path.join(OUT, f), 'utf8')
  fs.writeFileSync(path.join(OUT, 'diff', f), earlier(text) + '\0' + text)
}
console.log(`corpus: ${docs.length} documents in ${OUT}`)
