// node dev/test.move.js [part ...]   parts: bodies aim input touch speed blocks wild bots duel reset (all by default, about a minute)
// The page's own frame loop is stepped by hand with a fixed frame time, so a minute of play runs in a second or two.
const run = require('./run.js');
let bad = 0;
const check = (name, ok, more = '') => {
  if (!ok) bad++;
  console.log((ok ? 'pass  ' : 'FAIL  ') + name + (more === '' ? '' : '  (' + more + ')'));
};
const all = (rows) => {
  for (const r of rows) check(...r);
};

// take over the frame loop. H.run(seconds, fps, each), H.key(code, down)
const harness = (p) =>
  p.evaluate(
    () =>
      new Promise((done) => {
        let queue = [],
          t = 0;
        window.requestAnimationFrame = (f) => queue.push(f);
        const draw = G.gl.render;
        G.gl.render = (s, c) => {
          if (s !== G.scene || H.draw) draw.call(G.gl, s, c);
        };
        window.H = {
          frame(fps = 60) {
            t += 1000 / fps;
            const q = queue;
            queue = [];
            for (const f of q) f(t);
          },
          run(s, fps = 60, each) {
            for (let i = 0; i < Math.round(s * fps); i++) {
              each?.(i / fps, i);
              H.frame(fps);
            }
          },
          key(code, on, o) {
            dispatchEvent(
              new KeyboardEvent(on ? 'keydown' : 'keyup', { code, key: code, bubbles: true, cancelable: true, ...o }),
            );
          },
          look(x, y) {
            dispatchEvent(new MouseEvent('mousemove', { movementX: x, movementY: y, buttons: 1 }));
          },
          at(x, y, z, yaw = 0) {
            G.player.teleport(G.V(x, y, z), yaw);
          },
        };
        (function wait() {
          if (!queue.length) return setTimeout(wait, 20);
          t = performance.now() + 50;
          done();
        })();
      }),
  );

const bodies = () => {
  const out = [],
    S = G.self(),
    q = G.bots.dummies[0],
    gap = () => Math.hypot(S.p.x - q.p.x, S.p.z - q.p.z);
  H.run(0.5);
  H.at(q.p.x, 0, q.p.z + 8);
  H.run(0.1);
  H.key('KeyW', 1);
  let m = 9;
  H.run(1.2, 60, () => {
    m = Math.min(m, gap());
  });
  H.key('KeyW', 0);
  out.push(['running into a monke keeps a body of space', m > 1.35, m.toFixed(2)]);
  H.run(1);
  H.at(q.p.x, 0, q.p.z + 0.2);
  H.run(0.4);
  out.push(['two monkes in one place come apart', gap() > 1.4, gap().toFixed(2)]);
  H.run(1);
  const near = (d) => {
    H.at(q.p.x, 0, q.p.z + d);
    H.frame();
    const r = G.monkes.get(q.id);
    return r.g.visible ? r.u.uA.value : 0;
  };
  q.safe = 1e9;
  const a = [near(0.9), near(1.5), near(2.6)];
  q.safe = 0;
  out.push([
    'a body fades out near the camera, also when protected',
    a[0] == 0 && a[1] > 0 && a[1] < 1 && a[2] == 1,
    a.map((x) => x.toFixed(2)).join(),
  ]);
  H.run(1);
  H.at(q.p.x, 8, q.p.z);
  let up = 0;
  H.run(1.5, 60, () => {
    up = Math.max(up, S.v.y);
  });
  out.push(['landing on a head bounces', up > 7, up.toFixed(1)]);
  const v = G.vehicles.list[0];
  H.at(v.p.x + 6, 0, v.p.z, Math.PI / 2);
  H.key('KeyW', 1);
  m = 9;
  H.run(1, 60, () => {
    m = Math.min(m, Math.hypot(S.p.x - v.p.x, S.p.z - v.p.z));
  });
  H.key('KeyW', 0);
  out.push(['a parked car is solid', m > 1.3, m.toFixed(2)]);
  // bubble: the body must not spin up or unwind in a blur
  const A = G.monkes.get(q.id).anim;
  A.t = 200;
  q.st.bubble = G.time + 4;
  let spin = 0,
    last = null;
  H.run(6, 60, () => {
    const r = A.body.quaternion.clone();
    if (last) spin = Math.max(spin, r.angleTo(last));
    last = r;
  });
  out.push(['bubbles tumble gently', spin < 0.6, spin.toFixed(2)]);
  return out;
};

