import test from 'node:test';
import assert from 'node:assert/strict';
import { FILES, SAY, SYSTEM } from '../public/p34-desk-script.js';
import { brickRules, deskFiles, saysNo, tooMuch } from '../public/p34-desk-files.js';
import { parseDay } from '../public/p34-desk-day.js';

test('a name decides how a file opens, and the old name brings the old file back', () => {
  const files = deskFiles({ v18: true }), drafts = files.find('.drafts'), letter = files.find('.drafts/unsent.txt'), brick = files.find('brick.exe', drafts);
  assert.equal(files.opens(letter), 'letter');
  files.rename(letter, 'unsent.exe'); assert.equal(files.opens(letter), 'legs');
  files.rename(letter, 'hello.md'); assert.equal(files.opens(letter), 'letter');
  files.rename(brick, 'brick.txt'); assert.equal(files.opens(brick), 'text');
  files.setRun(brick, true); assert.equal(files.opens(brick), 'brick'); files.setRun(brick, false);
  files.rename(brick, 'brick.exe'); assert.equal(files.opens(brick), 'brick');
  assert.ok(saysNo('do_not_open')); assert.ok(saysNo('别打开')); assert.ok(!saysNo('do_open'));
});

test('folders keep what is in them through moves, deletion and return', () => {
  const files = deskFiles(), drafts = files.find('.drafts'), inner = files.find('do_not_open', drafts);
  assert.equal(files.move(drafts, inner), false);
  assert.ok(files.move(inner, files.root)); assert.equal(files.path(inner), '~/do_not_open');
  const gone = files.remove(drafts); assert.ok(gone.length > 5);
  assert.ok(files.create(files.root, '.drafts')); files.restore(gone);
  assert.equal(drafts.name, '.drafts.bak'); assert.equal(files.find('.drafts.bak/unsent.txt').lines[0], FILES.letter);
  assert.equal(files.create(files.root, 'a/b'), null); assert.equal(files.create(files.root, 'readme.txt'), null);
});

test('the date can be written the way people write it', () => {
  const at = new Date(2026, 11, 27);
  for (const text of ['0617', '06/17', '6-17', '2026-06-17', '6月17日', '2026年6月17日', '20260617']) { const day = parseDay(text, at); assert.ok(day && day.getMonth() === 5 && day.getDate() === 17, text); }
  for (const text of ['', '13/40', '0230', 'tomorrow', '1-1-1-1']) assert.equal(parseDay(text, at), null, text);
});

test('she has lines for everything that can happen to a file', () => {
  for (const key of ['rename', 'renameExe', 'renameText', 'renameYes', 'renameLock', 'remove', 'removeFolder', 'removeYours', 'restore', 'create', 'write', 'writeMine', 'move', 'give', 'held', 'spill', 'shake', 'shakeChat', 'shakeLock', 'big', 'small', 'close', 'leave', 'busy', 'dark', 'back', 'caught', 'style', 'styleMe', 'past', 'future', 'today', 'june', 'covered', 'legs', 'unmute']) assert.ok(SAY.react[key]?.length, key);
});

test('the game runs what its source says', () => {
  const source = SYSTEM.source.brick;
  assert.deepEqual(brickRules(source), { paddle: 84, loses: true, say: SAY.game.combo[0][0] });
  assert.equal(brickRules(source.map(line => line.replace('84', '9999'))).paddle, 400);
  assert.equal(brickRules(source.map(line => line.replace('lose();', '// lose();'))).loses, false);
  assert.deepEqual(brickRules([]), { paddle: 0, loses: false, say: '' });
});

test('changed words are a different text, and her own words bring the letter back', () => {
  const files = deskFiles(), letter = files.find('.drafts/unsent.txt'), mine = letter.lines;
  files.write(letter, ['我的信']); assert.equal(files.opens(letter), 'text');
  files.write(letter, mine); assert.equal(files.opens(letter), 'letter');
  assert.equal(tooMuch(['a']), 0); assert.equal(tooMuch(['a', 'b'.repeat(201)]), 2); assert.equal(tooMuch(Array(41).fill('')), 41);
  const copy = files.copy(files.find('.drafts/views_1.log'), files.root, 'copy.log'); assert.equal(copy.held, false);
});
