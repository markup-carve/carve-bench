# Results

Measured 2026-12-03T00:24:30.352Z to 2026-12-03T00:34:49.510Z on AMD Ryzen 9 PRO 7940HS w/ Radeon 780M Graphics (16 threads), Linux 7.0.0-42-generic. v22.22.2, PHP 8.5.13, rustc 1.97.1 (8bab26f4f 2026-07-14). Harness commit `1a5949bdac6173b18aadd768b06ebe46ee01de87`. Engine commits: carve-js `28f96358f97cfb2eed80d93e84903bb362bf2d43`, carve-rs `eef16d619025984c9a866f679d558e87ee8718d3`, carve-php `641d7d4c14170ad9b38f11f0b035c72d94321521`, carve-js-0.1 `794d96425355a309765c5ca254ee4f19b6bacfca`, carve-rs-0.1 `0a56283f1e745643bc78cdd6fb11ac7344fb88c7`, carve-php-0.1 `540daa81c1afb562cd5980c89f9cddf53bfb4fb8`, djot.js-main `fd0c3af998bc33dd2ba25f63186c556ba902cdc6`. Load average at start 6.08, 4.3, 3.61, at end 3.72, 4.07, 3.89.

### Parse plus HTML, normal path

| JavaScript: parse plus HTML, MB/s | commonmark-core | prose | lists-tables | reference-heavy | 1mb |
|---|--:|--:|--:|--:|--:|
| Carve 0.2 | 14.0 | 29.6 | 19.0 | 22.6 | 12.7 |
| Carve 0.1 | 0.6 | 6.9 | 2.1 | 2.0 | 1.0 |
| markdown-it (token list) | 7.1 | 18.0 | 12.5 | 15.1 | 7.8 |
| commonmark.js | 15.4 | 45.5 | 32.9 | 32.8 | 10.9 |
| djot.js | 5.6 | 20.6 | 11.4 | 16.6 | 7.9 |
| djot.js main (unreleased) | 12.4 | 39.0 | 20.4 | 27.4 | 12.6 |

| Rust: parse plus HTML, MB/s | commonmark-core | prose | lists-tables | reference-heavy | 1mb |
|---|--:|--:|--:|--:|--:|
| Carve 0.2 | 38.1 | 84.0 | 64.7 | 62.9 | 27.3 |
| Carve 0.1 | 9.1 | 35.8 | 31.4 | 9.0 | 2.6 |
| pulldown-cmark (no tree) | 134.0 | 278.2 | 242.5 | 224.5 | 167.0 |
| comrak | 58.4 | 128.4 | 109.3 | 105.8 | 55.2 |
| comrak + extensions | 47.1 | 109.4 | 80.8 | 77.8 | 33.0 |
| jotdown (no tree) | 52.7 | 109.8 | 85.2 | 98.7 | 68.2 |

| PHP, JIT off: parse plus HTML, MB/s | commonmark-core | prose | lists-tables | reference-heavy | 1mb |
|---|--:|--:|--:|--:|--:|
| Carve 0.2 | 2.0 | 6.1 | 4.1 | 5.8 | 2.2 |
| Carve 0.1 | 0.3 | 3.1 | 1.1 | 1.6 | 0.4 |
| league/commonmark GFM | 1.2 | 3.6 | 2.3 | 3.2 | 1.6 |
| php-collective/djot | 2.1 | 5.8 | 3.9 | 4.9 | 2.3 |

| PHP, opcache.jit=tracing: parse plus HTML, MB/s | commonmark-core | prose | lists-tables | reference-heavy | 1mb |
|---|--:|--:|--:|--:|--:|
| Carve 0.2 | 2.3 | 10.3 | 7.0 | 8.4 | 2.9 |
| Carve 0.1 | 0.4 | 3.3 | 1.2 | 1.7 | 0.4 |
| league/commonmark GFM | 1.2 | 3.4 | 2.3 | 3.4 | 1.6 |
| php-collective/djot | 2.2 | 5.7 | 3.7 | 5.1 | 2.3 |

### Parse to tree

