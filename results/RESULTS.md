# Results

Measured 2026-12-01T00:04:52.584Z to 2026-12-01T00:12:43.088Z on AMD Ryzen 9 PRO 7940HS w/ Radeon 780M Graphics (16 threads), Linux 7.0.0-42-generic. v22.22.2, PHP 8.5.13, rustc 1.97.1 (8bab26f4f 2026-07-14). Harness commit `963a8d92f3ba836200f9096572c87399733ec221`. Engine commits: carve-js `fe4fcdbc5645a54e2c0fb2ddd844841785a532f3`, carve-rs `02ed9b0dd094bc1f9afccc3cf9490abf6150a8bf`, carve-php `73e0cbe6a42e29ecd9f4dc0bbfd5a49cc77a97f2`, carve-js-0.1 `794d96425355a309765c5ca254ee4f19b6bacfca`, carve-rs-0.1 `0a56283f1e745643bc78cdd6fb11ac7344fb88c7`, carve-php-0.1 `540daa81c1afb562cd5980c89f9cddf53bfb4fb8`. Load average at start 3.87, 3.49, 3.26, at end 2.68, 3.11, 3.21.

### Parse plus HTML, normal path

| JavaScript: parse plus HTML, MB/s | commonmark-core | prose | lists-tables | reference-heavy | 1mb |
|---|--:|--:|--:|--:|--:|
| Carve 0.2 | 12.8 | 31.3 | 19.7 | 23.5 | 13.1 |
| Carve 0.1 | 0.6 | 7.4 | 2.2 | 2.3 | 1.1 |
| markdown-it (token list) | 6.9 | 16.5 | 12.4 | 15.2 | 7.9 |
| commonmark.js | 15.7 | 45.2 | 37.1 | 37.9 | 11.2 |
| djot.js | 5.7 | 22.3 | 12.5 | 18.3 | 7.8 |

| Rust: parse plus HTML, MB/s | commonmark-core | prose | lists-tables | reference-heavy | 1mb |
|---|--:|--:|--:|--:|--:|
| Carve 0.2 | 33.4 | 75.6 | 58.8 | 58.0 | 21.0 |
| Carve 0.1 | 7.4 | 33.5 | 29.4 | 8.3 | 2.4 |
| pulldown-cmark (no tree) | 128.4 | 260.9 | 234.0 | 213.1 | 158.2 |
| comrak | 46.8 | 103.6 | 88.9 | 85.6 | 35.5 |
| comrak + extensions | 42.2 | 90.0 | 72.1 | 72.2 | 23.4 |
| jotdown (no tree) | 50.9 | 106.8 | 83.9 | 96.5 | 64.0 |

| PHP, JIT off: parse plus HTML, MB/s | commonmark-core | prose | lists-tables | reference-heavy | 1mb |
|---|--:|--:|--:|--:|--:|
| Carve 0.2 | 1.9 | 6.9 | 4.5 | 6.2 | 2.4 |
| Carve 0.1 | 0.3 | 2.9 | 1.0 | 1.4 | 0.4 |
| league/commonmark GFM | 1.2 | 3.7 | 2.4 | 3.4 | 1.6 |
| php-collective/djot | 2.9 | 5.8 | 4.1 | 5.7 | 3.8 |

| PHP, opcache.jit=tracing: parse plus HTML, MB/s | commonmark-core | prose | lists-tables | reference-heavy | 1mb |
|---|--:|--:|--:|--:|--:|
| Carve 0.2 | 2.9 | 10.2 | 6.2 | 8.3 | 2.9 |
| Carve 0.1 | 0.3 | 3.5 | 1.2 | 1.8 | 0.4 |
| league/commonmark GFM | 1.2 | 3.4 | 2.3 | 3.3 | 1.6 |
| php-collective/djot | 2.8 | 6.2 | 4.1 | 5.4 | 3.8 |

### Parse to tree

| JavaScript: parse to tree, MB/s | commonmark-core | prose | lists-tables | reference-heavy | 1mb |
|---|--:|--:|--:|--:|--:|
| Carve 0.2 | 13.7 | 32.6 | 20.5 | 28.6 | 15.3 |
| Carve 0.1 | 0.6 | 7.7 | 1.6 | 2.5 | 1.2 |
| markdown-it (token list) | 7.5 | 18.2 | 13.0 | 15.5 | 8.5 |
| commonmark.js | 24.8 | 67.3 | 50.8 | 49.4 | 18.8 |
| djot.js | 7.1 | 25.8 | 15.3 | 20.4 | 9.5 |

