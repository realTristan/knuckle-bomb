// Horror checks: node dev/test.horror.js [runner monster guns bots normal blood]. Steps the game by hand, so it is much faster than real time.
const run = require('./run.js'),
  setup = require('./horror.page.js');

const runner = async () => {
  const { ok, step, key, begin, be } = T,
    H = G.horror;
  await begin();
  ok('the scary maps come first', ['forest', 'mansion'].includes(G.maps.next('horror')));
  const D = be('runner', false),
    me = G.self(),
    m = G.players.get(D.monster);
  ok('all places taken, one is the monster', G.players.size >= 8 && H.runners().length == G.players.size - 1, G.players.size);
  ok('no gun for a runner, no name over the monster', !me.w && !me.load.length && H.tag(m) === 0);
  ok('the monster waits while it is announced', D.phase == 'reveal' && H.frozen(m));
  step(5.1);
  ok('then the hunt begins', D.phase == 'hunt' && !H.frozen(m));
  // from here on only the two of us, where I came down
  const s = D.spots[me.id].p,
    here = (x, z) => G.V(s[0] + x, s[1], s[2] + z),
    B = G.world.bounds;
  const apart = () => {
    for (const p of H.runners()) if (p != me) p.p.set(B.x - 4, 0, B.z - 4);
  };
  const put = (d) => {
    G.player.teleport(here(0, 0), 0);
    me.pitch = 0;
    m.p.copy(here(0, -d));
    m.v.set(0, 0, 0);
    m.yaw = Math.PI;
    D.safe.me = G.time + 1;
    apart();
  };
  D.blind = -9;
  D.used = {};
  D.bag.me.bat = 1;
  put(2);
  key({ fire: true });
  step(0.03);
  key();
  step(0.03);
  ok('the flash blinds the monster', D.blind > G.time && D.bag.me.bat == 0);
  D.bag.me.peel = 1;
  put(25);
  key({ alt: true });
  step(0.03);
  key();
  ok('a peel lies behind me', D.peels.length == 1 && D.bag.me.peel == 0);
  step(0.7, () => put(25));
  m.stun = 0;
  if (D.peels[0]) {
    m.p.copy(D.peels[0].p);
    step(0.03);
  }
  ok('and the monster slips on it', m.stun > 0.5 && !D.peels.length, m.stun.toFixed(1));
  D.bag.me = { bat: 0, peel: 0 };
  put(25);
  const q = D.items.find((q) => G.time > q.back);
  me.p.copy(q.p);
  step(0.03, apart);
  ok('things are picked up by touching them', q.back > G.time);
  // two cuts, and a moment of peace in between
  const cut = () => {
    D.used = {};
    D.blind = -9;
    m.p.copy(me.p).x += 1.5;
    G.rules.hit(me, 10, { by: m, w: 'chainsaw' });
  };
  D.safe = {};
  D.hits = {};
  cut();
  ok('the first cut hurts and makes fast', D.hits.me == 1 && me.alive && D.burst.me > G.time);
  cut();
  ok('nobody is cut twice at once', D.hits.me == 1);
  G.rules.hit(me, 999, { w: 'shark' });
  ok('a shark catches nobody', me.alive);
  D.safe = {};
  cut();
  ok('the second cut catches', H.role(G.me) == 'ghost' && !me.alive);
  step(2.3, apart);
  const a = me.p.clone();
  me.p.set(0, 12, 0);
  a.copy(me.p);
  key({ fwd: 1 });
  step(1, apart);
  key();
  ok('a ghost flies', a.distanceTo(me.p) > 5, a.distanceTo(me.p).toFixed(1) + ' m');
  me.p.copy(m.p);
  step(0.03, apart);
  D.used = {};
  D.mark = 0;
  key({ fire: true });
  step(0.03, apart);
  key();
  ok('and a boo gives the monster away', D.mark > G.time);
};

