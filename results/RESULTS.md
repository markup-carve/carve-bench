# Results

Measured 2026-12-02T21:43:59.570Z to 2026-12-02T21:56:12.449Z on AMD Ryzen 9 PRO 7940HS w/ Radeon 780M Graphics (16 threads), Linux 7.0.0-42-generic. v22.22.2, PHP 8.5.13, rustc 1.97.1 (8bab26f4f 2026-07-14). Harness commit `b691ef933c62d20384345d8b1aba56d3fadad181`. Engine commits: carve-js `1cd9817d15b9b1e4c54eacecea462a0af566f690`, carve-rs `4bf25c8aab61b98a243b4cee843e34f691e884dd`, carve-php `ceb41c69f43d6e28e7955cb9e66c7d20444fe8f3`, carve-js-0.1 `794d96425355a309765c5ca254ee4f19b6bacfca`, carve-rs-0.1 `0a56283f1e745643bc78cdd6fb11ac7344fb88c7`, carve-php-0.1 `540daa81c1afb562cd5980c89f9cddf53bfb4fb8`, djot.js-main `fd0c3af998bc33dd2ba25f63186c556ba902cdc6`. Load average at start 8.43, 15.04, 16.93, at end 8.34, 9.41, 12.61.

### Parse plus HTML, normal path

| JavaScript: parse plus HTML, MB/s | commonmark-core | prose | lists-tables | reference-heavy | 1mb |
|---|--:|--:|--:|--:|--:|
| Carve 0.2 | 10.8 | 29.1 | 18.8 | 18.4 | 8.4 |
| Carve 0.1 | 0.5 | 6.4 | 1.6 | 1.6 | 1.0 |
| markdown-it (token list) | 6.3 | 16.2 | 11.4 | 12.8 | 7.1 |
| commonmark.js | 13.0 | 40.3 | 32.0 | 32.4 | 10.5 |
| djot.js | 4.7 | 18.0 | 10.2 | 14.3 | 5.2 |
| djot.js main (unreleased) | 8.7 | 34.6 | 17.5 | 22.3 | 10.0 |

| Rust: parse plus HTML, MB/s | commonmark-core | prose | lists-tables | reference-heavy | 1mb |
|---|--:|--:|--:|--:|--:|
| Carve 0.2 | 27.6 | 68.8 | 51.4 | 47.6 | 15.0 |
| Carve 0.1 | 6.7 | 31.3 | 26.4 | 6.9 | 2.0 |
| pulldown-cmark (no tree) | 104.1 | 231.4 | 209.5 | 189.6 | 137.4 |
| comrak | 46.2 | 109.8 | 86.6 | 77.6 | 35.5 |
| comrak + extensions | 35.9 | 92.6 | 61.4 | 54.8 | 25.5 |
| jotdown (no tree) | 46.5 | 103.7 | 76.3 | 76.0 | 58.6 |

| PHP, JIT off: parse plus HTML, MB/s | commonmark-core | prose | lists-tables | reference-heavy | 1mb |
|---|--:|--:|--:|--:|--:|
| Carve 0.2 | 1.3 | 4.8 | 3.1 | 3.8 | 1.7 |
| Carve 0.1 | 0.1 | 1.5 | 0.6 | 0.9 | 0.2 |
| league/commonmark GFM | 1.0 | 2.8 | 1.9 | 2.6 | 1.2 |
| php-collective/djot | 1.8 | 4.9 | 2.8 | 3.7 | 1.8 |

| PHP, opcache.jit=tracing: parse plus HTML, MB/s | commonmark-core | prose | lists-tables | reference-heavy | 1mb |
|---|--:|--:|--:|--:|--:|
| Carve 0.2 | 1.5 | 7.9 | 2.0 | 5.7 | 2.0 |
| Carve 0.1 | 0.3 | 2.6 | 1.0 | 1.4 | 0.3 |
| league/commonmark GFM | 1.0 | 3.0 | 1.7 | 2.2 | 1.1 |
| php-collective/djot | 1.7 | 4.3 | 2.4 | 3.5 | 1.8 |

