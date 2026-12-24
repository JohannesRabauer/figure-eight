// Goals teach better play; reaching them unlocks blades that change how you skate.
export const GOALS = [
  ['door', (s) => s.otherDoor >= 1], ['flower', (s) => s.flowers >= 3], ['eight', (s) => s.eights >= 1], ['combo', (s) => s.maxCombo >= 10],
  ['dive', (s) => s.diveCross >= 6], ['breath', (s) => s.lowAir < 0.15], ['twin', (s) => s.flowerMax >= 2], ['carry', (s) => s.carried >= 8],
  ['saved', (s) => s.saved >= 1], ['score', (s, p) => p.score >= 5000], ['pike', (s) => s.pikes >= 1], ['sunk', (s) => s.sunk >= 1],
  ['eights', (s) => s.eights >= 3], ['plate', (s) => s.time >= 240],
];
export const UNLOCK = { classic: 0, long: 2, dancer: 4, diver: 6, ember: 9 };
export const newlyReached = (p, done) => GOALS.filter(([id, ok]) => !done.includes(id) && ok(p.stats, p)).map(([id]) => id);
export const nextGoals = (done, n = 3) => GOALS.map(([id]) => id).filter((id) => !done.includes(id)).slice(0, n);
