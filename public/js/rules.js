// The rules of Figure Eight. No DOM, seeded random numbers, fixed time step.
// Side 0 is on top of the ice, side 1 is the underside.

export const DT = 1 / 60;
export const POND = { a: 380, b: 560, n: 2.5 };
export const LINE_LIFE = 17;
export const PLATE_TIME = 240; // surviving this long finishes the plate
const TAU = Math.PI * 2;
export const MAX_COMBO = 10;
const STEP = 8; // distance between two trail points

export const BLADES = {
  classic: { speed: 1, turn: 1, air: 1, iceDrain: 1, cut: 1, door: 1, size: 1, flower: 1, window: 0 },
  long: { speed: 1.2, turn: 0.88, air: 1, iceDrain: 1, cut: 1, door: 1, size: 1, flower: 1, window: 1.2 },
  dancer: { speed: 0.93, turn: 1.32, air: 1, iceDrain: 1, cut: 1, door: 1, size: 1, flower: 2, window: 0 },
  diver: { speed: 1, turn: 1, air: 1.45, iceDrain: 1.3, cut: 1, door: 1, size: 1, flower: 1, window: 0 },
  ember: { speed: 1, turn: 1, air: 1, iceDrain: 1, cut: 1.6, door: 1.5, size: 1.25, flower: 1, window: 0 },
};

// What enters a solo run, and when. Everything is announced before it can hurt.
export const SCHEDULE = [
  [20, 'stone'], [40, 'pike'], [56, 'choice'], [74, 'carp'], [92, 'ducks'], [110, 'current'], [128, 'choice'], [148, 'cold'],
  [164, 'wels'], [184, 'aurora'], [198, 'choice'], [212, 'pike2'], [226, 'storm'], [PLATE_TIME, 'plate'],
];
const ENCORE = ['choice', 'cold', 'wels', 'ducks', 'storm', 'aurora', 'carp'];
// Charms wait in wreathed holes, two at a time. Going through one keeps it for the rest of the run.
// Each changes how you skate, none is just a bigger number.
export const SEAMS = 16; // so many healed holes still show their gold
export const CHARMS = ['pick', 'mirror', 'seams', 'lamp', 'hunter', 'whirl'];

export function mulberry(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export function hashSeed(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619);
  return h >>> 0;
}
export const wrap = (a) => a - TAU * Math.floor((a + Math.PI) / TAU);
const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

export const edge = (x, y) => Math.abs(x / POND.a) ** POND.n + Math.abs(y / POND.b) ** POND.n;
export function pull(x, y, m = 1) { // move a point inside the pond
  const f = edge(x, y);
  if (f <= m) return { x, y };
  const k = (m / f) ** (1 / POND.n);
  return { x: x * k, y: y * k };
}
export function rimPoint(ang) {
  const c = Math.cos(ang), s = Math.sin(ang);
  return pull(c * 2000, s * 2000, 1);
}

/** Steering value that turns a skater towards a point. */
export function steerTo(p, x, y) {
  const dx = x - p.x, dy = y - p.y;
  if (dx * dx + dy * dy < 300) return 0;
  return steerDir(p, Math.atan2(dy, dx));
}
export function steerDir(p, ang) {
  return clamp(wrap(ang - p.h) * 2.8 - p.om * 0.22, -1, 1);
}

export function segHit(ax, ay, bx, by, cx, cy, dx, dy) {
  const rx = bx - ax, ry = by - ay, sx = dx - cx, sy = dy - cy;
  const den = rx * sy - ry * sx;
  if (Math.abs(den) < 1e-9) return null;
  const t = ((cx - ax) * sy - (cy - ay) * sx) / den;
  const u = ((cx - ax) * ry - (cy - ay) * rx) / den;
  if (t < 0 || t >= 1 || u < 0 || u >= 1) return null;
  return { x: ax + rx * t, y: ay + ry * t, sin: Math.abs(den) / (Math.hypot(rx, ry) * Math.hypot(sx, sy) || 1) };
}
export function inPoly(x, y, pts, from) {
  let c = false;
  for (let i = from, j = pts.length - 1; i < pts.length; j = i++) {
    const p = pts[i], q = pts[j];
    if ((p.y > y) !== (q.y > y) && x < ((q.x - p.x) * (y - p.y)) / (q.y - p.y) + p.x) c = !c;
  }
  return c;
}

export function createGame({ seed = 1, players = 1, blade = 'classic', round = 0, charm = '' } = {}) {
  const g = {
    seed, players, round, rnd: mulberry(seed + round * 7919), t: 0, clock: 0, over: null, events: [],
    strokes: [], holes: [], seams: [], flowers: [], lanterns: [], pikes: [], carps: [], stones: [],
    current: null, cold: null, aurora: null, sched: 0, encore: PLATE_TIME + 18, nextId: 1,
    stoneAt: players === 2 ? 26 : Infinity, stoneGap: 13, flowerAt: 0, lanternAt: 0, finished: false, sk: [],
    charms: charm ? [charm] : [], bag: [], ducks: null, wels: null,
  };
  const B = BLADES[blade] || BLADES.classic;
  for (let i = 0; i < players; i++) {
    const s = i === 0 ? 1 : -1;
    g.sk.push({
      i, x: players === 2 ? 40 * s : 0, y: 385 * s, h: (-Math.PI / 2) * s, om: 0, v: 195, vx: 0, vy: -195 * s, boost: 0,
      steer: 0, side: 0, air: 1, ice: 1, score: 0, combo: 0, comboT: 0, lift: 0, ignore: 0, entry: null,
      spots: [], stroke: null, turned: 0, edgeTurn: 0, loopDir: 0, breaking: 0, breaks: 0, gasp: 0, hurt: 0, diveCross: 0,
      sideT: 0, picks: 0, B, stats: { cross: 0, below: 0, dives: 0, otherDoor: 0, eights: 0, flowers: 0, flowerMax: 0, lanterns: 0, pikes: 0, carps: 0,
        sunk: 0, maxCombo: 0, carried: 0, lowAir: 1, diveCross: 0, saved: 0, time: 0, charms: 0, ducks: 0, wels: 0 },
    });
  }
  prelude(g);
  for (const p of g.sk) startStroke(g, p);
  return g;
}

