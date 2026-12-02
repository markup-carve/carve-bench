# carve-bench: Carve 0.2 and Carve 0.1

This branch measures the three Carve 0.2 engines against their Carve 0.1 engines and against the
peers of their own language. The parse and HTML measures use the normal path: parse the source to
the full tree, then render HTML from that tree. The harness also measures each Carve version's
default one-call API with its shortcuts enabled.

The numbers below are from a laptop with a desktop session open and no other jobs running (load
average 2 to 4 on 16 threads, given with the results).

## What is measured

| Language | Carve 0.2 | Carve 0.1, tree route | Peers (default configuration) |
|---|---|---|---|
| JavaScript | `parse(src)` and `render(src)` of the carve-js package build (`dist/index.js`) | `resolve(parse(src))`, and `renderHtml(resolve(parse(src, { positions })))` | markdown-it, commonmark.js, djot.js |
| Rust | `carve::parse_resolved_in` (the arena tree the renderer works on) and `carve::render` | `carve::parse`, and `carve::render_html(&carve::parse(src))` of the 0.1 crate | pulldown-cmark, comrak, jotdown |
| PHP | `Carve::parse` and `Carve::toHtml` | `CarveConverter::parse`, and `render(parse(src))` | league/commonmark (GFM converter), php-collective/djot (`parse`, then `render`) |

Two tree-route measures per engine and document: **parse to tree** (source to the tree the engine renders
from) and **parse plus HTML**. Each is given in microseconds per document and in MB/s of the
engine's own input (1 MB = 10^6 bytes). The tables here show MB/s from the median; every median
and minimum in microseconds is in [`results/RESULTS.md`](results/RESULTS.md), every sample in the
JSON files next to it. A third measure compares the Carve 0.2 and 0.1 default calls.
The committed tables below predate that measure; a new full run will add its numbers.

Documents (see [`documents/SOURCE.md`](documents/SOURCE.md)): the four document triples of carve-js
`next2`, each in Carve (`.crv`), Markdown (`.md`) and Djot (`.dj`) with the same content, and a
`1mb` document built from their concatenation. Each engine reads its own language.

## Not like for like: what each engine builds

The peers do not all do the same job, and the fastest ones do the least. Read every comparison with
this table next to it.

| Engine | What "parse" gives | Tree? |
|---|---|---|
| Carve 0.2, Carve 0.1 | a typed document tree with a source span on every block and inline node, then a resolve step (references, heading ids, footnote and caption numbers, sections) | yes |
| commonmark.js | a node tree | yes |
| djot.js | a node tree | yes |
| comrak | a node tree in an arena | yes |
| league/commonmark | a node tree | yes |
| php-collective/djot | a node tree | yes |
| markdown-it | a flat list of tokens; inline content hangs below block tokens | **no tree** |
| pulldown-cmark | a stream of events, pulled by the renderer | **no tree** |
| jotdown | a stream of events, pulled by the renderer | **no tree** |

What follows from it:

- **pulldown-cmark and jotdown are a different kind of program.** They never hold the document.
  Their HTML is written while the source is read, which is what the fast paths of Carve 0.1 did and
  what the default-call measure allows for Carve. Their "parse to tree" number here is the event stream
  collected into a list, so that there is a number at all. Part of their lead over Carve 0.2 in Rust
  (pulldown-cmark 3.7x to 5.8x, jotdown 1.5x to 2.3x) is the tree they do not build; this benchmark cannot say how large that part is. No tree
  also means no formatter, no linter with positions, no round trip and nothing for other tools to
  work on. They are in the tables as a ceiling, marked "(no tree)".
- **The like-for-like peers are the ones with a tree:** commonmark.js and djot.js in JavaScript,
  comrak in Rust, league/commonmark and php-collective/djot in PHP.
- **Even those do less per node.** Carve 0.2 keeps a source span on every node, inline nodes
  included, keeps the facts a writer needs to give the source back, and runs a resolve step before
  it renders. The CommonMark engines also read a smaller language in their default configuration
  (no attributes, no footnotes, no captions or cross-references; tables only where the engine has
  them on). This benchmark does not try to equalize that; it says so here instead.

## Tree-route measure

