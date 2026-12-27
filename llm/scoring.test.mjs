import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { render } from '@markup-carve/carve'
import { micromark } from 'micromark'
import { gfmTable, gfmTableHtml } from 'micromark-extension-gfm-table'
import { CONSTRUCTS, answerText, constructsIn } from './constructs.mjs'
import { convert, grid, markdownCell, minify } from './tables.mjs'

const stored = JSON.parse(readFileSync(new URL('results/answers/claude-sonnet-5-6.json', import.meta.url), 'utf8')).results['write-card-0'].text.trim()
const missing = (source) => {
  const found = constructsIn(render(source))
  return CONSTRUCTS.filter((name) => !found.includes(name))
}
const table = (cells) => `<table><tr>${cells}</tr></table>`

test('spans count with either quote style and with spaces around the equals sign', () => {
  for (const span of ['colspan=2', 'colspan="2"', "colspan='2'", 'colspan = "2"']) {
    const result = convert(`<table><tr><th ${span}>A</th></tr>\n<tr><td>1</td><td>2</td></tr></table>`)
    assert.deepEqual([result.merged, result.exact], [true, true], span)
  }
})

test('every entity is read as the character it names', () => {
  const [row] = grid(table('<td>&#x1F600;</td><td>5 &times; 10</td><td>&amp;lt;</td>'))
  assert.deepEqual(row.map(({ text }) => text), ['😀', '5 × 10', '&lt;'])
  assert.equal(convert(table('<td>&#x1F600;</td>')).exact, true)
})

test('minified HTML keeps the spaces inside a cell', () => {
  assert.equal(
    minify('<table>\n <tr>\n  <td><b>New</b> <i>York</i></td>\n  <td>x</td>\n </tr>\n</table>'),
    '<table><tr><td><b>New</b> <i>York</i></td><td>x</td></tr></table>',
  )
})

test('a Markdown cell is escaped only where Markdown would read something else', () => {
  for (const text of ['5*', 'a_b', '3 < 4', 'R&D', '[1]', '# 1', '~5']) assert.equal(markdownCell(text), text)
  assert.equal(markdownCell('a|b'), 'a\\|b')
  assert.equal(markdownCell('<x>'), '\\<x\\>')
  assert.equal(markdownCell('*ok*'), '\\*ok\\*')
  assert.equal(markdownCell('~~no~~'), '\\~\\~no\\~\\~')
  assert.equal(markdownCell('&lt;'), '\\&lt;')
  assert.equal(markdownCell('a\\*b'), 'a\\\\\\*b')
})

test('an escaped cell renders as its own text', () => {
  for (const text of ['a\\|b', '<x>', '*ok*', '&lt;', '\\', '`a|b`', '[a](b)']) {
    const html = micromark(`| ${markdownCell(text)} | z |\n|---|---|`, { extensions: [gfmTable()], htmlExtensions: [gfmTableHtml()] })
    assert.deepEqual(grid(html)[0].map((cell) => cell.text), [text, 'z'])
  }
})

test('an invalid span counts as one cell', () => {
  for (const span of ['-1', '0', 'x']) assert.equal(grid(table(`<td colspan="${span}">a</td>`))[0].length, 1, span)
})

test('a data attribute is not a span', () => {
  const html = (prefix) => `<table><thead><tr><th scope="col" ${prefix}colspan="2">A</th></tr></thead><tbody><tr><td ${prefix}rowspan="2">1</td></tr></tbody></table>`
  assert.deepEqual(constructsIn(html('')), ['headerRow', 'columnSpan', 'rowSpan'])
  assert.deepEqual(constructsIn(html('data-')), ['headerRow'])
})

test('the stored answer has every construct', () => assert.deepEqual(missing(answerText(stored)), []))

test('the header span must be a header cell, in the same table as the rest', () => {
  const lines = stored.split('\n')
  const first = lines.findIndex((line) => line.startsWith('|'))
  const last = lines.findIndex((line, at) => at > first && line.startsWith('^ '))
  assert.ok(first > 0 && last > first)
  const withTable = (...source) => [...lines.slice(0, first), ...source, ...lines.slice(last + 1)].join('\n')
  const spans = ['|= A |= < |', '| X | 1 |', '| ^ | 2 |']
  assert.deepEqual(missing(withTable(...spans, '^ Example')), [])
  assert.deepEqual(missing(withTable(...spans, '', '|= H |', '| 1 |', '^ Example')), ['tableCaption'])
  assert.deepEqual(missing(withTable('{header-rows=1}', '|= H | A | < |', '| X | Y | Z |', '| ^ | 1 | 2 |', '^ Example')), ['columnSpan'])
})

test('emphasis with attributes is still emphasis', () => {
  assert.deepEqual(constructsIn('<p><em class="key">a</em> <strong id="b">b</strong></p>'), ['italic', 'bold'])
  assert.deepEqual(constructsIn('<p><embed></p>'), [])
})

test('a code fence around the answer is removed with either line ending', () => {
  const fence = '`'.repeat(3)
  const source = '# Title\n\nText.'
  const fenced = `${fence}crv\n${source}\n${fence}`
  assert.equal(answerText(fenced), source)
  assert.equal(answerText(fenced.replaceAll('\n', '\r\n')), source)
})