// Someone skated here before you: a drawn figure with open doors, so the very first
// seconds show the twist and there is already something to cross on both sides.
function prelude(g) {
  const eight = [], oval = [];
  for (let i = 0; i <= 90; i++) {
    const a = (i / 90) * TAU;
    eight.push({ x: Math.sin(2 * a) * 118, y: -Math.cos(a - Math.PI / 2) * 232 });
  }
  for (let i = 0; i <= 90; i++) {
    const a = (i / 90) * TAU, r = 1 + 0.07 * Math.cos(6 * a);
    oval.push({ x: Math.cos(a) * 235 * r, y: Math.sin(a) * 335 * r });
  }
  for (const pts of [eight, oval]) {
    g.strokes.push({ owner: -2, side: 0, head: 0, pts: pts.map((q) => ({ x: q.x, y: q.y, t: 9, w: 0.5, z: 0 })) });
  }
  const m = g.rnd() < 0.5 ? 1 : -1;
  if (g.players === 1) {
    openHole(g, 0, 0, -2, 21, true);
    openHole(g, 205 * m, -175, -2, 23, true);
    openHole(g, -215 * m, 150, -2, 25, true);
  } else {
    openHole(g, 205, -150, -2, 20, true);
    openHole(g, -205, 150, -2, 20, true);
  }
  for (let i = 0; i < 3; i++) spawnFlower(g);
  for (let i = 0; i < 5; i++) spawnLantern(g);
}

function startStroke(g, p) {
  p.stroke = { owner: p.i, side: p.side, head: 0, pts: [{ x: p.x, y: p.y, t: g.clock, w: 0, z: 0 }] };
  g.strokes.push(p.stroke);
}

function openHole(g, x, y, owner, life = 0, ready = false) {
  const B = g.sk[0]?.B || BLADES.classic;
  const q = pull(x, y, 0.86);
  const cooler = Math.max(0.62, 1 - g.t / 700);
  const h = {
    id: g.nextId++, x: q.x, y: q.y, owner, age: ready ? 2 : 0, rem: life || 12.5 * cooler * B.door, max: 0, r: 0,
    R: 32 * B.size, dir: 0, born: g.t, used: 0, spin: g.rnd() * TAU,
  };
  g.flowers = g.flowers.filter((f) => dist(f, h) > 46); // the flower goes down with the ice
  h.max = h.rem;
  h.r = ready ? h.R * 0.9 : 0;
  g.holes.push(h);
  return h;
}

function freeSpot(g, m, gap) {
  for (let k = 0; k < 24; k++) {
    const x = (g.rnd() * 2 - 1) * POND.a, y = (g.rnd() * 2 - 1) * POND.b, q = { x, y };
    if (edge(x, y) > m) continue;
    if (g.holes.some((h) => dist(h, q) < 75) || g.sk.some((p) => dist(p, q) < gap)) continue;
    if (g.flowers.some((f) => dist(f, q) < 60) || g.lanterns.some((f) => dist(f, q) < 110)) continue;
    return q;
  }
  return null;
}
function spawnFlower(g) {
  const near = g.flowers.length && g.rnd() < 0.4 ? g.flowers[(g.rnd() * g.flowers.length) | 0] : null;
  let q = freeSpot(g, 0.55, 110);
  if (near) { // now and then two grow side by side, for one bold loop
    const a = g.rnd() * TAU, n = { x: near.x + Math.cos(a) * 66, y: near.y + Math.sin(a) * 66 };
    if (edge(n.x, n.y) < 0.55 && !g.holes.some((h) => dist(h, n) < 60)) q = n;
  }
  if (q) g.flowers.push({ x: q.x, y: q.y, born: g.t, a: g.rnd() * TAU, id: g.nextId++ });
}
function spawnLantern(g) {
  const q = freeSpot(g, 0.75, 120);
  if (q) g.lanterns.push({ x: q.x, y: q.y, born: g.t, a: g.rnd() * TAU, id: g.nextId++ });
}

const has = (g, c) => g.charms.includes(c);
const emit = (g, type, p, data) => g.events.push({ type, p: p ? p.i : -1, x: p?.x, y: p?.y, ...data });

export const mult = (g, p) => Math.min(MAX_COMBO, 1 + (Math.max(0, p.combo - 1) >> 1)) * (g.aurora && g.aurora.on ? 2 : 1);
function bump(p, by = 1) {
  p.combo = p.comboT > 0 ? p.combo + by : by;
  p.comboT = 3.4 + p.B.window;
  p.stats.maxCombo = Math.max(p.stats.maxCombo, p.combo);
}
function hold(p) { if (p.combo) p.comboT = Math.max(p.comboT, 3.4 + p.B.window); }
function gain(g, p, pts, x, y, kind) {
  const n = Math.round(pts * mult(g, p));
  p.score += n;
  emit(g, 'gain', p, { n, x, y, kind, combo: p.combo });
}

export function step(g) {
  if (g.over) return;
  g.t += DT;
  g.clock += g.sk.every((p) => p.side) ? DT * 0.35 : DT; // lines keep longer while you are below
  schedule(g);
  for (const p of g.sk) moveSkater(g, p);
  if (g.players === 2) bumpSkaters(g);
  updateHoles(g);
  updateWorld(g);
  for (const p of g.sk) if (!g.over) { checkDoors(g, p); meters(g, p); }
}

