# Results

Measured 2026-12-05T00:27:38.471Z to 2026-12-05T00:37:48.675Z on AMD Ryzen 9 PRO 7940HS w/ Radeon 780M Graphics (16 threads), Linux 7.0.0-42-generic. v22.22.2, PHP 8.5.13, rustc 1.97.1 (8bab26f4f 2026-07-14). Harness commit `419d626734a7e015fe7b276ef6de6675a242a216`. Engine commits: carve-js `fc8cca6d3563d386087542dac097d4b1c020b2cc`, carve-rs `74f3af6b1b4a228555e52029e556a1579d557c59`, carve-php `fb0f83e82be9c780810c3625022c67361e889140`, carve-js-0.1 `794d96425355a309765c5ca254ee4f19b6bacfca`, carve-rs-0.1 `0a56283f1e745643bc78cdd6fb11ac7344fb88c7`, carve-php-0.1 `540daa81c1afb562cd5980c89f9cddf53bfb4fb8`, djot.js-main `fd0c3af998bc33dd2ba25f63186c556ba902cdc6`. Load average at start 6.43, 5.29, 4.33, at end 3.25, 4.12, 4.27.

### Parse plus HTML, normal path

| JavaScript: parse plus HTML, MB/s | commonmark-core | prose | lists-tables | reference-heavy | 1mb |
|---|--:|--:|--:|--:|--:|
| Carve 0.2 | 13.7 | 32.6 | 20.1 | 23.6 | 13.4 |
| Carve 0.1 | 0.6 | 7.3 | 2.0 | 1.9 | 1.1 |
| markdown-it (token list) | 7.0 | 17.9 | 11.3 | 14.0 | 7.9 |
| commonmark.js | 15.8 | 44.8 | 36.0 | 32.0 | 11.2 |
| djot.js | 5.8 | 21.7 | 12.0 | 16.9 | 7.6 |
| djot.js main (unreleased) | 13.2 | 41.1 | 20.8 | 31.0 | 13.0 |

| Rust: parse plus HTML, MB/s | commonmark-core | prose | lists-tables | reference-heavy | 1mb |
|---|--:|--:|--:|--:|--:|
| Carve 0.2 | 38.2 | 85.7 | 64.9 | 63.2 | 30.8 |
| Carve 0.1 | 8.4 | 34.9 | 30.2 | 9.2 | 2.6 |
| pulldown-cmark (no tree) | 132.4 | 275.1 | 232.9 | 209.6 | 161.6 |
| comrak | 57.8 | 129.7 | 107.1 | 103.8 | 47.4 |
| comrak + extensions | 48.4 | 106.5 | 82.0 | 77.3 | 35.5 |
| jotdown (no tree) | 51.7 | 115.6 | 87.8 | 102.0 | 67.7 |

| PHP, JIT off: parse plus HTML, MB/s | commonmark-core | prose | lists-tables | reference-heavy | 1mb |
|---|--:|--:|--:|--:|--:|
| Carve 0.2 | 2.1 | 6.1 | 4.4 | 5.6 | 2.4 |
| Carve 0.1 | 0.3 | 3.3 | 1.1 | 1.5 | 0.4 |
| league/commonmark GFM | 1.2 | 3.2 | 2.2 | 3.2 | 1.7 |
| php-collective/djot | 2.3 | 5.9 | 3.8 | 5.5 | 2.3 |

| PHP, opcache.jit=tracing: parse plus HTML, MB/s | commonmark-core | prose | lists-tables | reference-heavy | 1mb |
|---|--:|--:|--:|--:|--:|
| Carve 0.2 | 3.1 | 10.6 | 6.3 | 8.5 | 2.9 |
| Carve 0.1 | 0.3 | 3.5 | 1.2 | 1.8 | 0.5 |
| league/commonmark GFM | 1.2 | 3.7 | 2.4 | 3.3 | 1.7 |
| php-collective/djot | 2.2 | 6.0 | 3.8 | 5.1 | 2.3 |

### Parse to tree

