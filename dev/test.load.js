// node dev/test.load.js [folder for pictures]   bad lines, old browsers, a lost graphics card, quality settings
const { chromium } = require('playwright'),
  serve = require('./serve.js'),
  OUT = process.argv[2];
let bad = 0;
const ok = (name, pass, note = '') => {
  if (!pass) bad++;
  console.log((pass ? 'pass  ' : 'FAIL  ') + name + (pass ? '' : '  ' + JSON.stringify(note)));
};
(async () => {
  await require('./run.js').slot();
  const s = await serve(),
    url = `http://127.0.0.1:${s.address().port}/`,
    b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const open = async (before) => {
    const c = await b.newContext({ viewport: { width: 640, height: 400 } }),
      p = await c.newPage();
    p.errs = [];
    p.on('pageerror', (e) => p.errs.push(e.message));
    p.on(
      'console',
      (m) => m.type() == 'error' && !/ERR_|status of/.test(m.text()) && p.errs.push(m.text().slice(0, 300)),
    );
    await before?.(p);
    await p.goto(url);
    return p;
  };
  const snap = (p, n) => OUT && p.screenshot({ path: OUT + '/' + n + '.png' });
  const text = (p) =>
    p.evaluate(() => {
      const e = document.getElementById('bootsay');
      return e && !document.getElementById('boot').hidden ? e.textContent : '';
    });
  {
    // the match files are blocked at first
    let block = true;
    const p = await open((p) => p.route(/match\..*\.bin/, (r) => (block ? r.abort() : r.continue())));
    await p.waitForFunction(() => window.G?.shown, null, { timeout: 60000 });
    ok(
      'menu without the match files',
      await p.evaluate(
        () => !G.ready && G.screen == 'home' && !G.assets.has('rpg') && document.getElementById('boot').hidden,
      ),
    );
    await p.evaluate(() => G.start('match'));
    ok(
      'Play shows the bar and does not start yet',
      await p.evaluate(() => G.mode == 'menu' && !document.getElementById('boot').hidden),
    );
    await p.waitForFunction(() => document.getElementById('bootsay'), null, { timeout: 30000 });
    ok('says so when the line is down', /Could not load/.test(await text(p)));
    await snap(p, 'offline');
    block = false;
    await p.click('#bootsay button');
    await p.waitForFunction(() => G.mode == 'match', null, { timeout: 60000 });
    ok(
      'Try again loads and the match starts',
      await p.evaluate(() => G.assets.has('rpg') && document.getElementById('boot').hidden && !!G.self()),
      0,
    );
    ok('no errors', !p.errs.length, p.errs);
    await p.context().close();
  }
  {
    // even the first files fail, one arrives cut short
    let n = 0;
    const p = await open((p) =>
      p.route(/core\..*\.bin/, (r) => (++n < 3 ? r.fulfill({ body: 'half' }) : r.continue())),
    );
    await p.waitForFunction(() => window.G?.ready, null, { timeout: 60000 });
    ok('broken files are fetched again', n == 3, n);
    // a skin that never comes leaves the plain gun
    await p.route(/rpg4\./, (r) => r.abort());
    ok(
      'plain gun while a skin is missing',
      await p.evaluate(() => {
        const g = G.assets.gun('rpg', 4);
        return g.body.geometry === G.assets.geo.rpg && !G.assets.has('rpg4');
      }),
    );
    const late = await p.evaluate(async () => {
      const g = G.assets.gun('sniper', 2),
        b = G.assets.body(2, 3),
        a = b.mesh.geometry === G.assets.geo.m2_0;
      for (let i = 0; i < 100 && !(G.assets.has('sniper2') && G.assets.has('m2_3')); i++)
        await new Promise((r) => setTimeout(r, 50));
      return [a, g.body.geometry === G.assets.geo.sniper2, b.mesh.geometry === G.assets.geo.m2_3];
    });
    ok('skins and outfits swap in when they arrive', late.every(Boolean), late);
    // quality
    const q = await p.evaluate(async () => {
      const o = [];
      for (const k of ['low', 'high', 'auto', 'nonsense']) {
        G.quality = k;
        await new Promise((r) => setTimeout(r, 200));
        o.push([G.quality, G.low, G.dpr, G.fx.lockQ]);
      }
      return o;
    });
    ok(
      'quality low, high, auto',
      JSON.stringify(q.map((x) => x.slice(0, 2))) == '[["low",true],["high",false],["auto",false],["auto",false]]',
      q,
    );
    // a window dragged about
    const r = await p.evaluate(async () => {
      let n = 0;
      const t = performance.now();
      G.on('resize', () => n++);
      for (let i = 0; i < 60; i++) {
        dispatchEvent(new Event('resize'));
        await new Promise((r) => setTimeout(r, 8));
      }
      await new Promise((r) => setTimeout(r, 500));
      return [n, performance.now() - t];
    });
    ok('sixty resizes cost one each 120 ms at most', r[0] > 0 && r[0] <= r[1] / 120 + 1, r);
    // the graphics card goes away in the middle of a match
    await p.evaluate(() => {
      G.start('match');
      G.bots.fill(3);
    });
    await p.waitForTimeout(1500);
    const before = await p.evaluate(() => G.time);
    await p.evaluate(() => {
      window.X = G.gl.getContext().getExtension('WEBGL_lose_context');
      X.loseContext();
    });
    await p.waitForTimeout(700);
    await snap(p, 'lost');
    ok(
      'lost picture: paused with a button',
      await p.evaluate(() => G.screen == 'pause' && !document.getElementById('overlay').hidden),
    );
    await p.evaluate(() => X.restoreContext());
    await p.waitForTimeout(1500);
    await p.evaluate(() => G.setScreen(null));
    await p.waitForTimeout(1500);
    ok(
      'comes back and goes on',
      await p.evaluate(
        (t) => document.getElementById('overlay').hidden && G.time > t && !G.gl.getContext().isContextLost(),
        before,
      ),
    );
    await snap(p, 'restored');
    ok('no errors', !p.errs.length, p.errs);
    await p.context().close();
  }
  for (const [name, f, want] of [
    [
      'old browser',
      () => {
        delete window.DecompressionStream;
      },
      /too old/,
    ],
    [
      'no import maps',
      () => {
        HTMLScriptElement.supports = () => false;
      },
      /too old/,
    ],
    [
      'no WebGL2',
      () => {
        const g = HTMLCanvasElement.prototype.getContext;
        HTMLCanvasElement.prototype.getContext = function (k, ...a) {
          return /webgl/.test(k) ? null : g.call(this, k, ...a);
        };
      },
      /3D/,
    ],
  ]) {
    const p = await open((p) => p.addInitScript(f));
    await p.waitForTimeout(1200);
    const t = await text(p);
    ok(name + ': ' + t.slice(0, 60), want.test(t), t);
    ok('no errors', !p.errs.length, p.errs);
    await snap(p, name.replace(/ /g, '-'));
    await p.context().close();
  }
  {
    const p = await open((p) => p.route(/js\/core\.js/, (r) => r.abort()));
    await p.waitForTimeout(1500);
    ok('a script that never comes', /Could not load/.test(await text(p)));
    await p.context().close();
  }
  // scripts missing from the preload list arrive one after the other, which is slow on a bad line
  {
    const h = require('fs').readFileSync(__dirname + '/../index.html', 'utf8'),
      all = require('./preload.js');
    const miss = all.filter((f) => !h.includes('modulepreload" href="' + f)),
      gone = [...h.matchAll(/modulepreload" href="(js[^"]+)/g)].filter((m) => !all.includes(m[1])).map((m) => m[1]);
    ok('preload list in index.html is right', !miss.length && !gone.length, { miss, gone });
  }
  // the sharpness control, without a browser
  const { makePace } = await import('../src/pace.ts');
  const sim = (gpu, cpu, hz, cap = 0, secs = 180) => {
    const p = makePace(),
      beat = 1000 / hz;
    let t = 0,
      n = 0,
      x = 1;
    const r = () => (x = (x * 16807) % 2147483647) / 2147483647;
    while (t < secs * 1000) {
      const ms =
        Math.ceil(Math.max(gpu * p.scale ** 2 * (0.9 + 0.2 * r()), cpu * (0.9 + 0.2 * r()), cap) / beat - 0.02) * beat +
        (r() - 0.5) * 0.6;
      t += ms;
      if (p.feed(ms, cpu)) n++;
    }
    return { n, ...p };
  };
  let r = sim(5, 4, 144);
  ok('fast 144 Hz stays sharp', !r.n && r.scale == 1, r);
  r = sim(30, 4, 144);
  ok('slow graphics at 144 Hz settles', r.scale < 1 && r.n < 12, r);
  r = sim(45, 6, 60);
  ok('very slow graphics goes low', r.scale <= 0.6 && r.n < 14, r);
  r = sim(6, 4, 60, 33);
  ok('30 Hz battery mode keeps its sharpness', r.scale == 1 && !r.help && r.n < 8, r);
  r = sim(5, 25, 60);
  ok('slow processor keeps sharpness, drops detail', r.scale == 1 && r.help, r);
  await b.close();
  s.close();
  console.log(bad ? 'FAIL ' + bad : 'PASS');
  process.exit(bad ? 1 : 0);
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