| JavaScript: parse to tree, MB/s | commonmark-core | prose | lists-tables | reference-heavy | 1mb |
|---|--:|--:|--:|--:|--:|
| Carve 0.2 | 14.0 | 33.5 | 21.1 | 24.9 | 13.0 |
| Carve 0.1 | 0.6 | 8.2 | 1.5 | 2.4 | 1.2 |
| markdown-it (token list) | 7.8 | 18.5 | 13.6 | 16.0 | 8.2 |
| commonmark.js | 24.8 | 63.1 | 49.6 | 49.3 | 17.3 |
| djot.js | 7.2 | 22.6 | 12.8 | 19.0 | 9.4 |
| djot.js main (unreleased) | 16.5 | 54.9 | 28.7 | 41.9 | 18.0 |

| Rust: parse to tree, MB/s | commonmark-core | prose | lists-tables | reference-heavy | 1mb |
|---|--:|--:|--:|--:|--:|
| Carve 0.2 | 51.3 | 100.1 | 92.3 | 91.5 | 40.4 |
| Carve 0.2, no resolve | 64.3 | 119.1 | 112.6 | 120.8 | 75.5 |
| Carve 0.1 | 10.2 | 45.6 | 41.1 | 11.6 | 3.4 |
| pulldown-cmark (no tree) | 134.7 | 308.0 | 272.2 | 244.0 | 168.0 |
| comrak | 74.4 | 167.7 | 141.4 | 126.2 | 86.5 |
| comrak + extensions | 65.4 | 151.7 | 111.4 | 105.6 | 50.9 |
| jotdown (no tree) | 54.3 | 125.2 | 92.3 | 117.5 | 69.3 |

| PHP, JIT off: parse to tree, MB/s | commonmark-core | prose | lists-tables | reference-heavy | 1mb |
|---|--:|--:|--:|--:|--:|
| Carve 0.2 | 2.4 | 7.2 | 5.3 | 7.1 | 3.5 |
| Carve 0.1 | 0.4 | 5.4 | 1.5 | 2.0 | 0.6 |
| league/commonmark GFM | 1.5 | 4.5 | 2.8 | 3.9 | 2.1 |
| php-collective/djot | 2.7 | 7.4 | 4.3 | 5.8 | 3.9 |

| PHP, opcache.jit=tracing: parse to tree, MB/s | commonmark-core | prose | lists-tables | reference-heavy | 1mb |
|---|--:|--:|--:|--:|--:|
| Carve 0.2 | 2.9 | 12.8 | 8.5 | 11.0 | 4.9 |
| Carve 0.1 | 0.4 | 5.5 | 1.6 | 2.4 | 0.7 |
| league/commonmark GFM | 1.4 | 4.3 | 2.8 | 3.8 | 2.1 |
| php-collective/djot | 2.8 | 7.0 | 4.7 | 6.5 | 4.0 |

### Carve 0.2 against Carve 0.1 (speed ratio of the medians, above 1x means 0.2 is faster)

| Lane | Measure | commonmark-core | prose | lists-tables | reference-heavy | 1mb |
|---|---|--:|--:|--:|--:|--:|
| JavaScript | parse to tree | 24.01x | 4.09x | 14.00x | 10.23x | 10.72x |
| JavaScript | parse plus HTML | 24.29x | 4.26x | 9.06x | 11.27x | 12.74x |
| Rust | parse to tree | 5.05x | 2.20x | 2.24x | 7.91x | 12.05x |
| Rust | parse plus HTML | 4.19x | 2.35x | 2.06x | 6.96x | 10.29x |
| PHP, JIT off | parse to tree | 6.10x | 1.34x | 3.57x | 3.53x | 5.83x |
| PHP, JIT off | parse plus HTML | 6.13x | 1.96x | 3.73x | 3.61x | 5.54x |
| PHP, opcache.jit=tracing | parse to tree | 6.53x | 2.33x | 5.17x | 4.65x | 7.26x |
| PHP, opcache.jit=tracing | parse plus HTML | 6.47x | 3.11x | 6.05x | 4.83x | 7.72x |

### Default call: Carve 0.2 against Carve 0.1, shortcuts on

