// Renders each converter's Markdown with a CommonMark renderer and compares the result with the
// input HTML. Writes results/scores.json and the table in README.md.
import { readFileSync, writeFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { unified } from 'unified';
import rehypeParse from 'rehype-parse';
import { toHtml } from 'hast-util-to-html';
import { markdownIt } from './corpus.mjs';

const { cases, outputs } = JSON.parse(gunzipSync(readFileSync('results/outputs.json.gz')));
const BLOCKS = new Set(['p', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'ul', 'ol', 'li', 'blockquote', 'pre', 'table', 'thead', 'tbody', 'tr', 'th', 'td', 'hr', 'div']);
const MARKDOWN = new Set([...BLOCKS, 'code', 'br', 'em', 'strong', 'del', 's', 'a', 'img', 'input'].filter((tag) => tag !== 'div'));
const KEPT = new Set(['href', 'src', 'alt', 'title', 'start', 'align', 'checked']);
const RENAMED = { s: 'del', b: 'strong', i: 'em' };
const tree = (html) => unified().use(rehypeParse, { fragment: true }).parse(html);

function url(value) {
    try {
        return encodeURI(decodeURI(String(value)));
    } catch {
        return value;
    }
}

/** The HTML with what Markdown cannot choose removed: attributes it has no syntax for, layout whitespace, spellings of one element. */
function normal(node, inPre) {
    if (node.type === 'text') {
        if (!inPre) node.value = node.value.replace(/[ \t\r\n]+/g, ' ');
        return node;
    }
    if (!node.children) return node.type === 'comment' ? null : node;
    if (node.type === 'element') {
        const from = node.properties;
        const align = String(from.style ?? '').match(/text-align:\s*(\w+)/);
        const kept = {};
        if (align) kept.align = align[1];
        for (const [key, value] of Object.entries(from)) {
            if (KEPT.has(key) && value !== false && value !== '') kept[key] = key === 'href' || key === 'src' ? url(value) : value;
        }
        const language = (from.className ?? []).find((name) => name.startsWith('language-'));
        if (language) kept.className = [language];
        node.properties = kept;
        node.tagName = RENAMED[node.tagName] ?? node.tagName;
    }
    // Spaces inside a code span are content, as in a code block.
    const pre = inPre || node.tagName === 'pre' || node.tagName === 'code';
    let children = node.children.map((child) => normal(child, pre)).filter(Boolean);
    if (!pre && (node.type === 'root' || BLOCKS.has(node.tagName))) {
        const edge = (sibling) => !sibling || BLOCKS.has(sibling.tagName) || sibling.tagName === 'br';
        children = children.filter((child, at) => {
            if (child.type !== 'text') return true;
            if (edge(children[at - 1])) child.value = child.value.replace(/^ /, '');
            if (edge(children[at + 1])) child.value = child.value.replace(/ $/, '');
            return child.value !== '';
        });
    }
    if (node.type === 'root') {
        // Inline content at the top level is a paragraph once it is written as Markdown.
        const grouped = [];
        let run = null;
        for (const child of children) {
            if (child.type === 'element' && BLOCKS.has(child.tagName)) {
                run = null;
                grouped.push(child);
            } else {
                if (!run) grouped.push(run = { type: 'element', tagName: 'p', properties: {}, children: [] });
                run.children.push(child);
            }
        }
        children = grouped;
    }
    node.children = children;
    return node;
}

const structure = (html) => toHtml(normal(tree(html), false));
const text = (html) => {
    let out = '';
    const walk = (node) => {
        if (node.type === 'text') out += node.value;
        (node.children ?? []).forEach(walk);
    };
    walk(tree(html));
    return out.replace(/\s+/g, '');
};
const tags = (html) => {
    const found = new Set();
    const walk = (node) => {
        if (node.type === 'element') found.add(node.tagName);
        (node.children ?? []).forEach(walk);
    };
    walk(tree(html));
    return found;
};

// Raw HTML passes through Markdown unchanged, so the spec examples about it measure nothing here.
const counted = cases.map((c) => c.set === 'readmes' || (!/HTML/.test(c.section) && [...tags(c.html)].every((tag) => MARKDOWN.has(tag))));
const wanted = cases.map((c) => structure(c.html));
const wantedText = cases.map((c) => text(c.html));
const SETS = { commonmark: 'CommonMark spec', gfm: 'GFM extensions', readmes: 'READMEs' };
const scores = {};
for (const [converter, markdown] of Object.entries(outputs)) {
    const rendered = markdown.map((md) => (md.startsWith('ERROR ') ? '' : markdownIt.render(md)));
    const score = { sets: {}, misses: [] };
    for (const set of Object.keys(SETS)) score.sets[set] = { structure: 0, text: 0, cases: 0 };
    cases.forEach((c, at) => {
        if (!counted[at]) return;
        const entry = score.sets[c.set];
        entry.cases++;
        if (structure(rendered[at]) === wanted[at]) entry.structure++;
        else score.misses.push(c.id);
        if (text(rendered[at]) === wantedText[at]) entry.text++;
    });
    scores[converter] = score;
}
writeFileSync('results/scores.json', `${JSON.stringify(scores, null, 1)}\n`);

const total = (name) => Object.values(scores[name].sets).reduce((sum, set) => sum + set.structure, 0);
const order = Object.keys(scores).sort((a, b) => total(b) - total(a));
const first = scores[order[0]].sets;
const lines = [
    `| Converter | ${Object.entries(SETS).map(([set, label]) => `${label} (${first[set].cases})`).join(' | ')} |`,
    `|---|${Object.keys(SETS).map(() => '--:').join('|')}|`,
    ...order.map((name) => `| ${name} | ${Object.keys(SETS).map((set) => {
        const best = Math.max(...order.map((other) => scores[other].sets[set].structure));
        const { structure: value, text: kept } = scores[name].sets[set];
        return `${value === best ? `**${value}**` : value} (text ${kept})`;
    }).join(' | ')} |`),
];
const readme = readFileSync('README.md', 'utf8');
writeFileSync('README.md', readme.replace(/(<!-- scores:start -->)[\s\S]*?(<!-- scores:end -->)/, `$1\n${lines.join('\n')}\n$2`));
console.log(lines.join('\n'));