- **JavaScript.** `carveToHtml` first tries `tryFastHtml`, then `tryFastAstDocument` and an internal
  HTML-only parse. The benchmark calls the public `parse`, `resolve` and `renderHtml` instead, none
  of which reaches those functions. For the HTML measure, positions are on only when the source
  holds an image, the rule `carveToHtml` itself applies; the parse measure uses the default
  (positions on), as Carve 0.2's `parse` does.
- **Rust.** `carve::to_html` first tries `try_layout_html`. The benchmark calls `carve::parse` and
  then `carve::render_html(&doc)`, which takes only the tree and has no source to lay out from.
- **PHP.** `CarveConverter::convert` first tries the borrowed HTML layout and hands the source to
  the renderer. The benchmark calls `parse` and then `render($document)`; `render` alone has no
  source, so the renderer takes its tree route.

Carve 0.2 has shortcuts of its own on `main`. Called with a string and no options, carve-js
`render(src)` first tries `denseListHtml` and `fastCoreHtml`, and carve-php `Carve::toHtml($src)` tries
`CoreLayout::render`; all three write HTML without a tree. The harnesses pass default options
explicitly for the tree-route measure (`render(src, {})`, `toHtml($src, ['extensions' => []])`), which skips them and gives the
same HTML on all five documents. Without that, `commonmark-core` measured 2.4x (JavaScript) and 13x to
15x (PHP) faster for parse plus HTML than for parse alone. carve-rs has a `fast_plain` route in
`carve::render`; it declines all five documents, so the Rust harness is unchanged.

Each harness proves the route on the input `# Title\n\nHello *world*.\n`, which the JavaScript and
PHP fast paths serve (checked through their internal planners): it parses, edits the first text
node of the tree, renders again, and records that the edit shows in the HTML and that the unedited
HTML equals the engine's one-call output. The records are the `route` fields of the result files.

## Results

<!-- results:start -->

Measured 2026-12-02T23:25:56.843Z to 2026-12-02T23:36:17.746Z on AMD Ryzen 9 PRO 7940HS w/ Radeon 780M Graphics (16 threads), Linux 7.0.0-42-generic. v22.22.2, PHP 8.5.13, rustc 1.97.1 (8bab26f4f 2026-07-14). Harness commit `d7c85b3de743304b9dce693d5e7df67e1d9b48e0`. Engine commits: carve-js `1cd9817d15b9b1e4c54eacecea462a0af566f690`, carve-rs `4bf25c8aab61b98a243b4cee843e34f691e884dd`, carve-php `ceb41c69f43d6e28e7955cb9e66c7d20444fe8f3`, carve-js-0.1 `794d96425355a309765c5ca254ee4f19b6bacfca`, carve-rs-0.1 `0a56283f1e745643bc78cdd6fb11ac7344fb88c7`, carve-php-0.1 `540daa81c1afb562cd5980c89f9cddf53bfb4fb8`, djot.js-main `fd0c3af998bc33dd2ba25f63186c556ba902cdc6`. Load average at start 3.15, 3.11, 3.12, at end 4.57, 4.35, 3.95.

### Parse plus HTML, normal path

| JavaScript: parse plus HTML, MB/s | commonmark-core | prose | lists-tables | reference-heavy | 1mb |
|---|--:|--:|--:|--:|--:|
| Carve 0.2 | 11.8 | 28.8 | 17.5 | 23.2 | 11.8 |
| Carve 0.1 | 0.6 | 6.7 | 1.8 | 2.1 | 1.0 |
| markdown-it (token list) | 6.4 | 16.2 | 11.1 | 14.3 | 7.1 |
| commonmark.js | 13.2 | 41.7 | 37.0 | 33.6 | 11.0 |
| djot.js | 5.6 | 19.6 | 11.0 | 17.6 | 7.4 |
| djot.js main (unreleased) | 11.8 | 41.6 | 20.1 | 29.4 | 10.8 |

