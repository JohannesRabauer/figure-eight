import { createGame, step, steerTo, steerDir, hashSeed, DT, PLATE_TIME } from './rules.js';
import { createView, drawKeepsake, INK } from './render.js';
import { STRINGS, pickLang, fill } from './i18n.js';
import { GOALS, UNLOCK, newlyReached, nextGoals } from './goals.js';
import { load, save, packDrawing, unpackDrawing } from './storage.js';
import * as snd from './audio.js';

const $ = (id) => document.getElementById(id), body = document.body, store = load();
let lang = pickLang(navigator.language, store.lang);
const t = (k, v) => fill(STRINGS[lang][k] ?? k, v);
const canvas = $('pond'), V = createView(canvas);
const rm = matchMedia('(prefers-reduced-motion: reduce)'); V.reduce = rm.matches; rm.addEventListener('change', () => { V.reduce = rm.matches; });
let screen = 'menu', g = null, mode = 'solo', wins = [0, 0], round = 0, acc = 0, last = 0, freeze = 0, shown = 0, seen = {}, reached = [], startBest = 0, endAt = 0, wornCount = 0, demo = true, goalTick = 0, shelfFrom = 'menu', cameDaily = '';
const input = { keys: {}, kind: 'none', mouse: null, touches: new Map(), ref: null };
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const clockText = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const num = (n) => Math.round(n).toLocaleString(lang);

// ---- layout and language ----
function layout() {
  const cs = getComputedStyle(document.documentElement), px = (n) => { const d = document.createElement('i'); d.style.cssText = `position:fixed;height:var(${n})`; body.append(d); const h = d.offsetHeight; d.remove(); return h; };
  void cs;
  const safe = { t: px('--st'), b: px('--sb'), x: Math.max(px('--sl'), px('--sr')) };
  V.resize(innerWidth, innerHeight, devicePixelRatio || 1, safe, mode === 'duel' ? 2 : 1);
  const L = V.L, n = $('note').style;
  body.classList.toggle('land', L.land); body.classList.toggle('short', L.short);
  if (L.short) Object.assign(n, { left: `${L.right + 2}px`, width: `${V.W - L.right - safe.x - 6}px`, top: mode === 'duel' ? '110px' : '110px', height: mode === 'duel' ? '0' : `${V.H - 120}px`, bottom: '' });
  else Object.assign(n, { left: '10px', width: `${V.W - 20}px`, top: `${L.pondBottom + (L.land ? 0 : 1)}px`, height: `${V.H - safe.b - L.pondBottom - 2}px`, bottom: '' });
  body.classList.toggle('pill', mode === 'duel' && !demo && (!L.land || L.short));
  if (mode === 'duel' && !demo) { // between the players
    if (L.land) Object.assign(n, { left: `${V.W / 2 - 250}px`, width: '500px', top: `${V.H - safe.b - (L.short ? 40 : 60)}px`, height: L.short ? '36px' : '56px' });
    else Object.assign(n, { left: '116px', width: `${V.W - 0 - 116 - 8}px`, top: `${L.pondBottom - 4}px` });
    if (!L.land) Object.assign(n, { left: '8px', width: `${V.W - 16}px`, top: `${L.pondBottom - 30}px`, height: '48px' });
  }
}
function draw(dt = 0) {
  const ptr = !demo && input.kind === 'mouse' && mode !== 'duel' && input.mouse ? V.toWorld(input.mouse.x, input.mouse.y) : null;
  V.frame(g, dt, { t, demo, shown: num(shown), best: startBest ? num(startBest) : '', time: clockText(g.t), wins, pointer: ptr });
}
function applyLang() {
  document.documentElement.lang = lang; document.title = t('pageTitle');
  document.querySelectorAll('[data-t]').forEach((e) => { e.textContent = t(e.dataset.t); });
  document.querySelectorAll('[data-aria]').forEach((e) => e.setAttribute('aria-label', t(e.dataset.aria)));
  canvas.setAttribute('aria-label', t('canvas')); $('btnLang').textContent = lang === 'de' ? 'EN' : 'DE'; $('btnLang').lang = lang === 'de' ? 'en' : 'de';
  const touch = matchMedia('(pointer: coarse)').matches; body.classList.toggle('touch', touch);
  $('how').textContent = `${touch ? t(store.touch === 'drag' ? 'touchDrag' : 'howTouch') : t('howMouse')}. ${t(touch ? 'howDuelTouch' : 'howDuel')}`;
  for (const b of ['btnTouch', 'btnTouch2']) $(b).textContent = `${t('touchMode')}: ${t(store.touch === 'drag' ? 'touchDrag' : 'touchFollow')}`;
  $('goalCount').textContent = `(${store.goals.length}/${GOALS.length})`;
  muteUi();
}
function muteUi() { body.classList.toggle('muted', store.mute); $('btnMute').setAttribute('aria-label', t(store.mute ? 'unmute' : 'mute')); snd.setMuted(store.mute); }
function show(name, focus) { screen = name; body.dataset.screen = name; if (name !== 'play') { body.classList.remove('dragging'); snd.skate(0, 0, 0, false); hideNote(); } if (focus) $(focus).focus({ preventScroll: true }); else canvas.focus({ preventScroll: true }); }
const listGoals = (ids, fresh = []) => ids.map((id) => `<li class="${store.goals.includes(id) ? 'done' : ''}${fresh.includes(id) ? ' new' : ''}">${t('g_' + id)}</li>`).join('');

