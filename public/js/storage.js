// Saved progress. Everything still works when the browser blocks storage.
const KEY = 'figure-eight-1';
const fresh = () => ({ lang: '', mute: false, touch: 'follow', best: 0, goals: [], blade: 'classic', daily: { date: '', best: 0 }, plates: [], runs: 0 });
export function load() {
  const d = fresh();
  try {
    const o = JSON.parse(localStorage.getItem(KEY)) || {};
    for (const k of Object.keys(d)) if (typeof o[k] === typeof d[k] && Array.isArray(o[k]) === Array.isArray(d[k]) && o[k] !== null) d[k] = o[k];
  } catch { /* blocked or damaged: start fresh */ }
  return d;
}
export function save(d) {
  try { localStorage.setItem(KEY, JSON.stringify(d)); } catch { /* keep playing without saving */ }
}
/** Shrinks a run's drawing so that it can hang on the shelf. */
export function packDrawing(strokes) {
  return strokes.filter((s) => s.pts.length > 3).map((s) => {
    const step = 4, q = [];
    for (let i = 0; i < s.pts.length; i += step) q.push(Math.round(s.pts[i].x), Math.round(s.pts[i].y));
    return [s.owner, s.side, q];
  });
}
export const unpackDrawing = (d) => d.map(([owner, side, q]) => ({ owner, side, pts: Array.from({ length: q.length / 2 }, (_, i) => ({ x: q[i * 2], y: q[i * 2 + 1], w: 0.4 })) }));
