// Combat checks: node dev/test.combat.js [rules triggers duels zooms guns gunbots botduel levels match]. After guns or gunbots, pack letters
// or weapon names check only those: node dev/test.combat.js guns gunbots b. Steps the game by hand, so it is much faster than real time.
const run = require('./run.js');

// runs in the page. Stops the real loop and gives T: step, key, target, clear
const helpers = async (skip) => {
  const names = [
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
    'powerups',
  ].filter((n) => !skip.includes(n));
  const mods = {},
    I = G.input;
  for (const n of names) mods[n] = await import('/js/' + n + '.js');
  const KEYS = ['jump', 'slide', 'fire', 'alt', 'fling', 'use', 'power', 'reload', 'emote'];
  const T = (window.T = {
    errs: new Set(),
    out: [],
    ok(name, good, info = '') {
      T.out.push((good ? 'pass  ' : 'FAIL  ') + name + (info === '' ? '' : '  (' + info + ')'));
    },
    key(o) {
      for (const k of ['fwd', 'strafe', 'lookX', 'lookY']) I[k] = 0;
      for (const k of KEYS) I[k] = I[k + 'Hit'] = false;
      I.jet = false;
      Object.assign(I, o);
    },
    step(sec, each, without = []) {
      const dt = 1 / 60;
      for (let t = 0; t < sec - 1e-6; t += dt) {
        G.freeze = 1e9;
        G.dt = G.raw = dt;
        if (G.phase == 'play') G.time += dt;
        each?.(t);
        for (const n of names)
          if (!without.includes(n))
            try {
              mods[n].update?.(G, dt);
            } catch (e) {
              T.errs.add(n + ': ' + e.message);
            }
        for (const k of KEYS) I[k + 'Hit'] = false;
      }
    },
    fresh(mode = 'match') {
      T.key();
      G.start(mode);
      G.freeze = 1e9;
      G.goal = 1e9;
      G.chaos.pause = true;
      return G.self();
    },
    target(x, y, z) {
      const id = 't' + Math.random().toString(36).slice(2, 7);
      const p = {
        ...G.self(),
        id,
        name: 'Target',
        bot: true,
        owner: G.me,
        p: G.V(x, y, z),
        v: G.V(),
        st: {},
        ammo: {},
        load: ['minigun', 'rpg', 'shotgun'],
        power: null,
      };
      G.players.set(id, p);
      G.local('join', { id });
      p.alive = true;
      p.p.set(x, y, z);
      p.safe = 0;
      p.hp = 100;
      return p;
    },
    // a place with nothing in the way for 18 m along -z
    lane() {
      const o = G.V(),
        d = G.V(0, 0, -1);
      for (let x = -28; x < 29; x += 1)
        for (let z = 30; z > -12; z -= 2) {
          if (G.world.ground(x, z, 60) > 0.05) continue;
          if (
            [-0.9, 0, 0.9].every((a) => [0.4, 1.5, 2.8].every((y) => !G.world.ray(o.set(x + a, y, z + 2), d, 20))) &&
            [-1, 1].every((s) => !G.world.ray(o.set(x, 1, z), G.V(s, 0, 0), 1.5))
          )
            return [x, z];
        }
      return [20, 8];
    },
    chaos(k) {
      G.send('chaos', { k, at: G.time + 0.1, s: 1 });
    },
  });
  G.freeze = 1e9;
};