### Parse to tree

| JavaScript: parse to tree, MB/s | commonmark-core | prose | lists-tables | reference-heavy | 1mb |
|---|--:|--:|--:|--:|--:|
| Carve 0.2 | 9.2 | 27.7 | 19.5 | 23.5 | 10.9 |
| Carve 0.1 | 0.5 | 6.9 | 1.4 | 2.0 | 0.9 |
| markdown-it (token list) | 7.0 | 16.5 | 12.4 | 14.4 | 7.7 |
| commonmark.js | 21.2 | 57.6 | 44.4 | 43.4 | 16.5 |
| djot.js | 6.1 | 21.3 | 12.8 | 17.0 | 8.1 |
| djot.js main (unreleased) | 13.5 | 41.1 | 21.1 | 32.1 | 13.4 |

| Rust: parse to tree, MB/s | commonmark-core | prose | lists-tables | reference-heavy | 1mb |
|---|--:|--:|--:|--:|--:|
| Carve 0.2 | 37.9 | 82.8 | 68.7 | 74.9 | 24.6 |
| Carve 0.2, no resolve | 48.0 | 103.3 | 86.6 | 82.5 | 53.8 |
| Carve 0.1 | 7.2 | 38.0 | 32.8 | 9.3 | 2.5 |
| pulldown-cmark (no tree) | 113.6 | 255.6 | 214.9 | 187.5 | 138.0 |
| comrak | 55.9 | 139.2 | 113.3 | 104.1 | 51.6 |
| comrak + extensions | 52.2 | 121.9 | 88.5 | 81.8 | 32.0 |
| jotdown (no tree) | 49.7 | 119.9 | 87.9 | 98.0 | 65.5 |

| PHP, JIT off: parse to tree, MB/s | commonmark-core | prose | lists-tables | reference-heavy | 1mb |
|---|--:|--:|--:|--:|--:|
| Carve 0.2 | 1.7 | 5.2 | 3.9 | 5.2 | 2.9 |
| Carve 0.1 | 0.2 | 2.6 | 0.8 | 0.9 | 0.4 |
| league/commonmark GFM | 1.2 | 3.7 | 2.2 | 3.1 | 1.8 |
| php-collective/djot | 2.3 | 6.2 | 3.9 | 5.2 | 3.1 |

| PHP, opcache.jit=tracing: parse to tree, MB/s | commonmark-core | prose | lists-tables | reference-heavy | 1mb |
|---|--:|--:|--:|--:|--:|
| Carve 0.2 | 1.9 | 6.7 | 2.8 | 5.3 | 3.5 |
| Carve 0.1 | 0.3 | 5.0 | 1.3 | 1.9 | 0.5 |
| league/commonmark GFM | 1.2 | 3.5 | 2.1 | 2.9 | 1.7 |
| php-collective/djot | 2.2 | 5.3 | 3.5 | 3.7 | 3.0 |

### Carve 0.2 against Carve 0.1 (speed ratio of the medians, above 1x means 0.2 is faster)

| Lane | Measure | commonmark-core | prose | lists-tables | reference-heavy | 1mb |
|---|---|--:|--:|--:|--:|--:|
| JavaScript | parse to tree | 19.91x | 4.02x | 14.07x | 11.67x | 12.00x |
| JavaScript | parse plus HTML | 23.07x | 4.57x | 11.58x | 11.47x | 8.66x |
| Rust | parse to tree | 5.29x | 2.18x | 2.09x | 8.07x | 9.82x |
| Rust | parse plus HTML | 4.11x | 2.20x | 1.95x | 6.88x | 7.48x |
| PHP, JIT off | parse to tree | 8.10x | 2.04x | 4.77x | 5.51x | 7.55x |
| PHP, JIT off | parse plus HTML | 9.09x | 3.29x | 4.95x | 4.32x | 9.41x |
| PHP, opcache.jit=tracing | parse to tree | 5.57x | 1.35x | 2.23x | 2.80x | 7.02x |
| PHP, opcache.jit=tracing | parse plus HTML | 5.35x | 3.02x | 2.12x | 4.24x | 6.81x |