// ---- notes: one line at a time, news before hints ----
let ui = 0, noteTill = 0, notePrio = 0, queue = [];
function note(title, text, secs, prio = 0, alarm = false, weight = prio) {
  const now = ui;
  if (now < noteTill && weight <= notePrio) { if (prio > 0) queue.push([title, text, secs, prio, alarm, now]); return false; }
  const n = $('note'); n.firstElementChild.textContent = title; n.lastElementChild.textContent = text; n.classList.add('show'); n.classList.toggle('alarm', alarm); noteTill = now + secs; notePrio = weight; return true;
}
function hideNote() { noteTill = 0; queue = []; $('note').classList.remove('show'); }
function tickNote() { const now = ui; if (noteTill && now > noteTill) { noteTill = 0; const q = queue.shift(); if (q && now - q[5] < 5) note(...q); else $('note').classList.remove('show'); } }
// Each hint belongs to a moment: if that moment is taken by something more important, it is tried again next time.
function hint(key, secs = 4, prio = 0) { if (seen[key] || demo || mode === 'duel' || store.runs > 3) return; if (note('', t(key), secs, 0, false, prio)) seen[key] = true; }

// ---- starting and ending ----
function start(kind, keepWins = false) {
  mode = kind; demo = false; snd.wake();
  if (kind === 'duel') { if (!keepWins) { wins = [0, 0]; round = 0; } else round++; }
  cameDaily = kind === 'daily' ? today() : '';
  const seed = kind === 'daily' ? hashSeed('fe-' + cameDaily) : (Math.random() * 2 ** 32) >>> 0;
  g = createGame({ seed, players: kind === 'duel' ? 2 : 1, blade: kind === 'solo' && store.goals.length >= (UNLOCK[store.blade] ?? 99) ? store.blade : 'classic', round });
  if (kind === 'daily' && store.daily.date !== cameDaily) store.daily = { date: cameDaily, best: 0 };
  startBest = kind === 'daily' ? store.daily.best : store.best;
  reached = []; seen = {}; shown = 0; acc = 0; freeze = 0; endAt = 0; wornCount = 0; input.kind = 'none'; input.ref = null; input.touches.clear(); input.keys = {};
  show('play'); hideNote(); layout(); V.begin(g); snd.world(false); body.classList.remove('under');
  if (kind === 'duel') { note('', round === 0 ? t('d_h1') : t(round % 2 ? 'd_h2' : 'd_h3'), 4.5, 1); if (round === 0) { queue.push(['', t('d_h2'), 4, 1, false, ui + 4.5]); queue.push(['', t('d_h3'), 4, 1, false, ui + 8.5]); } } else hint('h_steer', 1.4);
}
function startDemo() { demo = true; mode = 'solo'; g = createGame({ seed: (Math.random() * 1e9) | 0 }); layout(); V.begin(g); body.classList.remove('under'); }
function toMenu() { startDemo(); applyLang(); show('menu', 'btnPlay'); }
function pause() { if (screen !== 'play' || g.over) return; $('pause').classList.toggle('duel', mode === 'duel'); $('pauseGoals').innerHTML = mode === 'duel' ? '' : listGoals(nextGoals(store.goals)); show('pause', 'btnResume'); snd.sleep(); }
function resume() { snd.wake(); show('play'); freeze = 0.35; last = performance.now(); }