const rules = () => {
  const { ok, step, key, fresh, target, chaos } = T,
    V = G.V;
  const at = (x, y, z) => G.player.teleport(V(x, y, z), 0);
  const board = (kind) => {
    const v = G.vehicles.list.find((v) => v.kind == kind);
    at(v.p.x + 2.6, v.p.y, v.p.z);
    G.vehicles.enter(G.self());
    return v;
  };

  // lava always gives you a way out, and is gone in the next match
  let m = fresh(),
    top = 0;
  step(1.6);
  m.safe = 0;
  at(33, 0, 1);
  chaos('lava');
  step(3, () => {
    top = Math.max(top, m.p.y);
  });
  ok('lava throws you up and leaves you alive', top > 2 && m.alive, top.toFixed(1) + ' m, hp ' + Math.round(m.hp));
  m = fresh();
  ok('a new match starts without old chaos', !G.chaos.active && m.p.y < 20 && m.hp == 100);

  // drivers
  m = fresh();
  step(1.6);
  let v = board('buggy'),
    foe = target(v.p.x, 0, v.p.z + 9);
  ok('get in', !!G.vehicles.of(G.me));
  m.safe = 0;
  G.vehicles.hurt(v, 100, { by: foe.id, w: 'rpg' });
  ok('driver of a hit buggy is hurt a bit', m.hp < 80 && m.hp > 20, 'hp ' + Math.round(m.hp));
  G.rules.status(m, 'bubble', 2, foe);
  ok('no bubble on a driver', !(m.st.bubble > G.time));
  m.hp = 100;
  G.rules.hit(m, 100, { w: 'piano' });
  ok('a falling piano does not kill the driver', m.alive);

  // stuns leave a break of three seconds
  m = fresh();
  step(1.6);
  m.safe = 0;
  foe = target(30, 0, 30);
  const ice = () => {
    G.rules.status(m, 'ice', 1, foe);
    return m.st.ice > G.time;
  };
  const hit1 = ice();
  step(3.5, null, ['bots']);
  const soon = ice();
  step(0.8, null, ['bots']);
  ok('no second freeze for three seconds', hit1 && !soon && ice());

  // golden banana
  m = fresh();
  step(1.6);
  v = board('chopper');
  G.send('golden', { id: null, p: [v.p.x, v.p.y, v.p.z] });
  step(1);
  step(4, () => key({ jump: true }));
  ok('a helicopter cannot run off with the golden banana', G.rules.golden.holder != G.me && m.score == 0);

  // crates
  m = fresh();
  at(33, 0, 33);
  let oldest = 0;
  step(
    130,
    () => {
      m.hp = 100;
      for (const c of G.rules.crates.values()) oldest = Math.max(oldest, c.t);
    },
    ['monkes', 'fx', 'audio'],
  );
  ok('untaken crates go away', oldest > 40 && oldest < 52, 'oldest ' + oldest.toFixed(0) + ' s');

  // minigun minute gives back what you had
  m = fresh();
  m.w = 'rpg';
  m.ammo.minigun = 3;
  chaos('minigun');
  step(1);
  const during = m.w;
  step(16, () => {
    m.hp = 100;
  });
  ok('minigun minute hands it to you and takes it back', during == 'minigun' && m.w == 'rpg' && !G.chaos.active);

  // the end of a match stops everything
  m = fresh();
  chaos('lava');
  step(2);
  m.power = 'nuke';
  key({ fire: true });
  G.endsAt = G.time + 0.5;
  step(2, () => key({ fire: true }));
  ok('no chaos and no firing on the results', G.phase == 'results' && !G.chaos.active && !m.firing, G.phase);

  // dead and protected players take nothing
  m = fresh();
  foe = target(0, 0, 12);
  foe.safe = G.time + 5;
  G.rules.hit(foe, 50, { by: G.me, w: 'rpg' });
  const safe = foe.hp;
  foe.safe = 0;
  G.rules.hit(foe, 999, { by: G.me, w: 'rpg' });
  const once = m.score;
  G.rules.hit(foe, 999, { by: G.me, w: 'rpg' });
  ok('protected players are not hurt', safe == 100, 'hp ' + safe);
  ok('one splat scores once', once > 0 && m.score == once, once + ' then ' + m.score);

  // things do not pile up
  const count = () => {
    let n = 0;
    G.scene.traverse(() => n++);
    return n;
  };
  for (let i = 0; i < 4; i++) {
    fresh(i % 2 ? 'practice' : 'match');
    step(0.5);
  }
  const a = count();
  for (let i = 0; i < 10; i++) {
    fresh(i % 2 ? 'practice' : 'match');
    step(0.5);
  }
  const b = count();
  ok('ten restarts leave nothing behind', b <= a + 5, a + ' then ' + b);
};

// holding the trigger, and a trigger that flickers
const triggers = () => {
  const { ok, step, key, fresh } = T,
    list = G.weapons.defs,
    kick = G.weapons.view.kick;
  const without = ['chaos', 'rules', 'monkes', 'fx', 'audio', 'vehicles'];
  const shots = (w, sec, held) => {
    const m = fresh();
    G.player.teleport(G.V(20, 0, 8), 1.25);
    m.w = w;
    step(0.4, null, without);
    let n = 0,
      i = 0;
    G.weapons.view.kick = function (...a) {
      n++;
      return kick.apply(this, a);
    };
    step(
      sec,
      () => {
        key({ fire: held(i++) });
        m.hp = 100;
        m.power = list[w].power ? w : null;
      },
      without,
    );
    G.weapons.view.kick = kick;
    return n;
  };
  for (const w in list) {
    const D = list[w];
    ok(w + ' has range and speed', D.range > 0 && D.speed > 0);
    if (D.power) {
      ok(w + ' fires while held', shots(w, 2, () => true) > 0);
      continue;
    }
    const rate = D.clip ? D.clip / (D.clip * D.cd + D.rel + D.cd * 0.6) : 1 / D.cd;
    // the boomerang has to come back first, the boombox waits for the beat
    // a charged one shoots when it is full, and light shots only when let go
    if (D.charge) {
      ok(w + ' charges and lets go', shots(w, 8, () => true) > 1 && shots(w, 8, (i) => i % 3 == 0) > 1);
      continue;
    }
    const want = rate * 8 * (w == 'boomerang' ? 0.25 : w == 'boombox' ? 0.6 : D.melee ? 0.7 : 0.8);
    const held = shots(w, 8, () => true),
      flick = shots(w, 8, (i) => i % 3 == 0);
    ok(
      w + ' keeps shooting',
      held >= want && flick >= want * 0.8,
      'held ' + held + ', flicker ' + flick + ', wanted ' + want.toFixed(0),
    );
  }
  ok('a tap fires the minigun', shots('minigun', 1, (i) => i < 3) > 0);
};