const speeds = () => {
  const S = G.self(),
    out = [],
    tries = {
      'run and hop': [
        [0, 'KeyW', 1],
        [0.5, 'Space', 1],
        [0.6, 'Space', 0],
        [1.4, 'Space', 1],
        [1.5, 'Space', 0],
      ],
      'slide jump': [
        [0, 'KeyW', 1],
        [0.5, 'ShiftLeft', 1],
        [0.7, 'Space', 1],
        [0.8, 'Space', 0],
      ],
      jetpack: [
        [0, 'KeyW', 1],
        [0.2, 'Space', 1],
        [1.6, 'Space', 0],
      ],
    };
  for (const n in tries) {
    const ends = [20, 60, 144, 240].map((fps) => {
      H.at(-34, 0, 28);
      H.run(0.2);
      const todo = [...tries[n]];
      let top = 0;
      H.run(2.5, fps, (t) => {
        while (todo[0]?.[0] <= t + 1e-6) {
          const e = todo.shift();
          H.key(e[1], !!e[2]);
        }
        top = Math.max(top, S.p.y);
      });
      for (const e of tries[n]) H.key(e[1], false);
      return [S.p.z, top];
    });
    const far = (k) => Math.max(...ends.map((e) => e[k])) - Math.min(...ends.map((e) => e[k]));
    out.push([
      n + ' is the same at 20, 60, 144 and 240 fps',
      far(0) < 0.6 && far(1) < 0.25,
      far(0).toFixed(2) + ' m, ' + far(1).toFixed(2) + ' m high',
    ]);
  }
  // one block up and down again, without the view jumping
  const y = (x, z) => G.world.ground(x, z, 9),
    W = G.world;
  let at = null;
  for (let x = -40; x < 40 && !at; x++)
    for (let z = -36; z < 36 && !at; z++) {
      const wide = (d, h) => [0].every((i) => Math.abs(y(x + i + 0.5, z - d + 0.5) - h) < 0.01);
      if (
        [-3, -2, -1, 0].every((d) => wide(d, 0)) &&
        wide(1, 1) &&
        wide(2, 1) &&
        W.free(G.V(x + 0.5, 1, z - 1), 0.7, 3)
      )
        at = [x + 0.5, z + 2.5];
    }
  if (!at) return out; // the practice map has no single step any more
  H.at(at[0], 0, at[1]);
  H.run(0.2);
  H.key('KeyW', 1);
  let jolt = 0,
    was = G.cam.position.y,
    high = 0;
  H.run(0.7, 60, () => {
    const y = G.cam.position.y;
    jolt = Math.max(jolt, Math.abs(y - was));
    was = y;
    high = Math.max(high, S.p.y);
  });
  H.key('KeyW', 0);
  out.push(['ledges are smooth', high > 0.9 && jolt < 0.42, jolt.toFixed(2)]);
  // in a corner the climb must end
  H.at(25.3, 15.1, -25.3, -Math.PI / 4);
  const from = S.p.y;
  H.at(-28, 0, -27.7, Math.PI * 0.75);
  high = 0;
  H.key('KeyW', 1);
  H.key('Space', 1);
  H.run(0.15);
  H.key('Space', 0);
  H.run(9, 60, () => {
    high = Math.max(high, S.p.y);
  });
  H.key('KeyW', 0);
  out.push(['nobody climbs for ever', high < 15, high.toFixed(1)]);
  return out;
};

