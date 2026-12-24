// The skater and the small signs, cut from paper: flat colours, dark ink, light from the top left.
const INK = '#2b1b33', TAU = Math.PI * 2;
const mix = (a, b, f) => `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * f)).join()})`;

export function drawHat(c, x, y, r, color) {
  c.save(); c.translate(x, y); c.lineJoin = 'round'; c.strokeStyle = INK; c.lineWidth = 3;
  c.beginPath(); c.arc(0, -r * 1.45, r * 0.36, 0, TAU); c.fillStyle = '#fff6e0'; c.fill(); c.stroke();
  c.beginPath(); c.moveTo(-r * 1.04, -r * 0.3); c.bezierCurveTo(-r * 1.02, -r * 1.55, r * 1.02, -r * 1.55, r * 1.04, -r * 0.3); c.closePath(); c.fillStyle = color; c.fill(); c.stroke();
  c.beginPath(); c.roundRect(-r * 1.14, -r * 0.55, r * 2.28, r * 0.42, 4); c.fillStyle = '#fff6e0'; c.fill(); c.stroke();
  c.restore();
}

/**
 * One skater, feet at 0,0, head up. `lx`, `ly` point where they are going and looking.
 * face: calm, happy, scared, breath (holding it), dizzy, wow.
 */
export function drawFigure(c, { coat, hat, scarf, face, lx, ly, stride, lean, air, time, mark, flip }) {
  const line = (w, color) => { c.lineWidth = w; c.strokeStyle = color; c.stroke(); }, side = lx < 0 ? -1 : 1;
  c.lineCap = 'round'; c.lineJoin = 'round';
  // legs
  for (const e of [-1, 1]) {
    const fx = e * 7 + e * stride * 0.9 * Math.abs(lx) + lean * e * 3, fy = -2 - Math.max(0, e * stride) * 0.5;
    c.beginPath(); c.moveTo(e * 5, -24); c.lineTo(fx, fy - 4); line(11, INK); line(5.5, '#4a3a5c');
    c.beginPath(); c.moveTo(fx - 5, fy + 2); c.lineTo(fx + 6 * side, fy + 2); line(3, INK);
  }
  // arms: up when happy, out for balance, hands to the mouth when frightened
  const arms = face === 'happy' || face === 'wow' ? [[-25, -62], [25, -62]] : face === 'scared' ? [[-19, -56], [19, -56]] : face === 'dizzy' ? [[-24, -20], [26, -26]] : [[-23, -30 - lean * 12 + stride], [23, -30 - lean * 12 - stride]];
  for (const [i, [x, y]] of arms.entries()) { const e = i ? 1 : -1; c.beginPath(); c.moveTo(e * 9, -42); c.lineTo(x, y); line(12, INK); line(6.5, coat); c.beginPath(); c.arc(x, y, 4.5, 0, TAU); c.fillStyle = '#fff6e0'; c.fill(); line(2.5, INK); }
  // coat
  c.beginPath(); c.moveTo(-10, -47); c.lineTo(10, -47); c.quadraticCurveTo(15, -34, 17, -17); c.quadraticCurveTo(0, -11, -17, -17); c.quadraticCurveTo(-15, -34, -10, -47); c.closePath(); c.fillStyle = coat; c.fill(); line(3.4, INK);
  c.beginPath(); c.arc(3 * lx, -35, 1.8, 0, TAU); c.arc(3 * lx, -26, 1.8, 0, TAU); c.fillStyle = '#fff6e0'; c.fill();
  c.beginPath(); c.moveTo(-11, -46); c.quadraticCurveTo(0, -40, 11, -46); line(12, INK); line(7, scarf);
  // head
  const r = 17, y = -62, hold = face === 'breath' || (flip && face === 'scared'), skin = flip ? mix([247, 211, 178], [150, 150, 225], Math.max(0, 0.75 - air) * 1.2) : face === 'scared' ? '#fbe6d2' : '#f7d3b2';
  c.beginPath(); c.arc(0, y, r, 0, TAU); c.fillStyle = skin; c.fill(); line(3.4, INK);
  if (hold) for (const e of [-1, 1]) { c.beginPath(); c.arc(e * 11 + lx * 4, y + 7, 6.5, 0, TAU); c.fillStyle = skin; c.fill(); line(2.4, INK); }
  const ex = lx * 6, ey = y + 1 + ly * 3; c.fillStyle = INK;
  c.fillStyle = 'rgba(200,50,79,.35)'; for (const e of [-1, 1]) { c.beginPath(); c.arc(e * 9 + ex * 0.8, ey + 5, 3.2, 0, TAU); c.fill(); }
  for (const e of [-1, 1]) {
    const x = e * 6 + ex; c.beginPath();
    if (face === 'happy') { c.arc(x, ey + 1, 3.4, Math.PI + 0.2, -0.2); line(2.8, INK); }
    else if (face === 'dizzy') { c.moveTo(x - 3, ey - 3); c.lineTo(x + 3, ey + 3); c.moveTo(x + 3, ey - 3); c.lineTo(x - 3, ey + 3); line(2.8, INK); }
    else if (face === 'scared' || face === 'wow') { c.arc(x, ey, 4.8, 0, TAU); c.fillStyle = '#fff'; c.fill(); line(2.2, INK); c.beginPath(); c.arc(x + lx, ey + ly, 2, 0, TAU); c.fillStyle = INK; c.fill(); }
    else { c.arc(x, ey, 2.9, 0, TAU); c.fillStyle = INK; c.fill(); c.beginPath(); c.arc(x - 1, ey - 1, 1, 0, TAU); c.fillStyle = '#fff'; c.fill(); }
  }
  c.beginPath(); const my = ey + 8;
  if (hold) { c.moveTo(ex - 2, my); c.lineTo(ex + 2, my); line(2.6, INK); }
  else if (face === 'happy') { c.arc(ex, my - 2, 5, 0, Math.PI); c.closePath(); c.fillStyle = INK; c.fill(); }
  else if (face === 'scared' || face === 'wow') { c.ellipse(ex, my, 3, 4, 0, 0, TAU); c.fillStyle = INK; c.fill(); }
  else if (face === 'dizzy') { c.moveTo(ex - 5, my + 1); c.quadraticCurveTo(ex - 2, my - 3, ex, my + 1); c.quadraticCurveTo(ex + 2, my + 4, ex + 5, my); line(2.4, INK); }
  else { c.arc(ex, my - 4, 4.5, 0.35, Math.PI - 0.35); line(2.4, INK); }
  drawHat(c, 0, y, r, hat);
  if (face === 'scared' && !flip) { c.beginPath(); c.moveTo(-side * 20, y - 6); c.quadraticCurveTo(-side * 25, y + 3, -side * 20, y + 3); c.quadraticCurveTo(-side * 16, y + 3, -side * 20, y - 6); c.fillStyle = '#8fdcf5'; c.fill(); line(2, INK); }
  if (face === 'dizzy') for (let i = 0; i < 3; i++) { const a = time * 5 + (i * TAU) / 3; c.beginPath(); c.arc(Math.cos(a) * 22, y - 26 + Math.sin(a) * 6, 3.6, 0, TAU); c.fillStyle = '#f5c13d'; c.fill(); line(2.2, INK); }
  if (mark) { const my2 = y - 40; c.beginPath(); if (mark === 2) { c.moveTo(0, my2 - 10); c.lineTo(10, my2); c.lineTo(0, my2 + 10); c.lineTo(-10, my2); c.closePath(); } else c.arc(0, my2, 8, 0, TAU); c.fillStyle = coat; c.fill(); line(3, INK); }
}

