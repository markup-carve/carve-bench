# Results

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

## Every cell

### JavaScript

Runtime: Node v22.22.2. Load average (1, 5, 15 min) at start 3.15, 3.11, 3.12, at end 7.78, 4.55, 3.64.

| Engine | Document | Bytes | Parse median µs | Parse min µs | Parse MB/s | HTML median µs | HTML min µs | HTML MB/s |
|---|---|--:|--:|--:|--:|--:|--:|--:|
| Carve 0.2 | commonmark-core | 49,732 | 4,350.9 | 3,680.1 | 11.4 | 4,221.1 | 3,673.2 | 11.8 |
| Carve 0.1 | commonmark-core | 49,732 | 121,603.6 | 86,542.9 | 0.4 | 83,950.8 | 59,902.2 | 0.6 |
| markdown-it (token list) | commonmark-core | 50,332 | 7,712.3 | 6,034.9 | 6.5 | 7,876.2 | 7,248.8 | 6.4 |
| commonmark.js | commonmark-core | 50,332 | 2,159.3 | 1,969.7 | 23.3 | 3,800.0 | 3,229.8 | 13.2 |
| djot.js | commonmark-core | 49,732 | 7,487.8 | 6,192.3 | 6.6 | 8,878.8 | 8,188.1 | 5.6 |
| djot.js main (unreleased) | commonmark-core | 49,732 | 3,406.2 | 3,235.3 | 14.6 | 4,228.2 | 4,015.0 | 11.8 |
| Carve 0.2 | prose | 31,069 | 1,029.0 | 955.6 | 30.2 | 1,079.2 | 1,001.1 | 28.8 |
| Carve 0.1 | prose | 31,069 | 4,294.9 | 3,955.6 | 7.2 | 4,645.1 | 4,368.5 | 6.7 |
| markdown-it (token list) | prose | 31,257 | 1,699.1 | 1,621.3 | 18.4 | 1,934.9 | 1,659.6 | 16.2 |
| commonmark.js | prose | 31,257 | 491.6 | 477.0 | 63.6 | 749.7 | 659.1 | 41.7 |
| djot.js | prose | 31,069 | 1,338.7 | 1,276.3 | 23.2 | 1,587.8 | 1,282.3 | 19.6 |
| djot.js main (unreleased) | prose | 31,069 | 606.1 | 551.2 | 51.3 | 747.2 | 723.8 | 41.6 |
| Carve 0.2 | lists-tables | 20,332 | 1,072.1 | 959.5 | 19.0 | 1,160.4 | 1,009.8 | 17.5 |
| Carve 0.1 | lists-tables | 20,332 | 13,513.2 | 11,560.5 | 1.5 | 11,421.5 | 8,963.3 | 1.8 |
| markdown-it (token list) | lists-tables | 20,513 | 1,540.2 | 1,483.0 | 13.3 | 1,846.1 | 1,557.6 | 11.1 |
| commonmark.js | lists-tables | 20,513 | 415.6 | 381.5 | 49.4 | 554.3 | 545.8 | 37.0 |
| djot.js | lists-tables | 20,420 | 1,704.5 | 1,423.5 | 12.0 | 1,856.3 | 1,554.5 | 11.0 |
| djot.js main (unreleased) | lists-tables | 20,420 | 746.6 | 640.6 | 27.3 | 1,015.6 | 863.3 | 20.1 |
| Carve 0.2 | reference-heavy | 20,617 | 806.6 | 749.5 | 25.6 | 888.0 | 851.4 | 23.2 |
| Carve 0.1 | reference-heavy | 20,617 | 8,219.0 | 7,565.7 | 2.5 | 9,770.1 | 7,841.7 | 2.1 |
| markdown-it (token list) | reference-heavy | 20,737 | 1,304.8 | 1,212.9 | 15.9 | 1,447.7 | 1,320.8 | 14.3 |
| commonmark.js | reference-heavy | 20,737 | 450.5 | 398.8 | 46.0 | 617.3 | 541.9 | 33.6 |
| djot.js | reference-heavy | 20,617 | 950.8 | 872.2 | 21.7 | 1,169.7 | 1,066.5 | 17.6 |
| djot.js main (unreleased) | reference-heavy | 20,617 | 487.2 | 451.9 | 42.3 | 702.3 | 664.6 | 29.4 |
| Carve 0.2 | 1mb | 1,095,785 | 79,220.6 | 73,626.7 | 13.8 | 92,843.4 | 83,258.5 | 11.8 |
| Carve 0.1 | 1mb | 1,095,785 | 929,878.2 | 872,425.4 | 1.2 | 1,066,401.5 | 959,242.7 | 1.0 |
| markdown-it (token list) | 1mb | 1,105,586 | 148,783.3 | 128,913.3 | 7.4 | 156,212.6 | 134,059.8 | 7.1 |
| commonmark.js | 1mb | 1,105,586 | 65,629.4 | 56,683.6 | 16.8 | 100,285.1 | 92,234.8 | 11.0 |
| djot.js | 1mb | 1,096,577 | 125,874.0 | 115,970.6 | 8.7 | 147,268.0 | 126,332.3 | 7.4 |
| djot.js main (unreleased) | 1mb | 1,096,577 | 70,560.2 | 53,060.7 | 15.5 | 101,495.4 | 83,574.7 | 10.8 |
### Rust