const blocks = () => {
  const out = [],
    W = G.world,
    S = G.self(),
    q = W.map.builds[0];
  const hits = [
    [0, () => W.blast(G.V(-5, 3, 0), 5, 11)],
    [1, () => G.local('rebuild', { b: 0, s: 1 })],
    [2.2, () => W.blast(G.V(-3, 8, 3), 4, 12)],
    [3.1, () => G.local('brk', { i: [5, 40, 300, 700] })],
    [3.4, () => G.local('rebuild', { b: 0, s: 2 })],
    [4.5, () => W.blast(G.V(4, 2, 4), 4, 13)],
  ];
  H.at(33, 0, 33);
  G.isHost = false;
  const client = (lag, fps, joins) => {
    let joined = null,
      n = 0;
    W.setState('city');
    H.run(12, fps, (t) => {
      while (n < hits.length && hits[n][0] + lag * (n % 2 ? 0.3 : 1) <= t) hits[n++][1]();
      if (!joined && t > joins) joined = W.state();
    });
    return [W.state(), joined];
  };
  const a = client(0, 60, 3),
    b = client(0.35, 30),
    c = client(0.8, 144);
  out.push(['clients with different lag end with the same holes', a[0] == b[0] && b[0] == c[0] && a[0] != 'city']);
  W.setState(a[1]);
  for (const h of hits.slice(3)) h[1]();
  H.run(8);
  out.push(['somebody who joins while it regrows agrees too', W.state() == a[0]]);
  G.isHost = true;
  H.run(25);
  out.push(['left alone everything grows back', W.state() == 'city']);
  // hit again in the middle of it: it stops, waits for quiet, and a slower client and a late joiner see the same
  W.setState('city');
  const log = [],
    cut = () => W.blast(G.V(4, 2, 4), 5, 21),
    from = G.time,
    off = [];
  let quiet = true;
  G.on('rebuild', (d) => {
    if (quiet) log.push([G.time - from, d]);
  });
  const gone = () =>
    atob(W.state().split(':')[1] || '')
      .split('')
      .reduce((s, c) => s + c.charCodeAt(0).toString(2).replace(/0/g, '').length, 0);
  W.blast(G.V(-5, 3, 0), 5, 11);
  W.blast(G.V(-3, 8, 3), 4, 12);
  const first = gone();
  let t0 = 0,
    mid = null;
  H.run(26, 60, () => {
    if (log.length && !t0) t0 = G.time;
    if (t0 && !off.length && G.time > t0 + 1.5) {
      mid = W.state();
      cut();
      off.push(G.time);
    }
    if (off.length && off.length < 2 && G.time > off[0] + 0.2) off.push(gone());
    if (off.length == 2 && G.time > off[0] + 11) off.push(gone());
    if (off.length == 3) off.push(W.state());
  });
  const stops = log.filter((l) => Array.isArray(l[1].b));
  out.push([
    'a hit stops the growing for 12 seconds',
    stops.length > 0 && off[1] > 20 && off[1] === off[2],
    first + ' gone, ' + off[1] + ' after the hit, ' + off[2] + ' later',
  ]);
  quiet = false;
  G.isHost = false;
  const replay = (start, lag) => {
    W.setState(start);
    if (start == 'city') {
      W.blast(G.V(-5, 3, 0), 5, 11);
      W.blast(G.V(-3, 8, 3), 4, 12);
      G.local('rebuild', log[0][1]);
      H.run(1.5 + lag);
    }
    cut();
    H.run(lag);
    for (const l of stops) G.local('rebuild', l[1]);
    H.run(5);
    return W.state();
  };
  out.push([
    'the stop is the same for a slow client and a joiner',
    [replay('city', 0), replay('city', 0.4), replay(mid, 0.1)].every((x) => x == off[3]),
  ]);
  G.isHost = true;
  H.run(25);
  out.push(['and then it grows back whole', W.state() == 'city', W.state().length]);
  // stand in the hole of a wall
  W.blast(G.V(-2.5, 1, -4.5), 3, 5);
  H.at(-2.5, 0, -4.5);
  H.run(20);
  const wait = q.lost,
    free = W.free(S.p);
  H.at(20, 0, 0);
  H.run(6);
  out.push(['walls wait for the monke inside, then close', wait > 0 && free && W.state() == 'city', wait + ' waited']);
  return out;
};

// wild play with real keys at changing frame rates, with blasts and nukes. Nothing may end inside a wall or outside
const wild = async (secs) => {
  const W = G.world,
    keys = {
      KeyW: 0.75,
      KeyA: 0.15,
      KeyS: 0.1,
      KeyD: 0.15,
      Space: 0.35,
      ShiftLeft: 0.2,
      KeyF: 0.35,
      KeyE: 0.06,
      KeyQ: 0.1,
    },
    held = {},
    n = { inside: 0, out: 0, camera: 0, nan: 0, botInside: 0 };
  const away = (p, s) =>
    Math.abs(p.x) > W.bounds.x - 0.55 * s || Math.abs(p.z) > W.bounds.z - 0.55 * s || p.y < -0.01 || p.y > 75;
  for (let i = 0; i < secs; i++) {
    const fps = [20, 35, 60, 144, 240][i % 5],
      turn = Math.random() < 0.5 ? 0 : (Math.random() - 0.5) * 30;
    for (const k in keys) {
      const on = Math.random() < keys[k];
      if (on != !!held[k]) H.key(k, (held[k] = on));
    }
    if (i % 25 == 24)
      W.blast(
        G.self()
          .p.clone()
          .add(G.V(2, 0, 1)),
        4,
        i,
      );
    if (i % 100 == 60) W.flatten(i);
    H.run(1, fps, () => {
      const S = G.self(),
        c = G.cam.position;
      H.look((turn * 60) / fps, (Math.random() - 0.5) * 20);
      if (!G.canPlay() || !S.alive) return;
      if (!isFinite(S.p.x + S.p.y + S.p.z + S.v.x + S.v.y + S.v.z + S.yaw)) n.nan++;
      if (G.vehicles.of('me')) return;
      if (away(S.p, S.scale)) n.out++;
      if (W.solid(S.p.x, S.p.y + 1.5 * S.scale, S.p.z)) n.inside++;
      if (W.solid(c.x, c.y, c.z)) n.camera++;
      for (const q of G.players.values())
        if (
          q.bot &&
          q.alive &&
          !G.vehicles.of(q.id) &&
          (W.solid(q.p.x, q.p.y + 1.5 * q.scale, q.p.z) || away(q.p, q.scale))
        )
          n.botInside++;
    });
    if (i % 20 == 0) await new Promise((r) => setTimeout(r));
  }
  for (const k in keys) H.key(k, false);
  return [['wild play stays out of walls and inside the map', !Object.values(n).some((x) => x), JSON.stringify(n)]];
};

