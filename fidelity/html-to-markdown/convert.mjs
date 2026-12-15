// Runs every converter over the cases and writes their Markdown to results/outputs.json.gz.
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { createRequire } from 'node:module';
import { importDocument } from '@markup-carve/carve/import';
import { toMarkdown } from '@markup-carve/carve/export';
import { NodeHtmlMarkdown } from 'node-html-markdown';
import { unified } from 'unified';
import rehypeParse from 'rehype-parse';
import rehypeRemark from 'rehype-remark';
import remarkGfm from 'remark-gfm';
import remarkStringify from 'remark-stringify';
import { cases as loadCases } from './corpus.mjs';
import { savedCases } from './saved-cases.mjs';

// The pinned carve-js main, built by fetch-carve-main.mjs.
const main = JSON.parse(readFileSync('carve-main.json', 'utf8'));
const built = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: '../../.engines/carve-js-main', encoding: 'utf8' }).trim();
if (built !== main.commit) throw new Error(`.engines/carve-js-main is at ${built}, not the pin; run npm run fetch-carve-main`);
const engine = '../../.engines/carve-js-main/dist';
const mainImport = await import(`${engine}/import.js`);
const mainExport = await import(`${engine}/export.js`);

const require = createRequire(import.meta.url);
const TurndownService = require('turndown');
const { gfm } = require('turndown-plugin-gfm');

const cases = process.argv.includes('--saved-cases')
    ? savedCases(readFileSync('results/outputs.json.gz'))
    : await loadCases();
mkdirSync('corpus', { recursive: true });
writeFileSync('corpus/cases.json', JSON.stringify(cases));
const version = (name) => JSON.parse(readFileSync(`node_modules/${name}/package.json`, 'utf8')).version;
const each = (convert) => cases.map(({ html }) => {
    try {
        return convert(html);
    } catch (error) {
        return `ERROR ${error.message}`;
    }
});

const turndown = new TurndownService({ headingStyle: 'atx', codeBlockStyle: 'fenced', bulletListMarker: '-' });
turndown.use(gfm);
const remark = unified().use(rehypeParse, { fragment: true }).use(rehypeRemark).use(remarkGfm).use(remarkStringify);
const pandoc = execFileSync('pandoc', ['--version']).toString().split('\n')[0].replace('pandoc ', '');

const outputs = {
    [`Carve ${version('@markup-carve/carve')}`]: each((html) => toMarkdown(importDocument(html, { from: 'html' }).tree).output),
    [`Carve main (${main.commit.slice(0, 7)})`]: each((html) => mainExport.toMarkdown(mainImport.importDocument(html, { from: 'html' }).tree).output),
    [`Turndown ${version('turndown')} + GFM plugin`]: each((html) => turndown.turndown(html)),
    [`rehype-remark ${version('rehype-remark')} + remark-gfm`]: each((html) => String(remark.processSync(html))),
    [`node-html-markdown ${version('node-html-markdown')}`]: each((html) => NodeHtmlMarkdown.translate(html)),
    [`Pandoc ${pandoc} (gfm)`]: each((html) => execFileSync('pandoc', ['-f', 'html', '-t', 'gfm', '--wrap=none'], { input: html }).toString()),
};
Object.assign(outputs, JSON.parse(execFileSync('.venv/bin/python', ['convert.py'], { maxBuffer: 1 << 30 })));
Object.assign(outputs, JSON.parse(execFileSync('php', ['convert.php'], { maxBuffer: 1 << 30 })));
writeFileSync('results/outputs.json.gz', gzipSync(JSON.stringify({ cases, outputs })));
console.log(`${cases.length} cases, ${Object.keys(outputs).length} converters`);
