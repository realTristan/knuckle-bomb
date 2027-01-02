// node dev/test.perf.js [other copy of the game]   under two minutes. MAP=sea measures that map. Prints the numbers and pass or fail against the budgets.
// CPU times swing by half when other programs are busy.
// Rendering is done in software here, so there is no GPU frame rate: draw calls, triangles and pixels covered stand in for it.
const fs = require('fs'),
  path = require('path'),
  { chromium } = require('playwright');
const ROOT = path.resolve(process.argv[2] || path.join(__dirname, '..')),
  serve = require('./serve.js'),
  OUT = process.env.PERF_OUT;
const rows = [];
let bad = 0;
const say = (name, v, unit, max) => {
  const ok = max == null ? '' : v <= max ? 'pass' : 'FAIL';
  if (ok == 'FAIL') bad++;
  rows.push({ name, v, unit, max, ok });
  console.log(name.padEnd(44), String(v).padStart(8), unit.padEnd(5), max == null ? '' : 'budget ' + max, ok);
};
const mb = (b) => +(b / 1048576).toFixed(1);

// runs in the page before the game: same dice every time, and a clock the test can hold still
function rig() {
  let s = 7,
    vt = 0,
    held = false;
  const q = [],
    raf = requestAnimationFrame.bind(window),
    now = performance.now.bind(performance);
  Math.random = () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  window.requestAnimationFrame = (f) => (held ? q.push(f) : raf((t) => (held ? q.push(f) : f(t))));
  performance.now = () => (held ? vt : now());
  window.T = {
    now,
    seed: (n) => (s = n),
    async hold() {
      vt = now();
      held = true;
      while (!q.length) await new Promise((r) => setTimeout(r, 20));
    },
    free() {
      held = false;
      for (const f of q.splice(0)) raf(f);
    },
    step(ms = 1000 / 60, n = 1) {
      for (; n--;) {
        vt += ms;
        for (const f of q.splice(0)) f(vt);
      }
    },
    long: [],
    mem() {
      const G = window.G,
        seen = new Set(),
        list = new Set();
      let b = 0;
      const add = (a) => {
        const r = a?.isInterleavedBufferAttribute ? a.data.array : a?.array;
        if (r && !seen.has(r.buffer)) {
          seen.add(r.buffer);
          b += r.buffer.byteLength;
        }
      };
      const geo = (g) => {
        if (!g || list.has(g)) return;
        list.add(g);
        for (const k in g.attributes) add(g.attributes[k]);
        add(g.index);
      };
      for (const k in G.assets.geo) {
        geo(G.assets.geo[k]);
        geo(G.assets.ink[k]);
      }
      G.scene.traverse((o) => {
        geo(o.geometry);
        if (o.isInstancedMesh) {
          add(o.instanceMatrix);
          add(o.instanceColor);
        }
      });
      return b;
    },
  };
  new PerformanceObserver((l) => {
    for (const e of l.getEntries()) T.long.push([Math.round(e.startTime), Math.round(e.duration)]);
  }).observe({ type: 'longtask', buffered: true });
  // listeners on window and document must not pile up
  T.ears = 0;
  const A = EventTarget.prototype.addEventListener,
    R = EventTarget.prototype.removeEventListener,
    top = (x) => x === window || x === document || x == null;
  EventTarget.prototype.addEventListener = function (...a) {
    if (top(this)) T.ears++;
    return A.apply(this, a);
  };
  EventTarget.prototype.removeEventListener = function (...a) {
    if (top(this)) T.ears--;
    return R.apply(this, a);
  };
}