const bots = async () => {
  const out = [],
    st = new Map(),
    share = {};
  // the clock stands still until the models of the map are there
  const begin = async () => {
    G.start('match', { map: 'city' });
    H.run(0.2);
    for (let i = 0; i < 100 && (G.held || G.maps.loading); i++) await new Promise((r) => setTimeout(r, 200));
  };
  await begin();
  let meT = 0,
    all_ = 0;
  H.run(60, 60, () => {
    for (const q of G.players.values())
      if (q.bot) {
        let s = st.get(q.id);
        if (!s) st.set(q.id, (s = { far: 0, still: 0, most: 0, p: q.p.clone() }));
        const d = q.p.distanceTo(s.p);
        if (!q.alive || d > 5) s.still = 0;
        else {
          s.far += d;
          s.still = d < 0.01 ? s.still + 1 / 60 : 0;
          s.most = Math.max(s.most, s.still);
        }
        s.p.copy(q.p);
        all_++;
        if (G.bots.brain(q.id)?.target == 'me') meT++;
      }
  });
  const L = [...st.values()];
  out.push([
    'bots keep moving',
    L.length >= 7 && L.every((s) => s.most < 6 && s.far > 150),
    Math.max(...L.map((s) => s.most)).toFixed(1) + ' s longest stop',
  ]);
  out.push(['bots do not all hunt one person', meT / all_ < 0.5, (((meT / all_) * 100) | 0) + '% on me']);
  // the end of a match: nobody hangs in the air
  for (const q of G.players.values()) if (q.bot && !G.vehicles.of(q.id)) q.p.y += 6;
  G.endsAt = G.time;
  H.run(4);
  const end = [...G.players.values()].filter((q) => q.bot && q.alive && !G.vehicles.of(q.id));
  out.push([
    'bots land on the results screen',
    G.phase == 'results' && end.length > 2 && end.every((q) => q.ground && Math.hypot(q.v.x, q.v.z) < 0.5),
    end.length +
      ' bots' +
      end
        .filter((q) => !q.ground)
        .map((q) => ' in the air at ' + q.p.toArray().map(Math.round))
        .join(),
  ]);
  // a minute of lava: after the warning hardly anybody stands in it
  await begin();
  H.run(5);
  G.chaos.start('lava');
  let low = 0,
    n = 0;
  H.run(20, 60, () => {
    if (G.world.floor == 'lava')
      for (const q of G.players.values())
        if (q.bot && q.alive && q.safe < G.time) {
          n++;
          if (q.p.y < 0.3) low++;
        }
  });
  out.push([
    'bots get out of the lava',
    n > 0 && low / n < 0.25,
    n ? (((low / n) * 100) | 0) + '% of the time in it' : 'no lava',
  ]);
  return out;
};

