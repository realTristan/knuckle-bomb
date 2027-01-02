// The rain is made here and is no recording: single drops on roof, leaves and puddles over the soft patter of many far ones,
// in gusts. Made once when first asked for, and it comes round without a seam (what runs over the end goes on at the start).
// Careful: never a noise running through a filter, and no hissy recording: both sounded like static to the owner.

import { rr } from '../core.ts';

export const RAIN_SECONDS = 20;
const TAU = Math.PI * 2;

// how hard it comes down at second t: two slow gusts that fit the loop a whole number of times
const gust = (t) =>
  0.72 + 0.18 * Math.sin((TAU * 2 * t) / RAIN_SECONDS) + 0.08 * Math.sin((TAU * 5 * t) / RAIN_SECONDS + 1.7);

// kinds of drop: n a second, loudness from..to, pitch from..to, ring in seconds, how far it rises (a puddle), tick of the hit
const DROPS = [
  { n: 7, v: [0.16, 0.5], f: [800, 2200], ring: [0.004, 0.009], up: 0.7, hit: 0.2 }, // plip, into a puddle
  { n: 9, v: [0.12, 0.6], f: [1100, 3000], ring: [0.0015, 0.004], up: 0, hit: 0.7 }, // tap, on a roof or a leaf
  { n: 3, v: [0.25, 0.55], f: [260, 600], ring: [0.004, 0.008], up: 0, hit: 0.3 }, // a fat one on wood
  { n: 70, v: [0.03, 0.14], f: [900, 3200], ring: [0.0012, 0.004], up: 0, hit: 0.5 }, // close around
  { n: 520, v: [0.006, 0.03], f: [700, 2600], ring: [0.0012, 0.003], up: 0, hit: 0.4 }, // the patter far off
];

/** Both ears of the loop, at that sample rate. A generator: it stops now and then, so it can be made between frames. */
export function* paintRain(rate) {
  const N = (RAIN_SECONDS * rate) | 0,
    L = new Float32Array(N),
    R = new Float32Array(N);
  let made = 0;
  for (const D of DROPS) {
    for (let k = D.n * RAIN_SECONDS; k > 0; k--) {
      let t = rr(0, RAIN_SECONDS);
      while (rr(0, 1) > gust(t)) {
        t = rr(0, RAIN_SECONDS);
      }
      // most drops are small ones
      const v = (D.v[0] + (D.v[1] - D.v[0]) * rr(0, 1) ** 2.5) * (0.6 + 0.6 * gust(t)),
        f = rr(D.f[0], D.f[1]),
        ring = rr(D.ring[0], D.ring[1]),
        side = rr(0.1, 0.9),
        l = v * Math.cos((side * Math.PI) / 2),
        r = v * Math.sin((side * Math.PI) / 2),
        start = (t * rate) | 0,
        fade = Math.exp(-1 / (ring * rate)),
        tick = Math.exp(-1 / (0.0004 * rate));
      // the ring is a sine that turns on by one step a sample: far quicker than asking Math.sin thousands of thousands of times
      const n = (ring * 5 * rate) | 0,
        w = (TAU * f) / rate,
        c = Math.cos(w),
        d = Math.sin(w);
      let re = 1,
        im = 0,
        e = 1,
        h = D.hit * 0.5,
        last = 0;
      for (let i = 0; i < n; i++) {
        let y = im * e * Math.min(1, i / 12);
        // the hit itself: a speck of noise, its lows taken out
        if (h > 0.004) {
          const x = rr(-1, 1);
          y += (x - last) * h;
          last = x;
          h *= tick;
        }
        if (D.up) {
          y = Math.sin(w * i * (1 + (D.up * i) / n / 2)) * e * Math.min(1, i / 12);
        } else {
          const t = re * c - im * d;
          im = im * c + re * d;
          re = t;
        }
        const at = (start + i) % N;
        L[at] += y * l;
        R[at] += y * r;
        e *= fade;
      }
      if (++made % 100 == 0) {
        yield;
      }
    }
  }
  // a wet surface swallows the sharpest edge, and the ends are soft so no drop is a crack
  for (const c of [L, R]) {
    const a = 1 - Math.exp((-TAU * 4200) / rate);
    let y = 0;
    for (let i = -2000; i < N; i++) {
      y += (c[(i + N) % N] - y) * a;
      if (i >= 0) {
        c[i] = y;
      }
    }
    let sum = 0;
    for (let i = 0; i < N; i++) {
      sum += c[i] * c[i];
    }
    const g = 0.06 / Math.sqrt(sum / N);
    for (let i = 0; i < N; i++) {
      c[i] = Math.tanh(c[i] * g * 2.2) / 2.2;
    }
    yield;
  }
  return [L, R];
}
