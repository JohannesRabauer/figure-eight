// How long duel rounds last, whether both starts are fair, and what ends them.
import { simulate } from '../public/js/rules.js';
import { skater, beginner, circle } from './bots.mjs';
const N = Number(process.argv[3]) || 160, pairs = { even: [(s) => skater(0.5, s), (s) => skater(0.5, s + 99)], strongFirst: [(s) => skater(1, s), (s) => skater(0.3, s + 9)], strongSecond: [(s) => skater(0.3, s), (s) => skater(1, s + 9)], practisedFirst: [(s) => skater(0.5, s), (s) => beginner(s + 50)], practisedSecond: [(s) => beginner(s), (s) => skater(0.5, s + 99)], beginners: [(s) => beginner(s), (s) => beginner(s + 50)], hunterFirst: [(s) => skater(0.5, s, 80), (s) => skater(0.5, s + 99)], hunterSecond: [(s) => skater(0.5, s), (s) => skater(0.5, s + 99, 80)], circler: [() => circle(), (s) => skater(0.5, s)] };
for (const [k, [a, b]] of Object.entries(pairs)) {
  if (process.argv[2] && !process.argv[2].split(',').includes(k)) continue;
  const g = Array.from({ length: N }, (_, s) => simulate({ seed: s, players: 2 }, [a(s), b(s)], 300)), T = g.map((x) => x.t).sort((x, y) => x - y);
  console.log(k.padEnd(13), 'round', T.map(Math.round).filter((_, i) => i % Math.ceil(N / 4) === 0).join('/'), 'first wins', g.filter((x) => x.over?.loser === 1).length, 'of', N, 'air', g.filter((x) => x.over?.cause === 'air').length, 'unfinished', g.filter((x) => !x.over).length);
}
