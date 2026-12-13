// Each cell gets its own initial warm-up before the first counted round.
// Rust needs several calls to settle allocator state, including on small cells.
export function warmCount(engine, round, file) {
  if (round !== 0) return 0
  if (engine.startsWith('rs-')) return 10
  if (engine.startsWith('js-')) return /-2k\.crv$/.test(file) ? 10 : 2
  return 1
}
