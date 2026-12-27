import assert from 'node:assert/strict';
import { test } from 'node:test';
import { structure, url } from './structure.mjs';

test('links to different paths do not compare equal', () => {
    assert.notEqual(url('x%2Fy'), url('x%252Fy'));
    assert.notEqual(url('x%2Fy'), url('x/y'));
    assert.notEqual(url('a%25b'), url('a%2525b'));
});

test('spellings of one URL compare equal', () => {
    assert.equal(url('/é b'), url('/%C3%A9%20b'));
    assert.equal(url('/%c3%a9'), url('/%C3%A9'));
    assert.equal(url('/a[1]'), url('/a%5B1%5D'));
});

test('the order of attributes does not matter', () => {
    assert.equal(structure('<p><img alt="logo" src="img.png"></p>'), structure('<p><img src="img.png" alt="logo"></p>'));
    assert.notEqual(structure('<p><img alt="logo" src="img.png"></p>'), structure('<p><img src="img.png" alt="other"></p>'));
});