function moveSkater(g, p) {
  const below = p.side === 1, B = p.B;
  const omMax = (below ? 3.2 : 3.8) * B.turn;
  const want = clamp(p.steer, -1, 1) * omMax;
  p.om += (want - p.om) * (1 - Math.exp(-DT * (below ? 8 : 11)));
  const dh = p.om * DT;
  p.h = wrap(p.h + dh);
  p.turned += dh;
  // Changing edges after a real curve pushes you on: eights are fast, circles are slow.
  if (Math.sign(dh) !== Math.sign(p.edgeTurn) && Math.abs(p.om) > 0.8) {
    if (Math.abs(p.edgeTurn) > 1.3) { p.boost = Math.min(80, p.boost + 62); emit(g, 'push', p); }
    p.edgeTurn = 0;
  }
  p.edgeTurn += dh;
  p.boost *= Math.exp(-DT * 0.8);
  const lazy = clamp((Math.abs(p.edgeTurn) - 5) / 8, 0, 1);
  const lean = p.om / omMax;
  let target = ((below ? 196 : 212) - 26 * lean * lean - 50 * lazy) * B.speed + p.boost;
  if (p.hurt > 0) { target *= 0.72; p.hurt -= DT; }
  if (p.gasp > 0) target *= 0.85;
  p.v += (target - p.v) * (1 - Math.exp(-DT * 3));
  const grip = 1 - Math.exp(-DT * (below ? 6 : 11));
  p.vx += (Math.cos(p.h) * p.v - p.vx) * grip;
  p.vy += (Math.sin(p.h) * p.v - p.vy) * grip;
  let nx = p.x + p.vx * DT, ny = p.y + p.vy * DT;
  if (below && g.current?.on) {
    const c = g.current, d = (nx - c.x) * -Math.sin(c.a) + (ny - c.y) * Math.cos(c.a);
    if (Math.abs(d) < c.w) { nx += Math.cos(c.a) * 78 * DT; ny += Math.sin(c.a) * 78 * DT; }
  }
  // The bank turns you gently along itself.
  if (edge(nx, ny) > 0.955) {
    const e = 0.5, gx = edge(nx + e, ny) - edge(nx - e, ny), gy = edge(nx, ny + e) - edge(nx, ny - e);
    const l = Math.hypot(gx, gy) || 1, ux = gx / l, uy = gy / l;
    const out = p.vx * ux + p.vy * uy;
    if (out > 0) {
      if (out > 110) emit(g, 'bank', p);
      p.vx -= ux * out; p.vy -= uy * out;
      const tan = Math.atan2(uy, ux) + (Math.sin(p.h - Math.atan2(uy, ux)) >= 0 ? 1 : -1) * 1.72;
      const turn = clamp(wrap(tan - p.h), -7 * DT, 7 * DT);
      if (Math.cos(p.h - Math.atan2(uy, ux)) > -0.1) p.h = wrap(p.h + turn);
    }
    const q = pull(nx, ny, 0.955);
    nx = q.x; ny = q.y;
  }
  const ox = p.x, oy = p.y;
  p.x = nx; p.y = ny;
  p.sideT += DT;
  if (p.lift > 0) p.lift -= DT;
  if (p.comboT > 0 && (p.comboT -= DT) <= 0) { if (p.combo > 2) emit(g, 'comboEnd', p, { combo: p.combo }); p.combo = 0; }
  p.stats.time = g.t;
  crossings(g, p, ox, oy);
  const pts = p.stroke.pts, last = pts[pts.length - 1];
  if (Math.hypot(p.x - last.x, p.y - last.y) >= STEP) pts.push({ x: p.x, y: p.y, t: g.clock, w: Math.abs(lean), z: 0 });
}

function crossings(g, p, ox, oy) {
  const full = p.side === 0 && Math.abs(p.turned) > 5.3;
  for (const s of g.strokes) {
    if (s.side !== 0) continue; // only lines cut into the top count, seen from either side
    const pts = s.pts;
    while (s.head < pts.length && g.clock - pts[s.head].t > LINE_LIFE) s.head++;
    const own = s === p.stroke, end = pts.length - (own ? 14 : 1);
    for (let k = s.head; k < end; k++) {
      const a = pts[k], b = pts[k + 1];
      if (a.z || Math.abs(a.x - p.x) > 24 || Math.abs(a.y - p.y) > 24) continue;
      let hit = segHit(ox, oy, p.x, p.y, a.x, a.y, b.x, b.y);
      // Coming full circle rarely cuts the line cleanly: brushing it closes the loop as well.
      if (!hit && full && own && Math.hypot(a.x - p.x, a.y - p.y) < 20) hit = { x: a.x, y: a.y };
      else if (!hit || hit.sin < 0.12) continue;
      if (p.side === 0 && g.holes.some((h) => dist(h, hit) < h.R + 16)) continue;
      cross(g, p, s, k, hit);
      return;
    }
  }
}