| Rust: parse plus HTML, MB/s | commonmark-core | prose | lists-tables | reference-heavy | 1mb |
|---|--:|--:|--:|--:|--:|
| Carve 0.2 | 36.9 | 81.8 | 61.2 | 60.7 | 22.6 |
| Carve 0.1 | 8.1 | 32.8 | 29.5 | 8.9 | 2.4 |
| pulldown-cmark (no tree) | 125.9 | 253.9 | 227.0 | 215.2 | 154.4 |
| comrak | 53.4 | 117.2 | 101.4 | 102.8 | 46.4 |
| comrak + extensions | 45.5 | 101.2 | 74.9 | 74.5 | 27.5 |
| jotdown (no tree) | 51.0 | 109.0 | 83.5 | 99.4 | 63.7 |

| PHP, JIT off: parse plus HTML, MB/s | commonmark-core | prose | lists-tables | reference-heavy | 1mb |
|---|--:|--:|--:|--:|--:|
| Carve 0.2 | 2.1 | 6.6 | 4.6 | 6.0 | 2.4 |
| Carve 0.1 | 0.3 | 3.1 | 1.0 | 1.5 | 0.4 |
| league/commonmark GFM | 1.1 | 3.6 | 2.4 | 3.4 | 1.6 |
| php-collective/djot | 2.1 | 5.8 | 4.1 | 5.2 | 2.2 |

| PHP, opcache.jit=tracing: parse plus HTML, MB/s | commonmark-core | prose | lists-tables | reference-heavy | 1mb |
|---|--:|--:|--:|--:|--:|
| Carve 0.2 | 1.9 | 10.0 | 6.6 | 8.7 | 2.9 |
| Carve 0.1 | 0.4 | 3.5 | 1.2 | 1.8 | 0.4 |
| league/commonmark GFM | 1.1 | 3.3 | 2.1 | 3.3 | 1.6 |
| php-collective/djot | 1.9 | 5.5 | 3.7 | 5.0 | 2.1 |

### Parse to tree

| JavaScript: parse to tree, MB/s | commonmark-core | prose | lists-tables | reference-heavy | 1mb |
|---|--:|--:|--:|--:|--:|
| Carve 0.2 | 11.4 | 30.2 | 19.0 | 25.6 | 13.8 |
| Carve 0.1 | 0.4 | 7.2 | 1.5 | 2.5 | 1.2 |
| markdown-it (token list) | 6.5 | 18.4 | 13.3 | 15.9 | 7.4 |
| commonmark.js | 23.3 | 63.6 | 49.4 | 46.0 | 16.8 |
| djot.js | 6.6 | 23.2 | 12.0 | 21.7 | 8.7 |
| djot.js main (unreleased) | 14.6 | 51.3 | 27.3 | 42.3 | 15.5 |

| Rust: parse to tree, MB/s | commonmark-core | prose | lists-tables | reference-heavy | 1mb |
|---|--:|--:|--:|--:|--:|
| Carve 0.2 | 48.5 | 98.0 | 82.0 | 87.7 | 37.2 |
| Carve 0.2, no resolve | 63.2 | 115.7 | 106.3 | 115.6 | 72.0 |
| Carve 0.1 | 8.0 | 42.5 | 39.1 | 10.9 | 3.1 |
| pulldown-cmark (no tree) | 117.3 | 272.2 | 249.4 | 229.0 | 146.4 |
| comrak | 68.2 | 156.7 | 129.8 | 123.9 | 72.7 |
| comrak + extensions | 59.6 | 136.2 | 107.0 | 101.8 | 39.2 |
| jotdown (no tree) | 55.7 | 126.8 | 91.9 | 122.5 | 70.1 |

| PHP, JIT off: parse to tree, MB/s | commonmark-core | prose | lists-tables | reference-heavy | 1mb |
|---|--:|--:|--:|--:|--:|
| Carve 0.2 | 2.3 | 7.4 | 5.3 | 7.2 | 3.7 |
| Carve 0.1 | 0.4 | 5.3 | 1.4 | 1.9 | 0.6 |
| league/commonmark GFM | 1.4 | 4.2 | 2.8 | 3.7 | 2.1 |
| php-collective/djot | 2.8 | 7.4 | 4.9 | 6.3 | 3.9 |

