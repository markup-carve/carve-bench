// Reads the HTML tables of LTEM-STB and writes each one in every format compared here.
// The importer writes the Carve source; the grid read from the HTML gives LTEM and Markdown.
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { importDocument, render } from '@markup-carve/carve'

const here = import.meta.dirname
const entities = { amp: '&', lt: '<', gt: '>', quot: '"', '#39': "'", '#x27': "'", nbsp: ' ' }
// Carve renders typographic quotes and dashes, so both sides are compared in ASCII.
const typography = { '’': "'", '‘': "'", '“': '"', '”': '"', '–': '--', '—': '---', '…': '...' }

function plain(html) {
  return html
    .replace(/<br\s*\/?>/g, ' ')
    .replace(/<[^>]+>/g, '')
    .replace(/&(amp|lt|gt|quot|#39|#x27|nbsp);/g, (_, name) => entities[name])
    .replace(/[’‘“”–—…]/g, (mark) => typography[mark])
    .replace(/\s+/g, ' ')
    .trim()
}

/** Rows of `{text, join, header}`; `join` is `<` or `^` for a position another cell covers. */
export function grid(html) {
  const covered = new Map()
  return [...html.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/g)].map(([, body], y) => {
    const row = []
    const fill = () => {
      while (covered.has(`${y},${row.length}`)) row.push(covered.get(`${y},${row.length}`))
    }
    for (const [, tag, attributes, content] of body.matchAll(/<(t[hd])([^>]*)>([\s\S]*?)<\/\1>/g)) {
      fill()
      const span = (name) => Number(new RegExp(`${name}="?(\\d+)`).exec(attributes)?.[1] ?? 1)
      const [columns, rows, text, header] = [span('colspan'), span('rowspan'), plain(content), tag === 'th']
      for (let dx = 0; dx < columns; dx++) {
        for (let dy = 1; dy < rows; dy++) covered.set(`${y + dy},${row.length}`, { text, join: dx ? '<' : '^', header })
        row.push({ text, join: dx ? '<' : '', header })
      }
    }
    fill()
    return row
  })
}

function pipeTable(rows, headRows, cell) {
  const lines = rows.map((row) => `| ${row.map(cell).join(' | ')} |`)
  lines.splice(headRows, 0, `|${'---|'.repeat(Math.max(...rows.map((row) => row.length)))}`)
  return lines.join('\n')
}

export function convert(source) {
  const html = source.replace(/<table[^>]*>/, '<table>').trim()
  const rows = grid(html)
  const { source: carve, diagnostics } = importDocument(html, { from: 'html' })
  const escaped = ({ text }) => text.replaceAll('|', '\\|')
  const firstBodyRow = rows.findIndex((row) => row.some((cell) => !cell.header))
  return {
    merged: rows.some((row) => row.some((cell) => cell.join)),
    exact: JSON.stringify(grid(render(carve))) === JSON.stringify(rows),
    warnings: diagnostics.map(({ code }) => code),
    html,
    'html-min': html.replace(/>\s+</g, '><'),
    carve: carve.trim(),
    ltem: pipeTable(rows, Math.max(1, firstBodyRow), (cell) => (cell.join ? cell.join.repeat(2) : escaped(cell))),
    markdown: pipeTable(rows, 1, escaped),
  }
}

export function loadTables() {
  const base = join(here, 'data/data/formats/html')
  const tables = {}
  for (const level of ['L1', 'L2', 'L3', 'L4', 'L5']) {
    for (const file of readdirSync(join(base, level)).sort()) {
      const source = readFileSync(join(base, level, file), 'utf8')
      if (source.match(/<table/g)?.length === 1) tables[file.replace('.html', '')] = convert(source)
    }
  }
  return tables
}

if (import.meta.main ?? process.argv[1] === import.meta.filename) {
  const tables = loadTables()
  const all = Object.entries(tables)
  const inexact = all.filter(([, table]) => !table.exact)
  const report = {
    tables: all.length,
    withMergedCells: all.filter(([, table]) => table.merged).length,
    exactRoundTrips: all.length - inexact.length,
    inexact: inexact.map(([id, { warnings }]) => ({ id, warnings })),
  }
  writeFileSync(join(here, 'data/tables.json'), JSON.stringify(tables))
  mkdirSync(join(here, 'results'), { recursive: true })
  writeFileSync(join(here, 'results/round-trip.json'), `${JSON.stringify(report, null, 2)}\n`)
  console.log(report)
}