Runtime: rustc 1.97.1 (8bab26f4f 2026-07-14). Load average (1, 5, 15 min) at start 7.78, 4.55, 3.64, at end 6.46, 5.11, 3.97.

| Engine | Document | Bytes | Parse median µs | Parse min µs | Parse MB/s | HTML median µs | HTML min µs | HTML MB/s |
|---|---|--:|--:|--:|--:|--:|--:|--:|
| Carve 0.2 | commonmark-core | 49,732 | 1,024.7 | 960.4 | 48.5 | 1,346.2 | 1,298.2 | 36.9 |
| Carve 0.2, no resolve | commonmark-core | 49,732 | 786.6 | 771.1 | 63.2 | 1,346.6 | 1,280.5 | 36.9 |
| Carve 0.1 | commonmark-core | 49,732 | 6,252.0 | 5,285.6 | 8.0 | 6,166.0 | 5,635.9 | 8.1 |
| pulldown-cmark (no tree) | commonmark-core | 50,332 | 429.2 | 386.3 | 117.3 | 399.9 | 384.2 | 125.9 |
| comrak | commonmark-core | 50,332 | 737.9 | 700.5 | 68.2 | 941.7 | 900.9 | 53.4 |
| comrak + extensions | commonmark-core | 50,332 | 844.3 | 758.6 | 59.6 | 1,105.0 | 1,045.3 | 45.5 |
| jotdown (no tree) | commonmark-core | 49,732 | 892.4 | 851.9 | 55.7 | 974.4 | 948.1 | 51.0 |
| Carve 0.2 | prose | 31,069 | 317.0 | 311.7 | 98.0 | 379.7 | 366.8 | 81.8 |
| Carve 0.2, no resolve | prose | 31,069 | 268.6 | 253.4 | 115.7 | 381.8 | 366.4 | 81.4 |
| Carve 0.1 | prose | 31,069 | 731.5 | 679.9 | 42.5 | 946.3 | 856.6 | 32.8 |
| pulldown-cmark (no tree) | prose | 31,257 | 114.8 | 104.6 | 272.2 | 123.1 | 114.4 | 253.9 |
| comrak | prose | 31,257 | 199.5 | 194.8 | 156.7 | 266.8 | 247.8 | 117.2 |
| comrak + extensions | prose | 31,257 | 229.4 | 213.8 | 136.2 | 308.9 | 302.6 | 101.2 |
| jotdown (no tree) | prose | 31,069 | 244.9 | 239.8 | 126.8 | 285.1 | 270.2 | 109.0 |
| Carve 0.2 | lists-tables | 20,332 | 248.0 | 226.6 | 82.0 | 332.3 | 309.4 | 61.2 |
| Carve 0.2, no resolve | lists-tables | 20,332 | 191.3 | 183.6 | 106.3 | 336.2 | 316.0 | 60.5 |
| Carve 0.1 | lists-tables | 20,332 | 520.6 | 506.3 | 39.1 | 688.1 | 648.5 | 29.5 |
| pulldown-cmark (no tree) | lists-tables | 20,513 | 82.2 | 78.1 | 249.4 | 90.4 | 85.9 | 227.0 |
| comrak | lists-tables | 20,513 | 158.1 | 148.8 | 129.8 | 202.3 | 189.1 | 101.4 |
| comrak + extensions | lists-tables | 20,513 | 191.6 | 187.6 | 107.0 | 273.8 | 254.0 | 74.9 |
| jotdown (no tree) | lists-tables | 20,420 | 222.2 | 206.7 | 91.9 | 244.6 | 237.2 | 83.5 |
| Carve 0.2 | reference-heavy | 20,617 | 235.0 | 226.3 | 87.7 | 339.9 | 328.3 | 60.7 |
| Carve 0.2, no resolve | reference-heavy | 20,617 | 178.4 | 167.2 | 115.6 | 348.1 | 315.4 | 59.2 |
| Carve 0.1 | reference-heavy | 20,617 | 1,883.6 | 1,748.6 | 10.9 | 2,315.7 | 2,237.8 | 8.9 |
| pulldown-cmark (no tree) | reference-heavy | 20,737 | 90.5 | 86.9 | 229.0 | 96.4 | 93.3 | 215.2 |
| comrak | reference-heavy | 20,737 | 167.4 | 164.9 | 123.9 | 201.8 | 198.4 | 102.8 |
| comrak + extensions | reference-heavy | 20,737 | 203.8 | 199.0 | 101.8 | 278.3 | 267.0 | 74.5 |
| jotdown (no tree) | reference-heavy | 20,617 | 168.2 | 164.3 | 122.5 | 207.5 | 204.4 | 99.4 |
| Carve 0.2 | 1mb | 1,095,785 | 29,474.0 | 25,341.3 | 37.2 | 48,553.3 | 42,019.0 | 22.6 |
| Carve 0.2, no resolve | 1mb | 1,095,785 | 15,222.8 | 14,726.5 | 72.0 | 48,386.1 | 38,344.3 | 22.6 |
| Carve 0.1 | 1mb | 1,095,785 | 353,981.1 | 326,750.2 | 3.1 | 457,729.0 | 419,278.4 | 2.4 |
| pulldown-cmark (no tree) | 1mb | 1,105,586 | 7,552.1 | 6,461.8 | 146.4 | 7,159.7 | 6,866.5 | 154.4 |
| comrak | 1mb | 1,105,586 | 15,199.8 | 13,950.7 | 72.7 | 23,832.9 | 19,920.7 | 46.4 |
| comrak + extensions | 1mb | 1,105,586 | 28,221.8 | 24,048.0 | 39.2 | 40,161.8 | 34,183.6 | 27.5 |
| jotdown (no tree) | 1mb | 1,096,577 | 15,642.8 | 14,879.4 | 70.1 | 17,226.5 | 16,529.1 | 63.7 |
### PHP, JIT off