| JavaScript: parse to tree, MB/s | commonmark-core | prose | lists-tables | reference-heavy | 1mb |
|---|--:|--:|--:|--:|--:|
| Carve 0.2 | 13.1 | 32.9 | 19.4 | 23.1 | 14.1 |
| Carve 0.1 | 0.6 | 7.9 | 1.6 | 2.2 | 1.3 |
| markdown-it (token list) | 8.0 | 18.7 | 12.1 | 14.9 | 7.9 |
| commonmark.js | 25.3 | 64.8 | 49.4 | 47.8 | 18.4 |
| djot.js | 7.3 | 26.1 | 13.2 | 20.3 | 9.1 |
| djot.js main (unreleased) | 17.6 | 51.9 | 28.4 | 42.5 | 17.6 |

| Rust: parse to tree, MB/s | commonmark-core | prose | lists-tables | reference-heavy | 1mb |
|---|--:|--:|--:|--:|--:|
| Carve 0.2 | 51.5 | 100.5 | 88.9 | 93.5 | 46.8 |
| Carve 0.2, no resolve | 64.1 | 121.1 | 109.1 | 123.7 | 76.0 |
| Carve 0.1 | 9.6 | 42.2 | 39.8 | 11.3 | 3.4 |
| pulldown-cmark (no tree) | 131.5 | 301.7 | 259.6 | 241.8 | 161.5 |
| comrak | 74.5 | 167.9 | 136.7 | 126.9 | 84.8 |
| comrak + extensions | 65.3 | 145.5 | 107.6 | 103.6 | 46.5 |
| jotdown (no tree) | 58.2 | 133.6 | 99.3 | 124.8 | 72.1 |

| PHP, JIT off: parse to tree, MB/s | commonmark-core | prose | lists-tables | reference-heavy | 1mb |
|---|--:|--:|--:|--:|--:|
| Carve 0.2 | 2.4 | 7.3 | 5.7 | 7.7 | 3.7 |
| Carve 0.1 | 0.4 | 5.3 | 1.4 | 2.0 | 0.6 |
| league/commonmark GFM | 1.4 | 4.2 | 2.6 | 3.8 | 2.1 |
| php-collective/djot | 2.8 | 7.7 | 4.9 | 6.4 | 3.9 |

| PHP, opcache.jit=tracing: parse to tree, MB/s | commonmark-core | prose | lists-tables | reference-heavy | 1mb |
|---|--:|--:|--:|--:|--:|
| Carve 0.2 | 3.5 | 14.1 | 8.3 | 11.4 | 4.9 |
| Carve 0.1 | 0.4 | 6.4 | 1.7 | 2.5 | 0.7 |
| league/commonmark GFM | 1.4 | 4.3 | 2.9 | 3.8 | 2.1 |
| php-collective/djot | 2.9 | 7.4 | 4.8 | 6.6 | 3.9 |

### Carve 0.2 against Carve 0.1 (speed ratio of the medians, above 1x means 0.2 is faster)

| Lane | Measure | commonmark-core | prose | lists-tables | reference-heavy | 1mb |
|---|---|--:|--:|--:|--:|--:|
| JavaScript | parse to tree | 20.68x | 4.17x | 12.23x | 10.68x | 10.78x |
| JavaScript | parse plus HTML | 21.24x | 4.47x | 10.16x | 12.39x | 12.30x |
| Rust | parse to tree | 5.38x | 2.38x | 2.23x | 8.26x | 13.70x |
| Rust | parse plus HTML | 4.53x | 2.45x | 2.15x | 6.89x | 11.77x |
| PHP, JIT off | parse to tree | 6.76x | 1.38x | 3.96x | 3.83x | 6.20x |
| PHP, JIT off | parse plus HTML | 6.74x | 1.86x | 4.06x | 3.65x | 5.93x |
| PHP, opcache.jit=tracing | parse to tree | 7.98x | 2.20x | 4.99x | 4.57x | 6.83x |
| PHP, opcache.jit=tracing | parse plus HTML | 8.84x | 3.02x | 5.22x | 4.82x | 6.46x |

### Default call: Carve 0.2 against Carve 0.1, shortcuts on

