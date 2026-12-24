import { simulate } from '../public/js/rules.js';
import * as B from './bots.mjs';
const N = Number(process.argv[2]) || 24;
const list = { circle: B.circle, wide: B.wideCircle, idle: B.idle, still: () => B.still()(), waver: B.waver, metronome: B.metronome, pingpong: B.pingpong, beginner: B.beginner, mid: (s) => B.skater(0.4, s), eighter: B.eighter, strong: (s) => B.skater(1, s) };
const med = (a) => a.sort((x, y) => x - y)[a.length >> 1];
const only = process.argv[4]?.split(',');
for (const [name, mk] of Object.entries(list)) {
  if (only && !only.includes(name)) continue;
  const gs = []; const t0 = Date.now();
  for (let s = 1; s <= N; s++) gs.push(simulate({ seed: s, blade: process.argv[3] || 'classic' }, [mk(s)]));
  const st = (k) => (gs.reduce((a, g) => a + g.sk[0].stats[k], 0) / N).toFixed(1);
  console.log(name.padEnd(10), 'time', med(gs.map((g) => g.t)).toFixed(0).padStart(4), 'min', Math.min(...gs.map((g) => g.t)).toFixed(0), 'max', Math.max(...gs.map((g) => g.t)).toFixed(0),
    '| score', String(med(gs.map((g) => g.sk[0].score))).padStart(6), '| air/ice', gs.filter((g) => g.over?.cause === 'air').length, gs.filter((g) => g.over?.cause === 'ice').length,
    '| dives', st('dives'), 'other', st('otherDoor'), 'cross', st('cross'), 'below', st('below'), 'eights', st('eights'), 'flw', st('flowers'), 'combo', st('maxCombo'), 'ms', Date.now() - t0);
}
