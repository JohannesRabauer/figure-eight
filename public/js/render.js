// Draws the pond as a Delft plate cut from paper: cobalt on white above, cream on cobalt below, dark ink around everything.
import { drawFigure, drawHat, charmIcon } from './figures.js';
import { POND, LINE_LIFE, rimPoint, nearestDoor, mult, mulberry, SEAMS } from './rules.js';
const TAU = Math.PI * 2;
export const INK = { line: '#2b1b33', paper: '#fff6e0', deep: '#1f4f8f', wash: '#a9c2e2', night: '#14204f', glow: '#fff6e0', gold: '#f5b52e', p1: '#c8324f', p2: '#1f6f96', p1lit: '#ff9fb1', p2lit: '#8fdcf5', green: '#5f9c86', lamp: '#ffd98a', orange: '#f07a3c' };
export const DISPLAY = 'Rockwell,"Rockwell Nova","Roboto Slab","Noto Serif",Cambria,Georgia,serif';
const TEXT = '"Gill Sans","Gill Sans MT","Gill Sans Nova","Trebuchet MS","Noto Sans",system-ui,sans-serif';
// Every finished plate gets a new glaze: cobalt, then manganese purple, then green, like the old potters had.
const GLAZE = [
  { ink: '#1f4f8f', soft: '#a9c2e2', top: ['#d5e3f0', '#e8f0f6', '#f8fafa'], low: ['#15306b', '#1d428a', '#2856a5'] },
  { ink: '#6d3a7c', soft: '#d3b4d8', top: ['#e5d5ea', '#f0e6f3', '#fcf8fa'], low: ['#3a1f55', '#52306e', '#6a4188'] },
  { ink: '#1f6b58', soft: '#a9d2c0', top: ['#d2e8dc', '#e5f2ea', '#f8fbf7'], low: ['#0f3f3e', '#175550', '#236c62'] },
];
const rimPath = Array.from({ length: 145 }, (_, i) => rimPoint((i / 144) * TAU));
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

function pondPath(c, k = 0) {
  c.beginPath();
  for (const [i, q] of rimPath.entries()) { const l = Math.hypot(q.x, q.y), f = (l + k) / l; c[i ? 'lineTo' : 'moveTo'](q.x * f, q.y * f); }
  c.closePath();
}
// evenly spaced spots along the rim, with the outward angle
const rimSpots = (() => {
  const pts = Array.from({ length: 1441 }, (_, i) => rimPoint((i / 1440) * TAU));
  let len = 0; const acc = [0];
  for (let i = 1; i < pts.length; i++) acc.push((len += dist(pts[i], pts[i - 1])));
  const n = 56, out = [];
  for (let k = 0, i = 0; k < n; k++) {
    while (acc[i] < (k / n) * len) i++;
    const a = pts[Math.max(0, i - 1)], b = pts[i + 1], t = Math.atan2(b.y - a.y, b.x - a.x);
    out.push({ x: pts[i].x, y: pts[i].y, a: t - Math.PI / 2 });
  }
  return out;
})();
const crackSet = (() => {
  const r = mulberry(77), out = [];
  for (let i = 0; i < 26; i++) {
    let q = rimPoint(r() * TAU), a = Math.atan2(-q.y, -q.x) + (r() - 0.5);
    const line = [q], n = 8 + ((r() * 9) | 0);
    for (let k = 0; k < n; k++) { a += (r() - 0.5) * 1.1; q = { x: q.x + Math.cos(a) * 34, y: q.y + Math.sin(a) * 34 }; line.push(q); }
    out.push(line);
  }
  return out;
})();

/** The empty plate, one side, in world units. Flat layers of paper, no shading. */
export function paintPlate(c, side, glaze = 0) {
  const G = GLAZE[glaze % GLAZE.length], ink = side ? '#cfe0f5' : G.ink, soft = side ? 'rgba(207,224,245,.35)' : G.soft;
  c.save(); c.translate(7, 10); pondPath(c, 42); c.fillStyle = side ? 'rgba(8,8,30,.45)' : 'rgba(43,27,51,.22)'; c.fill(); c.restore();
  pondPath(c, 41); c.fillStyle = side ? G.low[0] : '#fffdf4'; c.fill();
  c.lineWidth = 6; c.strokeStyle = INK.line; c.stroke();
  for (const [i, m] of rimSpots.entries()) {
    c.save(); c.translate(m.x, m.y); c.rotate(m.a); c.translate(20, 0);
    c.strokeStyle = ink; c.fillStyle = ink; c.lineWidth = 2;
    if (i % 4 === 0) {
      for (let k = 0; k < 5; k++) { c.rotate(TAU / 5); c.beginPath(); c.ellipse(7, 0, 5.5, 4, 0, 0, TAU); c.fillStyle = k % 2 ? ink : soft; c.fill(); }
      c.beginPath(); c.arc(0, 0, 3.4, 0, TAU); c.fillStyle = INK.gold; c.fill();
    } else if (i % 2) {
      c.beginPath(); c.moveTo(-9, -22); c.bezierCurveTo(10, -14, 10, 14, -9, 22); c.stroke();
      for (const d of [-1, 1]) { c.beginPath(); c.ellipse(4, d * 9, 8, 3.4, d * 0.9, 0, TAU); c.fillStyle = soft; c.fill(); c.stroke(); }
    } else { c.beginPath(); c.arc(0, 0, 9, 0, TAU); c.stroke(); c.beginPath(); c.arc(0, 0, 4, 0, TAU); c.fill(); }
    c.restore();
  }
  const tone = side ? G.low : G.top;
  pondPath(c, 3); c.fillStyle = tone[0]; c.fill();
  c.save(); c.clip();
  pondPath(c, side ? -70 : -16); c.fillStyle = tone[1]; c.fill();
  pondPath(c, side ? -170 : -62); c.fillStyle = tone[2]; c.fill();
  const r = mulberry(side ? 5 : 11);
  c.lineWidth = side ? 2 : 1.2; c.strokeStyle = side ? 'rgba(255,246,224,.07)' : 'rgba(31,79,143,.13)';
  if (side) for (let y = -POND.b, n = 0; y < POND.b; y += 42, n++) for (let x = -POND.a + (n & 1) * 37; x < POND.a; x += 74) { c.beginPath(); c.arc(x, y, 30, 0.3, Math.PI - 0.3); c.stroke(); }
  else {
    for (let i = 0; i < 34; i++) { // fine crackle in the glaze
      let x = (r() * 2 - 1) * POND.a, y = (r() * 2 - 1) * POND.b, a = r() * TAU;
      c.beginPath(); c.moveTo(x, y);
      for (let k = 0; k < 6; k++) { a += (r() - 0.5) * 1.3; x += Math.cos(a) * 34; y += Math.sin(a) * 34; c.lineTo(x, y); }
      c.stroke();
    }
    c.strokeStyle = 'rgba(255,255,255,.95)'; c.lineWidth = 9; c.lineCap = 'round'; // light on the ice, always from the top left
    for (const [x, y, l] of [[-250, -400, 90], [-215, -385, 40], [120, 250, 70], [155, 262, 30], [-150, 60, 50], [190, -190, 56]]) { c.beginPath(); c.moveTo(x, y); c.lineTo(x + l, y - l); c.stroke(); }
  }
  c.restore();
  pondPath(c, 3); c.lineWidth = 5; c.strokeStyle = INK.line; c.stroke();
}
// Above, the plate lies on a warm winter table; below, everything around it is night.
function paintTiles(c, W, H, side) {
  c.fillStyle = side ? '#1b1a3d' : '#f3cf97'; c.fillRect(0, 0, W, H);
  const z = 78; c.strokeStyle = side ? 'rgba(255,246,224,.07)' : 'rgba(43,27,51,.10)'; c.fillStyle = c.strokeStyle; c.lineWidth = 2;
  for (let x = (W % z) / 2 - z; x < W + z; x += z) for (let y = (H % z) / 2 - z; y < H + z; y += z) {
    c.strokeRect(x, y, z, z);
    for (let k = 0; k < 4; k++) { c.save(); c.translate(x, y); c.rotate((k * TAU) / 4); c.beginPath(); c.ellipse(11, 11, 8, 3, Math.PI / 4, 0, TAU); c.fill(); c.restore(); }
  }
}
function strokeLine(c, s, from, color, scale) {
  c.strokeStyle = color; c.lineCap = 'round';
  for (let i = Math.max(1, from); i < s.pts.length; i++) {
    const a = s.pts[i - 1], b = s.pts[i];
    c.lineWidth = (1.6 + 2.6 * (b.w || 0)) * scale; c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); c.stroke();
  }
}
/** The finished drawing on one side of a plate, for the end screen and the shelf. */
export function drawKeepsake(canvas, strokes, side, seams = [], { glaze = 0, duel = false } = {}) {
  const c = canvas.getContext('2d'), s = canvas.height / 1222;
  c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, canvas.width, canvas.height);
  c.setTransform(s, 0, 0, s, canvas.width / 2, canvas.height / 2 - 4 * s);
  paintPlate(c, side, glaze);
  for (const q of seams.slice(-30)) seam(c, q, 0.9);
  if (side) { c.globalAlpha = 0.22; for (const l of strokes) if (!l.side) strokeLine(c, l, 1, '#8db8ee', 1); c.globalAlpha = 1; }
  for (const l of strokes) if (l.side === side && l.owner !== -1) {
    c.globalAlpha = l.owner === -2 ? 0.3 : 0.85;
    strokeLine(c, l, 1, lineColor(l.owner, side, duel, glaze), 1.4);
  }
  c.globalAlpha = 1; c.setTransform(1, 0, 0, 1, 0, 0);
}
function lineColor(owner, side, duel, glaze = 0) {
  if (owner === -1 || (duel && owner < 0)) return side ? '#a9b7d8' : '#8a7f95';
  if (duel && owner >= 0) return owner ? (side ? INK.p2lit : INK.p2) : side ? INK.p1lit : INK.p1;
  return side ? INK.glow : GLAZE[glaze % GLAZE.length].ink;
}
function seam(c, q, alpha = 0.8) { // a healed hole leaves gold, like mended china
  c.save(); c.translate(q.x, q.y); c.rotate(q.a); c.globalAlpha *= alpha; c.lineCap = 'round'; c.lineJoin = 'round';
  c.beginPath(); c.moveTo(-q.r, 3); c.lineTo(-q.r * 0.45, -5); c.lineTo(0, 4); c.lineTo(q.r * 0.5, -6); c.lineTo(q.r, 2); c.moveTo(0, 4); c.lineTo(5, q.r * 0.7); c.moveTo(-q.r * 0.45, -5); c.lineTo(-q.r * 0.6, -q.r * 0.6); c.lineWidth = 6; c.strokeStyle = INK.line; c.globalAlpha *= 0.5; c.stroke(); c.globalAlpha /= 0.5; c.lineWidth = 3.4; c.strokeStyle = '#d99a1c'; c.stroke(); c.restore();
}

