// The sound under the weather and the places: each painted once into a long stereo loop, so it costs one source however
// much happens in it. None is a flat bed of noise: they are many small things at chance times, drops, gusts, chirps, bubbles.
// Events wrap round the end and the filtered parts are faded into their own start, so there is no seam.
export const BED_RATE = 22050;
const T = 12, N = BED_RATE * T, FADE = BED_RATE, TAU = Math.PI * 2;
const rr = (a, b) => a + Math.random() * (b - a);
// a slow rise and fall, 0..1, that comes round n times in a loop
const swell = (t, n, phase = 0) => .5 + .5 * Math.sin(TAU * n * t / T + phase);

// mono samples from draw(seconds in, share gone) laid into both ears. at: seconds into the loop, side 0 left to 1 right
function lay(out, at, seconds, side, draw) {
  const [L, R] = out, start = (at % T + T) % T * BED_RATE | 0, n = seconds * BED_RATE | 0;
  for (let i = 0; i < n; i++) {
    const x = draw(i / BED_RATE, i / n), j = (start + i) % N;
    L[j] += x * (1 - side); R[j] += x * side;
  }
}
// a note that glides from f0 to f1 and dies away: a drop in a puddle, a bubble, a cricket
function note(out, at, d, f0, f1, v, side, attack = .002) {
  let p = 0;
  lay(out, at, d, side, (t, q) => { p += (f0 + (f1 - f0) * q) / BED_RATE; return Math.sin(p * TAU) * v * Math.min(1, t / attack) * (1 - q) ** 2; });
}
// a tiny dull or bright knock with no pitch: a drop on the ground, a grain of sand, a leaf
function tick(out, at, d, cut, v, side) {
  const k = 1 - Math.exp(-TAU * cut / BED_RATE);
  let low = 0;
  lay(out, at, d, side, (t, q) => { low += (Math.random() * 2 - 1 - low) * k; return low * v * Math.min(1, t / .0005) * (1 - q) ** 3; });
}
// noise through a filter that moves. freq(t) and loud(t) must come round with the loop
function band(out, type, q, freq, loud, side = .5) {
  const x = new Float32Array(N + FADE), k = 1 / q;
  let g = 0, h = 0, a = 0, s1 = 0, s2 = 0;
  for (let i = 0; i < x.length; i++) {
    const t = i / BED_RATE;
    if (i % 64 == 0) { g = Math.tan(Math.PI * freq(t) / BED_RATE); h = 1 / (1 + g * (g + k)); a = loud(t); }
    const b = h * (s1 + g * (Math.random() * 2 - 1 - s2)), l = s2 + g * b;
    s1 = 2 * b - s1; s2 = 2 * l - s2;
    x[i] = (type == 'lowpass' ? l : k * b) * a;
  }
  for (let i = 0; i < FADE; i++) { const w = i / FADE * Math.PI / 2; x[i] = x[i] * Math.sin(w) + x[N + i] * Math.cos(w); }
  for (let i = 0; i < N; i++) { out[0][i] += x[i] * (1 - side); out[1][i] += x[i] * side; }
}
// n times: draw(when)
const often = (n, draw) => { for (let i = 0; i < n; i++) draw(Math.random() * T); };
// dust, leaves or foam: a lot of tiny knocks close together
function flurry(out, at, n, seconds, d, cut, v) {
  const side = rr(.15, .85);
  for (let i = 0; i < n; i++) tick(out, at + rr(0, seconds), d, cut * rr(.6, 1.4), v * rr(.3, 1), side + rr(-.1, .1));
}