/** The sign of a charm, about 30 units wide, centred on 0,0. */
export function charmIcon(c, id) {
  const line = (w, color = INK) => { c.lineWidth = w; c.strokeStyle = color; c.stroke(); }; c.save(); c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath();
  if (id === 'pick') { c.moveTo(-8, 10); c.lineTo(6, -7); line(7); line(3, '#e0a03a'); c.beginPath(); c.moveTo(-5, -11); c.quadraticCurveTo(7, -13, 12, 2); c.quadraticCurveTo(4, -6, -5, -11); c.fillStyle = '#a7a0ad'; c.fill(); line(2.5); }
  if (id === 'mirror') { for (const e of [-1, 1]) { c.beginPath(); c.ellipse(e * 7, 0, 5, 7, 0, 0, TAU); c.fillStyle = '#2f62b5'; c.fill(); line(2.5); } c.beginPath(); c.moveTo(0, -12); c.lineTo(0, 12); c.setLineDash([2, 5]); line(2.5, '#c8324f'); }
  if (id === 'seams') { c.moveTo(-13, 2); c.lineTo(-5, -6); c.lineTo(1, 4); c.lineTo(7, -5); c.lineTo(13, 1); c.moveTo(1, 4); c.lineTo(3, 12); line(7); line(3.5, '#f5b52e'); }
  if (id === 'lamp') { c.ellipse(0, 0, 9, 10, 0, 0, TAU); c.fillStyle = '#ffd98a'; c.fill(); line(2.5); c.fillStyle = '#f07a3c'; for (const y of [-14, 9]) { c.beginPath(); c.rect(-5, y, 10, 5); c.fill(); line(2.2); } }
  if (id === 'hunter') { c.moveTo(14, 0); c.quadraticCurveTo(3, -10, -6, 0); c.lineTo(-13, -7); c.lineTo(-13, 7); c.lineTo(-6, 0); c.quadraticCurveTo(3, 10, 14, 0); c.closePath(); c.fillStyle = '#7fae86'; c.fill(); line(2.5); c.beginPath(); c.moveTo(4, -4); c.lineTo(8, 0); c.moveTo(8, -4); c.lineTo(4, 0); line(2); }
  if (id === 'whirl') { for (let i = 0; i <= 40; i++) { const a = i * 0.32, r = 1 + i * 0.31; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } line(6.5); line(2.8, '#8fdcf5'); }
  c.restore();
}
