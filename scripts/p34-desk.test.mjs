import test from 'node:test';
import assert from 'node:assert/strict';
import { AMIYA, SAY, DISCOVERIES, CARDS, ENDINGS, FILES, SYSTEM } from '../public/p34-desk-script.js';
import { freshMemory, readMemory, serializeMemory, cookieDomain, recordEnding, addFound, readSketch, writeSketch, FLAG } from '../public/p34-desk-memory.js';
import { runCommand } from '../public/p34-desk-tty.js';
import { cardsFor, mountDesk } from '../public/p34-desk.js';
import { distance, firstColumn, halfYearLater, heldSpans, replay } from '../public/p34-desk-letter.js';
import { hintTier, parseRun } from '../public/p34-desk-shell.js';
import { strutAngle } from '../public/p34-desk-backstage.js';
import { beamHit, bubblePosition, distanceToRect } from '../public/p34-desk-dodge.js';

test('her lines never end in a full stop and the cross-world hint is exact', () => {
  function check(value) {
    if (typeof value === 'string') assert.doesNotMatch(value, /[。.]\s*$/);
    else if (Array.isArray(value)) value.forEach(check);
    else if (value && typeof value === 'object') Object.values(value).forEach(check);
  }
  check(AMIYA); check(SAY); check(DISCOVERIES); check(CARDS);
  assert.equal(SAY.backstage.forgiven, '哼……算了，这次就原谅你吧……下不为例');
  for (const tip of Object.values(SYSTEM.tips)) { assert.ok(tip.length <= 12, tip); assert.doesNotMatch(tip, /提示|拖|点选|按住/); }
  assert.deepEqual(SAY.enough.lines, ['所以你费劲心思玩到这里，终于就是想看到我这样吗', '你这家伙可真有意思', '既然你这么喜欢玩，那你就玩个够吧！']);
  assert.equal(SAY.talk.chimes, '去那边那个空旷庭院时，照这个顺序敲右边的铜风铃：3 - 1 - 5 - 2');
  assert.equal(new Set(DISCOVERIES.map(item => item.id)).size, 30);
  assert.equal(new Set(Object.keys(ENDINGS)).size, 11);
  for (const card of CARDS) assert.ok(SAY.talk.cards[card.id]);
});

test('memory validates, round-trips and records bits without mutation', () => {
  const fresh = freshMemory(), saved = recordEnding(fresh, 'seen', FLAG.pulledNo | FLAG.still);
  assert.deepEqual(fresh, freshMemory());
  assert.deepEqual(readMemory(`other=1; p34_desk_v2=${serializeMemory(saved)}`).memory, saved);
  assert.deepEqual(saved, { v: 2, runs: 1, endings: 8, last: 'seen', flags: 33, found: 0, grudge: 0 });
  assert.deepEqual(readMemory('p34_desk_v1=v1.1.4.retort.3').memory, { v: 2, runs: 1, endings: 4, last: 'retort', flags: 3, found: 0, grudge: 1 });
  assert.equal(recordEnding({ ...fresh, grudge: 1 }, 'tourist', 0).grudge, 1);
  assert.equal(recordEnding({ ...fresh, grudge: 1 }, 'seen', 0).grudge, 0);
  assert.equal(recordEnding({ ...fresh, grudge: 1 }, 'forgiven', 0).grudge, 0);
  assert.equal(recordEnding({ ...fresh, grudge: 1 }, 'lamp', 0).grudge, 0);
  assert.equal(recordEnding(fresh, 'retort', 0).grudge, 1);
  assert.equal(recordEnding(fresh, 'enough', 0).grudge, 1);
  assert.equal(addFound(fresh, 8).found, 8); assert.equal(fresh.found, 0);
  for (const value of ['%zz', 'v2.1.8.seen.0', 'v2.-1.0..0.0.0', 'v2.1.0.seen.0.0.0', 'v2.1.2048..0.0.0', 'v2.1.0..0.1073741824.0', 'v2.1.0..4096.0.0', 'v2.1.0..0.0.2']) {
    const result = readMemory(`p34_desk_v2=${value}`); assert.ok(result.error); assert.deepEqual(result.memory, freshMemory());
  }
  assert.ok(readMemory('p34_desk_v2=broken; p34_desk_v1=v1.1.8.seen.0').error);
  assert.equal(cookieDomain('sayori.org'), '.sayori.org');
  assert.equal(cookieDomain('blog.sayori.org'), '.sayori.org');
  assert.equal(cookieDomain('notsayori.org'), '');
});

