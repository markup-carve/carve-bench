// Sends the prompts to a model and stores the raw answers in results/answers/. A second run continues.
//   node ask.mjs --model NAME [--url http://localhost:11434/v1] [--parallel 1]   OpenAI-compatible server
//   node ask.mjs --model NAME --claude [--parallel 6]                            Claude Code CLI
import { spawn } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { parseArgs } from 'node:util'
import { buildJobs } from './jobs.mjs'

const { values } = parseArgs({ options: {
  model: { type: 'string' }, url: { type: 'string', default: 'http://localhost:11434/v1' },
  claude: { type: 'boolean', default: false }, parallel: { type: 'string', default: '1' },
} })
if (!values.model) throw new Error('--model is required')
const parallel = Number(values.parallel)
if (!Number.isSafeInteger(parallel) || parallel < 1) throw new Error(`--parallel must be a positive integer, got ${values.parallel}`)

async function askServer({ system, prompt }) {
  const response = await fetch(`${values.url.replace(/\/$/, '')}/chat/completions`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', authorization: `Bearer ${process.env.LLM_API_KEY ?? 'local'}` },
    body: JSON.stringify({ model: values.model, temperature: 0, max_tokens: 16000, messages: [{ role: 'system', content: system }, { role: 'user', content: prompt }] }),
  })
  if (!response.ok) throw new Error(`${response.status} ${(await response.text()).slice(0, 300)}`)
  const { choices: [choice], usage } = await response.json()
  return { text: choice.message.content ?? '', finish: choice.finish_reason, usage }
}

// An empty working directory and no setting sources: no project instructions reach the model.
const empty = mkdtempSync(join(tmpdir(), 'carve-bench-llm-'))
function askClaude({ system, prompt }) {
  return new Promise((resolve, reject) => {
    const child = spawn('claude', ['-p', '--model', values.model, '--system-prompt', system, '--tools', '', '--setting-sources', '', '--strict-mcp-config', '--no-session-persistence'], { cwd: empty, stdio: ['pipe', 'pipe', 'inherit'] })
    let text = ''
    child.stdout.setEncoding('utf8').on('data', (chunk) => (text += chunk))
    child.on('error', reject)
    child.on('close', (code) => (code === 0 ? resolve({ text }) : reject(new Error(`claude exited with ${code}: ${text.slice(0, 200)}`))))
    child.stdin.end(prompt)
  })
}

const folder = join(import.meta.dirname, 'results/answers')
const file = join(folder, `${encodeURIComponent(values.model)}.json`)
mkdirSync(folder, { recursive: true })
const stored = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : { model: values.model, results: {} }
if (stored.model !== values.model) throw new Error(`${file} holds answers of ${stored.model}`)
const open = buildJobs().filter(({ id }) => !stored.results[id])
console.log(`${open.length} prompts to send`)
await Promise.all(Array.from({ length: parallel }, async () => {
  for (let job; (job = open.shift()); ) {
    stored.results[job.id] = await (values.claude ? askClaude(job) : askServer(job))
    writeFileSync(file, `${JSON.stringify(stored, null, 1)}\n`)
    console.log(job.id)
  }
}))