Speed ratio of the medians (0.1 time / 0.2 time; above 1x means 0.2 is faster).

| Lane | commonmark-core | prose | lists-tables | reference-heavy | 1mb |
|---|--:|--:|--:|--:|--:|
| JavaScript | 1.72x | 2.53x | 9.28x | 9.64x | 11.40x |
| Rust | 4.64x | 2.41x | 2.22x | 5.52x | 8.30x |
| PHP, JIT off | 2.34x | 1.67x | 3.63x | 3.45x | 5.30x |
| PHP, opcache.jit=tracing | 2.45x | 2.89x | 5.53x | 4.97x | 6.83x |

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

Runtime: Node v22.22.2. Load average (1, 5, 15 min) at start 6.08, 4.3, 3.61, at end 5.64, 4.74, 3.88.

| Engine | Document | Bytes | Parse median µs | Parse min µs | Parse MB/s | HTML median µs | HTML min µs | HTML MB/s |
|---|---|--:|--:|--:|--:|--:|--:|--:|
| Carve 0.2 | commonmark-core | 49,732 | 3,541.2 | 3,255.8 | 14.0 | 3,545.4 | 3,391.1 | 14.0 |
| Carve 0.1 | commonmark-core | 49,732 | 85,016.7 | 83,285.7 | 0.6 | 86,100.9 | 76,520.3 | 0.6 |
| markdown-it (token list) | commonmark-core | 50,332 | 6,456.2 | 5,826.3 | 7.8 | 7,086.5 | 6,618.7 | 7.1 |
| commonmark.js | commonmark-core | 50,332 | 2,033.6 | 1,883.4 | 24.8 | 3,275.0 | 2,882.8 | 15.4 |
| djot.js | commonmark-core | 49,732 | 6,931.2 | 6,572.0 | 7.2 | 8,859.9 | 7,590.8 | 5.6 |
| djot.js main (unreleased) | commonmark-core | 49,732 | 3,009.0 | 2,806.7 | 16.5 | 4,018.7 | 3,453.9 | 12.4 |
| Carve 0.2 | prose | 31,069 | 927.9 | 915.2 | 33.5 | 1,050.3 | 921.8 | 29.6 |
| Carve 0.1 | prose | 31,069 | 3,798.9 | 3,473.2 | 8.2 | 4,471.3 | 3,983.4 | 6.9 |
| markdown-it (token list) | prose | 31,257 | 1,686.7 | 1,565.0 | 18.5 | 1,734.0 | 1,654.4 | 18.0 |
| commonmark.js | prose | 31,257 | 495.1 | 449.5 | 63.1 | 687.3 | 644.6 | 45.5 |
| djot.js | prose | 31,069 | 1,374.6 | 1,262.5 | 22.6 | 1,511.2 | 1,400.1 | 20.6 |
| djot.js main (unreleased) | prose | 31,069 | 566.2 | 546.9 | 54.9 | 797.0 | 697.1 | 39.0 |
| Carve 0.2 | lists-tables | 20,332 | 963.1 | 878.4 | 21.1 | 1,071.8 | 962.0 | 19.0 |
| Carve 0.1 | lists-tables | 20,332 | 13,480.7 | 11,463.1 | 1.5 | 9,713.1 | 8,052.5 | 2.1 |
| markdown-it (token list) | lists-tables | 20,513 | 1,505.1 | 1,463.2 | 13.6 | 1,635.3 | 1,564.4 | 12.5 |
| commonmark.js | lists-tables | 20,513 | 413.9 | 375.2 | 49.6 | 624.1 | 535.3 | 32.9 |
| djot.js | lists-tables | 20,420 | 1,592.5 | 1,333.4 | 12.8 | 1,791.7 | 1,554.6 | 11.4 |
| djot.js main (unreleased) | lists-tables | 20,420 | 710.8 | 645.4 | 28.7 | 1,000.8 | 837.1 | 20.4 |
| Carve 0.2 | reference-heavy | 20,617 | 827.4 | 720.1 | 24.9 | 914.3 | 801.0 | 22.6 |
| Carve 0.1 | reference-heavy | 20,617 | 8,462.1 | 7,716.3 | 2.4 | 10,299.8 | 8,229.3 | 2.0 |
| markdown-it (token list) | reference-heavy | 20,737 | 1,297.7 | 1,262.7 | 16.0 | 1,376.1 | 1,328.9 | 15.1 |
| commonmark.js | reference-heavy | 20,737 | 420.5 | 388.6 | 49.3 | 632.4 | 525.0 | 32.8 |
| djot.js | reference-heavy | 20,617 | 1,082.6 | 866.8 | 19.0 | 1,245.4 | 1,048.6 | 16.6 |
| djot.js main (unreleased) | reference-heavy | 20,617 | 492.6 | 429.3 | 41.9 | 752.4 | 601.5 | 27.4 |
| Carve 0.2 | 1mb | 1,095,785 | 83,992.2 | 72,863.9 | 13.0 | 86,034.9 | 76,649.9 | 12.7 |
| Carve 0.1 | 1mb | 1,095,785 | 900,666.3 | 826,920.5 | 1.2 | 1,096,060.4 | 984,037.1 | 1.0 |
| markdown-it (token list) | 1mb | 1,105,586 | 134,763.6 | 126,437.4 | 8.2 | 141,903.5 | 132,828.6 | 7.8 |
| commonmark.js | 1mb | 1,105,586 | 63,869.9 | 57,367.8 | 17.3 | 101,266.1 | 96,235.3 | 10.9 |
| djot.js | 1mb | 1,096,577 | 116,347.1 | 114,898.4 | 9.4 | 137,941.6 | 127,842.8 | 7.9 |
| djot.js main (unreleased) | 1mb | 1,096,577 | 61,069.9 | 56,878.8 | 18.0 | 86,735.8 | 78,504.7 | 12.6 |
### Rust

