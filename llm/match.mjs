export function normalize(value) {
  return String(value).toLowerCase().replace(/[,\s]/g, '')
}

/** Whether the answer holds the reference, not as part of a longer number: `705 units` holds `705`, `1705` does not. */
export function contains(said, reference) {
  const text = normalize(said)
  for (let at = text.indexOf(reference); at !== -1; at = text.indexOf(reference, at + 1)) {
    const before = text.slice(0, at)
    const after = text.slice(at + reference.length)
    if (!(/^\d/.test(reference) && /[\d.]$/.test(before)) && !(/\d$/.test(reference) && /^\.?\d/.test(after))) return true
  }
  return false
}