| Rust: parse to tree, MB/s | commonmark-core | prose | lists-tables | reference-heavy | 1mb |
|---|--:|--:|--:|--:|--:|
| Carve 0.2 | 45.3 | 92.0 | 79.0 | 83.5 | 32.1 |
| Carve 0.2, no resolve | 58.7 | 114.0 | 105.8 | 119.6 | 69.7 |
| Carve 0.1 | 8.5 | 41.9 | 39.0 | 10.6 | 2.9 |
| pulldown-cmark (no tree) | 124.8 | 285.7 | 262.0 | 233.0 | 156.9 |
| comrak | 58.6 | 140.1 | 114.8 | 102.9 | 46.8 |
| comrak + extensions | 56.0 | 127.5 | 93.4 | 97.3 | 31.2 |
| jotdown (no tree) | 54.7 | 123.2 | 91.5 | 118.5 | 70.7 |

| PHP, JIT off: parse to tree, MB/s | commonmark-core | prose | lists-tables | reference-heavy | 1mb |
|---|--:|--:|--:|--:|--:|
| Carve 0.2 | 2.4 | 7.9 | 5.3 | 7.6 | 3.5 |
| Carve 0.1 | 0.4 | 4.8 | 1.3 | 1.9 | 0.6 |
| league/commonmark GFM | 1.4 | 4.5 | 2.8 | 3.7 | 2.1 |
| php-collective/djot | 2.8 | 8.3 | 5.7 | 7.3 | 5.0 |

| PHP, opcache.jit=tracing: parse to tree, MB/s | commonmark-core | prose | lists-tables | reference-heavy | 1mb |
|---|--:|--:|--:|--:|--:|
| Carve 0.2 | 3.1 | 13.2 | 8.2 | 10.2 | 4.9 |
| Carve 0.1 | 0.4 | 5.9 | 1.6 | 2.5 | 0.7 |
| league/commonmark GFM | 1.5 | 4.3 | 2.9 | 3.9 | 2.1 |
| php-collective/djot | 2.8 | 7.8 | 5.3 | 6.8 | 5.1 |

### Carve 0.2 against Carve 0.1 (speed ratio of the medians, above 1x means 0.2 is faster)

| Lane | Measure | commonmark-core | prose | lists-tables | reference-heavy | 1mb |
|---|---|--:|--:|--:|--:|--:|
| JavaScript | parse to tree | 23.49x | 4.22x | 12.84x | 11.68x | 12.37x |
| JavaScript | parse plus HTML | 22.32x | 4.23x | 9.12x | 10.03x | 11.55x |
| Rust | parse to tree | 5.35x | 2.20x | 2.03x | 7.85x | 10.94x |
| Rust | parse plus HTML | 4.52x | 2.26x | 2.00x | 6.96x | 8.64x |
| PHP, JIT off | parse to tree | 6.58x | 1.63x | 4.01x | 4.01x | 6.33x |
| PHP, JIT off | parse plus HTML | 6.53x | 2.36x | 4.48x | 4.33x | 6.52x |
| PHP, opcache.jit=tracing | parse to tree | 7.22x | 2.24x | 5.20x | 4.16x | 7.08x |
| PHP, opcache.jit=tracing | parse plus HTML | 8.34x | 2.93x | 5.39x | 4.67x | 6.87x |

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

Runtime: Node v22.22.2. Load average (1, 5, 15 min) at start 3.87, 3.49, 3.26, at end 4.19, 3.67, 3.35.

