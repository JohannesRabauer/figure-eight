import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { STRINGS, fill } from '../public/js/i18n.js';
import { GOALS, UNLOCK, newlyReached, nextGoals } from '../public/js/goals.js';
import { load, save, packDrawing, unpackDrawing } from '../public/js/storage.js';
import { getLang } from '../public/js/series.js';
import { SCHEDULE, BLADES, CHARMS } from '../public/js/rules.js';
const read = (f) => readFileSync(new URL('../public/' + f, import.meta.url), 'utf8');
test('both languages have the same keys and placeholders, none empty', () => {
  assert.deepEqual(Object.keys(STRINGS.de).sort(), Object.keys(STRINGS.en).sort());
  const holes = (s) => (s.match(/\{\w+\}/g) || []).sort().join();
  for (const k of Object.keys(STRINGS.en)) { assert.ok(STRINGS.de[k] && STRINGS.en[k], k); assert.equal(holes(STRINGS.de[k]), holes(STRINGS.en[k]), k); }
});
test('every key used in the page and code exists', () => {
  const html = read('index.html'), js = read('js/main.js') + read('js/render.js');
  for (const m of html.matchAll(/data-(?:t|aria)="(\w+)"/g)) assert.ok(STRINGS.en[m[1]], m[1]);
  for (const m of js.matchAll(/\bt\('(\w+)'[,)]/g)) assert.ok(STRINGS.en[m[1]], m[1]);
  for (const m of js.matchAll(/hint\('(\w+)'/g)) assert.ok(STRINGS.en[m[1]], m[1]);
  for (const [, w] of SCHEDULE) assert.ok(STRINGS.en['n_' + w] && STRINGS.en['d_' + w], w);
  for (const c of CHARMS) assert.ok(STRINGS.en['c_' + c] && STRINGS.en['cd_' + c], c);
  for (const w of ['door', 'eight', 'seam', 'ducks', 'wels', 'welsHit', 'whirl', 'duck']) assert.ok(STRINGS.en['f_' + w], w);
  for (const [id] of GOALS) assert.ok(STRINGS.en['g_' + id], id);
  for (const b of Object.keys(BLADES)) assert.ok(STRINGS.en['b_' + b] && STRINGS.en['bd_' + b] && b in UNLOCK, b);
});
test('the game runs without storage, and saved drawings survive packing', () => {
  const d = load(); assert.equal(d.best, 0); save(d);
  const [l] = unpackDrawing(packDrawing([{ owner: 0, side: 1, pts: Array.from({ length: 9 }, (_, i) => ({ x: i, y: -i })) }])); assert.deepEqual([l.side, l.pts.length, l.pts[1].x, l.pts[2].y], [1, 3, 4, -8]);
});
test('German uses real umlauts', () => assert.ok(!/\b(fuer|ueber|Tuer|naechst|zurueck)/.test(Object.values(STRINGS.de).join(' '))));
test('a language chosen before the series look is kept', () => { assert.equal(getLang('en'), 'en'); assert.equal(getLang('de'), 'de'); });
test('texts know one from many', () => { assert.equal(fill('a {n}', { n: 3 }), 'a 3'); assert.equal(fill(STRINGS.de.near_best, { n: '1' }), 'Zum Rekord fehlte nur 1 Punkt.'); assert.equal(fill(STRINGS.de.near_best, { n: '20' }), 'Zum Rekord fehlten nur 20 Punkte.'); assert.equal(fill(STRINGS.en.why_ice, { n: 1 }), 'The ice broke after 1 second on top.'); });
test('one word per thing', () => { const own = (l) => Object.values(STRINGS[l]).join(' '); assert.ok(!/\bdoors?\b/i.test(own('en'))); assert.ok(!/\bTür/.test(own('de'))); });
test('goals unlock blades within reach', () => {
  assert.ok(Math.max(...Object.values(UNLOCK)) <= GOALS.length); assert.equal(nextGoals([]).length, 3);
  const s = { otherDoor: 2, flowers: 0, eights: 0, maxCombo: 0, diveCross: 0, lowAir: 1, flowerMax: 0, carried: 0, saved: 0, pikes: 0, sunk: 0, time: 0 };
  assert.deepEqual(newlyReached({ stats: s, score: 0 }, []), ['door']);
});
test('the page asks no other server for anything', () => { for (const f of ['index.html', 'style.css', 'js/main.js', 'js/render.js', 'js/figures.js', 'js/audio.js', 'series.css', 'js/series.js']) assert.ok(!/https?:\/\/(?!rabauer\.dev\/)(?!www\.w3\.org)/.test(read(f)), f); });