// one against one, with the other side as a target that the test moves about
const duels = async () => {
  const { ok, step, key, target } = T,
    ends = [],
    rounds = [];
  G.on('duelend', (d) => ends.push(d));
  G.on('duelround', (d) => rounds.push(d));
  const without = ['fx', 'audio', 'monkes'],
    go = (s) => step(s, null, without);
  const until = (f, most) => {
    for (let t = 0; t < most && !f(); t += 0.1) go(0.1);
    return !!f();
  };
  // the map has to load first, on a busy computer that takes a while
  const again = async () => {
    for (let i = 0; i < 100 && G.phase == 'results'; i++) await new Promise((r) => setTimeout(r, 100));
  };
  let D, me, he;
  const begin = () => {
    T.key();
    ends.length = rounds.length = 0;
    for (const p of [...G.players.values()])
      if (p.id != G.me) {
        G.local('gone', { id: p.id });
        G.players.delete(p.id);
      }
    G.start('duel');
    G.freeze = 1e9;
    for (const p of [...G.players.values()])
      if (p.id != G.me) {
        G.local('gone', { id: p.id });
        G.players.delete(p.id);
      }
    he = target(0, 0, 0);
    me = G.self();
    D = G.rules.duel;
  };
  const fight = () => until(() => D.phase == 'fight', 8);
  const kill = (p, by) => G.rules.hit(p, 200, { by, w: 'rpg' });
  const save = G.save.data,
    before = { wins: save.wins, splats: save.splats, matches: save.matches };

  begin();
  until(() => D.phase == 'ready', 3);
  const spot = me.p.clone(),
    gap = me.p.distanceTo(he.p);
  ok('a round starts with both at their ends', D.phase == 'ready' && gap > 15, gap.toFixed(0) + ' m apart');
  ok(
    'both have the same three weapons',
    D.load.length == 3 && me.load.join() == D.load.join() && he.load.join() == D.load.join(),
    D.load.join(', '),
  );
  let shots = 0;
  const shot = (d) => {
    if (d.id == G.me) shots++;
  };
  G.on('shot', shot);
  step(1, () => key({ fwd: 1, jump: true, fire: true }), without);
  key();
  ok(
    'nobody moves or shoots before Go',
    me.p.distanceTo(spot) < 0.3 && !shots,
    me.p.distanceTo(spot).toFixed(2) + ' m',
  );
  kill(he, me.id);
  ok('nor gets hurt', he.hp == 100);
  fight();
  G.rules.hit(me, 30, { by: he.id, w: 'rpg' });
  go(8);
  ok('health does not come back in a round', Math.round(me.hp) == 70, 'hp ' + me.hp);
  for (let i = 0; i < 5; i++) {
    if (!fight()) break;
    kill(he, me.id);
    until(() => D.phase != 'fight', 2);
  }
  ok(
    'each round ends with a splat',
    ends.length == 5 && ends.every((e) => e.why == 'splat' && e.win == G.me),
    ends.map((e) => e.why).join(),
  );
  ok('the loadout changes', new Set(rounds.map((r) => r.seed)).size == 5);
  until(() => G.phase == 'results', 5);
  ok('five rounds win the duel', G.phase == 'results' && G.rules.results.won && G.rules.results.ranks[0].rounds == 5);
  go(1);
  ok(
    'it counts once',
    save.wins == before.wins + 1 && save.splats == before.splats + 5 && save.matches == before.matches + 1,
    save.wins - before.wins + ' win, ' + (save.splats - before.splats) + ' splats',
  );
  G.rules.rematch();
  await again();
  D = G.rules.duel;
  ok('a rematch starts from nothing', G.phase == 'play' && D.n == 0 && !Object.values(D.wins).some((x) => x));

  // time out, draws, the coin
  begin();
  fight();
  G.rules.hit(he, 20, { by: me.id, w: 'rpg' });
  until(() => D.phase == 'end', 80);
  ok('time out goes to the one who did more damage', ends[0]?.why == 'time' && ends[0].win == G.me);
  let n = D.n;
  fight();
  kill(he, me.id);
  G.rules.hit(me, 200, { by: he.id, w: 'rpg' });
  until(() => D.phase == 'end', 3);
  ok('both splatted is a draw', ends[1]?.why == 'draw' && ends[1].win === null && D.wins[G.me] == 1);
  n = D.n;
  const W = G.world,
    whole = W.state(),
    breakIt = () => {
      W.blast(G.V(0, 1, 0), 6, 1);
      W.blast(G.V(6, 1, 6), 4, 2);
      return W.state() != whole;
    };
  const broke = breakIt(),
    numbers = [],
    build = W.rebuild;
  W.rebuild = (k) => {
    numbers.push(k);
    return build(k);
  };
  fight();
  ok('broken cover is whole again in the next round', broke && W.state() == whole && numbers.length == 1);
  ok('a draw plays the round again', D.n == n && me.alive && he.alive && me.hp == 100);
  until(() => D.phase == 'end', 80);
  fight();
  until(() => D.phase == 'end', 80);
  ok('every rebuild has its own number, replays too', numbers.length == 2 && numbers[0] != numbers[1], numbers.join());
  ok(
    'the third draw is a coin',
    ends[2]?.why == 'draw' && ends[3]?.why == 'coin' && ends[3].win != null,
    ends.map((e) => e.why).join(),
  );

  // old and doubled messages
  const w = JSON.stringify(D.wins);
  G.local('duelend', ends[3]);
  G.local('duelround', rounds[0]);
  ok('old messages do nothing', JSON.stringify(D.wins) == w && D.phase == 'end');
  fight();
  breakIt();
  const holes = W.state(),
    was = G.rules.snapshot();
  G.isHost = false;
  go(2);
  G.rules.restore(was);
  G.isHost = true;
  ok(
    'score and round survive a new host',
    JSON.stringify(D.wins) == w && D.phase == 'fight' && D.n == was.duel.n && me.alive,
  );
  // somebody new with only the snapshot
  const score = D.wins[G.me];
  G.rules.duel.n || 0;
  G.isHost = false;
  G.start('duel');
  G.players.set(he.id, he);
  G.local('join', { id: he.id });
  D = G.rules.duel;
  G.time = was.time;
  numbers.length = 0;
  W.setState(holes);
  G.rules.restore(JSON.parse(JSON.stringify(was)));
  G.isHost = true;
  ok(
    'coming back late gets the same duel',
    D.n == was.duel.n && D.wins[G.me] == score && G.self().load.join() == D.load.join(),
  );

  ok('and the same holes', W.state() == holes && numbers[0] == was.duel.turn);
  W.rebuild = build;

  // a host that lies about the damage and then leaves the judging to me
  begin();
  fight();
  G.rules.hit(he, 20, { by: me.id, w: 'rpg' });
  go(0.2);
  const lie = (phase, keep) => {
    const s = JSON.parse(JSON.stringify(G.rules.snapshot())),
      dmg = { [he.id]: 5000, [me.id]: 0 };
    Object.assign(s.duel, { dmg, total: dmg, phase, win: null, keep: keep && { t: 30, hp: {}, dmg } });
    G.isHost = false;
    G.rules.restore(s);
    G.isHost = true;
  };
  const seen = () => Math.round(D.dmg[me.id]) == 20 && !D.dmg[he.id];
  lie('fight');
  const first = seen();
  lie('end', true);
  until(() => D.phase == 'ready', 4);
  ok(
    'forged damage does not replace what I saw',
    first && seen() && D.phase == 'ready',
    JSON.stringify(Object.values(D.dmg)),
  );
  until(() => D.phase == 'end', 80);
  ok('so the round still goes to the right one', ends.at(-1)?.why == 'time' && ends.at(-1).win == me.id);
  // a fresh page knows nothing and takes the host's, within reason
  begin();
  fight();
  const far = JSON.parse(JSON.stringify(G.rules.snapshot()));
  Object.assign(far.duel, { n: 3, seed: 77, dmg: { [he.id]: 1e9, [me.id]: -5 } });
  G.isHost = false;
  G.rules.restore(far);
  G.isHost = true;
  ok('a fresh page takes sane numbers from the host', D.n == 3 && D.dmg[he.id] == 200 && D.dmg[me.id] === 0);

  // a broken line. Here only the flag of js/net.js, the snapshot is what a player who is back gets first
  let broken = false;
  Object.defineProperty(G.net, 'waiting', { get: () => broken, configurable: true });
  const back = () => {
    broken = false;
    go(0.2);
    const held = D.phase == 'end';
    G.rules.snapshot();
    go(0.1);
    return held;
  };
  const old = () => {
    for (const k in D.sore) D.sore[k] -= 3;
  };
  begin();
  fight();
  G.rules.hit(he, 30, { by: me.id, w: 'rpg' });
  old();
  const t0 = D.t;
  broken = true;
  go(0.1);
  const hp = he.hp;
  G.rules.hit(he, 50, { by: me.id, w: 'rpg' });
  go(8);
  ok(
    'a broken line pauses the round',
    D.phase == 'end' && D.win === null && D.away == he.id && D.waitT > 7 && Math.abs(D.t - t0) < 0.2 && !ends.length,
  );
  ok('and nobody gets hurt', he.hp == hp);
  const told = back();
  ok('the round starts again once they know the score', told && D.phase == 'ready' && D.n == 1 && rounds.length == 2);
  ok('with the same health and damage', he.hp == 70 && me.hp == 100 && Math.round(D.dmg[me.id]) == 30, he.hp + ' hp');
  fight();
  ok('and the same time', Math.abs(D.t - t0) < 0.3, t0.toFixed(1) + ' then ' + D.t.toFixed(1));
  he.hp = 100;
  broken = true;
  go(1);
  back();
  go(0.1);
  ok('saying you are healthy again does not help', D.phase == 'ready' && he.hp == 70, he.hp + ' hp');
  fight();
  broken = true;
  go(1);
  ok('the third time costs the round', D.wins[me.id] == 1 && ends.length == 1);
  go(5);
  ok('and the next one waits', D.n == 1 && D.phase == 'end');
  back();
  ok('then goes on', D.n == 2 && D.phase == 'ready' && he.hp == 100 && D.len == 75 && !D.dmg[me.id]);
  begin();
  until(() => D.phase == 'ready', 3);
  broken = true;
  go(1);
  ok('a line can break before Go too', D.phase == 'end' && D.pauses[he.id] == 1);
  back();
  ok('which costs no time', D.phase == 'ready' && D.len == 75);
  begin();
  fight();
  G.rules.hit(he, 30, { by: me.id, w: 'rpg' });
  go(50);
  old();
  broken = true;
  go(1);
  back();
  fight();
  until(() => D.phase == 'end', 30);
  ok('the clock runs out after what was left', ends[0]?.why == 'time' && ends[0].win == me.id);
  begin();
  fight();
  G.rules.hit(he, 30, { by: me.id, w: 'rpg' });
  go(1);
  broken = true;
  go(0.1);
  ok('dropping out right after a hit loses the round', D.wins[me.id] == 1 && ends[0]?.win == me.id && !D.pauses[he.id]);
  back();
  begin();
  fight();
  kill(he, me.id);
  broken = true;
  go(1);
  ok('so does dropping out after a splat', ends.length == 1 && ends[0].win == me.id);
  back();
  begin();
  fight();
  broken = true;
  go(1);
  G.local('gone', { id: he.id });
  G.players.delete(he.id);
  broken = false;
  until(() => G.phase == 'results', 6);
  ok('not coming back loses the duel', D.why == 'left' && G.rules.results.won);
  Object.defineProperty(G.net, 'waiting', { get: () => false, configurable: true });

  // the other one leaves
  begin();
  fight();
  const wins = save.wins;
  G.local('gone', { id: he.id });
  G.players.delete(he.id);
  G.online = true;
  D.net = true;
  until(() => G.phase == 'results', 6);
  ok(
    'when the other one leaves you win',
    G.phase == 'results' && D.why == 'left' && save.wins == wins + 1 && G.rules.results.ranks.length == 2,
  );
  G.rules.rematch();
  await again();
  go(3);
  ok('then it waits for somebody new', G.phase == 'play' && G.rules.duel.phase == 'wait');
  G.online = false;

  // nothing of it stays
  me = T.fresh();
  step(4, null, without);
  ok(
    'the next match is a normal one',
    !G.rules.duel && G.vehicles.list.length > 0 && me.load.join() == save.load.join() && me.alive,
  );
};

