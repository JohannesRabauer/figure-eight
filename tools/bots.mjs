// Simple players of different skill. Used for tuning and in the tests, never shipped.
import { steerTo, steerDir, nearestDoor, mulberry, edge, pull, LINE_LIFE } from '../public/js/rules.js';
const D = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

export const circle = () => () => 1;
export const wideCircle = () => () => 0.45;
export const idle = () => () => 0;
export const still = (x = 60, y = 0) => () => (g, p) => steerTo(p, x, y);
/** Wavy laps that never cross a line. */
export const waver = () => { return (g, p) => steerTo(p, Math.cos(g.t * 0.35) * 280, Math.sin(g.t * 0.35) * 430); };
/** A steady eight in the middle, over and over. */
export const metronome = () => (g, p) => (Math.floor(g.t / 2.1) % 2 ? 1 : -1);
/** Always takes the nearest door, back and forth. */
export const pingpong = () => (g, p) => { const d = g.holes.filter((h) => h.id !== p.ignore && h.r > 12).sort((a, b) => D(a, p) - D(b, p))[0]; return d ? steerTo(p, d.x, d.y) : 0.8; };

/** Someone new: wanders to random spots, notices the air late, aims badly. */
export const beginner = (seed = 1) => {
  const r = mulberry(seed); let goal = null, until = 0;
  return (g, p) => {
    if (!goal || g.t > until) { goal = pull((r() * 2 - 1) * 330, (r() * 2 - 1) * 480, 0.7); until = g.t + 0.7 + r() * 1.5; }
    if (p.side && p.air < 0.42) { const d = nearestDoor(g, p); if (d) { if (g.t > until - 0.5) until = g.t + 1; return steerTo(p, d.x + Math.sin(g.t * 2 + seed) * 34, d.y + Math.cos(g.t * 1.7) * 34); } }
    return steerTo(p, goal.x, goal.y);
  };
};

/** Knows the rhythm. skill 0..1 sets reaction, greed and how well exits are planned. */
export const skater = (skill = 1, seed = 1, hunt = 0) => {
  const r = mulberry(seed * 31 + 7); let hold = 0, val = 0;
  const lag = 0.08 + (1 - skill) * 0.22;
  return (g, p) => {
    if (g.t < hold) return val;
    hold = g.t + lag;
    val = think(g, p, skill, r, hunt);
    return val;
  };
};
/** Skates eights on purpose: loop, change edge, loop back, dive through the middle. */
export const eighter = (seed = 1) => {
  const base = skater(0.6, seed); let last = 0;
  return (g, p) => {
    if (p.side || p.breaking) return base(g, p);
    const h = [...g.holes].reverse().find((q) => q.owner === p.i && q.dir && q.age < 3.2);
    if (!h || p.air < 0.45) return p.ice > 0.35 && !h ? (last = last || 0.8) : base(g, p);
    last = -h.dir * 0.8;
    return Math.abs(p.turned) < 3.3 ? -h.dir * 0.9 : steerTo(p, h.x, h.y);
  };
};
function think(g, p, skill, r, hunt) {
  const doors = g.holes.filter((h) => h.r > 10 && h.id !== p.ignore);
  let best = 0, bs = -1e9;
  const live = [], reach = 60 + 200 * (0.9 + skill * 1.3);
  for (const st of g.strokes) if (!st.side) for (let k = st.head; k < st.pts.length - (st === p.stroke ? 14 : 1); k += 2) {
    const q = st.pts[k];
    if (!q.z && g.clock - q.t < LINE_LIFE && Math.abs(q.x - p.x) < reach && Math.abs(q.y - p.y) < reach) live.push(q.x, q.y, st);
  }
  // Look ahead along a handful of arcs and score what each one meets.
  const n = skill > 0.6 ? 9 : 5, horizon = 0.9 + skill * 1.3;
  const om = p.side ? 3.2 : 3.8;
  for (let i = 0; i < n; i++) {
    const s = -1 + (2 * i) / (n - 1);
    let x = p.x, y = p.y, h = p.h, v = 0;
    const seen = new Set();
    for (let t = 0; t < horizon; t += 0.08) {
      h += s * om * 0.08; const ox = x, oy = y; x += Math.cos(h) * 208 * 0.08; y += Math.sin(h) * 208 * 0.08;
      const w = 1 - t / (horizon * 1.4);
      if (edge(x, y) > 0.93) { v -= 25 * w; break; }
      for (const o of doors) if (Math.hypot(o.x - x, o.y - y) < o.r + (p.side ? 8 : 0)) {
        if (p.side) v += (p.air < 0.45 ? 400 : p.air < 0.7 && p.ice > 0.7 ? 60 : -60) * w;
        else { const exits = o.rem > 9 ? 1 : doors.filter((q) => q !== o && q.rem > 6).length; if (!exits && !p.breaking) { v -= 200 * w; t = 99; break; } v += (p.breaking ? 900 : p.ice < 0.45 && p.air > 0.6 ? 220 : p.air < 0.55 ? -200 : exits > 0 && p.ice < 0.8 ? 90 : -40) * w; }
        t = 99; break;
      }
      if (t > 90) break;
      for (let k = 0; k < live.length; k += 3) if (Math.abs(live[k] - x) < 9 && Math.abs(live[k + 1] - y) < 9 && !seen.has(live[k + 2])) {
        seen.add(live[k + 2]); if (hunt && live[k + 2].owner === 1 - p.i) v += hunt * w; v += (p.side ? 45 : p.ice > 0.3 ? 38 : -30) * w;
      }
      if (p.side) { for (const l of g.lanterns) if (!seen.has(l) && Math.hypot(l.x - x, l.y - y) < 32) { seen.add(l); v += 25 * w; } }
      for (const k of g.pikes) if (p.side && k.state !== 'caught' && Math.hypot(k.x - x, k.y - y) < 60) v -= 30 * w;
      for (const st of g.stones) if (!p.side && st.warn < t && Math.hypot(st.x + st.vx * t - x, st.y + st.vy * t - y) < 45) v -= 60 * w;
    }
    v += r() * (1 - skill) * 60 - Math.abs(s) * 2;
    if (v > bs) { bs = v; best = s; }
  }
  // Nothing in reach: head for the door in need, otherwise keep a loop going.
  if (p.side) {
    const reach = g.holes.filter((h) => h.r > 11 && h.rem > D(h, p) / 170 + 0.3 && (h.id !== p.ignore || D(h, p) > 70)).sort((a, b) => D(a, p) - D(b, p));
    const last = Math.max(0, ...reach.map((h) => h.rem - D(h, p) / 170)), air = p.air * 9 / (1 + g.t / 330);
    if (reach.length && p.sideT > 1 && (last < 0.5 + 1.4 * skill || air < D(reach[0], p) / 170 + 0.8 + 1.4 * skill)) return steerTo(p, reach[0].x, reach[0].y);
  }
  if (!p.side && (p.breaking || p.ice < 0.35)) { const d = doors.filter((h) => h.rem > 1).sort((a, b) => D(a, p) - D(b, p))[0]; if (d && p.air > 0.35) return steerTo(p, d.x, d.y); }
  if (!p.side && bs < 20) return p.loopDir > 0 ? -0.75 : 0.75;
  return best;
}