// Ice you have just crossed is worn: the same spot again neither pays much nor feeds the combo.
function isWorn(g, p, hit) {
  p.spots = p.spots.filter((q) => g.t - q.t < 11);
  const worn = p.spots.some((q) => q.side === p.side && dist(q, hit) < 85);
  p.spots.push({ x: hit.x, y: hit.y, t: g.t, side: p.side });
  return worn;
}
function cross(g, p, s, k, hit) {
  const worn = isWorn(g, p, hit);
  const pts = s.pts;
  for (let i = Math.max(0, k - 5); i <= Math.min(pts.length - 1, k + 5); i++) pts[i].z = p.side ? 2 : 1;
  const rival = g.players === 2 && s.owner >= 0 && s.owner !== p.i ? g.sk[s.owner] : null;
  if (rival) {
    bump(p);
    gain(g, p, 20, hit.x, hit.y, 'rival');
    p.ice = Math.min(1, p.ice + 0.06);
    if (rival.side === 0) {
      const h = openHole(g, rival.x + Math.cos(rival.h) * 165, rival.y + Math.sin(rival.h) * 165, p.i);
      h.trap = rival.i;
      emit(g, 'trap', p, { x: h.x, y: h.y, victim: rival.i });
    } else {
      const d = nearestDoor(g, rival);
      if (d) { d.rem = Math.min(d.rem, 2.6); emit(g, 'lid', p, { x: d.x, y: d.y, victim: rival.i }); }
      rival.air = Math.max(0.05, rival.air - 0.08);
    }
    return;
  }
  if (p.side === 1) { // stitching the ice from below
    p.stats.below++; p.diveCross++;
    p.stats.diveCross = Math.max(p.stats.diveCross, p.diveCross);
    if (worn) { if (!p.combo) bump(p); } else bump(p);
    p.ice = Math.min(1, p.ice + 0.03);
    gain(g, p, worn ? 8 : 30, hit.x, hit.y, worn ? 'worn' : 'below');
    if (has(g, 'pick') && !worn && ++p.picks % 3 === 0) { const h = openHole(g, hit.x, hit.y, p.i); emit(g, 'hole', p, { x: h.x, y: h.y }); }
    return;
  }
  p.stats.cross++;
  let dir = 0, value = 10, caught = [];
  if (s === p.stroke) {
    let area = 0;
    for (let i = k + 1, j = pts.length - 1; i < pts.length; j = i++) area += pts[j].x * pts[i].y - pts[i].x * pts[j].y;
    dir = Math.sign(area);
    caught = encircle(g, p, pts, k + 1);
    emit(g, 'loop', p, { from: k + 1, pts, dir });
  }
  const same = (worn || (dir !== 0 && dir === p.loopDir)) && !caught.length;
  if (dir) p.loopDir = dir;
  if (same) { hold(p); if (!p.combo) bump(p); value = worn ? 2 : 5; } else bump(p);
  gain(g, p, value, hit.x, hit.y, same ? 'worn' : 'above');
  p.ice = Math.max(0, p.ice - 0.055 * p.B.cut * (has(g, 'mirror') ? 1.3 : 1));
  const h = openHole(g, hit.x, hit.y, p.i);
  h.dir = dir; h.ang = p.h;
  p.turned = 0;
  emit(g, 'hole', p, { x: h.x, y: h.y });
  if (has(g, 'mirror') && Math.hypot(h.x, h.y) > 70 && !g.holes.some((o) => Math.hypot(o.x + h.x, o.y + h.y) < 80)) {
    const m = openHole(g, -h.x, -h.y, p.i); emit(g, 'hole', p, { x: m.x, y: m.y });
  }
}

// A closed loop reaches through the ice: it gathers flowers on top and nets fish below.
function encircle(g, p, pts, from) {
  const got = [];
  const inside = (o) => inPoly(o.x, o.y, pts, from);
  const fl = g.flowers.filter(inside);
  if (fl.length) {
    g.flowers = g.flowers.filter((f) => !fl.includes(f));
    p.stats.flowers += fl.length;
    p.stats.flowerMax = Math.max(p.stats.flowerMax, fl.length);
    p.ice = Math.min(1, p.ice + 0.09 * fl.length);
    fl.forEach((f) => { gain(g, p, 40 * fl.length * p.B.flower, f.x, f.y, 'flower'); got.push(f); });
  }
  for (const k of g.pikes) if (k.state !== 'caught' && inside(k)) {
    catchPike(g, p, k); got.push(k);
  }
  for (const c of [...g.carps]) if (inside(c)) { takeCarp(g, p, c); got.push(c); }
  if (g.wels && g.wels.calm <= 0 && inside(g.wels)) { loopWels(g, p); got.push(g.wels); }
  if (g.players === 2) for (const h of g.holes) if (h.rem > 1.6 && h.age > 1 && inside(h)) {
    h.rem = 1.6; emit(g, 'lid', p, { x: h.x, y: h.y, victim: 1 - p.i });
  }
  return got;
}
function takeCarp(g, p, c) {
  g.carps = g.carps.filter((o) => o !== c);
  p.stats.carps++; bump(p);
  gain(g, p, 150, c.x, c.y, 'carp');
}

function catchPike(g, p, k) {
  k.state = 'caught'; k.t = 13; k.chase = false; p.stats.pikes++;
  gain(g, p, 120, k.x, k.y, 'pike'); emit(g, 'netted', p, { x: k.x, y: k.y });
}
// The old catfish lies down under open holes, so nobody gets through. Three loops send it home.
function loopWels(g, p) {
  const w = g.wels; w.hp--; w.calm = 2.6; w.rest = 0; w.goal = null; bump(p);
  if (w.hp > 0) { gain(g, p, 80, w.x, w.y, 'welsHit'); emit(g, 'welsHit', p, { x: w.x, y: w.y, left: w.hp }); return; }
  g.wels = null; p.stats.wels++; p.ice = 1;
  gain(g, p, 400, w.x, w.y, 'wels');
}
function takeCharm(g, p, h) {
  g.charms.push(h.charm); p.stats.charms++;
  emit(g, 'charm', p, { x: h.x, y: h.y, charm: h.charm });
  if (h.charm === 'hunter') spawnPike(g);
  h.charm = '';
  for (const o of g.holes) if (o.charm) { o.charm = ''; o.rem = Math.min(o.rem, 1.4); }
}
/** A twist of the figure eight with the whirl charm: everything close by comes along, from both sides. */
function whirl(g, p, at) {
  const near = (o) => dist(o, at) < 270;
  for (const f of g.flowers.filter(near)) { p.stats.flowers++; p.ice = Math.min(1, p.ice + 0.09); gain(g, p, 40 * p.B.flower, f.x, f.y, 'flower'); }
  for (const l of g.lanterns.filter(near)) { p.stats.lanterns++; gain(g, p, 15, l.x, l.y, 'lantern'); }
  g.flowers = g.flowers.filter((o) => !near(o)); g.lanterns = g.lanterns.filter((o) => !near(o));
  for (const s of g.stones) if (s.warn <= 0 && near(s)) { s.gone = true; p.stats.sunk++; gain(g, p, 60, s.x, s.y, 'sunk'); }
  emit(g, 'whirl', p, { x: at.x, y: at.y });
}