| PHP, opcache.jit=tracing: parse to tree, MB/s | commonmark-core | prose | lists-tables | reference-heavy | 1mb |
|---|--:|--:|--:|--:|--:|
| Carve 0.2 | 2.9 | 10.8 | 8.7 | 10.4 | 5.0 |
| Carve 0.1 | 0.5 | 5.9 | 1.5 | 2.5 | 0.7 |
| league/commonmark GFM | 1.3 | 3.9 | 2.9 | 3.7 | 2.1 |
| php-collective/djot | 2.5 | 6.7 | 4.4 | 6.4 | 3.8 |

### Carve 0.2 against Carve 0.1 (speed ratio of the medians, above 1x means 0.2 is faster)

| Lane | Measure | commonmark-core | prose | lists-tables | reference-heavy | 1mb |
|---|---|--:|--:|--:|--:|--:|
| JavaScript | parse to tree | 27.95x | 4.17x | 12.60x | 10.19x | 11.74x |
| JavaScript | parse plus HTML | 19.89x | 4.30x | 9.84x | 11.00x | 11.49x |
| Rust | parse to tree | 6.10x | 2.31x | 2.10x | 8.02x | 12.01x |
| Rust | parse plus HTML | 4.58x | 2.49x | 2.07x | 6.81x | 9.43x |
| PHP, JIT off | parse to tree | 6.42x | 1.41x | 3.70x | 3.81x | 6.27x |
| PHP, JIT off | parse plus HTML | 6.59x | 2.12x | 4.38x | 4.04x | 5.95x |
| PHP, opcache.jit=tracing | parse to tree | 6.42x | 1.84x | 5.68x | 4.20x | 7.30x |
| PHP, opcache.jit=tracing | parse plus HTML | 5.40x | 2.83x | 5.42x | 4.71x | 7.78x |

### Default call: Carve 0.2 against Carve 0.1, shortcuts on

Speed ratio of the medians (0.1 time / 0.2 time; above 1x means 0.2 is faster).

| Lane | commonmark-core | prose | lists-tables | reference-heavy | 1mb |
|---|--:|--:|--:|--:|--:|
| JavaScript | 0.68x | 2.55x | 10.28x | 10.76x | 11.15x |
| Rust | 5.34x | 2.39x | 2.26x | 5.94x | 7.89x |
| PHP, JIT off | 0.17x | 1.89x | 4.20x | 3.69x | 5.67x |
| PHP, opcache.jit=tracing | 0.17x | 2.36x | 4.82x | 4.46x | 6.62x |

JavaScript: Carve 0.2 `render(src)`; Carve 0.1 `carveToHtml(src)`.

Rust: Carve 0.2 `carve::render(src, &carve::Options::default())`; Carve 0.1 `carve01::to_html(src)`.

PHP, JIT off: Carve 0.2 `Carve::toHtml($s)`; Carve 0.1 `CarveConverter::convert($s)`.

PHP, opcache.jit=tracing: Carve 0.2 `Carve::toHtml($s)`; Carve 0.1 `CarveConverter::convert($s)`.

Byte-identical to the same version's tree-route HTML:

| Lane | Engine | commonmark-core | prose | lists-tables | reference-heavy | 1mb |
|---|---|--:|--:|--:|--:|--:|
| JavaScript | Carve 0.2 | true | true | true | true | true |
| JavaScript | Carve 0.1 | true | true | true | true | true |
| Rust | Carve 0.2 | true | true | true | true | true |
| Rust | Carve 0.1 | true | true | true | true | true |
| PHP, JIT off | Carve 0.2 | true | true | true | true | true |
| PHP, JIT off | Carve 0.1 | false | false | false | false | false |
| PHP, opcache.jit=tracing | Carve 0.2 | true | true | true | true | true |
| PHP, opcache.jit=tracing | Carve 0.1 | false | false | false | false | false |

### Element counts of the 0.1 and the 0.2 HTML of the `.crv` documents

