import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { check, validateSelection } from '../src/rules.mjs';

const read = file => readFileSync(new URL('../' + file, import.meta.url), 'utf8');

test('Published assets work under a GitHub Pages project subpath', () => {
  const page = read('docs/index.html');
  assert.match(page, /id="world"/);
  assert.match(page, /noindex/);
  assert.doesNotMatch(page, /\/api\/requests|\/stats\/|127\.0\.0\.1|localhost:|\/\*APP\*\/|___FALLBACK___|[A-Za-z]:[\\/]Users[\\/]/);
  const modal = read('docs/embed/index.html');
  const root = 'https://elayjojo.github.io/proactive-formula-lab/';
  for (const attr of ['data-src','href']) {
    const path = modal.slice(modal.indexOf('<div id="pa-lab-entry">')).match(new RegExp(attr + '="([^"]*)"'))[1];
    assert.equal(new URL(path, root + 'embed/').href, root);
  }
  assert.ok(read('src/modal.html').includes('data-src="' + root + '"'));
});

test('Demo rules distinguish conflicts, required consultation and missing data', () => {
  assert.equal(validateSelection(['cu','edta'],true).code,'conflict');
  assert.equal(validateSelection(['edta','cu'],false).code,'conflict');
  assert.equal(validateSelection(['cu','carb'],false).code,'review');
  assert.equal(validateSelection(['carb','cu'],true),null);
  assert.equal(check(['dp2','pg']).unknown,1);
});

test('The bundled C++ module can run with no external imports', () => {
  const bytes = readFileSync(new URL('../src/cream.wasm',import.meta.url));
  const module = new WebAssembly.Instance(new WebAssembly.Module(bytes),{});
  assert.equal(module.exports.resolution(),96);
  assert.equal(typeof module.exports.advance, 'function');
});
