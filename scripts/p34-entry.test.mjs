import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const source = fs.readFileSync(new URL('../public/p34-entry.js', import.meta.url), 'utf8');

test('normal pages are untouched', () => {
  vm.runInNewContext(source, { URLSearchParams, location: { search: '' } });
});

test('desk gate leaves first paint visible and reports a failed import', () => {
  const listeners = {}, notices = [], root = { dataset: {} };
  const document = { documentElement: root, body: { prepend: node => notices.push(node) }, createElement: () => ({ setAttribute(key, value) { this[key] = value; } }) };
  vm.runInNewContext(source, { document, URLSearchParams, location: { search: '?paper=0617' }, window: { addEventListener: (key, fn) => { listeners[key] = fn; } } });
  assert.equal(root.dataset.p34, 'desk');
  listeners['p34:entry-error']();
  assert.equal(notices[0].role, 'alert');
  assert.match(notices[0].textContent, /没能打开/);
});