| Engine | Document | Bytes | Parse median µs | Parse min µs | Parse MB/s | HTML median µs | HTML min µs | HTML MB/s |
|---|---|--:|--:|--:|--:|--:|--:|--:|
| Carve 0.2 | commonmark-core | 49,732 | 3,620.4 | 3,443.3 | 13.7 | 3,878.3 | 3,602.2 | 12.8 |
| Carve 0.1 | commonmark-core | 49,732 | 85,026.1 | 74,596.4 | 0.6 | 86,552.1 | 69,266.8 | 0.6 |
| markdown-it (token list) | commonmark-core | 50,332 | 6,673.0 | 6,166.2 | 7.5 | 7,324.1 | 7,063.4 | 6.9 |
| commonmark.js | commonmark-core | 50,332 | 2,031.8 | 1,914.6 | 24.8 | 3,197.0 | 3,140.0 | 15.7 |
| djot.js | commonmark-core | 49,732 | 6,962.9 | 6,251.6 | 7.1 | 8,699.4 | 7,687.5 | 5.7 |
| Carve 0.2 | prose | 31,069 | 954.3 | 931.2 | 32.6 | 992.7 | 941.8 | 31.3 |
| Carve 0.1 | prose | 31,069 | 4,024.6 | 3,595.7 | 7.7 | 4,197.3 | 3,957.0 | 7.4 |
| markdown-it (token list) | prose | 31,257 | 1,713.8 | 1,646.9 | 18.2 | 1,893.0 | 1,740.4 | 16.5 |
| commonmark.js | prose | 31,257 | 464.5 | 453.8 | 67.3 | 691.5 | 654.1 | 45.2 |
| djot.js | prose | 31,069 | 1,206.4 | 1,165.8 | 25.8 | 1,393.0 | 1,284.4 | 22.3 |
| Carve 0.2 | lists-tables | 20,332 | 990.3 | 902.9 | 20.5 | 1,032.2 | 1,015.6 | 19.7 |
| Carve 0.1 | lists-tables | 20,332 | 12,712.9 | 11,468.2 | 1.6 | 9,409.7 | 7,753.8 | 2.2 |
| markdown-it (token list) | lists-tables | 20,513 | 1,577.0 | 1,469.1 | 13.0 | 1,659.8 | 1,587.5 | 12.4 |
| commonmark.js | lists-tables | 20,513 | 403.5 | 382.8 | 50.8 | 553.6 | 548.3 | 37.1 |
| djot.js | lists-tables | 20,420 | 1,331.1 | 1,291.6 | 15.3 | 1,629.2 | 1,518.8 | 12.5 |
| Carve 0.2 | reference-heavy | 20,617 | 720.2 | 701.0 | 28.6 | 878.5 | 839.6 | 23.5 |
| Carve 0.1 | reference-heavy | 20,617 | 8,411.5 | 7,811.8 | 2.5 | 8,809.6 | 7,837.8 | 2.3 |
| markdown-it (token list) | reference-heavy | 20,737 | 1,334.7 | 1,294.8 | 15.5 | 1,361.7 | 1,321.0 | 15.2 |
| commonmark.js | reference-heavy | 20,737 | 419.9 | 390.7 | 49.4 | 546.8 | 513.0 | 37.9 |
| djot.js | reference-heavy | 20,617 | 1,012.6 | 869.6 | 20.4 | 1,124.3 | 1,060.2 | 18.3 |
| Carve 0.2 | 1mb | 1,095,785 | 71,789.4 | 69,419.2 | 15.3 | 83,359.8 | 80,344.3 | 13.1 |
| Carve 0.1 | 1mb | 1,095,785 | 888,204.9 | 866,298.3 | 1.2 | 962,926.7 | 922,136.5 | 1.1 |
| markdown-it (token list) | 1mb | 1,105,586 | 130,628.9 | 124,430.4 | 8.5 | 140,771.5 | 134,224.2 | 7.9 |
| commonmark.js | 1mb | 1,105,586 | 58,661.6 | 57,142.2 | 18.8 | 98,538.3 | 96,772.3 | 11.2 |
| djot.js | 1mb | 1,096,577 | 115,262.9 | 110,854.5 | 9.5 | 140,661.8 | 124,174.8 | 7.8 |
### Rust

Runtime: rustc 1.97.1 (8bab26f4f 2026-07-14). Load average (1, 5, 15 min) at start 4.19, 3.67, 3.35, at end 3.15, 3.44, 3.3.