const monster = async () => {
  const { ok, step, key, begin, be } = T,
    H = G.horror;
  await begin('city');
  const D = be('monster', false),
    me = G.self(),
    at = me.p.clone(),
    free = () => {
      D.blind = -9;
      me.stun = 0;
    };
  D.kind = 'saw'; // the round draws one of four
  key({ fwd: 1 });
  step(2);
  ok('it does not run before the hunt', Math.hypot(at.x - me.p.x, at.z - me.p.z) < 0.5 && me.w == 'chainsaw');
  key();
  step(3.2);
  let top = 0;
  key({ fwd: 1 });
  step(2.5, () => {
    free();
    top = Math.max(top, Math.hypot(me.v.x, me.v.z));
  });
  ok('it is faster than a runner', top > 12.8, top.toFixed(1) + ' m/s');
  G.player.teleport(at, 0);
  be('monster', false);
  D.kind = 'saw';
  D.phase = 'hunt';
  free();
  D.used = {};
  key();
  step(0.03);
  key({ alt: true });
  step(0.03);
  key();
  ok('it lunges', Math.hypot(me.v.x, me.v.z) > 20, Math.hypot(me.v.x, me.v.z).toFixed(1) + ' m/s');
  step(1);
  const q = H.runners()[0],
    spot = G.V(...D.spots[q.id].p),
    score = me.score;
  const hunt = () => {
    free();
    q.p.copy(spot);
    q.v.set(0, 0, 0);
    G.player.teleport(G.V(spot.x, spot.y, spot.z + 2), 0);
    me.pitch = -0.2;
  };
  D.hits = {};
  D.safe = {};
  key({ fire: true });
  step(0.5, hunt);
  ok('the saw cuts', D.hits[q.id] == 1, D.hits[q.id] | 0);
  step(2, hunt);
  key();
  ok('and catches, for bananas', H.role(q.id) == 'ghost' && me.score >= score + 6, me.score - score);
  // a wall that can break, seen from a place to stand
  const walls = [];
  for (const s of G.world.spawns)
    for (let a = 0; a < 6.2; a += 0.4) {
      const h = G.world.ray(G.V(s.x, s.y + 1, s.z), G.V(-Math.sin(a), 0, -Math.cos(a)), 20);
      if (h?.kind == 'block' && h.t > 2 && walls.length < 40) walls.push([h.p, a]);
    }
  const size = () => JSON.stringify(G.world.state()),
    before = size();
  // some corners are too tight to stand in, so a few different walls
  for (let i = 0; i < walls.length && size() == before; i += 8) {
    const [p, a] = walls[i];
    G.player.teleport(G.V(p.x + Math.sin(a) * 1.5, p.y - 1, p.z + Math.cos(a) * 1.5), a);
    me.pitch = 0;
    D.phase = 'hunt';
    D.used = {};
    key({ fire: true, fwd: 1 });
    step(1, free);
    key();
  }
  ok('walls do not stop it', size() != before);
  for (const p of H.runners())
    for (let i = 0; i < 2; i++) {
      D.safe = {};
      D.used = {};
      free();
      me.p.copy(p.p);
      G.rules.hit(p, 10, { by: me, w: 'chainsaw' });
    }
  step(0.05);
  ok('nobody left: the monster wins', D.phase == 'end' && D.win == 'monster');
};

// a gun turns up, is used up, and brings the monster down
const guns = async () => {
  const { ok, step, key, begin, be } = T,
    H = G.horror;
  await begin('city');
  const D = be('runner'),
    me = G.self(),
    m = G.players.get(D.monster),
    here = (x, z) => G.V(x, 0, 14 + z),
    B = G.world.bounds;
  const apart = () => {
    D.safe.me = G.time + 9;
    for (const p of H.runners()) if (p != me) p.p.set(B.x - 4, 0, B.z - 4);
  };
  const aim = () => {
    apart();
    G.player.teleport(here(0, 0), 0);
    me.pitch = 0;
    m.p.copy(here(0, -3));
    m.v.set(0, 0, 0);
    m.stun = 0;
  };
  const shoot = (sec) => {
    key({ fire: true });
    step(sec, aim);
    key();
    step(0.1, aim);
  };
  const give = (w) => {
    delete D.gun.me;
    step(0.02, aim);
    D.gun.me = { w, n: { shotgun: 4, handcannon: 3 }[w], dmg: 0 };
    step(0.02, aim);
  };
  const left = () => document.querySelector('.h-bag .gun b')?.textContent;
  const q = D.items.find((q) => q.k == 'gun');
  ok('it has health for every runner', D.hp == 120 + 32 * H.runners().length && D.hpMax == D.hp, D.hp);
  ok('no gun at first', q && G.time < q.back);
  step(8, apart);
  ok('a gun appears', q.up && G.time >= q.back, q.w);
  const w = q.w;
  me.p.copy(q.p);
  step(0.05, apart);
  ok('and is picked up by touching it', D.gun.me?.w == w && me.w == w && q.back > G.time + 20, me.w);
  ok('the HUD shows its shots', left() == String(me.ammo[w]), left());
  give('shotgun');
  const hp = D.hp;
  shoot(0.4);
  ok('shooting the monster lowers its health', D.hp < hp, (hp - D.hp).toFixed(0));
  ok(
    'and the shots count down',
    me.ammo.shotgun < 4 && D.gun.me?.n == me.ammo.shotgun && left() == String(me.ammo.shotgun),
    left(),
  );
  for (let i = 0; i < 4; i++) {
    D.hp = D.hpMax;
    shoot(0.35);
  }
  step(0.5, aim);
  ok('an empty gun goes away', !D.gun.me && !me.w);
  D.bag.me.bat = 1;
  D.blind = -9;
  D.used = {};
  shoot(0.05);
  ok('and the flash works again', D.bag.me.bat == 0);
  const r = H.runners().find((p) => p != me),
    had = D.hp,
    cuts = D.hits[r.id];
  G.weapons.explode(r.p.clone(), 3.5, 90, me.id, 'rpg');
  step(0.1, aim);
  ok('a rocket hurts no runner', r.alive && D.hits[r.id] == cuts && D.hp == had);
  give('handcannon');
  D.hp = 20;
  shoot(0.6);
  ok('no health left: shot down', D.phase == 'end' && D.win == 'slain' && !m.alive, D.win);
  step(1, apart);
  ok('and it stays down', !m.alive);
};