export function nearestDoor(g, p) {
  let best = null, bd = Infinity;
  for (const h of g.holes) {
    if (h.r < 12 || h.plug) continue;
    const d = dist(h, p);
    if (d < bd && h.rem > (d - 30) / 215) { bd = d; best = h; }
  }
  return best;
}

function updateHoles(g) {
  const rate = g.cold?.on ? 2 : 1;
  for (const h of g.holes) {
    h.age += DT; h.rem -= DT * (h.charm ? 1 : rate);
    h.plug = !!g.wels && g.wels.calm <= 0 && dist(g.wels, h) < 46;
    const grow = clamp(h.age / 1.1, 0, 1), frz = clamp(h.rem / 2.6, 0, 1);
    h.r = h.R * (1 - (1 - grow) ** 2) * (1 + Math.min(0.32, h.age * 0.026)) * (0.45 + 0.55 * frz);
    if (h.rem <= 0) { g.seams.push({ x: h.x, y: h.y, r: h.R, a: h.spin, paid: false }); g.events.push({ type: 'sealed', p: -1, x: h.x, y: h.y, r: h.R, a: h.spin }); }
  }
  g.holes = g.holes.filter((h) => h.rem > 0);
}

function checkDoors(g, p) {
  let near = false;
  for (const h of g.holes) {
    const d = dist(h, p);
    if (h.id === p.ignore) { if (d < h.r + 26) near = true; continue; }
    if (p.lift > 0 || h.r < 12 || h.age < 0.5 || h.plug) continue;
    if (p.side === 0 && d < h.r * 0.86) { dive(g, p, h); return; }
    if (p.side === 1 && d < h.r + 12) { surface(g, p, h); return; }
  }
  if (!near && p.ignore) p.ignore = 0;
}
function dive(g, p, h) {
  const eight = h.owner === p.i && h.dir && h.dir * p.turned < -2.9;
  p.side = 1; p.sideT = 0; p.ignore = h.id; p.entry = h.id; p.entryAt = { x: h.x, y: h.y }; p.diveCross = 0;
  p.stats.dives++;
  if (!h.used) h.rem = Math.max(h.rem, 4.5); h.used++;
  if (h.charm) takeCharm(g, p, h);
  if (eight) { bump(p, 3); p.stats.eights++; p.air = 1; gain(g, p, 100, h.x, h.y, 'eight'); if (has(g, 'whirl')) whirl(g, p, h); } else hold(p);
  if (p.breaking > 0) { p.breaking = 0; p.stats.saved++; p.ice = 0.12; gain(g, p, 80, h.x, h.y - 40, 'saved'); }
  if (h.trap === p.i) { p.air = Math.max(0.15, p.air - 0.25); h.trap = -1; emit(g, 'trapped', p); }
  if (p.combo >= 5) p.stats.carried = Math.max(p.stats.carried, p.combo);
  emit(g, 'dive', p, { x: h.x, y: h.y, eight });
  startStroke(g, p);
}
function surface(g, p, h) {
  const other = h.id !== p.entry, far = p.entryAt ? Math.hypot(h.x - p.entryAt.x, h.y - p.entryAt.y) : 0;
  p.side = 0; p.sideT = 0; p.ignore = h.id; p.lift = 0.45; p.turned = 0; p.gasp = 0; p.loopDir = 0;
  h.rem = Math.min(h.rem, h.used > 1 ? 2.5 : 5); h.used++;
  p.stats.lowAir = Math.min(p.stats.lowAir, p.air);
  if (h.charm) takeCharm(g, p, h);
  if (other && far > 150) {
    p.stats.otherDoor++; bump(p);
    const brave = (1 - p.air) ** 2, before = p.air;
    gain(g, p, far * 0.09 + 60 * brave, h.x, h.y, before < 0.15 ? 'lastBreath' : 'door');
    p.air = Math.max(p.air, 0.28); // a deep gulp, so the next slip is not the end
  } else p.combo >>= 1; // back out of the door you came in by: half the combo is gone
  if (p.combo >= 5) p.stats.carried = Math.max(p.stats.carried, p.combo);
  emit(g, 'surface', p, { x: h.x, y: h.y, other, air: p.air });
  startStroke(g, p);
}