function finish() {
  const p = g.sk[0], o = g.over, duel = mode === 'duel'; let title, why, near = '', main = t('again');
  if (duel) {
    const w = 1 - o.loser, who = t(w ? 'p2' : 'p1'), l = t(w ? 'p1' : 'p2'), match = wins[w] >= 3;
    title = t(match ? 'winsMatch' : 'wins', { who }); why = t(o.cause === 'air' ? 'duelAir' : 'duelIce', { who: l }); main = t(match ? 'newMatch' : 'next');
    $('endScore').innerHTML = `<b>${wins[0]} : ${wins[1]}</b>${t('p1')} : ${t('p2')}`; near = match ? '' : t('firstTo'); $('endStats').innerHTML = ''; $('endGoals').innerHTML = '';
  } else {
    store.runs++; const isBest = p.score > startBest && p.score > 0;
    if (mode === 'daily') store.daily.best = Math.max(store.daily.best, p.score); else store.best = Math.max(store.best, p.score);
    title = t(o.cause === 'air' ? 'over_air' : 'over_ice');
    why = o.cause === 'ice' ? t('why_ice', { n: o.above }) : o.dist >= 0 ? t('why_airNear', { n: o.dist }) : t('why_airNone');
    const goal = nextGoals(store.goals, 1)[0], gap = startBest - p.score;
    if (!isBest && gap > 0 && gap < startBest * 0.25) near = t('near_best', { n: num(gap) }); else if (g.t < PLATE_TIME && g.t > PLATE_TIME - 45) near = t('near_plate', { n: Math.ceil(PLATE_TIME - g.t) }); else if (goal) near = t('near_goal', { goal: t('g_' + goal) });
    $('endScore').innerHTML = `<b>${num(p.score)}</b>${isBest ? `<span class="rec">${t('newBest')}</span>` : `${t(mode === 'daily' ? 'dailyBest' : 'best')} ${num(startBest)}`}`;
    $('endStats').innerHTML = [['time', clockText(g.t)], ['st_combo', p.stats.maxCombo], ['st_below', p.stats.below], ['st_eights', p.stats.eights]].map(([k, v]) => `<div><dt>${t(k)}</dt><dd>${v}</dd></div>`).join('');
    const blade = Object.entries(UNLOCK).filter(([, n]) => n > store.goals.length - reached.length && n <= store.goals.length).map(([b]) => b);
    const lines = [...blade.map((b) => `${t('unlocked')}: ${t('b_' + b)}`), ...reached.map((id) => t('g_' + id))], room = V.L.short ? 2 : 4;
    if (lines.length > room) lines.splice(room - 1, 99, t('more', { n: lines.length - room + 1 }));
    $('endGoals').innerHTML = lines.map((s) => `<li class="done new">${s}</li>`).join(''); if (lines.length && V.L.short) near = '';
    store.plates.push({ s: p.score, d: today(), l: packDrawing(g.strokes) }); store.plates.sort((a, b) => b.s - a.s); store.plates.length = Math.min(4, store.plates.length);
    save(store);
  }
  $('endT').textContent = title; $('endWhy').textContent = why; $('endNear').textContent = near; $('btnAgain').textContent = main;
  for (const b of ['btnCopy', 'btnSave']) $(b).style.display = duel && b === 'btnCopy' ? 'none' : '';
  $('btnCopy').textContent = t('copy');
  const [a, b] = $('plate').querySelectorAll('canvas'); drawKeepsake(a, g.strokes, 0, g.seams); drawKeepsake(b, g.strokes, 1, g.seams);
  turn(false); clearTimeout(turnTimer); if (!V.reduce) turnTimer = setTimeout(() => screen === 'end' && turn(true), 2200);
  show('end', 'btnAgain');
}
let turnTimer = 0;
const turn = (back) => { $('plate').classList.toggle('turned', back); $('plateSide').textContent = `${t(back ? 'back' : 'front')} ⟲`; };

