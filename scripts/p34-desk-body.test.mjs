import test from 'node:test';
import assert from 'node:assert/strict';
import { ENDINGS, SAY } from '../public/p34-desk-script.js';
import { ENDING_BITS, readMemory } from '../public/p34-desk-memory.js';
import { along, doing } from '../public/p34-desk-body.js';

test('the last character of an arm is what the hand does', () => {
  assert.equal(doing('按'), 'press'); assert.equal(doing(' 放开'), 'release'); assert.equal(doing('送'), 'give'); assert.equal(doing('飞'), ''); assert.equal(doing(''), '');
});

test('an arm has one character per step, whichever way it bends', () => {
  const straight = along({ x: 0, y: 0 }, { x: 50, y: 0 }, { x: 100, y: 0 }, 10); assert.ok(straight.length >= 9 && straight.length <= 10);
  assert.ok(straight.every((p, i) => Math.abs(p.x - (i + 1) * 10) < 1 && p.y === 0));
  assert.ok(along({ x: 0, y: 0 }, { x: 50, y: 90 }, { x: 100, y: 0 }, 10).length > straight.length);
  assert.deepEqual(along({ x: 5, y: 5 }, { x: 5, y: 5 }, { x: 5, y: 5 }), []);
});

test('the ending of the hands is remembered and has its words', () => {
  assert.equal(ENDING_BITS.hands, 4096); assert.ok(ENDINGS.hands && SAY.hands.start.length && SAY.her.unsaid.length >= 4);
  assert.equal(readMemory('p34_desk_v2=v2.1.4096.hands.0.0.0').error, undefined);
});