### Default call: Carve 0.2 against Carve 0.1, shortcuts on

Speed ratio of the medians (0.1 time / 0.2 time; above 1x means 0.2 is faster).

| Lane | commonmark-core | prose | lists-tables | reference-heavy | 1mb |
|---|--:|--:|--:|--:|--:|
| JavaScript | 1.41x | 2.80x | 9.68x | 10.83x | 8.27x |
| Rust | 4.72x | 2.36x | 2.21x | 4.98x | 5.84x |
| PHP, JIT off | 3.57x | 2.55x | 4.80x | 4.81x | 9.03x |
| PHP, opcache.jit=tracing | 2.33x | 2.10x | 2.21x | 3.72x | 6.66x |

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
| commonmark-core | 600 / 450 | 600 / 600 | 151 / 151 | 300 / 300 | 0 / 0 | 300 / 300 | **does not agree** (largest difference 25.0%) |
| prose | 55 / 55 | 0 / 0 | 20 / 20 | 109 / 109 | 0 / 0 | 118 / 118 | agrees (largest difference 0.0%) |
| lists-tables | 34 / 34 | 96 / 96 | 19 / 19 | 59 / 59 | 86 / 86 | 81 / 81 | agrees (largest difference 0.0%) |
| reference-heavy | 53 / 53 | 30 / 30 | 16 / 16 | 154 / 154 | 0 / 0 | 41 / 41 | agrees (largest difference 0.0%) |
| 1mb | 6438 / 5088 | 6294 / 6294 | 1854 / 1854 | 5422 / 5422 | 774 / 774 | 4748 / 4748 | **does not agree** (largest difference 21.0%) |

| Rust: document | p 0.1 / 0.2 | li 0.1 / 0.2 | h1-h6 0.1 / 0.2 | a 0.1 / 0.2 | td/th 0.1 / 0.2 | code 0.1 / 0.2 | Within 1% |
|---|--:|--:|--:|--:|--:|--:|---|
| commonmark-core | 600 / 450 | 600 / 600 | 151 / 151 | 300 / 300 | 0 / 0 | 300 / 300 | **does not agree** (largest difference 25.0%) |
| prose | 55 / 55 | 0 / 0 | 20 / 20 | 109 / 109 | 0 / 0 | 118 / 118 | agrees (largest difference 0.0%) |
| lists-tables | 34 / 34 | 96 / 96 | 19 / 19 | 59 / 59 | 86 / 86 | 81 / 81 | agrees (largest difference 0.0%) |
| reference-heavy | 53 / 53 | 30 / 30 | 16 / 16 | 154 / 154 | 0 / 0 | 41 / 41 | agrees (largest difference 0.0%) |
| 1mb | 6438 / 5088 | 6294 / 6294 | 1854 / 1854 | 5422 / 5422 | 774 / 774 | 4748 / 4748 | **does not agree** (largest difference 21.0%) |

| PHP, JIT off: document | p 0.1 / 0.2 | li 0.1 / 0.2 | h1-h6 0.1 / 0.2 | a 0.1 / 0.2 | td/th 0.1 / 0.2 | code 0.1 / 0.2 | Within 1% |
|---|--:|--:|--:|--:|--:|--:|---|
| commonmark-core | 600 / 450 | 600 / 600 | 151 / 151 | 300 / 300 | 0 / 0 | 300 / 300 | **does not agree** (largest difference 25.0%) |
| prose | 55 / 55 | 0 / 0 | 20 / 20 | 109 / 109 | 0 / 0 | 118 / 118 | agrees (largest difference 0.0%) |
| lists-tables | 34 / 34 | 96 / 96 | 19 / 19 | 59 / 59 | 86 / 86 | 81 / 81 | agrees (largest difference 0.0%) |
| reference-heavy | 53 / 53 | 30 / 30 | 16 / 16 | 154 / 154 | 0 / 0 | 41 / 41 | agrees (largest difference 0.0%) |
| 1mb | 6438 / 5088 | 6294 / 6294 | 1854 / 1854 | 5422 / 5422 | 774 / 774 | 4748 / 4748 | **does not agree** (largest difference 21.0%) |