Speed ratio of the medians (0.1 time / 0.2 time; above 1x means 0.2 is faster).

| Lane | commonmark-core | prose | lists-tables | reference-heavy | 1mb |
|---|--:|--:|--:|--:|--:|
| JavaScript | 1.75x | 2.65x | 9.68x | 10.52x | 12.65x |
| Rust | 4.62x | 2.54x | 2.27x | 5.65x | 8.92x |
| PHP, JIT off | 2.32x | 1.86x | 3.76x | 3.55x | 5.65x |
| PHP, opcache.jit=tracing | 2.38x | 2.47x | 5.16x | 3.85x | 6.37x |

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

Runtime: Node v22.22.2. Load average (1, 5, 15 min) at start 6.43, 5.29, 4.33, at end 4.85, 5.48, 4.59.

| Engine | Document | Bytes | Parse median µs | Parse min µs | Parse MB/s | HTML median µs | HTML min µs | HTML MB/s |
|---|---|--:|--:|--:|--:|--:|--:|--:|
| Carve 0.2 | commonmark-core | 49,732 | 3,798.4 | 3,190.5 | 13.1 | 3,642.5 | 3,299.2 | 13.7 |
| Carve 0.1 | commonmark-core | 49,732 | 78,567.0 | 73,582.0 | 0.6 | 77,369.6 | 75,644.2 | 0.6 |
| markdown-it (token list) | commonmark-core | 50,332 | 6,307.8 | 6,105.6 | 8.0 | 7,182.9 | 6,750.7 | 7.0 |
| commonmark.js | commonmark-core | 50,332 | 1,992.8 | 1,937.9 | 25.3 | 3,190.2 | 2,849.8 | 15.8 |
| djot.js | commonmark-core | 49,732 | 6,789.4 | 6,464.0 | 7.3 | 8,505.6 | 7,320.2 | 5.8 |
| djot.js main (unreleased) | commonmark-core | 49,732 | 2,832.5 | 2,679.8 | 17.6 | 3,772.4 | 3,468.4 | 13.2 |
| Carve 0.2 | prose | 31,069 | 945.0 | 891.9 | 32.9 | 953.8 | 919.5 | 32.6 |
| Carve 0.1 | prose | 31,069 | 3,938.0 | 3,521.0 | 7.9 | 4,266.4 | 4,017.4 | 7.3 |
| markdown-it (token list) | prose | 31,257 | 1,669.5 | 1,540.5 | 18.7 | 1,749.1 | 1,691.5 | 17.9 |
| commonmark.js | prose | 31,257 | 482.5 | 467.8 | 64.8 | 698.4 | 629.9 | 44.8 |
| djot.js | prose | 31,069 | 1,191.6 | 1,130.2 | 26.1 | 1,428.8 | 1,278.4 | 21.7 |
| djot.js main (unreleased) | prose | 31,069 | 598.1 | 545.9 | 51.9 | 755.5 | 676.8 | 41.1 |
| Carve 0.2 | lists-tables | 20,332 | 1,047.8 | 890.0 | 19.4 | 1,011.9 | 912.6 | 20.1 |
| Carve 0.1 | lists-tables | 20,332 | 12,813.3 | 10,664.0 | 1.6 | 10,278.5 | 7,852.3 | 2.0 |
| markdown-it (token list) | lists-tables | 20,513 | 1,690.0 | 1,439.2 | 12.1 | 1,814.4 | 1,560.6 | 11.3 |
| commonmark.js | lists-tables | 20,513 | 415.6 | 374.3 | 49.4 | 570.1 | 533.0 | 36.0 |
| djot.js | lists-tables | 20,420 | 1,543.8 | 1,253.9 | 13.2 | 1,698.4 | 1,393.8 | 12.0 |
| djot.js main (unreleased) | lists-tables | 20,420 | 718.8 | 615.8 | 28.4 | 982.2 | 754.1 | 20.8 |
| Carve 0.2 | reference-heavy | 20,617 | 892.0 | 733.9 | 23.1 | 873.2 | 791.3 | 23.6 |
| Carve 0.1 | reference-heavy | 20,617 | 9,527.0 | 7,565.6 | 2.2 | 10,816.2 | 7,921.0 | 1.9 |
| markdown-it (token list) | reference-heavy | 20,737 | 1,392.5 | 1,187.8 | 14.9 | 1,478.3 | 1,309.6 | 14.0 |
| commonmark.js | reference-heavy | 20,737 | 434.2 | 402.7 | 47.8 | 648.6 | 529.6 | 32.0 |
| djot.js | reference-heavy | 20,617 | 1,014.8 | 904.5 | 20.3 | 1,218.2 | 1,028.5 | 16.9 |
| djot.js main (unreleased) | reference-heavy | 20,617 | 484.9 | 428.6 | 42.5 | 665.8 | 601.1 | 31.0 |
| Carve 0.2 | 1mb | 1,095,785 | 77,575.0 | 72,111.1 | 14.1 | 82,045.4 | 73,296.6 | 13.4 |
| Carve 0.1 | 1mb | 1,095,785 | 836,146.6 | 818,960.1 | 1.3 | 1,009,388.4 | 948,492.7 | 1.1 |
| markdown-it (token list) | 1mb | 1,105,586 | 139,286.3 | 124,070.0 | 7.9 | 140,580.4 | 135,244.9 | 7.9 |
| commonmark.js | 1mb | 1,105,586 | 60,079.7 | 56,772.1 | 18.4 | 98,598.8 | 91,858.5 | 11.2 |
| djot.js | 1mb | 1,096,577 | 120,112.3 | 107,493.5 | 9.1 | 144,728.1 | 133,760.4 | 7.6 |
| djot.js main (unreleased) | 1mb | 1,096,577 | 62,146.8 | 55,552.6 | 17.6 | 84,228.6 | 76,905.7 | 13.0 |
### Rust

