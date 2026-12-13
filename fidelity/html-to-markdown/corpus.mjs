// Builds the test cases: the HTML of the CommonMark and GFM spec examples and of the READMEs of the
// pinned dependencies, each as the HTML a current CommonMark renderer gives.
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import MarkdownIt from 'markdown-it';

const SOURCES = {
    'commonmark-0.31.2.json': ['https://spec.commonmark.org/0.31.2/spec.json', 'd431b29d97b6f73e69d547109cf5081578fac931e72afe95639ebe766c1b2a20'],
    'gfm-spec.txt': ['https://raw.githubusercontent.com/github/cmark-gfm/7fe8904ee31fa24b772ae565c4908b1394850de6/test/spec.txt', '7d8e5814befec287ac116786d81ff14e0adc9b13295b4494649e995408fd871c'],
};

async function source(name) {
    const path = `corpus/${name}`;
    if (!existsSync(path)) {
        mkdirSync('corpus', { recursive: true });
        writeFileSync(path, Buffer.from(await (await fetch(SOURCES[name][0])).arrayBuffer()));
    }
    const bytes = readFileSync(path);
    if (createHash('sha256').update(bytes).digest('hex') !== SOURCES[name][1]) throw new Error(`${path} does not match its pinned hash`);
    return bytes.toString('utf8');
}

export const markdownIt = new MarkdownIt({ html: true });

export async function cases() {
    const out = [];
    for (const example of JSON.parse(await source('commonmark-0.31.2.json'))) {
        out.push({ id: `commonmark-${example.example}`, set: 'commonmark', section: example.section, html: example.html });
    }
    let section = '';
    const pattern = /^(#+ .*)$|^`{32} example ?([^\n]*)\n([\s\S]*?)^\.\n([\s\S]*?)^`{32}$/gm;
    for (const match of (await source('gfm-spec.txt')).matchAll(pattern)) {
        if (match[1]) section = match[1].replace(/^#+ /, '');
        // Only the examples of the GFM extensions; the rest repeat the CommonMark spec.
        else if (match[2].trim() && !match[2].includes('disabled')) out.push({ id: `gfm-${out.length}`, set: 'gfm', section, html: match[4].replaceAll('→', '\t') });
    }
    const seen = new Set();
    const readmes = execFileSync('find', ['node_modules', '-iname', 'readme.md', '-size', '+3k']).toString().trim().split('\n').sort();
    for (const path of readmes) {
        const text = readFileSync(path, 'utf8');
        if (seen.has(text)) continue;
        seen.add(text);
        out.push({ id: path, set: 'readmes', section: '', html: markdownIt.render(text) });
    }
    return out;
}