// zoom: only on a steady hand, and it tightens the spread
const zooms = () => {
  const { ok, step, key, fresh } = T,
    without = ['chaos', 'rules', 'monkes', 'audio', 'vehicles'];
  let m = fresh();
  step(0.5, null, without);
  G.player.teleport(G.V(20, 0, 8), 1.25);
  for (const w in G.weapons.defs) if (!(G.weapons.defs[w].zoom?.fov > 1)) ok(w + ' can zoom', false);
  m.w = 'minigun';
  step(1, () => key({ alt: true }), without);
  ok('holding aim zooms', G.player.zoom == 1);
  m.ammo.minigun = 5;
  G.weapons.reload(m);
  step(0.2, () => key({ alt: true }), without);
  ok('a reload ends it', G.player.zoom == 0);
  step(1.5, () => key({ alt: true }), without);
  step(0.3, (t) => key({ alt: true, fwd: 1, slide: true, slideHit: t == 0 }), without);
  ok('a slide ends it', m.move != 'slide' || G.player.zoom == 0, m.move);
  key();
  step(1, null, without);
  const up = (y = 0) => {
    key();
    m.w = 'minigun';
    m.v.set(0, 0, 0);
    G.player.teleport(G.V(20, y, 8), 1.25);
    step(0.8, () => key({ alt: true }), without);
    return G.player.zoom == 1;
  };
  let was = up(),
    flung = 0;
  m.pitch = -1.2;
  step(0.1, (t) => key({ alt: true, fling: t == 0, flingHit: t == 0 }), without);
  flung = m.v.length();
  ok('a fling ends it', was && flung > 10 && G.player.zoom == 0, flung.toFixed(0) + ' m/s');
  m.pitch = 0;
  was = up();
  G.player.teleport(G.V(20, 9, 8), 1.25);
  step(0.1, () => key({ alt: true }), without);
  let slam = 0,
    left = 1;
  step(
    0.3,
    (t) => {
      key({ alt: true, slide: true, slideHit: t == 0 });
      if (m.move == 'slam') {
        slam++;
        left = G.player.zoom;
      }
    },
    without,
  );
  ok('a slam ends it', was && slam > 2 && left == 0, slam + ' frames');
  was = up();
  const car = G.vehicles.list.find((v) => v.kind == 'buggy'),
    home = m.p.clone();
  G.player.teleport(G.V(car.p.x + 2.6, car.p.y, car.p.z), 0);
  G.vehicles.enter(m);
  step(0.2, () => key({ alt: true }), without);
  ok('riding ends it', was && !!G.vehicles.of(G.me) && G.player.zoom == 0);
  key();
  G.vehicles.exit(m);
  m.p.copy(home);
  step(0.5, null, without);
  was = up();
  m.safe = 0;
  G.rules.hit(m, 999, { w: 'rpg' });
  step(0.1, () => key({ alt: true }), without);
  ok('death ends it', was && !m.alive && G.player.zoom == 0);
  T.fresh();
  m = G.self();
  step(0.5, null, without);
  G.player.teleport(G.V(20, 0, 8), 1.25);
  // how far apart the pellets land
  const wide = (zoom) => {
    m.w = 'shotgun';
    m.ammo = {};
    step(1, () => key({ alt: zoom }), without);
    let sum = 0,
      n = 0;
    const old = G.fx.tracer,
      from = G.V(),
      look = G.V();
    G.fx.tracer = (a, b) => {
      from.copy(m.p).y += m.eye;
      look.copy(b).sub(from).normalize();
      sum += look.angleTo(G.cam.getWorldDirection(G.V()));
      n++;
    };
    for (let i = 0; i < 6; i++) {
      G.player.view.recoil = 0;
      step(0.6, (t) => key({ alt: zoom, fire: t == 0 }), without);
      m.ammo = {};
    }
    G.fx.tracer = old;
    return sum / n;
  };
  const a = wide(false),
    b = wide(true);
  ok('zoom tightens the spread', b < a * 0.8, a.toFixed(3) + ' then ' + b.toFixed(3));
  key();
  G.leave();
  step(0.2, null, without);
  ok('no zoom in the menu', !G.player.zoom);
};