test('the hairclip carries only a complete drawing and leaves desk memory readable', () => {
  const drawing = { word: 'window', objects: [
    { id: 'lamp', x: 16, y: 144 }, { id: 'boat', x: 244, y: 16 }, { id: 'door', x: 93, y: 71 },
  ] };
  const progress = 'p34_desk_v2=v2.1.64.lamp.2048.13.0';
  globalThis.location = new URL('https://blog.sayori.org/?paper=0617');
  globalThis.document = {};
  try {
    assert.equal(writeSketch(drawing), true);
    assert.match(document.cookie, /Domain=\.sayori\.org; Secure$/);
    const cookies = progress + '; ' + document.cookie.split(';')[0];
    assert.deepEqual(readSketch(cookies), drawing);
    assert.deepEqual(readMemory(cookies), readMemory(progress));
    Object.defineProperty(document, 'cookie', { get: () => progress, set() {} });
    assert.equal(writeSketch(drawing), false);
  } finally { delete globalThis.location; delete globalThis.document; }
  assert.equal(readSketch(progress), null);
  for (const value of ['window.lamp-16-16.boat-20-20', 'foo.lamp-16-16.boat-20-20.star-90-90',
    'door.lamp-16-16.boat-20-20.boat-60-60', 'paper.<svg>-16-16.boat-20-20.door-90-90',
    'lamp.star-15-16.lamp-20-20.chair-90-90', 'chair.star-16-16.lamp-20-145.door-90-90',
    'you.boat-20-20.lamp-245-50.star-90-90', 'window.lamp-16-16.boat-20-20.door-90-90.extra']) {
    assert.equal(readSketch('p34_lamp_v1=' + value), null, value);
  }
});

test('the unsent letter spells its reader at one width only', () => {
  assert.equal(firstColumn(FILES.letter, FILES.letterCols), FILES.letterFor);
  for (let cols = 5; cols <= 16; cols++) if (cols !== FILES.letterCols) assert.notEqual(firstColumn(FILES.letter, cols), FILES.letterFor);
  assert.equal(recordEnding({ ...freshMemory(), grudge: 1 }, 'letter', 0).endings, 1024);
  assert.equal(readMemory('p34_desk_v2=v2.1.1024.letter.0.0.0').error, undefined);
});

test('only the taped thing is left after half a year', () => {
  assert.equal(halfYearLater({ tape: '', umbrella: 'wall' }), 'none');
  assert.equal(halfYearLater({ tape: '', umbrella: 'box' }), 'gone');
  assert.equal(halfYearLater({ tape: 'umbrella', umbrella: 'wall' }), 'wall');
  assert.equal(halfYearLater({ tape: 'umbrella', umbrella: 'box' }), 'dry');
  for (const tape of ['lamp', 'stool', 'box']) assert.equal(halfYearLater({ tape, umbrella: 'box' }), tape);
  for (const result of ['none', 'gone', 'wall', 'lamp', 'stool', 'box']) assert.ok(SAY.letter.still[result]);
});

test('a take replays the cursor and the moments it held the lid', () => {
  const take = [{ t: 0, x: 0, y: 0, hold: false }, { t: 1000, x: .5, y: 0, hold: true }, { t: 3500, x: .5, y: .5, hold: true }, { t: 7000, x: 1, y: .5, hold: false }];
  assert.deepEqual(replay(take, 500), { x: .25, y: 0, hold: false });
  assert.equal(replay(take, 2000).hold, true);
  assert.equal(replay(take, 9000).x, 1);
  assert.deepEqual(heldSpans(take), [[14.3, 50]]);
  assert.ok(Math.abs(distance(take) - 1.29) < .001);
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
  assert.equal(runCommand('run brick.exe', { ...ctx, folderOpen: true, phase: 'crossroads' }).effect, 'launch');
  assert.equal(runCommand('run brick.exe', { ...ctx, folderOpen: true, phase: 'amber' }).effect, undefined);
  assert.equal(runCommand('kill 2101', { ...ctx, phase: 'glass', popupPids: ['2101'] }).effect, 'killPopup');
  assert.equal(runCommand('kill 2101', { ...ctx, phase: 'glass', popupPids: [2101] }).arg, '2101');
  assert.match(runCommand('ps', { ...ctx, phase: 'glass', popupPids: [2101, 2110] }).lines.map(row => row.text).join('\n'), /2101 popup[\s\S]*2110 popup/);
  assert.match(runCommand('kill 2102', { ...ctx, phase: 'glass', popupPids: [2101] }).lines[0].text, /No such process/);
  assert.equal(runCommand('kill 2101', { ...ctx, popupPids: ['2101'] }).effect, undefined);
  for (const [command, id] of [['sudo x', 'sudo'], ['rm -rf x', 'rmrf'], ['kill 1', 'killHer'], ['flip', 'flip']]) {
    assert.equal(runCommand(command, ctx).discover, id);
    const bit = 2 ** DISCOVERIES.findIndex(item => item.id === id);
    assert.deepEqual(runCommand(command, { ...ctx, found: bit }).her, SAY.tty[id]);
  }
  assert.match(runCommand('cat do_not_open/v9', ctx).lines[0].text, /permission denied/);
  assert.deepEqual(runCommand('cat do_not_open/v9', { ...ctx, foundCount: 20 }).lines.map(row => row.text), SAY.oldVersions);
  assert.ok(runCommand('rm -rf x', ctx).retype);
  assert.match(runCommand('nonsense', ctx).lines[0].text, /command not found/);
});