export function createView(canvas) {
  const ctx = canvas.getContext('2d');
  const V = { W: 0, H: 0, dpr: 1, s: 1, cx: 0, cy: 0, rot: false, L: null, side: 0, shake: 0, reduce: false, time: 0, glaze: 0, up: { x: 0, y: -1 }, z: 1 };
  let base = [], scar = [], drawn = new Map(), parts = [], floats = [], loops = [], wipe = null, skins = [], duel = false, cheer = 0;

  V.resize = (W, H, dpr, safe, players) => {
    dpr = Math.min(dpr, 2, Math.sqrt(4.2e6 / (W * H)));
    Object.assign(V, { W, H, dpr });
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    const land = W > H; V.rot = land;
    const pw = land ? 1206 : 846, ph = land ? 846 : 1206;
    let top, bot, side = safe.x;
    const short = land && H < 520;
    if (!land) { top = safe.t + (players === 2 ? 74 : 86); bot = safe.b + 78; } else { top = safe.t + 6; bot = short ? safe.b + 6 : safe.b + 74; side = safe.x + 132; }
    V.s = Math.min((W - (land ? side * 2 : 4)) / pw, (H - top - bot) / ph);
    V.cx = W / 2; V.cy = top + (H - top - bot) / 2;
    V.L = { land, short, top, bot, safe, left: V.cx - (pw * V.s) / 2, right: V.cx + (pw * V.s) / 2, pondTop: V.cy - (ph * V.s) / 2, pondBottom: V.cy + (ph * V.s) / 2 };
    V.up = land ? { x: -1, y: 0 } : { x: 0, y: -1 }; V.z = clamp(0.54 / V.s, 0.95, 1.35); // small screens get a bigger skater
    paintBase();
    scar = [layer(), layer()]; for (const o of scar) world(o.getContext('2d'));
    drawn = new Map();
  };
  function paintBase() { base = [0, 1].map((sd) => { const o = layer(), c = o.getContext('2d'); c.scale(V.dpr, V.dpr); paintTiles(c, V.W, V.H, sd); world(c); paintPlate(c, sd, V.glaze); return o; }); }
  V.setGlaze = (n) => { if (n !== V.glaze) { V.glaze = n; paintBase(); wipeScars(); } };
  const wipeScars = () => { for (const o of scar) { const c = o.getContext('2d'); c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, o.width, o.height); c.restore(); } };
  V.cheer = (n = 1) => { cheer = Math.max(cheer, n); };
  V.mood = (i, face, secs) => { const k = skins[i]; if (k) { k.face = face; k.till = V.time + secs; } };
  const layer = () => { const o = document.createElement('canvas'); o.width = canvas.width; o.height = canvas.height; return o; };
  function world(c, jx = 0, jy = 0) {
    const k = V.s * V.dpr, x = (V.cx + jx) * V.dpr, y = (V.cy + jy) * V.dpr;
    if (V.rot) c.setTransform(0, k, -k, 0, x, y); else c.setTransform(k, 0, 0, k, x, y);
  }
  V.toScreen = (x, y) => (V.rot ? { x: V.cx - y * V.s, y: V.cy + x * V.s } : { x: V.cx + x * V.s, y: V.cy + y * V.s });
  V.toWorld = (x, y) => (V.rot ? { x: (y - V.cy) / V.s, y: (V.cx - x) / V.s } : { x: (x - V.cx) / V.s, y: (y - V.cy) / V.s });
  V.dirToWorld = (a) => (V.rot ? a - Math.PI / 2 : a);

  V.begin = (g) => {
    parts = []; floats = []; loops = []; wipe = null; V.side = 0; V.shake = 0; cheer = 0; duel = g.players === 2; V.setGlaze(0); drawn = new Map();
    skins = g.sk.map((p) => ({ scarf: Array.from({ length: 6 }, () => ({ x: p.x, y: p.y })), lens: 0, phase: 0, face: '', till: 0, tilt: 0 }));
    wipeScars();
  };
  V.wipeTo = (side, x, y) => { if (side === V.side) return; wipe = V.reduce ? null : { from: V.side, x, y, t: 0 }; V.side = side; };
  V.float = (x, y, text, size, side, color) => { if (floats.length > 14) floats.shift(); floats.push({ x, y, text, size, side, color, t: 0 }); };
  V.burst = (x, y, n, side, kind, spread = 130) => {
    if (V.reduce) n = Math.ceil(n / 3);
    for (let i = 0; i < n && parts.length < 260; i++) { const a = Math.random() * TAU, v = spread * (0.3 + Math.random() * 0.9); parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 0, life: 0.4 + Math.random() * 0.5, side, kind, a }); }
  };
  V.loop = (pts, from, side) => { loops.push({ pts: pts.slice(from), t: 0, side }); };

  function updateScars(g) {
    for (const s of g.strokes) {
      const from = drawn.get(s) || 1;
      if (from >= s.pts.length) continue;
      const c = scar[s.side].getContext('2d'); c.globalAlpha = s.side ? 0.17 : 0.13;
      strokeLine(c, s, from, lineColor(s.owner, s.side, duel, V.glaze), 0.8);
      c.globalAlpha = 1; drawn.set(s, s.pts.length);
    }
  }

  V.frame = (g, dt, info) => {
    V.time += dt; cheer = Math.max(0, cheer - dt * 0.9);
    updateScars(g);
    animate(g, dt);
    const j = V.reduce ? 0 : V.shake; V.shake *= Math.exp(-dt * 9);
    const jx = (Math.random() - 0.5) * j, jy = (Math.random() - 0.5) * j;
    if (wipe) {
      wipe.t += dt / 0.42;
      scene(g, wipe.from, jx, jy);
      const e = 1 - (1 - Math.min(1, wipe.t)) ** 2, r = (e * 1.15 * Math.hypot(V.W, V.H)) / V.s;
      ctx.save(); world(ctx, jx, jy); ctx.beginPath(); ctx.arc(wipe.x, wipe.y, r, 0, TAU); ctx.clip();
      scene(g, V.side, jx, jy); ctx.restore();
      world(ctx, jx, jy); ctx.beginPath(); ctx.arc(wipe.x, wipe.y, r, 0, TAU); ctx.lineWidth = 16; ctx.strokeStyle = INK.line; ctx.stroke(); ctx.lineWidth = 7; ctx.strokeStyle = INK.gold; ctx.stroke();
      if (wipe.t >= 1) wipe = null;
    } else scene(g, V.side, jx, jy);
    if (g.players === 2 && V.side === 0) lenses(g, jx, jy, dt);
    world(ctx, jx, jy);
    for (const p of g.sk) if (p.side) thread(g, p);
    for (const l of loops) if (l.side === V.side) loopGlow(l, dt);
    loops = loops.filter((l) => l.t < 1);
    if (info.pointer) aim(info.pointer);
    if (info.signs) sign(g, info);
    drawFloats(dt);
    if (!info.demo) hud(g, info);
  };

  function lenses(g, jx, jy, dt) {
    for (const p of g.sk) {
      const k = skins[p.i]; k.lens += ((p.side ? 175 : 0) - k.lens) * Math.min(1, dt * 9);
      if (k.lens < 6) continue;
      ctx.save(); world(ctx, jx, jy); ctx.beginPath(); ctx.arc(p.x, p.y, k.lens, 0, TAU); ctx.clip(); scene(g, 1, jx, jy); ctx.restore();
      world(ctx, jx, jy); ctx.beginPath(); ctx.arc(p.x, p.y, k.lens, 0, TAU); ctx.lineWidth = 13; ctx.strokeStyle = INK.line; ctx.stroke(); ctx.lineWidth = 6; ctx.strokeStyle = p.i ? INK.p2 : INK.p1; ctx.stroke();
    }
  }
  function animate(g, dt) {
    for (const p of g.sk) {
      const k = skins[p.i]; k.phase += dt * 7;
      const f = (p.side ? -1 : 1) * 40 * V.z; let hx = p.x + V.up.x * f, hy = p.y + V.up.y * f;
      const sx = -Math.sin(p.h) * Math.sign(p.om), sy = Math.cos(p.h) * Math.sign(p.om); // lean into the curve, as seen on screen
      k.tilt += (((V.rot ? -sy : sx) * Math.min(1, Math.abs(p.om) / 3.5)) * 0.42 - k.tilt) * Math.min(1, dt * 10);
      for (const [i, q] of k.scarf.entries()) {
        const w = Math.sin(V.time * 9 - i) * 1.6, dx = q.x - hx + Math.cos(p.h + Math.PI / 2) * w, dy = q.y - hy + Math.sin(p.h + Math.PI / 2) * w, l = Math.hypot(dx, dy) || 1, m = 10 * V.z;
        q.x = hx + (dx / l) * m; q.y = hy + (dy / l) * m; hx = q.x; hy = q.y;
      }
      if (g.over) continue;
      const lean = Math.abs(p.om) / 3.5;
      if (p.side === 0 && p.lift <= 0 && Math.random() < lean * 0.7 && !V.reduce) { const a = p.h + Math.PI / 2 * -Math.sign(p.om) + (Math.random() - 0.5); parts.push({ x: p.x, y: p.y, vx: Math.cos(a) * 90 + p.vx * 0.3, vy: Math.sin(a) * 90 + p.vy * 0.3, t: 0, life: 0.35, side: 0, kind: 'ice', a }); }
      if (p.side === 1 && Math.random() < 0.14) parts.push({ x: p.x, y: p.y, vx: (Math.random() - 0.5) * 24, vy: (Math.random() - 0.5) * 24, t: 0, life: 1.1, side: 1, kind: 'bubble', a: 0 });
    }
    for (const q of parts) { q.t += dt; q.x += q.vx * dt; q.y += q.vy * dt; q.vx *= 0.96; q.vy *= 0.96; }
    parts = parts.filter((q) => q.t < q.life);
  }

  function scene(g, side, jx, jy) {
    const c = ctx; c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(base[side], 0, 0); c.drawImage(scar[side], 0, 0);
    world(c, jx, jy);
    const last = g.seams.slice(-SEAMS); for (const [i, q] of last.entries()) seam(c, q, Math.min(0.75, (i + 1 + SEAMS - last.length) / SEAMS)); // older gold fades
    if (side) below(c, g); else above(c, g);
    for (const q of parts) if (q.side === side) {
      const a = 1 - q.t / q.life; c.globalAlpha = a;
      if (q.kind === 'bubble') { c.strokeStyle = INK.glow; c.lineWidth = 2.5; c.beginPath(); c.arc(q.x, q.y, 4 + q.t * 4, 0, TAU); c.stroke(); } else {
        c.fillStyle = q.kind === 'gold' ? INK.gold : q.kind === 'light' ? INK.lamp : side ? INK.glow : '#86a9d6'; c.save(); c.translate(q.x, q.y); c.rotate(q.a + q.t * 5); const z = q.kind === 'ice' ? 7 : 11; c.fillRect(-z / 2, -z / 3, z, z / 1.6); if (z > 7) { c.strokeStyle = INK.line; c.lineWidth = 2; c.strokeRect(-z / 2, -z / 3, z, z / 1.6); } c.restore();
      }
    }
    c.globalAlpha = 1;
  }
  function liveLines(c, g, side) {
    c.lineCap = 'round';
    for (const s of g.strokes) if (s.side === 0) {
      const n = s.pts.length;
      for (let i = Math.max(1, s.head + 1); i < n; i++) {
        const a = s.pts[i - 1], b = s.pts[i], life = 1 - (g.clock - b.t) / LINE_LIFE;
        if (life <= 0) continue;
        const f = Math.min(1, life * 2.4);
        if (b.z || a.z) { if (!side) continue; if (b.z !== 2) continue; c.globalAlpha = f * 0.7; c.strokeStyle = INK.gold; c.lineWidth = 3; } else if (side) { // glowing through the ice
          c.globalAlpha = f * 0.16; c.strokeStyle = lineColor(s.owner, 1, duel); c.lineWidth = 17; c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); c.stroke();
          c.globalAlpha = f; c.strokeStyle = lineColor(s.owner, 1, duel); c.lineWidth = 4 + 2 * b.w;
        } else { c.globalAlpha = 0.15 + f * 0.85; c.strokeStyle = lineColor(s.owner, 0, duel, V.glaze); c.lineWidth = 3 + 3 * b.w; }
        c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); c.stroke();
        if (s.owner === 1 && i % 4 === 0) { c.fillStyle = c.strokeStyle; c.save(); c.translate(b.x, b.y); c.rotate(Math.PI / 4); c.fillRect(-5, -5, 10, 10); c.restore(); }
      }
    }
    c.globalAlpha = 1;
  }
  function holeShape(c, h, r) {
    c.beginPath();
    for (let i = 0; i <= 11; i++) { const a = h.spin + (i / 11) * TAU, k = r * (1 + 0.13 * Math.sin((i % 11) * 2.4 + h.spin * 5)); c[i ? 'lineTo' : 'moveTo'](h.x + Math.cos(a) * k, h.y + Math.sin(a) * k); }
    c.closePath();
  }
  function timer(c, h, color) {
    const f = clamp(h.rem / Math.max(12, h.max), 0, 1), soon = h.rem < 3;
    c.strokeStyle = color; c.lineCap = 'butt'; c.setLineDash(soon ? [8, 7] : []); c.beginPath(); c.arc(h.x, h.y, h.R * 1.45, -Math.PI / 2, -Math.PI / 2 + TAU * f); c.lineWidth = 11; const col = c.strokeStyle; c.strokeStyle = INK.line; if (!soon) c.stroke(); c.lineWidth = 6; c.strokeStyle = col; c.stroke(); c.setLineDash([]);
  }
  function current(c, g, side) {
    const w = g.current; if (!w || (!w.on && w.warn <= 0)) return;
    c.save(); pondPath(c); c.clip(); c.translate(w.x, w.y); c.rotate(w.a); c.strokeStyle = side ? '#bfe3ff' : INK.deep; c.lineCap = 'round';
    const al = (w.on ? 0.5 : 0.25) * (side ? 1 : 0.35);
    for (let i = 0; i < 26; i++) { const y = ((i * 53) % (w.w * 2)) - w.w, sp = w.on ? 190 : 70, x = ((i * 211 + V.time * sp) % 1300) - 650; c.globalAlpha = al * (1 - Math.abs(x) / 700); c.lineWidth = 2.5; c.beginPath(); c.moveTo(x, y); c.bezierCurveTo(x + 18, y - 7, x + 36, y + 7, x + 54, y); c.lineTo(x + 46, y - 6); c.moveTo(x + 54, y); c.lineTo(x + 46, y + 6); c.stroke(); }
    c.restore(); c.globalAlpha = 1;
  }
  function sky(c, g, side) {
    if (g.aurora) {
      c.save(); pondPath(c); c.clip(); const al = g.aurora.on ? Math.min(1, g.aurora.t) : 0.3;
      for (let k = 0; k < 3; k++) {
        c.beginPath(); const off = -330 + k * 260;
        for (let x = -400; x <= 400; x += 40) c.lineTo(x, off + Math.sin(x * 0.009 + V.time * 0.7 + k) * 60);
        for (let x = 400; x >= -400; x -= 40) c.lineTo(x, off + 150 + Math.sin(x * 0.011 + V.time * 0.5 + k) * 50);
        c.globalAlpha = al * (side ? 0.2 : 0.24); c.fillStyle = ['#5fd1a4', '#a58be0', '#69c6df'][k]; c.fill();
      }
      c.restore(); c.globalAlpha = 1;
    }
    if (g.cold) { const al = g.cold.on ? 1 : 0.45; pondPath(c, -14); c.strokeStyle = side ? 'rgba(220,240,255,.6)' : '#fff'; c.globalAlpha = al; c.lineWidth = 38; c.stroke(); c.lineWidth = 3; c.strokeStyle = side ? INK.glow : INK.deep;
      for (const [i, m] of rimSpots.entries()) { const l = 26 + ((i * 17) % 23); c.beginPath(); c.moveTo(m.x, m.y); c.lineTo(m.x - Math.cos(m.a) * l, m.y - Math.sin(m.a) * l); for (const d of [-0.6, 0.6]) { c.moveTo(m.x - Math.cos(m.a) * l * 0.5, m.y - Math.sin(m.a) * l * 0.5); c.lineTo(m.x - Math.cos(m.a) * l * 0.5 - Math.cos(m.a + d) * 12, m.y - Math.sin(m.a) * l * 0.5 - Math.sin(m.a + d) * 12); } c.stroke(); }
      c.globalAlpha = 1; }
  }
  const TINT = [[255, 255, 255, 0], [255, 226, 170, 0.26], [240, 178, 170, 0.28], [120, 140, 200, 0.3], [190, 225, 215, 0.24], [255, 255, 255, 0]];
  function above(c, g) {
    const u = (g.t / 60) % 5, i = u | 0, f = u - i, q = TINT[i].map((v, k) => v + (TINT[i + 1][k] - v) * f);
    if (q[3] > 0.01) { pondPath(c); c.fillStyle = `rgba(${q[0] | 0},${q[1] | 0},${q[2] | 0},${q[3]})`; c.fill(); }
    // what swims below shows as a shadow
    c.globalAlpha = 0.3; for (const k of g.pikes) fish(c, k, 1.4, INK.deep, k.state === 'caught');
    c.globalAlpha = 0.6; for (const k of g.carps) fish(c, k, 1.1, INK.orange, false);
    if (g.wels) { c.globalAlpha = 0.42; wels(c, g.wels, true); }
    for (const l of g.lanterns) { c.globalAlpha = 0.3; c.fillStyle = INK.lamp; c.beginPath(); c.arc(l.x, l.y, 13, 0, TAU); c.fill(); }
    c.globalAlpha = 1;
    current(c, g, 0);
    const weak = 1 - Math.min(...g.sk.map((p) => p.ice)), breaking = g.sk.some((p) => p.breaking > 0);
    c.strokeStyle = INK.line; c.lineJoin = 'round';
    for (const [k, line] of crackSet.entries()) { const grow = clamp(weak * 1.5 - 0.35 - k / 60, 0, 1), n = Math.ceil(line.length * grow); if (n < 2) continue; c.globalAlpha = breaking ? 0.95 : 0.55; c.lineWidth = breaking ? 5 : 1 + grow * 2; c.beginPath(); for (let m = 0; m < n; m++) c.lineTo(line[m].x, line[m].y); c.stroke(); }
    c.globalAlpha = 1;
    liveLines(c, g, 0);
    for (const h of g.holes) {
      holeShape(c, h, h.r + 7); c.fillStyle = '#fff'; c.fill(); c.strokeStyle = INK.line; c.lineWidth = 4; c.stroke();
      holeShape(c, h, h.r); c.fillStyle = INK.night; c.fill();
      c.save(); holeShape(c, h, h.r); c.clip(); c.translate(6, 8); holeShape(c, h, h.r); c.fillStyle = '#2f62b5'; c.fill(); c.restore();
      if (h.plug) { c.fillStyle = '#5a4152'; holeShape(c, h, h.r * 0.8); c.fill(); }
      if (h.charm) wreath(c, h, 0); else if (h.r > 12) timer(c, h, h.rem < 3 ? '#6c93c6' : INK.gold);
    }
    if (V.coach) { // first runs: where the second half of the eight would go
      const p = g.sk[0], h = g.holes[g.holes.length - 1];
      if (h && h.dir && h.owner === 0 && h.age < 2.6 && !p.side) { const a = h.ang - h.dir * Math.PI / 2, r = 60; c.strokeStyle = '#d99a1c'; c.lineWidth = 7; c.lineCap = 'round'; c.setLineDash([2, 15]); c.lineDashOffset = h.dir * V.time * 40; c.globalAlpha = Math.min(1, (2.6 - h.age) * 2); c.beginPath(); c.arc(h.x + Math.cos(a) * r, h.y + Math.sin(a) * r, r, 0, TAU); c.stroke(); c.setLineDash([]); c.globalAlpha = 1; }
    }
    for (const o of g.flowers) flower(c, o, g.t);
    sky(c, g, 0);
    for (const s of g.stones) stone(c, s);
    if (has(g, 'seams')) for (const q of g.seams.slice(-SEAMS)) if (!q.paid) { const k = 1 + 0.12 * Math.sin(V.time * 5 + q.a); c.save(); c.translate(q.x, q.y); c.rotate(V.time + q.a); c.scale(k, k); star(c, 13, INK.gold); c.restore(); }
    crowd(c, g); ducks(c, g, 0);
    for (const p of [...g.sk].sort((a, b) => (b.x - a.x) * V.up.x + (b.y - a.y) * V.up.y)) if (!p.side) skater(c, g, p, 0);
  }
  function below(c, g) {
    weeds(c);
    current(c, g, 1); sky(c, g, 1); liveLines(c, g, 1);
    for (const h of g.holes) { // daylight falls in as flat discs
      if (h.r < 6) continue;
      c.save(); pondPath(c); c.clip(); c.fillStyle = 'rgba(255,233,170,.13)'; for (const k of [2.6, 1.85]) { c.beginPath(); c.arc(h.x, h.y, h.r * k, 0, TAU); c.fill(); } c.restore();
      holeShape(c, h, h.r); c.fillStyle = h.plug ? '#5a4152' : '#fff3cf'; c.fill(); c.strokeStyle = INK.line; c.lineWidth = 4.5; c.stroke();
      if (h.charm) wreath(c, h, 1); else timer(c, h, h.rem < 3 ? '#cfe6ff' : INK.gold);
    }
    for (const l of g.lanterns) lantern(c, l);
    for (const k of g.carps) fish(c, k, 1.2, INK.orange, false, true);
    for (const k of g.pikes) {
      if (k.chase) { c.strokeStyle = INK.p1lit; c.lineWidth = 4; c.setLineDash([9, 9]); c.beginPath(); c.arc(k.x, k.y, 54, 0, TAU); c.stroke(); c.setLineDash([]); }
      fish(c, k, 1.6, k.chase ? '#e0604f' : k.flee ? '#c9d59a' : '#7fae86', k.state === 'caught', true, k.state === 'shadow' ? 0.5 : 1);
    }
    if (g.wels) wels(c, g.wels, false);
    ducks(c, g, 1);
    for (const p of g.sk) if (p.side) skater(c, g, p, 1);
    const need = V.side ? g.sk.find((p) => p.side && p.air < 0.3) : null;
    if (need) { // the view closes in while the air runs out
      const k = need.air / 0.3;
      for (const [f, a] of [[1, 0.3], [0.72, 0.4]]) { const R = (150 + 900 * k ** 1.2) * f; c.beginPath(); c.arc(need.x, need.y, R, 0, TAU); c.rect(1400, -1400, -2800, 2800); c.fillStyle = `rgba(16,12,40,${a * (1 - k)})`; c.fill('evenodd'); }
    }
  }
  const has = (g, id) => g.charms.includes(id);
  function star(c, r, color) { c.beginPath(); for (let i = 0; i < 8; i++) { const a = (i * TAU) / 8, k = i % 2 ? r * 0.42 : r; c.lineTo(Math.cos(a) * k, Math.sin(a) * k); } c.closePath(); c.fillStyle = color; c.fill(); c.strokeStyle = INK.line; c.lineWidth = 3; c.lineJoin = 'round'; c.stroke(); }
  /** Turns the drawing so that "up" is up on the screen, or down for whoever hangs under the ice. */
  function upright(c, x, y, z, flip) { c.save(); c.translate(x, y); if (V.rot) c.rotate(-Math.PI / 2); if (flip) c.rotate(Math.PI); c.scale(z, z); }
  function wreath(c, h) {
    const n = 14, R = h.R * 1.5;
    c.save(); c.translate(h.x, h.y); c.rotate(V.reduce ? 0 : V.time * 0.25); c.strokeStyle = INK.line; c.lineWidth = 3;
    for (let i = 0; i < n; i++) { c.rotate(TAU / n); c.save(); c.translate(R, 0); c.rotate(1.1); c.beginPath(); c.ellipse(0, 0, 15, 7.5, 0, 0, TAU); c.fillStyle = i % 2 ? INK.green : '#7fb596'; c.fill(); c.stroke(); c.restore(); if (i % 4 === 0) { c.beginPath(); c.arc(R, 0, 6, 0, TAU); c.fillStyle = INK.p1; c.fill(); c.stroke(); } }
    c.restore();
    if (h.r > 16) { upright(c, h.x, h.y, 1.25, false); c.beginPath(); c.arc(0, 0, 21, 0, TAU); c.fillStyle = INK.paper; c.fill(); c.lineWidth = 3; c.stroke(); charmIcon(c, h.charm); c.restore(); }
    const f = clamp(h.rem / 17, 0, 1); c.strokeStyle = INK.gold; c.lineWidth = 6; c.beginPath(); c.arc(h.x, h.y, R + 20, -Math.PI / 2, -Math.PI / 2 + TAU * f); c.stroke();
  }
  // Neighbours in woolly hats look over the rim, follow you with their eyes and jump when something goes well.
  const FOLK = [[0.6, '#5f9c86', '#f5c13d'], [1.75, '#e0a03a', '#c8324f'], [2.9, '#3f63c8', '#fff6e0'], [4.05, '#c8324f', '#5f9c86'], [5.3, '#f08aa5', '#3f63c8']];
  function crowd(c, g) {
    const p = g.sk[0], risk = g.sk.some((q) => q.breaking > 0);
    for (const [i, [a, coat, hat]] of FOLK.entries()) {
      const q = rimPoint(a), l = Math.hypot(q.x, q.y), f = (l + 26) / l, x = q.x * f, y = q.y * f;
      const hop = V.reduce ? 0 : Math.abs(Math.sin(V.time * 9 + i)) * 16 * Math.min(1, cheer), s = V.toScreen(p.x, p.y), me = V.toScreen(x, y), d = Math.hypot(s.x - me.x, s.y - me.y) || 1;
      upright(c, x, y, V.z * 0.95, false); c.translate(0, -hop);
      c.beginPath(); c.moveTo(-17, 20); c.quadraticCurveTo(-17, 2, 0, 2); c.quadraticCurveTo(17, 2, 17, 20); c.closePath(); c.fillStyle = coat; c.fill(); c.strokeStyle = INK.line; c.lineWidth = 3; c.lineJoin = 'round'; c.stroke();
      if (cheer > 0.2) for (const e of [-1, 1]) { c.beginPath(); c.moveTo(e * 14, 10); c.lineTo(e * 24, -12); c.lineWidth = 8; c.strokeStyle = INK.line; c.stroke(); c.lineWidth = 3.5; c.strokeStyle = coat; c.stroke(); }
      c.strokeStyle = INK.line; c.lineWidth = 3; c.beginPath(); c.arc(0, -10, 14, 0, TAU); c.fillStyle = '#f7d3b2'; c.fill(); c.stroke();
      const ex = ((s.x - me.x) / d) * 4.5, ey = ((s.y - me.y) / d) * 3; c.fillStyle = INK.line; for (const e of [-1, 1]) { c.beginPath(); c.arc(e * 5 + ex, -8 + ey, 2.3, 0, TAU); c.fill(); }
      c.beginPath(); if (risk || cheer > 0.2) c.arc(ex, -1.5 + ey, 2.8, 0, TAU); else c.arc(ex, -4 + ey, 3.4, 0.4, Math.PI - 0.4); if (risk || cheer > 0.2) c.fill(); else { c.lineWidth = 2; c.stroke(); }
      drawHat(c, 0, -10, 14, hat); c.restore();
    }
  }
  function duck(c, x, y, z, flip, look, baby, a) {
    upright(c, x, y, z, flip); c.scale(look < 0 ? -1 : 1, 1); c.translate(0, V.reduce ? 0 : -Math.abs(Math.sin(V.time * 8 + a)) * 3);
    c.strokeStyle = INK.line; c.lineWidth = 3; c.lineJoin = 'round'; c.fillStyle = INK.orange; c.beginPath(); c.ellipse(-3, 1, 4, 2.5, 0, 0, TAU); c.ellipse(5, 1, 4, 2.5, 0, 0, TAU); c.fill(); c.stroke();
    c.fillStyle = baby ? '#f5c13d' : '#b98a5e'; c.beginPath(); c.moveTo(-18, -14); c.quadraticCurveTo(-10, 0, 3, 0); c.quadraticCurveTo(15, 0, 14, -12); c.quadraticCurveTo(0, -18, -18, -14); c.closePath(); c.fill(); c.stroke();
    c.fillStyle = INK.orange; c.beginPath(); c.moveTo(16, -24); c.lineTo(27, -20); c.lineTo(16, -17); c.closePath(); c.fill(); c.stroke();
    c.fillStyle = baby ? '#f5c13d' : '#4f8a5f'; c.beginPath(); c.arc(9, -22, 9.5, 0, TAU); c.fill(); c.stroke(); c.fillStyle = INK.line; c.beginPath(); c.arc(12, -24, 2.2, 0, TAU); c.fill(); c.restore();
  }
  function ducks(c, g, side) {
    const D = g.ducks; if (!D) return;
    if (!side) {
      if (D.t < 34 || D.young.some((d) => d.state === 'follow')) { c.strokeStyle = INK.gold; c.lineWidth = 5; c.setLineDash([9, 9]); c.beginPath(); c.arc(D.mom.x, D.mom.y, 56, 0, TAU); c.stroke(); c.setLineDash([]); }
      duck(c, D.mom.x, D.mom.y, 1.5 * V.z, false, V.rot ? D.mom.y : -D.mom.x, false, 0);
    }
    for (const d of D.young) if (d.side === side) { const p = g.sk[0], dx = (p.x - d.x) * -V.up.y + (p.y - d.y) * V.up.x; duck(c, d.x, d.y, 1.05 * V.z, side === 1, side ? -dx : dx, true, d.a); }
  }
  function wels(c, w, shadow) {
    const sway = Math.sin(V.time * 2.2) * 9; c.save(); c.translate(w.x, w.y); c.rotate(w.h); c.lineJoin = 'round'; c.lineCap = 'round';
    c.beginPath(); c.moveTo(58, 0); c.bezierCurveTo(56, -40, 10, -46, -34, -20 + sway * 0.3); c.quadraticCurveTo(-60, -10 + sway, -92, -20 + sway * 2); c.quadraticCurveTo(-82, sway * 1.6, -92, 20 + sway * 2); c.quadraticCurveTo(-60, 10 + sway, -34, 20 + sway * 0.3); c.bezierCurveTo(10, 46, 56, 40, 58, 0); c.closePath();
    c.fillStyle = shadow ? INK.line : w.calm > 0 ? '#a37f95' : '#7d5a70'; c.fill();
    if (!shadow) {
      c.strokeStyle = INK.line; c.lineWidth = 5; c.stroke(); c.lineWidth = 4; for (const e of [-1, 1]) { c.beginPath(); c.moveTo(52, e * 14); c.quadraticCurveTo(84, e * 20, 78, e * (46 + sway)); c.stroke(); }
      for (const e of [-1, 1]) { c.beginPath(); c.arc(34, e * 17, 7, 0, TAU); c.fillStyle = INK.paper; c.fill(); c.lineWidth = 3; c.stroke(); c.beginPath(); if (w.calm > 0 && w.hp < 3) { c.moveTo(30, e * 17); c.lineTo(38, e * 17); c.stroke(); } else { c.arc(36, e * 17, 3, 0, TAU); c.fillStyle = INK.line; c.fill(); } }
      c.beginPath(); c.arc(46, 0, 9, -1.1, 1.1); c.stroke();
    }
    c.restore(); c.globalAlpha = 1;
    for (let i = 0; i < 3; i++) { upright(c, w.x, w.y, V.z, !shadow); c.beginPath(); c.arc((i - 1) * 19, -62, 6.5, 0, TAU); c.fillStyle = i < w.hp ? INK.p1 : INK.paper; c.fill(); c.lineWidth = 3; c.strokeStyle = INK.line; c.stroke(); c.restore(); } // loops still needed
  }
  function weeds(c) { // water plants sway around the rim: you are under water now
    c.lineCap = 'round'; c.lineJoin = 'round';
    for (const [i, m] of rimSpots.entries()) if (i % 2) {
      const n = 46 + ((i * 29) % 40), sw = V.reduce ? 0 : Math.sin(V.time * 1.3 + i) * 11, ux = -Math.cos(m.a), uy = -Math.sin(m.a), ex = m.x + ux * n - uy * sw, ey = m.y + uy * n + ux * sw;
      c.beginPath(); c.moveTo(m.x, m.y); c.quadraticCurveTo(m.x + ux * n * 0.5 + uy * sw, m.y + uy * n * 0.5 - ux * sw, ex, ey); c.lineWidth = 16; c.strokeStyle = INK.line; c.stroke(); c.lineWidth = 9; c.strokeStyle = i % 4 === 1 ? '#3f8a72' : '#6fae7c'; c.stroke();
    }
  }
  function flower(c, o, t) {
    const k = Math.min(1, (t - o.born) * 2.5), pop = k < 1 && !V.reduce ? 1 + Math.sin(k * Math.PI) * 0.25 : 1; c.save(); c.translate(o.x, o.y); c.rotate(o.a); c.scale(k * 1.25 * pop, k * 1.25 * pop);
    c.strokeStyle = 'rgba(200,50,79,.65)'; c.lineWidth = 2.4; c.setLineDash([5, 6]); c.beginPath(); c.arc(0, 0, 30 + Math.sin(t * 3) * 1.5, 0, TAU); c.stroke(); c.setLineDash([]); c.lineJoin = 'round';
    for (let i = 0; i < 6; i++) { c.rotate(TAU / 6); c.beginPath(); c.moveTo(3, 0); c.bezierCurveTo(8, -11, 21, -8, 22, 0); c.bezierCurveTo(21, 8, 8, 11, 3, 0); c.fillStyle = i % 2 ? '#f08aa5' : '#e0607c'; c.fill(); c.strokeStyle = INK.line; c.lineWidth = 2.6; c.stroke(); }
    c.beginPath(); c.arc(0, 0, 6.5, 0, TAU); c.fillStyle = INK.gold; c.fill(); c.stroke(); c.restore();
  }
  function lantern(c, l) {
    const p = 1 + Math.sin(V.time * 2 + l.a) * 0.08; c.fillStyle = 'rgba(255,217,138,.2)'; c.beginPath(); c.arc(l.x, l.y, 42 * p, 0, TAU); c.fill();
    upright(c, l.x, l.y, 1.2, false); c.fillStyle = INK.lamp; c.strokeStyle = INK.line; c.lineWidth = 3; c.beginPath(); c.ellipse(0, 0, 13, 14, 0, 0, TAU); c.fill(); c.stroke(); c.lineWidth = 2; c.beginPath(); c.ellipse(0, 0, 5, 14, 0, 0, TAU); c.stroke();
    c.fillStyle = INK.orange; c.lineWidth = 2.5; for (const y of [-18, 13]) { c.beginPath(); c.rect(-7, y, 14, 5); c.fill(); c.stroke(); } c.restore();
  }
  function fish(c, k, z, color, net, full, alpha = 1) {
    const w = Math.sin(V.time * (k.chase || k.flee ? 14 : 5) + (k.a || 0)) * 0.35; c.save(); c.translate(k.x, k.y); c.rotate(k.h); c.scale(z, z); c.fillStyle = color; c.globalAlpha *= alpha; c.lineJoin = 'round';
    c.beginPath(); c.moveTo(30, 0); c.bezierCurveTo(14, -14, -14, -11, -24, w * 8); c.lineTo(-40, -11 + w * 26); c.lineTo(-34, w * 20); c.lineTo(-40, 11 + w * 26); c.lineTo(-24, w * 8); c.bezierCurveTo(-14, 11, 14, 14, 30, 0); c.closePath(); c.fill();
    if (full) {
      c.strokeStyle = INK.line; c.lineWidth = 3; c.stroke(); c.lineWidth = 2; c.beginPath(); for (const x of [-8, 0, 8]) { c.moveTo(x - 4, -5); c.quadraticCurveTo(x + 1, 0, x - 4, 5); } c.stroke();
      for (const e of [-1, 1]) { c.beginPath(); c.arc(17, e * 5, 3.6, 0, TAU); c.fillStyle = INK.paper; c.fill(); c.stroke(); c.beginPath(); c.arc(18, e * 5, 1.5, 0, TAU); c.fillStyle = INK.line; c.fill(); }
      if (k.chase) { c.beginPath(); c.moveTo(12, -11); c.lineTo(21, -7); c.moveTo(12, 11); c.lineTo(21, 7); c.stroke(); }
    }
    if (net) { c.strokeStyle = INK.gold; c.globalAlpha = 1; c.lineWidth = 2.4; c.beginPath(); c.arc(-3, 0, 38, 0, TAU); for (let i = -2; i < 3; i++) { const q = Math.sqrt(38 * 38 - (i * 14) ** 2); c.moveTo(i * 14 - 3, -q); c.lineTo(i * 14 - 3, q); c.moveTo(-q - 3, i * 14); c.lineTo(q - 3, i * 14); } c.stroke(); }
    c.restore();
  }
  function stone(c, s) {
    if (s.warn > 0) { const f = 1 - s.warn / s.warn0; c.strokeStyle = INK.p1; c.globalAlpha = 0.4 + 0.5 * f; c.lineWidth = 5; c.setLineDash([14, 14]); c.lineDashOffset = -V.time * 60; c.beginPath(); c.moveTo(s.x, s.y); c.lineTo(s.x + s.vx * (0.4 + 1.8 * f), s.y + s.vy * (0.4 + 1.8 * f)); c.stroke(); c.setLineDash([]); c.globalAlpha = 1; }
    c.fillStyle = 'rgba(43,27,51,.2)'; c.beginPath(); c.arc(s.x + 5, s.y + 8, 25, 0, TAU); c.fill();
    c.save(); c.translate(s.x, s.y); c.rotate(s.a); c.strokeStyle = INK.line; c.lineWidth = 4; c.fillStyle = '#a7a0ad'; c.beginPath(); c.arc(0, 0, 24, 0, TAU); c.fill(); c.stroke(); c.lineWidth = 3; c.fillStyle = INK.orange; c.beginPath(); c.arc(0, 0, 14, 0, TAU); c.fill(); c.stroke();
    c.lineCap = 'round'; c.lineWidth = 10; c.beginPath(); c.moveTo(-8, 0); c.lineTo(11, 0); c.stroke(); c.strokeStyle = INK.paper; c.lineWidth = 5; c.stroke(); c.restore();
  }
  function skater(c, g, p, side) {
    const k = skins[p.i], lean = Math.min(1, Math.abs(p.om) / 3.5), up = p.lift > 0 ? Math.sin((p.lift / 0.45) * Math.PI) : 0, z = V.z * 1.12, val = side ? p.air : p.ice, bad = val < 0.3;
    const suit = p.i ? { coat: INK.p2, hat: '#fff6e0', scarf: INK.orange } : { coat: INK.p1, hat: INK.gold, scarf: duel ? INK.gold : INK.green };
    // how much you have left, right where you are looking
    if (side || val < 0.5 || p.breaking) {
      c.lineCap = 'butt'; c.lineWidth = 10; c.strokeStyle = INK.line; c.globalAlpha = 0.85; c.beginPath(); c.arc(p.x, p.y, 40, 0, TAU); c.stroke(); c.globalAlpha = 1;
      c.lineWidth = 5; c.strokeStyle = bad ? '#ff7d6b' : side ? '#bfe6ff' : '#fff'; c.beginPath(); c.arc(p.x, p.y, 40, -Math.PI / 2, -Math.PI / 2 + TAU * (p.breaking ? p.breaking / 4 : val)); c.stroke();
    }
    c.fillStyle = side ? 'rgba(255,246,224,.2)' : 'rgba(43,27,51,.2)'; c.beginPath(); c.arc(p.x + 5 + up * 14, p.y + 7 + up * 20, 18 * V.z, 0, TAU); c.fill();
    c.save(); c.translate(p.x, p.y); c.rotate(p.h); c.lineCap = 'round'; c.strokeStyle = side ? INK.glow : INK.line; c.lineWidth = 4; const st = V.reduce ? 0 : Math.sin(k.phase) * 6 * (1 - lean * 0.7); // the blades point where you go
    c.beginPath(); for (const e of [-1, 1]) { c.moveTo(-13 + e * st, e * 8); c.lineTo(17 + e * st, e * 8); } c.stroke(); c.restore();
    c.lineCap = 'round'; c.lineJoin = 'round'; const jump = up * 26 * (side ? -1 : 1);
    const scarf = () => { c.beginPath(); for (const q of k.scarf) c.lineTo(q.x + V.up.x * jump, q.y + V.up.y * jump); c.lineWidth = 13 * V.z; c.strokeStyle = INK.line; c.stroke(); c.lineWidth = 7.5 * V.z; c.strokeStyle = suit.scarf; c.stroke(); };
    scarf();
    const face = V.time < k.till ? k.face : g.over?.loser === p.i ? 'dizzy' : p.breaking || (bad && !side) || (side && val < 0.22) ? 'scared' : side ? 'breath' : p.combo >= 10 ? 'happy' : 'calm';
    const dir = V.rot ? p.h + Math.PI / 2 : p.h, flip = side === 1, lx = Math.cos(dir) * (flip ? -1 : 1), ly = Math.sin(dir) * (flip ? -1 : 1);
    upright(c, p.x + V.up.x * jump, p.y + V.up.y * jump, z, flip); c.rotate(k.tilt);
    drawFigure(c, { ...suit, face, lx, ly, stride: st, lean, air: p.air, time: V.reduce ? 0 : V.time, mark: duel ? p.i + 1 : 0, flip });
    c.restore();
  }
  // A paper tag on the first hole, until someone has gone through one.
  function sign(g, info) {
    const h = g.holes.find((q) => q.owner === -2 && q.x === 0 && q.y === 0); if (!h) return;
    const q = V.toScreen(h.x, h.y), c = ctx; c.setTransform(V.dpr, 0, 0, V.dpr, 0, 0); c.font = `700 16px ${TEXT}`; c.textAlign = 'center'; c.textBaseline = 'middle';
    const w = c.measureText(info.signs).width + 24, y = q.y - h.R * V.s * 1.6 - 34; c.lineJoin = 'round';
    c.beginPath(); c.roundRect(q.x - w / 2, y - 17, w, 34, 9); c.moveTo(q.x - 8, y + 17); c.lineTo(q.x, y + 28); c.lineTo(q.x + 8, y + 17); c.strokeStyle = INK.line; c.lineWidth = 6; c.stroke(); c.fillStyle = INK.paper; c.fill(); c.fillStyle = INK.line; c.fillText(info.signs, q.x, y + 1);
  }
  function thread(g, p) { // the way out, always visible
    const d = nearestDoor(g, p); if (!d) return;
    const l = dist(d, p); if (l < d.r + 44) return;
    const ux = (d.x - p.x) / l, uy = (d.y - p.y) / l, urgent = p.air < 0.35; ctx.strokeStyle = urgent ? '#ffc04a' : INK.lamp; ctx.globalAlpha = urgent ? 1 : 0.75; ctx.lineWidth = urgent ? 7 : 4; ctx.setLineDash([3, 13]); ctx.lineDashOffset = -V.time * 60; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(p.x + ux * 44, p.y + uy * 44); ctx.lineTo(d.x - ux * (d.r + 6), d.y - uy * (d.r + 6)); ctx.stroke(); ctx.setLineDash([]);
    ctx.save(); ctx.translate(p.x + ux * 52, p.y + uy * 52); ctx.rotate(Math.atan2(uy, ux)); ctx.fillStyle = ctx.strokeStyle; ctx.beginPath(); ctx.moveTo(13, 0); ctx.lineTo(-5, -9); ctx.lineTo(-1, 0); ctx.lineTo(-5, 9); ctx.closePath(); ctx.lineWidth = 5; ctx.strokeStyle = INK.line; ctx.lineJoin = 'round'; ctx.stroke(); ctx.fill(); ctx.restore(); ctx.globalAlpha = 1;
  }
  function loopGlow(l, dt) { l.t += dt * 1.6; if (l.t >= 1) return; ctx.beginPath(); for (const q of l.pts) ctx.lineTo(q.x, q.y); ctx.closePath(); ctx.globalAlpha = 0.32 * (1 - l.t); ctx.fillStyle = V.side ? INK.glow : INK.gold; ctx.fill(); ctx.globalAlpha = 1; }
  function aim(q) { ctx.strokeStyle = V.side ? INK.glow : INK.line; ctx.globalAlpha = 0.6; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(q.x, q.y, 13, 0, TAU); ctx.stroke(); ctx.globalAlpha = 1; }
  function drawFloats(dt) {
    ctx.setTransform(V.dpr, 0, 0, V.dpr, 0, 0); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
    for (const f of floats) {
      f.t += dt; const life = f.size > 22 ? 1.4 : 0.9, a = clamp((life - f.t) * 3, 0, 1), q = V.toScreen(f.x, f.y), pop = V.reduce ? 1 : 1 + Math.max(0, 0.14 - f.t) * 3;
      const night = V.side === 1 || f.side === 1 && V.side === 1; ctx.globalAlpha = a; ctx.font = `900 ${Math.max(14, f.size) * pop}px ${DISPLAY}`;
      const w = ctx.measureText(f.text).width / 2 + 6, x = clamp(q.x, w, V.W - w), y = Math.max(q.y - (f.side ? 22 : 24 + 84 * V.z * V.s) - f.t * 26, V.L.land ? 22 : V.L.safe.t + 100); // above the hat, not across the face
      ctx.strokeStyle = night ? INK.line : INK.paper; ctx.lineWidth = 6; ctx.strokeText(f.text, x, y); ctx.fillStyle = f.color ? (night ? '#ff9d8c' : INK.p1) : night ? INK.lamp : INK.line; ctx.fillText(f.text, x, y);
    }
    floats = floats.filter((f) => f.t < 1.4); ctx.globalAlpha = 1;
  }
  // The gauge is an eight: the upper loop is ice, the lower one air. One drains while the other fills.
  function gauge(x, y, r, p, t, horizontal) {
    const c = ctx, night = V.side === 1;
    [[p.ice, t('ice'), 0], [p.air, t('air'), 1]].forEach(([v, name, sd]) => {
      const active = p.side === sd, bad = v < 0.3, d = sd ? 1 : -1, gx = horizontal ? x + d * r * 1.08 : x, gy = horizontal ? y : y + d * r * 1.08, beat = active && bad && !V.reduce ? 1 + 0.05 * Math.sin(V.time * 11) : 1, q = r * 0.8 * beat;
      c.beginPath(); c.arc(gx, gy, q, 0, TAU); c.fillStyle = active ? INK.paper : night ? '#34305c' : '#e6bd80'; c.fill(); c.lineCap = 'butt';
      c.lineWidth = r * 0.44; c.strokeStyle = INK.line; c.stroke(); c.lineWidth = r * 0.44 - 6; c.strokeStyle = night ? '#57527f' : '#c9a673'; c.stroke();
      const s0 = horizontal ? (sd ? Math.PI : 0) : sd ? -Math.PI / 2 : Math.PI / 2; c.strokeStyle = bad ? '#f0553f' : sd ? '#8fdcf5' : '#ffffff'; c.beginPath(); c.arc(gx, gy, q, s0, s0 + TAU * v); c.stroke();
      c.fillStyle = active || !night ? INK.line : INK.paper; c.font = `700 ${Math.max(14, r * 0.42)}px ${TEXT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(name, gx, gy + 1);
    });
  }
  function hud(g, info) {
    const c = ctx, L = V.L, t = info.t, night = V.side === 1, ink = night ? INK.paper : INK.line; c.textBaseline = 'middle';
    if (g.players === 1) {
      const p = g.sk[0], m = mult(g, p), left = L.safe.x + 12, size = L.short || !L.land ? 27 : 34, y0 = L.safe.t + (L.land && !L.short ? 34 : 26);
      c.textAlign = 'left'; c.fillStyle = ink; c.font = `900 ${size}px ${DISPLAY}`; c.fillText(info.shown, left, y0);
      const sm = L.land && !L.short ? 16 : 14; c.font = `700 ${sm}px ${TEXT}`; c.fillText(L.land || !info.best ? info.time : `${t('best')} ${info.best}`, left, y0 + size * 0.5 + 11);
      const gx = L.land ? Math.max(left + 44, L.left / 2) : V.W / 2 - 6, gy = L.land ? V.cy + (L.short ? 0 : 0) : L.safe.t + 38, r = L.land ? (L.short ? 34 : 44) : V.W < 380 ? 27 : 30;
      gauge(gx, gy, r, p, t, !L.land);
      // combo: multiplier, and a bar that shows how long it lasts
      const cx = L.land ? gx : left, cy = L.land ? gy + (L.short ? 96 : 128) : L.safe.t + 72;
      if (p.combo > 1) {
        const w = L.land ? 90 : 96, bx = L.land ? cx - w / 2 : cx, pop = L.land ? 28 : 19; c.textAlign = 'left'; c.font = `900 ${pop}px ${DISPLAY}`; const label = `×${m}`; const tw = c.measureText(label).width; c.fillStyle = night ? INK.lamp : INK.p1; c.fillText(label, bx, cy); c.fillStyle = ink; c.font = `700 14px ${TEXT}`; c.fillText(`${t('combo')} ${p.combo}`, bx + tw + 7, cy + 1);
        const by = cy + (L.land ? 18 : 11); c.fillStyle = INK.line; c.fillRect(bx, by, w, 8); c.fillStyle = INK.gold; c.fillRect(bx + 2, by + 2, (w - 4) * clamp(p.comboT / 3.4, 0, 1), 4);
      }
      g.charms.forEach((id, i) => { // what you have picked up on the way
        const x = L.land ? (L.right + V.W) / 2 + ((i % 3) - 1) * 40 : V.W - L.safe.x - 22 - i * 30, y = L.land ? (L.short ? 82 : V.cy - 30) + ((i / 3) | 0) * 40 : L.safe.t + 74;
        c.save(); c.translate(x, y); const z = L.land ? 0.85 : 0.62; c.scale(z, z); c.beginPath(); c.arc(0, 0, 20, 0, TAU); c.fillStyle = INK.paper; c.fill(); c.lineWidth = 3; c.strokeStyle = INK.line; c.stroke(); charmIcon(c, id); c.restore();
      });
    } else for (const p of g.sk) {
      const col = p.i ? (night ? INK.p2lit : INK.p2) : night ? INK.p1lit : INK.p1; let x, y;
      if (L.land) { x = p.i ? (L.right + V.W) / 2 : L.left / 2; y = V.cy + (L.short ? 36 : 0); gauge(x, y, L.short ? 32 : 42, p, t, false); } else { x = V.W / 2 + (V.W < 380 ? -4 : 0); y = p.i ? L.safe.t + 38 : V.H - L.safe.b - 38; gauge(x, y, V.W < 380 ? 27 : 29, p, t, true); }
      const nx = L.land ? x : 14, ny = L.land ? y - (L.short ? 104 : 132) : y - 11; c.fillStyle = ink; c.font = `700 ${L.land ? 17 : 15}px ${TEXT}`; const name = t(p.i ? 'player2' : 'player1'), w = c.measureText(name).width, x0 = L.land ? x - (w + 20) / 2 : nx; c.textAlign = 'left'; mark(c, x0 + 7, ny, 7, p.i, col); c.fillStyle = ink; c.fillText(name, x0 + 20, ny);
      for (let k = 0; k < 3; k++) { const wx = (L.land ? x - 20 : nx + 7) + k * 20; mark(c, wx, ny + 23, 6, p.i, k < info.wins[p.i] ? col : night ? '#34305c' : '#f3cf97'); }
    }
  }
  function mark(c, x, y, r, i, color) { c.beginPath(); if (i) { const k = r * 1.3; c.moveTo(x, y - k); c.lineTo(x + k, y); c.lineTo(x, y + k); c.lineTo(x - k, y); c.closePath(); } else c.arc(x, y, r, 0, TAU); c.fillStyle = color; c.fill(); c.lineWidth = 2.5; c.strokeStyle = V.side ? INK.paper : INK.line; c.stroke(); }
  return V;
}
