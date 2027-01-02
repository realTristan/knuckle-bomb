// node dev/net.test.js [real] [duel]   several tabs in one browser play together over a BroadcastChannel (?net=local).
// "duel" runs the 1v1 part instead of the match part. Without "real" the other modules are replaced by tiny stand ins, so only the protocol is under test.
const run = require('./run.js'),
  real = process.argv.includes('real'),
  assert = require('assert');
const SKIP = real ? '' : '&skip=input,world,fx,horror,audio,player,vehicles,weapons,monkes,bots,chaos,ui,locker';
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (name, f, ms = 15000) => {
  const t = Date.now();
  let last;
  while (Date.now() - t < ms) {
    last = await f();
    if (last) return last;
    await wait(120);
  }
  throw Error('timed out: ' + name);
};
let steps = 0;
const ok = (n) => {
  steps++;
  console.log('ok  ' + n);
};

async function stubs(p) {
  if (!real)
    await p.evaluate(() => {
      G.world = { spawns: [], crates: [], spots: {}, pads: [], bounds: { x: 40, z: 40 } };
      G.bots = {
        fill(n) {
          const have = [...G.players.values()].filter((x) => x.bot);
          for (const b of have.splice(n)) this.remove(b.id);
          for (let i = 0; have.length < n && i < 8; i++) {
            const id = 'bot' + i;
            if (G.players.has(id)) continue;
            const b = window.mk({ id, name: 'Bot', bot: true });
            b.p.set(i * 3 - 10, 0, 5);
            G.players.set(id, b);
            have.push(b);
            G.local('join', { id });
          }
        },
        remove(id) {
          if (G.players.has(id)) {
            G.local('gone', { id });
            G.players.delete(id);
          }
        },
      };
      return import('/js/core.js').then((m) => {
        window.mk = m.makePlayer;
      });
    });
}

