// Draws the pond as a Delft plate: cobalt on white above, white on cobalt below.
import { POND, LINE_LIFE, rimPoint, nearestDoor, mult, mulberry } from './rules.js';
const TAU = Math.PI * 2;
export const INK = { deep: '#12306b', mid: '#2b5aa8', wash: '#a9c2e2', white: '#f8f8f3', night: '#0c2150', glow: '#e4f2ff', gold: '#d39a1c', lamp: '#ffd98a', red: '#b23a22', coral: '#ff9d80', scarf: '#e58a1c' };
const SERIF = '"Iowan Old Style","Palatino Linotype",Palatino,"Book Antiqua",Georgia,serif';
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

/** The empty plate, one side, in world units. */
export function paintPlate(c, side) {
  const ink = side ? INK.glow : INK.deep, soft = side ? 'rgba(190,220,255,.35)' : 'rgba(43,90,168,.35)';
  pondPath(c, 40); c.fillStyle = side ? '#163a7c' : '#fdfdf9'; c.fill();
  c.lineWidth = 3; c.strokeStyle = ink; c.stroke();
  c.save();
  for (const [i, m] of rimSpots.entries()) {
    c.save(); c.translate(m.x, m.y); c.rotate(m.a); c.translate(20, 0);
    c.strokeStyle = ink; c.fillStyle = ink; c.lineWidth = 1.6;
    if (i % 4 === 0) {
      for (let k = 0; k < 5; k++) { c.rotate(TAU / 5); c.beginPath(); c.ellipse(7, 0, 5.5, 4, 0, 0, TAU); c.fillStyle = k % 2 ? ink : soft; c.fill(); }
      c.beginPath(); c.arc(0, 0, 3, 0, TAU); c.fillStyle = INK.gold; c.fill();
    } else if (i % 2) {
      c.beginPath(); c.moveTo(-9, -22); c.bezierCurveTo(10, -14, 10, 14, -9, 22); c.stroke();
      for (const d of [-1, 1]) { c.beginPath(); c.ellipse(4, d * 9, 8, 3.4, d * 0.9, 0, TAU); c.fillStyle = soft; c.fill(); c.stroke(); }
    } else {
      c.beginPath(); c.arc(0, 0, 9, 0, TAU); c.stroke(); c.beginPath(); c.arc(0, 0, 4, 0, TAU); c.fill();
    }
    c.restore();
  }
  c.restore();
  pondPath(c, 3);
  const g = c.createRadialGradient(0, 0, 60, 0, 0, POND.b * 1.05);
  if (side) { g.addColorStop(0, '#2059ad'); g.addColorStop(0.55, '#163f88'); g.addColorStop(1, '#0a1f4d'); } else { g.addColorStop(0, '#ffffff'); g.addColorStop(0.7, '#eef4fa'); g.addColorStop(1, '#cfdff0'); }
  c.fillStyle = g; c.fill();
  c.save(); c.clip();
  const r = mulberry(side ? 5 : 11);
  c.lineWidth = side ? 1.4 : 0.8; c.strokeStyle = side ? 'rgba(160,205,255,.10)' : 'rgba(80,120,180,.17)';
  if (side) for (let y = -POND.b; y < POND.b; y += 34) for (let x = -POND.a + ((y / 34) & 1) * 30; x < POND.a; x += 60) { c.beginPath(); c.arc(x, y, 26, 0.25, Math.PI - 0.25); c.stroke(); }
  else for (let i = 0; i < 44; i++) { // fine crackle in the glaze
    let x = (r() * 2 - 1) * POND.a, y = (r() * 2 - 1) * POND.b, a = r() * TAU;
    c.beginPath(); c.moveTo(x, y);
    for (let k = 0; k < 6; k++) { a += (r() - 0.5) * 1.3; x += Math.cos(a) * 34; y += Math.sin(a) * 34; c.lineTo(x, y); }
    c.stroke();
  }
  c.restore();
  pondPath(c, 3); c.lineWidth = 4; c.strokeStyle = ink; c.stroke();
  pondPath(c, 9); c.lineWidth = 1.2; c.stroke();
}
function paintTiles(c, W, H, side) {
  c.fillStyle = side ? '#081a40' : '#e3ebf3'; c.fillRect(0, 0, W, H);
  const z = 74; c.strokeStyle = side ? 'rgba(150,190,240,.13)' : 'rgba(60,100,160,.16)'; c.fillStyle = c.strokeStyle; c.lineWidth = 1;
  for (let x = (W % z) / 2 - z; x < W + z; x += z) for (let y = (H % z) / 2 - z; y < H + z; y += z) {
    c.strokeRect(x, y, z, z);
    for (let k = 0; k < 4; k++) { c.save(); c.translate(x, y); c.rotate((k * TAU) / 4); c.beginPath(); c.ellipse(11, 11, 8, 3, Math.PI / 4, 0, TAU); c.fill(); c.beginPath(); c.arc(14, 0, 5, 0, Math.PI); c.stroke(); c.restore(); }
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
export function drawKeepsake(canvas, strokes, side, seams = []) {
  const c = canvas.getContext('2d'), s = canvas.height / 1212;
  c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, canvas.width, canvas.height);
  c.setTransform(s, 0, 0, s, canvas.width / 2, canvas.height / 2);
  paintPlate(c, side);
  for (const q of seams) seam(c, q, 0.9);
  if (side) { c.globalAlpha = 0.22; for (const l of strokes) if (!l.side) strokeLine(c, l, 1, '#8db8ee', 1); c.globalAlpha = 1; }
  for (const l of strokes) if (l.side === side && l.owner !== -1) {
    c.globalAlpha = l.owner === -2 ? 0.3 : 0.82;
    strokeLine(c, l, 1, l.owner === 1 ? (side ? INK.coral : INK.red) : side ? INK.glow : INK.deep, 1.15);
  }
  c.globalAlpha = 1; c.setTransform(1, 0, 0, 1, 0, 0);
}
function seam(c, q, alpha = 0.8) { // a healed hole leaves gold, like mended china
  c.save(); c.translate(q.x, q.y); c.rotate(q.a); c.globalAlpha *= alpha; c.strokeStyle = INK.gold; c.lineWidth = 2.6; c.lineCap = 'round'; c.lineJoin = 'round';
  c.beginPath(); c.moveTo(-q.r, 3); c.lineTo(-q.r * 0.45, -5); c.lineTo(0, 4); c.lineTo(q.r * 0.5, -6); c.lineTo(q.r, 2); c.moveTo(0, 4); c.lineTo(5, q.r * 0.7); c.moveTo(-q.r * 0.45, -5); c.lineTo(-q.r * 0.6, -q.r * 0.6); c.stroke(); c.restore();
}

export function createView(canvas) {
  const ctx = canvas.getContext('2d');
  const V = { W: 0, H: 0, dpr: 1, s: 1, cx: 0, cy: 0, rot: false, L: null, side: 0, shake: 0, reduce: false, time: 0 };
  let base = [], scar = [], drawn = new Map(), parts = [], floats = [], loops = [], wipe = null, skins = [], seamCount = 0, tr = null;

  V.resize = (W, H, dpr, safe, players) => {
    dpr = Math.min(dpr, 2, Math.sqrt(4.2e6 / (W * H)));
    Object.assign(V, { W, H, dpr });
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    const land = W > H; V.rot = land;
    const pw = land ? 1206 : 846, ph = land ? 846 : 1206;
    let top, bot, side = safe.x;
    const short = land && H < 520;
    if (!land) { top = safe.t + (players === 2 ? 74 : 80); bot = safe.b + (players === 2 ? 74 : 60); } else { top = safe.t + 6; bot = short ? safe.b + 6 : safe.b + 64; side = Math.max(safe.x + 126, 126); }
    V.s = Math.min((W - (land ? side * 2 : 4)) / pw, (H - top - bot) / ph);
    V.cx = W / 2; V.cy = top + (H - top - bot) / 2;
    V.L = { land, short, top, bot, safe, left: V.cx - (pw * V.s) / 2, right: V.cx + (pw * V.s) / 2, pondTop: V.cy - (ph * V.s) / 2, pondBottom: V.cy + (ph * V.s) / 2 };
    base = [0, 1].map((sd) => { const o = layer(), c = o.getContext('2d'); c.scale(dpr, dpr); paintTiles(c, W, H, sd); world(c); paintPlate(c, sd); return o; });
    scar = [layer(), layer()]; for (const o of scar) world(o.getContext('2d'));
    drawn = new Map(); seamCount = 0;
  };
  const layer = () => { const o = document.createElement('canvas'); o.width = canvas.width; o.height = canvas.height; return o; };
  function world(c, jx = 0, jy = 0) {
    const k = V.s * V.dpr, x = (V.cx + jx) * V.dpr, y = (V.cy + jy) * V.dpr;
    if (V.rot) c.setTransform(0, k, -k, 0, x, y); else c.setTransform(k, 0, 0, k, x, y);
  }
  V.toScreen = (x, y) => (V.rot ? { x: V.cx - y * V.s, y: V.cy + x * V.s } : { x: V.cx + x * V.s, y: V.cy + y * V.s });
  V.toWorld = (x, y) => (V.rot ? { x: (y - V.cy) / V.s, y: (V.cx - x) / V.s } : { x: (x - V.cx) / V.s, y: (y - V.cy) / V.s });
  V.dirToWorld = (a) => (V.rot ? a - Math.PI / 2 : a);

  V.begin = (g) => {
    parts = []; floats = []; loops = []; wipe = null; V.side = 0; V.shake = 0; drawn = new Map(); seamCount = 0;
    skins = g.sk.map((p) => ({ scarf: Array.from({ length: 6 }, () => ({ x: p.x, y: p.y })), lens: 0, phase: 0 }));
    for (const o of scar) { const c = o.getContext('2d'); c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, o.width, o.height); c.restore(); }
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
      strokeLine(c, s, from, s.owner === 1 ? (s.side ? INK.coral : INK.red) : s.side ? '#bcdcff' : INK.mid, 0.8);
      c.globalAlpha = 1; drawn.set(s, s.pts.length);
    }
    for (; seamCount < g.seams.length; seamCount++) for (const o of scar) { const c = o.getContext('2d'); c.globalAlpha = 1; seam(c, g.seams[seamCount], 0.55); }
  }

  V.frame = (g, dt, info) => {
    V.time += dt;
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
      world(ctx, jx, jy); ctx.beginPath(); ctx.arc(wipe.x, wipe.y, r, 0, TAU); ctx.lineWidth = 10 * (1 - e) + 2; ctx.strokeStyle = INK.gold; ctx.globalAlpha = 1 - e * 0.8; ctx.stroke(); ctx.globalAlpha = 1;
      if (wipe.t >= 1) wipe = null;
    } else scene(g, V.side, jx, jy);
    if (g.players === 2 && V.side === 0) lenses(g, jx, jy, dt);
    world(ctx, jx, jy);
    for (const p of g.sk) if (p.side) thread(g, p);
    for (const l of loops) if (l.side === V.side) loopGlow(l, dt);
    loops = loops.filter((l) => l.t < 1);
    if (info.pointer) aim(info.pointer);
    drawFloats(dt);
    if (!info.demo) hud(g, info);
  };

  function lenses(g, jx, jy, dt) {
    for (const p of g.sk) {
      const k = skins[p.i]; k.lens += ((p.side ? 175 : 0) - k.lens) * Math.min(1, dt * 9);
      if (k.lens < 6) continue;
      ctx.save(); world(ctx, jx, jy); ctx.beginPath(); ctx.arc(p.x, p.y, k.lens, 0, TAU); ctx.clip(); scene(g, 1, jx, jy); ctx.restore();
      world(ctx, jx, jy); ctx.beginPath(); ctx.arc(p.x, p.y, k.lens, 0, TAU); ctx.lineWidth = 6; ctx.strokeStyle = INK.white; ctx.stroke(); ctx.lineWidth = 2.5; ctx.strokeStyle = p.i ? INK.red : INK.deep; ctx.stroke();
    }
  }
  function animate(g, dt) {
    for (const p of g.sk) {
      const k = skins[p.i]; k.phase += dt * 7;
      let hx = p.x - Math.cos(p.h) * 6, hy = p.y - Math.sin(p.h) * 6;
      for (const [i, q] of k.scarf.entries()) {
        const w = Math.sin(V.time * 9 - i) * 1.6, dx = q.x - hx + Math.cos(p.h + Math.PI / 2) * w, dy = q.y - hy + Math.sin(p.h + Math.PI / 2) * w, l = Math.hypot(dx, dy) || 1, m = 9;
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
    if (side) below(c, g); else above(c, g);
    for (const q of parts) if (q.side === side) {
      const a = 1 - q.t / q.life; c.globalAlpha = a;
      if (q.kind === 'bubble') { c.strokeStyle = INK.glow; c.lineWidth = 1.5; c.beginPath(); c.arc(q.x, q.y, 3 + q.t * 3, 0, TAU); c.stroke(); } else {
        c.fillStyle = q.kind === 'gold' ? INK.gold : q.kind === 'light' ? INK.lamp : side ? INK.glow : '#86a9d6'; c.save(); c.translate(q.x, q.y); c.rotate(q.a + q.t * 5); const z = q.kind === 'ice' ? 4 : 7; c.fillRect(-z / 2, -z / 3, z, z / 1.6); c.restore();
      }
    }
    c.globalAlpha = 1;
  }
  const lineColor = (o, side) => (o === 1 ? (side ? INK.coral : INK.red) : o === -1 ? (side ? '#9fc4f0' : '#5f7ea8') : side ? INK.glow : INK.deep);
  function liveLines(c, g, side) {
    c.lineCap = 'round';
    for (const s of g.strokes) if (s.side === 0) {
      const n = s.pts.length;
      for (let i = Math.max(1, s.head + 1); i < n; i++) {
        const a = s.pts[i - 1], b = s.pts[i], life = 1 - (g.clock - b.t) / LINE_LIFE;
        if (life <= 0) continue;
        const f = Math.min(1, life * 2.4);
        if (b.z || a.z) { if (!side) continue; if (b.z !== 2) continue; c.globalAlpha = f * 0.7; c.strokeStyle = INK.gold; c.lineWidth = 2.5; } else if (side) { // glowing through the ice
          c.globalAlpha = f * 0.16; c.strokeStyle = s.owner === 1 ? INK.coral : '#a8d4ff'; c.lineWidth = 15; c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); c.stroke();
          c.globalAlpha = f; c.strokeStyle = lineColor(s.owner, 1); c.lineWidth = 2.6 + 2 * b.w;
        } else { c.globalAlpha = 0.15 + f * 0.85; c.strokeStyle = lineColor(s.owner, 0); c.lineWidth = 2 + 3 * b.w; }
        c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); c.stroke();
        if (s.owner === 1 && i % 4 === 0) { c.fillStyle = c.strokeStyle; c.beginPath(); c.arc(b.x, b.y, 5, 0, TAU); c.fill(); }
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
    c.strokeStyle = color; c.lineWidth = soon ? 5 : 3.4; c.setLineDash(soon ? [7, 6] : []); c.beginPath(); c.arc(h.x, h.y, h.R * 1.42, -Math.PI / 2, -Math.PI / 2 + TAU * f); c.stroke(); c.setLineDash([]);
  }
  function current(c, g, side) {
    const w = g.current; if (!w || (!w.on && w.warn <= 0)) return;
    c.save(); pondPath(c); c.clip(); c.translate(w.x, w.y); c.rotate(w.a); c.strokeStyle = side ? '#bfe3ff' : INK.mid; c.lineCap = 'round';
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
    if (g.cold) { const al = g.cold.on ? 1 : 0.45; pondPath(c, -14); c.strokeStyle = side ? 'rgba(220,240,255,.6)' : '#fff'; c.globalAlpha = al; c.lineWidth = 38; c.stroke(); c.lineWidth = 3; c.strokeStyle = side ? INK.glow : INK.mid;
      for (const [i, m] of rimSpots.entries()) { const l = 26 + ((i * 17) % 23); c.beginPath(); c.moveTo(m.x, m.y); c.lineTo(m.x - Math.cos(m.a) * l, m.y - Math.sin(m.a) * l); for (const d of [-0.6, 0.6]) { c.moveTo(m.x - Math.cos(m.a) * l * 0.5, m.y - Math.sin(m.a) * l * 0.5); c.lineTo(m.x - Math.cos(m.a) * l * 0.5 - Math.cos(m.a + d) * 12, m.y - Math.sin(m.a) * l * 0.5 - Math.sin(m.a + d) * 12); } c.stroke(); }
      c.globalAlpha = 1; }
  }
  const TINT = [[255, 255, 255, 0], [255, 226, 170, 0.26], [240, 178, 170, 0.28], [120, 140, 200, 0.3], [190, 225, 215, 0.24], [255, 255, 255, 0]];
  function above(c, g) {
    const u = (g.t / 60) % 5, i = u | 0, f = u - i, q = TINT[i].map((v, k) => v + (TINT[i + 1][k] - v) * f);
    if (q[3] > 0.01) { pondPath(c); c.fillStyle = `rgba(${q[0] | 0},${q[1] | 0},${q[2] | 0},${q[3]})`; c.fill(); }
    // what swims below shows as a shadow
    c.globalAlpha = 0.28; for (const k of g.pikes) fish(c, k, 1.25, INK.deep, k.state === 'caught');
    c.globalAlpha = 0.55; for (const k of g.carps) fish(c, k, 0.9, INK.gold, false);
    for (const l of g.lanterns) { c.globalAlpha = 0.3; c.fillStyle = INK.lamp; c.beginPath(); c.arc(l.x, l.y, 13, 0, TAU); c.fill(); }
    c.globalAlpha = 1;
    current(c, g, 0);
    const weak = 1 - Math.min(...g.sk.map((p) => p.ice)), breaking = g.sk.some((p) => p.breaking > 0);
    c.strokeStyle = INK.mid; c.lineJoin = 'round';
    for (const [k, line] of crackSet.entries()) { const grow = clamp(weak * 1.5 - 0.35 - k / 60, 0, 1), n = Math.ceil(line.length * grow); if (n < 2) continue; c.globalAlpha = breaking ? 0.95 : 0.55; c.lineWidth = breaking ? 5 : 1 + grow * 2; c.beginPath(); for (let m = 0; m < n; m++) c.lineTo(line[m].x, line[m].y); c.stroke(); }
    c.globalAlpha = 1;
    liveLines(c, g, 0);
    for (const h of g.holes) {
      holeShape(c, h, h.r + 6); c.fillStyle = '#fff'; c.fill(); c.strokeStyle = INK.wash; c.lineWidth = 2; c.stroke();
      holeShape(c, h, h.r); c.fillStyle = '#10295f'; c.fill();
      holeShape(c, h, h.r * 0.62); c.fillStyle = '#1f55a5'; c.fill();
      if (h.r > 12) timer(c, h, h.rem < 3 ? '#6c93c6' : INK.gold);
    }
    if (V.coach) { // first runs: where the second half of the eight would go
      const p = g.sk[0], h = g.holes[g.holes.length - 1];
      if (h && h.dir && h.owner === 0 && h.age < 2.6 && !p.side) { const a = h.ang - h.dir * Math.PI / 2, r = 60; c.strokeStyle = INK.gold; c.lineWidth = 4; c.lineCap = 'round'; c.setLineDash([2, 12]); c.lineDashOffset = h.dir * V.time * 40; c.globalAlpha = Math.min(1, (2.6 - h.age) * 2); c.beginPath(); c.arc(h.x + Math.cos(a) * r, h.y + Math.sin(a) * r, r, 0, TAU); c.stroke(); c.setLineDash([]); c.globalAlpha = 1; }
    }
    for (const o of g.flowers) flower(c, o, g.t);
    sky(c, g, 0);
    for (const s of g.stones) stone(c, s);
    for (const p of g.sk) if (!p.side) skater(c, g, p, 0);
  }
  function below(c, g) {
    c.save(); pondPath(c); c.clip(); c.globalAlpha = 0.07; c.fillStyle = '#cfe8ff';
    for (let i = 0; i < 6; i++) { c.beginPath(); c.ellipse(Math.sin(V.time * 0.16 + i * 1.9) * 260, Math.cos(V.time * 0.13 + i * 2.3) * 430, 150, 46, i + V.time * 0.05, 0, TAU); c.fill(); }
    c.restore(); c.globalAlpha = 1;
    current(c, g, 1); sky(c, g, 1); liveLines(c, g, 1);
    for (const h of g.holes) {
      if (h.r < 6) continue;
      const R = h.r * 2.5, gr = c.createRadialGradient(h.x, h.y, h.r * 0.5, h.x, h.y, R); gr.addColorStop(0, 'rgba(255,246,214,.55)'); gr.addColorStop(1, 'rgba(255,240,200,0)');
      c.fillStyle = gr; c.beginPath(); c.arc(h.x, h.y, R, 0, TAU); c.fill(); holeShape(c, h, h.r); c.fillStyle = '#fffaf0'; c.fill(); timer(c, h, h.rem < 3 ? '#cfe6ff' : INK.lamp);
    }
    for (const l of g.lanterns) lantern(c, l);
    for (const k of g.carps) fish(c, k, 0.95, '#f0b93a', false);
    for (const k of g.pikes) { const hunt = k.chase; if (hunt) { c.strokeStyle = INK.coral; c.lineWidth = 3; c.setLineDash([8, 8]); c.beginPath(); c.arc(k.x, k.y, 48, 0, TAU); c.stroke(); c.setLineDash([]); } fish(c, k, 1.3, hunt ? '#ffb39c' : k.state === 'hunt' ? '#9fc0e8' : '#6d92c6', k.state === 'caught', true); }
    for (const p of g.sk) if (p.side) skater(c, g, p, 1);
    const need = V.side ? g.sk.find((p) => p.side && p.air < 0.3) : null;
    if (need) { const r = 130 + 900 * (need.air / 0.3) ** 1.2, gr = c.createRadialGradient(need.x, need.y, r * 0.55, need.x, need.y, r + 60); gr.addColorStop(0, 'rgba(4,10,30,0)'); gr.addColorStop(1, `rgba(4,10,30,${0.72 * (1 - need.air / 0.3)})`); pondPath(c); c.fillStyle = gr; c.fill(); }
  }
  function flower(c, o, t) {
    const k = Math.min(1, (t - o.born) * 2.5); c.save(); c.translate(o.x, o.y); c.rotate(o.a); c.scale(k * 1.15, k * 1.15);
    c.strokeStyle = 'rgba(211,154,28,.75)'; c.lineWidth = 1.8; c.setLineDash([4, 6]); c.beginPath(); c.arc(0, 0, 29 + Math.sin(t * 3) * 1.5, 0, TAU); c.stroke(); c.setLineDash([]);
    for (let i = 0; i < 6; i++) { c.rotate(TAU / 6); c.beginPath(); c.moveTo(3, 0); c.bezierCurveTo(8, -10, 20, -7, 21, 0); c.bezierCurveTo(20, 7, 8, 10, 3, 0); c.fillStyle = i % 2 ? '#5b8bd0' : INK.mid; c.fill(); c.strokeStyle = INK.deep; c.lineWidth = 1.2; c.stroke(); }
    c.beginPath(); c.arc(0, 0, 5.5, 0, TAU); c.fillStyle = INK.gold; c.fill(); c.restore();
  }
  function lantern(c, l) {
    const p = 1 + Math.sin(V.time * 2 + l.a) * 0.08, gr = c.createRadialGradient(l.x, l.y, 2, l.x, l.y, 44 * p); gr.addColorStop(0, 'rgba(255,217,138,.6)'); gr.addColorStop(1, 'rgba(255,217,138,0)');
    c.fillStyle = gr; c.beginPath(); c.arc(l.x, l.y, 44 * p, 0, TAU); c.fill(); c.save(); c.translate(l.x, l.y); if (V.rot) c.rotate(-Math.PI / 2);
    c.fillStyle = INK.lamp; c.beginPath(); c.ellipse(0, 0, 12, 14, 0, 0, TAU); c.fill(); c.strokeStyle = '#8a5a10'; c.lineWidth = 1.5; c.beginPath(); c.ellipse(0, 0, 5, 14, 0, 0, TAU); c.moveTo(-12, 0); c.lineTo(12, 0); c.stroke(); c.fillStyle = '#8a5a10'; c.fillRect(-6, -17, 12, 4); c.fillRect(-6, 13, 12, 4); c.restore();
  }
  function fish(c, k, z, color, net, teeth) {
    const w = Math.sin(V.time * (k.chase ? 14 : 5) + (k.a || 0)) * 0.35; c.save(); c.translate(k.x, k.y); c.rotate(k.h); c.scale(z, z); c.fillStyle = color;
    c.beginPath(); c.moveTo(30, 0); c.bezierCurveTo(14, -13, -14, -10, -24, w * 8); c.lineTo(-40, -11 + w * 26); c.lineTo(-34, w * 20); c.lineTo(-40, 11 + w * 26); c.lineTo(-24, w * 8); c.bezierCurveTo(-14, 10, 14, 13, 30, 0); c.fill();
    if (teeth) { c.fillStyle = INK.night; c.beginPath(); c.arc(17, -4, 2.4, 0, TAU); c.arc(17, 4, 2.4, 0, TAU); c.fill(); }
    if (net) { c.strokeStyle = INK.gold; c.globalAlpha = 1; c.lineWidth = 1.8; c.beginPath(); c.arc(-3, 0, 38, 0, TAU); for (let i = -2; i < 3; i++) { const q = Math.sqrt(38 * 38 - (i * 14) ** 2); c.moveTo(i * 14 - 3, -q); c.lineTo(i * 14 - 3, q); c.moveTo(-q - 3, i * 14); c.lineTo(q - 3, i * 14); } c.stroke(); }
    c.restore();
  }
  function stone(c, s) {
    if (s.warn > 0) { const f = 1 - s.warn / s.warn0; c.strokeStyle = INK.red; c.globalAlpha = 0.35 + 0.5 * f; c.lineWidth = 3; c.setLineDash([14, 14]); c.lineDashOffset = -V.time * 60; c.beginPath(); c.moveTo(s.x, s.y); c.lineTo(s.x + s.vx * (0.6 + 4 * f), s.y + s.vy * (0.6 + 4 * f)); c.save(); pondPath(c); c.restore(); c.beginPath(); c.moveTo(s.x, s.y); c.lineTo(s.x + s.vx * (0.4 + 1.8 * f), s.y + s.vy * (0.4 + 1.8 * f)); c.stroke(); c.setLineDash([]); c.globalAlpha = 1; }
    c.save(); c.translate(s.x, s.y); c.fillStyle = 'rgba(18,48,107,.2)'; c.beginPath(); c.arc(4, 6, 23, 0, TAU); c.fill(); c.rotate(s.a); c.fillStyle = '#7e8ea6'; c.strokeStyle = INK.deep; c.lineWidth = 3; c.beginPath(); c.arc(0, 0, 22, 0, TAU); c.fill(); c.stroke(); c.fillStyle = INK.red; c.beginPath(); c.arc(0, 0, 12, 0, TAU); c.fill(); c.lineCap = 'round'; c.strokeStyle = INK.white; c.lineWidth = 5; c.beginPath(); c.moveTo(-7, 0); c.lineTo(9, 0); c.stroke(); c.restore();
  }
  function skater(c, g, p, side) {
    const k = skins[p.i], lean = p.om / 3.5, up = p.lift > 0 ? Math.sin((p.lift / 0.45) * Math.PI) : 0, coat = p.i ? INK.red : side ? '#f2f7ff' : INK.mid, line = side ? INK.night : INK.deep, sc = p.i ? '#2f6b57' : INK.scarf;
    // how much you have left, right where you are looking
    const val = side ? p.air : p.ice;
    if (side || val < 0.5 || p.breaking) { const bad = val < 0.3; c.lineWidth = bad ? 6 : 4; c.globalAlpha = 0.25; c.strokeStyle = side ? INK.glow : INK.mid; c.beginPath(); c.arc(p.x, p.y, 37, 0, TAU); c.stroke(); c.globalAlpha = 1; c.strokeStyle = bad ? (side ? INK.coral : INK.red) : side ? INK.glow : INK.deep; c.beginPath(); c.arc(p.x, p.y, 37, -Math.PI / 2, -Math.PI / 2 + TAU * (p.breaking ? p.breaking / 4 : val)); c.stroke(); }
    c.fillStyle = side ? 'rgba(230,244,255,.22)' : 'rgba(18,48,107,.2)'; c.beginPath(); c.ellipse(p.x + 4 + up * 14, p.y + 7 + up * 22, 17, 13, 0, 0, TAU); c.fill();
    c.strokeStyle = sc; c.lineWidth = 7; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); c.moveTo(p.x, p.y); for (const q of k.scarf) c.lineTo(q.x, q.y); c.stroke();
    c.save(); c.translate(p.x, p.y); c.rotate(p.h); const z = 1.42 * (1 + up * 0.3); c.scale(z, z);
    const st = Math.sin(k.phase) * 5 * (1 - Math.abs(lean) * 0.7);
    c.strokeStyle = line; c.lineWidth = 3.4; c.beginPath(); c.moveTo(-8 + st, -5); c.lineTo(11 + st, -5 - Math.abs(st) * 0.5); c.moveTo(-8 - st, 5); c.lineTo(11 - st, 5 + Math.abs(st) * 0.5); c.stroke();
    c.translate(0, lean * 5); c.lineWidth = 6; c.strokeStyle = line; const arm = 19 + Math.abs(lean) * 3; c.beginPath(); c.moveTo(2 - st, -arm); c.quadraticCurveTo(3, 0, 2 + st, arm); c.stroke(); c.strokeStyle = coat; c.lineWidth = 3.4; c.stroke();
    c.fillStyle = coat; c.strokeStyle = line; c.lineWidth = 2; c.beginPath(); c.ellipse(-1, 0, 9, 12.5, 0, 0, TAU); c.fill(); c.stroke();
    c.fillStyle = sc; c.beginPath(); c.ellipse(1, 0, 6.5, 8.5, 0, 0, TAU); c.fill();
    c.fillStyle = side ? '#dfeaf8' : '#fff'; c.beginPath(); c.arc(2, 0, 6.5, 0, TAU); c.fill(); c.stroke(); c.fillStyle = p.i ? INK.red : INK.deep; if (p.i) c.fillRect(-1, -3, 6, 6); else { c.beginPath(); c.arc(1, 0, 3, 0, TAU); c.fill(); }
    c.restore();
  }
  function thread(g, p) { // the way out, always visible
    const d = nearestDoor(g, p); if (!d) return;
    const l = dist(d, p); if (l < d.r + 44) return;
    const ux = (d.x - p.x) / l, uy = (d.y - p.y) / l, urgent = p.air < 0.35; ctx.strokeStyle = urgent ? '#ffc04a' : INK.lamp; ctx.globalAlpha = urgent ? 1 : 0.65; ctx.lineWidth = urgent ? 5 : 2.6; ctx.setLineDash([3, 11]); ctx.lineDashOffset = -V.time * 60; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(p.x + ux * 44, p.y + uy * 44); ctx.lineTo(d.x - ux * (d.r + 6), d.y - uy * (d.r + 6)); ctx.stroke(); ctx.setLineDash([]);
    ctx.save(); ctx.translate(p.x + ux * 52, p.y + uy * 52); ctx.rotate(Math.atan2(uy, ux)); ctx.fillStyle = ctx.strokeStyle; ctx.beginPath(); ctx.moveTo(13, 0); ctx.lineTo(-5, -9); ctx.lineTo(-1, 0); ctx.lineTo(-5, 9); ctx.fill(); ctx.restore(); ctx.globalAlpha = 1;
  }
  function loopGlow(l, dt) { l.t += dt * 1.6; if (l.t >= 1) return; ctx.beginPath(); for (const q of l.pts) ctx.lineTo(q.x, q.y); ctx.closePath(); ctx.globalAlpha = 0.32 * (1 - l.t); ctx.fillStyle = V.side ? INK.glow : '#6fa0e0'; ctx.fill(); ctx.globalAlpha = 1; }
  function aim(q) { ctx.strokeStyle = V.side ? INK.glow : INK.mid; ctx.globalAlpha = 0.5; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(q.x, q.y, 13, 0, TAU); ctx.stroke(); ctx.globalAlpha = 1; }
  function drawFloats(dt) {
    ctx.setTransform(V.dpr, 0, 0, V.dpr, 0, 0); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
    for (const f of floats) {
      f.t += dt; const life = f.size > 22 ? 1.4 : 0.9, a = clamp((life - f.t) * 3, 0, 1), q = V.toScreen(f.x, f.y), pop = V.reduce ? 1 : 1 + Math.max(0, 0.14 - f.t) * 3;
      const night = V.side === 1 || f.side === 1 && V.side === 1; ctx.globalAlpha = a; ctx.font = `italic 700 ${f.size * pop}px ${SERIF}`;
      const w = ctx.measureText(f.text).width / 2 + 6, x = clamp(q.x, w, V.W - w), y = Math.max(q.y - 22 - f.t * 26, 16);
      ctx.strokeStyle = night ? INK.night : INK.white; ctx.lineWidth = 5; ctx.strokeText(f.text, x, y); ctx.fillStyle = f.color || (night ? INK.lamp : INK.deep); ctx.fillText(f.text, x, y);
    }
    floats = floats.filter((f) => f.t < 1.4); ctx.globalAlpha = 1;
  }
  // The gauge is an eight: the upper loop is ice, the lower one air. One drains while the other fills.
  function gauge(x, y, r, p, t, horizontal) {
    const c = ctx, night = V.side === 1;
    [[p.ice, t('ice'), 0], [p.air, t('air'), 1]].forEach(([v, name, sd]) => {
      const active = p.side === sd, bad = v < 0.3, d = sd ? 1 : -1, gx = horizontal ? x + d * r * 1.04 : x, gy = horizontal ? y : y + d * r * 1.04, col = bad ? (night ? INK.coral : INK.red) : night ? INK.glow : INK.deep;
      c.lineWidth = r * 0.34; c.strokeStyle = night ? 'rgba(200,225,255,.2)' : 'rgba(18,48,107,.16)'; c.beginPath(); c.arc(gx, gy, r * 0.82, 0, TAU); c.stroke();
      c.strokeStyle = col; c.lineWidth = r * (active ? 0.34 + (bad && !V.reduce ? 0.07 * Math.sin(V.time * 10) : 0) : 0.2); c.beginPath(); const s0 = horizontal ? (sd ? Math.PI : 0) : (sd ? -Math.PI / 2 : Math.PI / 2); c.arc(gx, gy, r * 0.82, s0, s0 + TAU * v); c.stroke();
      c.fillStyle = col; c.globalAlpha = active ? 1 : 0.6; c.font = `${active ? 700 : 400} ${Math.max(11, r * 0.5)}px ${SERIF}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(name, gx, gy + 1); c.globalAlpha = 1;
    });
  }
  function hud(g, info) {
    const c = ctx, L = V.L, t = info.t, night = V.side === 1, ink = night ? INK.glow : INK.deep; c.textBaseline = 'middle';
    if (g.players === 1) {
      const p = g.sk[0], m = mult(g, p), left = L.land ? L.safe.x + 14 : L.safe.x + 12, size = L.short || !L.land ? 27 : 36, y0 = L.land ? L.safe.t + 30 : L.safe.t + 25;
      c.textAlign = 'left'; c.fillStyle = ink; c.font = `700 ${size}px ${SERIF}`; c.fillText(info.shown, left, y0);
      const sm = L.land && !L.short ? 17 : 13; c.font = `400 ${sm}px ${SERIF}`; c.globalAlpha = 0.85; c.fillText(info.best ? `${t('best')} ${info.best}` : `${t('time')} ${info.time}`, left, y0 + size * 0.5 + 10); if (L.land && info.best) c.fillText(`${t('time')} ${info.time}`, left, y0 + size * 0.5 + 15 + sm); c.globalAlpha = 1;
      const gx = L.land ? Math.max(left + 40, L.left / 2) : V.W / 2 - 4, gy = L.land ? V.cy + 6 : L.safe.t + 40;
      gauge(gx, gy, L.land ? (L.short ? 34 : 42) : 31, p, t, !L.land);
      // combo: multiplier, and a bar that shows how long it lasts
      const cx = L.land ? gx : left, cy = L.land ? gy + (L.short ? 98 : 128) : L.safe.t + 66;
      if (p.combo > 1) { c.textAlign = L.land ? 'center' : 'left'; c.font = `italic 700 ${L.land ? 28 : 18}px ${SERIF}`; c.fillStyle = night ? INK.lamp : '#9a6800'; c.fillText(`×${m}`, cx, cy); const w = L.land ? 84 : 70, bx = L.land ? cx - w / 2 : cx; if (!L.land) { c.font = `400 13px ${SERIF}`; c.fillText(`${t('combo')} ${p.combo}`, cx + 34, cy); } else { c.font = `400 ${sm + 1}px ${SERIF}`; c.fillText(`${t('combo')} ${p.combo}`, cx, cy + 34); } c.globalAlpha = 0.25; c.fillRect(bx, cy + (L.land ? 18 : 11), w, 4); c.globalAlpha = 1; c.fillRect(bx, cy + (L.land ? 18 : 11), w * clamp(p.comboT / 3.4, 0, 1), 4); }
    } else for (const p of g.sk) {
      const col = p.i ? (night ? INK.coral : INK.red) : ink; let x, y;
      if (L.land) { x = p.i ? (L.right + V.W) / 2 : L.left / 2; y = V.cy + (L.short ? 36 : 0); gauge(x, y, L.short ? 32 : 42, p, t, false); } else { x = V.W / 2; y = p.i ? L.safe.t + 38 : V.H - L.safe.b - 38; gauge(x, y, 29, p, t, true); }
      const nx = L.land ? x : 14, ny = L.land ? y - (L.short ? 108 : 132) : y - 10; c.textAlign = L.land ? 'center' : 'left'; c.fillStyle = col; c.font = `700 ${L.land ? 22 : 19}px ${SERIF}`; c.fillText(t(p.i ? 'p2' : 'p1'), nx, ny);
      for (let k = 0; k < 3; k++) { c.beginPath(); c.arc((L.land ? x - 20 : nx + 7) + k * 20, ny + 23, 6.5, 0, TAU); c.lineWidth = 2; c.strokeStyle = col; c.stroke(); if (k < info.wins[p.i]) c.fill(); }
    }
  }
  return V;
}
