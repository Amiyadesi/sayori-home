import test from 'node:test';
import assert from 'node:assert/strict';
import { SAY, DETAILS } from '../public/p34-desk-script.js';
import { freshMemory, readMemory, serializeMemory, cookieDomain, recordEnding, FLAG } from '../public/p34-desk-memory.js';
import { runCommand } from '../public/p34-desk-tty.js';
import { classifyIntent, mountDesk } from '../public/p34-desk.js';

test('her lines never end in a full stop and the cross-world hint is exact', () => {
  function check(value) {
    if (typeof value === 'string') assert.doesNotMatch(value, /[。.]\s*$/);
    else if (Array.isArray(value)) value.forEach(check);
    else if (value && typeof value === 'object') Object.values(value).forEach(check);
  }
  check(SAY);
  assert.equal(SAY.talk.chimes, '去那边那个空旷庭院时，照这个顺序敲右边的铜风铃：3 - 1 - 5 - 2');
});

test('memory validates, round-trips and records bits without mutation', () => {
  const fresh = freshMemory(), saved = recordEnding(fresh, 'seen', FLAG.pulledNo | FLAG.still);
  assert.deepEqual(fresh, freshMemory());
  assert.deepEqual(readMemory(`other=1; p34_desk_v1=${serializeMemory(saved)}`).memory, saved);
  assert.deepEqual(saved, { v: 1, runs: 1, endings: 8, last: 'seen', flags: 33 });
  for (const value of ['%zz', 'v2.1.8.seen.0', 'v1.-1.0..0', 'v1.1.0.seen.0', 'v1.1.99..0']) {
    const result = readMemory(`p34_desk_v1=${value}`); assert.ok(result.error); assert.deepEqual(result.memory, freshMemory());
  }
  assert.equal(cookieDomain('sayori.org'), '.sayori.org');
  assert.equal(cookieDomain('blog.sayori.org'), '.sayori.org');
  assert.equal(cookieDomain('notsayori.org'), '');
});

test('terminal commands respect phase and keep secrets virtual', () => {
  const ctx = { cwd: '~', phase: 'pull', lockPid: false, amberPid: false, gamePid: false, folderOpen: false, endings: [] };
  assert.match(runCommand('ls -a', ctx).lines[0].text, /\.chimes\.key/);
  assert.doesNotMatch(runCommand('ls', ctx).lines[0].text, /\.drafts|\.chimes\.key/);
  assert.match(runCommand('ls missing', ctx).lines[0].text, /No such file/);
  const key = runCommand('cat .chimes.key', ctx); assert.equal(key.effect, 'chimes'); assert.match(key.lines[0].text, /3 - 1 - 5 - 2/);
  assert.equal(runCommand('unlock 0617-still', ctx).effect, 'still');
  assert.equal(runCommand('kill 1702', ctx).effect, undefined);
  assert.equal(runCommand('kill 1702', { ...ctx, lockPid: true }).effect, 'killLock');
  assert.equal(runCommand('chmod +w brick.exe', ctx).effect, undefined);
  assert.equal(runCommand('chmod +w brick.exe', { ...ctx, amberPid: true }).effect, 'meltAmber');
  assert.equal(runCommand('kill 1704', { ...ctx, gamePid: true }).effect, 'respawnBrick');
  assert.ok(runCommand('rm -rf x', ctx).retype);
  assert.match(runCommand('nonsense', ctx).lines[0].text, /command not found/);
});

test('intent priority distinguishes critique from mock and matches details', () => {
  for (const [text, intent] of [['0617-still', 'still'], ['3-1-5-2', 'chimes'], ['没人看就别做了吧', 'mock'], ['第二关有点难', 'critique'], ['好玩', 'praise']]) assert.equal(classifyIntent(text).intent, intent);
  for (const detail of DETAILS) assert.equal(classifyIntent(detail.line).detail, detail.id);
});

test('mount without the gate requires no document', async () => {
  globalThis.location = { search: '' };
  try { assert.equal(typeof await mountDesk(), 'function'); } finally { delete globalThis.location; }
});