// ---- what the rules report becomes picture and sound ----
const FLOAT = { eight: 30, lastBreath: 28, saved: 28, pike: 28, carp: 28, plate: 34, sunk: 26, door: 20 };
function react(e) {
  const p = e.p >= 0 ? g.sk[e.p] : null, side = p ? p.side : 0, quiet = demo;
  const S = quiet ? new Proxy({}, { get: () => () => {} }) : snd.sfx;
  switch (e.type) {
    case 'gain': {
      if (e.x === undefined) { e.x = p.x; e.y = p.y; }
      const big = FLOAT[e.kind];
      if (mode === 'duel' && !demo) { /* points do not count here, survival does */ } else if (big) V.float(e.x, e.y - 18, `${t('f_' + e.kind)} +${num(e.n)}`, big, side); else if (e.kind === 'worn') V.float(e.x, e.y, `+${e.n}`, 13, side); else V.float(e.x, e.y, `+${num(e.n)}`, 15 + Math.min(9, e.combo * 0.7), side);
      if (e.kind === 'above' || e.kind === 'rival') S.cross(e.combo); else if (e.kind === 'below') { S.below(e.combo); V.burst(e.x, e.y, 9, 1, 'gold'); } else if (e.kind === 'worn') { S.worn(); if (++wornCount === 4) hint('h_worn', 4); }
      else if (e.kind === 'flower') { S.flower(e.combo % 4); V.burst(e.x, e.y, 12, 0, 'gold'); } else if (e.kind === 'lantern') { S.lantern(); V.burst(e.x, e.y, 9, 1, 'light'); } else if (e.kind === 'eight') { S.eight(); if (!quiet) freeze = 0.13; V.burst(e.x, e.y, 24, 1, 'gold', 230); } else if (big && e.kind !== 'door') { S.big(); if (!quiet) freeze = 0.09; V.burst(e.x, e.y, 20, side, 'gold', 200); }
      break;
    }
    case 'loop': V.loop(e.pts, e.from, 0); break;
    case 'hole': S.hole(); V.burst(e.x, e.y, 8, 0, 'ice'); if (p?.stats.dives) hint('h_hole', 4.5, 0.3); break;
    case 'dive': case 'surface': {
      const down = e.type === 'dive'; S[e.type](); V.burst(e.x, e.y, 22, down ? 1 : 0, down ? 'bubble' : 'ice', 220);
      if (!quiet) { freeze = Math.max(freeze, 0.07); V.shake = 9; snd.world(g.sk.every((q) => q.side)); }
      const all = g.sk.every((q) => q.side === 1); V.wipeTo(all ? 1 : 0, e.x, e.y);
      if (mode !== 'duel') { if (down) hint('h_dive', 3.4, 0.6); else hint('h_surface', 4.2, 0.6); }
      break;
    }
    case 'news': if (demo) break; S.news(); note(t('n_' + e.what), t('d_' + e.what), 4.2, 2); if (e.what === 'plate') { V.burst(0, 0, 60, side, 'gold', 420); S.big(); } break;
    case 'breaking': if (demo) break; S.crack(); V.shake = 16; if (mode === 'duel') V.float(p.x, p.y, t('n_breaking'), 24, 0, INK.red); else note(t('n_breaking'), t('d_breaking'), 3.2, 3, true); break;
    case 'stoneWarn': S.warn(); break;
    case 'struck': S.struck(); V.shake = 14; V.float(p.x, p.y, t('f_struck'), 22, 0, INK.red); break;
    case 'bite': S.struck(); V.shake = 14; V.float(p.x, p.y, t('f_bite'), 24, 1, INK.coral); break;
    case 'hunted': S.warn(); break;
    case 'trap': S.crack(); V.float(e.x, e.y, t('f_trap'), 22, 0); break;
    case 'trapped': S.struck(); V.shake = 12; V.float(p.x, p.y, `${t('f_trapped')} −25 % ${t('air')}`, 24, 0, INK.red); break;
    case 'lid': S.sealed(); V.float(e.x, e.y, t('f_lid'), 22, 0); break;
    case 'plop': S.plop(); V.burst(e.x, e.y, 16, 0, 'ice', 180); break;
    case 'push': S.push(); V.burst(p.x, p.y, 5, side, side ? 'bubble' : 'ice', 110); break;
    case 'bump': S.struck(); V.shake = 6; break;
    case 'sealed': S.sealed(); break;
    case 'over': if (demo) break; S.over(); S.crack(); V.shake = 18; endAt = performance.now() + 1150; hideNote(); if (mode === 'duel') wins[1 - g.over.loser]++; V.float(p.x, p.y, t(e.cause === 'air' ? 'over_air' : 'over_ice'), 28, side, e.cause === 'air' ? INK.coral : INK.red); break;
  }
}
function coach() {
  if (mode === 'duel') return; const p = g.sk[0];
  if (p.side && p.stats.dives === 1 && p.sideT > 3.5) hint('h_exit', 3, 0.7);
  if (!p.side && p.stats.dives && p.stats.cross > 1 && p.sideT > 5 && !p.stats.flowers) hint('h_flower', 4.5);
  if (!p.side && p.ice < 0.32 && !p.breaking) hint('h_iceLow', 3.2, 0.8);
  if (p.side && p.air < 0.34) hint('h_airLow', 2.6, 0.8);
  if ((goalTick += DT) > 0.3) { goalTick = 0; for (const id of newlyReached(p, store.goals)) { store.goals.push(id); reached.push(id); save(store); snd.sfx.big(); note(`✓ ${t('goalDone')}`, t('g_' + id), 2.8, 1); } }
}