function meters(g, p) {
  const two = g.players === 2;
  const hot = 1 + Math.max(0, g.t - 15) / (two ? 42 : 190), thin = 1 + Math.max(0, g.t - 15) / (two ? 70 : 330);
  const settle = clamp(p.sideT / 3, 0.1, 1) / (two ? 1 + Math.max(0, g.t - 15) / 30 : 1); // recovery needs a moment, so hopping in and out does not pay
  if (p.side === 0) {
    p.air = Math.min(1, p.air + (DT / 6.5) * settle * (has(g, 'lamp') ? 0.6 : 1));
    p.ice = Math.max(0, p.ice - (DT / 40) * hot * p.B.iceDrain * (g.cold?.on ? 0.4 : 1));
    if (p.ice <= 0 && !p.breaking) {
      p.breaking = Math.max(1.8, 4 - p.breaks * 0.55); p.breaks++;
      emit(g, 'breaking', p);
      for (const a of [-0.9, 0, 0.9]) openHole(g, p.x + Math.cos(p.h + a) * 215, p.y + Math.sin(p.h + a) * 215, -3);
    } else if (p.breaking > 0) {
      if (p.ice > 0.03) p.breaking = 0;
      else if ((p.breaking -= DT) <= 0) end(g, p, 'ice');
    }
  } else {
    p.ice = Math.min(1, p.ice + (DT / 9) * settle);
    p.air = Math.max(0, p.air - (DT / (10.5 * p.B.air)) * thin);
    if (p.air <= 0) { p.gasp += DT; if (p.gasp > 1.3) end(g, p, 'air'); } else p.gasp = 0;
  }
}
function end(g, p, cause) {
  const d = nearestDoor(g, p);
  g.over = { loser: p.i, cause, doors: g.holes.length, dist: d ? Math.round(dist(d, p) / 20) : -1, above: Math.round(p.sideT) };
  emit(g, 'over', p, { cause });
}

function bumpSkaters(g) {
  const [a, b] = g.sk, d = dist(a, b);
  if (a.side !== b.side || a.lift > 0 || b.lift > 0 || d > 34 || d < 0.01) return;
  const ux = (b.x - a.x) / d, uy = (b.y - a.y) / d, rel = (a.vx - b.vx) * ux + (a.vy - b.vy) * uy;
  if (rel <= 0) return;
  a.vx -= ux * rel * 1.1; a.vy -= uy * rel * 1.1; b.vx += ux * rel * 1.1; b.vy += uy * rel * 1.1;
  a.h = Math.atan2(a.vy, a.vx); b.h = Math.atan2(b.vy, b.vx);
  emit(g, 'bump', a);
}