run({ url: '?net=local' + SKIP, w: 220, h: 130 }, async (A, er, { context, base }) => {
  await context.addInitScript(
    'window.PROTOCOL=' +
      /PROTOCOL\s*=\s*(\d+)/.exec(require('fs').readFileSync(__dirname + '/../src/net/schema.ts', 'utf8'))[1],
  );
  const tab = async (n) => {
    const p = await context.newPage();
    p.on('pageerror', (e) => er.push(n + ' page: ' + e.message));
    p.on(
      'console',
      (m) =>
        ['error', 'warning'].includes(m.type()) &&
        !/fonts|ERR_|KHR_|GL Driver|GPU stall|preload/.test(m.text()) &&
        er.push(n + ': ' + m.text().slice(0, 300)),
    );
    await p.goto(base + '?net=local' + SKIP);
    await p.waitForFunction(() => window.G && G.ready, null, { timeout: 90000 });
    await stubs(p);
    return p;
  };
  A.on('console', (m) => m.type() === 'warning' && /schema/.test(m.text()) && er.push('A: ' + m.text()));
  await stubs(A);
  const see = (p) =>
    p.evaluate(() => ({
      me: G.me,
      host: G.isHost,
      on: G.online,
      st: G.net.status,
      hostId: G.net.hostId,
      mode: G.mode,
      time: G.time,
      code: G.net.code,
      pl: [...G.players.values()].map((x) => ({
        id: x.id,
        bot: x.bot,
        owner: x.owner,
        name: x.name,
        hp: x.hp,
        alive: x.alive,
        score: x.score,
        splats: x.splats,
        x: x.p.x,
        z: x.p.z,
        move: x.move,
        grab: x.grab && x.grab.toArray(),
      })),
    }));
  const room = (p) =>
      p.evaluate(() => {
        const r = G.net.room;
        return r && { ...r, people: r.people.map((x) => [x.name, x.me, x.host]) };
      }),
    start = (p) => p.evaluate(() => G.net.start());
  // both in the lobby, then the host starts
  const together = async (h, ...l) => {
    await until('everybody in the lobby', async () =>
      (await Promise.all([h, ...l].map(room))).every((r) => r?.people.length === l.length + 1),
    );
    await start(h);
  };
  const humans = (s) => s.pl.filter((x) => !x.bot).length,
    me = (s) => s.pl.find((x) => x.id === s.me);

  if (process.argv.includes('duel')) {
    await duels();
    return console.log(steps + ' checks passed');
  }

  // private room
  const hosted = A.evaluate(() => G.net.host(false));
  await until('host waits', () => room(A));
  assert.equal(await hosted, true);
  let a = await see(A);
  assert.match(a.code, /^[BCDFGHJKMNPQRTVWXY]{5}$/);
  assert(!a.on && a.mode === 'menu' && a.st === 'lobby');
  assert.equal(new URL(A.url()).hash, '#room=' + a.code);
  ok('room made ' + a.code);
  const B = await tab('B'),
    L = await tab('L');
  for (const p of [A, B, L])
    await p.evaluate(() => {
      window.seen = [];
      G.on('who', (d) => seen.push(d.what));
    });
  assert.equal(await B.evaluate((c) => G.net.join(c), a.code), true);
  assert.equal(await L.evaluate((c) => G.net.join(c), a.code), true);
  // the lobby: everybody sees who is in, only the host can start, and the job moves on when the host leaves
  await until('three in the lobby', async () =>
    (await Promise.all([A, B, L].map(room))).every((r) => r?.people.length === 3),
  );
  let r = await room(B);
  assert(!r.host && r.bots && r.people[0][2] && !r.people[0][1]);
  await start(B);
  await wait(200);
  assert(!(await see(A)).on && !(await see(B)).on);
  await A.evaluate(() => G.net.setBots(false));
  await until('no bots', async () => !(await room(B)).bots);
  await A.evaluate(() => G.net.setBots(true));
  await until('bots', async () => (await room(B)).bots);
  await wait(1600);
  await A.evaluate(() => G.net.leave());
  assert.equal(new URL(A.url()).hash, '');
  await until('B has the job', async () => (await room(B)).host && (await room(L)).people.some((x) => x[2] && !x[1]));
  assert((await room(B)).people.length === 2 && !(await see(B)).on);
  assert.deepEqual(await B.evaluate(() => seen.filter((k) => k != 'joined')), ['left', 'host'].sort().reverse());
  // the same page again, and back in
  await L.reload();
  await L.waitForFunction(() => window.G && G.ready);
  await stubs(L);
  await wait(600);
  // somebody new is asked first what they play with
  await L.evaluate(() => {
    if (G.screen === 'pad') document.querySelector('[data-s=pad] [data-act=mouse]').click();
  });
  await until(
    'L is back after a reload',
    async () => (await room(L))?.people.length === 2 && (await room(B)).people.length === 2,
  );
  assert.equal(await A.evaluate((c) => G.net.join(c), a.code), true);
  await until('A too', async () => (await room(A))?.people.length === 3);
  await B.evaluate(() => G.net.block(G.net.room.people.find((p) => !p.me).id));
  await until('thrown out of the lobby', async () => (await room(B)).people.length === 2);
  const out = (await see(A)).st === 'failed' ? A : L;
  assert.equal(await out.evaluate(() => G.net.why), 'removed');
  for (const p of [A, B, L])
    await p.evaluate(() => {
      G.net.leave();
      G.net.blocked.clear();
    });
  assert.equal(await B.evaluate(() => G.net.join('QWRTY', true)), false);
  assert.equal(await B.evaluate(() => G.net.why), 'closed');
  // another version of the page: the one who joins leaves, and knows who has to refresh
  for (const [v, why] of [
    [99, 'version'],
    [1, 'old host'],
  ]) {
    await A.evaluate(() => G.net.host(false));
    const c = (await see(A)).code;
    await A.evaluate((v) => {
      const s = BroadcastChannel.prototype,
        f = s.postMessage;
      window.fix = () => {
        s.postMessage = f;
      };
      s.postMessage = function (m) {
        if (m.k === 'd') m = { ...m, s: m.s.replace(/"v":\d+/, '"v":' + v) };
        f.call(this, m);
      };
    }, v);
    await B.evaluate((c) => G.net.join(c), c);
    await until('refused: ' + why, () => B.evaluate((w) => G.net.why === w && !G.net.busy, why), 4000);
    await A.evaluate(() => {
      fix();
      G.net.leave();
    });
    await B.evaluate(() => G.net.leave());
  }
  ok('pages of different versions refuse each other');
  // started a moment before somebody comes in: they go straight into the match
  await A.evaluate(() => G.net.host(false));
  a = await see(A);
  const late = L.evaluate((c) => G.net.join(c), a.code);
  await wait(200);
  await start(A);
  await late;
  await until('L plays', async () => (await see(L)).on && humans(await see(A)) === 2);
  await L.close();
  await until('L gone', async () => humans(await see(A)) === 1);
  assert((await A.evaluate(() => seen)).includes('left'));
  ok('the lobby');
  a = await see(A);
  assert.equal(await B.evaluate((c) => G.net.join(c), a.code), true);
  await until('A and B see each other', async () => humans(await see(A)) === 2 && humans(await see(B)) === 2);
  let b = await see(B);
  assert(!b.host);
  assert.equal(b.hostId, a.me);
  ok('second player joined');
  await until('players alive', async () => {
    const s = await see(B);
    return s.pl.every((x) => x.alive) || (real && s.pl.filter((x) => x.alive).length > 5);
  });
  await until(
    'all seats taken',
    async () => (await see(A)).pl.length >= 8 && (await see(B)).pl.length === (await see(A)).pl.length,
  );
  b = await see(B);
  assert(b.pl.filter((x) => x.bot).every((x) => x.owner === a.me));
  const clock = Math.abs((await see(A)).time - (await see(B)).time);
  assert(clock < 1.5, 'clock ' + clock);
  ok('bots, seats and clock agree');

  // movement and the animation fields
  const park = (p, x, z, more) =>
    p.evaluate(
      ([x, z, more]) => {
        const s = G.self();
        clearInterval(window.hold);
        const f = () => {
          s.p.set(x, 0, z);
          s.v.set(0, 0, 0);
          if (more) Object.assign(s, { move: 'climb', grabHand: 'left', grab: G.V(x, 2, z - 1) });
        };
        f();
        window.hold = setInterval(f, 10);
      },
      [x, z, more],
    );
  await park(A, 2, 0, true);
  await park(B, 2, 6);
  await until('B sees A move', async () => {
    const x = (await see(B)).pl.find((x) => x.id === a.me);
    return (
      Math.abs(x.x - 2) < 0.2 && Math.abs(x.z) < 0.2 && (real || (x.move === 'climb' && x.grab && x.grab[2] === -1))
    );
  });
  await until('A sees B move', async () => {
    const x = (await see(A)).pl.find((x) => x.id === b.me);
    return Math.abs(x.z - 6) < 0.2;
  });
  ok('both see each other move');

  await B.evaluate(() => {
    Object.assign(G.self().look, { char: 2, fit: 3, skin: 4, skins: { minigun: 2, pistol: 5 } });
    G.local('look', { id: G.me });
  });
  await until('new clothes', () =>
    A.evaluate((id) => {
      const l = G.players.get(id).look;
      return l.char === 2 && l.fit === 3 && l.skin === 4 && JSON.stringify(l.skins) === '{"minigun":2,"pistol":5}';
    }, b.me),
  );
  ok('new clothes reach the others');
  // skins this page does not know are plain, and broken lists are thrown out
  const ages = await A.evaluate(async () => {
    const { CONTROL } = await import('./js/net/schema.js'),
      { skinOf } = await import('./js/core.js'),
      l = (x) => CONTROL.look({ char: 0, fit: 0, ...x }),
      bad = [];
    const few = l({ skin: 7, skins: { minigun: 3, rpg: 3, shotgun: 4000 } }),
      next = l({ skin: 4000, skins: { rpg: 15, sniper: 99 } });
    if (skinOf(few, 'rpg') !== 3 || skinOf(few, 'shotgun') !== 0 || skinOf(few, 'jam') !== 7) bad.push('few');
    if (skinOf(next, 'rpg') !== 15 || skinOf(next, 'sniper') !== 0) bad.push('next');
    for (const x of [
      { skin: -1 },
      { skin: 1.5 },
      { skin: 0, skins: { rpg: 'a' } },
      { skin: 0, skins: 5 },
      { skin: 1e9 },
    ])
      if (l(x) !== undefined) bad.push(x);
    return bad;
  });
  assert(!ages.length, JSON.stringify(ages));
  ok('unknown skins are plain');

  // hit, die, score
  const hitHim = (p) =>
    p.evaluate((to) => {
      const me = G.self();
      G.players.get(to).safe = 0;
      G.send('shot', { id: me.id, w: 'sniper', o: [me.p.x, 2, me.p.z], d: [0, 0, 1], s: 1 });
      G.rules.hit(to, 70, { by: me, w: 'sniper', head: false });
    }, b.me);
  await B.evaluate(() => {
    G.self().safe = 0;
    G.self().hp = 100;
  });
  await hitHim(A);
  await until('hp drops', async () => me(await see(B)).hp < 60);
  await until('A sees the hp', async () => (await see(A)).pl.find((x) => x.id === b.me).hp < 60);
  const sc = me(await see(A)).score;
  await hitHim(A);
  await until(
    'B died',
    async () => me(await see(B)).splats === 0 && (await see(A)).pl.find((x) => x.id === a.me).score >= sc + 5,
  );
  await until('B sees the score', async () => (await see(B)).pl.find((x) => x.id === a.me).score >= sc + 5);
  ok('hit, splat and score reach both');
  await until('B is back', async () => me(await see(B)).alive && (await see(A)).pl.find((x) => x.id === b.me).alive);
  ok('respawn');

  // power ups: everybody sees the same ones, and who has what
  if (real) {
    const pows = (p) =>
      p.evaluate(() =>
        JSON.stringify(
          [...G.powers.items.values()].map((o) => [o.i, o.k, o.p.toArray().map((x) => +x.toFixed(1))]).sort(),
        ),
      );
    await until('same power ups', async () => {
      const x = await pows(A);
      return x.length > 90 && x === (await pows(B));
    });
    await B.evaluate(() => {
      clearInterval(window.hold);
    });
    await until(
      'B picks one up',
      async () => {
        await B.evaluate(() => {
          const o = [...G.powers.items.values()].find((o) => G.time > o.at);
          if (o && G.self().alive) G.player.teleport(o.p, 0);
        });
        return A.evaluate((id) => {
          const q = G.players.get(id);
          return Object.keys(q.up || {}).length > 0;
        }, b.me);
      },
      40000,
    );
    await until('B knows it too', () => B.evaluate(() => Object.keys(G.self().up || {}).length > 0), 3000);
    ok('power ups agree');
  }

  // late joiner
  const C = await tab('C');
  await C.evaluate((c) => G.net.join(c), a.code);
  await until(
    'C is in',
    async () => humans(await see(C)) === 3 && humans(await see(A)) === 3 && humans(await see(B)) === 3,
  );
  let c = await see(C);
  assert(c.pl.find((x) => x.id === a.me).score >= sc + 5);
  assert(Math.abs(c.time - (await see(A)).time) < 1.5);
  assert.equal(c.pl.length, (await see(A)).pl.length);
  ok('late joiner has score and clock');

  // a hostile page, straight on the channel
  const H = await context.newPage();
  await H.goto(base + 'style.css');
  await H.evaluate((room) => {
    const ch = new BroadcastChannel('mm:' + room),
      post = (k, s) => ch.postMessage({ f: window.id, k, s });
    let n = 0;
    const raw = (window.raw = (s) => post('d', s)),
      j = (window.j = (...ev) => raw(JSON.stringify([Math.round(performance.now()), null, ev])));
    window.st = (l) => raw(JSON.stringify([Math.round(performance.now()), l, []]));
    window.post = post;
    // a new face each time, or being muted would hide what the later messages do
    window.enter = async () => {
      if (n) post('out');
      window.id = 'HostileHost' + ++n;
      post('in', { at: Date.now() + 1e6 });
      await new Promise((r) => setTimeout(r, 200));
      j(['hi', { v: PROTOCOL, n: 'Hostile', look: { char: 0, fit: 0, skin: 0 } }]);
      await new Promise((r) => setTimeout(r, 500));
      st([[0, 0, 0, 0, 0, 0, 0, 0, 0, 100, 0, 0, 1]]);
    };
  }, a.code);
  await H.evaluate(() => window.enter());
  await until('hostile page gets a seat like anyone', async () => humans(await see(A)) === 4);
  const n = await H.evaluate(
    async ([A, B]) => {
      const { j, raw, st } = window,
        p = [0, 1, 0];
      let id;
      const list = () => [
        () => j(['score', { id, n: 50, total: 9999 }]),
        () => j(['over', { ranks: [] }]),
        () => j(['golden', { id }]),
        () => j(['chaosgo', { k: 'nuke' }]),
        () => j(['rematch', { s: 1 }]),
        () => j(['rebuild', { b: 1 }]),
        () => j(['take', { i: 1, id }]),
        () => j(['pow', { i: 1, id, g: 'shield', k: 'rage', p, t: 1 }]),
        () => j(['pow', { i: 99, id, g: 'x', k: '__proto__', p, t: -1 }]),
        () => j(['crate', { i: 1, p, k: 'nuke' }]),
        () => j(['veh', { i: 1, k: 'tank', p }]),
        () => j(['sync', { t: 1, end: 1, phase: 'results', rows: [], golden: null, round: 99 }]),
        () => j(['init', { world: 'x', mods: {} }]),
        () => j(['die', { id: B, by: id, p }]),
        () => j(['hurt', { id: B, dmg: 1, hp: 1, by: id }]),
        () => j(['spawn', { id: A, p }]),
        () => j(['status', { id: B, k: 'ice', t: 5 }]),
        () => j(['hit', { to: B, by: A, dmg: 100, w: 'sniper' }]),
        () => j(['hit', { to: B, by: id, dmg: 1e9, w: 'rpg' }]),
        () => j(['hit', { to: B, by: id, dmg: -50, w: 'rpg' }]),
        () => j(['hit', { to: B, by: id, dmg: 90, w: 'sniper' }]), // never fired one
        () => j(['hit', { to: B, by: id, dmg: 100, w: '__proto__' }]),
        () => j(['hit', { to: 'constructor', by: id, dmg: 10, w: 'rpg' }]),
        () => raw('[5,null,[["boom",{"p":[1e999,0,0],"r":5,"by":"' + id + '"}]]]'),
        () => j(['boom', { p, r: 1e6, by: id }]),
        () => j(['boom', { p, r: 29, by: id, w: 'nuke' }]),
        () => j(['brk', { i: Array(5000).fill(1) }]),
        () =>
          raw(
            '[5,null,[["hi",{"__proto__":{"polluted":1},"v":4,"n":[0,0],"look":{"char":0,"fit":0,"skin":0},"constructor":{"prototype":{"polluted":1}}}]]]',
          ),
        () => raw('[5,null,[["init",{"world":null,"mods":{"rules":{"__proto__":{"polluted":1}}}}]]]'),
        () => j(['__proto__', {}]),
        () => j(['constructor', {}]),
        () => j(['toString', null]),
        () => raw('{{{'),
        () => raw(''),
        () => raw('['.repeat(2000)),
        () => raw(123),
        () => raw({ a: 1 }),
        () => raw('"s"'),
        () => raw('[1e400,null,[]]'),
        () => raw('[1,null,' + '['.repeat(500) + ']'.repeat(500) + ']'),
        () => st([[A, ...p, 0, 0, 0, 0, 0, 100, 0, 0, 1]]),
        () => st([[0, 1e5, 0, 0, 0, 0, 0, 0, 0, 100, 0, 0, 1]]),
        () => st([[0, null, 0, 0, 0, 0, 0, 0, 0, 100, 0, 0, 1]]),
        () => st('x'),
        () => st([[0]]),
        () => j(['brings', { id: B, l: ['speed'] }]),
        () => j(['brings', { id, l: Array(500).fill('rage') }]),
        () => j(['brings', { id, l: ['<img>', 5, null] }]),
        () => j(['emote', { id, k: '<img src=x onerror=alert(1)>' }]),
        () => j(['hi', { v: PROTOCOL, n: ['<b>', 'x'], look: {} }]),
        () => j(['shot', { id, w: 'rpg', o: [80, 80, 80], d: [0, 0, 1] }]),
        () => j(['hit', { to: B, by: id, dmg: 400, w: 'fall' }]),
        () => j(['hit', { to: B, by: id, dmg: 200 }]),
        () => j(['hit', { to: B, by: id, dmg: 70, w: 'tank' }]), // no such weapon, no weapon, not driving
        () => j(['hit', { to: B, by: id, dmg: 0, w: 'minigun', dir: [0, 1, 0], k: 90 }]), // a push without a shot
        () =>
          j(
            ['shot', { id, w: 'nuke', o: [0, 2, 0], d: [0, 0, 1], s: 1, x: A }],
            ['hit', { to: B, by: id, dmg: 255, w: 'nuke' }],
          ), // shooting one down is not firing one
        () => {
          for (let i = 0; i < 40; i++) j(['shot', { id, w: 'bees', o: [0, 2, 0], d: [0, 0, 1], s: i }]);
          j(['hit', { to: B, by: id, dmg: 400, w: 'bees' }]);
        },
        () => j(['spawn', { id, p }]),
        () => j(['die', { id, by: A, w: 'constructor', p }]),
        () => raw('x'.repeat(3e6)),
      ];
      // spread out, so that the count of bad messages is not what saves the others
      const n = ((id = 'x'), list().length);
      for (let i = 0; i < n - 1; i++) {
        if (i % 7 === 0) await window.enter();
        id = window.id;
        list()[i]();
        await new Promise((r) => setTimeout(r, 60));
      }
      await window.enter();
      return n;
    },
    [a.me, b.me],
  );
  await wait(500);
  let a2 = await see(A),
    b2 = await see(B);
  c = await see(C);
  assert(a2.host && !b2.host && b2.hostId === a.me && c.hostId === a.me);
  assert(b2.time > 5 && b2.mode === 'match');
  assert(a2.pl.every((x) => x.score < 60));
  assert(me(b2).alive && me(b2).hp > 60, 'B unharmed');
  for (const p of [A, B, C])
    assert.equal(await p.evaluate(() => ({}).polluted === undefined && !document.querySelector('img[onerror]')), true);
  ok(n + ' kinds of bad messages ignored');
  await H.evaluate(() => {
    window.raw('x'.repeat(3e6));
    window.fl = setInterval(() => {
      for (let i = 0; i < 300; i++) window.j(['boom', { p: [0, 0, 0], r: 3, by: window.id }]);
    }, 50);
  });
  await until(
    'flooder thrown out',
    async () => (await Promise.all([A, B, C].map((p) => p.evaluate(() => G.net.blocked.size)))).every((n) => n === 1),
    25000,
  );
  await H.evaluate(() => {
    clearInterval(window.fl);
    window.j(['hi', { v: PROTOCOL, n: 'Hostile', look: { char: 0, fit: 0, skin: 0 } }]);
  });
  await wait(800);
  a2 = await see(A);
  assert.equal(humans(a2), 3);
  assert((await see(B)).on && (await see(C)).on);
  await H.evaluate(() => window.post('out'));
  await H.close();
  ok('flooder dropped for the session');

  // somebody who takes hits and never falls. They are hit hard for a while, an honest player would be gone long ago
  const U = await context.newPage();
  await U.goto(base + 'style.css');
  await U.evaluate((room) => {
    const ch = new BroadcastChannel('mm:' + room),
      id = 'NeverFalls1',
      post = (window.post = (k, s) => ch.postMessage({ f: id, k, s })),
      say = (st, ev) => post('d', JSON.stringify([Math.round(performance.now()), st, ev]));
    ch.onmessage = (e) => {
      if (e.data.k === 'c' && e.data.s === 'kick ' + id) window.kicked = true;
    };
    post('in', { at: Date.now() + 1e6 });
    setTimeout(() => say(null, [['hi', { v: PROTOCOL, n: 'Hostile', look: { char: 0, fit: 0, skin: 0 } }]]), 200);
    setInterval(() => say([[0, 3, 0, 3, 0, 0, 0, 0, 0, 100, 0, 0, 1]], []), 100);
  }, a.code);
  await until('U plays', () => A.evaluate(() => G.players.get('NeverFalls1')?.alive));
  // a few hits are nothing odd
  const shootU = (p, n) =>
    p.evaluate(async (n) => {
      for (let i = 0; i < n; i++) {
        const u = G.players.get('NeverFalls1');
        if (!u) return;
        u.safe = 0;
        G.rules.hit(u, 100, { by: G.self(), w: 'rpg' });
        await new Promise((r) => setTimeout(r, 60));
      }
    }, n);
  await shootU(A, 4);
  await wait(300);
  assert(await A.evaluate(() => G.players.has('NeverFalls1')));
  await shootU(A, 20);
  await until('thrown out', () => U.evaluate(() => window.kicked));
  assert(!(await see(A)).pl.some((x) => x.id === 'NeverFalls1'));
  assert((await see(B)).on && (await see(C)).on);
  await U.evaluate(() => post('out'));
  await U.close();
  ok('somebody who never falls is thrown out');

  // host leaves
  const t0 = Date.now();
  await A.evaluate(() => {
    G.net.leave();
  });
  await until('B is host', async () => (await see(B)).host && (await see(C)).hostId === b.me, 2000);
  ok('next host in ' + (Date.now() - t0) + ' ms');
  a2 = await see(A);
  assert(!a2.on && a2.me === 'me' && a2.mode === 'menu');
  await wait(1200);
  b2 = await see(B);
  c = await see(C);
  assert.equal(humans(b2), 2);
  assert(b2.pl.length >= 8);
  assert.equal(c.pl.length, b2.pl.length);
  assert(c.pl.filter((x) => x.bot).every((x) => x.owner === b.me));
  assert(c.time > 5);
  ok('bots and clock go on');
  // the old host comes back as a guest
  await A.evaluate((c) => G.net.join(c), a.code);
  await until('A is back', async () => humans(await see(B)) === 3 && !(await see(A)).host);
  ok('old host rejoins as guest');
  // tab closed
  await B.close();
  await until(
    'A or C takes over',
    async () => {
      const x = await see(A),
        y = await see(C);
      return x.hostId === y.hostId && x.host !== y.host && humans(x) === 2;
    },
    9000,
  );
  ok('closed tab handled');
  // rematch: the host starts again, the guest follows
  const hostTab = (await see(A)).host ? A : C,
    guest = hostTab === A ? C : A;
  await hostTab.evaluate(() => {
    for (const p of G.players.values()) p.score = 9;
    G.start('match', { map: G.mapId });
  });
  await until('guest follows a rematch', async () => {
    const x = await see(hostTab),
      y = await see(guest);
    return (
      x.time < 12 &&
      Math.abs(x.time - y.time) < 1.5 &&
      humans(x) === 2 &&
      humans(y) === 2 &&
      y.pl.every((q) => q.score < 9)
    );
  }).catch(async (e) => {
    for (const p of [hostTab, guest]) console.log(JSON.stringify(await see(p)).slice(0, 700));
    throw e;
  });
  ok('rematch');
  for (const p of [A, C]) await p.evaluate(() => G.net.leave());

  // a host that makes up points, or ends the match when it likes: the guest moves on to another room
  for (const [what, cheat] of [
    [
      'points',
      () => {
        window.ch = setInterval(() => {
          G.self().score = Math.min(95, G.self().score + 30);
        }, 700);
      },
    ],
    [
      'the end',
      () => {
        G.self().score = 99;
        G.send('over', { ranks: [{ id: G.me, score: 99, splats: 1, deaths: 0 }] });
      },
    ],
  ]) {
    assert.equal(await A.evaluate(() => G.net.host(true)), true);
    const code = (await see(A)).code;
    assert.equal(await C.evaluate((c) => G.net.join(c), code), true);
    await until('guest plays', async () => humans(await see(C)) === 2);
    const liar = (await see(A)).me;
    await wait(2500);
    assert((await see(C)).on, 'an honest host is fine');
    await A.evaluate(cheat);
    await until(
      'guest left, ' + what,
      async () => {
        const s = await see(C);
        return !s.on || s.code !== code;
      },
      9000,
    );
    assert(await C.evaluate((id) => G.net.blocked.has(id), liar));
    await A.evaluate(() => {
      clearInterval(window.ch);
      G.net.leave();
    });
    await C.evaluate(() => G.net.leave());
  }
  ok('guests leave a lying host');

  // bad code, then public play: both meet, and a full lobby sends people on
  assert.equal(await A.evaluate(() => G.net.join('ab')), false);
  assert.equal(await A.evaluate(() => G.net.join('BBBBB')), false);
  assert.equal((await see(A)).st, 'failed');
  assert.equal(await A.evaluate(() => G.net.quick()), true);
  assert.equal(await C.evaluate(() => G.net.quick()), true);
  await until(
    'quick players meet',
    async () =>
      humans(await see(A)) === 2 && humans(await see(C)) === 2 && (await see(A)).hostId === (await see(C)).hostId,
    12000,
  );
  ok('quick match');
  const F = await context.newPage();
  await F.goto(base + 'style.css');
  await F.evaluate(
    (code) => {
      for (let i = 0; i < 10; i++) {
        const ch = new BroadcastChannel('mm:' + code),
          id = 'FillerFill' + i,
          post = (k, s, to) => ch.postMessage({ f: id, k, s, to }),
          me = { at: Date.now() + 1e5 + i, away: 0, n: 3 };
        const say = () =>
          post(
            'd',
            JSON.stringify([
              Math.round(performance.now()),
              null,
              [['hi', { v: PROTOCOL, n: 'Hostile', look: { char: 0, fit: 0, skin: 0 } }]],
            ]),
          );
        ch.onmessage = (e) => {
          if (e.data.k === 'in') post('ok', me, e.data.f);
        };
        post('in', me);
        setInterval(say, 900);
      }
    },
    (await see(A)).code,
  );
  await until('room is full', async () => humans(await see(A)) === 12);
  assert.equal((await see(A)).pl.length, 12);
  const D = await tab('D');
  assert.equal(await D.evaluate(() => G.net.quick()), true);
  const d = await room(D);
  assert(
    d.random && d.host && d.people.length === 1 && (await see(D)).code !== (await see(A)).code && !(await see(D)).on,
  );
  ok('full room: moved on to the next');
  for (const p of [A, C, D])
    await p.evaluate(() => {
      G.net.leave();
      G.net.leave();
    });
  await wait(300);
  assert((await see(A)).st === 'off');
  console.log(steps + ' checks passed');
  async function duels() {
    // the book of the one who does not run the duel, on its own
    assert.deepEqual(
      await A.evaluate(async () => {
        const { Referee } = await import('/js/net/referee.js'),
          keep = G.players,
          me = G.me,
          real = performance.now.bind(performance);
        let skip = 0;
        performance.now = () => real() + skip * 1000;
        G.me = 'me1';
        G.players = new Map([
          ['me1', { id: 'me1' }],
          ['foe', { id: 'foe' }],
        ]);
        const book = (f) => {
            const r = new Referee();
            r.start({ n: 1 });
            f?.(r);
            return r;
          },
          say = (r, win, why) => r.end({ n: 1, win, why }),
          back = (r, o) => r.back({ round: 1, wins: {}, phase: 'end', win: null, ...o }),
          out = {};
        out.fake = say(book(), 'foe', 'splat');
        out.fell = say(
          book((r) => r.died('me1')),
          'foe',
          'splat',
        );
        out.early = say(book(), 'foe', 'time');
        out.gift = say(book(), 'me1', 'left');
        // back after a broken line, while the other one kept the clock
        out.backSplat = say(
          book((r) => back(r, { phase: 'fight' })),
          'foe',
          'splat',
        );
        out.backTime = say(
          book((r) => back(r, { phase: 'fight' })),
          'foe',
          'time',
        );
        out.clock = say(
          book((r) => {
            back(r, { keep: { t: 0 } });
            r.start({ n: 1 });
          }),
          'foe',
          'time',
        );
        out.two = back(book(), { round: 2, wins: { foe: 2 } });
        out.stolen = book((r) => {
          r.wins.set('me1', 2);
        }).back({ round: 2, wins: { me1: 1 }, phase: 'fight' });
        // an honest one: forty seconds before the break, thirty five after
        const r = book((r) => r.hurt({ id: 'me1', by: 'foe', dmg: 60 }));
        skip += 40;
        back(r, { keep: { t: 35 } });
        skip += 9;
        r.start({ n: 1 });
        skip += 38;
        out.honest = say(r, 'foe', 'time');
        G.players = keep;
        G.me = me;
        performance.now = real;
        return out;
      }),
      {
        fake: false,
        fell: true,
        early: false,
        gift: true,
        backSplat: false,
        backTime: false,
        clock: false,
        two: false,
        stolen: false,
        honest: true,
      },
    );
    ok('made up round wins are refused, also after a broken connection');
    const duel = (p) =>
      p.evaluate(() => {
        const d = G.rules.duel;
        return d && { n: d.n, phase: d.phase, wins: d.wins, load: d.load, win: d.win, why: d.why, left: d.left };
      });
    const fight = (n, ...l) =>
      until(
        'round ' + n,
        async () => (await Promise.all(l.map(duel))).every((d) => d?.n === n && d.phase === 'fight'),
        12000,
      );
    const shoot = (p, to) =>
      p.evaluate(async (to) => {
        const me = G.self(),
          w = G.rules.duel.load[1],
          [rate, most] = (await import('/js/net/guard.js')).fair(w);
        G.players.get(to).safe = 0;
        for (let i = 0; i < 60 && G.players.get(to)?.alive; i++) {
          G.send('shot', { id: me.id, w, o: [me.p.x, me.p.y + 1, me.p.z], d: [0, 0, 1], s: 1 });
          G.rules.hit(to, Math.min(80, most * 0.9), { by: me, w, head: false });
          await new Promise((r) => setTimeout(r, Math.max(60, 1150 / rate)));
        }
      }, to);
    assert.equal(await A.evaluate(() => G.net.host(false, 'duel')), true);
    const code = (await see(A)).code,
      B = await tab('B'),
      C = await tab('C');
    assert.equal(await B.evaluate((c) => G.net.join(c), code), true);
    await together(A, B);
    await until('both there', async () => (await see(A)).pl.length === 2 && (await see(B)).pl.length === 2);
    let a = await see(A),
      b = await see(B);
    assert(a.mode === 'duel' && b.mode === 'duel' && a.pl.concat(b.pl).every((x) => !x.bot));
    assert.equal(await B.evaluate(() => G.net.kind), 'duel');
    ok('the code opens a duel, without bots');
    assert.equal(await C.evaluate((c) => G.net.join(c), code), false);
    assert.equal(await C.evaluate(() => G.net.why), 'full');
    ok('a third one stays outside');
    await fight(1, A, B);
    assert.deepEqual((await duel(A)).load, (await duel(B)).load);
    // what belongs to a match does nothing here, not even from the host
    await A.evaluate(() => {
      for (const [t, d] of [
        ['chaos', { k: 'nuke', at: 1, s: 1 }],
        ['chaosgo', { k: 'nuke', s: 1 }],
        ['golden', { id: G.me }],
        ['crate', { i: 1, p: [0, 0, 0], k: 'nuke' }],
        ['over', { ranks: [] }],
      ])
        G.net.broadcast(t, d);
    });
    await wait(400);
    assert(await B.evaluate(() => G.net.status === 'on' && G.phase === 'play' && !G.self().golden && !G.chaos?.cur));
    const same = async (n, A, B, win) =>
      until('both count ' + n, async () => {
        const x = await duel(A),
          y = await duel(B);
        return x.win === win && y.win === win && x.wins[win] === y.wins[win] && x.wins[win] > 0;
      });
    await shoot(A, b.me);
    await same(1, A, B, a.me);
    await fight(2, A, B);
    await shoot(B, a.me);
    await same(2, A, B, b.me);
    ok('rounds won count the same on both sides');
    if (real) {
      // the arena: broken the same on both sides, whole again, and deaf to what was said about the round before
      const arena = (p) => p.evaluate(() => G.world.state()),
        both = async (n) =>
          until(
            n,
            async () => {
              const x = await arena(A);
              return x === (await arena(B)) && x;
            },
            8000,
          );
      await fight(3, A, B);
      const whole = await both('same arena');
      await A.evaluate(() => {
        const g = G.world;
        window.late = [];
        const f = G.net.broadcast;
        G.net.broadcast = (t, d) => {
          if (t === 'brk') late.push(JSON.parse(JSON.stringify(d)));
          f(t, d);
        };
        for (const [x, y, z] of [
          [0, 1, 0],
          [3, 1, 4],
          [-3, 1, -4],
          [5, 1, 0],
          ...g.spawns.map((s) => [s.x, s.y + 1, s.z]),
        ])
          for (let a = 0; a < 8; a++) {
            const h = g.ray(G.V(x, y + a * 0.2, z), G.V(Math.cos(a), 0, Math.sin(a)), 30);
            if (h?.b >= 0) g.chip(h, 999);
          }
      });
      await wait(600);
      const broken = await both('same holes');
      assert.notEqual(broken, whole);
      const late = await A.evaluate(() => late);
      assert(late.length > 0, 'something broke');
      await shoot(A, b.me);
      await fight(4, A, B);
      assert.equal(await both('whole again'), await arena(A));
      const before = await arena(B);
      await A.evaluate(() => {
        for (const d of late.splice(0)) G.net.broadcast('brk', d);
      });
      await wait(600);
      assert.equal(await arena(B), before);
      assert.equal(await B.evaluate(() => G.net.status), 'on');
      ok('both agree on the arena, ' + late.length + ' late breaks ignored');
    }
    // the host leaves, whoever stays wins
    await fight(real ? 4 : 3, A, B);
    await A.evaluate(() => G.net.leave());
    await until(
      'B wins',
      async () => {
        const d = await duel(B);
        return d.left && d.win === b.me;
      },
      5000,
    );
    await until('results', () => B.evaluate(() => G.phase === 'results'));
    assert((await see(B)).host);
    ok('the other one leaves: a win');
    // a new opponent starts from zero
    assert.equal(await A.evaluate((c) => G.net.join(c), code), true);
    await fight(1, A, B);
    a = await see(A);
    assert.deepEqual(Object.values((await duel(A)).wins), [0, 0]);
    ok('the next opponent starts from zero');
    // a guest that says it runs things
    await A.evaluate(() => G.net.broadcast('duelend', { n: 1, win: G.me, why: 'splat' }));
    await wait(500);
    assert.equal((await duel(B)).phase, 'fight');
    // a host that gives itself a round
    await B.evaluate(() => G.send('duelend', { n: 1, win: G.me, why: 'splat' }));
    await until('A walks out', async () => (await see(A)).code !== code, 4000);
    assert(await A.evaluate((id) => G.net.blocked.has(id), b.me));
    for (const p of [A, B]) await p.evaluate(() => G.net.leave());
    for (const lie of [
      { n: 1, why: 'time' },
      { n: 1, why: 'left' },
      { n: 4, why: 'splat' },
    ]) {
      assert.equal(await C.evaluate(() => G.net.host(false, 'duel')), true);
      const code2 = (await see(C)).code;
      assert.equal(await B.evaluate((c) => G.net.join(c), code2), true);
      await together(C, B);
      await fight(1, B, C);
      await C.evaluate((l) => G.net.broadcast('duelend', { ...l, win: G.me }), lie);
      await until('B walks out: ' + lie.why, async () => (await see(B)).code !== code2, 4000);
      for (const p of [B, C]) await p.evaluate(() => G.net.leave());
    }
    ok('a host that invents a round win sits alone');
    // quick play: each kind has its own queue
    for (const [p, k] of [
      [A, 'duel'],
      [C, 'match'],
      [B, 'duel'],
    ])
      assert.equal(await p.evaluate((k) => G.net.quick(k), k), true);
    await until(
      'duellists meet or wait',
      async () => {
        const x = await see(A),
          y = await see(B),
          z = await see(C);
        return (
          x.mode === 'duel' &&
          y.mode === 'duel' &&
          z.mode === 'menu' &&
          z.code !== x.code &&
          z.code !== y.code &&
          x.code === y.code &&
          humans(x) === 2 &&
          humans(y) === 2 &&
          (await room(C)).random
        );
      },
      20000,
    );
    ok('quick duel and quick match never mix');
    for (const p of [A, B, C]) await p.evaluate(() => G.net.leave());
    // whoever is left alone goes back to waiting in the same room, also when the fight never began
    await A.evaluate(() => G.net.host(false, 'duel'));
    const c3 = (await see(A)).code;
    await B.evaluate((c) => G.net.join(c), c3);
    await together(A, B);
    await until('B is in', async () => (await see(B)).on);
    await B.evaluate(() => G.net.leave());
    await until(
      'A waits again',
      async () => {
        const x = await room(A);
        return x?.host && x.people.length === 1 && (await see(A)).code === c3;
      },
      3000,
    );
    assert.equal((await see(A)).mode, 'menu');
    await B.evaluate((c) => G.net.join(c), c3);
    await together(A, B);
    await fight(1, A, B);
    await B.evaluate(() => G.net.leave());
    await until('A won', () => A.evaluate(() => G.phase === 'results'), 9000);
    await A.evaluate(() => {
      G.start('duel');
    });
    await until('the lobby after that', () => room(A), 3000);
    ok('left alone in a 1v1: back to the lobby');
    await A.evaluate(() => G.net.leave());
  }
});