// ---- input ----
function steering(p) {
  const k = input.keys;
  if (!demo && window.fe?.auto) return window.fe.auto(g, p);
  if (demo) return Math.sin(g.t * 1.45) > 0 ? 0.9 : -0.9;
  if (mode === 'duel') {
    const s = p.i ? (k.ArrowRight ? 1 : 0) - (k.ArrowLeft ? 1 : 0) : (k.KeyD ? 1 : 0) - (k.KeyA ? 1 : 0);
    if (s) return s;
    for (const q of input.touches.values()) if (q.who === p.i && q.dir !== null) return steerDir(p, V.dirToWorld(q.dir));
    return 0;
  }
  const s = (k.ArrowRight || k.KeyD ? 1 : 0) - (k.ArrowLeft || k.KeyA ? 1 : 0);
  if (s) return s;
  if (input.kind === 'touch') { const q = [...input.touches.values()].pop(); if (!q) return 0; if (store.touch === 'drag') return q.dir === null ? 0 : steerDir(p, V.dirToWorld(q.dir)); const w = V.toWorld(q.x, q.y); return steerTo(p, w.x, w.y); }
  if (input.kind === 'mouse' && input.mouse) { const w = V.toWorld(input.mouse.x, input.mouse.y); return steerTo(p, w.x, w.y); }
  return 0;
}
addEventListener('pointerdown', (e) => {
  if (screen !== 'play' || e.target.closest('button')) return;
  snd.wake();
  if (e.pointerType === 'mouse' && mode !== 'duel') { input.kind = 'mouse'; input.mouse = { x: e.clientX, y: e.clientY }; return; }
  input.kind = 'touch'; const who = mode === 'duel' ? (V.L.land ? +(e.clientX > V.W / 2) : +(e.clientY < V.H / 2)) : 0;
  input.touches.set(e.pointerId, { x: e.clientX, y: e.clientY, ax: e.clientX, ay: e.clientY, dir: null, who }); e.preventDefault();
}, { passive: false });
addEventListener('pointermove', (e) => {
  const q = input.touches.get(e.pointerId);
  if (q) { q.x = e.clientX; q.y = e.clientY; const dx = q.x - q.ax, dy = q.y - q.ay, l = Math.hypot(dx, dy); if (l > 9) q.dir = Math.atan2(dy, dx); if (l > 46) { q.ax = q.x - (dx / l) * 46; q.ay = q.y - (dy / l) * 46; } return; }
  if (e.pointerType !== 'mouse' || screen !== 'play' || mode === 'duel') return;
  input.ref ??= { x: e.clientX, y: e.clientY };
  if (input.kind === 'mouse' || Math.hypot(e.clientX - input.ref.x, e.clientY - input.ref.y) > 12) { input.kind = 'mouse'; body.classList.add('dragging'); input.mouse = { x: e.clientX, y: e.clientY }; }
});
for (const n of ['pointerup', 'pointercancel']) addEventListener(n, (e) => input.touches.delete(e.pointerId));
for (const n of ['touchmove', 'gesturestart', 'contextmenu', 'dblclick']) document.addEventListener(n, (e) => { if (screen === 'play' || n !== 'touchmove') e.preventDefault(); }, { passive: false });
addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.code === 'Escape' || e.code === 'KeyP') { if (screen === 'play') pause(); else if (screen === 'pause') resume(); else if (screen === 'shelf') closeShelf(); else if (screen === 'end') toMenu(); return; }
  if (e.code === 'KeyR' && screen !== 'menu' && screen !== 'shelf' && mode !== 'duel') { start(mode); return; }
  if (e.code === 'KeyM') { $('btnMute').click(); return; }
  if (screen !== 'play') return;
  if (/^(Arrow|Key[AD]$|Space)/.test(e.code)) { e.preventDefault(); input.keys[e.code] = true; if (e.code !== 'Space') { if (input.kind === 'mouse') { input.kind = 'keys'; input.ref = null; } } }
});
addEventListener('keyup', (e) => { input.keys[e.code] = false; });
addEventListener('blur', () => { input.keys = {}; if (screen === 'play') pause(); });
document.addEventListener('visibilitychange', () => { if (document.hidden) { pause(); snd.sleep(); } });
let rz = 0; addEventListener('resize', () => { cancelAnimationFrame(rz); rz = requestAnimationFrame(relayout); });
function relayout() { layout(); if (screen !== 'play' && screen !== 'menu') draw(); } // resizing clears the canvas, also while paused

