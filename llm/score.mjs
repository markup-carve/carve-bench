// Scores every answer file in results/answers/ and writes results/models.json.
import { readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { lint, render } from '@markup-carve/carve'
import { FORMATS, buildJobs, questions, sample } from './jobs.mjs'

const here = import.meta.dirname
const answers = Object.fromEntries(sample.flatMap(questions).map(({ id, answer }) => [id, normalize(answer)]))

function normalize(value) {
  return String(value).toLowerCase().replace(/[,\s]/g, '')
}

/** What the model said, without a reasoning block or a code fence around the whole answer. */
export function answerText(text) {
  return text.replace(/^[\s\S]*<\/think>/, '').trim().replace(/^```+\w*\n([\s\S]*)\n```+$/, '$1')
}

/** Whether the answer holds the reference, not as part of a longer number: `705 units` holds `705`, `1705` does not. */
export function contains(said, reference) {
  const text = normalize(said)
  for (let at = text.indexOf(reference); at !== -1; at = text.indexOf(reference, at + 1)) {
    const before = text.slice(0, at)
    const after = text.slice(at + reference.length)
    if (!(/^\d/.test(reference) && /\d\.?$/.test(before)) && !(/\d$/.test(reference) && /^\.?\d/.test(after))) return true
  }
  return false
}

const inside = (html, tag) => [...html.matchAll(new RegExp(`<${tag}[ >][\\s\\S]*?</${tag}>`, 'g'))].map(([match]) => match)

/** Whether a link reaches a heading other than the first one, which is the document title. */
function linksToSection(html) {
  const headings = [...html.matchAll(/(?:<section[^>]* id="([^"]+)"[^>]*>\s*)?<h[1-6](?:[^>]* id="([^"]+)")?[^>]*>/g)]
  const sections = new Set(headings.slice(1).flatMap(([, section, heading]) => [section, heading]).filter(Boolean))
  return [...html.matchAll(/<a [^>]*href="#([^"]+)"/g)].some(([, target]) => sections.has(target))
}

/** One entry per construct the writing prompt asks for, checked on the rendered HTML. */
export const CONSTRUCTS = {
  headings: (html) => (html.match(/<h[1-6][ >]/g) ?? []).length >= 3,
  italic: (html) => html.includes('<em>'),
  bold: (html) => html.includes('<strong>'),
  callout: (html) => /<(aside|div)[^>]* class="[^"]*\bwarning\b/.test(html),
  headerRow: (html) => inside(html, 'thead').some((head) => /<th[ >]/.test(head)),
  columnSpan: (html) => inside(html, 'thead').some((head) => /<t[hd][^>]* colspan="2"/.test(head)),
  rowSpan: (html) => inside(html, 'tbody').some((body) => /<t[hd][^>]* rowspan="2"/.test(body)),
  tableCaption: (html) => inside(html, 'table').some((table) => table.includes('<caption')),
  figureCaption: (html) => inside(html, 'figure').some((figure) => figure.includes('<img') && figure.includes('<figcaption')),
  footnote: (html) => html.includes('role="doc-noteref"') && html.includes('role="doc-endnotes"'),
  crossReference: linksToSection,
  taskList: (html) => {
    const boxes = (html.match(/<input[^>]*type="checkbox"[^>]*>/g) ?? []).map((box) => box.replace(/"[^"]*"/g, ''))
    return boxes.some((box) => / checked/.test(box)) && boxes.some((box) => !/ checked/.test(box))
  },
}

function scoreReading(results, format) {
  const ids = Object.keys(results).filter((id) => id.startsWith(`read-${format}-`))
  const said = {}
  let unreadable = 0
  for (const id of ids) {
    const text = answerText(results[id].text)
    try {
      Object.assign(said, JSON.parse(text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1)))
    } catch {
      unreadable++
    }
  }
  const correct = Object.keys(answers).filter((id) => id in said && normalize(said[id]) === answers[id]).length
  const containing = Object.keys(answers).filter((id) => id in said && contains(said[id], answers[id])).length
  return { correct, containing, questions: Object.keys(answers).length, prompts: ids.length, unreadable }
}

function scoreWriting(results, arm) {
  const sources = Object.entries(results).filter(([id]) => id.startsWith(`write-${arm}-`)).map(([, { text }]) => answerText(text))
  const checks = sources.map((source) => {
    const html = render(source)
    return Object.entries(CONSTRUCTS).filter(([, test]) => test(html)).map(([name]) => name)
  })
  return {
    documents: sources.length,
    complete: checks.filter((passed) => passed.length === Object.keys(CONSTRUCTS).length).length,
    withoutLintFindings: sources.filter((source) => lint(source).length === 0).length,
    constructs: Object.fromEntries(Object.keys(CONSTRUCTS).map((name) => [name, checks.filter((passed) => passed.includes(name)).length])),
  }
}

const jobs = buildJobs()
const report = {}
for (const file of readdirSync(join(here, 'results/answers')).filter((name) => name.endsWith('.json')).sort()) {
  const { model, results } = JSON.parse(readFileSync(join(here, 'results/answers', file), 'utf8'))
  const missing = jobs.filter(({ id }) => !results[id]).length
  if (missing) {
    console.log(`${model}: skipped, ${missing} of ${jobs.length} prompts have no answer yet`)
    continue
  }
  report[model] = {
    reading: Object.fromEntries(Object.keys(FORMATS).map((format) => [format, scoreReading(results, format)])),
    writing: { withoutCard: scoreWriting(results, 'none'), withCard: scoreWriting(results, 'card') },
  }
}
writeFileSync(join(here, 'results/models.json'), `${JSON.stringify(report, null, 2)}\n`)
for (const [model, { reading, writing }] of Object.entries(report)) {
  console.log(model)
  for (const [format, { correct, containing, questions: total, unreadable }] of Object.entries(reading)) console.log(`  read ${format}: ${correct}/${total}, ${containing} containing the reference${unreadable ? `, ${unreadable} unreadable answers` : ''}`)
  for (const [arm, score] of Object.entries(writing)) console.log(`  write ${arm}: ${score.complete}/${score.documents}`, JSON.stringify(score.constructs))
}
