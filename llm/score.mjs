// Scores every answer file in results/answers/ and writes results/models.json.
import { readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { lint, render } from '@markup-carve/carve'
import { FORMATS, questions, sample } from './jobs.mjs'

const here = import.meta.dirname
const answers = Object.fromEntries(sample.flatMap(questions).map(({ id, answer }) => [id, normalize(answer)]))

function normalize(value) {
  return String(value).toLowerCase().replaceAll(',', '').replace(/[^0-9a-z.%/-]/g, '').replace(/^\.+|\.+$/g, '')
}

/** What the model said, without a reasoning block or a code fence around the whole answer. */
export function answerText(text) {
  return text.replace(/^[\s\S]*<\/think>/, '').trim().replace(/^```+\w*\n([\s\S]*)\n```+$/, '$1')
}

/** One entry per construct the writing prompt asks for, checked on the rendered HTML. */
export const CONSTRUCTS = {
  headings: (html) => (html.match(/<h[1-6]/g) ?? []).length >= 3,
  italic: (html) => html.includes('<em>'),
  bold: (html) => html.includes('<strong>'),
  callout: (html) => /<aside|class="[^"]*(warning|admonition)/.test(html),
  headerRow: (html) => /<th[\s>]/.test(html),
  columnSpan: (html) => /colspan="2"/.test(html),
  rowSpan: (html) => /rowspan="2"/.test(html),
  tableCaption: (html) => html.includes('<caption'),
  figureCaption: (html) => html.includes('<figcaption'),
  footnote: (html) => html.includes('doc-noteref'),
  crossReference: (html) => /<p>[\s\S]*?<a href="#(?!fn)[^"]+"/.test(html),
  taskList: (html) => /type="checkbox"/.test(html) && /checked/.test(html),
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
  return { correct, questions: Object.keys(answers).length, prompts: ids.length, unreadable }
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

const report = {}
for (const file of readdirSync(join(here, 'results/answers')).filter((name) => name.endsWith('.json')).sort()) {
  const { model, results } = JSON.parse(readFileSync(join(here, 'results/answers', file), 'utf8'))
  report[model] = {
    reading: Object.fromEntries(Object.keys(FORMATS).map((format) => [format, scoreReading(results, format)])),
    writing: { withoutCard: scoreWriting(results, 'none'), withCard: scoreWriting(results, 'card') },
  }
}
writeFileSync(join(here, 'results/models.json'), `${JSON.stringify(report, null, 2)}\n`)
for (const [model, { reading, writing }] of Object.entries(report)) {
  console.log(model)
  for (const [format, { correct, questions: total, unreadable }] of Object.entries(reading)) console.log(`  read ${format}: ${correct}/${total}${unreadable ? `, ${unreadable} unreadable answers` : ''}`)
  for (const [arm, score] of Object.entries(writing)) console.log(`  write ${arm}: ${score.complete}/${score.documents}`, JSON.stringify(score.constructs))
}
