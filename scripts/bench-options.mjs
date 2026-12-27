// Arguments and PHP flags of scripts/run.mjs, checked before a run replaces any result.
export const JIT = { off: ['-d', 'opcache.jit=disable'], tracing: ['-d', 'opcache.jit=tracing', '-d', 'opcache.jit_buffer_size=64M'] }
const EXTENSIONS = ['ctype', 'mbstring', 'intl', 'dom', 'tokenizer']
const PHP_FLAGS = ['-n', ...EXTENSIONS.flatMap((name) => ['-d', `extension=${name}`]), '-d', 'memory_limit=4G', '-d', 'opcache.enable_cli=1']
const PROBE = `$missing = array_diff(${JSON.stringify(EXTENSIONS)}, array_filter(${JSON.stringify(EXTENSIONS)}, 'extension_loaded'));
echo $missing ? 'no ' . implode(', ', $missing) : ((opcache_get_status(false)['jit']['on'] ?? false) ? 'tracing' : 'off');`

export function roundsOption(argv) {
  const at = argv.indexOf('--rounds')
  if (at < 0) return 15
  const rounds = Number(argv[at + 1])
  if (!Number.isSafeInteger(rounds) || rounds < 1) throw new Error(`--rounds must be a positive integer, got ${argv[at + 1]}`)
  return rounds
}

/** Flags per lane. `php(args)` runs PHP and returns its output. Throws when a lane would not get its extensions and the JIT state it is named after. */
export function phpLanes(php) {
  // PHP 8.5 has OPcache built in and cannot load it a second time; before that, -n leaves it out.
  const builtIn = php(['-n', '-r', 'echo (int) extension_loaded("Zend OPcache");']) === '1'
  const base = [...PHP_FLAGS, ...(builtIn ? [] : ['-d', 'zend_extension=opcache'])]
  return Object.fromEntries(Object.entries(JIT).map(([mode, flags]) => {
    const all = [...base, ...flags]
    // Startup warnings, such as for an extension that is compiled in, must not mix with the answer.
    const state = php([...all, '-d', 'display_errors=stderr', '-r', PROBE])
    if (state !== mode) throw new Error(`PHP lane with JIT ${mode}: PHP reports ${state || 'nothing'}`)
    return [mode, all]
  }))
}
