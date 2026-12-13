# HTML to Markdown: what survives the conversion

Carve converts HTML to Markdown in two steps: `carve import --from html`, then `carve render --to markdown`.
This benchmark compares that route with eight common HTML to Markdown converters. It measures how
much of the HTML each one keeps, not speed.

## Method

1. **Cases.** The HTML of the [CommonMark 0.31.2](https://spec.commonmark.org/0.31.2/) examples, of
   the GFM extension examples of [cmark-gfm](https://github.com/github/cmark-gfm/blob/7fe8904ee31fa24b772ae565c4908b1394850de6/test/spec.txt),
   and of the READMEs of the npm packages pinned here (larger than 3 KB, rendered with markdown-it).
   Both spec files are pinned by commit and hash.
2. **Convert.** Every converter turns each case into Markdown, in its default GFM-like setup
   (`convert.mjs`, `convert.py`, `convert.php`). Carve runs `importDocument` and `toMarkdown` of
   `@markup-carve/carve`.
3. **Score.** The Markdown is rendered with markdown-it, a current CommonMark renderer with GFM
   tables and strikethrough, and compared with the input HTML (`score.mjs`):
   - **Structure** counts a case when the elements, their order and the attributes Markdown can
     express (`href`, `src`, `alt`, `title`, `start`, alignment, code language) all match. Layout
     whitespace and spellings of one element (`<b>` and `<strong>`) do not count.
   - **Text** counts a case when the visible text matches, ignoring whitespace.

Spec examples about raw HTML, and examples whose HTML uses elements Markdown has no syntax for, are
left out: raw HTML passes through Markdown unchanged, so they measure nothing.

## Results

<!-- scores:start -->
| Converter | CommonMark spec (583) | GFM extensions (21) | READMEs (122) |
|---|--:|--:|--:|
| Carve 0.2.1 | 560 (text 582) | **21** (text 21) | **108** (text 122) |
| Pandoc 3.1.3 (gfm) | 539 (text 571) | 19 (text 19) | 107 (text 121) |
| Turndown 7.2.5 + GFM plugin | 529 (text 572) | 19 (text 19) | 104 (text 116) |
| rehype-remark 10.0.1 + remark-gfm | **565** (text 583) | **21** (text 21) | 55 (text 121) |
| html-to-markdown 4.0.3 (Python) | 516 (text 561) | 20 (text 21) | 91 (text 99) |
| league/html-to-markdown 5.2.4 | 536 (text 581) | **21** (text 21) | 7 (text 113) |
| markdownify 1.2.4 | 497 (text 549) | 18 (text 19) | 1 (text 105) |
| html2text 2025.4.15 | 433 (text 534) | 19 (text 21) | 1 (text 106) |
| node-html-markdown 2.0.0 | 411 (text 553) | 19 (text 21) | 1 (text 100) |
<!-- scores:end -->

Bold marks the best value per column. All converters ran on 2026-12-13.

## Why Carve misses cases

On the CommonMark spec, rehype-remark leads by five. Carve's own misses come from its Markdown
export, not its HTML import: the Carve source it imports is right in each of these cases. Found with
this benchmark and reported in [carve-js#6590](https://github.com/markup-carve/carve-js/issues/6590),
[carve-php#7435](https://github.com/markup-carve/carve-php/issues/7435) and
[carve-rs#5952](https://github.com/markup-carve/carve-rs/issues/5952):

- **Loose list items.** A list item that holds a paragraph and another block is written without the
  blank line that keeps it loose, so `<li><p>foo</p><pre>` comes back as `<li>foo<pre>` (14 cases).
- **A literal `!` before a link** is not escaped, so the text and the link become an image.
- **A thematic break in a list item** is written as `- ---`, which reads as a break after the list.

The other misses are shared by most converters: code spans with spaces at an edge, links over two
lines, empty elements, and tables that Markdown cannot express (no header row, header cells in the
body).

Carve also keeps table alignment only from `align="right"` and the renderer spelling
`style="text-align: right;"`; a different style spelling stays an attribute that Markdown drops
([carve#8195](https://github.com/markup-carve/carve/issues/8195)).

## Caveats

- One corpus. The READMEs are the documentation of JavaScript packages, mostly generated with the
  same tools; pages from the web or exported from word processors are not covered.
- The renderer decides what Markdown means. A converter that targets another dialect can lose
  cases here that its own renderer would accept.
- Default configurations. Each converter may do better with options tuned for this test.

## Rerun

Needs Node.js, Python 3, PHP with Composer, and Pandoc.

```sh
npm ci
composer install
python3 -m venv .venv && .venv/bin/pip install -r requirements.txt
npm run convert
npm run score
```

`npm run score` alone rescores the committed `results/outputs.json.gz`.