test('hint tiers advance in order by time or failure count', () => {
  assert.equal(hintTier(0, 0), 0); assert.equal(hintTier(20000, 0), 1); assert.equal(hintTier(45000, 0), 2); assert.equal(hintTier(80000, 0), 3);
  assert.equal(hintTier(0, 3), 1); assert.equal(hintTier(0, 6), 2); assert.equal(hintTier(0, 9), 3);
  assert.equal(hintTier(0, 6, [10000, 20000, 32000], [2, 8, 6]), 1);
});

test('cards only include earned flags, with red pen last and at most eight', () => {
  assert.deepEqual(cardsFor({ unscrewed: true, scale: true }).map(card => card.id), ['unscrew', 'scale', 'redPen']);
  assert.equal(cardsFor(Object.fromEntries(CARDS.map(card => [card.flag, true]))).length, 8);
  assert.equal(cardsFor({}).at(-1).id, 'redPen');
});

test('run dialog recognises supported commands only', () => {
  assert.equal(parseRun(' 0617-still '), 'still');
  assert.equal(parseRun('3 - 1 - 5 - 2'), 'chimes');
  assert.equal(parseRun('brick.exe'), 'brick');
  for (const path of ['.drafts', '.drafts/', '~/.drafts', 'cd .drafts', 'open ~/.drafts/', 'Drafts']) assert.equal(parseRun(path), 'drafts', path);
  assert.equal(parseRun('.drafts/unsent.txt'), 'letter');
  assert.equal(parseRun('do_not_open/'), 'locked');
  assert.equal(parseRun('toString'), '');
});

test('strut geometry and return-button proximity use screen distances', () => {
  assert.equal(strutAngle(180, 100, 180, 500), 0);
  assert.ok(Math.abs(strutAngle(500 + 400 * Math.sin(-6 * Math.PI / 180), 500 - 400 * Math.cos(-6 * Math.PI / 180), 500, 500) + 6) < .001);
  const rect = { left: 100, top: 100, right: 200, bottom: 150 };
  assert.equal(distanceToRect(150, 125, rect), 0);
  assert.equal(distanceToRect(76, 125, rect), 24);
  assert.equal(distanceToRect(97, 96, rect), 5);
});

test('aimed beams hit only points on the fired part of the line', () => {
  const beam = { x0: 100, y0: 100, slope: 0, dir: 1 };
  assert.equal(beamHit(120, 100, beam, 150), true);
  assert.equal(beamHit(120, 140, beam, 150), false);
  assert.equal(beamHit(160, 100, beam, 150), false);
  assert.equal(beamHit(200, 130, { ...beam, slope: .3, dir: -1 }, 150), true);
});

test('bubble placement avoids expanded windows and falls back to the least covered pick', () => {
  const window = { left: 100, top: 100, right: 300, bottom: 300 };
  const values = [0.5, 0.5, 0, 0], random = () => values.shift();
  assert.deepEqual(bubblePosition(400, 400, [window], random), { x: 45, y: 80 });
  let calls = 0;
  const covered = bubblePosition(400, 400, [{ left: 0, top: 0, right: 400, bottom: 400 }], () => (++calls <= 2 ? 0.5 : 0));
  assert.equal(calls, 40);
  assert.deepEqual(covered, { x: 45, y: 80 });
});

test('mount without the gate requires no document', async () => {
  globalThis.location = { search: '' };
  try { assert.equal(typeof await mountDesk(), 'function'); } finally { delete globalThis.location; }
});