// one against one. The bot has to move, hide and shoot, and both stand still before the round
const duel = () => {
  const out = [],
    n = { all: 0, hid: 0, fire: 0, still: 0, most: 0, moved: 0, out: 0 },
    last = G.V();
  G.start('duel', { map: 'city' });
  H.run(0.1);
  const S = G.self(),
    bot = [...G.players.values()].find((q) => q.bot),
    D = G.rules.duel;
  if (!D) return [['a duel can start', false, 'no G.rules.duel']];
  out.push(['a duel has one opponent', G.players.size == 2 && !!bot]);
  H.run(0.3);
  const a = S.p.clone(),
    b = bot.p.clone(),
    yaw = S.yaw;
  H.key('KeyW', 1);
  H.run(0.8, 60, () => H.look(-10, 0));
  H.key('KeyW', 0);
  out.push([
    'both wait for Go, looking is fine',
    G.rules.duel.phase == 'ready' &&
      Math.hypot(S.p.x - a.x, S.p.z - a.z) < 0.1 &&
      Math.hypot(bot.p.x - b.x, bot.p.z - b.z) < 0.1 &&
      S.yaw != yaw,
    G.rules.duel.phase,
  ]);
  const s0 = (G.save.data.duelSkill = 0.5);
  H.run(100, 60, (t) => {
    if (G.rules.duel?.phase != 'fight' || !bot.alive || !S.alive || G.phase != 'play') {
      last.copy(bot.p);
      return;
    }
    const c = G.bots.brain(bot.id),
      d = Math.hypot(bot.p.x - last.x, bot.p.z - last.z);
    last.copy(bot.p);
    n.all++;
    n.moved += d < 2 ? d : 0;
    if (c.hid) {
      n.hid++;
      n.still = 0;
    } else if (d < 0.01) n.most = Math.max(n.most, (n.still += 1 / 60));
    else n.still = 0;
    n.fire += bot.firing;
    if (Math.abs(bot.p.x) > G.world.bounds.x || Math.abs(bot.p.z) > G.world.bounds.z) n.out++;
    for (const [k, v] of [
      ['KeyA', t % 3 < 1.3],
      ['KeyD', t % 3 > 1.6],
    ])
      H.key(k, v);
    let e = Math.atan2(S.p.x - bot.p.x, S.p.z - bot.p.z) - S.yaw;
    e -= 2 * Math.PI * Math.round(e / 2 / Math.PI);
    H.look(-e * 25, 0);
  });
  H.key('KeyA', 0);
  H.key('KeyD', 0);
  const secs = n.all / 60,
    skill = G.save.data.duelSkill;
  out.push([
    'the duel bot moves, hides and shoots',
    secs > 8 && n.hid / n.all > 0.01 && n.fire / n.all > 0.04 && n.moved / secs > 2.5 && n.most < 2.5 && !n.out,
    Math.round(secs) +
      ' s of fight, hidden ' +
      Math.round((n.hid / n.all) * 100) +
      '%, firing ' +
      Math.round((n.fire / n.all) * 100) +
      '%, ' +
      (n.moved / secs).toFixed(1) +
      ' m/s, still ' +
      n.most.toFixed(1) +
      ' s',
  ]);
  out.push(['it follows your level', skill != s0, s0 + ' then ' + skill.toFixed(2)]);
  return out;
};

const resets = () => {
  const size = () => {
    // hidden spares are kept for the next time, so a few more of them are fine
    return [G.scene.children.length, G.monkes.count(), G.gl.info.memory.geometries];
  };
  const lap = () => {
    G.start('match', { map: 'city' });
    H.run(3);
    G.start('match', { map: 'city' });
    H.run(1);
    G.start('practice');
    H.run(1);
    G.leave();
    H.run(0.5);
    return size();
  };
  lap();
  lap();
  const a = lap();
  for (let i = 0; i < 4; i++) lap();
  const b = lap();
  G.start('match', { map: 'city' });
  H.run(2);
  const before = G.monkes.count();
  for (let i = 0; i < 30; i++) {
    G.bots.fill(3);
    H.run(0.05);
    G.bots.fill(11);
    H.run(0.05);
  }
  return [
    [
      'match, rematch, practice and menu leave nothing behind',
      b[0] - a[0] < 40 && b[2] - a[2] < 20 && !a[1] && !b[1],
      a + ' then ' + b,
    ],
    ['monkes that leave are gone', G.monkes.count() == before, before + ' then ' + G.monkes.count()],
  ];
};

