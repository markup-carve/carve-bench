// Renders each converter's Markdown with a CommonMark renderer and compares the result with the
// input HTML. Writes results/scores.json and the table in README.md.
import { readFileSync, writeFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { markdownIt } from './corpus.mjs';
import { MARKDOWN, structure, tags, text } from './structure.mjs';

const { cases, outputs } = JSON.parse(gunzipSync(readFileSync('results/outputs.json.gz')));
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
