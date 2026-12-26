// Downloads LTEM-STB (CC BY 4.0) at a pinned revision into data/. Files already there are kept.
import { existsSync, mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'

const REVISION = 'fb094df34621deb82ad0c8855f13e13c301f1f58'
const HUB = 'https://huggingface.co'
const DATASET = 'datasets/eunbinkim777/ltem-stb'
const data = join(import.meta.dirname, 'data')

async function get(url) {
  for (;;) {
    const response = await fetch(url)
    if (response.status === 429) {
      const seconds = Number(response.headers.get('retry-after')) || 60
      console.error(`rate limited, waiting ${seconds} s`)
      await new Promise((done) => setTimeout(done, seconds * 1000))
      continue
    }
    if (!response.ok) throw new Error(`${response.status} ${url}`)
    return response
  }
}

async function list(path) {
  const files = []
  let url = `${HUB}/api/${DATASET}/tree/${REVISION}/${path}?recursive=true`
  while (url) {
    const response = await get(url)
    files.push(...(await response.json()).filter((entry) => entry.type === 'file').map((entry) => entry.path))
    url = /<([^>]+)>;\s*rel="next"/.exec(response.headers.get('link') ?? '')?.[1]
  }
  return files
}

// L6 holds several tables per file, which one pipe table cannot express.
const paths = [
  ...(await list('data/formats/html')).filter((path) => !path.includes('/L6/')),
  ...(await list('data/qa')),
].filter((path) => !existsSync(join(data, path)))
console.log(`${paths.length} files to fetch`)
await Promise.all(Array.from({ length: 8 }, async () => {
  for (let path; (path = paths.pop()); ) {
    const text = await (await get(`${HUB}/${DATASET}/resolve/${REVISION}/${path}`)).text()
    mkdirSync(dirname(join(data, path)), { recursive: true })
    writeFileSync(join(data, path), text)
  }
}))
