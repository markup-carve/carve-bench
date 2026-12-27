// Finds the constructs of the writing prompt in a rendered answer.
/** What the model said, without a reasoning block or a code fence around the whole answer. */
export function answerText(text) {
  return text.replaceAll('\r\n', '\n').replace(/^[\s\S]*<\/think>/, '').trim().replace(/^```+\w*\n([\s\S]*)\n```+$/, '$1')
}

const inside = (html, tag) => [...html.matchAll(new RegExp(`<${tag}[ >][\\s\\S]*?</${tag}>`, 'g'))].map(([match]) => match)

/** Whether a link reaches a heading other than the first one, which is the document title. */
function linksToSection(html) {
  const headings = [...html.matchAll(/(?:<section[^>]* id="([^"]+)"[^>]*>\s*)?<h[1-6](?:[^>]* id="([^"]+)")?[^>]*>/g)]
  const sections = new Set(headings.slice(1).flatMap(([, section, heading]) => [section, heading]).filter(Boolean))
  return [...html.matchAll(/<a [^>]*href="#([^"]+)"/g)].some(([, target]) => sections.has(target))
}

/** The prompt asks for one table with all of these. */
const TABLE = {
  headerRow: (table) => inside(table, 'thead').some((head) => /<th[ >]/.test(head)),
  columnSpan: (table) => inside(table, 'thead').some((head) => /<th(?: [^>]*)? colspan="2"/.test(head)),
  rowSpan: (table) => inside(table, 'tbody').some((body) => /<t[hd](?: [^>]*)? rowspan="2"/.test(body)),
  tableCaption: (table) => table.includes('<caption'),
}

const DOCUMENT = {
  headings: (html) => (html.match(/<h[1-6][ >]/g) ?? []).length >= 3,
  italic: (html) => /<em[ >]/.test(html),
  bold: (html) => /<strong[ >]/.test(html),
  callout: (html) => /<(aside|div)[^>]* class="[^"]*\bwarning\b/.test(html),
  figureCaption: (html) => inside(html, 'figure').some((figure) => figure.includes('<img') && figure.includes('<figcaption')),
  footnote: (html) => html.includes('role="doc-noteref"') && html.includes('role="doc-endnotes"'),
  crossReference: linksToSection,
  taskList: (html) => {
    const boxes = (html.match(/<input[^>]*type="checkbox"[^>]*>/g) ?? []).map((box) => box.replace(/"[^"]*"/g, ''))
    return boxes.some((box) => / checked/.test(box)) && boxes.some((box) => !/ checked/.test(box))
  },
}

const passed = (tests, html) => Object.keys(tests).filter((name) => tests[name](html))

/** One name per construct the writing prompt asks for. */
export const CONSTRUCTS = ['headings', 'italic', 'bold', 'callout', ...Object.keys(TABLE), 'figureCaption', 'footnote', 'crossReference', 'taskList']

/** The constructs found in the rendered HTML; those of the table count from the one table that has the most. */
export function constructsIn(html) {
  const tables = inside(html, 'table').map((table) => passed(TABLE, table)).sort((a, b) => b.length - a.length)
  const found = new Set([...passed(DOCUMENT, html), ...(tables[0] ?? [])])
  return CONSTRUCTS.filter((name) => found.has(name))
}