// every weapon of the packs in js/guns. only = pack letters or weapon names, empty = all
const pickGuns = async (only) => {
  const { MORE } = await import('/js/guns/index.js'),
    { GUNS } = await import('/js/core.js'),
    names = {};
  for (const p of 'abcdefghij') names[p] = Object.keys((await import(`/js/guns/${p}.names.js`)).default);
  // streak items are checked in test.power.js streaks
  return Object.keys(MORE)
    .filter((w) => GUNS.includes(w))
    .filter((w) => !only.length || only.some((o) => o == w || names[o]?.includes(w)));
};
const guns = async (only) => {
  const { ok, step, key, fresh, target } = T,
    V = G.V,
    { WEAPONS, GUNS } = await import('/js/core.js'),
    { MORE } = await import('/js/guns/index.js');
  const { Guard } = await import('/js/net/guard.js'),
    list = await pickGuns(only),
    D_ = G.weapons.defs,
    without = ['chaos', 'rules', 'monkes', 'audio', 'vehicles'];
  ok(
    'old weapons keep their places',
    GUNS.slice(0, 15).join() ==
      'minigun,rpg,shotgun,sniper,glove,boomerang,jam,bees,flame,freeze,toaster,bubble,plunger,boombox,disco',
  );
  ok(
    'every weapon has a name, a rank and numbers',
    Object.keys(MORE).every((w) => WEAPONS[w]?.n && WEAPONS[w].rank >= 1 && WEAPONS[w].rank <= 100) &&
      Object.keys(WEAPONS)
        .slice(18)
        .every((w) => MORE[w]),
    list.length + ' weapons',
  );
  let log = [],
    spot = null;
  for (const t of ['shot', 'hit', 'boom', 'status'])
    G.on(t, (d) => {
      if (d.id == G.me || d.by == G.me) log.push([G.time, t, JSON.parse(JSON.stringify(d))]);
    });
  // stand before somebody and hold the trigger. Gives back when they went down, in seconds from the first shot
  const scene = (w, far, head) => {
    for (const p of [...G.players.values()])
      if (p.id != G.me) {
        G.local('gone', { id: p.id });
        G.players.delete(p.id);
      }
    const m = fresh(),
      [x, z] = (spot ||= T.lane());
    G.player.teleport(V(x, 0, z), 0);
    m.w = w;
    m.load = [w, 'rpg', 'minigun'];
    const q = target(x, 0, z - far);
    m.pitch = Math.atan2((head ? 2.35 : 1.45) - 2.3, far);
    step(0.6, null, without);
    m.ammo = {};
    log = [];
    return [m, q];
  };
  const hold = (m, q, sec, each, home = m.p.clone(), there = q.p.clone()) =>
    step(
      sec,
      (t) => {
        key({ fire: each ? each(t) : true });
        m.hp = 100;
        m.p.copy(home);
        m.v.set(0, 0, 0);
        m.safe = 0;
        q.p.copy(there);
        q.v.set(0, 0, 0);
        q.st = {};
        m.st = {};
        q.hp = q.maxHp = 1e6;
        q.alive = true;
        G.player.view.recoil = 0;
      },
      ['chaos', 'monkes', 'audio', 'vehicles'],
    );
  for (const w of list) {
    const D = D_[w],
      power = WEAPONS[w].power,
      far = Math.min(Math.max(D.range * 0.35, 2.4), 9),
      miss = [];
    if (!G.assets.grips[w] && !D.look.held && !(D.look.l && D.look.r)) miss.push('no grips');
    for (let i = 0; i < 80 && !G.assets.has(w); i++) {
      G.assets.want(w);
      await new Promise((r) => setTimeout(r, 50));
    }
    if (!G.assets.has(w)) miss.push('no mesh');
    if (!(D.hit > 0) || !(D.range > 0)) miss.push('hit or range missing');
    ok(w + ' is complete', !miss.length, miss.join(', '));
    if (power) continue;
    // honest play, kept to replay through the guard
    let [m, q] = scene(w, far),
      down = 0,
      first = 0;
    hold(m, q, 6);
    const body = log,
      hits = body.filter((e) => e[1] == 'hit' && e[2].to == q.id),
      shots = body.filter((e) => e[1] == 'shot');
    first = shots[0]?.[0] ?? 0;
    let sum = 0;
    for (const e of hits) if (!down && (sum += e[2].dmg) >= 100) down = e[0] - first + 0.001;
    // tools: they fetch, swap, hold, steer or fool instead
    if (['decoy', 'monkey', 'swapper', 'magnetmine', 'duck', 'trampo'].includes(w)) {
      ok(w + ' goes off', shots.length > 0);
      continue;
    }
    ok(
      w + ' splats in good time',
      shots.length > 1 &&
        ((down >= (D.rel > 4 ? 0.15 : D.fast ? 0.3 : 0.75) && down < 5) || (!!D.gentle && hits.length > 0)),
      'after ' +
        down.toFixed(2) +
        ' s, ' +
        shots.length +
        ' shots, ' +
        hits.length +
        ' hits, ' +
        Math.round(sum) +
        ' damage in 6 s at ' +
        far.toFixed(1) +
        ' m',
    );
    if (D.clip) {
      const reloaded = () => {
        m.ammo[w] = 0;
        let t = 0;
        for (; t < D.rel + 3 && !(m.ammo[w] > 0); t += 0.1) (hold(m, q, 0.1, (t) => false), G.weapons.reload(m));
        return m.ammo[w] == D.clip;
      };
      ok(w + ' reloads', reloaded());
    }
    [m, q] = scene(w, far, true);
    hold(m, q, 4);
    const all = body
        .concat(log)
        .filter((e) => (e[1] == 'hit' && e[2].to == q.id) || (e[1] == 'hit' && e[2].to != G.me)),
      most = Math.max(0, ...all.map((e) => e[2].dmg)),
      push = Math.max(0, ...all.map((e) => (Array.isArray(e[2].k) ? Math.hypot(...e[2].k) : Math.abs(e[2].k || 0))));
    ok(
      w + ' does what it says',
      (most <= D.hit + 0.05 || (w == 'upgun' && most <= 40)) /* the landing hurts more */ && push <= D.most,
      'at most ' + most.toFixed(1) + ' of ' + D.hit + ', push ' + push.toFixed(1) + ' of ' + D.most,
    );
    // the same events over a line that stutters, then a cheat who sends every shot's harm twice
    const real = performance.now,
      run = (events, twice) => {
        const g = new Guard(),
          bad = [];
        let at = 0,
          last = 0;
        const t0 = events[0]?.[0] || 0;
        const slotOf = (e) => Math.ceil((e[0] - t0) * 10);
        events = [...events].sort((a, b) => slotOf(a) - slotOf(b) || (a[1] != 'shot') - (b[1] != 'shot'));
        const ids = new Set(events.flatMap((e) => [e[2].to, e[2].id, e[2].by])),
          had = [];
        for (const i of ids)
          if (i && !G.players.has(i)) {
            had.push(i);
            G.players.set(i, { ...q, id: i });
          }
        for (const [t, k, d] of events) {
          // packets ten times a second, each up to a quarter second late, never out of order
          const slot = Math.ceil((t - t0) * 10);
          if (slot > at) {
            at = slot;
            last = Math.max(last, slot * 0.1 + ((slot * 7919) % 100) / 400);
          }
          performance.now = () => 5e6 + last * 1000;
          for (let n = 0; n < (twice && k == 'hit' ? 2 : 1); n++) {
            const r = g.event(k, { ...d }, G.me, false);
            if (r === false || r === 'bad') bad.push(k + ' ' + r);
          }
        }
        performance.now = real;
        for (const i of had) G.players.delete(i);
        return bad;
      };
    const fine = run(body),
      cheat = run(
        body.map((e) => (e[1] == 'hit' ? [e[0], 'hit', { ...e[2], dmg: D.most }] : e)),
        true,
      );
    ok(
      w + ' passes the guard, a cheat does not',
      !fine.length && cheat.length > 0,
      fine.length + ' of ' + body.length + ' refused, cheating ' + cheat.length + (fine[0] ? ', ' + fine[0] : ''),
    );
    // what the others see: the same things flying the same way
    [m, q] = scene(w, far + 6);
    const kinds = (s) =>
      G.weapons.list
        .filter(s)
        .map((s) => [s.type, ...s.d.toArray().map((x) => x.toFixed(2)), s.seed].join())
        .sort()
        .join(' ');
    const same = (a, b) => {
      a = a.split(/[ ,]/);
      b = b.split(/[ ,]/);
      return a.length == b.length && a.every((x, i) => x == b[i] || Math.abs(x - b[i]) < 0.03);
    };
    let mine = '',
      say = null;
    hold(m, q, D.charge ? D.charge.full + 1.5 : 1, (t) => {
      if (!say && log.some((e) => e[1] == 'shot')) {
        say = log.find((e) => e[1] == 'shot')[2];
        mine = kinds((s) => s.by == G.me);
      }
      return !say;
    });
    const o = target(spot[0], 0, spot[1]);
    o.owner = 'x';
    o.w = w;
    o.yaw = 0;
    G.weapons.clear();
    let seen = 0;
    const fx = {};
    for (const k in G.fx)
      if (typeof G.fx[k] == 'function') {
        fx[k] = G.fx[k];
        G.fx[k] = (...a) => {
          seen++;
          return fx[k].apply(G.fx, a);
        };
      }
    if (say) {
      const s = { ...say, id: o.id };
      G.local('shot', s, 'x');
    }
    const theirs = kinds((s) => s.by == o.id);
    Object.assign(G.fx, fx);
    step(1, null, without);
    ok(
      w + ' looks the same to others',
      !!say &&
        (seen > 0 || theirs != '') &&
        mine.split(' ').length == theirs.split(' ').length &&
        (D.batch || same(mine, theirs)),
      mine != theirs
        ? 'mine ' + mine.slice(0, 160) + ' theirs ' + theirs.slice(0, 160)
        : theirs
          ? theirs.slice(0, 50)
          : seen + ' effects',
    );
  }
  T.key();
};
// bots with each of them, me in the open
const gunbots = async (only) => {
  const { ok, step, fresh } = T,
    list = await pickGuns(only),
    { MORE, specials } = await import('/js/guns/index.js');
  let m = fresh();
  const [x, z] = T.lane();
  const names = new Set();
  for (let i = 0; i < 12; i++) {
    fresh();
    G.bots.fill(7);
    const s = specials();
    for (const p of G.players.values())
      if (p.bot) for (const k of p.load) if (MORE[k] && !s.includes(k) && k != 'nukelauncher') names.add(k);
  } // a far one of them may carry that
  ok('bots share a few new weapons', !names.size && specials().length <= 5, [...names].join());
  for (const w of list) {
    if (MORE[w].bot.no) continue;
    m = fresh();
    G.bots.fill(1);
    step(0.3);
    const b = [...G.players.values()].find((p) => p.bot && !p.dummy);
    let shots = 0,
      hurt = 0;
    G.on('shot', (d) => {
      if (d.id == b.id && d.w == w) shots++;
    });
    G.on('hurt', (d) => {
      if (d.by == b.id && d.w == w) hurt += d.dmg;
    });
    let far = Math.max(Math.min(MORE[w].range * 0.4, 10), (MORE[w].bot.min || -3) + 3);
    if (G.world.solid(x, 1, z - far)) far = (MORE[w].bot.min || 7) + 0.5; // not inside a wall
    G.player.teleport(G.V(x, 0, z), 0);
    for (let n = 0; n < 4 && !hurt; n++)
      step(
        7,
        () => {
          m.p.set(x, 0, z);
          b.p.set(x, 0, z - far);
          m.v.set(0, 0, 0);
          b.v.set(0, 0, 0);
          m.hp = b.hp = 100;
          m.safe = 0;
          m.alive = b.alive = true;
          m.st = {};
          b.w = w;
          b.load = [w];
          b.power = null;
        },
        ['fx', 'audio', 'monkes', 'chaos'],
      );
    ok('bots can use ' + w, shots > 0 && hurt > 0, shots + ' shots, ' + Math.round(hurt) + ' damage');
  }
};