// aim help and auto fire. A scripted late and shaky hand follows a dummy that runs side to side
const aiming = () => {
  const out = [],
    S = G.self(),
    q = G.bots.dummies[0],
    set = G.save.data.set,
    W = G.world;
  for (const x of G.bots.dummies) if (x !== q) x.safe = 1e9;
  S.w = S.load[0] = 'minigun';
  S.safe = 1e9;
  let hits = 0,
    shots = 0;
  G.on('hurt', (d) => {
    if (d.by == 'me' && d.id == q.id) hits += d.dmg;
  });
  const put = (x, z) => {
    q.p.set(x, 0, z);
    q.v.set(0, 0, 0);
    q.hp = 100;
    q.safe = 0;
    S.ammo.minigun = 90;
  };
  const try_ = (aim) => {
    set.aim = aim;
    H.at(0, 0, 30);
    hits = 0;
    let on = 0,
      n = 0,
      rx = 0,
      ry = 0,
      fd = false;
    const late = [];
    H.run(20, 60, (t) => {
      put(Math.sin(t * 1.1) * 6, 12);
      q.v.x = Math.cos(t * 1.1) * 6.6;
      const yaw = Math.atan2(S.p.x - q.p.x, S.p.z - q.p.z),
        pitch = Math.atan2(-1, 18);
      late.push([yaw, pitch]);
      const L = late[Math.max(0, late.length - 12)],
        g = 5 / 60 / 0.0022;
      rx -= (L[0] - S.yaw + Math.sin(t * 5.3) * 0.03 + Math.sin(t * 9.1 + 1) * 0.015) * g;
      ry -= (L[1] - S.pitch + Math.sin(t * 4.1 + 2) * 0.02 + Math.sin(t * 7.7) * 0.01) * g;
      const x = Math.trunc(rx),
        y = Math.trunc(ry);
      rx -= x;
      ry -= y;
      H.look(x, y);
      if (t % 1 < 0.9 != fd) H.key('Enter', (fd = !fd));
      const up = S.pitch - pitch;
      n++;
      if (Math.abs(yaw - S.yaw) < 0.66 / 18 && up > -0.05 && up < 0.09) on++;
    });
    H.key('Enter', 0);
    return [Math.round((on / n) * 100), Math.round(hits)];
  };
  const r = { off: try_('off'), medium: try_('medium'), high: try_('high') };
  out.push([
    'aim help keeps a shaky hand on a strafing monke',
    r.medium[0] > r.off[0] * 1.15 && r.high[0] > r.medium[0] && r.high[1] > r.off[1],
    Object.keys(r)
      .map((k) => k + ' ' + r[k][0] + '% of the time, ' + r[k][1] + ' damage')
      .join('; '),
  ]);

  // hands off: nothing may turn, whatever walks past
  set.aim = 'high';
  H.at(0, 0, 30);
  H.run(0.3);
  let a = S.yaw,
    b = S.pitch;
  H.run(5, 60, (t) => put(Math.sin(t * 2) * 5, 20));
  out.push(['aim help never turns the view on its own', S.yaw === a && S.pitch === b]);
  // and no help means plain look
  set.aim = 'off';
  const swing = () => {
    H.at(0, 0, 30);
    H.run(0.2);
    put(0.5, 20);
    H.look(-60, 0);
    H.frame();
    H.run(0.1);
    return S.yaw;
  };
  a = swing();
  set.aim = 'high';
  b = swing();
  q.safe = 1e9;
  H.at(0, 0, 30);
  H.run(0.5);
  H.look(-60, 0);
  H.run(0.1);
  out.push([
    'no help when off, or for protected monkes',
    Math.abs(a - 0.132) < 1e-6 && b < a - 0.01 && Math.abs(S.yaw - 0.132) < 1e-6,
    [a, b, S.yaw].map((x) => x.toFixed(3)).join(),
  ]);

  // auto fire: a human reaction, lets go, and not through walls or out of range
  set.aim = 'off';
  set.autofire = true;
  const look = (x, z, secs) => {
    let first = -1,
      last = -1;
    H.run(secs, 60, (t) => {
      put(x, z);
      if (S.firing) {
        if (first < 0) first = t;
        last = t;
      }
    });
    return [first, last];
  };
  H.at(0, 0, 30);
  look(6, 20, 1);
  const hit = look(0, 20, 1),
    gone = look(6, 20, 1);
  look(0, 20, 0);
  H.at(0, 0, 33);
  const far = look(0, -33, 1);
  W.setState('city');
  H.at(-24, 0, -4);
  const wall = look(-24, -14, 1),
    hidden = !!W.ray(G.V(-24, 2.3, -4), G.V(0, 0, -1), 9);
  set.autofire = false;
  H.at(0, 0, 30);
  const off = look(0, 20, 0.5);
  out.push([
    'auto fire reacts, lets go, respects range and walls',
    hit[0] > 0.08 &&
      hit[0] < 0.35 &&
      hit[1] > 0.9 &&
      gone[1] < 0.3 &&
      far[0] < 0 &&
      hidden &&
      wall[0] < 0 &&
      off[0] < 0,
    'starts after ' + hit[0].toFixed(2) + ', stops after ' + gone[1].toFixed(2) + (hidden ? '' : ', no wall there'),
  ]);
  set.aim = 'auto';
  q.safe = 0;

  // without a mouse
  H.at(0, 0, 30);
  H.run(0.2);
  H.key('ArrowLeft', 1);
  H.run(0.08);
  H.key('ArrowLeft', 0);
  H.run(0.3);
  const tap = S.yaw;
  H.key('ArrowLeft', 1);
  H.run(1);
  H.key('ArrowLeft', 0);
  H.run(0.3);
  out.push([
    'arrow keys turn, a tap a little and holding fast',
    tap > 0.005 && tap < 0.12 && S.yaw - tap > 1.8,
    tap.toFixed(3) + ' and ' + (S.yaw - tap).toFixed(2),
  ]);
  out.push(['aim help comes on by itself without a mouse', G.input.assist > 0.5, G.input.assist]);
  H.key('KeyV', 1);
  H.run(0.5);
  const in_ = [G.player.zoom, G.cam.fov];
  H.key('KeyW', 1);
  H.run(0.3);
  const slow = Math.hypot(S.v.x, S.v.z);
  H.key('ShiftLeft', 1);
  H.run(0.3);
  const cut = G.player.zoom;
  H.key('ShiftLeft', 0);
  H.key('KeyV', 0);
  H.key('KeyW', 0);
  H.at(0, 0, 30);
  H.run(0.5);
  H.key('KeyW', 1);
  H.run(0.3);
  const fast = Math.hypot(S.v.x, S.v.z);
  H.key('KeyW', 0);
  out.push([
    'V zooms and walks slower, sliding ends it',
    in_[0] > 0.9 && G.cam.fov > in_[1] * 1.15 && slow < fast * 0.93 && cut < 0.5,
    [in_[1], G.cam.fov, slow, fast, cut].map((x) => x.toFixed(1)).join(),
  ]);
  H.at(0, 0, 30);
  const fires = ['Enter', 'KeyJ'].every((k) => {
    H.key(k, 1);
    H.run(0.1);
    const f = S.firing;
    H.key(k, 0);
    H.run(0.4);
    return f && !S.firing;
  });
  out.push(['Enter and J fire', fires]);
  set.pad = 'trackpad';
  H.at(0, 0, 30);
  H.run(0.2);
  H.look(-100, 0);
  H.run(0.1);
  out.push(['a trackpad turns further', Math.abs(S.yaw - 0.352) < 0.002, S.yaw.toFixed(3)]);
  set.pad = '';
  return out;
};
// one two finger swipe with its long fade out, and three clicks of a wheel
const scroll = async () => {
  const S = G.self(),
    wait = (ms) => new Promise((r) => setTimeout(r, ms)),
    send = (y) => dispatchEvent(new WheelEvent('wheel', { deltaY: y, cancelable: true }));
  let n = 0,
    w = S.w;
  const look = () => {
    if (S.w != w) {
      n++;
      w = S.w;
    }
  };
  for (let i = 0; i < 40; i++) {
    send(40 * Math.exp(-i / 12) + 0.3);
    look();
    await wait(16);
  }
  const swipe = n;
  n = 0;
  await wait(400);
  for (let i = 0; i < 3; i++) {
    send(100);
    look();
    await wait(150);
  }
  return [['one swipe is one weapon, one click of a wheel too', swipe == 1 && n == 3, swipe + ' and ' + n]];
};

