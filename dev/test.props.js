// Props that react: node dev/test.props.js. Every kind once, as the host, and in Zombies.
const run = require('./run.js'),
  setup = require('./horror.page.js');
const all = async () => {
  const { ok } = T,
    P = await import('/js/world/props.js'),
    fxless = ['bots', 'ui'];
  const go = (sec, each) => T.step(sec, each, fxless);
  const scene = async (mode) => {
    await T.begin('city', mode);
    G.chaos.pause = true;
    G.freeze = 0;
    G.phase = 'play';
    const me = G.self(),
      foe = [...G.players.values()].find((p) => p != me);
    for (const p of G.players.values()) {
      p.safe = 0;
      if (p != me && p != foe) p.p.set(40, 0.1, -40);
    }
    // open places, far enough apart that one does not set off the next
    const m = G.world.map,
      W = G.world,
      at = [],
      open = (x, z) =>
        [0, 1, 2, 3, 4, 5, 6, 7].every((i) => {
          const a = i * 0.785,
            p = G.V(x + Math.cos(a) * 3.6, 0.05, z + Math.sin(a) * 3.6);
          return W.free(p, 1, 9) && W.ground(p.x, p.z, 2) < 0.1;
        }) && W.free(G.V(x, 0.05, z), 1, 9);
    for (let x = -36; x <= 36; x += 3)
      for (let z = -36; z <= 36; z += 3)
        if (at.length < 11 && !at.some((p) => Math.hypot(p[0] - x, p[1] - z) < 9) && open(x, z)) at.push([x, z]);
    window.keep = m.props;
    m.props = Object.keys(P.KINDS)
      .filter((k, i) => at[i])
      .map((k, i) => ({ k, x: at[i][0], y: 0, z: at[i][1] }));
    P.use(m);
    const q = (k) => G.props.list.find((q) => q.k == k);
    const shoot = (k, dmg = 20) => {
      const t = q(k),
        o = G.V(t.x, t.y + t.K.h / 2, t.z - 4),
        d = G.V(0, 0, 1),
        h = G.world.ray(o, d, 9);
      if (h) h.o = o;
      if (h?.post?.prop == t.i) P.struck(h, dmg, me.id);
      return !!h?.post;
    };
    return { me, foe, q, shoot };
  };
  let s = await scene('match');
  const stand = (p, k, dx, dz) => {
    const t = s.q(k);
    p.p.set(t.x + dx, t.y + 0.05, t.z + dz);
    p.v.set(0, 0, 0);
  };
  ok('all kinds stand on the map', G.props.list.length == Object.keys(P.KINDS).length, G.props.list.length);
  ok(
    'the solid ones stop a shot',
    ['pump', 'gas', 'barrel', 'tire', 'hydrant', 'vend', 'bell'].every((k) => s.shoot(k, 0)),
  );
  s = await scene('match');
  s.me.p.set(-6, 0.1, 5);
  stand(s.foe, 'barrel', 0, 2.2);
  s.foe.hp = 100;
  s.foe.safe = 0;
  const sc = s.me.score;
  s.shoot('barrel');
  go(0.2);
  ok('a barrel goes off and hurts who stands there', s.q('barrel').s == 2 && s.foe.hp < 60, s.foe.hp);
  ok('what is broken stops no shot', !s.shoot('barrel'));
  stand(s.foe, 'pump', 0, 2.5);
  s.foe.alive = true;
  s.foe.hp = 100;
  s.foe.safe = 0;
  for (let i = 0; i < 4; i++) s.shoot('pump', 25);
  ok('a pump hisses first', s.q('pump').s == 1 && s.foe.hp == 100, s.q('pump').s + ' ' + s.foe.hp);
  go(1.3);
  ok('and then goes off', s.q('pump').s == 2 && s.foe.hp < 60, s.foe.hp);
  s.shoot('gas');
  go(0.5);
  ok('a bottle flies', s.q('gas').s == 1);
  go(1.4);
  ok('and bursts', s.q('gas').s == 2);
  stand(s.me, 'tire', 0, 0);
  s.me.p.y += 5;
  s.me.safe = G.time + 99;
  let top = 0,
    low = false;
  go(2.5, () => {
    if (s.me.p.y < s.q('tire').y + 1.6) low = true;
    if (low) top = Math.max(top, s.me.p.y - s.q('tire').y);
  });
  ok('tires throw you up', top > 3.5, top.toFixed(1));
  s.shoot('hydrant');
  stand(s.me, 'hydrant', 0, 0);
  top = 0;
  go(2, () => {
    top = Math.max(top, s.me.p.y - s.q('hydrant').y);
  });
  ok('a hydrant lifts you', top > 2, top.toFixed(1));
  s.me.p.set(-6, 0.1, 5);
  const vend = s.q('vend'),
    power = () => [...G.powers.items.values()].filter((o) => Math.hypot(o.p.x - vend.x, o.p.z - vend.z) < 2).length,
    n0 = power();
  for (let i = 0; i < 3; i++) {
    s.shoot('vend');
    go(0.7);
  }
  ok('a vending machine drops something the third time', s.q('vend').s == 2 && power() > n0, n0 + ' ' + power());
  const b = s.q('ball').o,
    x0 = b.p.clone();
  stand(s.me, 'ball', 0, -2);
  go(1, () => {
    s.me.v.z = 8;
    s.me.p.z += 0.1;
  });
  ok('a ball rolls off when touched', b.p.distanceTo(x0) > 1, b.p.distanceTo(x0).toFixed(1));
  const snap = JSON.parse(JSON.stringify(G.props.snapshot()));
  ok('a late one hears what is broken', snap.length >= 5, snap.length);
  s.me.p.set(-6, 0.1, -30);
  s.foe.p.set(-6, 0.1, -33);
  const near = [...G.players.values()].filter(
    (p) => Math.hypot(p.p.x - s.q('pump').x, p.p.z - s.q('pump').z) < 6,
  ).length;
  for (const q of G.props.list) if (q.s == 2) q.t = G.time - 41;
  go(0.5);
  ok('they come back', !near && s.q('pump').s == 0 && s.q('barrel').s == 0, near);
  // a whole row of barrels ends, and quickly
  const m = G.world.map;
  m.props = Array.from({ length: 30 }, (x, i) => ({
    k: i % 2 ? 'barrel' : 'pump',
    x: -20 + (i % 10) * 3,
    y: 0.0,
    z: 24 + ((i / 10) | 0) * 3,
  }));
  P.use(m);
  for (const p of G.players.values()) p.safe = G.time + 99;
  P.struck({ post: { prop: 1 } }, 99, s.me.id);
  const t0 = performance.now();
  go(8, null);
  ok(
    'a chain of thirty ends',
    G.props.list.every((q) => q.s == 2),
    G.props.list.filter((q) => q.s != 2).length,
  );
  m.props = window.keep;
  P.use(m);
  const count = () => {
      let n = 0;
      G.scene.traverse(() => n++);
      return n + ' ' + G.gl.info.memory.geometries;
    },
    c0 = count();
  for (let i = 0; i < 4; i++) P.use(m);
  ok('nothing left over', count() == c0, c0 + ' then ' + count());
  // friends are safe in Zombies, zombies are not
  s = await scene('zombie');
  const z = G.zombies.make('walker', G.V(s.q('barrel').x, 0.1, s.q('barrel').z + 2));
  stand(s.foe, 'barrel', 0, -2);
  s.foe.hp = s.foe.maxHp;
  s.shoot('barrel');
  T.step(0.1, null, fxless);
  ok('in Zombies a barrel splats zombies, not friends', !z.alive && s.foe.hp == s.foe.maxHp, z.hp + ' ' + s.foe.hp);
  m.props = window.keep;
};
run({ url: '?mode=match&map=city', w: 480, h: 270 }, async (page) => {
  await page.evaluate(setup);
  const out = await page.evaluate(
    `(async () => { T.out = []; T.errs.clear(); await (${all})(); T.ok('no script errors', !T.errs.size, [...T.errs].join(', ')); return T.out; })()`,
  );
  console.log(out.join('\n'));
  if (out.some((l) => l.startsWith('FAIL'))) process.exitCode = 1;
});