| Engine | Document | Bytes | Parse median µs | Parse min µs | Parse MB/s | HTML median µs | HTML min µs | HTML MB/s |
|---|---|--:|--:|--:|--:|--:|--:|--:|
| Carve 0.2 | commonmark-core | 49,732 | 1,097.9 | 1,073.4 | 45.3 | 1,489.2 | 1,410.0 | 33.4 |
| Carve 0.2, no resolve | commonmark-core | 49,732 | 847.7 | 800.8 | 58.7 | 1,518.7 | 1,379.4 | 32.7 |
| Carve 0.1 | commonmark-core | 49,732 | 5,873.6 | 5,050.8 | 8.5 | 6,734.3 | 6,124.2 | 7.4 |
| pulldown-cmark (no tree) | commonmark-core | 50,332 | 403.2 | 374.1 | 124.8 | 392.0 | 376.4 | 128.4 |
| comrak | commonmark-core | 50,332 | 859.2 | 789.1 | 58.6 | 1,075.4 | 948.1 | 46.8 |
| comrak + extensions | commonmark-core | 50,332 | 899.5 | 868.1 | 56.0 | 1,193.6 | 1,054.3 | 42.2 |
| jotdown (no tree) | commonmark-core | 49,732 | 908.9 | 880.2 | 54.7 | 977.4 | 934.0 | 50.9 |
| Carve 0.2 | prose | 31,069 | 337.6 | 311.4 | 92.0 | 410.9 | 386.0 | 75.6 |
| Carve 0.2, no resolve | prose | 31,069 | 272.6 | 252.0 | 114.0 | 399.3 | 380.5 | 77.8 |
| Carve 0.1 | prose | 31,069 | 741.9 | 688.8 | 41.9 | 926.7 | 859.3 | 33.5 |
| pulldown-cmark (no tree) | prose | 31,257 | 109.4 | 102.5 | 285.7 | 119.8 | 112.0 | 260.9 |
| comrak | prose | 31,257 | 223.2 | 214.2 | 140.1 | 301.6 | 273.9 | 103.6 |
| comrak + extensions | prose | 31,257 | 245.1 | 230.4 | 127.5 | 347.4 | 326.2 | 90.0 |
| jotdown (no tree) | prose | 31,069 | 252.2 | 237.9 | 123.2 | 291.0 | 273.3 | 106.8 |
| Carve 0.2 | lists-tables | 20,332 | 257.2 | 244.3 | 79.0 | 345.7 | 317.7 | 58.8 |
| Carve 0.2, no resolve | lists-tables | 20,332 | 192.2 | 189.2 | 105.8 | 361.8 | 326.3 | 56.2 |
| Carve 0.1 | lists-tables | 20,332 | 522.0 | 507.7 | 39.0 | 692.1 | 666.9 | 29.4 |
| pulldown-cmark (no tree) | lists-tables | 20,513 | 78.3 | 73.9 | 262.0 | 87.7 | 84.2 | 234.0 |
| comrak | lists-tables | 20,513 | 178.8 | 170.1 | 114.8 | 230.8 | 216.7 | 88.9 |
| comrak + extensions | lists-tables | 20,513 | 219.5 | 209.8 | 93.4 | 284.3 | 265.1 | 72.1 |
| jotdown (no tree) | lists-tables | 20,420 | 223.1 | 214.3 | 91.5 | 243.3 | 236.5 | 83.9 |
| Carve 0.2 | reference-heavy | 20,617 | 246.9 | 237.6 | 83.5 | 355.3 | 342.8 | 58.0 |
| Carve 0.2, no resolve | reference-heavy | 20,617 | 172.4 | 168.9 | 119.6 | 366.0 | 342.0 | 56.3 |
| Carve 0.1 | reference-heavy | 20,617 | 1,939.1 | 1,893.3 | 10.6 | 2,472.6 | 2,377.0 | 8.3 |
| pulldown-cmark (no tree) | reference-heavy | 20,737 | 89.0 | 86.1 | 233.0 | 97.3 | 95.1 | 213.1 |
| comrak | reference-heavy | 20,737 | 201.6 | 196.6 | 102.9 | 242.2 | 225.8 | 85.6 |
| comrak + extensions | reference-heavy | 20,737 | 213.2 | 201.5 | 97.3 | 287.4 | 255.7 | 72.2 |
| jotdown (no tree) | reference-heavy | 20,617 | 174.0 | 169.9 | 118.5 | 213.7 | 211.6 | 96.5 |
| Carve 0.2 | 1mb | 1,095,785 | 34,130.3 | 31,660.5 | 32.1 | 52,291.0 | 45,892.4 | 21.0 |
| Carve 0.2, no resolve | 1mb | 1,095,785 | 15,723.9 | 15,303.5 | 69.7 | 50,972.4 | 44,076.2 | 21.5 |
| Carve 0.1 | 1mb | 1,095,785 | 373,407.5 | 332,435.1 | 2.9 | 451,946.2 | 436,154.2 | 2.4 |
| pulldown-cmark (no tree) | 1mb | 1,105,586 | 7,048.4 | 6,209.7 | 156.9 | 6,987.4 | 6,781.2 | 158.2 |
| comrak | 1mb | 1,105,586 | 23,618.9 | 20,389.6 | 46.8 | 31,116.3 | 29,002.0 | 35.5 |
| comrak + extensions | 1mb | 1,105,586 | 35,483.5 | 31,704.2 | 31.2 | 47,164.5 | 38,452.0 | 23.4 |
| jotdown (no tree) | 1mb | 1,096,577 | 15,504.4 | 14,668.4 | 70.7 | 17,136.7 | 16,371.5 | 64.0 |
### PHP, JIT off