| JavaScript: document | p 0.1 / 0.2 | li 0.1 / 0.2 | h1-h6 0.1 / 0.2 | a 0.1 / 0.2 | td/th 0.1 / 0.2 | code 0.1 / 0.2 | Within 1% |
|---|--:|--:|--:|--:|--:|--:|---|
| commonmark-core | 600 / 300 | 600 / 600 | 151 / 151 | 300 / 300 | 0 / 0 | 300 / 300 | **does not agree** (largest difference 50.0%) |
| prose | 55 / 55 | 0 / 0 | 20 / 20 | 109 / 109 | 0 / 0 | 118 / 118 | agrees (largest difference 0.0%) |
| lists-tables | 34 / 34 | 96 / 96 | 19 / 19 | 59 / 59 | 86 / 86 | 81 / 81 | agrees (largest difference 0.0%) |
| reference-heavy | 53 / 53 | 30 / 30 | 16 / 16 | 154 / 154 | 0 / 0 | 41 / 41 | agrees (largest difference 0.0%) |
| 1mb | 6438 / 3738 | 6294 / 6294 | 1854 / 1854 | 5422 / 5422 | 774 / 774 | 4748 / 4748 | **does not agree** (largest difference 41.9%) |

| Rust: document | p 0.1 / 0.2 | li 0.1 / 0.2 | h1-h6 0.1 / 0.2 | a 0.1 / 0.2 | td/th 0.1 / 0.2 | code 0.1 / 0.2 | Within 1% |
|---|--:|--:|--:|--:|--:|--:|---|
| commonmark-core | 600 / 300 | 600 / 600 | 151 / 151 | 300 / 300 | 0 / 0 | 300 / 300 | **does not agree** (largest difference 50.0%) |
| prose | 55 / 55 | 0 / 0 | 20 / 20 | 109 / 109 | 0 / 0 | 118 / 118 | agrees (largest difference 0.0%) |
| lists-tables | 34 / 34 | 96 / 96 | 19 / 19 | 59 / 59 | 86 / 86 | 81 / 81 | agrees (largest difference 0.0%) |
| reference-heavy | 53 / 53 | 30 / 30 | 16 / 16 | 154 / 154 | 0 / 0 | 41 / 41 | agrees (largest difference 0.0%) |
| 1mb | 6438 / 3738 | 6294 / 6294 | 1854 / 1854 | 5422 / 5422 | 774 / 774 | 4748 / 4748 | **does not agree** (largest difference 41.9%) |

| PHP, JIT off: document | p 0.1 / 0.2 | li 0.1 / 0.2 | h1-h6 0.1 / 0.2 | a 0.1 / 0.2 | td/th 0.1 / 0.2 | code 0.1 / 0.2 | Within 1% |
|---|--:|--:|--:|--:|--:|--:|---|
| commonmark-core | 600 / 300 | 600 / 600 | 151 / 151 | 300 / 300 | 0 / 0 | 300 / 300 | **does not agree** (largest difference 50.0%) |
| prose | 55 / 55 | 0 / 0 | 20 / 20 | 109 / 109 | 0 / 0 | 118 / 118 | agrees (largest difference 0.0%) |
| lists-tables | 34 / 34 | 96 / 96 | 19 / 19 | 59 / 59 | 86 / 86 | 81 / 81 | agrees (largest difference 0.0%) |
| reference-heavy | 53 / 53 | 30 / 30 | 16 / 16 | 154 / 154 | 0 / 0 | 41 / 41 | agrees (largest difference 0.0%) |
| 1mb | 6438 / 3738 | 6294 / 6294 | 1854 / 1854 | 5422 / 5422 | 774 / 774 | 4748 / 4748 | **does not agree** (largest difference 41.9%) |

<!-- results:end -->

### Reading the results (run of 2026-12-01)

- **JavaScript.** Carve 0.2 is faster than Carve 0.1 on every document, 4.2x to 23x. It is faster
  than markdown-it (which builds no tree) and djot.js everywhere, 1.3x to 2.2x for parse plus HTML.
  commonmark.js parses 1.2x to 2.5x faster than Carve 0.2 and is 1.2x to 1.9x faster to HTML on four
  of five documents (Carve 0.2 leads on `1mb`); commonmark.js reads no tables or footnotes.