Runtime: PHP 8.5.13, JIT off. Load average (1, 5, 15 min) at start 6.46, 5.11, 3.97, at end 3.41, 4.35, 3.88.

| Engine | Document | Bytes | Parse median µs | Parse min µs | Parse MB/s | HTML median µs | HTML min µs | HTML MB/s |
|---|---|--:|--:|--:|--:|--:|--:|--:|
| Carve 0.2 | commonmark-core | 49,732 | 21,413.9 | 17,392.3 | 2.3 | 23,725.2 | 19,598.5 | 2.1 |
| Carve 0.1 | commonmark-core | 49,732 | 137,381.7 | 127,479.1 | 0.4 | 156,452.4 | 153,017.3 | 0.3 |
| league/commonmark GFM | commonmark-core | 50,332 | 34,900.4 | 31,422.9 | 1.4 | 44,024.6 | 39,224.5 | 1.1 |
| php-collective/djot | commonmark-core | 49,732 | 17,499.8 | 16,734.1 | 2.8 | 23,372.8 | 20,117.9 | 2.1 |
| Carve 0.2 | prose | 31,069 | 4,198.0 | 3,613.6 | 7.4 | 4,736.8 | 4,222.4 | 6.6 |
| Carve 0.1 | prose | 31,069 | 5,900.6 | 5,699.6 | 5.3 | 10,019.7 | 9,387.4 | 3.1 |
| league/commonmark GFM | prose | 31,257 | 7,356.2 | 6,717.2 | 4.2 | 8,767.6 | 7,872.2 | 3.6 |
| php-collective/djot | prose | 31,069 | 4,186.3 | 3,509.4 | 7.4 | 5,385.3 | 4,623.0 | 5.8 |
| Carve 0.2 | lists-tables | 20,332 | 3,812.1 | 3,047.8 | 5.3 | 4,439.2 | 3,903.2 | 4.6 |
| Carve 0.1 | lists-tables | 20,332 | 14,121.9 | 13,806.5 | 1.4 | 19,462.8 | 19,009.9 | 1.0 |
| league/commonmark GFM | lists-tables | 20,513 | 7,200.9 | 6,715.9 | 2.8 | 8,440.1 | 8,084.7 | 2.4 |
| php-collective/djot | lists-tables | 20,420 | 4,194.1 | 4,018.8 | 4.9 | 5,023.7 | 4,953.3 | 4.1 |
| Carve 0.2 | reference-heavy | 20,617 | 2,851.5 | 2,559.2 | 7.2 | 3,429.1 | 3,170.4 | 6.0 |
| Carve 0.1 | reference-heavy | 20,617 | 10,871.8 | 9,665.8 | 1.9 | 13,863.8 | 13,051.9 | 1.5 |
| league/commonmark GFM | reference-heavy | 20,737 | 5,562.6 | 5,168.3 | 3.7 | 6,026.6 | 5,666.7 | 3.4 |
| php-collective/djot | reference-heavy | 20,617 | 3,282.4 | 2,656.7 | 6.3 | 3,935.7 | 3,639.0 | 5.2 |
| Carve 0.2 | 1mb | 1,095,785 | 294,920.0 | 273,564.3 | 3.7 | 460,171.0 | 400,441.2 | 2.4 |
| Carve 0.1 | 1mb | 1,095,785 | 1,849,698.7 | 1,813,788.5 | 0.6 | 2,737,753.5 | 2,632,057.1 | 0.4 |
| league/commonmark GFM | 1mb | 1,105,586 | 530,339.8 | 481,508.6 | 2.1 | 681,107.2 | 612,778.8 | 1.6 |
| php-collective/djot | 1mb | 1,096,577 | 282,929.6 | 259,830.8 | 3.9 | 494,547.0 | 439,044.4 | 2.2 |
### PHP, opcache.jit=tracing

