// Splash bay checks: node dev/test.sea.js [swim boats vinyl bots]. Steps the game by hand, as test.horror.js does.
const run = require('./run.js'),
  setup = require('./horror.page.js');

const swim = async () => {
  const { ok, step, key, begin } = T;
  const me = await begin('sea', 'match');
  G.chaos.pause = true;
  G.bots.fill(0);
  const deep = G.world.map.deep,
    at = (x, y, z, yaw) => {
      G.player.teleport(G.V(x, y, z), yaw);
      me.v.set(0, 0, 0);
      me.pitch = 0;
    };
  // open water between the yacht and the edge of the map
  at(41, deep - 1.5, 18, 0);
  step(20);
  ok('over deep water I swim', me.move == 'swim', me.move);
  ok(
    'and do not drown in 20 s',
    me.alive && me.hp == me.maxHp && me.p.y > deep - 2.2,
    `${me.hp} hp at ${me.p.y.toFixed(1)}`,
  );
  const from = me.p.z;
  key({ fwd: 1 });
  step(2);
  key();
  ok('swimming forward moves', from - me.p.z > 10 && me.move == 'swim', (from - me.p.z).toFixed(1) + ' m');
  // west, into a stepping pad that stands like a dock at 5
  at(41, deep - 1.5, 4, Math.PI / 2);
  step(0.5);
  let top = me.p.y,
    every = 0;
  key({ fwd: 1, jump: true });
  step(2.5, () => {
    G.input.jumpHit = (every += T.DT) > 0.4;
    if (G.input.jumpHit) every = 0;
    top = Math.max(top, me.p.y);
  });
  key();
  ok('jump at a dock gets out of the water', top > deep, 'up to ' + top.toFixed(1));
};

const boats = async () => {
  const { ok, step, key, begin } = T;
  const me = await begin('sea', 'match');
  G.chaos.pause = true;
  G.bots.fill(0);
  step(1);
  const deep = G.world.map.deep,
    all = G.vehicles.list.filter((v) => v.kind == 'boat');
  ok('the speedboats are there', all.length >= 2, all.length);
  ok(
    'and float at the height of the sea',
    all.every((v) => !v.dead && Math.abs(v.p.y - deep) < 0.4),
    all.map((v) => v.p.y.toFixed(2)).join(),
  );
  const v = all[0];
  if (!v) return;
  // a long straight run along the edge
  v.p.set(41.6, v.p.y, 36);
  v.v.set(0, 0, 0);
  v.yaw = 0;
  G.player.teleport(v.p.clone(), 0);
  G.vehicles.enter(me);
  step(0.1);
  ok('I can get in', G.vehicles.of(me.id) === v && me.move == 'ride');
  const from = v.p.clone();
  key({ fwd: 1 });
  step(3);
  key();
  const far = Math.hypot(v.p.x - from.x, v.p.z - from.z);
  ok('3 s of gas drive more than 15 m', far > 15, far.toFixed(1) + ' m');
  G.vehicles.exit(me);
  step(0.1);
  ok('and out again', !G.vehicles.of(me.id));
};

const vinyl = async () => {
  const { ok, step, begin } = T;
  const me = await begin('sea', 'match');
  G.chaos.pause = true;
  G.bots.fill(0);
  let pad = null;
  for (let x = 28; x < 40 && !pad; x++)
    for (let z = -4; z < 10 && !pad; z++)
      if (
        [
          [0, 0],
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
        ].every(([i, k]) => G.world.soft(G.V(x + i + 0.5, 5, z + k + 0.5)))
      )
        pad = [x + 0.5, z + 0.5];
  ok('a pad lies on the water', !!pad);
  G.player.teleport(G.V(pad[0], 12, pad[1]), 0);
  me.v.set(0, 0, 0);
  let landed = false,
    up = 0;
  step(3, () => {
    if (me.p.y < 5.6) landed = true;
    if (landed) up = Math.max(up, me.v.y);
  });
  ok('and throws up who falls on it', landed && up > 6, up.toFixed(1) + ' m/s');
};

const bots = async () => {
  const { ok, step, begin } = T;
  await begin('sea', 'match');
  G.chaos.pause = true;
  const deep = G.world.map.deep,
    under = new Map(),
    swam = new Set();
  let most = 0,
    who = '';
  T.DT = 1 / 30;
  step(
    60,
    () => {
      for (const p of G.players.values()) {
        if (!p.bot) continue;
        if (p.move == 'swim') swam.add(p.id);
        // the eyes below the surface
        const t = p.alive && deep - p.p.y > p.eye * (p.scale || 1) ? (under.get(p.id) || 0) + T.DT : 0;
        under.set(p.id, t);
        if (t > most) {
          most = t;
          who = p.name;
        }
      }
    },
    ['fx', 'audio', 'ui'],
  );
  T.DT = 1 / 60;
  ok('bots go swimming', swam.size > 0, swam.size);
  ok('and none stays under water for 20 s', most < 20, most.toFixed(1) + ' s ' + who);
};

run({ url: '?mode=match&map=sea', w: 480, h: 270 }, async (page) => {
  const want = process.argv.slice(2);
  await page.evaluate(setup);
  for (const [name, f] of Object.entries({ swim, boats, vinyl, bots })) {
    if (want.length && !want.includes(name)) continue;
    const out = await page.evaluate(
      `(async () => { T.out = []; await (${f})(); T.ok('${name}: no script errors', !T.errs.size, [...T.errs].join(', ')); return T.out; })()`,
    );
    console.log(out.join('\n'));
    if (out.some((l) => l.startsWith('FAIL'))) process.exitCode = 1;
  }
});