- **Rust.** Carve 0.2 is faster than Carve 0.1 on every document for parse plus HTML:
  `commonmark-core` 4.5x, `prose` 2.3x, `lists-tables` 2.0x, `reference-heavy` 7.0x, `1mb` 8.6x.
  Of the peers, only comrak builds a tree. In its default configuration it is 1.4x to 1.7x faster
  than Carve 0.2. With tables, footnotes, task lists, strikethrough and heading ids switched on
  ("comrak + extensions"), which is closer to what Carve reads, it is 1.1x to 1.25x faster.
  pulldown-cmark (3.4x to 7.5x) and jotdown (1.4x to 3.1x) build no tree; both lead most on `1mb`.
- **What the resolve step costs (Rust).** "Carve 0.2, no resolve" is the parse without the resolve
  step (references, heading ids, footnote and caption numbers, sections); it is in the parse tables
  only. Resolve takes 19% to 30% of the parse time on the four small documents and 54% on `1mb`.
  Without it, Carve 0.2 parses faster than comrak with extensions on four documents and 10% slower
  on `prose`.
- **PHP.** Carve 0.2 is faster than Carve 0.1 everywhere, least on `prose` (1.6x to 2.9x). Unlike
  the run of 16 November, the tracing JIT now helps Carve 0.2: 1.2x to 1.5x for parse plus HTML.
  Carve 0.2 is faster than league/commonmark everywhere (1.5x to 3.1x). Against php-collective/djot,
  with the JIT off, it is faster to HTML on `prose`, `lists-tables` and `reference-heavy` and slower
  on `commonmark-core` and `1mb`; with the tracing JIT it is level or faster on all but `1mb`.
- **The 0.2 engines against each other.** Rust is 1.6x to 3.0x faster than JavaScript for parse
  plus HTML. PHP with the JIT off is 3.8x to 6.8x slower than JavaScript and 8.9x to 18x slower
  than Rust.
- **Against the run of 16 November.** The peers measured 5% to 20% slower this time (load average 3
  to 4 against 1 to 1.5), so absolute numbers are not comparable across the two runs. Measured
  against comrak in the same run, Carve 0.2 in Rust gained on the four small documents (for
  example `lists-tables`, 0.53 of comrak's speed then, 0.66 now) and lost ground on `1mb` for parse plus HTML (0.71 of comrak's speed then, 0.59 now).
- **Context for the large JavaScript ratios.** Carve 0.1's public tree route is much slower than
  its fast path: a spot check on `commonmark-core` gave about 4 ms for `carveToHtml` and 50 to 75
  ms for `parse` plus `renderHtml`. Carve 0.2's normal path is therefore faster than 0.1's tree
  route but not faster than 0.1's fast path on that document. This is a single unrepeated
  measurement from the earlier run.

## Charts

![JavaScript, parse plus HTML](charts/js-html.svg)
![Rust, parse plus HTML](charts/rust-html.svg)
![PHP JIT off, parse plus HTML](charts/php-jit-off-html.svg)
![PHP JIT tracing, parse plus HTML](charts/php-jit-tracing-html.svg)
![JavaScript, parse to tree](charts/js-parse.svg)
![Rust, parse to tree](charts/rust-parse.svg)
![PHP JIT off, parse to tree](charts/php-jit-off-parse.svg)
![PHP JIT tracing, parse to tree](charts/php-jit-tracing-parse.svg)
![Carve 0.2 against Carve 0.1](charts/carve02-vs-carve01.svg)
![The three Carve 0.2 engines](charts/carve02-engines.svg)

## Method

The same in all three languages:

- One process per language (PHP: one process with the JIT off, one with `opcache.jit=tracing`),
  run one after another.
- Engines are built once, outside the timed loop, with their default options.
- Each cell (engine, document, measure) is warmed up with one loop of at least 200 ms, then
  measured for 15 rounds (`--rounds N` changes the count; the committed run used 7). In a round every cell runs a timed loop of at least 200 ms; the order of
  the cells rotates from round to round so that drift hits every engine alike. The median and the
  minimum of the rounds are reported.
- Before every timed loop the garbage collector runs once, untimed (PHP `gc_collect_cycles()`, Node
  `gc()` through `--expose-gc`), so that garbage one cell leaves behind is not collected inside the
  loop of another. A first run without it gave league/commonmark cells a median up to seven times
  their minimum.
