import test from 'node:test';
import assert from 'node:assert/strict';
import { ENDINGS, KEEPSAKES, SAY, SYSTEM } from '../public/p34-desk-script.js';
import { ENDING_BITS } from '../public/p34-desk-memory.js';
import { KEEP_IDS, V18_AT, keepIcon, ownedKeepsakes } from '../public/p34-desk-keep.js';
import { parseRun } from '../public/p34-desk-shell.js';

test('each keepsake comes from its own ending', () => {
  assert.deepEqual(ownedKeepsakes(0), []);
  assert.deepEqual(ownedKeepsakes(ENDING_BITS.lamp | ENDING_BITS.tourist), ['lamp']);
  assert.deepEqual(ownedKeepsakes(4095).sort(), [...KEEP_IDS].sort());
  assert.equal(new Set(KEEP_IDS).size, KEEP_IDS.length);
  assert.ok(V18_AT <= KEEP_IDS.length);
  for (const ending of Object.keys(KEEPSAKES)) assert.ok(ENDINGS[ending] && ENDING_BITS[ending], ending);
});

test('she has something to say about every keepsake', () => {
  for (const id of KEEP_IDS) {
    const name = id[0].toUpperCase() + id.slice(1);
    for (const [where, lines] of Object.entries({ got: SAY.hub.got[id], empty: SAY.hub.empty[id], nothing: SAY.use.nothing[id], game: SAY.use[`game${name}`], her: SAY.use[`her${name}`], v18: SAY.v18.tool[id] })) assert.ok(lines?.length, `${where} ${id}`);
    assert.ok(SYSTEM.keep[id]); assert.match(keepIcon(id), /<svg/); assert.doesNotMatch(keepIcon(id), /undefined/);
  }
  for (const last of Object.keys(KEEPSAKES)) assert.ok(SAY.hub.open[last]?.length, last);
});

test('version 18 can be typed', () => {
  assert.equal(parseRun('v18.exe'), 'v18');
  assert.equal(parseRun('open .drafts/v18.exe'), 'v18');
});