// ---- buttons ----
const on = (id, f) => $(id).addEventListener('click', () => { snd.wake(); snd.sfx.ui(); f(); });
on('btnPlay', () => start('solo')); on('btnDaily', () => start('daily')); on('btnDuel', () => start('duel'));
on('btnPause', pause); on('btnResume', resume); on('btnRestart', () => start(mode)); on('btnQuit', toMenu); on('btnEndMenu', toMenu);
on('btnAgain', () => start(mode, mode === 'duel' && Math.max(...wins) < 3));
on('btnMute', () => { store.mute = !store.mute; save(store); muteUi(); });
on('btnLang', () => { lang = store.lang = lang === 'de' ? 'en' : 'de'; save(store); applyLang(); });
for (const b of ['btnTouch', 'btnTouch2']) on(b, () => { store.touch = store.touch === 'drag' ? 'follow' : 'drag'; save(store); applyLang(); });
on('plate', () => { clearTimeout(turnTimer); turn(!$('plate').classList.contains('turned')); });
on('btnShelf', openShelf); on('btnShelfClose', closeShelf);
on('btnCopy', async () => {
  const p = g.sk[0], s = t('copyText', { daily: mode === 'daily' ? t('copyDaily', { date: cameDaily }) : '', score: num(p.score), time: clockText(g.t), combo: p.stats.maxCombo });
  try { await navigator.clipboard.writeText(s); } catch { const a = document.createElement('textarea'); a.value = s; body.append(a); a.select(); document.execCommand('copy'); a.remove(); }
  $('btnCopy').textContent = t('copied');
});
on('btnSave', () => {
  const c = document.createElement('canvas'); c.width = 1240; c.height = 1000; const x = c.getContext('2d'); x.fillStyle = '#e3ebf3'; x.fillRect(0, 0, 1240, 1000);
  for (const sd of [0, 1]) { const k = document.createElement('canvas'); k.width = 590; k.height = 850; drawKeepsake(k, g.strokes, sd, g.seams); x.drawImage(k, 20 + sd * 610, 20); }
  x.fillStyle = INK.deep; x.textAlign = 'center'; x.font = 'italic 700 46px Georgia,serif'; x.fillText(mode === 'duel' ? `Figure Eight   ${wins[0]} : ${wins[1]}` : `Figure Eight   ${num(g.sk[0].score)}`, 620, 942);
  c.toBlob((b) => { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'figure-eight.png'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); });
});
function openShelf() {
  $('blades').innerHTML = '';
  for (const [b, need] of Object.entries(UNLOCK)) {
    const el = document.createElement('button'), open = store.goals.length >= need, mine = store.blade === b; el.disabled = !open; el.setAttribute('aria-pressed', mine);
    el.innerHTML = `<b>${t('b_' + b)}</b>${t('bd_' + b)}<i>${open ? (mine ? t('chosen') : '') : t('locked', { n: need })}</i>`;
    el.addEventListener('click', () => { store.blade = b; save(store); snd.sfx.ui(); openShelf(); }); $('blades').append(el);
  }
  $('allGoals').innerHTML = listGoals(GOALS.map(([id]) => id)); const box = $('plates'); box.innerHTML = store.plates.length ? '' : t('noPlates');
  for (const q of store.plates) try { const f = document.createElement('figure'), l = unpackDrawing(q.l); for (const sd of [0, 1]) { const c = document.createElement('canvas'); c.width = 204; c.height = 300; drawKeepsake(c, l, sd); f.append(c); } f.append(document.createElement('br'), num(q.s)); box.append(f); } catch { /* a damaged plate is left out */ }
  if (screen !== 'shelf') show('shelf', 'btnShelfClose'), $('shelf').scrollTop = 0;
}
function closeShelf() { applyLang(); show('menu', 'btnPlay'); }

