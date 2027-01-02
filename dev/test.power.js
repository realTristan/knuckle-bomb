// Power ups and streak items: node dev/test.power.js [rules] [streaks] [look]. Steps the game by hand. 'look' writes pictures to the folder in SHOTS.
// Two pages in one room are in net.test.js real
const run = require('./run.js'),
  OUT = process.env.SHOTS || '/tmp',
  want = (k) => process.argv.length < 3 || process.argv.includes(k);

const helpers = async () => {
  G.save.data.all = true;
  const names = ['world', 'fx', 'audio', 'player', 'vehicles', 'weapons', 'monkes', 'bots', 'rules', 'powerups'],
    mods = {},
    I = G.input;
  for (const n of names) mods[n] = await import('/js/' + n + '.js');
  const T = (window.T = {
    errs: new Set(),
    out: [],
    ok(name, good, info = '') {
      const l = (good ? 'pass  ' : 'FAIL  ') + name + (info === '' ? '' : '  (' + info + ')');
      if (!good) T.out.push(l);
      console.log(l);
    },
    key(o) {
      for (const k of ['fwd', 'strafe', 'lookX', 'lookY']) I[k] = 0;
      for (const k of ['jump', 'slide', 'fire', 'fling']) I[k] = I[k + 'Hit'] = false;
      Object.assign(I, o);
    },
    step(sec, each) {
      for (let t = 0; t < sec - 1e-6; t += 1 / 60) {
        G.freeze = 1e9;
        G.dt = G.raw = 1 / 60;
        if (G.phase == 'play') G.time += 1 / 60;
        each?.(t);
        for (const n of names)
          try {
            mods[n].update?.(G, 1 / 60);
          } catch (e) {
            T.errs.add(n + ': ' + e.message);
          }
        I.jumpHit = false;
      }
    },
    fresh(mode) {
      T.key();
      G.start(mode);
      if (mode == 'match') G.bots.fill(0);
      G.freeze = 1e9;
      G.goal = 1e9;
      G.chaos.pause = true;
      T.step(0.1);
      const m = G.self();
      m.safe = 0;
      return m;
    },
    foe(id, x, y, z) {
      const p = {
        ...G.self(),
        id,
        name: 'Target',
        bot: true,
        owner: G.me,
        p: G.V(x, y, z),
        v: G.V(),
        st: {},
        up: {},
        ammo: {},
        power: null,
      };
      G.players.set(id, p);
      G.local('join', { id });
      Object.assign(p, { alive: true, safe: 0, hp: 100, maxHp: 100 });
      return p;
    },
    // somebody gets it the way the host gives it
    give(p, k) {
      const o = G.powers.items.values().next().value;
      G.local('pow', { i: o.i, id: p.id, g: k, k: o.k, p: [0, -20, 0], t: 9 });
    },
  });
  G.freeze = 1e9;
};