Runtime: PHP 8.5.13, JIT off. Load average (1, 5, 15 min) at start 3.15, 3.44, 3.3, at end 2.66, 3.29, 3.27.

| Engine | Document | Bytes | Parse median µs | Parse min µs | Parse MB/s | HTML median µs | HTML min µs | HTML MB/s |
|---|---|--:|--:|--:|--:|--:|--:|--:|
| Carve 0.2 | commonmark-core | 49,732 | 20,837.2 | 17,327.5 | 2.4 | 26,260.1 | 21,597.4 | 1.9 |
| Carve 0.1 | commonmark-core | 49,732 | 137,163.0 | 129,589.7 | 0.4 | 171,573.3 | 156,072.1 | 0.3 |
| league/commonmark GFM | commonmark-core | 50,332 | 35,366.5 | 32,963.6 | 1.4 | 41,186.8 | 39,709.1 | 1.2 |
| php-collective/djot | commonmark-core | 49,732 | 17,718.4 | 14,477.1 | 2.8 | 17,389.4 | 15,422.2 | 2.9 |
| Carve 0.2 | prose | 31,069 | 3,937.6 | 3,505.4 | 7.9 | 4,534.9 | 4,393.6 | 6.9 |
| Carve 0.1 | prose | 31,069 | 6,422.1 | 5,811.7 | 4.8 | 10,723.2 | 10,318.3 | 2.9 |
| league/commonmark GFM | prose | 31,257 | 6,978.6 | 6,643.5 | 4.5 | 8,453.3 | 7,977.4 | 3.7 |
| php-collective/djot | prose | 31,069 | 3,757.5 | 3,444.3 | 8.3 | 5,348.0 | 4,722.9 | 5.8 |
| Carve 0.2 | lists-tables | 20,332 | 3,859.6 | 3,292.3 | 5.3 | 4,524.9 | 4,053.5 | 4.5 |
| Carve 0.1 | lists-tables | 20,332 | 15,481.3 | 14,658.2 | 1.3 | 20,262.4 | 19,092.0 | 1.0 |
| league/commonmark GFM | lists-tables | 20,513 | 7,316.8 | 6,788.3 | 2.8 | 8,706.9 | 8,123.5 | 2.4 |
| php-collective/djot | lists-tables | 20,420 | 3,613.7 | 3,492.4 | 5.7 | 5,012.8 | 4,726.9 | 4.1 |
| Carve 0.2 | reference-heavy | 20,617 | 2,703.5 | 2,438.5 | 7.6 | 3,322.4 | 3,288.4 | 6.2 |
| Carve 0.1 | reference-heavy | 20,617 | 10,847.2 | 10,551.0 | 1.9 | 14,389.2 | 13,173.4 | 1.4 |
| league/commonmark GFM | reference-heavy | 20,737 | 5,575.7 | 5,146.5 | 3.7 | 6,147.7 | 5,884.3 | 3.4 |
| php-collective/djot | reference-heavy | 20,617 | 2,806.5 | 2,555.9 | 7.3 | 3,605.8 | 3,142.6 | 5.7 |
| Carve 0.2 | 1mb | 1,095,785 | 309,045.6 | 286,047.9 | 3.5 | 462,539.3 | 427,655.3 | 2.4 |
| Carve 0.1 | 1mb | 1,095,785 | 1,956,497.1 | 1,859,639.8 | 0.6 | 3,015,125.8 | 2,839,269.0 | 0.4 |
| league/commonmark GFM | 1mb | 1,105,586 | 522,318.3 | 496,783.1 | 2.1 | 678,746.6 | 652,092.2 | 1.6 |
| php-collective/djot | 1mb | 1,096,577 | 220,069.3 | 194,301.0 | 5.0 | 291,963.6 | 271,220.2 | 3.8 |
### PHP, opcache.jit=tracing

Runtime: PHP 8.5.13, JIT tracing. Load average (1, 5, 15 min) at start 2.66, 3.29, 3.27, at end 2.68, 3.11, 3.21.

