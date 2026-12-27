// Reads the HTML tables of LTEM-STB and writes each one in every format compared here.
// The importer writes the Carve source; the grid read from the HTML gives LTEM and Markdown.
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { importDocument, render } from '@markup-carve/carve'
import { micromark } from 'micromark'
import { gfmStrikethrough, gfmStrikethroughHtml } from 'micromark-extension-gfm-strikethrough'
import { gfmTable, gfmTableHtml } from 'micromark-extension-gfm-table'
import { parseFragment } from 'parse5'

const here = import.meta.dirname
// Carve renders typographic quotes and dashes, so both sides are compared in ASCII.
const typography = { '’': "'", '‘': "'", '“': '"', '”': '"', '–': '--', '—': '---', '…': '...' }

/** The text of a parsed cell; a line break counts as a space. */
function plain(cell) {
  const text = (node) => node.nodeName === '#text' ? node.value : node.nodeName === 'br' ? ' ' : (node.childNodes ?? []).map(text).join('')
  return text(cell)
    .replace(/[’‘“”–—…]/g, (mark) => typography[mark])
    .replace(/\s+/g, ' ')
    .trim()
}

const elements = (node, name) => (node.childNodes ?? []).flatMap((child) => (child.nodeName === name ? [child] : elements(child, name)))

/** Rows of `{text, join, header}`; `join` is `<` or `^` for a position another cell covers. */
export function grid(html) {
  const covered = new Map()
  return elements(parseFragment(html), 'tr').map((tr, y) => {
    const row = []
    const fill = () => {
      while (covered.has(`${y},${row.length}`)) row.push(covered.get(`${y},${row.length}`))
    }
    for (const cell of tr.childNodes.filter(({ nodeName }) => nodeName === 'td' || nodeName === 'th')) {
      fill()
      const span = (name) => Math.max(1, parseInt(cell.attrs.find((attribute) => attribute.name === name)?.value, 10) || 1)
      const [columns, rows, text, header] = [span('colspan'), span('rowspan'), plain(cell), cell.nodeName === 'th']
      for (let dx = 0; dx < columns; dx++) {
        for (let dy = 1; dy < rows; dy++) covered.set(`${y + dy},${row.length}`, { text, join: dx ? '<' : '^', header })
        row.push({ text, join: dx ? '<' : '', header })
      }
    }
    fill()
    return row
  })
}

/** Drops the whitespace between table tags. Whitespace inside a cell can separate words, so it stays. */
export function minify(html) {
  const outer = 'table|thead|tbody|tfoot|tr|colgroup|col'
  return html.replace(new RegExp(`(<(?:/(?:${outer}|t[dh]|caption)|${outer})\\b[^>]*>)\\s+(?=<(?:/?(?:${outer})|t[dh]|caption)\\b)`, 'gi'), '$1')
}

const gfm = { allowDangerousHtml: true, extensions: [gfmTable(), gfmStrikethrough()], htmlExtensions: [gfmTableHtml(), gfmStrikethroughHtml()] }

/** The text as a Markdown table cell, escaped where Markdown would read markup or an entity in it. */
export function markdownCell(text) {
  const piped = text.replaceAll('|', '\\|')
  const [cell] = elements(parseFragment(micromark(`| ${piped} |\n|---|`, gfm)), 'th')
  // A backslash before the escaped pipe splits the cell, so there may be no header at all.
  const literal = cell?.childNodes.every(({ nodeName }) => nodeName === '#text') && plain(cell) === text
  return literal ? piped : text.replace(/[\\`*_[\]<>&|~]/g, '\\$&')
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
    'html-min': minify(html),
    carve: carve.trim(),
    ltem: pipeTable(rows, Math.max(1, firstBodyRow), (cell) => (cell.join ? cell.join.repeat(2) : escaped(cell))),
    markdown: pipeTable(rows, 1, ({ text }) => markdownCell(text)),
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