const alone = async () => {
  const { ok, step, key, fresh, foe, give } = T,
    V = G.V,
    { POWERS, KINDS } = await import('/js/powers.js'),
    P = G.powers;
  let m = fresh('match');
  const hide = () => {
    for (const o of P.items.values()) o.at = 1e9;
  };
  ok(
    'the host puts five out',
    P.items.size == 5,
    [...P.items.values()].map((o) => o.k),
  );
  ok('all different', new Set([...P.items.values()].map((o) => o.k)).size == 5);
  const ps = [...P.items.values()].map((o) => o.p);
  let near = 99;
  for (const a of ps) for (const b of ps) if (a != b) near = Math.min(near, a.distanceTo(b));
  ok('spread out', near > 8, near.toFixed(1) + ' m');
  // places are really reachable: free, or up in the air over one
  ok(
    'no place inside a wall',
    ps.every((p) => G.world.free(p.clone().setY(p.y + 0.05))),
  );
  const o = P.items.get(0);
  step(9);
  const at = o.p.clone(),
    kind = o.k;
  m.hp = 40;
  G.player.teleport(at, 0);
  step(0.1);
  ok('walking into one takes it', P.items.get(0) !== o && (kind == 'heal' ? m.hp > 99 : P.has(m, kind)), kind);
  const again = P.items.get(0),
    wait = again.at - G.time;
  ok(
    'it comes back elsewhere in 15 to 25 s',
    wait > 14 && wait <= 25 && again.p.distanceTo(at) > 1,
    wait.toFixed(1) + ' s',
  );
  hide();

  const speed = () => {
    G.player.teleport(V(0, 0, 33), 0);
    let top = 0;
    key({ fwd: 1 });
    step(0.5, () => {
      top = Math.max(top, Math.hypot(m.v.x, m.v.z));
    });
    key();
    return top;
  };
  const leap = () => {
    G.player.teleport(V(0, 0, 33), 0);
    step(0.2);
    key({ jumpHit: true });
    let top = 0;
    step(1.5, () => {
      top = Math.max(top, m.p.y);
    });
    return top;
  };
  m = fresh('match');
  hide();
  const s0 = speed(),
    j0 = leap();
  give(m, 'speed');
  const s1 = speed();
  ok('speed', s1 > s0 * 1.3, s0.toFixed(1) + ' to ' + s1.toFixed(1));
  give(m, 'jump');
  const j1 = leap();
  ok('super jump', j1 > j0 * 1.8, j0.toFixed(1) + ' m to ' + j1.toFixed(1) + ' m');
  const end = m.up.jump;
  step(1);
  give(m, 'jump');
  ok('taking it again renews, no stacking', m.up.jump > end && m.up.jump - G.time <= POWERS.jump.secs);
  step(13);
  ok('they run out', !P.has(m, 'speed') && !P.has(m, 'jump') && !Object.keys(m.up).length);
  ok('and then all is as before', Math.abs(speed() - s0) < 0.5);
  m.hp = 20;
  m.st.burn = G.time + 5;
  give(m, 'heal');
  ok('heal', m.hp == 100 && !m.st.burn);
  give(m, 'fuel');
  G.player.teleport(V(0, 0, 33), 0);
  m.fuel = 0.1;
  key({ jump: true, jumpHit: true });
  step(3);
  ok('endless jet', m.fuel == 1 && m.p.y > 12, m.p.y.toFixed(1) + ' m up');
  key();

  // fights
  m = fresh('match');
  hide();
  const f = foe('foe1', 10, 0, 33),
    hit = (t, by, d, w = 'rpg') => G.rules.hit(t, d, { by, w });
  give(f, 'shield');
  hit(f, m, 50);
  ok('shield takes it', f.hp == 100 && f.soak == 30, f.soak);
  hit(f, m, 50);
  ok('and breaks, the rest gets through', f.hp == 80 && !P.has(f, 'shield'), 'hp ' + f.hp);
  f.hp = 100;
  give(m, 'rage');
  hit(f, m, 50);
  ok('rage hits harder', f.hp == 30, 'hp ' + f.hp);
  f.hp = 100;
  hit(f, m, 85);
  ok('but not all at once', f.hp == 10, 'hp ' + f.hp);
  f.hp = 100;
  f.alive = true;
  let t = 0;
  for (; f.alive && t < 3; t += 0.062) hit(f, m, 8, 'minigun');
  ok('fastest splat with rage and perfect aim', t > 0.5, t.toFixed(2) + ' s');
  m.hp = 100;
  hit(m, m, 20);
  ok('rage does not hurt you more', m.hp == 80);
  give(m, 'ghost');
  ok('ghost', P.hidden(m));
  step(1);
  ok('fades out but never quite', P.haze(m) < 0.25 && P.haze(m) > 0.05, P.haze(m).toFixed(2));
  G.local('shot', { id: m.id, w: 'minigun', o: [0, 0, 0], d: [0, 0, 1] });
  ok('a shot gives it away', !P.hidden(m));
  step(1.2);
  ok('for a moment', P.hidden(m));
  give(m, 'shield');
  G.rules.kill ? G.rules.kill(m) : hit(m, f, 190);
  hit(m, f, 190);
  ok('all gone when you fall', !m.alive && !Object.keys(m.up).length);
  m = fresh('match');
  ok('and in a new match', !Object.keys(m.up || {}).length);
  give(m, 'speed');
  G.local('over', { ranks: [] });
  ok('and at the end', !P.has(m, 'speed') && !P.items.size);
  P.allowed = () => ['heal', 'speed'];
  m = fresh('match');
  ok(
    'only allowed kinds',
    [...P.items.values()].every((o) => ['heal', 'speed'].includes(o.k)),
  );
  P.allowed = () => KINDS;

  // bots
  m = fresh('match');
  G.bots.fill(7);
  let got = 0;
  const un = {};
  G.on('pow', (d) => {
    if (d.id && d.id != G.me) {
      got++;
      un[d.g] = (un[d.g] || 0) + 1;
    }
  });
  let most = 0;
  step(75, () => {
    G.time < 70 || 0;
    most = Math.max(most, P.items.size);
    m.hp = 100;
  });
  ok('bots take them', got >= 3, got + ' in 75 s: ' + JSON.stringify(un));
  ok('never more than five', most == 5, most);

  m = fresh('practice');
  ok('practice has every kind', P.items.size == KINDS.length);
  ok(
    'with room around each',
    [...P.items.values()].every((o) => G.world.free(o.p.clone().setY(o.p.y + 0.05))),
  );
  for (const o of [...P.items.values()]) {
    m.hp = 50;
    G.player.teleport(o.p, 0);
    step(0.1);
    if (o.k == 'heal' ? m.hp < 100 : !P.has(m, o.k)) ok('practice ' + o.k, false);
  }
  G.player.teleport(G.world.spawns[0], 0);
  step(4);
  ok(
    'and refills at once',
    [...P.items.values()].every((o) => G.time > o.at),
  );
  G.start('duel');
  G.freeze = 1e9;
  step(6);
  ok('none in a duel', !P.items.size && !G.scene.children.some((c) => c.k && POWERS[c.k] && c.visible));
  return [...T.out, ...[...T.errs].map((e) => 'FAIL  error ' + e)];
};

