// The fixed prompts. Changing them makes older answer files incomparable.
import { readFileSync } from 'node:fs'
import { join } from 'node:path'

const here = import.meta.dirname
const read = (path) => readFileSync(join(here, path), 'utf8')
export const sample = JSON.parse(read('sample.json'))
export const FORMATS = { html: 'html-min', carve: 'carve', ltem: 'ltem', gfm: 'markdown' }

const topics = [
  'a coffee roastery quarterly report', 'a bicycle repair guide', 'a small telescope buying guide',
  'a server migration runbook', 'a school garden project', 'a marathon training plan',
  'a home battery comparison', 'a museum visitor survey',
]
const readSystem = 'Answer questions about tables. Reply with only a JSON object mapping question id to a short answer string: the bare value, no explanation.'
const writeSystem = 'You write documents in the markup language the user names.'
const writeTask = (topic) => `Write a short document about ${topic} in the Carve markup language (.crv, version 0.2). It must contain: a title heading and two section headings; one sentence with an italic word and a bold phrase; a warning callout; a table with a header row, one header cell spanning two columns, one body cell spanning two rows, and a caption; an image with a caption; a footnote; a cross-reference link to one of the section headings; a task list with one done and one open item. Output only the document source, no surrounding code fence, no commentary.`

export function questions(id) {
  return JSON.parse(read(`data/data/qa/${id.split('_')[0]}/${id}.qa.json`)).qa_pairs
}

export function buildJobs() {
  const tables = JSON.parse(read('data/tables.json'))
  const card = read('syntax-card.md')
  const jobs = []
  for (let start = 0; start < sample.length; start += 4) {
    for (const [format, field] of Object.entries(FORMATS)) {
      const prompt = sample.slice(start, start + 4)
        .map((id) => `Table ${id}\n${tables[id][field]}\n${questions(id).map((q) => `${q.id}: ${q.question}`).join('\n')}`)
        .join('\n\n')
      jobs.push({ id: `read-${format}-${start / 4}`, system: readSystem, prompt })
    }
  }
  for (let n = 0; n < 16; n++) {
    const task = writeTask(topics[n % topics.length])
    jobs.push({ id: `write-none-${n}`, system: writeSystem, prompt: task })
    jobs.push({ id: `write-card-${n}`, system: writeSystem, prompt: `Syntax reference:\n\n${card}\n\n---\n\n${task}` })
  }
  return jobs
}