## Every cell

### JavaScript

Runtime: Node v22.22.2. Load average (1, 5, 15 min) at start 8.43, 15.04, 16.93, at end 6.29, 11.93, 15.49.

| Engine | Document | Bytes | Parse median µs | Parse min µs | Parse MB/s | HTML median µs | HTML min µs | HTML MB/s |
|---|---|--:|--:|--:|--:|--:|--:|--:|
| Carve 0.2 | commonmark-core | 49,732 | 5,395.6 | 3,705.6 | 9.2 | 4,604.3 | 4,030.1 | 10.8 |
| Carve 0.1 | commonmark-core | 49,732 | 107,429.2 | 88,043.7 | 0.5 | 106,227.0 | 74,810.0 | 0.5 |
| markdown-it (token list) | commonmark-core | 50,332 | 7,153.9 | 6,845.3 | 7.0 | 8,018.1 | 7,318.7 | 6.3 |
| commonmark.js | commonmark-core | 50,332 | 2,375.3 | 2,088.0 | 21.2 | 3,869.3 | 3,484.4 | 13.0 |
| djot.js | commonmark-core | 49,732 | 8,127.1 | 7,319.9 | 6.1 | 10,680.3 | 8,524.0 | 4.7 |
| djot.js main (unreleased) | commonmark-core | 49,732 | 3,689.4 | 3,136.0 | 13.5 | 5,742.6 | 4,664.5 | 8.7 |
| Carve 0.2 | prose | 31,069 | 1,121.2 | 982.3 | 27.7 | 1,067.7 | 1,048.1 | 29.1 |
| Carve 0.1 | prose | 31,069 | 4,511.5 | 4,154.6 | 6.9 | 4,883.3 | 4,388.1 | 6.4 |
| markdown-it (token list) | prose | 31,257 | 1,890.5 | 1,779.6 | 16.5 | 1,931.6 | 1,888.0 | 16.2 |
| commonmark.js | prose | 31,257 | 542.6 | 499.1 | 57.6 | 775.3 | 706.1 | 40.3 |
| djot.js | prose | 31,069 | 1,456.2 | 1,360.9 | 21.3 | 1,729.8 | 1,592.2 | 18.0 |
| djot.js main (unreleased) | prose | 31,069 | 756.3 | 636.1 | 41.1 | 897.5 | 774.5 | 34.6 |
| Carve 0.2 | lists-tables | 20,332 | 1,042.8 | 981.9 | 19.5 | 1,082.4 | 1,061.3 | 18.8 |
| Carve 0.1 | lists-tables | 20,332 | 14,671.7 | 12,255.3 | 1.4 | 12,537.4 | 9,355.7 | 1.6 |
| markdown-it (token list) | lists-tables | 20,513 | 1,654.9 | 1,603.6 | 12.4 | 1,794.3 | 1,687.1 | 11.4 |
| commonmark.js | lists-tables | 20,513 | 461.6 | 424.4 | 44.4 | 640.1 | 603.1 | 32.0 |
| djot.js | lists-tables | 20,420 | 1,589.7 | 1,508.3 | 12.8 | 2,011.6 | 1,793.8 | 10.2 |
| djot.js main (unreleased) | lists-tables | 20,420 | 966.9 | 731.3 | 21.1 | 1,164.7 | 855.2 | 17.5 |
| Carve 0.2 | reference-heavy | 20,617 | 878.8 | 780.2 | 23.5 | 1,123.3 | 977.2 | 18.4 |
| Carve 0.1 | reference-heavy | 20,617 | 10,254.8 | 10,124.8 | 2.0 | 12,881.5 | 10,819.9 | 1.6 |
| markdown-it (token list) | reference-heavy | 20,737 | 1,435.6 | 1,295.7 | 14.4 | 1,615.4 | 1,389.5 | 12.8 |
| commonmark.js | reference-heavy | 20,737 | 477.8 | 451.9 | 43.4 | 639.4 | 599.7 | 32.4 |
| djot.js | reference-heavy | 20,617 | 1,214.1 | 1,088.8 | 17.0 | 1,444.9 | 1,095.8 | 14.3 |
| djot.js main (unreleased) | reference-heavy | 20,617 | 641.3 | 472.2 | 32.1 | 922.9 | 665.4 | 22.3 |
| Carve 0.2 | 1mb | 1,095,785 | 100,782.7 | 85,852.8 | 10.9 | 130,804.9 | 88,995.3 | 8.4 |
| Carve 0.1 | 1mb | 1,095,785 | 1,209,249.1 | 1,014,532.8 | 0.9 | 1,132,312.8 | 1,055,214.4 | 1.0 |
| markdown-it (token list) | 1mb | 1,105,586 | 142,996.3 | 132,751.5 | 7.7 | 155,406.6 | 135,901.4 | 7.1 |
| commonmark.js | 1mb | 1,105,586 | 67,156.6 | 61,442.3 | 16.5 | 105,571.4 | 96,362.2 | 10.5 |
| djot.js | 1mb | 1,096,577 | 135,282.3 | 130,720.4 | 8.1 | 211,713.2 | 142,313.9 | 5.2 |
| djot.js main (unreleased) | 1mb | 1,096,577 | 81,957.3 | 60,384.9 | 13.4 | 109,213.3 | 87,059.6 | 10.0 |
### Rust