Runtime: rustc 1.97.1 (8bab26f4f 2026-07-14). Load average (1, 5, 15 min) at start 5.64, 4.74, 3.88, at end 3.94, 4.47, 3.9.

| Engine | Document | Bytes | Parse median µs | Parse min µs | Parse MB/s | HTML median µs | HTML min µs | HTML MB/s |
|---|---|--:|--:|--:|--:|--:|--:|--:|
| Carve 0.2 | commonmark-core | 49,732 | 969.5 | 933.0 | 51.3 | 1,305.1 | 1,268.0 | 38.1 |
| Carve 0.2, no resolve | commonmark-core | 49,732 | 773.3 | 765.6 | 64.3 | 1,276.2 | 1,252.6 | 39.0 |
| Carve 0.1 | commonmark-core | 49,732 | 4,893.9 | 4,790.0 | 10.2 | 5,465.3 | 5,291.2 | 9.1 |
| pulldown-cmark (no tree) | commonmark-core | 50,332 | 373.6 | 366.0 | 134.7 | 375.7 | 366.2 | 134.0 |
| comrak | commonmark-core | 50,332 | 676.7 | 654.7 | 74.4 | 861.7 | 849.1 | 58.4 |
| comrak + extensions | commonmark-core | 50,332 | 769.2 | 748.5 | 65.4 | 1,068.0 | 1,033.7 | 47.1 |
| jotdown (no tree) | commonmark-core | 49,732 | 916.0 | 884.0 | 54.3 | 943.0 | 913.8 | 52.7 |
| Carve 0.2 | prose | 31,069 | 310.3 | 299.0 | 100.1 | 369.9 | 353.3 | 84.0 |
| Carve 0.2, no resolve | prose | 31,069 | 260.9 | 250.5 | 119.1 | 363.3 | 350.3 | 85.5 |
| Carve 0.1 | prose | 31,069 | 681.6 | 661.9 | 45.6 | 867.5 | 847.7 | 35.8 |
| pulldown-cmark (no tree) | prose | 31,257 | 101.5 | 99.1 | 308.0 | 112.4 | 110.0 | 278.2 |
| comrak | prose | 31,257 | 186.4 | 181.0 | 167.7 | 243.5 | 236.2 | 128.4 |
| comrak + extensions | prose | 31,257 | 206.0 | 200.8 | 151.7 | 285.6 | 283.5 | 109.4 |
| jotdown (no tree) | prose | 31,069 | 248.1 | 244.0 | 125.2 | 283.0 | 273.7 | 109.8 |
| Carve 0.2 | lists-tables | 20,332 | 220.4 | 218.6 | 92.3 | 314.3 | 299.9 | 64.7 |
| Carve 0.2, no resolve | lists-tables | 20,332 | 180.5 | 174.2 | 112.6 | 317.0 | 306.9 | 64.1 |
| Carve 0.1 | lists-tables | 20,332 | 494.2 | 477.9 | 41.1 | 648.5 | 624.3 | 31.4 |
| pulldown-cmark (no tree) | lists-tables | 20,513 | 75.3 | 73.5 | 272.2 | 84.6 | 81.7 | 242.5 |
| comrak | lists-tables | 20,513 | 145.0 | 139.0 | 141.4 | 187.7 | 182.9 | 109.3 |
| comrak + extensions | lists-tables | 20,513 | 184.1 | 179.4 | 111.4 | 254.0 | 247.9 | 80.8 |
| jotdown (no tree) | lists-tables | 20,420 | 221.2 | 216.7 | 92.3 | 239.7 | 234.3 | 85.2 |
| Carve 0.2 | reference-heavy | 20,617 | 225.2 | 216.5 | 91.5 | 327.8 | 322.6 | 62.9 |
| Carve 0.2, no resolve | reference-heavy | 20,617 | 170.6 | 164.3 | 120.8 | 330.9 | 325.5 | 62.3 |
| Carve 0.1 | reference-heavy | 20,617 | 1,781.5 | 1,737.1 | 11.6 | 2,281.8 | 2,194.4 | 9.0 |
| pulldown-cmark (no tree) | reference-heavy | 20,737 | 85.0 | 83.3 | 244.0 | 92.4 | 90.6 | 224.5 |
| comrak | reference-heavy | 20,737 | 164.3 | 158.6 | 126.2 | 195.9 | 187.3 | 105.8 |
| comrak + extensions | reference-heavy | 20,737 | 196.3 | 189.9 | 105.6 | 266.6 | 259.9 | 77.8 |
| jotdown (no tree) | reference-heavy | 20,617 | 175.5 | 173.6 | 117.5 | 208.8 | 203.6 | 98.7 |
| Carve 0.2 | 1mb | 1,095,785 | 27,134.7 | 25,645.3 | 40.4 | 40,185.9 | 37,555.7 | 27.3 |
| Carve 0.2, no resolve | 1mb | 1,095,785 | 14,510.2 | 14,355.3 | 75.5 | 41,620.0 | 39,244.9 | 26.3 |
| Carve 0.1 | 1mb | 1,095,785 | 327,098.7 | 310,211.5 | 3.4 | 413,507.4 | 397,578.0 | 2.6 |
| pulldown-cmark (no tree) | 1mb | 1,105,586 | 6,582.8 | 6,334.8 | 168.0 | 6,620.9 | 6,415.3 | 167.0 |
| comrak | 1mb | 1,105,586 | 12,775.8 | 12,363.4 | 86.5 | 20,012.6 | 18,814.7 | 55.2 |
| comrak + extensions | 1mb | 1,105,586 | 21,731.2 | 20,456.0 | 50.9 | 33,462.8 | 29,931.3 | 33.0 |
| jotdown (no tree) | 1mb | 1,096,577 | 15,823.6 | 15,389.8 | 69.3 | 16,078.8 | 15,727.4 | 68.2 |
### PHP, JIT off