- Every output is kept or read (string lengths and node counts go into a sink that is written to
  the result file), so no engine can skip work.
- Rust: release build with the release profile of carve-rs (`lto = "thin"`, `codegen-units = 1`).
- PHP: CLI with `-n` and only `ctype`, `mbstring`, `intl`, `dom` and `tokenizer` loaded (no pcov, no
  xdebug: the harness refuses to run with either), opcache on for the CLI, measured with
  `opcache.jit=disable` and with `opcache.jit=tracing`.
- Node: the installed version.
- The run records versions, the commit of every engine and of this harness, the CPU model and the
  load average at the start and end of the run and of every lane (`results/environment.json` and
  the `load` field of each lane file).

Engines are pinned by commit in [`pins.json`](pins.json): Carve 0.2 at commits on `main` of carve-js,
carve-rs and carve-php, Carve 0.1 at their latest 0.1 release tags. `scripts/fetch.mjs` checks them
out into `.engines/` (not committed) and builds both JavaScript engines. The Rust lane takes Carve
0.1 from crates.io (`carve-lang =0.1.14`, the release the pin names): two path dependencies with one
package name and version collide in the lockfile. Carve 0.1 and 0.2 share the `MarkupCarve\Carve`
namespace in PHP, so the PHP lane measures Carve 0.1 in a second process (`engines/php01`) and
`scripts/run.mjs` merges it into the lane file. The peers are pinned by the lock files in `engines/`.

## Rerun

Needs git, Node 22 or later, PHP 8.2 or later with Composer, and Rust.

```sh
npm run bench            # fetch, build, measure, rewrite results/, charts/ and the tables above
npm run bench:quick      # 2 short rounds into build/quick, to check that everything runs
npm run report           # tables and charts again from the committed results
```

A full run takes about 20 minutes. Set `CARGO_TARGET_DIR` to reuse a Rust build directory.

## Perf gate

`.github/workflows/perf-nightly.yml` measures carve-js, carve-php and carve-rs
at an engine ref (default `main`) against the release baselines pinned in
`perf/config.json` (carve-js 0.1.17 from npm, carve-php 0.1.18 from Packagist,
carve-lang 0.1.14 from crates.io). It runs nightly at 02:30 UTC and by hand
from Actions > perf-nightly > Run workflow, which is how a release cut uses it.

Each engine and side runs as one long-lived driver process. Calls are
interleaved round-robin per cell, so head and baseline see the same machine
state. Ops: `parse`, `render`, `ext` (every standard extension), `lint`, `fmt`,
`fix`, `import` (HTML rendered by the baseline) and `include`. Documents: seven
generated shapes at 2, 8, 32 and 128 KB (`perf/gen.mjs`, deterministic) plus
the committed real documents in `perf/corpus/real/`.

The run fails when any of these holds:

- a head cell's median is more than 1.1x its baseline cell's;
- a head cell grows from 32 to 128 KB with an exponent above 1.2 and above
  the baseline's own exponent, both taken from the fastest samples;
- a head cell crashes, panics or times out.

A head error that is a deliberate refusal (an exception or `Err` from the
engine, such as a nesting limit) is listed under the verdict but does not
gate.

2 KB cells under 0.5 ms are reported but do not gate. A baseline cell already
twice as slow as its head stops being sampled after one round, since it cannot
decide the ratio. The job summary carries the verdict and every cell; the JSON
run, the Markdown report and `verdict.json` are uploaded as the `perf-report`
artifact. A failed nightly run creates or updates the issue
"Perf gate: regression on <ref>" with the failures and the engine commit range
since the last green run. A dispatched run with `issue_dry_run` prints that
issue instead. A pull request that changes `perf/` or the workflow runs the
gate too, reports the verdict without failing on it, and prints the issue as a
dry run.

Local run, with the three engines checked out side by side:

```bash
node perf/setup.mjs --js ../carve-js --php ../carve-php --rs ../carve-rs
node perf/orch.mjs perf/.work/run.json --rounds 3
node perf/compare.mjs perf/.work/run.json --ref main --md perf/.work/report.md --json perf/.work/verdict.json
node --test perf/test-gate.mjs
```