Runtime: rustc 1.97.1 (8bab26f4f 2026-07-14). Load average (1, 5, 15 min) at start 6.29, 11.93, 15.49, at end 8.11, 10.46, 14.45.

| Engine | Document | Bytes | Parse median µs | Parse min µs | Parse MB/s | HTML median µs | HTML min µs | HTML MB/s |
|---|---|--:|--:|--:|--:|--:|--:|--:|
| Carve 0.2 | commonmark-core | 49,732 | 1,310.6 | 1,095.0 | 37.9 | 1,804.6 | 1,537.6 | 27.6 |
| Carve 0.2, no resolve | commonmark-core | 49,732 | 1,035.4 | 886.9 | 48.0 | 1,682.3 | 1,579.0 | 29.6 |
| Carve 0.1 | commonmark-core | 49,732 | 6,927.9 | 6,147.0 | 7.2 | 7,426.0 | 6,507.6 | 6.7 |
| pulldown-cmark (no tree) | commonmark-core | 50,332 | 443.1 | 431.4 | 113.6 | 483.7 | 422.4 | 104.1 |
| comrak | commonmark-core | 50,332 | 901.0 | 799.3 | 55.9 | 1,090.0 | 975.9 | 46.2 |
| comrak + extensions | commonmark-core | 50,332 | 963.9 | 820.1 | 52.2 | 1,400.3 | 1,146.9 | 35.9 |
| jotdown (no tree) | commonmark-core | 49,732 | 1,001.4 | 867.7 | 49.7 | 1,069.7 | 965.3 | 46.5 |
| Carve 0.2 | prose | 31,069 | 375.3 | 324.3 | 82.8 | 451.7 | 393.7 | 68.8 |
| Carve 0.2, no resolve | prose | 31,069 | 300.8 | 280.4 | 103.3 | 409.6 | 389.8 | 75.8 |
| Carve 0.1 | prose | 31,069 | 817.3 | 749.5 | 38.0 | 992.1 | 937.9 | 31.3 |
| pulldown-cmark (no tree) | prose | 31,257 | 122.3 | 113.6 | 255.6 | 135.1 | 121.4 | 231.4 |
| comrak | prose | 31,257 | 224.5 | 198.7 | 139.2 | 284.6 | 262.3 | 109.8 |
| comrak + extensions | prose | 31,257 | 256.5 | 230.0 | 121.9 | 337.5 | 313.7 | 92.6 |
| jotdown (no tree) | prose | 31,069 | 259.1 | 235.5 | 119.9 | 299.5 | 287.5 | 103.7 |
| Carve 0.2 | lists-tables | 20,332 | 296.0 | 258.0 | 68.7 | 395.8 | 356.6 | 51.4 |
| Carve 0.2, no resolve | lists-tables | 20,332 | 234.9 | 209.9 | 86.6 | 410.0 | 346.2 | 49.6 |
| Carve 0.1 | lists-tables | 20,332 | 619.8 | 555.1 | 32.8 | 770.0 | 704.0 | 26.4 |
| pulldown-cmark (no tree) | lists-tables | 20,513 | 95.4 | 84.1 | 214.9 | 97.9 | 91.9 | 209.5 |
| comrak | lists-tables | 20,513 | 181.1 | 172.3 | 113.3 | 236.8 | 218.9 | 86.6 |
| comrak + extensions | lists-tables | 20,513 | 231.7 | 215.6 | 88.5 | 334.3 | 289.2 | 61.4 |
| jotdown (no tree) | lists-tables | 20,420 | 232.4 | 218.2 | 87.9 | 267.7 | 260.2 | 76.3 |
| Carve 0.2 | reference-heavy | 20,617 | 275.2 | 259.8 | 74.9 | 433.2 | 375.4 | 47.6 |
| Carve 0.2, no resolve | reference-heavy | 20,617 | 249.9 | 185.9 | 82.5 | 460.3 | 385.4 | 44.8 |
| Carve 0.1 | reference-heavy | 20,617 | 2,222.0 | 2,028.6 | 9.3 | 2,981.1 | 2,461.1 | 6.9 |
| pulldown-cmark (no tree) | reference-heavy | 20,737 | 110.6 | 94.1 | 187.5 | 109.4 | 105.8 | 189.6 |
| comrak | reference-heavy | 20,737 | 199.2 | 183.8 | 104.1 | 267.2 | 227.3 | 77.6 |
| comrak + extensions | reference-heavy | 20,737 | 253.4 | 231.0 | 81.8 | 378.2 | 313.3 | 54.8 |
| jotdown (no tree) | reference-heavy | 20,617 | 210.4 | 183.0 | 98.0 | 271.3 | 210.2 | 76.0 |
| Carve 0.2 | 1mb | 1,095,785 | 44,541.0 | 29,842.3 | 24.6 | 73,269.3 | 46,460.0 | 15.0 |
| Carve 0.2, no resolve | 1mb | 1,095,785 | 20,357.0 | 16,175.2 | 53.8 | 67,544.9 | 51,183.4 | 16.2 |
| Carve 0.1 | 1mb | 1,095,785 | 437,547.7 | 404,913.4 | 2.5 | 548,242.4 | 494,404.9 | 2.0 |
| pulldown-cmark (no tree) | 1mb | 1,105,586 | 8,008.8 | 7,046.2 | 138.0 | 8,046.7 | 7,059.8 | 137.4 |
| comrak | 1mb | 1,105,586 | 21,428.9 | 13,694.2 | 51.6 | 31,150.5 | 22,923.2 | 35.5 |
| comrak + extensions | 1mb | 1,105,586 | 34,553.7 | 25,239.6 | 32.0 | 43,344.6 | 33,968.8 | 25.5 |
| jotdown (no tree) | 1mb | 1,096,577 | 16,748.4 | 14,935.8 | 65.5 | 18,712.8 | 17,152.7 | 58.6 |
### PHP, JIT off

