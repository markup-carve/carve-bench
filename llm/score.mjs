// Scores every answer file in results/answers/ and writes results/models.json.
import { readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { lint, render } from '@markup-carve/carve'
import { CONSTRUCTS, answerText, constructsIn } from './constructs.mjs'
import { FORMATS, buildJobs, questions, sample } from './jobs.mjs'
import { contains, normalize } from './match.mjs'

const here = import.meta.dirname
const answers = Object.fromEntries(sample.flatMap(questions).map(({ id, answer }) => [id, normalize(answer)]))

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
  const checks = sources.map((source) => constructsIn(render(source)))
  return {
    documents: sources.length,
    complete: checks.filter((passed) => passed.length === CONSTRUCTS.length).length,
    withoutLintFindings: sources.filter((source) => lint(source).length === 0).length,
    constructs: Object.fromEntries(CONSTRUCTS.map((name) => [name, checks.filter((passed) => passed.includes(name)).length])),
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