Runtime: rustc 1.97.1 (8bab26f4f 2026-07-14). Load average (1, 5, 15 min) at start 4.85, 5.48, 4.59, at end 3.83, 4.78, 4.44.

| Engine | Document | Bytes | Parse median µs | Parse min µs | Parse MB/s | HTML median µs | HTML min µs | HTML MB/s |
|---|---|--:|--:|--:|--:|--:|--:|--:|
| Carve 0.2 | commonmark-core | 49,732 | 965.7 | 962.0 | 51.5 | 1,302.9 | 1,265.2 | 38.2 |
| Carve 0.2, no resolve | commonmark-core | 49,732 | 775.4 | 764.9 | 64.1 | 1,317.3 | 1,256.8 | 37.8 |
| Carve 0.1 | commonmark-core | 49,732 | 5,191.2 | 4,954.5 | 9.6 | 5,900.0 | 5,562.3 | 8.4 |
| pulldown-cmark (no tree) | commonmark-core | 50,332 | 382.8 | 376.5 | 131.5 | 380.1 | 376.4 | 132.4 |
| comrak | commonmark-core | 50,332 | 675.3 | 662.2 | 74.5 | 870.7 | 850.2 | 57.8 |
| comrak + extensions | commonmark-core | 50,332 | 771.0 | 748.1 | 65.3 | 1,039.5 | 1,016.1 | 48.4 |
| jotdown (no tree) | commonmark-core | 49,732 | 855.0 | 846.1 | 58.2 | 962.0 | 919.3 | 51.7 |
| Carve 0.2 | prose | 31,069 | 309.1 | 294.4 | 100.5 | 362.4 | 350.1 | 85.7 |
| Carve 0.2, no resolve | prose | 31,069 | 256.5 | 249.1 | 121.1 | 356.0 | 346.0 | 87.3 |
| Carve 0.1 | prose | 31,069 | 735.5 | 705.3 | 42.2 | 889.1 | 860.8 | 34.9 |
| pulldown-cmark (no tree) | prose | 31,257 | 103.6 | 100.6 | 301.7 | 113.6 | 111.9 | 275.1 |
| comrak | prose | 31,257 | 186.2 | 184.3 | 167.9 | 241.0 | 239.7 | 129.7 |
| comrak + extensions | prose | 31,257 | 214.9 | 208.6 | 145.5 | 293.4 | 286.1 | 106.5 |
| jotdown (no tree) | prose | 31,069 | 232.5 | 225.4 | 133.6 | 268.7 | 257.9 | 115.6 |
| Carve 0.2 | lists-tables | 20,332 | 228.8 | 223.4 | 88.9 | 313.1 | 303.4 | 64.9 |
| Carve 0.2, no resolve | lists-tables | 20,332 | 186.4 | 180.1 | 109.1 | 311.5 | 306.0 | 65.3 |
| Carve 0.1 | lists-tables | 20,332 | 510.8 | 497.7 | 39.8 | 673.8 | 645.6 | 30.2 |
| pulldown-cmark (no tree) | lists-tables | 20,513 | 79.0 | 77.3 | 259.6 | 88.1 | 85.8 | 232.9 |
| comrak | lists-tables | 20,513 | 150.1 | 148.0 | 136.7 | 191.6 | 189.0 | 107.1 |
| comrak + extensions | lists-tables | 20,513 | 190.6 | 185.4 | 107.6 | 250.0 | 249.1 | 82.0 |
| jotdown (no tree) | lists-tables | 20,420 | 205.7 | 204.4 | 99.3 | 232.5 | 227.8 | 87.8 |
| Carve 0.2 | reference-heavy | 20,617 | 220.5 | 211.7 | 93.5 | 326.4 | 316.7 | 63.2 |
| Carve 0.2, no resolve | reference-heavy | 20,617 | 166.7 | 163.6 | 123.7 | 325.4 | 312.5 | 63.4 |
| Carve 0.1 | reference-heavy | 20,617 | 1,821.5 | 1,738.1 | 11.3 | 2,250.5 | 2,202.3 | 9.2 |
| pulldown-cmark (no tree) | reference-heavy | 20,737 | 85.8 | 83.3 | 241.8 | 99.0 | 94.3 | 209.6 |
| comrak | reference-heavy | 20,737 | 163.4 | 159.5 | 126.9 | 199.7 | 192.7 | 103.8 |
| comrak + extensions | reference-heavy | 20,737 | 200.2 | 196.8 | 103.6 | 268.3 | 258.7 | 77.3 |
| jotdown (no tree) | reference-heavy | 20,617 | 165.2 | 158.5 | 124.8 | 202.1 | 196.8 | 102.0 |
| Carve 0.2 | 1mb | 1,095,785 | 23,430.9 | 22,051.0 | 46.8 | 35,546.5 | 33,467.6 | 30.8 |
| Carve 0.2, no resolve | 1mb | 1,095,785 | 14,426.9 | 13,646.8 | 76.0 | 34,773.6 | 32,846.4 | 31.5 |
| Carve 0.1 | 1mb | 1,095,785 | 321,025.0 | 310,140.1 | 3.4 | 418,440.3 | 403,591.0 | 2.6 |
| pulldown-cmark (no tree) | 1mb | 1,105,586 | 6,845.8 | 6,071.1 | 161.5 | 6,842.7 | 6,525.6 | 161.6 |
| comrak | 1mb | 1,105,586 | 13,043.6 | 12,611.5 | 84.8 | 23,337.6 | 20,661.1 | 47.4 |
| comrak + extensions | 1mb | 1,105,586 | 23,778.3 | 19,491.9 | 46.5 | 31,136.0 | 29,264.6 | 35.5 |
| jotdown (no tree) | 1mb | 1,096,577 | 15,206.9 | 14,739.0 | 72.1 | 16,201.4 | 15,678.1 | 67.7 |
### PHP, JIT off

