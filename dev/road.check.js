// node dev/road.check.js [table]   the reward road in plain node, no browser: order, prices, what is yours, broken saves, how long it takes
const { register } = require('module'),
  { pathToFileURL } = require('url'),
  path = require('path');
const ROOT = pathToFileURL(path.join(__dirname, '..') + path.sep).href;
register(
  'data:text/javascript,' +
    encodeURIComponent(`export const resolve = (s, c, n) => s == 'three' ? { url: '${ROOT}lib/three.module.min.js', format: 'module', shortCircuit: true } : n(s, c);
export const load = async (u, c, n) => u.endsWith('.ts') ? n(u, { ...c, format: 'module-typescript' }) : u.startsWith('${ROOT}src/') || u.startsWith('${ROOT}js/') ? { format: 'module', shortCircuit: true, source: (await import('fs')).readFileSync(new URL(u)) } : n(u, c);`),
);
let bad = 0;
const ok = (name, pass, note = '') => {
  if (!pass) bad++;
  console.log((pass ? 'pass  ' : 'FAIL  ') + name + (pass ? '' : '  ' + JSON.stringify(note).slice(0, 400)));
};
const doubles = (l) => l.filter((x, i) => i && x.kind == l[i - 1].kind).length;

(async () => {
  const CORE = await import(ROOT + 'src/core.ts'),
    { G } = CORE,
    R = await import(ROOT + 'src/road.ts');
  const fresh = (d = {}) => {
    G.save.data = { ...structuredClone(d), ...R.clean(d) };
    R.fresh.length = 0;
    return G.save.data;
  };
  const l = R.items(),
    n = l.length,
    last = l.at(-1);

  // ---------- the list ----------
  ok(
    'everything once, and nothing you start with',
    new Set(l.map((x) => x.id)).size == n && !l.some((x) => R.START.includes(x.id)),
  );
  const most = Math.max(...[...new Set(l.map((x) => x.kind))].map((k) => l.filter((x) => x.kind == k).length));
  ok('never two of a kind in a row', doubles(l) <= Math.max(0, most * 2 - 1 - n), l.map((x) => x.kind).join(' '));
  ok(
    'all kinds early on',
    new Set(l.slice(0, Math.ceil(n / 3)).map((x) => x.kind)).size >= 4,
    l.slice(0, n / 3).map((x) => x.id),
  );
  ok(
    'prices only go up, in even numbers',
    l.every((x, i) => x.price % 5 == 0 && x.price > (l[i - 1]?.price || 0)),
  );
  // as long as it will be: about 50 guns and skins, and a few of the rest
  const some = (kind, n) => Array.from({ length: n }, (_, i) => ({ kind, key: kind + i, name: '' })),
    sizes = { gun: 50, skin: 49, avatar: 5, power: 6, streak: 2 };
  const long = R.mix(Object.entries(sizes).map(([k, n]) => some(k, n))),
    gap = Object.keys(sizes).map((k) => {
      let g = 0,
        at = -1;
      long.forEach((x, i) => {
        if (x.kind == k) {
          g = Math.max(g, i - at);
          at = i;
        }
      });
      return g;
    });
  ok('a long road is mixed too', !doubles(long) && long.length == 112, doubles(long));
  ok('no kind is gone for too long', gap[0] < 6 && gap[1] < 6, gap);
  ok(
    'one kind alone still works',
    R.mix([some('gun', 4), []]).length == 4 && R.mix([some('gun', 9), some('skin', 2)]).length == 11,
  );

  // ---------- what is yours ----------
  const all = () => {
    while (R.unlock());
  };
  let d = fresh();
  ok(
    'a new player has four guns and one of the rest',
    R.owned('gun').length == 4 &&
      R.owned('power').length == 1 &&
      R.owned('streak').length == 1 &&
      R.owns('skin', 0) &&
      R.owns('avatar', 0) &&
      !R.owns('skin', 1),
  );
  ok('the first thing is next', R.next() == l[0]);
  R.earn(l[0].price - 1);
  ok('one banana short opens nothing', !R.unlock() && !R.owns(l[0].kind, l[0].key));
  R.earn(1);
  ok(
    'then you can open it, once',
    R.unlock() == l[0] && R.owns(l[0].kind, l[0].key) && !R.unlock() && R.fresh.length == 1 && R.wallet() == 0,
  );
  for (const k of new Set(l.map((x) => x.kind))) {
    const x = l.find((x) => x.kind == k);
    if (!x) continue;
    d = fresh({ bananas: x.price });
    all();
    ok(`a ${k} opens: ${x.name}`, R.owns(k, x.key) && R.next().price > x.price);
  }
  d = fresh({ bananas: last.price + 7 });
  all();
  ok('the whole road costs its last price', R.wallet() == 7, R.wallet());
  ok('the end of the road', !R.next() && l.every((x) => R.owns(x.kind, x.key)));
  d = fresh();
  d.all = true;
  ok('the secret code opens everything', !R.next() && l.every((x) => R.owns(x.kind, x.key)));
  // the road got longer or changed: what you have stays, whatever it costs now
  d = fresh({ bananas: 0, own: [last.id, 'gun:fromlater'] });
  all();
  ok(
    'nothing is ever taken away',
    R.wallet() == 0 && R.owns(last.kind, last.key) && d.own.includes('gun:fromlater') && R.next() == l[0],
  );
  for (const s of [
    { bananas: 'x', own: 5 },
    { bananas: -4, own: [null, {}, 'gun:<b>', 'skin:1', 7] },
    { bananas: 1e300 },
    { bananas: NaN, own: {} },
    { bananas: [], own: 'gun:rpg' },
  ]) {
    const c = R.clean(s);
    ok(
      'broken save ' + JSON.stringify(s),
      Number.isInteger(c.bananas) &&
        c.bananas >= 0 &&
        c.bananas <= 1e7 &&
        c.own.every((k) => typeof k == 'string' && !k.includes('<')) &&
        R.START.every((k) => c.own.includes(k)),
      c,
    );
  }

  // ---------- rank skins ----------
  const K = await import(ROOT + 'src/ranks.ts');
  ok('seven rank skins, one for each rank from Bronze up', Object.keys(K.SKINS).join() == '1,2,3,4,5,6,7', K.SKINS);
  ok('none of them is on the road', !l.some((x) => x.kind == 'skin' && K.tierOf(x.key)));
  d = fresh({ bananas: last.price, own: ['skin:' + K.SKINS[3]] });
  all();
  ok(
    'bananas never give a rank skin',
    Object.values(K.SKINS).every((i) => !R.owns('skin', i)),
  );
  d.rank = { best: 3 };
  ok(
    'a rank reached gives its skin and those below',
    [1, 2, 3].every((t) => R.owns('skin', K.SKINS[t])) && !R.owns('skin', K.SKINS[4]),
  );
  d.all = true;
  ok('the secret code does not give the others', !R.owns('skin', K.SKINS[7]));

  // ---------- weapon upgrades ----------
  const U = await import(ROOT + 'src/upgrades.ts');
  G.weapons = { defs: (await import(ROOT + 'src/weapons.ts')).DEFS };
  ok(
    'five steps of two for every gun, the two never the same',
    CORE.GUNS.every((k) => U.list(k).length == 5 && U.list(k).every((s) => s.length == 2 && s[0][0] != s[1][0])),
  );
  d = fresh({ bananas: 1000, ups: {} });
  ok(
    'bought in order, with what is left',
    U.buy('rpg') && U.buy('rpg') && U.buy('rpg') && R.wallet() == 50 && !U.buy('rpg') && U.level('rpg') == 3,
  );
  ok('and the road sees it', !!R.unlock() && R.wallet() == 50 - l[0].cost);
  d.bananas = 9000;
  ok('the fourth needs Gold', U.stop('rpg') == 'rank');
  d.rank = { best: 3 };
  ok('and then works', U.buy('rpg') && U.stop('rpg') == 'rank');
  d.rank.best = 5;
  ok('the last needs Diamond', U.buy('rpg') && U.stop('rpg') == 'done' && !U.buy('rpg'));
  G.me = 'me';
  const me = { id: 'me', w: 'minigun' },
    you = { id: 'you', w: 'minigun' };
  d.ups.minigun = [0, 0, 0];
  ok(
    "they change my gun and nobody else's",
    U.clipOf(me) == 113 &&
      U.clipOf(you) == 90 &&
      U.aimOf(me) == 0.7 &&
      U.aimOf(you) == 1 &&
      U.cdOf(me) == 1 &&
      U.hitOf('me', 'minigun') == 1,
  );
  d.bananas += 200;
  const before = R.wallet();
  ok(
    'changing your mind costs half',
    U.swap('minigun', 1) &&
      U.cdOf(me) == 0.85 &&
      U.aimOf(me) == 1 &&
      R.wallet() == before - U.COST[1] / 2 &&
      !U.swap('minigun', 3),
  );
  G.net = { opts: { ups: false } };
  ok('a lobby can switch them off', U.clipOf(me) == 90 && U.aimOf(me) == 1);
  G.net = null;
  ok(
    'broken upgrades',
    JSON.stringify(U.clean({ rpg: [0, 1, 0, 1, 0, 1], minigun: 'x', nope: [1], sniper: [], bees: [-1, 3] })) ==
      '{"rpg":[0,1,0,1,0],"bees":[0,3]}',
  );

  // ---------- how long it takes ----------
  // bananas of one match: collected + finish 10 + place 40, 25, 15. About five minutes each, so twelve an hour
  const WHO = { beginner: 40, average: 90, good: 145 },
    road = R.prices(112),
    at = (have, list) => list.filter((p) => p <= have).length;
  for (const [list, name] of [
    [road, 'road of 112'],
    [l.map((x) => x.price), 'road of ' + n],
  ]) {
    ok(name + ': one thing in the first match', at(WHO.beginner, list) >= 1);
    const hour = at(WHO.average * 12, list);
    ok(name + ': several in the first hour', hour >= 7 && hour <= 25, hour);
    const steps = [1, 2, 4, 8, 16, 32].map((h) => at(WHO.average * 12 * h, list) - at(WHO.average * 6 * h, list)); // each twice as long as the one before
    ok(name + ': the last one is a proud goal', list.at(-1) / WHO.good > 250, list.at(-1));
    ok(
      name + ': every step is longer',
      list.every((p, i) => i < 3 || p - list[i - 1] >= (list[i - 1] - list[i - 2]) * 0.8),
      steps,
    );
  }
  if (process.argv[2] == 'table') {
    console.log(
      '\nmatches needed' +
        Object.keys(WHO)
          .map((k) => k.padStart(10))
          .join(''),
    );
    for (const i of [1, 2, 3, 5, 8, 12, 20, 30, 45, 60, 80, 100, 112])
      console.log(
        `${String(i).padStart(4)} ${String(road[i - 1]).padStart(7)}  ` +
          Object.values(WHO)
            .map((w) => String(Math.ceil(road[i - 1] / w)).padStart(10))
            .join(''),
      );
    console.log(
      '\n' +
        l
          .map((x, i) => `${String(i + 1).padStart(3)} ${String(x.price).padStart(6)}  ${x.kind.padEnd(7)} ${x.name}`)
          .join('\n'),
    );
  }
  console.log(bad ? bad + ' failed' : 'all good');
  process.exit(bad ? 1 : 0);
})();
