// Sounds of things, worked out sample by sample into one buffer: struck wood and steel, strings, voices, air, parts of guns.
// That is too much work to do live, so audio.js has each sound painted a few times over and plays those.
// Same words as the live tools, same options (dl, a, stay, q, sw, vib, hard, lp), and more on top. The list is in src/guns/README.md.
import type { SoundOpts } from '../types/world.ts';

export const RATE = 44100;
const TAU = Math.PI * 2,
  { sin, cos, exp, tanh, min, max, abs, random } = Math;
const rr = (a, b) => a + random() * (b - a),
  semi = (n) => 2 ** (n / 12);

// What things are made of: partials as [times f, loudness], how many seconds the lowest one rings at 400 Hz, how much sooner the high
// ones die, how long a knock lasts in ms (soft things are touched longer), and how far the pitch sags right after it
const MATTER = {
  wood: {
    m: [
      [1, 1],
      [2.57, 0.5],
      [4.3, 0.28],
      [6.1, 0.14],
    ],
    ring: 0.1,
    damp: 0.5,
    touch: 0.7,
  },
  log: {
    m: [
      [1, 1],
      [1.62, 0.8],
      [2.3, 0.5],
      [2.9, 0.5],
      [4.4, 0.3],
      [6.2, 0.2],
    ],
    ring: 0.13,
    damp: 0.55,
    touch: 1.6,
  }, // hollow: barrels, doors, crates
  steel: {
    m: [
      [1, 0.8],
      [1.009, 0.5],
      [1.52, 0.6],
      [2.31, 1],
      [2.76, 0.5],
      [3.87, 0.6],
      [5.4, 0.4],
      [7.1, 0.25],
    ],
    ring: 0.8,
    damp: 0.25,
    touch: 0.3,
  },
  tin: {
    m: [
      [1, 1],
      [1.34, 0.9],
      [1.87, 0.8],
      [2.63, 0.8],
      [3.5, 0.6],
      [4.9, 0.5],
      [6.3, 0.4],
    ],
    ring: 0.16,
    damp: 0.12,
    touch: 0.35,
  }, // pots, cans, toolboxes
  brass: {
    m: [
      [1, 1],
      [2.02, 0.7],
      [2.98, 0.5],
      [4.1, 0.35],
      [5.3, 0.2],
    ],
    ring: 1.3,
    damp: 0.3,
    touch: 0.5,
  },
  bell: {
    m: [
      [0.5, 0.5],
      [1, 1],
      [1.006, 0.6],
      [1.19, 0.6],
      [1.5, 0.35],
      [2, 0.7],
      [2.74, 0.4],
      [3.76, 0.25],
    ],
    ring: 2,
    damp: 0.35,
    touch: 0.4,
  },
  glass: {
    m: [
      [1, 1],
      [1.012, 0.6],
      [2.32, 0.9],
      [2.35, 0.5],
      [4.25, 0.7],
      [6.63, 0.5],
    ],
    ring: 0.5,
    damp: 0.25,
    touch: 0.25,
  },
  china: {
    m: [
      [1, 1],
      [1.72, 0.8],
      [2.94, 0.6],
      [4.6, 0.4],
      [7.2, 0.3],
    ],
    ring: 0.12,
    damp: 0.15,
    touch: 0.3,
  },
  plastic: {
    m: [
      [1, 1],
      [1.83, 0.7],
      [2.95, 0.4],
      [4.5, 0.25],
    ],
    ring: 0.045,
    damp: 0.4,
    touch: 0.6,
  },
  rubber: {
    m: [
      [1, 1],
      [1.52, 0.5],
      [2.25, 0.2],
    ],
    ring: 0.16,
    damp: 2.4,
    touch: 3,
    sag: 0.5,
  },
  skin: {
    m: [
      [1, 1],
      [1.59, 0.6],
      [2.14, 0.45],
      [2.65, 0.3],
      [3.5, 0.2],
    ],
    ring: 0.3,
    damp: 1.1,
    touch: 1.2,
    sag: 0.35,
  }, // drums
  stone: {
    m: [
      [1, 1],
      [1.7, 0.8],
      [2.9, 0.7],
      [4.6, 0.5],
      [7, 0.3],
    ],
    ring: 0.035,
    damp: 0.15,
    touch: 0.5,
  },
  flesh: {
    m: [
      [1, 1],
      [1.4, 0.5],
      [1.9, 0.25],
    ],
    ring: 0.06,
    damp: 2,
    touch: 4,
    sag: 0.9,
  },
};
// seconds until it is quiet again
export const lasts = (what, f, o) => MATTER[what].ring * (o.d || 1) * (400 / f) ** 0.5 * 1.9 + (o.rub || 0) + 0.03;
// the three notes the mouth puts into a voice
const VOWEL = {
  a: [820, 1250, 2700],
  e: [480, 1950, 2700],
  i: [300, 2300, 3000],
  o: [500, 880, 2500],
  u: [330, 720, 2300],
  y: [300, 1800, 2400],
  n: [1050, 1750, 2900],
  m: [250, 1050, 2200],
};
// rooms: echo times in ms, how much comes back, how dull
const ROOMS = {
  tube: [[2.9, 5.7, 8.8], 0.72, 0.35],
  tin: [[1.7, 2.3, 3.1, 4.3], 0.78, 0.15],
  box: [[4.1, 5.9, 7.7, 9.3], 0.6, 0.5],
  room: [[13, 17, 21, 27], 0.62, 0.5],
  hall: [[31, 41, 53, 67], 0.74, 0.6],
};