Runtime: PHP 8.5.13, JIT off. Load average (1, 5, 15 min) at start 8.11, 10.46, 14.45, at end 9.25, 10.95, 13.8.

| Engine | Document | Bytes | Parse median µs | Parse min µs | Parse MB/s | HTML median µs | HTML min µs | HTML MB/s |
|---|---|--:|--:|--:|--:|--:|--:|--:|
| Carve 0.2 | commonmark-core | 49,732 | 29,421.2 | 24,476.6 | 1.7 | 37,132.0 | 34,424.7 | 1.3 |
| Carve 0.1 | commonmark-core | 49,732 | 238,375.8 | 145,525.1 | 0.2 | 337,456.8 | 207,295.1 | 0.1 |
| league/commonmark GFM | commonmark-core | 50,332 | 43,243.9 | 35,886.1 | 1.2 | 48,960.2 | 48,009.9 | 1.0 |
| php-collective/djot | commonmark-core | 49,732 | 21,551.3 | 20,405.7 | 2.3 | 27,482.2 | 23,937.6 | 1.8 |
| Carve 0.2 | prose | 31,069 | 5,958.3 | 4,522.0 | 5.2 | 6,500.9 | 5,615.2 | 4.8 |
| Carve 0.1 | prose | 31,069 | 12,131.0 | 7,545.6 | 2.6 | 21,381.9 | 11,665.2 | 1.5 |
| league/commonmark GFM | prose | 31,257 | 8,527.2 | 8,195.2 | 3.7 | 11,307.5 | 9,562.1 | 2.8 |
| php-collective/djot | prose | 31,069 | 5,036.0 | 4,691.0 | 6.2 | 6,352.2 | 5,557.6 | 4.9 |
| Carve 0.2 | lists-tables | 20,332 | 5,267.5 | 4,909.1 | 3.9 | 6,565.3 | 5,945.4 | 3.1 |
| Carve 0.1 | lists-tables | 20,332 | 25,108.5 | 18,040.2 | 0.8 | 32,470.5 | 21,414.8 | 0.6 |
| league/commonmark GFM | lists-tables | 20,513 | 9,459.0 | 7,873.0 | 2.2 | 10,572.2 | 10,416.2 | 1.9 |
| php-collective/djot | lists-tables | 20,420 | 5,209.0 | 4,907.9 | 3.9 | 7,165.7 | 6,508.7 | 2.8 |
| Carve 0.2 | reference-heavy | 20,617 | 3,981.2 | 3,709.7 | 5.2 | 5,424.4 | 4,348.9 | 3.8 |
| Carve 0.1 | reference-heavy | 20,617 | 21,947.1 | 11,205.4 | 0.9 | 23,413.5 | 16,368.1 | 0.9 |
| league/commonmark GFM | reference-heavy | 20,737 | 6,784.4 | 6,170.3 | 3.1 | 7,972.0 | 6,984.2 | 2.6 |
| php-collective/djot | reference-heavy | 20,617 | 3,985.6 | 3,707.7 | 5.2 | 5,580.8 | 4,931.6 | 3.7 |
| Carve 0.2 | 1mb | 1,095,785 | 374,722.3 | 306,556.2 | 2.9 | 638,776.5 | 517,038.2 | 1.7 |
| Carve 0.1 | 1mb | 1,095,785 | 2,828,133.6 | 2,440,486.2 | 0.4 | 6,011,619.9 | 3,425,429.5 | 0.2 |
| league/commonmark GFM | 1mb | 1,105,586 | 623,487.0 | 599,132.1 | 1.8 | 935,549.0 | 742,168.4 | 1.2 |
| php-collective/djot | 1mb | 1,096,577 | 352,804.5 | 283,094.6 | 3.1 | 595,763.1 | 461,268.9 | 1.8 |
### PHP, opcache.jit=tracing

