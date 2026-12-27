export function normalize(value) {
  return String(value).toLowerCase().replace(/[,\s]/g, '')
}

/** Whether the answer holds the reference, not as part of another number: `705 units` holds `705`, `1705` does not. */
export function contains(said, reference) {
  const between = String.raw`[,\s]*`
  const body = [...reference].map((char) => char.replace(/[\\^$.*+?()[\]{}|/-]/, String.raw`\$&`)).join(between)
  const before = /^\d/.test(reference) ? String.raw`(?<!\d${between}|\.|\de[+-]?)` : ''
  const after = /\d$/.test(reference) ? String.raw`(?!${between}\d|\.\d|e[+-]?\d)` : ''
  return new RegExp(before + body + after).test(String(said).toLowerCase())
}