// what is built from tones and noises, live as well as painted
export const shared = (tone, noise, rr) => ({
  // the first 5 ms, hard and bright
  crack: (v, f = 3000, o) => noise('highpass', f, f * 0.5, 0.016, v, { a: 0.0005, ...o }),
  // the punch in the chest: drops onto f (40 to 130) at once and stays there. Bent a little, so small speakers have it too
  thump: (f, v, d = 0.12, o) => tone('sine', f * 3.4, f, d, v, { a: 0.001, sw: 0.035, hard: 1, ...o }),
  // partials of f as ratios, the higher the shorter
  bell: (f, list, d, v, o?) =>
    list.forEach((k, i) =>
      tone(i ? 'sine' : 'triangle', f * k, f * k * 0.99, d / (1 + i * 0.6), v / (1 + i * 0.5), { a: 0.001, ...o }),
    ),
  // small clicks in a row, up: each that much higher
  ticks: (n, gap, f, v, o: SoundOpts = {}) => {
    for (let i = 0; i < n; i++) {
      noise('bandpass', f * (o.up || 1) ** i * rr(0.94, 1.06), f * 0.7, 0.022, v, {
        q: 3,
        ...o,
        dl: (o.dl || 0) + i * gap,
      });
    }
  },
  notes: (type, base, list, gap, d, v, o: SoundOpts = {}) =>
    list.forEach((s, i) => tone(type, base * semi(s), base * semi(s), d, v, { ...o, dl: (o.dl || 0) + i * gap })),
});

