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
   (`convert.mjs`, `convert.py`, `convert.php`). Carve runs `importDocument` and `toMarkdown` twice:
   from the published `@markup-carve/carve` and from carve-js `main` at the commit in
   `carve-main.json`, which matches the 0.2.2 tag for this run.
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
| Carve 0.2.2 | **567** (text 583) | **21** (text 21) | **111** (text 122) |
| Carve main (6362bba) | **567** (text 583) | **21** (text 21) | **111** (text 122) |
| Pandoc 3.1.3 (gfm) | 535 (text 571) | 19 (text 19) | 107 (text 121) |
| Turndown 7.2.5 + GFM plugin | 526 (text 572) | 19 (text 19) | 104 (text 116) |
| rehype-remark 10.0.1 + remark-gfm | 562 (text 583) | **21** (text 21) | 55 (text 121) |
| html-to-markdown 4.0.3 (Python) | 516 (text 561) | 20 (text 21) | 91 (text 99) |
| league/html-to-markdown 5.2.4 | 536 (text 581) | **21** (text 21) | 7 (text 113) |
| markdownify 1.2.4 | 494 (text 549) | 18 (text 19) | 1 (text 105) |
| html2text 2025.4.15 | 430 (text 534) | 19 (text 21) | 1 (text 106) |
| node-html-markdown 2.0.0 | 408 (text 553) | 19 (text 21) | 1 (text 100) |
<!-- scores:end -->

Bold marks the best value per column. Both Carve builds ran on 2026-12-15 against the saved inputs from 2026-12-14.
The other converters retain their outputs from that run. A fresh conversion can pick up a
different set of READMEs when the npm dependency graph changes.

## Why Carve misses cases

Carve 0.2.2 and the pinned `main` produced identical Markdown for all 796 inputs.
Compared with 0.2.1, the release fixes three Markdown export bugs
that this benchmark found ([carve-js#6590](https://github.com/markup-carve/carve-js/issues/6590),
[carve-php#7435](https://github.com/markup-carve/carve-php/issues/7435),
[carve-rs#5952](https://github.com/markup-carve/carve-rs/issues/5952)): a loose list written without
its blank lines, a `!` before a link that turned the link into an image, and a thematic break in a
list item written as `- ---`. It also reads cell alignment from any `text-align` declaration
([carve#8195](https://github.com/markup-carve/carve/issues/8195)), where 0.2.1 knew only the
spelling its own renderer writes.

The 16 CommonMark cases 0.2.2 still misses:

- **A list with one item is always tight in Carve** (C2-B-062), so its first paragraph has no
  `<p>`. `<li><p>foo</p><pre>` in a list of one item comes back as `<li>foo<pre>` (11 cases). Most
  other converters write a loose list here, which Carve source cannot express.
- **A tight item with more than one block** is imported as a loose list, as the import spec says
  (C2-M-033), so `<li>a<blockquote>` comes back as `<li><p>a</p><blockquote>` (3 cases).
- **Empty headings** are dropped, and **a link title over several lines** comes back on one line.

Of the 11 READMEs 0.2.2 misses, no other converter passes 10, and Pandoc passes the eleventh.

## Caveats

- One corpus. The READMEs are the documentation of JavaScript packages, mostly generated with the
  same tools; pages from the web or exported from word processors are not covered.
- The renderer decides what Markdown means. A converter that targets another dialect can lose
  cases here that its own renderer would accept.
- Default configurations. Each converter may do better with options tuned for this test.

## Rerun

Needs Node.js, Python 3, PHP with Composer, and Pandoc (3.1.3 for the recorded results).

```sh
npm ci
npm run fetch-carve-main
composer install
python3 -m venv .venv && .venv/bin/pip install -r requirements.txt
npm run convert -- --saved-cases
npm run score
```

Omit `--saved-cases` to rebuild the corpus from the spec files and currently installed READMEs.
`npm run score` alone rescores the committed `results/outputs.json.gz`.
