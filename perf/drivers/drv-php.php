<?php
// PHP driver: php drv-php.php <api 0.1|0.2> <vendor/autoload.php> <corpus dir>
// Reads JSON lines {op,file,reps,warm} on stdin and answers {ns:[...]} or {err} per line.
declare(strict_types=1);

[, $api, $autoload, $corpus] = $argv;
$cache = [];
$read = static function (string $f) use (&$cache, $corpus): string {
    if (!isset($cache[$f])) {
        $text = file_get_contents($corpus . '/' . $f);
        if ($text === false) {
            throw new RuntimeException('not found: ' . $f);
        }
        $cache[$f] = $text;
    }

    return $cache[$f];
};

require $autoload;
$native = getenv('PERF_COUNT_SO') ? FFI::cdef('void count_begin(void); unsigned long long count_end(void);', getenv('PERF_COUNT_SO')) : null;
if ($api === '0.2') {
    $names = ['carve.cite', 'carve.codeGroup', 'carve.details', 'carve.fencedRender.mermaid', 'carve.imgFence.image',
        'carve.imgFence.img', 'carve.mathBlock', 'carve.spoiler', 'carve.spoilerBlock', 'carve.tabs', 'carve.wiki'];
    // The typed API (carve-php 0.2.1) takes Options objects, enums and resolver records instead of arrays and strings.
    $optionsClass = class_exists(\MarkupCarve\Carve\Options::class)
        && enum_exists(\MarkupCarve\Carve\Option\RenderMode::class)
        ? \MarkupCarve\Carve\Options::class
        : (class_exists(\MarkupCarve\Carve\Generated\Options::class) ? \MarkupCarve\Carve\Generated\Options::class : null);
    $ops = $optionsClass !== null ? typedOps($names, $read, $optionsClass) : arrayOps($names, $read);
    if (method_exists(\MarkupCarve\Carve\Carve::class, 'renderDiff')) {
        $ops['diff'] = static function (string $s): string {
            [$before, $after] = explode("\0", $s, 2);

            return \MarkupCarve\Carve\Carve::renderDiff(\MarkupCarve\Carve\Carve::parse($before), \MarkupCarve\Carve\Carve::parse($after));
        };
    }
} elseif ($api === '0.1') {
    $conv = new \MarkupCarve\Carve\CarveConverter();
    $linter = new \MarkupCarve\Carve\Lint\DocumentLinter();
    $ops = [
        'parse' => static fn (string $s) => $conv->parse($s),
        'render' => static fn (string $s) => $conv->convert($s),
        'lint' => static fn (string $s) => $linter->lint($s),
        'fmt' => static fn (string $s) => \MarkupCarve\Carve\CarveConverter::toCarve($s),
        'import' => static fn (string $s) => (new \MarkupCarve\Carve\Converter\HtmlToCarve())->convert($s),
    ];
} else {
    fwrite(STDERR, "unknown api $api\n");
    exit(2);
}

/**
 * @param list<string> $names
 * @return array<string, Closure>
 */
function arrayOps(array $names, Closure $read): array
{
    $withRenderer = array_values(array_filter($names, static fn ($n) => \MarkupCarve\Carve\Extension\Standard::renderer($n, 'interactive') !== null));
    $extOpts = ['extensions' => $names, 'renderers' => array_fill_keys($withRenderer, 'standard')];
    $resolver = static fn (array $req): array => ['text' => $read($req['path']), 'id' => $req['path']];

    return [
        'parse' => static fn (string $s) => \MarkupCarve\Carve\Carve::parse($s),
        'render' => static fn (string $s) => \MarkupCarve\Carve\Carve::render($s),
        'ext' => static fn (string $s) => \MarkupCarve\Carve\Carve::render($s, $extOpts),
        'lint' => static fn (string $s) => \MarkupCarve\Carve\Carve::lint($s),
        'fmt' => static fn (string $s) => \MarkupCarve\Carve\Carve::format($s),
        'fix' => static fn (string $s) => \MarkupCarve\Carve\Cli\Fixer::fix($s, []),
        'import' => static fn (string $s) => \MarkupCarve\Carve\Carve::importHtml($s),
        'include' => static fn (string $s) => \MarkupCarve\Carve\Carve::render($s, ['includes' => ['resolver' => $resolver, 'file' => 'entry.crv']]),
    ];
}

/**
 * The same cells through the typed API: the catalog names resolve to their definitions, and HTML import is
 * importDocument() with its default format once importHtml() is gone.
 *
 * @param list<string> $names
 * @return array<string, Closure>
 */