// every streak item fires, breaks blocks, hurts whoever stands in the middle and ends cleanly. Off ones are never given
const streaks = async () => {
  const { ok, step, key, fresh, foe } = T,
    V = G.V,
    { WEAPONS } = await import('/js/core.js'),
    road = await import('/js/road.js'),
    { live } = await import('/js/weapons/shots.js');
  const all = Object.keys(WEAPONS).filter((k) => WEAPONS[k].power);
  let booms = [],
    hits = 0,
    broke = 0,
    here = null;
  G.on('boom', (d) => {
    if (d.by == G.me && d.w != 'suck') booms.push(d);
  });
  G.on('hit', (d) => {
    if (d.by == G.me && d.to == 'mid') hits += d.dmg;
  });
  const use = (k, at) => {
    const m = fresh('match');
    for (const o of G.powers.items.values()) o.at = 1e9;
    const blast = G.world.blast;
    // 12 m before a wall
    if (!here)
      for (let x = -28; x < 29 && !here; x++)
        for (let z = 30; z > -20; z--) {
          if (G.world.ground(x, z, 60) > 0.05) continue;
          const h = G.world.ray(V(x, 1.5, z), V(0, 0, -1), 14);
          if (h?.kind == 'block' && h.t > 11) {
            here = [x, z];
            break;
          }
        }
    G.player.teleport(V(here[0], 0, here[1]), 0);
    step(0.3);
    const mid = at && foe('mid', at[0], at[1], at[2]);
    G.world.blast = (...a) => {
      const n = blast(...a);
      broke += n;
      return n;
    };
    booms = [];
    hits = broke = 0;
    G.weapons.give(m, k);
    G.weapons.power(m);
    step(0.3);
    step(k == 'giant' ? 16 : 11, (t) => {
      key({ fire: t < 0.6, fwd: k == 'giant' ? 1 : 0 });
      m.hp = 100;
      m.safe = 0;
      if (mid) {
        const s = ['tornado', 'giant'].includes(k) && live.find((s) => s.type == k);
        mid.p.set(...(s ? [s.p.x + 2, s.p.y, s.p.z] : at));
        mid.v.set(0, 0, 0);
        mid.hp = 100;
        mid.alive = true;
        mid.safe = 0;
      }
    });
    G.world.blast = blast;
    key();
    G.players.delete('mid');
    G.local('gone', { id: 'mid' });
    return m;
  };
  for (const k of all) {
    const m = use(k);
    ok(k + ' goes off', booms.length > 0, booms.length + ' blasts');
    ok(k + ' breaks blocks', broke > 0, broke);
    ok(
      k + ' ends cleanly',
      !live.length && !m.power && m.w != k,
      live.map((s) => s.type),
    );
    // the middle is where its biggest blast was
    const b = booms.reduce((a, q) => (q.r > a.r ? q : a), booms[0] || { p: [0, 0, 0], r: 0 });
    use(k, [b.p[0], G.world.ground(b.p[0], b.p[2], b.p[1] + 0.5), b.p[2]]);
    ok(k + ' hurts who stands in the middle', hits > 30, hits);
  }
  const m = fresh('match');
  G.save.data.streaksOff = all.filter((k) => k != 'meteor');
  ok('switched off ones are not offered', road.streaks().join() == 'meteor', road.streaks());
  let got = new Set();
  for (let i = 0; i < 8; i++) {
    G.local('crate', { i, p: [0, 0, 0], k: all[i % all.length] });
    m.power = null;
    G.local('take', { i, id: G.me });
    got.add(m.power);
  }
  ok('and never given', [...got].join() == 'meteor', [...got]);
  G.save.data.streaksOff = [];
  G.setScreen('locker');
  document.querySelector('[data-s=locker] [data-tab=gun]').click();
  const tiles = [...document.querySelectorAll('[data-streak]')];
  ok('one tile for each in the locker', tiles.length == all.length, tiles.length);
  for (const b of tiles) b.click();
  ok(
    'the last one cannot be switched off',
    tiles.filter((b) => b.getAttribute('aria-pressed') == 'true').length == 1 &&
      G.save.data.streaksOff.length == all.length - 1,
    G.save.data.streaksOff,
  );
  return [...T.out, ...[...T.errs].map((e) => 'FAIL  error ' + e)];
};