Runtime: PHP 8.5.13, JIT tracing. Load average (1, 5, 15 min) at start 3.41, 4.35, 3.88, at end 4.57, 4.35, 3.95.

| Engine | Document | Bytes | Parse median µs | Parse min µs | Parse MB/s | HTML median µs | HTML min µs | HTML MB/s |
|---|---|--:|--:|--:|--:|--:|--:|--:|
| Carve 0.2 | commonmark-core | 49,732 | 17,036.3 | 9,794.5 | 2.9 | 26,264.7 | 13,711.5 | 1.9 |
| Carve 0.1 | commonmark-core | 49,732 | 109,310.9 | 101,630.1 | 0.5 | 141,810.3 | 136,207.4 | 0.4 |
| league/commonmark GFM | commonmark-core | 50,332 | 38,528.2 | 35,248.0 | 1.3 | 47,665.0 | 41,849.3 | 1.1 |
| php-collective/djot | commonmark-core | 49,732 | 20,136.5 | 17,331.0 | 2.5 | 26,359.2 | 18,791.0 | 1.9 |
| Carve 0.2 | prose | 31,069 | 2,863.5 | 1,949.4 | 10.8 | 3,097.4 | 2,558.1 | 10.0 |
| Carve 0.1 | prose | 31,069 | 5,281.8 | 4,918.0 | 5.9 | 8,773.4 | 7,459.9 | 3.5 |
| league/commonmark GFM | prose | 31,257 | 8,015.3 | 6,514.4 | 3.9 | 9,615.7 | 7,859.6 | 3.3 |
| php-collective/djot | prose | 31,069 | 4,603.8 | 3,737.2 | 6.7 | 5,623.0 | 4,492.5 | 5.5 |
| Carve 0.2 | lists-tables | 20,332 | 2,326.2 | 2,021.9 | 8.7 | 3,090.3 | 2,768.3 | 6.6 |
| Carve 0.1 | lists-tables | 20,332 | 13,206.3 | 11,395.2 | 1.5 | 16,756.8 | 15,651.1 | 1.2 |
| league/commonmark GFM | lists-tables | 20,513 | 7,174.4 | 6,692.7 | 2.9 | 9,899.8 | 7,866.4 | 2.1 |
| php-collective/djot | lists-tables | 20,420 | 4,589.3 | 4,029.3 | 4.4 | 5,588.1 | 4,927.4 | 3.7 |
| Carve 0.2 | reference-heavy | 20,617 | 1,987.9 | 1,649.9 | 10.4 | 2,380.3 | 2,123.5 | 8.7 |
| Carve 0.1 | reference-heavy | 20,617 | 8,342.9 | 7,800.1 | 2.5 | 11,215.2 | 10,825.2 | 1.8 |
| league/commonmark GFM | reference-heavy | 20,737 | 5,544.2 | 5,256.5 | 3.7 | 6,204.8 | 5,812.3 | 3.3 |
| php-collective/djot | reference-heavy | 20,617 | 3,202.9 | 2,841.8 | 6.4 | 4,100.5 | 3,750.0 | 5.0 |
| Carve 0.2 | 1mb | 1,095,785 | 218,793.3 | 210,608.9 | 5.0 | 373,948.8 | 323,840.8 | 2.9 |
| Carve 0.1 | 1mb | 1,095,785 | 1,597,358.6 | 1,500,078.4 | 0.7 | 2,907,863.2 | 2,285,349.0 | 0.4 |
| league/commonmark GFM | 1mb | 1,105,586 | 534,970.6 | 507,721.4 | 2.1 | 708,778.2 | 684,349.2 | 1.6 |
| php-collective/djot | 1mb | 1,096,577 | 289,106.6 | 281,544.9 | 3.8 | 525,211.8 | 469,730.4 | 2.1 |

## Engines

- JavaScript: Carve 0.2 0.2 (next2, dist/index.js), Carve 0.1 0.1.17, markdown-it (token list) 15.0.3, commonmark.js 0.31.2, djot.js 0.3.2, djot.js main (unreleased) main fd0c3af
- Rust: Carve 0.2 0.2 (carve-lang next2), Carve 0.2, no resolve 0.2 (carve-lang next2), Carve 0.1 carve-lang 0.1.14, pulldown-cmark (no tree) 0.13.6, comrak 1.2.0, comrak + extensions 1.2.0, jotdown (no tree) 0.10.0
- PHP, JIT off: Carve 0.2 0.2 (next2, MarkupCarve\Carve\Carve), Carve 0.1 carve-php 0.1.18, league/commonmark GFM 2.10.7, php-collective/djot 0.1.36
- PHP, opcache.jit=tracing: Carve 0.2 0.2 (next2, MarkupCarve\Carve\Carve), Carve 0.1 carve-php 0.1.18, league/commonmark GFM 2.10.7, php-collective/djot 0.1.36
