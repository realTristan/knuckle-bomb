// node dev/check.sounds.js   runs every sound once, and every weapon's sounds with every skin, without a browser, and fails
// on any exception: perform() catches them in the game, so a broken sound is only silent there. A few seconds.
// The audio context is a stand-in that takes everything; the painted buffers are really painted.
const { register } = require('module'),
  path = require('path'),
  { pathToFileURL } = require('url');
const R = path.join(__dirname, '..'),
  THREE = pathToFileURL(path.join(R, 'lib/three.module.min.js')).href;

// the sources as they are: types taken out on the way, and 'three' is the file in lib/ (as dev/node.js, without the world)
register(
  'data:text/javascript,' +
    encodeURIComponent(`const T=${JSON.stringify(THREE)};
export const resolve=(s,c,n)=>s==='three'?{url:T,format:'module',shortCircuit:true}:n(s,c);
export const load=async(u,c,n)=>u.startsWith('file:')&&/\\/src\\/.*\\.ts$/.test(u)?n(u,{...c,format:'module-typescript'}):u.startsWith('file:')&&/\\/(js|lib|src)\\//.test(u)?{format:'module',shortCircuit:true,source:(await import('fs')).readFileSync(new URL(u))}:n(u,c);`),
);
const any = () =>
  new Proxy(function () {}, {
    get: (t, k) => (k === Symbol.toPrimitive ? () => 0 : k === 'then' ? undefined : any()),
    apply: () => any(),
    set: () => true,
  });

const param = () => {
  const p = { value: 0 };
  for (const k of [
    'setValueAtTime',
    'linearRampToValueAtTime',
    'exponentialRampToValueAtTime',
    'setTargetAtTime',
    'cancelScheduledValues',
    'setValueCurveAtTime',
  ]) {
    p[k] = () => p;
  }
  return p;
};
// any node: its params appear when asked for, everything else does nothing
const node = () =>
  new Proxy(
    {},
    {
      get(o, k) {
        if (!(k in o)) {
          o[k] = /^(connect|disconnect|start|stop|setPeriodicWave|addEventListener)$/.test(k) ? () => {} : param();
        }
        return o[k];
      },
    },
  );
const buffer = (ch, n) => {
  const data = Array.from({ length: ch }, () => new Float32Array(n));
  return { duration: n / 44100, length: n, getChannelData: (i) => data[i], copyToChannel: (d, i) => data[i].set(d) };
};
const ctx = new Proxy(
  { currentTime: 0, sampleRate: 44100, state: 'running', destination: node(), createBuffer: buffer },
  { get: (o, k) => (k in o ? o[k] : String(k).startsWith('create') ? node : undefined) },
);

const el = () => ({
  style: {},
  append() {},
  firstChild: {},
  getContext: () => any(),
  addEventListener() {},
  classList: { add() {}, remove() {} },
});
Object.assign(globalThis, {
  document: { createElement: el, body: { append() {} }, querySelector: () => null, addEventListener() {} },
  window: globalThis,
  matchMedia: () => ({ matches: false }),
  localStorage: { getItem: () => null, setItem() {} },
  location: { search: '' },
  addEventListener() {},
});

(async () => {
  const im = (f) => import(pathToFileURL(path.join(R, 'src', f)).href);
  const { audio } = await im('audio.ts'),
    { st } = await im('audio/state.ts'),
    { build } = await im('audio/engine.ts'),
    { ARMS, SHOTS, ofGun, dressed, perform, lastAt } = await im('audio/guns.ts'),
    { S } = await im('audio/recipes.ts'),
    { UI } = await im('audio/levels.ts'),
    { ALL } = await im('skins/index.ts'),
    { paintRain } = await im('audio/rain.ts');
  st.X = build(ctx);
  document.hidden = false;
  const bad = new Map();
  let what = '',
    ran = 0;
  console.error = (...a) => bad.set(what, String(a[a.length - 1]?.stack || a.join(' ')).split('\n')[0]);
  const run = (label, recipe, name) => {
    what = label;
    ran++;
    ctx.currentTime += 10;
    lastAt.clear();
    st.X.voices.length = 0;
    st.X.sources = 0;
    try {
      perform(recipe, name, name, 1, 0, 20000, 1, st.X.sfx);
    } catch (e) {
      console.error(e);
    }
  };
  for (const n in S) {
    run(n, S[n], n);
  }
  for (const n in UI) {
    run('ui ' + n, UI[n], 'ui');
  }
  const skins = Object.keys(ALL).filter((k) => ALL[k]?.sound || ALL[k]?.hit);
  for (const k of skins) {
    for (const w in ARMS) {
      if (S[w]) {
        run(`skin ${k} x ${w}`, dressed(S[w], w, k), w);
      }
    }
    // what a skin adds to a hit does not depend on the weapon
    run(`skin ${k} hit`, dressed(ofGun('hit', 'pistol'), 'hit', k), 'hit');
  }
  for (const _ of paintRain(8000));
  for (const n of Object.keys(SHOTS)) {
    if (!S[n]) {
      bad.set(n, 'a weapon without a recipe');
    }
  }
  audio.stats();
  for (const [k, e] of [...bad].slice(0, 30)) {
    process.stdout.write(`${k}: ${e}\n`);
  }
  process.stdout.write(`${ran} sounds run, ${skins.length} skins, ${bad.size} broken\n`);
  process.exit(bad.size ? 1 : 0);
})().catch((e) => {
  process.stdout.write(String(e.stack || e) + '\n');
  process.exit(1);
});