(async () => {
  await require('./run.js').slot();
  const t00 = Date.now(),
    s = await serve(0, ROOT),
    base = `http://127.0.0.1:${s.address().port}/`;
  const b = await chromium.launch({
    args: [
      '--use-gl=angle',
      '--use-angle=swiftshader',
      '--enable-unsafe-swiftshader',
      '--autoplay-policy=no-user-gesture-required',
      '--js-flags=--expose-gc',
      '--enable-precise-memory-info',
    ],
  });
  const errors = [];
  const open = async (url, net, cpu) => {
    const c = await b.newContext({ viewport: net ? { width: 320, height: 180 } : { width: 960, height: 540 } }),
      p = await c.newPage(),
      d = await c.newCDPSession(p);
    let bytes = 0,
      ready = 0;
    p.on('pageerror', (e) => errors.push(e.message));
    p.on('console', (m) => m.type() == 'error' && !/ERR_|fonts/.test(m.text()) && errors.push(m.text()));
    await d.send('Network.enable');
    d.on('Network.loadingFinished', (e) => {
      bytes += e.encodedDataLength;
      if (!ready) p._menu = bytes;
    });
    if (net)
      await d.send('Network.emulateNetworkConditions', {
        offline: false,
        latency: 80,
        downloadThroughput: net * 125000,
        uploadThroughput: net * 125000,
      });
    if (cpu) await d.send('Emulation.setCPUThrottlingRate', { rate: cpu });
    await p.addInitScript(rig);
    await p.addInitScript((m) => {
      window.MAP = m;
    }, process.env.MAP || 'city');
    const t = Date.now();
    await p.goto(base + url, { waitUntil: 'commit' });
    await p.waitForFunction(() => window.G && (G.shown || G.ready), null, { timeout: 120000 });
    const menu = Date.now() - t,
      menuBytes = bytes;
    ready = 1;
    return {
      p,
      d,
      c,
      menu,
      menuBytes,
      t,
      get bytes() {
        return bytes;
      },
    };
  };
  // ---- loading on a 5 Mbit line with a slow CPU
  {
    const o = await open('', 5, 4);
    say('menu shows, 5 Mbit and 4x slower CPU', +(o.menu / 1000).toFixed(1), 's', 9);
    say('downloaded before the menu', mb(o.menuBytes), 'MB', 2.6);
    await o.p.waitForFunction(() => G.ready, null, { timeout: 120000 });
    await o.p.waitForTimeout(300);
    say('everything for a match is there', +((Date.now() - o.t) / 1000).toFixed(1), 's', 16);
    say('downloaded before a match', mb(o.bytes), 'MB', 4.5);
    const L = await o.p.evaluate(() => T.long);
    say('longest task while loading (4x slower CPU)', Math.max(0, ...L.map((x) => x[1])), 'ms', 1800);
    await o.c.close();
  }
  // ---- one page for the rest
  const o = await open(''),
    { p, d } = o,
    gc = async () => {
      for (let i = 0; i < 2; i++) await d.send('HeapProfiler.collectGarbage');
    };
  const heap = async () => {
    await gc();
    const u = await d.send('Runtime.getHeapUsage');
    return { js: u.usedSize, buf: u.backingStorageSize || 0 };
  };
  await p.waitForFunction(() => G.ready);
  await p.evaluate(() => G.maps.load(MAP));
  if (OUT) {
    await p.waitForTimeout(500);
    await p.screenshot({ path: OUT + '/menu.png' });
  }
  // ---- the worst moment
  const worst = await p.evaluate(async () => {
    await T.hold();
    T.seed(11);
    G.start('match', { map: MAP });
    G.chaos.pause = true;
    G.bots.fill(7);
    const gl = G.gl,
      draw = gl.render;
    gl.render = () => {};
    T.step(16.7, 90);
    const info = gl.info,
      res = { calls: 0, tris: 0 };
    info.autoReset = false;
    const me = G.self(),
      crowd = () => {
        let i = 0;
        for (const q of G.players.values()) {
          q.alive = true;
          q.hp = q.maxHp = 1e9;
          q.v.set(0, 0, 0);
          if (q !== me) {
            const d = 6 + i * 3.5,
              w = ((i % 3) - 1) * 0.35;
            q.p.set(33 - d * Math.sin(Math.PI / 4 + w), 24 - d * 0.25, 33 - d * Math.cos(Math.PI / 4 + w));
            q.yaw = i;
          }
          i++;
        }
        me.p.set(33, 24, 33);
        me.yaw = Math.PI / 4;
        me.pitch = -0.3;
      };
    G.chaos.start?.('meteor');
    for (let n = 0; n < 360; n++) {
      crowd();
      T.step(16.7);
    }
    gl.render = draw;
    T.step(16.7, 3);
    for (let n = 0; n < 40; n++) {
      if (n % 4 == 0) {
        const a = n / 4;
        G.send('boom', { p: [a * 3 - 14, 1, 8 - (a % 3) * 4], r: 5, w: a == 5 ? 'nuke' : 'rpg', by: G.me, s: a });
      }
      crowd();
      const r = info.render;
      info.reset();
      T.step(16.7);
      if (r.calls > res.calls) res.calls = r.calls;
      if (r.triangles > res.tris) res.tris = r.triangles;
    }
    info.autoReset = true;
    res.programs = info.programs.length;
    res.shot = G.gl.domElement.toDataURL();
    return res;
  });
  say('draw calls, worst moment', worst.calls, '', 420);
  say('triangles, worst moment', Math.round(worst.tris / 1000), 'k', 800);
  say('shader programs', worst.programs, '', 90);
  if (OUT) fs.writeFileSync(OUT + '/worst.png', Buffer.from(worst.shot.split(',')[1], 'base64'));
  // ---- CPU time of every module, 4x slower CPU, tiny picture so only JavaScript counts
  await d.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  // the first frames only warm up, then 300 are timed
  const run = (W, on) =>
    p.evaluate(
      async ([W, on]) => {
        const names = [
            'input',
            'world',
            'fx',
            'audio',
            'player',
            'vehicles',
            'weapons',
            'monkes',
            'bots',
            'rules',
            'chaos',
            'ui',
            'powerups',
            'net',
          ],
          M = T.M || (T.M = {});
        if (!on) {
          for (const n of names) M[n] = await import('/js/' + n + '.js');
          T.seed(5);
          G.start('match', { map: MAP });
          G.chaos.pause = true;
          G.bots.fill(7);
          G.gl.setPixelRatio(0.1);
          T.f = 0;
        }
        const t = {},
          all = [];
        for (const n of names) t[n] = 0;
        t.render = 0;
        for (let i = 0; i < W; i++) {
          const f = T.f++;
          let sum = 0;
          G.raw = G.dt = 1 / 60;
          G.time += 1 / 60;
          if (f % 50 == 0)
            G.send('boom', { p: [Math.sin(f) * 12, 1, Math.cos(f) * 12], r: 4, w: 'rpg', by: G.me, s: f });
          for (const n of names) {
            if (!M[n].update) continue;
            const a = T.now();
            M[n].update(G, 1 / 60);
            const e = T.now() - a;
            t[n] += e;
            sum += e;
          }
          const a = T.now();
          G.gl.render(G.scene, G.cam);
          const e = T.now() - a;
          t.render += e;
          all.push(sum + e);
          if (f % 10 == 0) await new Promise((r) => setTimeout(r));
        }
        if (on) G.gl.setPixelRatio(G.dpr);
        for (const n in t) t[n] = +(t[n] / W).toFixed(2);
        all.sort((a, b) => a - b);
        return { t, avg: all.reduce((a, b) => a + b) / W, mid: all[W >> 1], p95: all[(W * 0.95) | 0], max: all[W - 1] };
      },
      [W, on],
    );
  await run(200, 0);
  await d.send('HeapProfiler.startSampling', {
    samplingInterval: 8192,
    includeObjectsCollectedByMajorGC: true,
    includeObjectsCollectedByMinorGC: true,
  });
  if (process.env.PROF) {
    await d.send('Profiler.enable');
    await d.send('Profiler.start');
  }
  const cpu = await run(300, 1);
  if (process.env.PROF) fs.writeFileSync(process.env.PROF, JSON.stringify((await d.send('Profiler.stop')).profile));
  const prof = (await d.send('HeapProfiler.stopSampling')).profile;
  await d.send('Emulation.setCPUThrottlingRate', { rate: 1 });
  const by = {};
  let alloc = 0;
  (function walk(n) {
    const k =
      n.callFrame.functionName +
      ' ' +
      n.callFrame.url.split('/').slice(-2).join('/') +
      ':' +
      n.callFrame.lineNumber +
      ':' +
      n.callFrame.columnNumber;
    if (n.selfSize) {
      by[k] = (by[k] || 0) + n.selfSize;
      alloc += n.selfSize;
    }
    n.children.forEach(walk);
  })(prof.head);
  console.log(
    '  per module, ms a frame at 4x slower CPU: ' +
      Object.entries(cpu.t)
        .sort((a, b) => b[1] - a[1])
        .map((x) => x.join(' '))
        .join(', '),
  );
  console.log(
    '  most garbage: ' +
      Object.entries(by)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 16)
        .map(([k, v]) => k + ' ' + Math.round((v / 1024 / 300) * 10) / 10 + 'k')
        .join(', '),
  );
  say('CPU a frame, average (4x slower CPU)', +cpu.avg.toFixed(1), 'ms', 12);
  say('CPU a frame, middle', +cpu.mid.toFixed(1), 'ms', 11);
  say('CPU a frame, 95th percentile', +cpu.p95.toFixed(1), 'ms', 20);
  say('longest frame (4x slower CPU)', +cpu.max.toFixed(1), 'ms', 60);
  say('garbage a frame', +(alloc / 1024 / 300).toFixed(1), 'kB', 260);
  // ---- ten rounds of everything, nothing may grow
  const round = () =>
    p.evaluate(async () => {
      const wait = (n) => {
        T.step(33, n);
      };
      T.seed(3);
      G.start('match', { map: MAP });
      G.bots.fill(7);
      wait(8);
      G.setScreen('pause');
      wait(1);
      G.setScreen(null);
      G.start('match', { map: MAP });
      G.bots.fill(4);
      wait(5);
      G.start('practice');
      wait(5);
      for (let i = 0; i < 5; i++) {
        G.self().look.skin = i;
        G.self().look.fit = i;
        wait(1);
      }
      G.leave();
      wait(2);
      G.setScreen('locker');
      wait(4);
      G.setScreen('home');
      wait(2);
      const i = G.gl.info;
      let n = 0,
        own = 0;
      G.scene.traverse(() => n++);
      // meshes from the files count once each when they are first drawn, and that has an end. Everything else must not grow
      for (const k in G.assets.geo)
        for (const g of new Set([G.assets.geo[k], G.assets.ink[k], ...(G.assets.light?.(k) || [])]))
          if (g._listeners?.dispose?.length) own++;
      return {
        geometries: i.memory.geometries - own,
        textures: i.memory.textures,
        programs: i.programs.filter((q) => !/SKIN/.test(q.cacheKey)).length,
        ears: T.ears,
        nodes: n,
        dom: document.getElementsByTagName('*').length,
      };
    });
  let first, last, h0, h1;
  for (let i = 0; i < 13; i++) {
    const r = await round();
    await p.waitForTimeout(40);
    if (i == 2) {
      first = r;
      h0 = await heap();
    }
    last = r;
  }
  h1 = await heap();
  console.log('  after 3 rounds', JSON.stringify(first), '\n  after 13      ', JSON.stringify(last));
  say('geometries grown in ten rounds', last.geometries - first.geometries, '', 4);
  say('textures grown', last.textures - first.textures, '', 2);
  say('programs grown', last.programs - first.programs, '', 4);
  say('listeners grown', last.ears - first.ears, '', 0);
  say('scene nodes grown', last.nodes - first.nodes, '', 4);
  say('JS heap grown in ten rounds', mb(h1.js - h0.js), 'MB', 3);
  say('JS heap', mb(h1.js), 'MB', 40);
  say('array buffers', mb(h1.buf), 'MB', 90);
  say('geometry memory', mb(await p.evaluate(() => T.mem())), 'MB', 26);
  await b.close();
  s.close();
  if (errors.length) console.log('ERRORS\n' + [...new Set(errors)].slice(0, 10).join('\n'));
  if (OUT) fs.writeFileSync(OUT + '/perf.json', JSON.stringify({ rows, cpu, by }, null, 1));
  console.log(
    (bad || errors.length ? 'FAIL ' : 'PASS ') + bad + ' over budget, ' + ((Date.now() - t00) / 1000).toFixed(0) + ' s',
  );
  process.exit(bad || errors.length ? 1 : 0);
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