/** Runs a recipe into a sample buffer. */
export function paint(seconds, recipe) {
  const out = new Float32Array((seconds * RATE) | 0),
    L = out.length;
  const at = (o) => max(0, ((o?.dl || 0) * RATE) | 0);
  // loudness over time: up in a, hold for stay of d, then away
  const env = (v, a, d, stay = 0): [number, () => number] => {
    const up = max(1, a * RATE),
      hold = up + d * stay * RATE,
      end = up + d * RATE,
      fall = exp(Math.log(0.0001 / max(v, 0.0002)) / max(1, end - hold));
    let g = v,
      i = 0;
    return [
      min(end, L) | 0,
      () => {
        const n = i++;
        if (n < up) {
          return (v * n) / up;
        }
        if (n < hold) {
          return g;
        }
        return (g *= fall);
      },
    ];
  };
  // a band of noise or anything else: f and q may move. Zero delay state variable filter
  const filter = (type, q) => {
    let g = 0,
      h = 0,
      s1 = 0,
      s2 = 0;
    const k = 1 / q;
    return {
      set(f) {
        g = Math.tan((Math.PI * min(f, 19000)) / RATE);
        h = 1 / (1 + g * (g + k));
      },
      run(x) {
        const b = h * (s1 + g * (x - s2)),
          l = s2 + g * b;
        s1 = 2 * b - s1;
        s2 = 2 * l - s2;
        if (type == 'lowpass') {
          return l;
        }
        if (type == 'bandpass') {
          return k * b;
        }
        return x - k * b - l;
      },
    };
  };
  // without the corners that fold back into the hearing range
  const corner = (p, d) => {
    if (p < d) {
      return ((p /= d), p + p - p * p - 1);
    }
    if (p > 1 - d) {
      return ((p = (p - 1) / d), p * p + p + p + 1);
    }
    return 0;
  };
  const wave = {
    sine: (p) => sin(p * TAU),
    triangle: (p) => 1 - 4 * abs(p - 0.5),
    sawtooth: (p, d) => 2 * p - 1 - corner(p, d),
    square: (p, d) => (p < 0.5 ? 1 : -1) + corner(p, d) - corner((p + 0.5) % 1, d),
  };

  // fm: [times f, how much, how much at the end] bends it with a second tone: growls and clanging metal. flut: [times a second, 0..1] trembles
  function tone(type, f0, f1, d, v, o: SoundOpts = {}) {
    const s = at(o),
      [n, amp] = env(v, o.a || 0.003, d, o.stay),
      w = wave[type],
      sw = (o.sw || d) * RATE,
      turn = (max(f1, 8) / f0) ** (1 / sw),
      lp = o.lp && filter('lowpass', 0.7);
    let p = type == 'sine' ? 0 : 0.25,
      f = f0,
      m = 0;
    if (lp) {
      lp.set(o.lp);
    }
    for (let i = 0; i < n && s + i < L; i++) {
      let q = f;
      if (i < sw) {
        f *= turn;
      }
      if (o.vib) {
        q += o.vib[1] * sin((TAU * o.vib[0] * i) / RATE);
      }
      if (o.fm) {
        m += (q * o.fm[0]) / RATE;
        q += q * (o.fm[1] + (((o.fm[2] ?? 0) - o.fm[1]) * i) / n) * sin(m * TAU);
      }
      p += q / RATE;
      p -= Math.floor(p);
      let x = w(p, abs(q) / RATE);
      if (o.hard) {
        x = tanh(x * 2.6 * o.hard) / tanh(2.6 * o.hard);
      }
      if (lp) {
        x = lp.run(x);
      }
      out[s + i] += x * amp() * (o.flut ? 1 - o.flut[1] * (0.5 + 0.5 * sin((TAU * o.flut[0] * i) / RATE)) : 1);
    }
  }
  // grain: that many crumbs a second in place of a smooth hiss: fire, gravel, paper, salt
  function noise(type, f0, f1, d, v, o: SoundOpts = {}) {
    const s = at(o),
      [n, amp] = env(v, o.a || 0.002, d, o.stay),
      F = filter(type, o.q || 0.8),
      turn = (max(f1, 20) / f0) ** (16 / n),
      p = (o.grain || 0) / RATE,
      loud = p && min(9, 0.8 / (p * 30) ** 0.5 + 1);
    let f = f0;
    for (let i = 0; i < n && s + i < L; i++) {
      if (i % 16 == 0) {
        F.set(f);
        f *= turn;
      }
      let x;
      if (p) {
        if (random() < p) {
          x = rr(-loud, loud);
        } else {
          x = 0;
        }
      } else {
        x = random() * 2 - 1;
      }

      out[s + i] += F.run(x) * amp() * (o.flut ? 1 - o.flut[1] * (0.5 + 0.5 * sin((TAU * o.flut[0] * i) / RATE)) : 1);
    }
  }
  const made = shared(tone, noise, rr);
  const P = {
    rr,
    semi,
    tone,
    noise,
    ...made,
    // knock on a thing. what: see MATTER. d times its ring, hard 2 a pick and .5 a fist, sag bends the pitch, rub: seconds of scraping or rolling in place of a knock
    struck(what, f, v, o: SoundOpts = {}) {
      const M = MATTER[what],
        s = at(o),
        touch = o.rub ? o.rub * RATE : (M.touch / (o.hard || 1) / 1000) * RATE * 1.4,
        sag = o.sag ?? M.sag ?? 0,
        hit = new Float32Array((touch + 2) | 0);
      let e = 0,
        b = 0;
      for (let i = 0; i < hit.length; i++) {
        b += (rr(-1, 1) - b) * (o.rub ? 0.6 : 0.8);
        e += (hit[i] = (o.rub ? b : 0.6 + b * 0.8) * sin((Math.PI * i) / hit.length)) ** 2;
      }
      for (let i = 0; i < hit.length; i++) {
        hit[i] /= e ** 0.5;
      }
      // the knock itself, which has no pitch
      for (
        let i = 0, k = v * (o.rub ? 0.25 : 0.55) * min(1.4, hit.length ** 0.5 / 5), low = 0;
        i < hit.length && s + i < L;
        i++
      ) {
        out[s + i] += (low += (hit[i] - low) * 0.7) * k * (o.rub ? 2 : 1);
      }
      for (const [k, loud] of M.m) {
        const F = f * k * rr(0.992, 1.008),
          ring = (M.ring * (o.d || 1) * (400 / F) ** 0.5 * 0.9) / (1 + M.damp * (k - 1));
        if (F > 15000) {
          continue;
        }
        const r = exp(-4.6 / (ring * RATE)),
          n = min(L - s, ((ring * 1.9 + (o.rub || 0)) * RATE + touch) | 0),
          soft = 1 / Math.hypot(1, (F * hit.length) / RATE);
        // a short knock is chance, so how much of this partial is in it is measured and evened out: every take is equally loud
        let a = 0,
          d = 0;
        if (!o.rub) {
          for (let i = 0; i < hit.length; i++) {
            a += hit[i] * cos((TAU * F * i) / RATE);
            d += hit[i] * sin((TAU * F * i) / RATE);
          }
        }
        const g = v * loud * rr(0.85, 1.12) * (o.rub ? 0.12 : soft / max(0.05, Math.hypot(a, d)));
        let w = 0,
          c = 0,
          z = 0,
          y1 = 0,
          y2 = 0;
        for (let i = 0; i < n; i++) {
          if (i == 0 || (sag && i % 32 == 0)) {
            w = (TAU * F * (1 + sag * exp(-i / RATE / 0.03))) / RATE;
            c = 2 * r * cos(w);
            z = sin(w) * g;
          }
          const y = (i < hit.length ? hit[i] * z * 0.8 : 0) + c * y1 - r * r * y2;
          y2 = y1;
          y1 = y;
          out[s + i] += y;
        }
      }
    },
    // a string. soft 0 wire to .9 gut, d seconds it rings, bend how far it starts too high (a slack rubber band .2)
    pluck(f, d, v, o: SoundOpts = {}) {
      const s = at(o),
        S = RATE / f,
        buf = new Float32Array(((S * 1.1) | 0) + 4),
        N = buf.length,
        soft = o.soft ?? 0.4,
        keep = 0.001 ** (1 / (f * d)),
        bend = o.bend || 0;
      // softer fingers leave fewer overtones in it
      const c = 1 - exp((-TAU * f * (3 + 40 * (1 - soft) ** 2)) / RATE);
      let low = 0,
        deep = 0,
        most = 0.01;
      for (let i = -N; i < N; i++) {
        low += (rr(-1, 1) - low) * c;
        deep += (low - deep) * c;
        if (i >= 0) {
          buf[i] = deep;
          most = max(most, abs(deep));
        }
      }
      for (let i = 0; i < N; i++) {
        buf[i] /= most;
      }
      for (let i = N; i--;) {
        buf[i] -= buf[((i + N * 0.82) | 0) % N] * 0.9;
      } // plucked near the end
      let last = 0,
        len = S;
      for (let i = 0, w = 0, n = min(L - s, d * RATE * 1.1); i < n; i++) {
        if (i % 32 == 0) {
          len = S / (1 + bend * exp(-i / RATE / (d * 0.25))) - soft * 0.5;
        }
        let p = w - len;
        if (p < 0) {
          p += N;
        }
        const a = p | 0,
          q = p - a,
          x = buf[a] * (1 - q) + buf[a + 1 < N ? a + 1 : 0] * q;
        last = x * (1 - soft * 0.5) + last * soft * 0.5;
        buf[w] = last * keep;
        if (++w == N) {
          w = 0;
        }
        out[s + i] += x * v * min(1, i / 30) * 0.9;
      }
    },
    // a mouth. vowels: a path through a e i o u y, n a duck's nose, m shut. pitch: a list it slides along. rough 0..1, breath 0..1
    say(vowels, pitch, d, v, o: SoundOpts = {}) {
      const s = at(o),
        n = d * RATE,
        V = [...vowels].map((x) => VOWEL[x] || VOWEL.a), // an unknown letter once threw and no shot came out
        F = [filter('bandpass', 7), filter('bandpass', 10), filter('bandpass', 9)],
        size = o.size || 1;
      const way = (l, q, f) => {
        const x = q * (l.length - 1),
          i = min(l.length - 1, x | 0),
          j = min(l.length - 1, i + 1);
        return f(l[i]) + (f(l[j]) - f(l[i])) * (x - i);
      };
      let p = 0,
        turn = 0,
        wob = 0;
      for (let i = 0; i < n && s + i < L; i++) {
        const q = i / n;
        if (i % 64 == 0) {
          F.forEach((f, j) => f.set(way(V, q, (l) => l[j]) * size));
          wob += (rr(-1, 1) - wob) * 0.2;
        }
        const f = way(pitch, q, (x) => x) * (1 + wob * 0.04);
        p += f / RATE;
        if (p > 1) {
          p -= 1;
          turn = 1 - turn;
        }
        const x = (2 * p - 1 - corner(p, f / RATE)) * (1 - (o.rough || 0) * turn) + rr(-1, 1) * (o.breath ?? 0.06);
        out[s + i] +=
          (F[0].run(x) + F[1].run(x) * 0.75 + F[2].run(x) * 0.4) * v * 1.6 * min(1, i / 300) * min(1, (1 - q) * 6);
      }
    },
    // something cuts through the air: up to f and away again, loudest at `at` of the way. edge: how much it sings, turns: whup whup whup
    air(f, d, v, o: SoundOpts = {}) {
      const s = at(o),
        n = d * RATE,
        top = o.at ?? 0.5,
        A = filter('bandpass', o.q || 1.3),
        B = filter('bandpass', 14);
      for (let i = 0; i < n && s + i < L; i++) {
        const q = i / n,
          k = q < top ? q / top : (1 - q) / (1 - top),
          e = k * k * (3 - 2 * k),
          x = rr(-1, 1);
        if (i % 32 == 0) {
          const w = f * (0.35 + 0.65 * e) * (q > top ? 0.9 : 1);
          A.set(w);
          B.set(w * 2.3);
        }
        out[s + i] +=
          (A.run(x) * 1.6 + B.run(x) * 4 * (o.edge || 0)) *
          v *
          e ** 1.6 *
          (o.turns ? 0.5 - 0.5 * cos(TAU * o.turns * q) : 1);
      }
    },
    // the bass of a big shot: falls from way up onto f and is driven into the wall, dirty first and round later. dirt 1 to 8
    drop(f, v, d = 0.3, o: SoundOpts = {}) {
      const s = at(o),
        dirt = o.dirt ?? 3,
        n = d * RATE;
      let p = 0;
      for (let i = 0; i < n && s + i < L; i++) {
        const t = i / RATE,
          q = i / n;
        p += (f * (1 + (o.from ?? 4) * exp(-t / 0.009) + 0.6 * exp(-t / (d * 0.3)))) / RATE;
        out[s + i] += tanh(sin(p * TAU) * (1 + dirt * (1 - q) ** 3)) * v * min(1, i / 20) * (1 - q) ** (o.curve || 1.6);
      }
    },
    // air pushed out of a barrel: a fat burst that turns dull as it leaves. f how bright it starts, d how long it hangs
    blast(f, d, v, o: SoundOpts = {}) {
      const s = at(o),
        n = d * RATE,
        A = filter('lowpass', 0.6);
      let b = 0;
      for (let i = 0; i < n && s + i < L; i++) {
        const q = i / n;
        if (i % 16 == 0) {
          A.set(90 + f * exp(-q * 6));
        }
        b = b * 0.96 + rr(-1, 1) * 0.3;
        out[s + i] +=
          tanh(A.run(rr(-1, 1) * 0.9 + b * 1.1) * (o.dirt || 2)) *
          v *
          min(1, i / 25) *
          (exp(-q * 7) * 0.8 + (1 - q) ** 2 * 0.2);
      }
    },
    // a steel spring let go: the same twang runs up and down it, high notes first
    spring(f, d, v, o: SoundOpts = {}) {
      const s = at(o),
        gap = ((o.gap || 0.05) * RATE) | 0;
      for (let j = 0; j * gap < d * RATE; j++) {
        for (let i = 0, p = 0, n = gap * (1.6 + j * 0.5); i < n && s + j * gap + i < L; i++) {
          const q = i / n;
          p += (f * (0.35 + 3 / (1 + q * (9 + j * 3)))) / RATE;
          out[s + j * gap + i] += sin(p * TAU) * v * (1 - q) ** 2 * min(1, i / 40) * 0.78 ** j;
        }
      }
    },
    // n small things of that stuff fall and hop: shells, coins, crumbs. gap between the first two, each hop is shorter
    drops(what, f, n, v, o: SoundOpts = {}) {
      let t = o.dl || 0,
        g = o.gap || 0.09;
      for (let i = 0; i < n; i++) {
        P.struck(what, f * rr(0.85, 1.2), v * 0.86 ** i * rr(0.6, 1), { ...o, dl: t });
        t += g * rr(0.6, 1.2);
        g *= 0.82;
      }
    },
    // parts of a gun. size 1 a pistol, 2 something heavy, .6 a toy
    part(name, v, o: SoundOpts = {}) {
      const z = o.size || 1,
        t = o.dl || 0;
      PARTS[name](P, v, z, t);
    },
    // everything so far through a small space: tube tin box room hall. v how much of it
    room(kind, v = 0.5) {
      const [ms, back, dull] = ROOMS[kind],
        dry = out.slice();
      for (const m of ms) {
        const N = ((m * RATE) / 1000) | 0,
          buf = new Float32Array(N);
        let low = 0;
        for (let i = 0; i < L; i++) {
          const x = buf[i % N];
          low += (x - low) * (1 - dull);
          buf[i % N] = dry[i] + low * back;
          out[i] += (x * v * 1.4) / ms.length;
        }
      }
    },
    // everything so far: cut off above or below f, or driven until it is thick
    cut(type, f, q = 0.7) {
      const F = filter(type, q);
      F.set(f);
      for (let i = 0; i < L; i++) {
        out[i] = F.run(out[i]);
      }
    },
    drive(k = 2) {
      let m = 0.001;
      for (let i = 0; i < L; i++) {
        m = max(m, abs(out[i]));
      }
      for (let i = 0; i < L; i++) {
        out[i] = tanh((out[i] / m) * k);
      }
    },
  };
  const PARTS = {
    click(p, v, z, t) {
      p.struck('steel', 2600 / z, v * 0.5, { dl: t, d: 0.06, hard: 2 });
      p.noise('bandpass', 3200 / z, 2200 / z, 0.012, v * 0.6, { dl: t, q: 1.5, a: 0.0005 });
    },
    // pulled back, and let go
    bolt(p, v, z, t) {
      PARTS.click(p, v, z, t);
      p.noise('bandpass', 1400 / z, 2600 / z, 0.07, v * 1.1, { dl: t + 0.015, q: 1.6, a: 0.03, grain: 9000 });
      PARTS.clack(p, v, z, t + 0.12);
    },
    clack(p, v, z, t) {
      p.struck('steel', 760 / z, v * 0.7, { dl: t, d: 0.12 });
      p.struck('plastic', 290 / z, v, { dl: t });
      p.noise('bandpass', 2300 / z, 1100 / z, 0.03, v, { dl: t, q: 1, a: 0.0005 });
    },
    // the top of a pistol runs back and slams forward
    slide(p, v, z, t) {
      p.noise('bandpass', 2100 / z, 3600 / z, 0.05, v * 1.1, { dl: t, q: 1.4, a: 0.01 });
      PARTS.clack(p, v, z * 0.7, t + 0.07);
    },
    // chk, chk
    pump(p, v, z, t) {
      for (const [q, f] of [
        [0, 1],
        [0.16, 1.35],
      ]) {
        p.noise('bandpass', (1100 * f) / z, (1700 * f) / z, 0.06, v * 0.9, { dl: t + q, q: 1.4, a: 0.02 });
        p.struck('log', (210 * f) / z, v * 0.8, { dl: t + q + 0.05 });
        p.struck('steel', (900 * f) / z, v * 0.5, { dl: t + q + 0.05, d: 0.1 });
      }
    },
    magout(p, v, z, t) {
      PARTS.click(p, v * 0.8, z, t);
      p.noise('bandpass', 1900 / z, 900 / z, 0.09, v * 0.9, { dl: t + 0.02, q: 1.5, a: 0.02, grain: 7000 });
    },
    mag(p, v, z, t) {
      p.noise('bandpass', 900 / z, 1500 / z, 0.05, v * 0.7, { dl: t, q: 1.5, a: 0.03 });
      p.struck('plastic', 240 / z, v * 1.1, { dl: t + 0.05 });
      p.struck('steel', 1500 / z, v * 0.5, { dl: t + 0.05, d: 0.08 });
      p.noise('lowpass', 900 / z, 200, 0.05, v * 0.8, { dl: t + 0.05 });
    },
    hinge(p, v, z, t) {
      p.struck('steel', 520 / z, v * 0.5, { dl: t, rub: 0.12, d: 0.1 });
      p.struck('log', 180 / z, v, { dl: t + 0.13 });
      PARTS.click(p, v * 0.7, z, t + 0.13);
    },
    shells(p, v, z, t) {
      p.drops('brass', 2900 / z, 4, v * 0.5, { dl: t, d: 0.22, gap: 0.1 });
    },
  };
  recipe(P);
  // as loud as it goes, with the highest peaks pushed in so that the rest is not small beside them, and no click at the end
  let m = 0.0001,
    n = L,
    e = 0,
    most = 0;
  for (let i = 0; i < L; i++) {
    m = max(m, abs(out[i]));
    e += out[i] ** 2 - (i < 1500 ? 0 : out[i - 1500] ** 2);
    most = max(most, e);
  }
  m = min(m, max(m * 0.4, 2.4 * (most / 1500) ** 0.5)); // by its body, or one chance crackle would make a take small
  while (n > 500 && abs(out[n - 1]) < m * 0.002) {
    n--;
  }
  for (let i = 0; i < n; i++) {
    out[i] = (tanh((out[i] / m) * 1.5) / 0.905) * min(1, (n - i) / 400);
  }
  return out.subarray(0, n);
}
