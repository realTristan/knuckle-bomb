// Zombies checks: node dev/test.zombie.js [waves areas kinds down bots net]. Steps the game by hand, so it is much faster than real time.
const run = require('./run.js'),
  setup = require('./horror.page.js');

// the page: T from horror.page.js, and go() which steps the zombies too
const more = async () => {
  const Z = await import('/js/zombies.js'),
    M = await import('/js/zombies/moves.js');
  window.M0 = M;
  T.go = (sec, each, without) =>
    T.step(
      sec,
      (t) => {
        each?.(t);
        Z.update(G, T.DT);
      },
      without,
    );
  T.zombies = async () => {
    await T.begin('stop', 'zombie');
    G.chaos.pause = true;
    T.go(0.5);
    return [G.zombies, G.self()];
  };
  T.until = (done, sec, each, without) => {
    for (let t = 0; t < sec && !done(); t += 0.25) T.go(0.25, each, without);
    return done();
  };
  // splat a whole wave as it comes. Gives how many there were
  T.clear = (Z, me) => {
    let n = 0,
      deaf = 0;
    T.until(
      () => Z.s.phase != 'wave',
      240,
      () => {
        me.safe = G.time + 1;
        for (const z of Z.list)
          if (z.alive) {
            if (M.gone(z)) continue;
            if (![...G.targets()].includes(z)) deaf++;
            G.rules.hit(z, 1e4, { by: me, w: 'minigun' });
            // a tin one takes less from the front, a glow one swells before it goes
            if (z.alive && z.sk != 'ooze') deaf++;
            else n++;
          }
      },
      ['bots', 'fx', 'audio', 'ui'],
    );
    return [n, deaf];
  };
};

const waves = async () => {
  const { ok, go, until } = T,
    [Z, me] = await T.zombies();
  ok('the map has its gates', G.world.map.gates?.length >= 8);
  ok(
    'a short break first, and bots fill up to four',
    Z.s.phase == 'break' && Z.s.wave == 1 && G.players.size == 4,
    Z.s.phase,
  );
  ok(
    'wave one starts',
    until(() => Z.s.phase == 'wave' && Z.list.length, 12, null, ['bots']),
  );
  const hp = Z.list[0].hp;
  G.rules.hit(Z.list[0], 5, { by: me, w: 'minigun' });
  ok('a hit hurts a zombie', Z.list[0].hp == hp - 5);
  const [first, deaf] = T.clear(Z, me);
  ok('all zombies can be shot', first > 5 && !deaf, first + ' zombies, ' + deaf + ' missed');
  ok('then the next break', Z.s.phase == 'break' && Z.s.wave == 2, Z.s.phase + ' ' + Z.s.wave);
  until(() => Z.s.phase == 'wave', 20, null, ['bots']);
  const [second] = T.clear(Z, me);
  ok('and a bigger wave', second > first, first + ' then ' + second);
};