// a duel against the real bot
const botDuel = () => {
  const { ok, step } = T,
    bad = new Set();
  let t = 0;
  T.key();
  G.start('duel');
  // I stand still, so the bot should win
  for (; G.phase == 'play' && t < 420; t += 2)
    step(
      2,
      () => {
        for (const p of G.players.values()) if (!isFinite(p.p.x + p.p.y + p.p.z + p.hp)) bad.add('NaN ' + p.name);
      },
      ['fx', 'audio', 'monkes'],
    );
  const r = G.rules.results?.ranks || [];
  ok(
    'a duel with a bot ends with five wins',
    G.phase == 'results' && r[0]?.rounds == 5 && r.length == 2 && !bad.size,
    r.map((x) => x.rounds).join(' to ') + ' in ' + t + ' s',
  );
  ok(
    'no chaos, cars, crates or gold in it',
    !G.vehicles.list.length && !G.rules.crates.size && G.rules.golden.state == 'off' && !G.chaos.active,
  );
};

// the same bot at each level, held in place, against somebody who stands still on the city
const levels = () => {
  const { ok, step, target } = T,
    V = G.V,
    set = G.save.data.set,
    was = set.bots,
    got = {},
    without = ['chaos', 'vehicles', 'monkes', 'fx', 'audio', 'powerups'];
  // hard first: the bots of a match slowly get better while it runs, which then counts against it
  for (const lv of ['hard', 'medium', 'easy']) {
    set.bots = lv;
    got[lv] = 0;
    for (const far of [9, 12, 15]) {
      T.key();
      G.start('match', { map: 'city' });
      G.freeze = 1e9;
      G.goal = 1e9;
      G.chaos.pause = true;
      for (const id of [...G.players.keys()])
        if (id != G.me) {
          G.local('gone', { id });
          G.players.delete(id);
        }
      const me = G.self(),
        [x, z] = T.lane(),
        here = V(x, 0, z),
        there = V(x, 0, z - far);
      step(1.6, null, without);
      G.player.teleport(here, 0);
      const q = target(x, 0, z - far);
      Object.assign(q, { name: 'Big Banana', load: ['minigun'], w: 'minigun', yaw: Math.PI });
      me.hp = me.maxHp = 1000;
      step(
        8,
        () => {
          got[lv] += Math.max(0, 1000 - me.hp);
          me.hp = 1000;
          me.safe = 0;
          me.p.copy(here);
          me.v.set(0, 0, 0);
          q.p.copy(there);
          q.v.set(0, 0, 0);
          const b = G.bots.brain(q.id);
          if (b) b.bias = 0;
        },
        without,
      );
      me.hp = me.maxHp = 100;
    }
  }
  set.bots = was;
  const info = ['easy', 'medium', 'hard'].map((k) => k + ' ' + Math.round(got[k])).join(', ');
  ok('a hard bot clearly beats an easy one', got.hard > got.easy * 2 && got.hard > 100, info);
  ok('and medium is in between', got.medium > got.easy && got.medium < got.hard, info);
};

