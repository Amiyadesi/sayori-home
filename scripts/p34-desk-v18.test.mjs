import test from 'node:test';
import assert from 'node:assert/strict';
import { FILES, KEEPSAKES } from '../public/p34-desk-script.js';
import { bounce, newGame, readLevel, spread, step, viewsSince } from '../public/p34-desk-v18.js';

const level = {
  v: 1, name: FILES.v18Names[0].text, day: '2028-02-29',
  bricks: Array.from({ length: 5 }, (_, i) => ({ k: 'page', t: '六月十七', x: i / 5, y: .2, w: .15 })),
};

test('published levels round-trip without trusting storage or retaining extra fields', () => {
  assert.deepEqual(readLevel(JSON.stringify(level)), level);
  assert.deepEqual(readLevel({ ...level, extra: 'ignore' }), level);
  for (const raw of [null, '{', [], { ...level, v: 2 }, { ...level, day: '2027-02-29' },
    { ...level, name: '<img>' }, { ...level, bricks: [] }, { ...level, bricks: Array(15).fill(level.bricks[0]) }]) {
    assert.equal(readLevel(raw), null);
  }
  for (const bad of [{ k: '__proto__' }, { x: .2 }, { y: .7 }, { y: NaN }, { w: 0 }, { x: -1 },
    { w: '0.15' }, { t: ' ' }, { t: '字'.repeat(13) }]) {
    assert.equal(readLevel({ ...level, bricks: [{ ...level.bricks[0], ...bad }, ...level.bricks.slice(1)] }), null);
  }
});

test('visits grow by calendar day, including across leap day', () => {
  const days = ['2028-02-27', '2028-02-28', '2028-02-29', '2028-03-01', '2028-03-02'];
  const views = days.map(day => viewsSince(days[1], day));
  assert.deepEqual(views.slice(0, 2), [3, 3]);
  for (let i = 2; i < days.length; i++) assert.ok([1, 2].includes(views[i] - views[i - 1]));
});

test('fourteen wide bricks dropped in one corner still fit and can move again', () => {
  const bricks = Array.from({ length: 14 }, () => ({ x: -9, y: 400, w: 170 }));
  spread(bricks, bricks.at(-1));
  Object.assign(bricks[3], { x: 300, y: 50 });
  spread(bricks, bricks[3]);
  assert.equal(bricks[3].x, 300);
  for (const a of bricks) {
    assert.ok(a.x >= 0 && a.x + a.w <= 560 && a.y >= 0 && a.y + 24 <= 360 * .72);
    for (const b of bricks) if (a !== b) assert.ok(Math.abs(a.y - b.y) >= 24 || Math.abs(a.x - b.x) >= 170);
  }
});

test('a cursor can hit from either side but not twice on the way out', () => {
  const bar = { x: 64, y: 120, w: 46 };
  for (const side of [1, -1]) {
    const ball = { x: 80, y: 120 - side * 8, vx: 0, vy: 300 * side };
    assert.ok(bounce(ball, bar));
    assert.ok(ball.vy * side < 0 && ball.vx > 0);
    assert.ok(Math.abs(Math.hypot(ball.vx, ball.vy) - 300) < .001);
    assert.equal(bounce(ball, bar), false);
  }
});

const tick = 1 / 120;
function hit(k, w = 80) {
  const g = newGame([{ k, x: 100, y: 90, w }, { k: 'page', x: 200, y: 90, w }], false, false);
  g.wait = 0; g.ball = { x: 125, y: 121, vx: 100, vy: -300 };
  assert.equal(step(g, tick), 'hit');
  return g;
}

test('each keepsake has its own collision; a hit is not always a break', () => {
  for (const g of [hit('pencil'), hit('page', 121)]) {
    assert.equal(g.bricks[0].hp, 1); assert.equal(g.score.her, 0);
  }
  assert.equal(hit('page', 120).score.her, 1);
  const amber = hit('amber'), tape = hit('tape'), lamp = hit('lamp'), ring = hit('ring'), bubble = hit('bubble');
  assert.equal(amber.wait, .7); assert.equal(tape.wait, .8);
  assert.ok(tape.ball.vy > 0 && tape.ball.vx === 0);
  assert.ok(bubble.ball.vy < 0 && bubble.ball.vx === 0);
  assert.deepEqual([ring.ball.vx, ring.ball.vy], [300, 100]);
  assert.notEqual(hit('eraser').bricks[0].x, 100);
  assert.equal(hit('glass').bricks[0].hp, 0);
  const { x, y } = amber.ball;
  for (let i = 0; i < 80; i++) step(amber, tick);
  assert.deepEqual([amber.ball.x, amber.ball.y], [x, y]);
  const widths = [lamp.her.w, lamp.you.w]; step(lamp, tick);
  assert.deepEqual([lamp.her.w, lamp.you.w], widths.map(w => w * 1.5));
  lamp.wide = tick; step(lamp, tick);
  assert.deepEqual([lamp.her.w, lamp.you.w], widths);
});

test('a last-second rescue credits the next break to the player', () => {
  const g = newGame([{ k: 'page', x: 60, y: 90, w: 80 }], false, false);
  g.wait = 0; g.ball = { x: 100, y: 340, vx: 0, vy: 300 };
  Object.assign(g.you, { visible: true, x: 100, y: 351 });
  assert.equal(step(g, tick), 'saved');
  for (let i = 0; i < 120 && !g.score.you; i++) step(g, tick);
  assert.deepEqual(g.score, { you: 1, her: 0 });
});

test('on the fifth try she clears a full mixed board alone, including in reduced motion', () => {
  const bricks = [...Object.values(KEEPSAKES), ...Array(6).fill('page')].map(k => ({ k, x: 540, y: 240, w: 165 }));
  spread(bricks, bricks[0]);
  for (const reduced of [true, false]) {
    const game = newGame(bricks, false, reduced);
    game.losses = 4;
    for (let i = 0; i < 120 * 90; i++) {
      const event = step(game, tick);
      assert.notEqual(event, 'lost');
      if (event === 'clear') break;
    }
    assert.equal(game.score.her, bricks.length);
    assert.equal(game.score.you, 0);
  }
  assert.ok(bricks.every(b => !('hp' in b)));
});