// areas open with the waves and close again in a new game
const areas = async () => {
  const { ok, go, until } = T,
    [Z, me] = await T.zombies(),
    A = G.world.map.areas,
    { KINDS } = await import('/js/zombies/kinds.js');
  const open = () =>
    A.AREAS.filter((a) => A.isOpen(a.id))
      .map((a) => a.id)
      .join('');
  ok('only the first part is open', open() == '0', open());
  // a way in from a part that is open
  const through = (a) => {
    const l = a.gates.filter((g) => A.isOpen(g.to || 0));
    return l.length > 0 && l.every((g) => !G.world.solid(g.x, 1, g.z));
  };
  ok(
    'the others are shut',
    A.AREAS.slice(1).every((a) => !through(a)),
  );
  const met = new Set();
  const own = Object.keys(KINDS).filter((k) => KINDS[k].area);
  // which of them come is by chance, so the last wave may run a few more times
  // the break before its wave opens an area, the waves after the last one open nothing more
  const waves = A.AREAS.slice(1).map((a) => [a.wave, '0123456789'.slice(0, a.id + 1)]),
    [end, all] = waves.at(-1);
  waves.push([end + 1, all], [end + 2, all], [end + 3, all]);
  for (const [n, want] of waves) {
    if (n > end && own.every((k) => met.has(k))) break;
    const crates = G.chaos.crates?.length;
    G.send('zbreak', { n, until: G.time + 2 });
    go(0.5, null, ['bots']);
    ok(
      'wave ' + n + (n > end ? ' opens nothing' : ' opens one more'),
      open() == want && through(A.AREAS[want.length - 1]),
      open(),
    );
    // with somebody in there its own zombies come
    const b = A.AREAS[want.length - 1].players[0];
    me.p.set(b[0], 0.1, b[1]);
    until(() => Z.s.phase == 'wave', 8, null, ['bots']);
    until(
      () => Z.s.phase != 'wave',
      150,
      () => {
        me.safe = G.time + 1;
        me.hp = me.maxHp;
        me.p.set(b[0], 0.1, b[1]);
        for (const z of Z.list) {
          if (!KINDS[z.k]) continue;
          met.add(z.k);
          if (A.AREAS.some((a) => !A.isOpen(a.id) && A.areaAt(z.p.x, z.p.z) == a.id)) met.add('in a shut part');
          if (z.alive && !window.M0.gone(z) && G.time - (z.bornT ??= G.time) > 1.5)
            G.rules.hit(z, 1e4, { by: me, w: 'minigun' });
        }
      },
      ['bots', 'fx', 'audio', 'ui'],
    );
    ok(
      'wave ' + n + ' can be won',
      Z.s.phase == 'break',
      Z.s.phase + ' ' + Z.list.filter((z) => z.alive).map((z) => z.k + ':' + z.sk),
    );
  }
  ok('nobody in a shut part', !met.has('in a shut part'));
  ok(
    'every new kind turns up',
    own.every((k) => met.has(k)),
    own.filter((k) => !met.has(k)).join(),
  );
  await T.zombies();
  ok('a new game starts shut', open() == '0', open());
};
// what the new kinds do: each one alone against you
const kinds = async () => {
  const { ok, go } = T,
    [Z, me] = await T.zombies(),
    { KINDS } = await import('/js/zombies/kinds.js');
  for (const p of [...G.players.values()]) if (p != me) p.p.set(-38, 0.1, 35);
  const calm = () => {
    Z.s.until = G.time + 999;
    Z.s.phase = 'break';
  };
  for (const k of Object.keys(KINDS).filter((k) => KINDS[k].area)) {
    me.safe = 0;
    me.hp = me.maxHp = 400;
    me.p.set(-15, 0.1, -20);
    me.v.set(0, 0, 0);
    Z.list.length = 0;
    const z = Z.make(
        k,
        G.V(-15, 0.1, k == 'sparky' || k == 'glow' ? -23.5 : k == 'digger' ? -39 : k == 'sleeper' ? -30 : -35),
      ),
      did = new Set();
    let close = 99;
    if (!z) {
      ok(k + ' can be made', false);
      continue;
    }
    if (k == 'glow') {
      G.rules.hit(z, 1e4, { by: me, w: 'minigun' });
    }
    go(
      9,
      () => {
        calm();
        if (k != 'magnet') {
          me.p.x = -15;
          me.p.z = -20;
        }
        if (z.sk) did.add(z.sk);
        close = Math.min(close, Math.hypot(z.p.x - me.p.x, z.p.z - me.p.z));
      },
      ['bots'],
    );
    const nice = k == 'tin' ? true : did.size > 0;
    ok(
      k + ' does its trick and reaches you',
      nice && (k == 'glow' ? !z.alive : close < 5),
      [...did] + ' ' + close.toFixed(1) + ' hp ' + me.hp,
    );
    if (k == 'porter' || k == 'sparky') ok(k + ' hurts', me.hp < 400, me.hp);
  }
  Z.list.length = 0;
  const t = Z.make('tin', G.V(-15, 0.1, -28));
  t.yaw = Math.PI;
  const h = t.hp;
  G.rules.hit(t, 40, { by: me, w: 'minigun', dir: [0, 0, -1] });
  const a = h - t.hp;
  G.rules.hit(t, 40, { by: me, w: 'minigun', dir: [0, 0, 1] });
  ok('a tin one is hard from the front only', a == 10 && h - t.hp == 50, a + ' ' + (h - t.hp));
};

const down = async () => {
  const { ok, go } = T,
    [Z, me] = await T.zombies();
  const others = () => [...G.players.values()].filter((p) => p != me);
  // nothing comes, and nobody moves by themselves
  const calm = () => {
    Z.s.until = G.time + 999;
  };
  const apart = () => {
    calm();
    others().forEach((p, i) => p.p.set(me.p.x + 8 + i, me.p.y, me.p.z));
  };
  const quiet = (sec, each) => go(sec, each, ['bots']);
  const fell = (p) => {
    p.safe = 0;
    G.rules.hit(p, 999, { w: 'zombie' });
  };
  apart();
  fell(me);
  quiet(0.2, apart);
  ok('no health left: down, not splatted', Z.isDown(me) && me.alive && me.hp == 0);
  quiet(26, apart);
  ok('nobody comes: bled out', !me.alive && !Z.isDown(me));
  G.send('zbreak', { n: Z.s.wave + 1, until: G.time + 999 });
  quiet(0.5);
  ok('back at the next break', me.alive && me.hp == me.maxHp && !Z.isDown(me));
  const friend = others()[0];
  fell(me);
  quiet(3.4, () => {
    calm();
    friend.p.copy(me.p).x += 1;
  });
  ok('a friend lifts', !Z.isDown(me) && me.alive && me.hp >= 40, me.hp);
  G.rules.hit(friend, 30, { by: me, w: 'minigun' });
  ok('friends cannot hurt each other', friend.hp == friend.maxHp);
  for (const p of G.players.values()) fell(p);
  quiet(2, calm);
  ok('all down ends it', Z.s.phase == 'over' && G.phase == 'results', Z.s.phase + ' ' + G.phase);
};