Runtime: PHP 8.5.13, JIT off. Load average (1, 5, 15 min) at start 3.83, 4.78, 4.44, at end 5.07, 4.71, 4.46.

| Engine | Document | Bytes | Parse median µs | Parse min µs | Parse MB/s | HTML median µs | HTML min µs | HTML MB/s |
|---|---|--:|--:|--:|--:|--:|--:|--:|
| Carve 0.2 | commonmark-core | 49,732 | 20,820.6 | 15,497.4 | 2.4 | 23,663.6 | 20,417.3 | 2.1 |
| Carve 0.1 | commonmark-core | 49,732 | 140,649.8 | 127,305.8 | 0.4 | 159,610.1 | 151,504.9 | 0.3 |
| league/commonmark GFM | commonmark-core | 50,332 | 35,030.4 | 33,943.0 | 1.4 | 43,686.1 | 39,919.5 | 1.2 |
| php-collective/djot | commonmark-core | 49,732 | 17,840.1 | 15,778.6 | 2.8 | 21,466.4 | 20,005.1 | 2.3 |
| Carve 0.2 | prose | 31,069 | 4,261.0 | 3,521.1 | 7.3 | 5,076.1 | 4,474.9 | 6.1 |
| Carve 0.1 | prose | 31,069 | 5,870.4 | 5,613.7 | 5.3 | 9,438.0 | 8,783.1 | 3.3 |
| league/commonmark GFM | prose | 31,257 | 7,485.4 | 7,143.7 | 4.2 | 9,647.4 | 9,053.8 | 3.2 |
| php-collective/djot | prose | 31,069 | 4,058.4 | 3,655.0 | 7.7 | 5,294.4 | 5,183.0 | 5.9 |
| Carve 0.2 | lists-tables | 20,332 | 3,546.8 | 3,258.7 | 5.7 | 4,610.1 | 4,246.4 | 4.4 |
| Carve 0.1 | lists-tables | 20,332 | 14,059.4 | 13,448.1 | 1.4 | 18,711.9 | 18,097.6 | 1.1 |
| league/commonmark GFM | lists-tables | 20,513 | 7,775.4 | 7,080.4 | 2.6 | 9,152.6 | 8,608.4 | 2.2 |
| php-collective/djot | lists-tables | 20,420 | 4,175.2 | 4,041.2 | 4.9 | 5,354.0 | 4,925.0 | 3.8 |
| Carve 0.2 | reference-heavy | 20,617 | 2,688.6 | 2,543.5 | 7.7 | 3,661.3 | 3,312.7 | 5.6 |
| Carve 0.1 | reference-heavy | 20,617 | 10,306.4 | 10,053.6 | 2.0 | 13,349.2 | 12,515.1 | 1.5 |
| league/commonmark GFM | reference-heavy | 20,737 | 5,475.9 | 5,163.9 | 3.8 | 6,549.9 | 6,259.0 | 3.2 |
| php-collective/djot | reference-heavy | 20,617 | 3,233.1 | 3,079.4 | 6.4 | 3,738.1 | 3,593.7 | 5.5 |
| Carve 0.2 | 1mb | 1,095,785 | 298,761.2 | 281,303.8 | 3.7 | 449,866.3 | 416,864.0 | 2.4 |
| Carve 0.1 | 1mb | 1,095,785 | 1,853,454.7 | 1,800,198.8 | 0.6 | 2,665,905.1 | 2,608,115.7 | 0.4 |
| league/commonmark GFM | 1mb | 1,105,586 | 526,657.6 | 492,362.8 | 2.1 | 665,840.2 | 641,603.9 | 1.7 |
| php-collective/djot | 1mb | 1,096,577 | 278,341.2 | 249,448.1 | 3.9 | 468,808.3 | 422,588.3 | 2.3 |
### PHP, opcache.jit=tracing

