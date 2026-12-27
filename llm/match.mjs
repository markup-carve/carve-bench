export function normalize(value) {
  return String(value).toLowerCase().replace(/[,\s]/g, '')
}

const SUPER = '⁰¹²³⁴⁵⁶⁷⁸⁹'

/** Whether the answer holds the reference, not as part of another number: `705 units` holds `705`, `1705` and `-705` do not. */
export function contains(said, reference) {
  const between = String.raw`[,\s]*`
  const body = [...reference].map((char) => char.replace(/[\\^$.*+?()[\]{}|/]/, String.raw`\$&`)).join(between)
  // A minus sign right after a digit or letter is a range or a hyphen.
  const before = /^\d/.test(reference) ? String.raw`(?<!\d${between}|\.|\de[+-]?|\^[+\-−]?|(?<![\p{L}\d])[\-−])` : ''
  const power = String.raw`\s*[×x*·]\s*10(?:\^|[⁺⁻${SUPER}])`
  const after = new RegExp(`[\\d${SUPER}]$`).test(reference) ? String.raw`(?!${between}\d|\.\d|e[+-]?\d|\^|[⁺⁻${SUPER}]|${power})` : ''
  return new RegExp(before + body + after, 'u').test(String(said).toLowerCase())
}
