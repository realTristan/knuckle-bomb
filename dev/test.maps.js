// node dev/test.maps.js [id ...]   every map in the browser: bots fight a whole match and a 1v1 on it, pictures go to $OUT. node dev/check.maps.js is the quick check without one
const run = require('./run.js'),
  fs = require('fs'),
  OUT = process.env.OUT;
let bad = 0;
const ok = (n, c, x = '') => {
  if (!c) bad++;
  console.log((c ? '  pass  ' : '  FAIL  ') + n + (x === '' ? '' : '  ' + x));
};
const play = async ([id, mode, secs, views]) => {
  if (!window.H) {
    let q = [],
      t = 0;
    window.requestAnimationFrame = (f) => q.push(f);
    const draw = G.gl.render;
    window.H = {
      draw,
      run(s, each) {
        for (let i = 0; i < s * 30; i++) {
          t += 1000 / 30;
          const l = q;
          q = [];
          for (const f of l) f(t);
          each?.();
        }
      },
    };
    G.gl.render = (s, c) => {
      if (s !== G.scene) draw.call(G.gl, s, c);
    };
    while (!q.length) await new Promise((r) => setTimeout(r, 20));
    t = performance.now() + 50;
  }
  await G.maps.load(id);
  G.start(mode, { map: id });
  const seen = new Map(),
    bites = {},
    W = G.world,
    out = { id: G.mapId, bad: 0, still: [], splats: 0, dmg: 0, air: G.air };
  if (mode == 'match') {
    G.bots.fill(7);
    G.self().alive = false;
    G.self().respawnAt = 1e9;
  }
  const off = [
    G.on('hurt', (d) => {
      out.dmg += d.dmg || 0;
      if (['shark', 'croc', 'magma', 'void', 'spike', 'boulder'].includes(d.w)) bites[d.w] = (bites[d.w] || 0) + 1;
    }),
    G.on('die', () => out.splats++),
  ];
  const shots = [];
  for (let s = 0; s < secs && G.phase == 'play'; s++) {
    H.run(1);
    if (s % 5 == 0) await new Promise((r) => setTimeout(r));
    for (const p of G.players.values()) {
      if ((p.id == G.me && mode == 'match') || !p.alive) continue;
      if (
        !isFinite(p.p.x + p.p.y + p.p.z) ||
        Math.abs(p.p.x) > W.bounds.x + 0.1 ||
        Math.abs(p.p.z) > W.bounds.z + 0.1 ||
        p.p.y < -0.1
      )
        out.bad++;
      let o = seen.get(p.id);
      if (!o) seen.set(p.id, (o = { p: p.p.clone(), s: 0, far: 0, most: 0 }));
      const d = o.p.distanceTo(p.p);
      o.p.copy(p.p);
      o.far += d;
      o.s = d < 0.3 ? o.s + 1 : 0;
      o.most = Math.max(o.most, o.s);
    }
    if (s == 25 && views) {
      const size = G.gl.getSize(new G.cam.position.constructor()),
        c = G.cam.clone(),
        keep = G.cam;
      c.clear();
      c.far = 600;
      const B = W.bounds,
        b = [...G.players.values()].filter((p) => p.bot && p.alive),
        z = b.sort((p, q) => p.p.distanceTo(b[0].p) - q.p.distanceTo(b[0].p))[0],
        L = [[B.x * 0.9, B.z * 0.95, B.z * 1.35, 0, 2, 0]];
      for (const s of W.spawns.slice(0, 3)) L.push([s.x, s.y + 2.3, s.z, 0, 6, 0]);
      if (z) L.push([z.p.x + 5, z.p.y + 4, z.p.z + 6, z.p.x, z.p.y + 1, z.p.z]);
      for (const v of L) {
        c.position.set(...v.slice(0, 3));
        c.lookAt(...v.slice(3));
        c.updateMatrixWorld();
        const kids = keep.children.filter((k) => k.visible);
        kids.forEach((k) => (k.visible = false));
        G.gl.info.reset();
        H.draw.call(G.gl, G.scene, c);
        kids.forEach((k) => (k.visible = true));
        shots.push([G.gl.domElement.toDataURL('image/jpeg', 0.85), G.gl.info.render.calls, G.gl.info.render.triangles]);
      }
    }
  }
  off.forEach((f) => f?.());
  return {
    ...out,
    bites,
    shots,
    phase: G.phase,
    time: G.time,
    score: Math.max(...[...G.players.values()].map((p) => p.score)),
    move: [...seen.values()].map((o) => [Math.round(o.far), o.most]),
  };
};
(async () => {
  const list = require('fs').readFileSync(require('path').join(__dirname, '../src/maps/list.ts'), 'utf8'),
    MAPS = [...list.match(/NAMES = \{([^}]*)/)[1].matchAll(/^\s*(\w+):/gm)].map((m) => m[1]),
    want = process.argv.slice(2);
  for (const id of MAPS)
    if (!want.length || want.includes(id))
      await run({ url: '?', w: 900, h: 520 }, async (p, errors) => {
        const r = await p.evaluate(play, [id, 'match', 400, !!OUT]);
        ok(id + ': the match ran on it', r.id == id);
        ok(
          'it ends',
          r.phase == 'results',
          `at ${r.time | 0} s, best ${r.score}, ${r.splats} splats, bites ${JSON.stringify(r.bites)}`,
        );
        ok(
          'they fight all the time',
          (r.dmg / r.time) * 60 > 600 && (r.splats / r.time) * 60 > 1.5,
          (((r.dmg / r.time) * 60) | 0) + ' damage and ' + ((r.splats / r.time) * 60).toFixed(1) + ' splats a minute',
        );
        ok('nobody outside or below', !r.bad, r.bad);
        ok(
          'nobody stands still for long',
          r.move.every((m) => m[1] < 9),
          r.move.join(' '),
        );
        r.shots.forEach(([u, c, t], i) => {
          ok('picture ' + i + ' within budget', c < 420 && t < 7e5, c + ' calls, ' + ((t / 1e3) | 0) + 'k triangles');
          if (OUT) {
            fs.mkdirSync(OUT, { recursive: true });
            fs.writeFileSync(`${OUT}/${id}-${i}.jpg`, Buffer.from(u.split(',')[1], 'base64'));
          }
        });
        const d = await p.evaluate(play, [id, 'duel', 30]);
        ok('1v1 on it', d.id == id && !d.bad, JSON.stringify(d.move));
        const g = await p.evaluate(async (id) => {
          G.start('match', { map: 'city' });
          H.run(1);
          const n = () => G.gl.info.memory.geometries;
          const a = n(),
            air = G.air;
          for (let i = 0; i < 4; i++) {
            G.start('match', { map: id });
            H.run(0.3);
            G.start('match', { map: 'city' });
            H.run(0.3);
          }
          return [n() - a, air, G.grav];
        }, id);
        ok('the next map is clean again', g[0] < 5 && g[1] == 1 && g[2] == 1, g.join());
        ok('no errors', !errors.length, errors.join('\n'));
      });
  console.log(bad ? bad + ' FAILED' : 'all passed');
  process.exit(bad ? 1 : 0);
})();