Runtime: PHP 8.5.13, JIT off. Load average (1, 5, 15 min) at start 3.94, 4.47, 3.9, at end 4.24, 4.19, 3.88.

| Engine | Document | Bytes | Parse median µs | Parse min µs | Parse MB/s | HTML median µs | HTML min µs | HTML MB/s |
|---|---|--:|--:|--:|--:|--:|--:|--:|
| Carve 0.2 | commonmark-core | 49,732 | 21,059.4 | 14,620.1 | 2.4 | 25,095.3 | 16,177.5 | 2.0 |
| Carve 0.1 | commonmark-core | 49,732 | 128,494.1 | 119,802.1 | 0.4 | 153,859.6 | 149,227.8 | 0.3 |
| league/commonmark GFM | commonmark-core | 50,332 | 34,575.9 | 32,877.9 | 1.5 | 41,549.5 | 39,848.4 | 1.2 |
| php-collective/djot | commonmark-core | 49,732 | 18,666.0 | 16,072.5 | 2.7 | 23,508.8 | 19,545.5 | 2.1 |
| Carve 0.2 | prose | 31,069 | 4,324.7 | 3,529.0 | 7.2 | 5,096.6 | 4,299.3 | 6.1 |
| Carve 0.1 | prose | 31,069 | 5,794.5 | 5,429.0 | 5.4 | 10,009.2 | 8,848.0 | 3.1 |
| league/commonmark GFM | prose | 31,257 | 6,924.9 | 6,482.0 | 4.5 | 8,698.7 | 7,846.2 | 3.6 |
| php-collective/djot | prose | 31,069 | 4,193.5 | 3,622.8 | 7.4 | 5,361.0 | 5,047.9 | 5.8 |
| Carve 0.2 | lists-tables | 20,332 | 3,852.5 | 3,254.2 | 5.3 | 4,943.4 | 3,944.4 | 4.1 |
| Carve 0.1 | lists-tables | 20,332 | 13,735.4 | 13,509.6 | 1.5 | 18,428.8 | 17,697.0 | 1.1 |
| league/commonmark GFM | lists-tables | 20,513 | 7,288.5 | 6,572.8 | 2.8 | 8,752.7 | 8,340.1 | 2.3 |
| php-collective/djot | lists-tables | 20,420 | 4,735.1 | 4,005.2 | 4.3 | 5,245.3 | 5,006.5 | 3.9 |
| Carve 0.2 | reference-heavy | 20,617 | 2,921.9 | 2,510.3 | 7.1 | 3,575.0 | 3,149.8 | 5.8 |
| Carve 0.1 | reference-heavy | 20,617 | 10,325.1 | 10,125.6 | 2.0 | 12,889.5 | 12,402.0 | 1.6 |
| league/commonmark GFM | reference-heavy | 20,737 | 5,378.5 | 5,145.7 | 3.9 | 6,398.9 | 6,005.9 | 3.2 |
| php-collective/djot | reference-heavy | 20,617 | 3,556.7 | 2,790.2 | 5.8 | 4,210.1 | 3,723.6 | 4.9 |
| Carve 0.2 | 1mb | 1,095,785 | 312,456.9 | 271,693.8 | 3.5 | 497,970.2 | 400,549.1 | 2.2 |
| Carve 0.1 | 1mb | 1,095,785 | 1,821,707.5 | 1,772,369.8 | 0.6 | 2,756,495.2 | 2,458,701.7 | 0.4 |
| league/commonmark GFM | 1mb | 1,105,586 | 534,480.1 | 488,152.9 | 2.1 | 686,389.4 | 613,150.8 | 1.6 |
| php-collective/djot | 1mb | 1,096,577 | 277,969.3 | 255,225.5 | 3.9 | 485,224.0 | 436,835.3 | 2.3 |
### PHP, opcache.jit=tracing