async function input(p) {
  const see = () =>
    p.evaluate(() => {
      for (let i = 0; i < 4; i++) H.frame();
      return { screen: G.screen, locked: G.input.locked, fwd: G.input.fwd, strafe: G.input.strafe, fire: G.input.fire };
    });
  const wait = (ms) => p.waitForTimeout(ms);
  await p.evaluate(() => G.start('practice'));
  await p.mouse.move(480, 270);
  await p.mouse.click(480, 270);
  await wait(150);
  await p.keyboard.down('w');
  await p.mouse.down();
  let s = await see();
  check('keys and mouse reach the game', s.locked && s.fwd == 1 && s.fire);
  await p.keyboard.press('Escape');
  await wait(600);
  s = await see();
  check('Esc pauses and lets go of everything', s.screen == 'pause' && !s.locked && !s.fwd && !s.fire);
  await p.evaluate(() => {
    G.setScreen(null);
    G.setScreen('pause');
    G.setScreen(null);
    G.setScreen('pause');
    G.setScreen(null);
  });
  await wait(300);
  s = await see();
  check('fast menu toggles end in the game, mouse held', s.screen === null && s.locked && !s.fire, JSON.stringify(s));
  await p.mouse.up();
  await p.keyboard.up('w');
  await p.keyboard.down('Control');
  await p.keyboard.down('d');
  s = await see();
  check('a finger on Ctrl does not drop keys', s.strafe == 1);
  await p.keyboard.up('d');
  await p.keyboard.up('Control');
  await p.keyboard.down('a');
  await p.evaluate(() => dispatchEvent(new Event('blur')));
  s = await see();
  check('losing focus pauses, nothing sticks', s.screen == 'pause' && s.strafe == 0);
  await p.keyboard.up('a');
  const turned = await p.evaluate(() => {
    G.gl.domElement.requestPointerLock = () =>
      Promise.reject(Object.assign(new Error('no'), { name: 'NotSupportedError' }));
    return new Promise((r) =>
      setTimeout(() => {
        G.setScreen(null);
        setTimeout(() => {
          dispatchEvent(new MouseEvent('mousedown', { button: 0 }));
        }, 50);
        setTimeout(() => {
          dispatchEvent(new MouseEvent('mousemove', { clientX: innerWidth - 5, clientY: innerHeight / 2 }));
          const a = G.self().yaw;
          H.run(0.5);
          r(Math.abs(G.self().yaw - a));
        }, 3200);
      }, 100),
    );
  });
  check('without pointer lock the screen edge turns', turned > 0.2, turned.toFixed(2));
}