Runtime: PHP 8.5.13, JIT tracing. Load average (1, 5, 15 min) at start 5.07, 4.71, 4.46, at end 3.25, 4.12, 4.27.

| Engine | Document | Bytes | Parse median µs | Parse min µs | Parse MB/s | HTML median µs | HTML min µs | HTML MB/s |
|---|---|--:|--:|--:|--:|--:|--:|--:|
| Carve 0.2 | commonmark-core | 49,732 | 14,212.9 | 12,021.7 | 3.5 | 16,268.1 | 13,449.2 | 3.1 |
| Carve 0.1 | commonmark-core | 49,732 | 113,372.2 | 100,329.6 | 0.4 | 143,828.2 | 125,287.5 | 0.3 |
| league/commonmark GFM | commonmark-core | 50,332 | 35,753.4 | 33,152.5 | 1.4 | 41,389.8 | 38,893.3 | 1.2 |
| php-collective/djot | commonmark-core | 49,732 | 17,375.9 | 16,187.1 | 2.9 | 22,388.4 | 19,595.7 | 2.2 |
| Carve 0.2 | prose | 31,069 | 2,199.6 | 2,107.8 | 14.1 | 2,934.8 | 2,818.0 | 10.6 |
| Carve 0.1 | prose | 31,069 | 4,835.6 | 4,408.2 | 6.4 | 8,875.3 | 8,014.8 | 3.5 |
| league/commonmark GFM | prose | 31,257 | 7,223.3 | 6,705.7 | 4.3 | 8,365.6 | 8,217.5 | 3.7 |
| php-collective/djot | prose | 31,069 | 4,174.5 | 3,984.9 | 7.4 | 5,205.9 | 4,675.8 | 6.0 |
| Carve 0.2 | lists-tables | 20,332 | 2,454.2 | 2,077.9 | 8.3 | 3,231.1 | 2,909.6 | 6.3 |
| Carve 0.1 | lists-tables | 20,332 | 12,253.3 | 11,618.2 | 1.7 | 16,864.7 | 15,904.5 | 1.2 |
| league/commonmark GFM | lists-tables | 20,513 | 7,034.1 | 6,830.2 | 2.9 | 8,382.1 | 8,037.1 | 2.4 |
| php-collective/djot | lists-tables | 20,420 | 4,280.2 | 4,064.6 | 4.8 | 5,345.4 | 5,005.0 | 3.8 |
| Carve 0.2 | reference-heavy | 20,617 | 1,813.6 | 1,606.8 | 11.4 | 2,412.2 | 2,258.0 | 8.5 |
| Carve 0.1 | reference-heavy | 20,617 | 8,295.8 | 7,831.7 | 2.5 | 11,626.5 | 10,866.7 | 1.8 |
| league/commonmark GFM | reference-heavy | 20,737 | 5,492.7 | 5,170.2 | 3.8 | 6,256.1 | 6,040.0 | 3.3 |
| php-collective/djot | reference-heavy | 20,617 | 3,114.0 | 2,978.3 | 6.6 | 4,012.8 | 3,691.5 | 5.1 |
| Carve 0.2 | 1mb | 1,095,785 | 224,554.5 | 214,515.1 | 4.9 | 376,354.4 | 344,254.8 | 2.9 |
| Carve 0.1 | 1mb | 1,095,785 | 1,533,110.5 | 1,475,354.5 | 0.7 | 2,431,583.1 | 2,253,707.4 | 0.5 |
| league/commonmark GFM | 1mb | 1,105,586 | 525,188.8 | 507,791.8 | 2.1 | 662,029.7 | 635,702.5 | 1.7 |
| php-collective/djot | 1mb | 1,096,577 | 284,107.0 | 267,079.4 | 3.9 | 479,807.6 | 471,121.2 | 2.3 |

## Engines

- JavaScript: Carve 0.2 0.2 (next2, dist/index.js), Carve 0.1 0.1.17, markdown-it (token list) 15.0.3, commonmark.js 0.31.2, djot.js 0.3.2, djot.js main (unreleased) main fd0c3af
- Rust: Carve 0.2 0.2 (carve-lang next2), Carve 0.2, no resolve 0.2 (carve-lang next2), Carve 0.1 carve-lang 0.1.14, pulldown-cmark (no tree) 0.13.6, comrak 1.2.0, comrak + extensions 1.2.0, jotdown (no tree) 0.10.0
- PHP, JIT off: Carve 0.2 0.2 (next2, MarkupCarve\Carve\Carve), Carve 0.1 carve-php 0.1.18, league/commonmark GFM 2.10.11, php-collective/djot 0.1.36
- PHP, opcache.jit=tracing: Carve 0.2 0.2 (next2, MarkupCarve\Carve\Carve), Carve 0.1 carve-php 0.1.18, league/commonmark GFM 2.10.11, php-collective/djot 0.1.36
