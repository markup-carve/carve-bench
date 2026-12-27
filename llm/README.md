# Carve and language models

Three questions about Carve as a format that goes into or comes out of a language model:

1. Do tables survive a conversion from HTML to Carve and back?
2. How many tokens does a table cost in each format?
3. Can a model read Carve tables, and write a Carve document?

The tables and questions are [LTEM-STB](https://huggingface.co/datasets/eunbinkim777/ltem-stb) (Kim, Kang and Jung, EMNLP 2026, CC BY 4.0). `fetch.mjs` downloads a pinned revision; the data is not part of this repository. Level L6 is left out because its files hold several tables each.

Measured on 2026-12-27 with carve-js 0.2.3.

## Round trip

1,022 of 1,023 tables come back with the same cells, header cells and spans. The other one, `L4_1815`, has a cell that spans two rows and two columns. Carve has no syntax for that, and the importer reports the loss.

## Tokens

Average per table, for the 593 tables with merged cells:

| Tokenizer | HTML | HTML, no whitespace | Markdown | LTEM | Carve |
|---|---:|---:|---:|---:|---:|
| o200k | 390 | 364 | 230 | 205 | 195 |
| Qwen3 | 418 | 393 | 263 | 235 | 222 |
| Llama 3.2 | 390 | 364 | 231 | 206 | 194 |
| Mistral 7B v0.3 | 465 | 425 | 288 | 255 | 246 |
| DeepSeek V3 | 398 | 372 | 223 | 201 | 194 |
| Gemma 3 | 294 | 268 | 263 | 235 | 227 |

GitHub's Markdown tables cannot merge cells, so they repeat the value in every cell the merged one covers. The HTML keeps its closing tags. Leaving out the optional `</td>`, `</th>` and `</tr>` shrinks the saving from 43% to 17% with Qwen3, from 47% to 19% with Llama 3.2 and from 48% to 21% with DeepSeek V3. With Gemma 3, Carve then needs 3% more tokens than HTML. Prose is not measured here; Carve and Markdown spend about the same on it.

## Reading

256 questions about 64 tables with merged cells, four tables per prompt. An answer counts when it matches the reference after case, commas and spaces are removed.

| Model | HTML | Markdown | LTEM | Carve |
|---|---:|---:|---:|---:|
| Claude Haiku 5.5 | 216 | 214 | 218 | 215 |
| Claude Sonnet 5.6 | 222 | 220 | 221 | 225 |
| gpt-oss:20b | 212 | 206 | 211 | 206 |
| qwen4:35b-a3b | 183 | 194 | 186 | 177 |

The formats are within a few answers of each other for the two Claude models, and that is noise. For gpt-oss they are six answers apart at most, and the same permutation test as below gives p = 0.32 for HTML against Carve.

Qwen has a wider spread, with Carve last and 17 answers behind Markdown. That is not clear evidence either: sixteen questions share one response, and an exact permutation test over the 16 prompts gives p = 0.056 for that gap and more than 0.3 for the gaps to HTML and LTEM. The spread comes from how Qwen phrases its answers, such as `705 units` for `705`. The answers that contain the reference, not as part of a longer number, are 244 with HTML, 243 with Markdown, 244 with LTEM and 245 with Carve. This looser count was added after seeing the answers, and it also accepts a wrong answer that mentions the right value. `score.mjs` prints both.

## Writing

Each prompt asks for a document with twelve constructs, among them a table with a column span and a row span, captions, a footnote and a cross-reference. A document is complete when the rendered HTML has all twelve. The same prompts run with and without the [syntax card](syntax-card.md) of [carve-skill](https://github.com/markup-carve/carve-skill), about 2,300 tokens.

| Model | Without the card | With the card |
|---|---:|---:|
| Claude Haiku 5.5 | 0 of 16 | 15 of 16 |
| Claude Sonnet 5.6 | 13 of 16 | 16 of 16 |
| gpt-oss:20b | 0 of 16 | 5 of 16 |
| qwen4:35b-a3b | 0 of 16 | 13 of 16 |

The card was tuned on the same eight topics with Haiku, so its Haiku score is optimistic. An earlier version did not say that a generated heading id keeps its capitals. With it, Haiku completed 14 documents, Sonnet 16, gpt-oss none and Qwen 11. Eight of the gpt-oss documents linked a lowercase id such as `</#battery-types>`, which does not resolve. One sentence was added to the card, and all four models ran again. One run per version cannot tell a gain of one or two documents from chance.

An answer that reaches the limit of 16,000 output tokens before any text appears counts as incomplete.

- **gpt-oss** has three such answers with the card and one without it. Of the other eight incomplete documents with the card, seven have fewer than three headings and one lacks only the table caption. Three of the seven also lack a working cross-reference.
- **Qwen** has one such answer with the card. One of its other two incomplete documents lacks the column span, the other the column span and the header row.
- **Haiku** misses one table caption.

gpt-oss is `gpt-oss:20b` and Qwen is the stock `qwen4:35b-a3b` model from Ollama. Both ran on one consumer GPU with 24 GB of memory, at temperature 0. The 16 prompts with the card took each of them about 17 minutes.

## Run it

```sh
cd llm
npm ci
node fetch.mjs
node tables.mjs
python3 -m venv .venv && .venv/bin/pip install -r requirements.txt
.venv/bin/python tokens.py
```

For a local model, start any server with an OpenAI-compatible API and give it at least 32k tokens of context:

```sh
node ask.mjs --model NAME --url http://localhost:11434/v1
node score.mjs
```

`ask.mjs` sends 96 prompts and keeps the raw answers in `results/answers/`, so an interrupted run continues and a changed scorer needs no new answers. It does not notice a changed prompt: after an edit to `syntax-card.md`, delete the `write-card-*` answers from the files there first. `score.mjs` skips a model until all its answers are there. `--claude` uses the Claude Code CLI instead of a server.
