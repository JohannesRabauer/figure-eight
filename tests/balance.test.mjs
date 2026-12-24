import test from 'node:test';
import assert from 'node:assert/strict';
import { simulate } from '../public/js/rules.js';
import * as B from '../tools/bots.mjs';
const N = 21, med = (a) => a.sort((x, y) => x - y)[a.length >> 1];
const play = (mk) => { const g = Array.from({ length: N }, (_, s) => simulate({ seed: s + 1 }, [mk(s + 1)], 900)); return { score: med(g.map((x) => x.sk[0].score)), time: med(g.map((x) => x.t)), all: g.every((x) => x.over) }; };
const beginner = play(B.beginner), mid = play((s) => B.skater(0.4, s));
test('a beginner lasts about 30 to 90 seconds', () => assert.ok(beginner.time > 30 && beginner.time < 100, `${beginner.time}`));
test('a better player clearly outscores a beginner', () => assert.ok(mid.score > beginner.score * 1.8, `${mid.score} ${beginner.score}`));
for (const [name, mk] of Object.entries({ circle: B.circle, wide: B.wideCircle, idle: B.idle, still: () => B.still()(), waver: B.waver, metronome: B.metronome, pingpong: B.pingpong })) {
  test(`dull strategy does not pay: ${name}`, () => { const r = play(mk); assert.ok(r.all, 'survives forever'); assert.ok(r.score < beginner.score * 0.75, `${r.score} against ${beginner.score}`); });
}
