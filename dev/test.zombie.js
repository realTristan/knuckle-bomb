// Zombies checks: node dev/test.zombie.js [waves down bots net]. Steps the game by hand, so it is much faster than real time.
const run = require('./run.js'), setup = require('./horror.page.js');

// the page: T from horror.page.js, and go() which steps the zombies too
const more = async () => {
  const Z = await import('/js/zombies.js');
  T.go = (sec, each, without) => T.step(sec, t => { each?.(t); Z.update(G, T.DT); }, without);
  T.zombies = async () => { await T.begin('stop', 'zombie'); G.chaos.pause = true; T.go(.5); return [G.zombies, G.self()]; };
  T.until = (done, sec, each, without) => { for (let t = 0; t < sec && !done(); t += .25) T.go(.25, each, without); return done(); };
  // splat a whole wave as it comes. Gives how many there were
  T.clear = (Z, me) => {
    let n = 0, deaf = 0;
    T.until(() => Z.s.phase != 'wave', 240, () => {
      me.safe = G.time + 1;
      for (const z of Z.list) if (z.alive) {
        if (![...G.targets()].includes(z)) deaf++;
        G.rules.hit(z, 1e4, { by: me, w: 'minigun' });
        if (z.alive) deaf++; else n++;
      }
    }, ['bots', 'fx', 'audio', 'ui']);
    return [n, deaf];
  };
};

const waves = async () => {
  const { ok, go, until } = T, [Z, me] = await T.zombies();
  ok('the map has its gates', G.world.map.gates?.length >= 8);
  ok('a short break first, and bots fill up to four', Z.s.phase == 'break' && Z.s.wave == 1 && G.players.size == 4, Z.s.phase);
  ok('wave one starts', until(() => Z.s.phase == 'wave' && Z.list.length, 12, null, ['bots']));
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

const down = async () => {
  const { ok, go } = T, [Z, me] = await T.zombies();
  const others = () => [...G.players.values()].filter(p => p != me);
  // nothing comes, and nobody moves by themselves
  const calm = () => { Z.s.until = G.time + 999; };
  const apart = () => { calm(); others().forEach((p, i) => p.p.set(me.p.x + 8 + i, me.p.y, me.p.z)); };
  const quiet = (sec, each) => go(sec, each, ['bots']);
  const fell = p => { p.safe = 0; G.rules.hit(p, 999, { w: 'zombie' }); };
  apart(); fell(me); quiet(.2, apart);
  ok('no health left: down, not splatted', Z.isDown(me) && me.alive && me.hp == 0);
  quiet(26, apart);
  ok('nobody comes: bled out', !me.alive && !Z.isDown(me));
  G.send('zbreak', { n: Z.s.wave + 1, until: G.time + 999 }); quiet(.5);
  ok('back at the next break', me.alive && me.hp == me.maxHp && !Z.isDown(me));
  const friend = others()[0];
  fell(me); quiet(3.4, () => { calm(); friend.p.copy(me.p).x += 1; });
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
  let [Z, me] = await T.zombies(), best = 0, games = 1, splats = 0;
  const bad = new Set(), marks = new Map(), stuck = new Set();
  G.on('zdie', () => splats++);
  T.DT = 1 / 30;
  for (let sec = 0; sec < 1200; sec += 10) {
    if (G.phase != 'play') { [Z, me] = await T.zombies(); games++; marks.clear(); }
    T.go(10, () => {
      best = Math.max(best, Z.s.wave);
      for (const p of G.players.values()) if (!isFinite(p.p.x + p.p.y + p.p.z)) bad.add('NaN ' + p.name);
      for (const z of Z.list) {
        if (!isFinite(z.p.x + z.p.y + z.p.z)) bad.add('NaN ' + z.k);
        const m = marks.get(z.id);
        if (!m || !z.alive || z.act == 'swing' || z.p.distanceTo(m.p) > 2) marks.set(z.id, { p: z.p.clone(), at: G.time });
        else if (G.time - m.at > 45) stuck.add(z.k + ' at ' + z.p.toArray().map(Math.round));
      }
    }, ['fx', 'audio', 'ui']);
  }
  T.DT = 1 / 60;
  ok('the bots get somewhere', best >= 3, `wave ${best}, ${splats} splats, ${games} games`);
  ok('no zombie is stuck', !stuck.size, [...stuck].slice(0, 5).join('; '));
  ok('no NaN', !bad.size, [...bad].join());
};

const net = async () => {
  const { ok, go } = T, [Z, me] = await T.zombies();
  const { EVENTS, HOST_ONLY } = await import('/js/net/schema.js'), { Guard } = await import('/js/net/guard.js');
  T.until(() => Z.list.length > 3, 30, () => { me.safe = G.time + 1; }, ['bots']);
  const a = Z.snapshot();
  Z.restore(JSON.parse(JSON.stringify(a)));
  const b = Z.snapshot(), flat = s => JSON.stringify({ ...s, l: [...s.l].sort((x, y) => x[0] - y[0]) });
  ok('snapshot and restore give the same state', a.l.length > 3 && flat(a) == flat(b));
  ok('what the host sends gets through', EVENTS.zs({ t: a.todo, l: a.l }) && EVENTS.zhit({ id: me.id, z: Z.list[0].id, dmg: 5, w: 'minigun', head: false, d: [0, 0, 1], k: 1 }));
  const hit = { id: me.id, z: Z.list[0].id, dmg: 5, k: 1 };
  ok('nonsense is refused', [
    EVENTS.zhit({ ...hit, dmg: 1e9 }), EVENTS.zhit({ ...hit, dmg: NaN }), EVENTS.zhit({ ...hit, z: '<x>' }),
    EVENTS.zs({ t: 1, l: [[1, 99, 0, 0, 0, 0, 0, 50, 0]] }), EVENTS.zs({ t: 1, l: Array(500).fill(a.l[0]) }),
    EVENTS.zbreak({ n: -1, until: 0 }), EVENTS.zdie({ id: 'z1', k: 'dragon', p: [0, 0, 0] }), EVENTS.zbite({ id: me.id, dmg: 1e6, d: [0, 0, 1], k: 0 }),
  ].every(x => x === undefined));
  const g = new Guard();
  ok('only the host says who is down or out', ['zbreak', 'zwave', 'zover', 'zdown', 'zup', 'zdie', 'zbite', 'zs'].every(t => HOST_ONLY.has(t) && g.event(t, { id: me.id }, me.owner, false) == 'bad'));
  ok('too much harm is refused', g.event('zhit', { ...hit, w: 'minigun', dmg: 399 }, me.owner, false) == 'bad');
  ok('harm without a shot is refused', g.event('zhit', { ...hit, w: 'rpg' }, me.owner, false) === false);
  const before = Z.s.wave;
  Z.restore({ phase: 'nonsense', wave: 1e9 });
  go(.1);
  ok('a broken snapshot changes nothing', Z.s.wave == before);
};

run({ url: '?mode=match', w: 480, h: 270 }, async page => {
  const want = process.argv.slice(2);
  await page.evaluate(setup);
  await page.evaluate(more);
  for (const [name, f] of Object.entries({ waves, down, bots, net })) {
    if (want.length && !want.includes(name)) continue;
    const out = await page.evaluate(`(async () => { T.out = []; T.errs.clear(); await (${f})(); T.ok('${name}: no script errors', !T.errs.size, [...T.errs].join(', ')); return T.out; })()`);
    console.log(out.join('\n'));
    if (out.some(l => l.startsWith('FAIL'))) process.exitCode = 1;
  }
});