const main = async () => {
  let bad = 0;
  const say = (l) => {
    bad++;
    console.log(l);
  };
  if (want('rules'))
    await run({ url: '', w: 480, h: 270 }, async (p, errors) => {
      p.on('console', (m) => /^(pass|FAIL)/.test(m.text()) && console.log(m.text()));
      console.log('started');
      await p.evaluate(helpers);
      for (const l of await p.evaluate(alone)) say(l);
      for (const e of errors) say('FAIL  page: ' + e);
    });
  if (want('streaks'))
    await run({ url: '', w: 960, h: 540 }, async (p, errors) => {
      p.on('console', (m) => /^(pass|FAIL)/.test(m.text()) && console.log(m.text()));
      await p.evaluate(helpers);
      for (const l of await p.evaluate(streaks)) say(l);
      for (const e of errors) say('FAIL  page: ' + e);
    });
  if (want('look'))
    await run({ url: '', w: 1100, h: 620 }, async (p, errors) => {
      await p.evaluate(helpers);
      const shot = async (n, f) => {
        await p.evaluate(f);
        await p.evaluate(() => {
          T.step(0.5);
          G.gl.render(G.scene, G.cam);
        });
        await p.screenshot({ path: OUT + '/power-' + n + '.png' });
        console.log(OUT + '/power-' + n + '.png');
      };
      await shot('start', () => {
        T.fresh('practice');
      });
      await shot('stand', () => {
        const l = [...G.powers.items.values()].map((o) => o.p),
          a = l[0],
          b = l[6],
          m = l[3];
        G.player.teleport(
          G.V(m.x - 7 * Math.sign(m.x) * (a.x == b.x), 0, m.z + 7 * (a.z == b.z)),
          a.x == b.x ? (-Math.PI / 2) * Math.sign(m.x) : 0,
        );
      });
      await shot('near', () => {
        const m = G.powers.items.get(3).p;
        G.player.teleport(G.V(m.x - 3, 0, m.z + 2), -1);
      });
      // what others see, one for each kind, and the HUD with five at once
      await shot('players', () => {
        T.fresh('match');
        for (const o of G.powers.items.values()) o.at = 1e9;
        G.player.teleport(G.V(0, 0, 33), 0);
        ['shield', 'rage', 'speed', 'fuel', 'jump', 'ghost'].forEach((k, i) => {
          const f = T.foe('look' + i, i * 2.6 - 6.5, 0, 25);
          f.yaw = Math.PI;
          f.soak = 80;
          f.up = { [k]: G.time + 7 };
          if (k == 'speed') f.v.set(9, 0, 0);
        });
        const m = G.self();
        m.soak = 50;
        m.up = { speed: G.time + 9, jump: G.time + 3, shield: G.time + 9, fuel: G.time + 6, rage: G.time + 1.5 };
      });
      for (const e of errors) say('FAIL  page: ' + e);
    });
  process.exitCode = bad ? 1 : 0;
};
main();