// ---- the loop: fixed steps for the rules, free frames for the picture ----
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.1, (now - last) / 1000 || 0); last = now;
  if (innerWidth !== V.W || innerHeight !== V.H) relayout();
  if (screen === 'pause' || screen === 'end' || screen === 'shelf') return;
  tick(dt, now);
}
function tick(dt, now = performance.now()) {
  if (freeze > 0) freeze -= dt; else if (!g.over) {
    acc += dt;
    while (acc >= DT && !g.over && freeze <= 0) {
      acc -= DT; for (const p of g.sk) p.steer = steering(p);
      step(g); const ev = g.events; g.events = []; for (const e of ev) react(e); if (!demo) coach();
    }
  }
  if (demo && g.over) startDemo();
  const p = g.sk[0]; shown += (p.score - shown) * Math.min(1, dt * 12); if (p.score - shown < 1) shown = p.score;
  if (!demo) { body.classList.toggle('under', V.side === 1); const risk = Math.max(...g.sk.map((q) => 1 - (q.side ? q.air : q.ice))); snd.skate(Math.abs(p.om) / 3.5, p.v, p.side, !g.over); snd.music(V.side === 1, g.over ? 0 : risk); }
  ui += dt; tickNote();
  V.coach = demo || (mode !== 'duel' && !store.goals.includes('eight'));
  draw(dt);
  if (endAt && now > endAt) { endAt = 0; finish(); }
}
if (location.hash === '#test') window.fe = { get g() { return g; }, V, store, tick, input, start, react };
startDemo(); applyLang(); show('menu', 'btnPlay'); requestAnimationFrame(frame);