function typedOps(array $names, Closure $read, string $optionsClass): array
{
    $standard = \MarkupCarve\Carve\Extension\Standard::class;
    $optionNamespace = substr($optionsClass, 0, -strlen('Options')) . 'Option\\';
    $renderModeClass = $optionNamespace . 'RenderMode';
    $standardRendererClass = $optionNamespace . 'StandardRenderer';
    $renderersClass = $optionNamespace . 'Renderers';
    $includesClass = $optionNamespace . 'Includes';
    // Standard::renderer() took the mode as a string on typed-api commits before the RenderMode enum.
    $modeType = (new ReflectionMethod($standard, 'renderer'))->getParameters()[1]->getType();
    $mode = $modeType instanceof ReflectionNamedType && $modeType->getName() === 'string'
        ? 'interactive'
        : $renderModeClass::Interactive;
    // carve.spoiler and carve.spoilerBlock each register both halves; 0.2.0 dropped the repeat by name.
    $definitions = [];
    foreach ($names as $n) {
        foreach ($standard::definitions($n) ?? [] as $definition) {
            $definitions[$definition->name] ??= $definition;
        }
    }
    $renderers = [];
    foreach ($names as $n) {
        if ($standard::renderer($n, $mode) !== null) {
            $renderers[$n] = new $standardRendererClass();
        }
    }
    $extOpts = new $optionsClass(
        extensions: array_values($definitions),
        renderers: new $renderersClass($renderers),
    );
    // Earlier typed-api commits had Options before the IncludeRequest/IncludeResponse resolver records.
    $resolver = class_exists(\MarkupCarve\Carve\Include\IncludeRequest::class)
        ? static fn (\MarkupCarve\Carve\Include\IncludeRequest $req) => new \MarkupCarve\Carve\Include\IncludeResponse(
            text: $read($req->path),
            id: $req->path,
        )
        : static fn (array $req): array => ['text' => $read($req['path']), 'id' => $req['path']];
    $import = method_exists(\MarkupCarve\Carve\Carve::class, 'importHtml') ? 'importHtml' : 'importDocument';
    $includeOpts = new $optionsClass(
        includes: new $includesClass($resolver, file: 'entry.crv'),
    );

    return [
        'parse' => static fn (string $s) => \MarkupCarve\Carve\Carve::parse($s),
        'render' => static fn (string $s) => \MarkupCarve\Carve\Carve::render($s),
        'ext' => static fn (string $s) => \MarkupCarve\Carve\Carve::render($s, $extOpts),
        'lint' => static fn (string $s) => \MarkupCarve\Carve\Carve::lint($s),
        'fmt' => static fn (string $s) => \MarkupCarve\Carve\Carve::format($s),
        'fix' => static fn (string $s) => \MarkupCarve\Carve\Cli\Fixer::fix($s, []),
        'import' => static fn (string $s) => \MarkupCarve\Carve\Carve::{$import}($s),
        'include' => static fn (string $s) => \MarkupCarve\Carve\Carve::render($s, $includeOpts),
    ];
}

function waitMark(string $mark): void
{
    while (($line = fgets(STDIN)) !== false || !feof(STDIN)) {
        if ($line === false) {
            continue;
        }
        $token = trim($line);
        if ($token === $mark) {
            return;
        }
        if ($token !== 'P') {
            throw new RuntimeException("expected $mark, got $token");
        }
    }
    throw new RuntimeException("expected $mark, got EOF");
}

// fgets gives up after default_socket_timeout while another driver holds the round; only EOF ends the loop.
while (($line = fgets(STDIN)) !== false || !feof(STDIN)) {
    if ($line === false) {
        continue;
    }
    $req = json_decode($line, true);
    $f = $ops[$req['op']] ?? null;
    if ($f === null) {
        echo json_encode(['err' => 'unsupported']), "\n";
        continue;
    }
    try {
        $s = $read($req['file']);
        // A prior cell can leave cyclic objects and allocator pages behind. Clear both before
        // this cell's warm-up, outside the instruction counter, on either side of the gate.
        gc_collect_cycles();
        gc_mem_caches();
        // The orchestrator sends a separate counted request after its warm-up request. That
        // request also needs a warm call after this reset so its allocator is warm when counted.
        $warm = max($req['warm'] ?? 0, ($req['measure'] ?? false) ? 1 : 0);
        for ($i = 0; $i < $warm; $i++) {
            $f($s);
        }
        if (($req['measure'] ?? false) && $native === null) {
            throw new RuntimeException('instruction counter missing');
        }
        if ($req['measure'] ?? false) {
            echo "READY\n";
            waitMark('G');
        }
        $ns = [];
        $instructions = 0;
        if ($req['measure'] ?? false) {
            $native->count_begin();
        }
        try {
            for ($i = 0; $i < $req['reps']; $i++) {
                $t = hrtime(true);
                $f($s);
                $ns[] = hrtime(true) - $t;
            }
            $reply = ['ns' => $ns];
        } catch (\Throwable $e) {
            $reply = ['err' => substr(get_class($e) . ': ' . $e->getMessage(), 0, 200)];
        } finally {
            if ($req['measure'] ?? false) {
                $instructions = (int) $native->count_end();
            }
        }
        if (($req['measure'] ?? false) && !isset($reply['err'])) {
            $reply['instructions'] = $instructions;
        }
        if ($req['measure'] ?? false) {
            echo "DONE\n";
            waitMark('R');
        }
        echo json_encode($reply), "\n";
    } catch (\Throwable $e) {
        echo json_encode(['err' => substr(get_class($e) . ': ' . $e->getMessage(), 0, 200)]), "\n";
    }
}
