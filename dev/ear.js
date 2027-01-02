// What a sound is like, in numbers: how loud, which pitches, which shape in time. Used by the part sound of dev/test.ui.js.
// T = G.audio.test, defs = G.weapons.defs or {name: {cd}}
const N = 2048,
  HOP = 1024,
  BANDS = 16,
  LOW = 45,
  STEP = 2 ** 0.5;
const win = Float32Array.from({ length: N }, (_, i) => 0.5 - 0.5 * Math.cos((i / N) * 2 * Math.PI));
function fft(re, im) {
  for (let i = 1, j = 0; i < N; i++) {
    let b = N >> 1;
    for (; j & b; b >>= 1) j ^= b;
    j ^= b;
    if (i < j) {
      [re[i], re[j]] = [re[j], re[i]];
    }
  }
  for (let l = 2; l <= N; l <<= 1)
    for (let k = 0; k < l / 2; k++) {
      const c = Math.cos((2 * Math.PI * k) / l),
        s = -Math.sin((2 * Math.PI * k) / l);
      for (let i = k; i < N; i += l) {
        const j = i + l / 2,
          x = re[j] * c - im[j] * s,
          y = re[j] * s + im[j] * c;
        re[j] = re[i] - x;
        im[j] = im[i] - y;
        re[i] += x;
        im[i] += y;
      }
    }
}
// how well an ear hears a pitch (the A curve), as power
const ear = (f) => {
  const q = f * f,
    a = (12194 ** 2 * q * q) / ((q + 20.6 ** 2) * Math.sqrt((q + 107.7 ** 2) * (q + 737.9 ** 2)) * (q + 12194 ** 2));
  return a * a * 1.58;
};
const len = (a) => Math.sqrt(a.reduce((s, v) => s + v * v, 0)) || 1;
export const cos = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0) / len(a) / len(b);
export function listen(buf) {
  const L = buf.getChannelData(0),
    R = buf.getChannelData(1),
    frames = [],
    power = [],
    low = [];
  let peak = 0;
  for (let i = 0; i < L.length; i++) peak = Math.max(peak, Math.abs(L[i]), Math.abs(R[i]));
  for (let at = 0; at + N <= L.length; at += HOP) {
    const re = new Float32Array(N),
      im = new Float32Array(N),
      b = new Float32Array(BANDS);
    for (let i = 0; i < N; i++) re[i] = (L[at + i] + R[at + i]) * 0.5 * win[i];
    fft(re, im);
    let p = 0,
      d = 0;
    for (let i = 1; i < N / 2; i++) {
      const f = (i * 44100) / N,
        e = (re[i] ** 2 + im[i] ** 2) / (N * N * 0.1875),
        w = e * ear(f),
        k = Math.floor(Math.log(f / LOW) / Math.log(STEP));
      p += w;
      if (f < 130) d += e;
      // lows count a little more here than the ear says, or the body of a shot would not show
      if (k >= 0 && k < BANDS) b[k] += Math.sqrt(e * w);
    }
    frames.push(b.map((v) => v ** 0.3));
    power.push(p);
    low.push(d);
  }
  // the loudest sixth of a second
  const top = (a) => {
    let m = 0;
    for (let i = 0; i < a.length; i++) {
      let s = 0;
      for (let j = i; j < i + 7 && j < a.length; j++) s += a[j];
      m = Math.max(m, s / 7);
    }
    return 10 * Math.log10(m + 1e-9);
  };
  const spec = Array.from({ length: BANDS }, (_, k) => frames.reduce((s, f) => s + f[k] ** 2, 0) ** 0.5),
    most = Math.max(...power),
    on = power.findLastIndex((p) => p > most / 300);
  let c = 0,
    t = 0;
  frames.forEach((f) =>
    f.forEach((v, k) => {
      const e = v ** 6.7;
      c += e * k;
      t += e;
    }),
  );
  return {
    peak,
    loud: top(power),
    low: top(low),
    long: ((on + 1) * HOP) / 44100,
    pitch: LOW * STEP ** (c / t + 0.5),
    spec,
    shape: power.map((p) => p ** 0.3),
    all: frames.flatMap((f) => [...f]),
  };
}
// one weapon as it is in a fight: a quick one fires for half a second, a slow one once
export async function shots(T, name, defs, { skin = 0, far = 0, vol = 1 } = {}) {
  const D = defs[name] || {},
    [n, gap] = D.burst || [1, 0],
    cd = D.cd || 1,
    at = [];
  let cost = 0;
  for (let t = 0.02; t < (cd < 0.3 ? 0.55 : 0.03); t += cd)
    for (let i = 0; i < n; i++)
      at.push([
        t + i * gap,
        () => {
          const a = T.cost()[0];
          T.sound(name, vol, skin, far);
          cost = Math.max(cost, T.cost()[0] - a);
        },
      ]);
  return { ...listen((await T.render(1.4, at)).out), cost };
}
// how different two are: 0 the same, 1 nothing in common. pitch = bands, shape = loudness over time, all = both at once
export const apart = (a, b) => ({
  pitch: 1 - cos(a.spec, b.spec),
  shape: 1 - cos(a.shape, b.shape),
  all: 1 - cos(a.all, b.all),
});
export async function survey(T, defs) {
  const all = {},
    pairs = [];
  for (const n of T.arms()) all[n] = await shots(T, n, defs);
  const names = Object.keys(all);
  names.forEach((a, i) => names.slice(i + 1).forEach((b) => pairs.push({ a, b, ...apart(all[a], all[b]) })));
  pairs.sort((x, y) => x.all - y.all);
  const mid = names.map((n) => all[n].loud).sort((a, b) => a - b)[names.length >> 1];
  return {
    mid,
    pairs,
    guns: names.map((n) => {
      const { peak, loud, low, long, pitch, cost } = all[n];
      return { n, loud: loud - mid, low: low - mid, peak, long, pitch, cost };
    }),
  };
}
// a fight of 8: I fire the first one (null: I do not), seven others theirs, 5 to 29 metres away. more: what else happens in the middle of it
export async function crowd(T, defs, guns, more = []) {
  const at = more.map((n) => [0.9, () => T.sound(n)]),
    most = [0, 0];
  guns.forEach((n, i) => {
    if (!n) return;
    const cd = Math.max(defs[n]?.cd || 0.5, 0.04);
    for (let t = 0.02 + i * 0.013; t < 1.6; t += cd)
      at.push([
        t,
        () => {
          T.sound(n, 1, i % 3, i && 1 + i * 4);
          T.cost().forEach((v, k) => (most[k] = Math.max(most[k], v)));
        },
      ]);
  });
  const { out, left } = await T.render(
      4,
      at.sort((a, b) => a[0] - b[0]),
    ),
    r = listen(out);
  const d = out.getChannelData(0);
  let hot = 0,
    tail = 0;
  for (let i = 0; i < 70000; i++) hot += Math.abs(d[i]) > 0.7;
  for (let i = d.length - 8000; i < d.length; i++) tail = Math.max(tail, Math.abs(d[i]));
  return { peak: r.peak, loud: r.loud, hot: hot / 70000, sources: most[0], voices: most[1], tail };
}