// [loudness of the finished loop, recipe]
const BEDS = {
  rain: [.1, out => {
    const gust = t => (.65 + .35 * swell(t, 2)) * (.8 + .4 * swell(t, 5, 1));
    // on the ground: a great many, most of them faint and a few close by
    often(2300, t => tick(out, t, rr(.003, .009), rr(1200, 5500), (.12 + Math.random() ** 4 * 1.3) * gust(t), rr(.05, .95)));
    // pats on roofs and leaves
    often(320, t => { const f = rr(230, 620); note(out, t, rr(.012, .03), f, f * .7, rr(.06, .24) * gust(t), rr(.1, .9), .001); });
    // plinks into puddles, rising
    often(150, t => { const f = rr(850, 2100); note(out, t, rr(.018, .05), f, f * rr(1.3, 1.9), (.03 + Math.random() ** 2 * .17) * gust(t), rr(.1, .9)); });
    // and on tin
    often(55, t => { const f = rr(1700, 3200), side = rr(0, 1), v = rr(.02, .09) * gust(t); note(out, t, .06, f, f, v, side, .001); note(out, t, .03, f * 2.76, f * 2.76, v * .6, side, .001); });
    // far below them all, a dark rumble
    band(out, 'lowpass', .7, () => 120, t => .55 + .35 * swell(t, 1));
  }],
  // fog: a few narrow whistles that come and go, buffeting, and leaves when it picks up
  wind: [.08, out => {
    [[270, 9, 1, 0, .1], [420, 12, 2, 2, .35], [640, 15, 3, 4, .8]].forEach(([f, q, n, at, side]) =>
      band(out, 'bandpass', q, t => f * (1 + .22 * Math.sin(TAU * n * t / T + at + 1)), t => 2.2 * swell(t, n, at) ** 3 * (270 / f) ** .5, side));
    band(out, 'lowpass', .8, () => 170, t => 1.3 * swell(t, 3, 1) ** 2 * (.7 + .3 * swell(t, 37)));
    for (let i = 0; i < 7; i++) flurry(out, i * T / 7 + rr(0, 1), 60, rr(.5, 1.2), .008, 3500, .16);
  }],
  // a deep roar in gusts, and grains rattling on everything
  sand: [.1, out => {
    const gust = t => swell(t, 3) ** 2;
    band(out, 'lowpass', .9, t => 240 + 180 * gust(t), t => .5 + 1.4 * gust(t));
    band(out, 'bandpass', 7, t => 520 + 260 * swell(t, 3, -.6), t => 1.6 * gust(t), .3);
    often(4200, t => tick(out, t, rr(.001, .003), rr(2500, 7000), Math.random() ** 3 * (.05 + .7 * gust(t)), rr(0, 1)));
    for (let i = 0; i < 9; i++) flurry(out, rr(0, T), 40, .35, .004, 2200, .35);
  }],
  // crickets each with its own pitch and pace, and a frog now and then
  night: [.045, out => {
    [[4100, 15, .15], [4650, 11, .8], [3650, 9, .6], [5100, 17, .3]].forEach(([f, n, side], c) => {
      for (let i = 0; i < n; i++) if ((i + c * 3) % 7 < 5) for (let j = 0; j < 3; j++) note(out, (i + c * .23) * T / n + j * .036, .028, f, f * .99, .16 - c * .025, side, .007);
    });
    for (const [at, f, side] of [[1.4, 190, .2], [2.1, 180, .2], [6.3, 260, .85], [9.2, 185, .3], [9.8, 200, .3]]) {
      for (let j = 0; j < 9; j++) { note(out, at + j * .022, .02, f, f * .9, .35, side, .003); note(out, at + j * .022, .016, f * 3.1, f * 2.8, .12, side, .003); }
    }
    band(out, 'lowpass', .7, () => 200, t => .25 + .15 * swell(t, 1));
  }],
  // three waves a loop that rise, break into foam and draw back, water lapping and a gull
  sea: [.085, out => {
    const wave = t => swell(t, 3, -Math.PI / 2) ** 2;
    band(out, 'lowpass', .7, t => 180 + 700 * wave(t), t => .25 + 1.3 * wave(t), .4);
    for (let w = 0; w < 3; w++) {
      const crest = (w + .5) * T / 3;
      for (let i = 0; i < 260; i++) { const late = Math.random() ** 2 * 1.8, f = rr(700, 2600); note(out, crest + late - .2, rr(.01, .025), f, f * 1.6, rr(.02, .13) * (1 - late / 2), rr(0, 1)); }
    }
    often(45, t => { const f = rr(260, 620); note(out, t, rr(.04, .09), f, f * 1.9, rr(.05, .18), rr(.1, .9), .008); });
    for (const [at, side] of [[2.6, .8], [8.9, .15]]) for (let j = 0; j < 3; j++) { note(out, at + j * .3, .24, 1450 - j * 60, 950, .07, side, .04); note(out, at + j * .3, .2, 2900 - j * 120, 1900, .025, side, .04); }
  }],
  // thick bubbles that swell and burst, spits of fire and the ground grumbling
  lava: [.11, out => {
    band(out, 'lowpass', .9, t => 80 + 40 * swell(t, 2), t => 1 + .6 * swell(t, 5, 2));
    often(80, t => {
      const f = rr(55, 150), d = rr(.09, .22), v = .15 + Math.random() ** 2 * .75, side = rr(.1, .9);
      note(out, t, d, f, f * 2.8, v, side, d * .6);
      tick(out, t + d * .85, .02, 1800, v * .6, side);
    });
    for (let i = 0; i < 12; i++) flurry(out, rr(0, T), 25, .4, .003, 4000, .3);
  }],
};

// both channels of the loop of that name, or nothing
export function bed(kind) {
  if (!Object.hasOwn(BEDS, kind)) return;
  const [loud, recipe] = BEDS[kind], out = [new Float32Array(N), new Float32Array(N)];
  recipe(out);
  let e = 0;
  for (const c of out) for (let i = 0; i < N; i++) e += c[i] * c[i];
  const k = loud / Math.sqrt(e / (2 * N) || 1);
  // the few loudest drops are rounded off, never clipped
  for (const c of out) for (let i = 0; i < N; i++) c[i] = Math.tanh(c[i] * k / .9) * .9;
  return out;
}
// Also runs as a worker of js/audio.js: painted away from the game, a slow laptop does not stop for it
if (typeof document == 'undefined' && typeof postMessage == 'function') onmessage = ({ data }) => {
  const ears = bed(data);
  if (ears) postMessage({ k: data, ears }, ears.map(c => c.buffer));
};
