// Goals teach better play; reaching them unlocks blades that change how you skate.
export const GOALS = [
  ['door', (s) => s.otherDoor >= 2], ['flower', (s) => s.flowers >= 3], ['eight', (s) => s.eights >= 1], ['combo', (s) => s.maxCombo >= 15],
  ['dive', (s) => s.diveCross >= 8], ['breath', (s) => s.lowAir < 0.15], ['twin', (s) => s.flowerMax >= 2], ['carry', (s) => s.carried >= 12],
  ['saved', (s) => s.saved >= 1 && s.time > 45], ['score', (s, p) => p.score >= 8000], ['pike', (s) => s.pikes >= 1], ['sunk', (s) => s.sunk >= 1],
  ['eights', (s) => s.eights >= 3], ['deep', (s) => s.diveCross >= 14], ['plate', (s) => s.time >= 240], ['combo2', (s) => s.maxCombo >= 35], ['score2', (s, p) => p.score >= 30000],
  ['ducks', (s) => s.ducks >= 3], ['charms', (s) => s.charms >= 3], ['wels', (s) => s.wels >= 1], ['glaze', (s) => s.time >= 300],
];
export const UNLOCK = { classic: 0, long: 2, dancer: 5, diver: 8, ember: 11 };
export const newlyReached = (p, done) => GOALS.filter(([id, ok]) => !done.includes(id) && ok(p.stats, p)).map(([id]) => id);
export const nextGoals = (done, n = 3) => GOALS.map(([id]) => id).filter((id) => !done.includes(id)).slice(0, n);