// a whole match of bots
const match = () => {
  const { ok, step, fresh } = T,
    bad = new Set(),
    kinds = ['piano', 'moon', 'king', 'lava', 'nuke', 'meteor', 'disco', 'ice', 'tiny', 'banana', 'minigun'];
  fresh();
  let next = 1,
    splats = 0;
  G.on('died', () => splats++);
  step(
    110,
    (t) => {
      if (t > next && kinds.length) {
        next += 9.5;
        G.chaos.stop();
        T.chaos(kinds.shift());
      }
      for (const p of G.players.values()) {
        if (!isFinite(p.p.x + p.p.y + p.p.z + p.v.x + p.v.y + p.v.z + p.hp + p.score)) bad.add('NaN ' + p.name);
        if (p.alive && p.p.y < -6) bad.add(p.name + ' fell out');
        if (!p.alive) {
          p.deadFor = (p.deadFor || 0) + 1 / 60;
          if (p.deadFor > 8) bad.add(p.name + ' never came back');
        } else p.deadFor = 0;
      }
      for (const v of G.vehicles.list) if (!isFinite(v.p.x + v.p.y + v.p.z)) bad.add('NaN ' + v.kind);
    },
    ['fx', 'audio'],
  );
  // the host leaves for a while and the job comes back
  G.isHost = false;
  step(4);
  G.isHost = true;
  step(6);
  ok(
    'the host job can move',
    G.vehicles.list.every((v) => isFinite(v.p.x + v.p.y + v.p.z)) &&
      (G.phase != 'play' || G.rules.golden.state !== undefined),
  );
  const total = [...G.players.values()].reduce((a, p) => a + p.score, 0);
  ok('bots play through every event', !bad.size && total > 20, [...bad].join(', ') || 'score ' + total);
};