// bots and somebody who does nothing, whole games on three maps
const bots = async () => {
  const { ok, step, begin } = T,
    H = G.horror;
  const seen = { who: [], hits: 0, ends: 0, slain: 0 };
  G.on('hround', (d) => seen.who.push(d.m));
  G.on('hhit', () => seen.hits++);
  G.on('hend', (d) => {
    seen.ends++;
    if (d.win == 'slain') seen.slain++;
  });
  T.DT = 1 / 30;
  for (const map of ['forest', 'temple', 'snow']) {
    await begin(map);
    const bad = new Set(),
      last = new Map();
    let far = 0;
    Object.assign(seen, { who: [], hits: 0, ends: 0, slain: 0 });
    step(
      430,
      () => {
        for (const p of G.players.values()) {
          if (!isFinite(p.p.x + p.p.y + p.p.z)) bad.add('NaN ' + p.name);
          const l = last.get(p.id);
          if (l && p.bot && H.role(p.id) == 'runner') far += l.distanceTo(p.p);
          last.set(p.id, p.p.clone());
        }
      },
      ['fx', 'audio', 'ui'],
    );
    ok(
      map + ': three rounds and results',
      seen.ends == 3 && G.phase == 'results' && G.rules.results?.ranks.length >= 8,
      `${seen.ends} rounds, ${seen.slain} slain, ${seen.hits} cuts`,
    );
    ok(
      map + ': never the same monster twice in a row',
      seen.who.length == 3 && seen.who.every((id, i) => id != seen.who[i - 1]),
    );
    ok(
      map + ': they hunt and run',
      seen.hits > 3 && far > 1500 && !bad.size,
      [...bad].join() || Math.round(far) + ' m',
    );
  }
  T.DT = 1 / 60;
};

const normal = async () => {
  const { ok, step, begin } = T;
  const look = () =>
    [G.scene.fog.far, G.cam.far, G.world.env.sun.intensity, G.world.env.hemi.intensity]
      .map((x) => +x.toFixed(2))
      .join();
  G.save.data.set.sky = 'day';
  await begin('city', 'match');
  step(1);
  const day = look();
  await begin('city');
  step(1);
  ok('night falls', look() != day && G.scene.fog.far < 35, look());
  await begin('city', 'match');
  step(1);
  ok('day comes back in a match', look() == day, look() + ' was ' + day);
  ok('with guns', !!G.self().w && G.self().load.length == 3);
  await begin('city');
  step(1);
  G.leave();
  step(1);
  ok('and on the home screen', G.cam.far == 420 && !G.horror.on, look());
};

const blood = async () => {
  const { ok, step, begin } = T;
  // flat splats are drawn in one go, with a colour each
  const reds = () => {
    let n = 0;
    G.scene.traverseVisible((o) => {
      const c = o.isInstancedMesh && o.geometry.attributes.tint?.array;
      if (c)
        for (let i = 0; i < o.count; i++)
          if (c[i * 4] > 0.4 && c[i * 4 + 1] < 0.06 && c[i * 4 + 2] < 0.12 && c[i * 4 + 3] > 0.01) n++;
    });
    return n;
  };
  for (const on of [false, true]) {
    G.save.data.set.blood = on;
    await begin('city', 'match');
    G.chaos.pause = true;
    step(3);
    const q = [...G.players.values()].find((p) => p.bot && p.alive);
    q.p.copy(G.V(...Object.values(G.world.spawns[0]).slice(0, 3)));
    q.safe = 0;
    G.rules.hit(q, 999, { by: G.me, w: 'minigun' });
    step(0.1);
    ok(on ? 'red splats when it is on' : 'none when it is off', on ? reds() > 0 : !reds(), reds());
  }
  G.save.data.set.blood = false;
};

run({ url: '?mode=match&map=city', w: 480, h: 270 }, async (page) => {
  const want = process.argv.slice(2);
  await page.evaluate(setup);
  for (const [name, f] of Object.entries({ runner, monster, guns, bots, normal, blood })) {
    if (want.length && !want.includes(name)) continue;
    const out = await page.evaluate(
      `(async () => { T.out = []; await (${f})(); T.ok('${name}: no script errors', !T.errs.size, [...T.errs].join(', ')); return T.out; })()`,
    );
    console.log(out.join('\n'));
    if (out.some((l) => l.startsWith('FAIL'))) process.exitCode = 1;
  }
});