async function touch(browser, base) {
  const c = await browser.newContext({ viewport: { width: 667, height: 375 }, hasTouch: true, isMobile: true }),
    p = await c.newPage();
  await p.goto(base + '?mode=practice&skip=chaos');
  await p.waitForFunction(() => window.G?.ready && G.mode == 'practice', null, { timeout: 40000 });
  await harness(p);
  const tap = async (k) => {
    const b = await p.locator(`#touch [data-k=${k}]`).boundingBox();
    await p.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2);
  };
  const seen = () =>
    p.evaluate(() => {
      H.run(0.1);
      return [...document.querySelectorAll('#touch button:not([hidden])')].map((b) => b.dataset.k).join();
    });
  const none = await seen();
  await p.evaluate(() => {
    G.self().power = 'piano';
  });
  const some = await seen();
  await tap('power');
  const w = await p.evaluate(() => {
    H.run(0.1);
    return G.self().w;
  });
  check(
    'touch has a power weapon button when there is one',
    !none.includes('power') && some.includes('power') && w == 'piano',
    w,
  );
  await p.evaluate(() => {
    const v = G.vehicles.list[0];
    H.at(v.p.x + 3.6, 0, v.p.z);
  });
  await seen();
  await tap('use');
  check(
    'touch can get into a vehicle',
    await p.evaluate(() => {
      H.run(0.2);
      return !!G.vehicles.of('me');
    }),
  );
  const fill = await p.evaluate(() => {
    const b = document.querySelector('#touch [data-k=fire]');
    return b.classList.contains('holdfill') && b.style.getPropertyValue('--k') !== '';
  });
  check('the fire button shows what is left', fill);
  await tap('pause');
  await p.evaluate(() => {
    H.run(0.1);
    G.setScreen(null);
    H.run(0.1);
  });
  check('touch controls come back after a pause', (await seen()).includes('fire'));
  await c.close();
}

(async () => {
  const errors = [],
    part = process.argv.slice(2),
    want = (k) => !part.length || part.includes(k);
  // one browser for all of it: run.js lends a process a place in the queue per browser and only three exist
  const jobs = [],
    go = (url, f) => jobs.push([url, f]);
  const ask = async (p, k, f, ...a) => {
    if (want(k)) all(await p.evaluate(f, ...a));
  };
  if (['bodies', 'aim', 'input', 'touch'].some(want))
    go('?mode=practice&skip=chaos', async (p, { context, base }) => {
      await ask(p, 'bodies', bodies);
      await ask(p, 'aim', aiming);
      await ask(p, 'aim', scroll);
      if (want('input')) await input(p);
      if (want('touch')) await touch(context.browser(), base);
    });
  if (['speed', 'blocks'].some(want))
    go('?mode=match&map=city&skip=bots,chaos', async (p) => {
      await ask(p, 'speed', speeds);
      await ask(p, 'blocks', blocks);
    });
  if (['wild', 'bots', 'duel', 'reset'].some(want))
    go('?mode=match&map=city', async (p) => {
      await ask(p, 'wild', wild, 60);
      await ask(p, 'bots', bots);
      await ask(p, 'duel', duel);
      await ask(p, 'reset', resets);
    });
  let done = 0;
  await run({ url: jobs[0][0], w: 960, h: 540 }, async (first, er, more) => {
    for (const [url, f] of jobs) {
      let p = first;
      if (done) {
        p = await more.context.newPage();
        p.on('pageerror', (e) => errors.push(e.message));
        p.on('console', (m) => {
          if (m.type() == 'error') errors.push(m.text());
        });
        await p.goto(more.base + url);
        await p.waitForFunction(() => window.G?.ready && G.mode != 'menu', null, { timeout: 40000 });
      }
      // the page of run() is only ready, its match may still be loading
      await p.waitForFunction(() => G.mode != 'menu' && G.self(), null, { timeout: 40000 });
      await harness(p);
      await f(p, more);
      await p.close();
      done++;
    }
    errors.push(...er);
  });
  check('every part ran to its end', done == jobs.length);
  check('no errors in the console', !errors.length, errors[0] || '');
  console.log(bad ? bad + ' failed' : 'all passed');
  process.exitCode = bad ? 1 : 0;
})();
