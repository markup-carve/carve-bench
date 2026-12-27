// Reduces HTML to the structure Markdown can carry, so that two spellings of it compare equal.
import { unified } from 'unified';
import rehypeParse from 'rehype-parse';
import { toHtml } from 'hast-util-to-html';

const BLOCKS = new Set(['p', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'ul', 'ol', 'li', 'blockquote', 'pre', 'table', 'thead', 'tbody', 'tr', 'th', 'td', 'hr', 'div']);
export const MARKDOWN = new Set([...BLOCKS, 'code', 'br', 'em', 'strong', 'del', 's', 'a', 'img', 'input'].filter((tag) => tag !== 'div'));
const KEPT = new Set(['href', 'src', 'alt', 'title', 'start', 'align', 'checked']);
const RENAMED = { s: 'del', b: 'strong', i: 'em' };
const tree = (html) => unified().use(rehypeParse, { fragment: true }).parse(html);

/** One spelling per URL. An escaped percent sign or reserved character stays escaped, because it names another path. */
export function url(value) {
    try {
        return encodeURI(decodeURI(String(value).replaceAll('%25', '%2525')))
            .replace(/%25([0-9a-f]{2})/gi, (_, hex) => `%${hex.toUpperCase()}`);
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
        node.properties = Object.fromEntries(Object.entries(kept).sort(([a], [b]) => (a < b ? -1 : 1)));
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

export const structure = (html) => toHtml(normal(tree(html), false));
export const text = (html) => {
    let out = '';
    const walk = (node) => {
        if (node.type === 'text') out += node.value;
        (node.children ?? []).forEach(walk);
    };
    walk(tree(html));
    return out.replace(/\s+/g, '');
};
export const tags = (html) => {
    const found = new Set();
    const walk = (node) => {
        if (node.type === 'element') found.add(node.tagName);
        (node.children ?? []).forEach(walk);
    };
    walk(tree(html));
    return found;
};
