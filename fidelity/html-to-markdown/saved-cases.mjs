import { gunzipSync } from 'node:zlib';

function validCase(entry) {
    return typeof entry?.id === 'string' && entry.id.length > 0
        && ['commonmark', 'gfm', 'readmes'].includes(entry.set)
        && typeof entry.section === 'string' && typeof entry.html === 'string';
}

export function savedCases(archive) {
    const cases = JSON.parse(gunzipSync(archive).toString('utf8'))?.cases;
    if (!Array.isArray(cases) || cases.length === 0 || !cases.every(validCase)) {
        throw new Error('Invalid or empty saved fidelity corpus');
    }
    return cases;
}