| Engine | Document | Bytes | Parse median µs | Parse min µs | Parse MB/s | HTML median µs | HTML min µs | HTML MB/s |
|---|---|--:|--:|--:|--:|--:|--:|--:|
| Carve 0.2 | commonmark-core | 49,732 | 16,129.3 | 12,137.4 | 3.1 | 17,291.4 | 13,445.2 | 2.9 |
| Carve 0.1 | commonmark-core | 49,732 | 116,479.0 | 103,876.5 | 0.4 | 144,221.8 | 138,448.7 | 0.3 |
| league/commonmark GFM | commonmark-core | 50,332 | 34,488.7 | 32,650.0 | 1.5 | 41,833.9 | 38,430.2 | 1.2 |
| php-collective/djot | commonmark-core | 49,732 | 17,709.0 | 16,276.1 | 2.8 | 18,076.2 | 16,797.5 | 2.8 |
| Carve 0.2 | prose | 31,069 | 2,345.9 | 2,094.8 | 13.2 | 3,046.7 | 2,615.3 | 10.2 |
| Carve 0.1 | prose | 31,069 | 5,263.3 | 4,967.4 | 5.9 | 8,912.3 | 8,749.0 | 3.5 |
| league/commonmark GFM | prose | 31,257 | 7,336.1 | 6,768.9 | 4.3 | 9,325.5 | 8,405.3 | 3.4 |
| php-collective/djot | prose | 31,069 | 3,964.3 | 3,885.7 | 7.8 | 5,014.0 | 4,681.0 | 6.2 |
| Carve 0.2 | lists-tables | 20,332 | 2,490.6 | 2,202.7 | 8.2 | 3,259.0 | 2,868.5 | 6.2 |
| Carve 0.1 | lists-tables | 20,332 | 12,952.8 | 12,562.7 | 1.6 | 17,574.1 | 17,180.7 | 1.2 |
| league/commonmark GFM | lists-tables | 20,513 | 7,110.9 | 6,721.0 | 2.9 | 8,798.9 | 8,287.9 | 2.3 |
| php-collective/djot | lists-tables | 20,420 | 3,887.2 | 3,352.8 | 5.3 | 4,987.0 | 4,337.1 | 4.1 |
| Carve 0.2 | reference-heavy | 20,617 | 2,014.0 | 1,789.5 | 10.2 | 2,496.8 | 2,163.7 | 8.3 |
| Carve 0.1 | reference-heavy | 20,617 | 8,373.6 | 8,177.8 | 2.5 | 11,671.8 | 11,037.3 | 1.8 |
| league/commonmark GFM | reference-heavy | 20,737 | 5,380.2 | 5,303.5 | 3.9 | 6,273.4 | 6,024.3 | 3.3 |
| php-collective/djot | reference-heavy | 20,617 | 3,026.3 | 2,719.7 | 6.8 | 3,806.6 | 3,542.1 | 5.4 |
| Carve 0.2 | 1mb | 1,095,785 | 224,870.9 | 218,178.0 | 4.9 | 380,120.3 | 327,961.6 | 2.9 |
| Carve 0.1 | 1mb | 1,095,785 | 1,592,629.6 | 1,497,945.5 | 0.7 | 2,611,216.8 | 2,520,980.1 | 0.4 |
| league/commonmark GFM | 1mb | 1,105,586 | 528,722.4 | 502,975.5 | 2.1 | 678,976.8 | 645,267.5 | 1.6 |
| php-collective/djot | 1mb | 1,096,577 | 215,882.8 | 205,797.8 | 5.1 | 288,465.0 | 268,862.8 | 3.8 |

## Engines

- JavaScript: Carve 0.2 0.2 (next2, dist/index.js), Carve 0.1 0.1.17, markdown-it (token list) 15.0.0, commonmark.js 0.31.2, djot.js 0.3.2
- Rust: Carve 0.2 0.2 (carve-lang next2), Carve 0.2, no resolve 0.2 (carve-lang next2), Carve 0.1 carve-lang 0.1.14, pulldown-cmark (no tree) 0.13.4, comrak 0.54.0, comrak + extensions 0.54.0, jotdown (no tree) 0.10.0
- PHP, JIT off: Carve 0.2 0.2 (next2, MarkupCarve\Carve\Carve), Carve 0.1 carve-php 0.1.18, league/commonmark GFM 2.10.7, php-collective/djot dev-master
- PHP, opcache.jit=tracing: Carve 0.2 0.2 (next2, MarkupCarve\Carve\Carve), Carve 0.1 carve-php 0.1.18, league/commonmark GFM 2.10.7, php-collective/djot dev-master