run({ url: '?mode=match&skip=bots,ui', w: 480, h: 270 }, async (page, errors, { context, base }) => {
  const args = process.argv.slice(2),
    ALL = ['rules', 'triggers', 'duels', 'zooms', 'guns', 'gunbots', 'botduel', 'levels', 'match'],
    want = args.filter((a) => ALL.includes(a)),
    only = args.filter((a) => !ALL.includes(a));
  const part = async (p, name, f) => {
    if (want.length && !want.includes(name)) return;
    const out = await p.evaluate(
      `(async () => { T.out = []; const pickGuns = ${pickGuns}; await (${f})(${JSON.stringify(only)}); T.ok('no script errors', !T.errs.size, [...T.errs].join(', ')); return T.out; })()`,
    );
    console.log(out.join('\n'));
    if (out.some((l) => l.startsWith('FAIL'))) process.exitCode = 1;
  };
  await page.evaluate(helpers, ['bots']);
  await part(page, 'rules', rules);
  await part(page, 'triggers', triggers);
  await part(page, 'duels', duels);
  await part(page, 'zooms', zooms);
  await part(page, 'guns', guns);
  await page.close();
  const p2 = await context.newPage();
  p2.on('pageerror', (e) => errors.push('page: ' + e.message));
  await p2.goto(base + '?mode=match&skip=ui');
  await p2.waitForFunction(() => window.G && G.ready, null, { timeout: 60000 });
  await p2.evaluate(helpers, []);
  await part(p2, 'gunbots', gunbots);
  await part(p2, 'botduel', botDuel);
  await part(p2, 'levels', levels);
  await part(p2, 'match', match);
});