Runtime: PHP 8.5.13, JIT tracing. Load average (1, 5, 15 min) at start 9.25, 10.95, 13.8, at end 8.34, 9.41, 12.61.

| Engine | Document | Bytes | Parse median µs | Parse min µs | Parse MB/s | HTML median µs | HTML min µs | HTML MB/s |
|---|---|--:|--:|--:|--:|--:|--:|--:|
| Carve 0.2 | commonmark-core | 49,732 | 26,296.0 | 17,140.6 | 1.9 | 33,205.0 | 28,215.1 | 1.5 |
| Carve 0.1 | commonmark-core | 49,732 | 146,533.6 | 122,742.9 | 0.3 | 177,612.5 | 161,281.3 | 0.3 |
| league/commonmark GFM | commonmark-core | 50,332 | 43,094.9 | 34,981.8 | 1.2 | 51,786.8 | 43,166.7 | 1.0 |
| php-collective/djot | commonmark-core | 49,732 | 22,826.3 | 18,372.6 | 2.2 | 29,180.8 | 25,660.2 | 1.7 |
| Carve 0.2 | prose | 31,069 | 4,603.4 | 2,691.5 | 6.7 | 3,934.8 | 3,643.8 | 7.9 |
| Carve 0.1 | prose | 31,069 | 6,197.8 | 4,881.3 | 5.0 | 11,897.8 | 9,848.0 | 2.6 |
| league/commonmark GFM | prose | 31,257 | 8,906.1 | 7,686.3 | 3.5 | 10,383.2 | 9,043.4 | 3.0 |
| php-collective/djot | prose | 31,069 | 5,809.1 | 4,286.2 | 5.3 | 7,197.8 | 5,466.9 | 4.3 |
| Carve 0.2 | lists-tables | 20,332 | 7,232.9 | 3,591.0 | 2.8 | 10,088.1 | 3,734.4 | 2.0 |
| Carve 0.1 | lists-tables | 20,332 | 16,110.8 | 13,770.4 | 1.3 | 21,343.0 | 20,338.2 | 1.0 |
| league/commonmark GFM | lists-tables | 20,513 | 9,738.8 | 7,455.8 | 2.1 | 12,055.9 | 9,061.4 | 1.7 |
| php-collective/djot | lists-tables | 20,420 | 5,815.7 | 4,816.6 | 3.5 | 8,475.6 | 6,148.8 | 2.4 |
| Carve 0.2 | reference-heavy | 20,617 | 3,857.6 | 2,647.0 | 5.3 | 3,597.2 | 2,868.2 | 5.7 |
| Carve 0.1 | reference-heavy | 20,617 | 10,789.5 | 9,401.2 | 1.9 | 15,247.9 | 13,538.6 | 1.4 |
| league/commonmark GFM | reference-heavy | 20,737 | 7,179.5 | 6,350.0 | 2.9 | 9,615.2 | 7,761.6 | 2.2 |
| php-collective/djot | reference-heavy | 20,617 | 5,646.4 | 3,904.0 | 3.7 | 5,898.2 | 5,060.1 | 3.5 |
| Carve 0.2 | 1mb | 1,095,785 | 312,887.8 | 244,382.1 | 3.5 | 537,429.4 | 426,318.4 | 2.0 |
| Carve 0.1 | 1mb | 1,095,785 | 2,197,019.0 | 1,900,995.1 | 0.5 | 3,658,671.8 | 3,382,129.5 | 0.3 |
| league/commonmark GFM | 1mb | 1,105,586 | 667,831.9 | 575,386.4 | 1.7 | 988,280.6 | 801,657.3 | 1.1 |
| php-collective/djot | 1mb | 1,096,577 | 369,887.7 | 323,913.1 | 3.0 | 622,401.3 | 534,837.7 | 1.8 |

## Engines

- JavaScript: Carve 0.2 0.2 (next2, dist/index.js), Carve 0.1 0.1.17, markdown-it (token list) 15.0.3, commonmark.js 0.31.2, djot.js 0.3.2, djot.js main (unreleased) main fd0c3af
- Rust: Carve 0.2 0.2 (carve-lang next2), Carve 0.2, no resolve 0.2 (carve-lang next2), Carve 0.1 carve-lang 0.1.14, pulldown-cmark (no tree) 0.13.6, comrak 1.2.0, comrak + extensions 1.2.0, jotdown (no tree) 0.10.0
- PHP, JIT off: Carve 0.2 0.2 (next2, MarkupCarve\Carve\Carve), Carve 0.1 carve-php 0.1.18, league/commonmark GFM 2.10.7, php-collective/djot 0.1.36
- PHP, opcache.jit=tracing: Carve 0.2 0.2 (next2, MarkupCarve\Carve\Carve), Carve 0.1 carve-php 0.1.18, league/commonmark GFM 2.10.7, php-collective/djot 0.1.36