Cells whose first call takes over 100 ms take one sample in the first round
and reach 7 by the last (`run.slowMinSamples`); faster cells take 3 per round.

### bench-cells: gate cells against a local checkout

`perf/cells.mjs` runs a subset of the gate against one local engine checkout
instead of the `main` head: same setup, drivers, warmup, rounds, sampling,
baselines, limits and verdict (`perf/gate.mjs`, shared with `orch.mjs` and
`compare.mjs`). Only the engine, the ops and the documents are narrowed.

```bash
node perf/cells.mjs --engine carve-rs --path ../carve-rs --command import,fmt --doc table,prose
```

`--command` takes ops from the list above, `--doc` takes a shape (`table`,
`lists`, ...) or a real document (`conformance`); a shape runs at every size,
so the 32 to 128 KB growth check is included. It prints one line per cell
(ratio or growth, value, limit, PASS or FAIL) and exits 1 on any FAIL, or 2
when no selected cell can be gated (the 0.1 baseline has no `fix`, `ext` or
`include`, so those gate only on growth). An
existing `node_modules` or `vendor` in the checkout is kept; carve-js is
rebuilt unless `--no-build` is given. Wall-clock cells on a loaded machine
are noisy: a ratio near the limit needs a rerun before it counts either way.

After a release, move the baselines in `perf/config.json` to it (and set
`api` to `0.2` once the baseline speaks the 0.2 API); limits and run sizes
live there too.

## Caveats

- **One run on a laptop.** A desktop session was open (load average 3 to 4 on 16 threads). An
  earlier run under heavy load gave the same order of engines with lower numbers throughout; the
  ratios between engines measured in the same round move less than the absolute numbers.
- **The 0.1 and 0.2 HTML do not agree on `commonmark-core`** (and so on `1mb`, which contains it):
  0.1 renders its lists as loose lists with a `<p>` in each item and `---` as `<hr>`, 0.2 renders
  tight items and a paragraph. 600 against 450 paragraphs, 25%. The other element counts agree
  exactly. The speed numbers of these two documents compare engines that do not produce the same
  HTML.
- **Three peers build no tree** (pulldown-cmark, jotdown, markdown-it): see "Not like for like" above.
- **Peers run in their default configuration.** comrak and pulldown-cmark then read the GFM tables
  and footnotes of the `.md` documents as paragraphs, commonmark.js too, so on `lists-tables` and
  `reference-heavy` they do less work than the engines that support those. markdown-it's default
  preset has tables but no footnotes. league/commonmark runs its GFM converter (tables, no
  footnotes). The main branch enabled tables in comrak and pulldown-cmark; this branch does not.
- **marked is not measured**: the main branch does not measure it.
- **league/commonmark is 2.10.7**, not the 2.10.0 of the main branch: Composer refuses 2.10.0
  because of two security advisories.
- **Carve 0.1 in Rust** is built with its default features, which include the experimental event
  parser that `carve::parse` tries first. It returns the same full tree.
- **The committed results are the run of 1 December 2026**, 7 rounds, with Carve 0.2 at the `main`
  heads of carve-js, carve-rs and carve-php named in `pins.json` and Carve 0.1 at the releases
  carve-js 0.1.17, carve-rs 0.1.14 and carve-php 0.1.18.

## What this branch removed

Everything of the 0.1 benchmark: the fast-path, borrowed-route and PHP tier rows and harnesses, the
tier and history reports, `reports/`, the comparison and feature documents, the 0.1 corpus and
charts, and the HTML import comparison. The 0.1 workflows are replaced by `check`, which measures
nothing: it checks the scripts and that the committed tables and charts follow from the committed
results.

## Benchmark site

`node scripts/site/build.mjs` builds the site into `_site` from `results/` and `charts/`: Carve 0.2
is the landing page, and the 0.1 site is kept as an archive under `0.1/`. The archive is built by
the 0.1 site builder from a checkout of the `0.1` branch, taken from `CARVE_BENCH_ARCHIVE` or
`.archive-0.1/`; without one, `0.1/` holds a page that links to the branch. See
[`site/README.md`](site/README.md) for the browser tests. GitHub Pages still publishes the `0.1`
branch until Carve 0.2.0 is released.