// ---- the living pond ----
function schedule(g) {
  if (g.players === 1) {
    while (g.sched < SCHEDULE.length && g.t >= SCHEDULE[g.sched][0]) trigger(g, SCHEDULE[g.sched++][1]);
    if (g.t >= g.encore) { // every event comes once before any of them comes again
      g.encore += 20;
      if (!g.bag.length) g.bag = [...ENCORE];
      trigger(g, g.bag.splice((g.rnd() * g.bag.length) | 0, 1)[0]);
    }
  } else if (g.sched === 0 && g.t > 40) { g.sched = 1; trigger(g, 'pike'); }
}
function spawnPike(g) {
  const q = rimPoint(g.rnd() * TAU);
  g.pikes.push({ x: q.x * 0.85, y: q.y * 0.85, h: g.rnd() * TAU, state: 'shadow', t: 9, goal: null, a: g.rnd() * 9 });
}
function offerCharms(g) {
  const left = CHARMS.filter((c) => !has(g, c)), pick = () => left.splice((g.rnd() * left.length) | 0, 1)[0];
  const two = [pick(), pick()], p = g.sk[0];
  let y = (g.rnd() * 2 - 1) * 200;
  if (Math.abs(p.y - y) < 150) y = p.y > 0 ? p.y - 230 : p.y + 230; // never right under your feet
  two.forEach((c, i) => {
    const at = { x: i ? 185 : -185, y };
    for (const h of g.holes) if (dist(h, at) < 105) h.rem = Math.min(h.rem, 0.5);
    const h = openHole(g, at.x, at.y, -4, 17); h.charm = c; h.R = 38;
  });
  return two;
}
export function trigger(g, what) {
  if (what === 'choice' && CHARMS.length - g.charms.length < 2) what = 'aurora';
  if ((what === 'wels' && g.wels) || (what === 'ducks' && g.ducks)) what = 'storm';
  const pair = what === 'choice' ? offerCharms(g) : null;
  g.events.push({ type: 'news', what, p: -1, pair });
  if (what === 'ducks') {
    const a = g.rnd() * TAU, m = pull(Math.cos(a) * 2000, Math.sin(a) * 2000, 0.8);
    g.ducks = { mom: m, t: 34, young: Array.from({ length: 3 }, () => ({ ...(freeSpot(g, 0.45, 100) || { x: 0, y: 0 }), state: 'wait', side: 0, a: g.rnd() * TAU })) };
  }
  if (what === 'wels') { const q = rimPoint(g.rnd() * TAU); g.wels = { x: q.x * 0.8, y: q.y * 0.8, h: 0, hp: 3, t: 50, rest: 0, calm: 3, goal: null, last: 0, a: 0 }; }
  if (what === 'stone') { g.stoneAt = g.t + 0.6; }
  if (what === 'storm') { for (let i = 0; i < 4; i++) throwStone(g, 2.8 + i * 1.1); g.stoneGap = 9; }
  if (what === 'pike' || what === 'pike2') spawnPike(g);
  if (what === 'carp') { const q = freeSpot(g, 0.5, 200) || { x: 0, y: -200 }; g.carps.push({ x: q.x, y: q.y, h: g.rnd() * TAU, t: 26, a: 0 }); }
  if (what === 'current') newCurrent(g);
  if (what === 'cold') g.cold = { warn: 4, t: 13, on: false };
  if (what === 'aurora') g.aurora = { warn: 1.5, t: 15, on: false };
  if (what === 'plate') { g.finished = true; const p = g.sk[0]; p.score += 1000; emit(g, 'gain', p, { n: 1000, kind: 'plate', combo: p.combo }); }
}
function newCurrent(g) {
  g.current = { a: g.rnd() * TAU, x: (g.rnd() - 0.5) * 160, y: (g.rnd() - 0.5) * 300, w: 105, warn: 3.5, t: 17, on: false };
}
function throwStone(g, warn = 2.6) {
  const a = g.rnd() * TAU, q = rimPoint(a), aim = g.sk[(g.rnd() * g.sk.length) | 0];
  const tx = aim.side === 0 ? aim.x * 0.5 + (g.rnd() - 0.5) * 300 : (g.rnd() - 0.5) * 340, ty = aim.side === 0 ? aim.y * 0.5 + (g.rnd() - 0.5) * 400 : (g.rnd() - 0.5) * 500;
  const h = Math.atan2(ty - q.y, tx - q.x);
  g.stones.push({ x: q.x * 0.97, y: q.y * 0.97, h, vx: Math.cos(h) * 265, vy: Math.sin(h) * 265, warn, warn0: warn, a: 0, stroke: null });
  g.events.push({ type: 'stoneWarn', p: -1, x: q.x, y: q.y });
}
function swim(o, goalA, v, turn) {
  o.h = wrap(o.h + clamp(wrap(goalA - o.h), -turn * DT, turn * DT));
  const q = pull(o.x + Math.cos(o.h) * v * DT, o.y + Math.sin(o.h) * v * DT, 0.9);
  o.x = q.x; o.y = q.y;
}
// Ducklings hop on behind you and stay, on both sides of the ice, until something hits you.
function scatterDucks(g, p) {
  if (!g.ducks) return;
  for (const d of g.ducks.young) if (d.state === 'follow') { const q = pull(p.x + (g.rnd() - 0.5) * 240, p.y + (g.rnd() - 0.5) * 240, 0.6); Object.assign(d, { state: 'wait', side: 0, x: q.x, y: q.y }); }
}
function updateDucks(g) {
  const D = g.ducks, p = g.sk[0];
  let lead = p, n = 0;
  for (const d of D.young) {
    d.a += DT;
    if (d.state === 'wait' && p.side === 0 && p.lift <= 0 && dist(d, p) < 38) { d.state = 'follow'; emit(g, 'duck', p, { x: d.x, y: d.y }); }
  }
  for (const d of D.young) if (d.state === 'follow') {
    n++; d.side = p.side;
    const l = dist(d, lead) || 1, gap = lead === p ? 44 : 30;
    if (l > gap) { d.x = lead.x + ((d.x - lead.x) / l) * gap; d.y = lead.y + ((d.y - lead.y) / l) * gap; }
    lead = d;
  }
  if (n && p.side === 0 && dist(p, D.mom) < 62) {
    D.young = D.young.filter((d) => d.state !== 'follow');
    p.stats.ducks = Math.max(p.stats.ducks, n);
    p.ice = Math.min(1, p.ice + 0.12 * n); bump(p);
    gain(g, p, 50 * n * n, D.mom.x, D.mom.y, 'ducks');
  }
  if (!n) D.t -= DT;
  if (!D.young.length || D.t <= 0) g.ducks = null;
}
function updateWels(g) {
  const w = g.wels; w.t -= DT; w.a += DT; w.calm = Math.max(0, w.calm - DT);
  if (w.rest > 0) { if ((w.rest -= DT) <= 0) w.goal = null; } else {
    if (!w.goal) {
      const open = g.holes.filter((h) => h.id !== w.last && h.rem > 4 && !h.charm).sort((a, b) => dist(a, w) - dist(b, w));
      const h = w.calm <= 0 && open[0];
      w.goal = h ? { x: h.x, y: h.y } : pull((g.rnd() * 2 - 1) * 260, (g.rnd() * 2 - 1) * 420, 0.6);
      w.last = h ? h.id : 0;
    }
    swim(w, Math.atan2(w.goal.y - w.y, w.goal.x - w.x), w.calm > 0 ? 120 : 66, 2.4);
    if (dist(w, w.goal) < 16) { if (w.last) w.rest = 3; else w.goal = null; }
  }
  for (const p of g.sk) if (p.side === 1) { // too heavy to push: you slide round it
    const d = dist(p, w) || 1;
    if (d < 58) { p.x = w.x + ((p.x - w.x) / d) * 58; p.y = w.y + ((p.y - w.y) / d) * 58; const q = pull(p.x, p.y, 0.955); p.x = q.x; p.y = q.y; }
  }
  if (w.t <= 0) g.wels = null;
}
// With the seam charm every healed hole pays once when you skate over its gold.
function collectSeams(g) {
  const p = g.sk[0];
  if (p.side || p.lift > 0) return;
  for (const s of g.seams.slice(-SEAMS)) if (!s.paid && Math.hypot(s.x - p.x, s.y - p.y) < 24) {
    s.paid = true; bump(p); p.ice = Math.min(1, p.ice + 0.05); gain(g, p, 35, s.x, s.y, 'seam');
  }
}
function updateWorld(g) {
  if (g.ducks) updateDucks(g);
  if (g.wels) updateWels(g);
  if (has(g, 'seams')) collectSeams(g);
  if (g.t > g.flowerAt) { g.flowerAt = g.t + 4; if (g.flowers.length < 4) spawnFlower(g); }
  if (g.t > g.lanternAt) { g.lanternAt = g.t + 2.6; if (g.lanterns.length < (has(g, 'lamp') ? 9 : 6)) spawnLantern(g); }
  for (const l of g.lanterns) { l.a += DT * 0.5; l.x += Math.cos(l.a) * 7 * DT; l.y += Math.sin(l.a * 0.8) * 7 * DT; }
  for (const p of g.sk) if (p.side === 1) {
    const got = g.lanterns.find((l) => dist(l, p) < 36);
    if (got) {
      g.lanterns = g.lanterns.filter((l) => l !== got);
      p.stats.lanterns++; hold(p); if (!p.combo) bump(p);
      p.air = Math.min(1, p.air + (has(g, 'lamp') ? 0.2 : 0.06));
      gain(g, p, 15, got.x, got.y, 'lantern');
    }
  }
  if (g.t > g.stoneAt) { throwStone(g); g.stoneAt = g.t + Math.max(6, g.stoneGap - g.t / 60) * (0.8 + g.rnd() * 0.5); }
  for (const s of g.stones) {
    if (s.warn > 0) { if ((s.warn -= DT) <= 0) { s.stroke = { owner: -1, side: 0, head: 0, pts: [{ x: s.x, y: s.y, t: g.clock, w: 1, z: 0 }] }; g.strokes.push(s.stroke); g.events.push({ type: 'stoneGo', p: -1, x: s.x, y: s.y }); } continue; }
    s.x += s.vx * DT; s.y += s.vy * DT; s.a += DT * 2;
    const last = s.stroke.pts[s.stroke.pts.length - 1];
    if (dist(last, s) > STEP) s.stroke.pts.push({ x: s.x, y: s.y, t: g.clock, w: 1, z: 0 });
    if (edge(s.x, s.y) > 1.02) s.gone = true;
    const h = g.holes.find((o) => o.r > 16 && dist(o, s) < o.r);
    if (h) {
      s.gone = true; g.events.push({ type: 'plop', p: h.owner, x: h.x, y: h.y });
      const o = g.sk[h.owner];
      if (o && g.players === 1) { o.stats.sunk++; gain(g, o, 60, h.x, h.y, 'sunk'); }
    }
    for (const p of g.sk) if (!s.gone && !s.hit && p.side === 0 && p.lift <= 0 && dist(p, s) < 31) {
      s.hit = true; p.hurt = 1; p.combo = 0; p.comboT = 0; p.ice = Math.max(0, p.ice - 0.14);
      p.vx += s.vx * 0.7; p.vy += s.vy * 0.7; emit(g, 'struck', p); scatterDucks(g, p);
    }
  }
  g.stones = g.stones.filter((s) => !s.gone);
  for (const k of g.pikes) {
    k.a += DT; k.t -= DT;
    if (k.state === 'caught') { if (k.t <= 0) k.state = 'hunt'; continue; }
    if ((k.state === 'shadow' || k.state === 'sated') && k.t <= 0) k.state = 'hunt';
    let prey = null, best = 340;
    if (has(g, 'hunter')) { // the tables have turned: it flees, and a touch catches it
      const p = g.sk[0], d = dist(p, k);
      if (p.side === 1 && d < 230 && k.state !== 'shadow') {
        k.chase = false; k.flee = true;
        swim(k, Math.atan2(k.y - p.y, k.x - p.x) + Math.sin(k.a * 2) * 0.6, 146, 3);
        if (d < 38) catchPike(g, p, k);
        continue;
      }
    }
    k.flee = false;
    if (k.state === 'hunt' && !has(g, 'hunter')) for (const p of g.sk) if (p.side === 1 && p.sideT > 0.8 && dist(p, k) < best) { best = dist(p, k); prey = p; }
    if (prey) {
      if (!k.chase) emit(g, 'hunted', prey, { x: k.x, y: k.y });
      k.chase = true;
      swim(k, Math.atan2(prey.y - k.y, prey.x - k.x), Math.min(178, 138 + g.t * 0.12), 2.5);
      if (dist(prey, k) < 27) {
        prey.air = Math.max(0.04, prey.air - 0.24); prey.combo = 0; prey.comboT = 0; prey.hurt = 0.7;
        k.state = 'sated'; k.t = 6; k.chase = false; emit(g, 'bite', prey); scatterDucks(g, prey);
      }
    } else {
      k.chase = false;
      if (!k.goal || dist(k, k.goal) < 60) { const q = pull((g.rnd() * 2 - 1) * 300, (g.rnd() * 2 - 1) * 460, 0.7); k.goal = q; }
      swim(k, Math.atan2(k.goal.y - k.y, k.goal.x - k.x), 74, 1.3);
    }
  }
  for (const c of [...g.carps]) {
    c.t -= DT; c.a += DT;
    const p = g.sk.find((o) => o.side === 1 && dist(o, c) < 170);
    if (p) swim(c, Math.atan2(c.y - p.y, c.x - p.x) + Math.sin(c.a * 2) * 0.7, 138, 3.4);
    else swim(c, c.h + Math.sin(c.a * 0.7) * 1.2 + (edge(c.x, c.y) > 0.7 ? 1.5 : 0), 52, 1.6);
    const q = g.sk.find((o) => o.side === 1 && dist(o, c) < 34);
    if (q) takeCarp(g, q, c); else if (c.t <= 0) g.carps = g.carps.filter((o) => o !== c);
  }
  for (const key of ['current', 'cold', 'aurora']) {
    const w = g[key];
    if (!w) continue;
    if (w.warn > 0) { if ((w.warn -= DT) <= 0) { w.on = true; g.events.push({ type: key, p: -1 }); } } else if ((w.t -= DT) <= 0) {
      w.on = false;
      if (key !== 'current') g[key] = null; else if (w.t < -12) newCurrent(g);
    }
  }
}

/** Runs a game without a screen. `drive(g, p)` returns the steering value. */
export function simulate(opts, drivers, maxT = 600) {
  const g = createGame(opts);
  while (!g.over && g.t < maxT) {
    for (const p of g.sk) p.steer = drivers[p.i](g, p);
    step(g);
    g.events.length = 0;
  }
  return g;
}