Runtime: PHP 8.5.13, JIT tracing. Load average (1, 5, 15 min) at start 4.24, 4.19, 3.88, at end 3.72, 4.07, 3.89.

| Engine | Document | Bytes | Parse median µs | Parse min µs | Parse MB/s | HTML median µs | HTML min µs | HTML MB/s |
|---|---|--:|--:|--:|--:|--:|--:|--:|
| Carve 0.2 | commonmark-core | 49,732 | 17,364.0 | 10,367.3 | 2.9 | 21,528.0 | 12,637.7 | 2.3 |
| Carve 0.1 | commonmark-core | 49,732 | 113,384.5 | 101,707.7 | 0.4 | 139,328.4 | 130,191.0 | 0.4 |
| league/commonmark GFM | commonmark-core | 50,332 | 36,455.5 | 33,639.1 | 1.4 | 43,750.8 | 40,029.5 | 1.2 |
| php-collective/djot | commonmark-core | 49,732 | 17,804.5 | 17,112.4 | 2.8 | 22,953.1 | 20,659.4 | 2.2 |
| Carve 0.2 | prose | 31,069 | 2,427.1 | 2,147.9 | 12.8 | 3,005.9 | 2,685.5 | 10.3 |
| Carve 0.1 | prose | 31,069 | 5,661.9 | 4,909.3 | 5.5 | 9,352.2 | 8,953.0 | 3.3 |
| league/commonmark GFM | prose | 31,257 | 7,314.7 | 7,025.2 | 4.3 | 9,273.6 | 8,102.6 | 3.4 |
| php-collective/djot | prose | 31,069 | 4,442.4 | 3,866.9 | 7.0 | 5,455.9 | 5,237.5 | 5.7 |
| Carve 0.2 | lists-tables | 20,332 | 2,384.6 | 2,301.0 | 8.5 | 2,908.8 | 2,676.1 | 7.0 |
| Carve 0.1 | lists-tables | 20,332 | 12,329.4 | 11,592.3 | 1.6 | 17,601.3 | 15,884.7 | 1.2 |
| league/commonmark GFM | lists-tables | 20,513 | 7,356.1 | 6,561.1 | 2.8 | 8,928.0 | 8,140.2 | 2.3 |
| php-collective/djot | lists-tables | 20,420 | 4,385.0 | 4,172.2 | 4.7 | 5,516.6 | 4,811.8 | 3.7 |
| Carve 0.2 | reference-heavy | 20,617 | 1,881.6 | 1,636.4 | 11.0 | 2,451.7 | 2,269.0 | 8.4 |
| Carve 0.1 | reference-heavy | 20,617 | 8,758.6 | 7,855.8 | 2.4 | 11,830.1 | 11,038.1 | 1.7 |
| league/commonmark GFM | reference-heavy | 20,737 | 5,481.0 | 5,131.9 | 3.8 | 6,167.4 | 5,953.6 | 3.4 |
| php-collective/djot | reference-heavy | 20,617 | 3,161.3 | 2,945.4 | 6.5 | 4,062.4 | 3,740.9 | 5.1 |
| Carve 0.2 | 1mb | 1,095,785 | 223,504.8 | 201,453.4 | 4.9 | 375,348.9 | 352,197.5 | 2.9 |
| Carve 0.1 | 1mb | 1,095,785 | 1,621,661.2 | 1,537,749.2 | 0.7 | 2,896,643.7 | 2,719,236.8 | 0.4 |
| league/commonmark GFM | 1mb | 1,105,586 | 520,290.5 | 511,836.8 | 2.1 | 682,654.5 | 661,755.4 | 1.6 |
| php-collective/djot | 1mb | 1,096,577 | 273,539.5 | 258,274.6 | 4.0 | 478,104.6 | 438,359.6 | 2.3 |

## Engines

- JavaScript: Carve 0.2 0.2 (next2, dist/index.js), Carve 0.1 0.1.17, markdown-it (token list) 15.0.3, commonmark.js 0.31.2, djot.js 0.3.2, djot.js main (unreleased) main fd0c3af
- Rust: Carve 0.2 0.2 (carve-lang next2), Carve 0.2, no resolve 0.2 (carve-lang next2), Carve 0.1 carve-lang 0.1.14, pulldown-cmark (no tree) 0.13.6, comrak 1.2.0, comrak + extensions 1.2.0, jotdown (no tree) 0.10.0
- PHP, JIT off: Carve 0.2 0.2 (next2, MarkupCarve\Carve\Carve), Carve 0.1 carve-php 0.1.18, league/commonmark GFM 2.10.7, php-collective/djot 0.1.36
- PHP, opcache.jit=tracing: Carve 0.2 0.2 (next2, MarkupCarve\Carve\Carve), Carve 0.1 carve-php 0.1.18, league/commonmark GFM 2.10.7, php-collective/djot 0.1.36