// bots and somebody who does nothing, for twenty minutes
const bots = async () => {
  const { ok } = T;
  let [Z, me] = await T.zombies(),
    best = 0,
    games = 1,
    splats = 0;
  const bad = new Set(),
    marks = new Map(),
    stuck = new Set();
  G.on('zdie', () => splats++);
  T.DT = 1 / 30;
  for (let sec = 0; sec < 1200; sec += 10) {
    if (G.phase != 'play') {
      [Z, me] = await T.zombies();
      games++;
      marks.clear();
    }
    T.go(
      10,
      () => {
        best = Math.max(best, Z.s.wave);
        for (const p of G.players.values()) if (!isFinite(p.p.x + p.p.y + p.p.z)) bad.add('NaN ' + p.name);
        for (const z of Z.list) {
          if (!isFinite(z.p.x + z.p.y + z.p.z)) bad.add('NaN ' + z.k);
          const m = marks.get(z.id);
          if (!m || !z.alive || z.act == 'swing' || z.p.distanceTo(m.p) > 2)
            marks.set(z.id, { p: z.p.clone(), at: G.time });
          else if (G.time - m.at > 45) stuck.add(z.k + ' at ' + z.p.toArray().map(Math.round));
        }
      },
      ['fx', 'audio', 'ui'],
    );
  }
  T.DT = 1 / 60;
  ok('the bots get somewhere', best >= 3, `wave ${best}, ${splats} splats, ${games} games`);
  ok('no zombie is stuck', !stuck.size, [...stuck].slice(0, 5).join('; '));
  ok('no NaN', !bad.size, [...bad].join());
};

const net = async () => {
  const { ok, go } = T,
    [Z, me] = await T.zombies();
  const { EVENTS, HOST_ONLY } = await import('/js/net/schema.js'),
    { Guard } = await import('/js/net/guard.js');
  T.until(
    () => Z.list.length > 3,
    30,
    () => {
      me.safe = G.time + 1;
    },
    ['bots'],
  );
  const a = Z.snapshot();
  Z.restore(JSON.parse(JSON.stringify(a)));
  const b = Z.snapshot(),
    flat = (s) => JSON.stringify({ ...s, l: [...s.l].sort((x, y) => x[0] - y[0]) });
  ok('snapshot and restore give the same state', a.l.length > 3 && flat(a) == flat(b));
  ok(
    'what the host sends gets through',
    EVENTS.zs({ t: a.todo, l: a.l }) &&
      EVENTS.zhit({ id: me.id, z: Z.list[0].id, dmg: 5, w: 'minigun', head: false, d: [0, 0, 1], k: 1 }),
  );
  const hit = { id: me.id, z: Z.list[0].id, dmg: 5, k: 1 };
  ok(
    'nonsense is refused',
    [
      EVENTS.zhit({ ...hit, dmg: 1e9 }),
      EVENTS.zhit({ ...hit, dmg: NaN }),
      EVENTS.zhit({ ...hit, z: '<x>' }),
      EVENTS.zs({ t: 1, l: [[1, 99, 0, 0, 0, 0, 0, 50, 0]] }),
      EVENTS.zs({ t: 1, l: Array(500).fill(a.l[0]) }),
      EVENTS.zbreak({ n: -1, until: 0 }),
      EVENTS.zdie({ id: 'z1', k: 'dragon', p: [0, 0, 0] }),
      EVENTS.zbite({ id: me.id, dmg: 1e6, d: [0, 0, 1], k: 0 }),
    ].every((x) => x === undefined),
  );
  const g = new Guard();
  ok(
    'only the host says who is down or out',
    ['zbreak', 'zwave', 'zover', 'zdown', 'zup', 'zdie', 'zbite', 'zs'].every(
      (t) => HOST_ONLY.has(t) && g.event(t, { id: me.id }, me.owner, false) == 'bad',
    ),
  );
  ok('too much harm is refused', g.event('zhit', { ...hit, w: 'minigun', dmg: 399 }, me.owner, false) == 'bad');
  ok('harm without a shot is refused', g.event('zhit', { ...hit, w: 'rpg' }, me.owner, false) === false);
  const before = Z.s.wave;
  Z.restore({ phase: 'nonsense', wave: 1e9 });
  go(0.1);
  ok('a broken snapshot changes nothing', Z.s.wave == before);
};

run({ url: '?mode=match&map=city', w: 480, h: 270 }, async (page) => {
  const want = process.argv.slice(2);
  await page.evaluate(setup);
  await page.evaluate(more);
  for (const [name, f] of Object.entries({ waves, areas, kinds, down, bots, net })) {
    if (want.length && !want.includes(name)) continue;
    const out = await page.evaluate(
      `(async () => { T.out = []; T.errs.clear(); await (${f})(); T.ok('${name}: no script errors', !T.errs.size, [...T.errs].join(', ')); return T.out; })()`,
    );
    console.log(out.join('\n'));
    if (out.some((l) => l.startsWith('FAIL'))) process.exitCode = 1;
  }
});
