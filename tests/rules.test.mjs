import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame, step, simulate, segHit, inPoly, steerTo, edge, trigger, nearestDoor, SCHEDULE, BLADES, DT, hashSeed } from '../public/js/rules.js';
import { skater } from '../tools/bots.mjs';

const run = (g, secs, steer = () => 0) => { const ev = []; for (let i = 0; i < secs * 60 && !g.over; i++) { for (const p of g.sk) p.steer = steer(p, g); step(g); ev.push(...g.events); g.events = []; } return ev; };
const bare = (opts = {}) => { const g = createGame({ seed: 3, ...opts }); g.strokes = g.strokes.filter((s) => s.owner >= 0); g.holes = []; g.flowers = []; g.lanterns = []; return g; };

test('segments cross only where they really meet', () => {
  assert.deepEqual((({ x, y }) => ({ x, y }))(segHit(0, 0, 10, 0, 5, -5, 5, 5)), { x: 5, y: 0 });
  assert.equal(segHit(0, 0, 4, 0, 5, -5, 5, 5), null);
  const sq = [{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 10, y: 10 }, { x: 0, y: 10 }];
  assert.ok(inPoly(5, 5, sq, 0)); assert.ok(!inPoly(15, 5, sq, 0));
});
test('without any input the first seconds score, fall through the ice and go on', () => {
  for (let seed = 1; seed < 20; seed++) {
    const g = createGame({ seed }), ev = run(g, 6);
    assert.ok(ev.some((e) => e.type === 'dive')); assert.ok(g.sk[0].score > 0); assert.equal(g.over, null);
  }
});
test('crossing your own line opens a hole behind you, not under you', () => {
  const g = bare(), ev = run(g, 2.6, () => 1);
  assert.ok(ev.some((e) => e.type === 'hole')); assert.ok(g.holes.length >= 1); assert.ok(g.holes[0].owner === 0);
  assert.ok(ev.findIndex((e) => e.type === 'hole') < (ev.findIndex((e) => e.type === 'dive') + 1 || Infinity));
});
test('an eight closed through its own hole is recognised', () => {
  const g = bare(); let hole = null;
  const ev = run(g, 7, (p) => { hole ??= g.holes.find((h) => h.dir); if (p.side) return 0; if (!hole) return 0.9; return Math.abs(p.turned) < 3.3 ? -hole.dir * 0.9 : steerTo(p, hole.x, hole.y); });
  assert.ok(ev.some((e) => e.type === 'dive' && e.eight)); assert.equal(g.sk[0].stats.eights, 1);
});
test('air drains below and returns above, ice the other way round', () => {
  const g = bare(), p = g.sk[0];
  p.ice = 0.5; p.side = 1; run(g, 3, () => 0.3); assert.ok(p.air < 0.8 && p.ice > 0.5);
  const air = p.air, ice = p.ice; p.side = 0; p.sideT = 0; run(g, 1, () => 0.1); assert.ok(p.air > air && p.ice < ice);
});
test('without a door you run out of air, and that ends the run', () => { const g = bare(); g.sk[0].side = 1; run(g, 30, () => 0.4); assert.equal(g.over.cause, 'air'); });
test('worn-out ice breaks, but opens holes to escape into first', () => {
  const g = bare(), p = g.sk[0]; p.ice = 0.001; const ev = run(g, 1);
  assert.ok(ev.some((e) => e.type === 'breaking')); assert.ok(g.holes.length >= 3); assert.equal(g.over, null);
  run(g, 8, (q) => { const h = g.holes[0]; return h ? -steerTo(q, h.x, h.y) : 0; });
});
test('holes freeze shut and leave a seam', () => { const g = createGame({ seed: 1 }); g.sk[0].y = 500; for (const h of g.holes) h.rem = 0.5; run(g, 1); assert.equal(g.seams.length, 3); });
test('a loop gathers what it encloses', () => {
  const g = bare(), p = g.sk[0]; const s = Math.sign(1), r = 212 / 3.8;
  g.flowers = [{ x: p.x + r * s, y: p.y - 10, born: 0, a: 0, id: 1 }]; g.flowerAt = 99; run(g, 2.6, () => 1); assert.equal(p.stats.flowers, 1);
});
test('crossing the rival line opens a trap in front of the rival', () => {
  const g = bare({ players: 2 }), [a, b] = g.sk;
  b.stroke.pts = Array.from({ length: 40 }, (_, i) => ({ x: -160 + i * 8, y: 300, t: g.clock, w: 0, z: 0 })); b.stroke.pts.push({ x: b.x, y: b.y, t: g.clock, w: 0, z: 0 });
  const ev = run(g, 0.8); assert.ok(ev.some((e) => e.type === 'trap' && e.victim === 1)); assert.ok(g.holes.some((h) => h.trap === 1)); assert.equal(a.side, 0);
});
test('nobody leaves the pond', () => { for (let s = 0; s < 6; s++) { const g = createGame({ seed: s, players: 2 }), b = [skater(0.4, s), skater(0.4, s + 5)]; run(g, 60, (p) => { assert.ok(edge(p.x, p.y) < 1); return b[p.i](g, p); }); } });
test('the same seed and steering give the same run', () => {
  const a = simulate({ seed: 9 }, [skater(0.5, 2)]), b = simulate({ seed: 9 }, [skater(0.5, 2)]);
  assert.equal(a.sk[0].score, b.sk[0].score); assert.equal(a.t, b.t); assert.equal(DT, 1 / 60); assert.equal(hashSeed('x'), hashSeed('x'));
});
test('something new arrives often enough, and every blade works', () => {
  let last = 0; for (const [t] of SCHEDULE) { assert.ok(t - last <= 40); last = t; }
  for (const blade of Object.keys(BLADES)) assert.ok(simulate({ seed: 4, blade }, [skater(0.4, 4)]).over);
});
test('nearestDoor ignores doors that freeze before you can get there', () => { const g = createGame({ seed: 1 }); for (const h of g.holes) h.rem = 0.2; g.sk[0].y = 540; assert.equal(nearestDoor(g, g.sk[0]), null); });
const quiet = (g) => { g.sched = 99; g.encore = 1e9; g.stoneAt = Infinity; return g; };
test('two charms are offered, taking one closes the other', () => {
  const g = quiet(bare()), p = g.sk[0]; trigger(g, 'choice'); const two = g.holes.filter((h) => h.charm); assert.equal(two.length, 2); assert.notEqual(two[0].charm, two[1].charm);
  run(g, 1.5, () => 1); const id = two[0].charm; p.x = two[0].x; p.y = two[0].y; p.side = 0; p.lift = 0; p.ignore = 0; const ev = run(g, 0.05);
  assert.deepEqual(g.charms, [id]); assert.ok(ev.some((e) => e.type === 'charm')); assert.ok(!g.holes.some((h) => h.charm)); assert.equal(p.stats.charms, 1);
});
test('mirror holes open twins, the ice pick opens a hole on every third crossing below', () => {
  const g = quiet(bare({ charm: 'mirror' })); run(g, 2.4, () => 1); assert.ok(g.holes.some((a) => g.holes.some((b) => a !== b && Math.hypot(a.x + b.x, a.y + b.y) < 2)));
  const k = quiet(bare({ charm: 'pick' })), p = k.sk[0]; p.side = 1; k.strokes = [p.stroke];
  for (const y of [340, 240, 140]) k.strokes.push({ owner: 0, side: 0, head: 0, pts: Array.from({ length: 30 }, (_, i) => ({ x: -110 + i * 8, y, t: 9, w: 0, z: 0 })) });
  run(k, 1.6); assert.equal(p.stats.below, 3); assert.equal(k.holes.length, 1);
});
test('ducklings follow and come home together', () => {
  const g = quiet(bare()), p = g.sk[0]; trigger(g, 'ducks'); for (const d of g.ducks.young) { d.x = p.x; d.y = p.y - 20; } run(g, 0.1); assert.ok(g.ducks.young.every((d) => d.state === 'follow'));
  g.ducks.mom = { x: p.x, y: p.y }; run(g, 0.1); assert.equal(p.stats.ducks, 3); assert.equal(g.ducks, null);
});
test('the catfish plugs holes and leaves after three loops', () => {
  const g = quiet(bare()), p = g.sk[0]; trigger(g, 'wels'); g.wels.calm = 0; g.holes.push({ id: 900, x: 0, y: 0, owner: -2, age: 5, rem: 20, max: 20, r: 30, R: 32, dir: 0, used: 0, spin: 0 }); g.wels.x = 0; g.wels.y = 0; run(g, 0.05); assert.ok(g.holes[0].plug); assert.equal(nearestDoor(g, p), null);
  for (let k = 0; k < 3 && g.wels; k++) { g.wels.calm = 0; p.side = 0; p.lift = 0; p.spots = []; for (let i = 0; i < 200 && g.wels && g.wels.calm <= 0; i++) { g.wels.x = p.x + Math.cos(p.h + Math.PI / 2) * 56; g.wels.y = p.y + Math.sin(p.h + Math.PI / 2) * 56; g.holes = []; run(g, 1 / 60, () => 1); } }
  assert.equal(p.stats.wels, 1); assert.equal(g.wels, null);
});
