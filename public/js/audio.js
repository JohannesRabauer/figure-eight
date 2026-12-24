// All sound is synthesised. Above: dry music box. Below: soft, low and echoing.
let ac, out, wet, scrape, scrapeGain, scrapeFilter, low, muted = false;
const SCALE = [0, 2, 4, 7, 9]; // pentatonic, so any run of crossings is a tune
const note = (n, base = 392) => base * 2 ** ((SCALE[((n % 5) + 5) % 5] + 12 * Math.floor(n / 5)) / 12);

export function wake() {
  if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
  const C = window.AudioContext || window.webkitAudioContext;
  if (!C) return;
  try { ac = new C(); } catch { return; }
  out = ac.createGain(); out.gain.value = muted ? 0 : 0.55;
  const comp = ac.createDynamicsCompressor();
  low = ac.createBiquadFilter(); low.type = 'lowpass'; low.frequency.value = 14000;
  low.connect(out).connect(comp).connect(ac.destination);
  wet = ac.createGain(); wet.gain.value = 0.12;
  const d = ac.createDelay(1), fb = ac.createGain(); d.delayTime.value = 0.29; fb.gain.value = 0.42;
  wet.connect(d); d.connect(fb).connect(d); d.connect(low);
  const buf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate), b = buf.getChannelData(0);
  for (let i = 0; i < b.length; i++) b[i] = Math.random() * 2 - 1;
  noiseBuf = buf;
  scrape = ac.createBufferSource(); scrape.buffer = buf; scrape.loop = true;
  scrapeFilter = ac.createBiquadFilter(); scrapeFilter.type = 'bandpass'; scrapeFilter.Q.value = 0.8;
  scrapeGain = ac.createGain(); scrapeGain.gain.value = 0;
  scrape.connect(scrapeFilter).connect(scrapeGain).connect(low); scrape.start();
}
let noiseBuf;
export function setMuted(m) { muted = m; if (ac) out.gain.setTargetAtTime(m ? 0 : 0.55, ac.currentTime, 0.03); }
export function sleep() { if (ac && ac.state === 'running') ac.suspend(); }

function tone(f, len, { type = 'sine', vol = 0.2, to = 0, at = 0, a = 0.005 } = {}) {
  if (!ac || muted) return;
  const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + len);
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  o.connect(g); g.connect(low); g.connect(wet); o.start(t); o.stop(t + len + 0.05);
}
function noise(len, f, vol, { to = 0, at = 0, q = 1, type = 'bandpass' } = {}) {
  if (!ac || muted) return;
  const t = ac.currentTime + at, s = ac.createBufferSource(), g = ac.createGain(), b = ac.createBiquadFilter();
  s.buffer = noiseBuf; b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f, t); if (to) b.frequency.exponentialRampToValueAtTime(to, t + len);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  s.connect(b).connect(g).connect(low); s.start(t, Math.random()); s.stop(t + len);
}
/** Blades on the ice: louder and brighter the harder you lean. */
export function skate(lean, speed, below, on) {
  if (!ac) return;
  const t = ac.currentTime;
  scrapeGain.gain.setTargetAtTime(on ? (0.018 + 0.075 * lean) * (below ? 0.5 : 1) : 0, t, 0.05);
  scrapeFilter.frequency.setTargetAtTime(below ? 500 + 400 * lean : 2100 + 2200 * lean + speed * 3, t, 0.05);
}
export function world(below) {
  if (!ac) return;
  low.frequency.setTargetAtTime(below ? 1900 : 14000, ac.currentTime, 0.12);
  wet.gain.setTargetAtTime(below ? 0.55 : 0.12, ac.currentTime, 0.1);
}
const bell = (f, v, at = 0) => { tone(f, 0.7, { type: 'triangle', vol: v, at }); tone(f * 2.01, 0.35, { vol: v * 0.35, at }); };
let padAt = 0, padStep = 0;
/** A slow, sparse accompaniment that follows the side you are on and how tight things are. */
export function music(below, tension) {
  if (!ac || muted || ac.currentTime < padAt) return;
  padAt = ac.currentTime + (tension > 0.75 ? 0.42 : below ? 1.1 : 0.84);
  const roots = below ? [98, 110, 82.4, 98] : [196, 165, 147, 175], r = roots[(padStep >> 3) % 4];
  const pat = [0, 7, 12, 7, 16, 12, 7, 12];
  tone(r * 2 ** (pat[padStep % 8] / 12), below ? 2.4 : 1.1, { type: below ? 'sine' : 'triangle', vol: below ? 0.09 : 0.045, a: below ? 0.25 : 0.01 });
  if (padStep % 8 === 0) tone(r / 2, 3.4, { vol: 0.08, a: 0.4 });
  if (tension > 0.75) tone(below ? 62 : 58, 0.16, { vol: 0.28 });
  padStep++;
}
export const sfx = {
  cross: (c) => { bell(note(Math.min(c, 14)), 0.17); noise(0.12, 3000, 0.12); },
  below: (c) => { bell(note(Math.min(c, 14), 294), 0.24); tone(note(Math.min(c, 14), 147), 1, { vol: 0.12 }); },
  worn: () => tone(196, 0.14, { type: 'triangle', vol: 0.07 }),
  hole: () => { noise(0.25, 900, 0.25, { to: 200 }); tone(140, 0.2, { vol: 0.16, to: 60 }); },
  dive: () => { noise(0.5, 1500, 0.4, { to: 160 }); tone(420, 0.6, { vol: 0.25, to: 70 }); },
  surface: () => { noise(0.4, 500, 0.35, { to: 3500 }); tone(180, 0.35, { vol: 0.2, to: 620 }); },
  eight: () => [0, 2, 4, 5, 7].forEach((n, i) => bell(note(n + 5), 0.15, i * 0.07)),
  flower: (i) => bell(note(6 + i * 2), 0.15, i * 0.08),
  lantern: () => bell(note(7, 330), 0.12),
  big: () => [0, 4, 7, 9].forEach((n, i) => bell(note(n + 2), 0.17, i * 0.08)),
  warn: () => { tone(330, 0.25, { type: 'triangle', vol: 0.16 }); tone(277, 0.4, { type: 'triangle', vol: 0.16, at: 0.18 }); },
  news: () => { bell(523, 0.12); bell(784, 0.12, 0.13); },
  crack: () => { noise(0.35, 700, 0.6, { to: 120 }); noise(0.08, 2600, 0.4, { at: 0.07 }); noise(0.2, 1200, 0.35, { at: 0.17, to: 200 }); },
  struck: () => { tone(160, 0.3, { type: 'square', vol: 0.12, to: 70 }); noise(0.15, 800, 0.4); },
  push: () => noise(0.14, 4200, 0.1, { to: 7000 }),
  plop: () => tone(300, 0.25, { vol: 0.3, to: 80 }),
  sealed: () => tone(1400, 0.25, { vol: 0.03, to: 2100 }),
  over: () => { [7, 4, 2, 0].forEach((n, i) => tone(note(n, 196), 0.9, { type: 'triangle', vol: 0.17, at: i * 0.17 })); },
  ui: () => tone(620, 0.08, { type: 'triangle', vol: 0.08 }),
};
