import * as THREE from 'three';
import { V, arr } from './core.ts';
import { KINDS } from './variants/list.ts';
import { forMode } from './options.ts';
import { need } from './things.ts';

// The modes that are a kind of normal match: picks the module, gives it its kit, teams and messages.
// Each kind is js/variants/<id>.js, its facts are in js/variants/list.js. Which one comes with the rules of the room, see js/options.js.
// G.variant is the module that runs, or null. Everybody else asks G.variants, never the module itself.
let G,
  X = null,
  id = '',
  root = null,
  want = '',
  wantData = null,
  over = false,
  sortT = 0,
  told = '',
  tellT = 0;
// host: how far each one has gone, and where they were, to know who played
const walked = new Map(),
  was = new Map();
const got: Record<string, any> = {},
  team = new Map(),
  score = [0, 0],
  TEAMC = ['#2f8bff', '#ff8a1e'],
  TEAMN = ['Blue', 'Orange'];
const facts = (k) => KINDS[k] || got[k]?.facts || {};
const P = (i) => G.players.get(i);
const fromHost = (from) => from === G.me || G.net?.hostId == null || from === G.net.hostId;

async function code(k) {
  if (k && !got[k] && (Object.hasOwn(KINDS, k) || k == 'adventure')) {
    try {
      got[k] = (await import(`./variants/${k}.ts`)).default;
    } catch (e) {
      console.warn('variant ' + k, e.message);
    }
  }
  return !k || !!got[k];
}
// with the sculpted things it brings, see js/things.js: `sculpts: ['heist']` in its module
async function load(k) {
  await code(k);
  await need(got[k]?.sculpts);
  return !k || !!got[k];
}
// one broken kind must not stop the whole match
let bad = 0;
function call(f, ...a) {
  const m = G.variant;
  if (typeof m?.[f] !== 'function') {
    return undefined;
  }
  try {
    return m[f](...a);
  } catch (e) {
    if (bad++ < 8) {
      console.error(id + '.' + f, e);
    }
  }
}

// ---------- teams ----------
const teamOf = (p) => {
  const i = typeof p === 'string' ? p : p?.id;
  return team.has(i) ? team.get(i) : -1;
};
const people = () => [...G.players.values()].filter((p) => !p.dummy);
const foe = (a, b) => a !== b && !(X?.sides && teamOf(a) >= 0 && teamOf(a) == teamOf(b));
// host: everybody has a side, people are spread first and bots even it out
function sort() {
  if (!X?.sides) {
    return;
  }
  const l = people(),
    n = [0, 0],
    h = [0, 0],
    put = (p, t) => {
      team.set(p.id, t);
      n[t]++;
      if (!p.bot) {
        h[t]++;
      }
    };
  for (const i of [...team.keys()]) {
    if (!P(i)) {
      team.delete(i);
    }
  }
  for (const p of l) {
    if (team.has(p.id)) {
      n[team.get(p.id)]++;
      if (!p.bot) {
        h[team.get(p.id)]++;
      }
    }
  }
  for (const p of l) {
    if (!p.bot && !team.has(p.id)) {
      put(p, h[0] != h[1] ? +(h[0] > h[1]) : +(n[0] > n[1]));
    }
  }
  for (const p of l) {
    if (!team.has(p.id)) {
      put(p, +(n[0] > n[1]));
    }
  }
  for (let i = 0; i < 4 && Math.abs(n[0] - n[1]) > 1; i++) {
    const big = +(n[1] > n[0]),
      b =
        l.find((p) => p.bot && team.get(p.id) == big) ||
        (h[big] > h[1 - big] + 1 ? l.findLast((p) => team.get(p.id) == big) : null);
    if (!b) {
      break;
    }
    n[big]--;
    n[1 - big]++;
    team.set(b.id, 1 - big);
    if (!b.bot) {
      h[big]--;
      h[1 - big]++;
    }
  }
  const sig = l
    .map((p) => p.id + team.get(p.id))
    .sort()
    .join();
  // said again now and then: a page that was still starting the round over missed it
  if (sig == told && G.time < tellT) {
    return;
  }
  told = sig;
  tellT = G.time + 3;
  G.send('vteam', {
    a: l
      .filter((p) => !team.get(p.id))
      .map((p) => p.id)
      .slice(0, 8),
    b: l
      .filter((p) => team.get(p.id))
      .map((p) => p.id)
      .slice(0, 8),
  });
  for (const t of [0, 1]) {
    G.send('vpoint', { t, n: score[t] });
  }
}
function onTeam(d, from) {
  if (!X || !fromHost(from)) {
    return;
  }
  const was = new Map(team);
  team.clear();
  for (const i of d.a) {
    team.set(i, 0);
  }
  for (const i of d.b) {
    team.set(i, 1);
  }
  // I only hear now which side I am on, so I start again from there: at the start, or as a late joiner
  let changed = false;
  for (const p of G.players.values()) {
    if (was.get(p.id) == team.get(p.id)) {
      continue;
    }
    changed = true;
    if (G.mine(p) && G.phase == 'play' && (G.time < 4 || !was.has(p.id))) {
      p.alive = false;
      G.rules.respawn(p);
    }
  }
  if (changed) {
    G.local('teams');
  }
  const mine = team.get(G.me);
  if (was.get(G.me) != null && mine != null && was.get(G.me) != mine && G.time >= 4) {
    G.ui?.toast?.(`You are on ${TEAMN[mine]} now`);
  }
}

// ---------- places ----------
let homes = null;
function sidesOf() {
  if (homes) {
    return homes;
  }
  const s = G.world.spawns.map((q) => V(q.x, q.y, q.z)),
    size = (k) => Math.max(...s.map((q) => q[k])) - Math.min(...s.map((q) => q[k]));
  const k = size('x') >= size('z') ? 'x' : 'z';
  s.sort((a, b) => a[k] - b[k]);
  const h = Math.max(1, Math.floor(s.length / 2));
  return (homes = [s.slice(0, h), s.length > 1 ? s.slice(-h) : s]);
}
// the place at the far end of the own half
const side = (t) => {
  const half = sidesOf()[t ? 1 : 0];
  return half.at(t ? -1 : 0).clone();
};
const place = (q) => V(q.x, G.world.ground(q.x, q.z, (q.y ?? 0) + 1), q.z);
function spot(kind = 'open') {
  const W = G.world,
    l = kind == 'crate' ? W.crates : W.spawns,
    out = l
      .filter(Boolean)
      .map(place)
      .filter((q) => isFinite(q.y) && !W.hazard?.(q.x, q.y, q.z, G.time));
  if (!out.length) {
    out.push(...W.spawns.map((q) => V(q.x, q.y, q.z)));
  }
  if (kind == 'high') {
    out.sort((a, b) => b.y - a.y);
  }
  if (kind == 'mid') {
    out.sort((a, b) => Math.hypot(a.x, a.z) - Math.hypot(b.x, b.z));
  }
  return out;
}
// the middle of the roof that q lies on. A raised edge, a hut or a stairwell belongs to the roof, and y is the height most
// of it has. room is how far the edge is, 0 for a place as big as a street
function centre(q, again = true) {
  const W = G.world,
    MOST = 1200,
    key = (x, z) => x + ',' + z,
    at = (x, z) => W.ground(q.x + x, q.z + z, 60),
    near = [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ];
  const shape = new Map([[key(0, 0), [0, 0, q.y]]]);
  let edge = [[0, 0, q.y]],
    lo = [0, 0],
    hi = [0, 0];
  while (edge.length && shape.size < MOST) {
    const on = [];
    for (const [x, z, y] of edge) {
      for (const [a, b] of near) {
        const k = key(x + a, z + b),
          h = at(x + a, z + b);
        if (shape.has(k) || Math.abs(h - y) > 1.1 || Math.abs(h - q.y) > 3.1) {
          continue;
        }
        const e = [x + a, z + b, h];
        shape.set(k, e);
        on.push(e);
        lo = [Math.min(lo[0], e[0]), Math.min(lo[1], e[1])];
        hi = [Math.max(hi[0], e[0]), Math.max(hi[1], e[1])];
      }
    }
    edge = on;
  }
  if (shape.size >= MOST) {
    return Object.assign(q.clone(), { room: 0 });
  }
  // a small cap in the middle of a wider roof: the wider one is the place
  const round = [
    [lo[0] - 1, 0],
    [hi[0] + 1, 0],
    [0, lo[1] - 1],
    [0, hi[1] + 1],
  ]
    .map(([x, z]) => [x, z, at(x, z)])
    .sort((a, b) => b[2] - a[2]);
  if (again && Math.min(hi[0] - lo[0], hi[1] - lo[1]) < 6 && round[2][2] > q.y - 5) {
    const [x, z, y] = round[0],
      w = centre(V(q.x + x, y, q.z + z), false);
    if (w.room > 3) {
      return w;
    }
  }
  // what can not be reached from outside without crossing the roof is part of it
  const out = new Set(),
    todo = [[lo[0] - 1, lo[1] - 1]];
  while (todo.length) {
    const [x, z] = todo.pop(),
      k = key(x, z);
    if (x < lo[0] - 1 || z < lo[1] - 1 || x > hi[0] + 1 || z > hi[1] + 1 || out.has(k) || shape.has(k)) {
      continue;
    }
    out.add(k);
    for (const [a, b] of near) {
      todo.push([x + a, z + b]);
    }
  }
  for (let x = lo[0]; x <= hi[0]; x++) {
    for (let z = lo[1]; z <= hi[1]; z++) {
      const k = key(x, z);
      if (!out.has(k) && !shape.has(k)) {
        shape.set(k, [x, z, at(x, z)]);
      }
    }
  }
  const cells = [...shape.values()];
  const usual = (list) => {
    const many = new Map();
    for (const e of list) {
      const h = Math.round(e[2]);
      many.set(h, (many.get(h) || 0) + 1);
    }
    return [...many].sort((a, b) => b[1] - a[1] || b[0] - a[0])[0][0];
  };
  const y = usual(cells);
  const mx = cells.reduce((s, e) => s + e[0], 0) / cells.length,
    mz = cells.reduce((s, e) => s + e[1], 0) / cells.length;
  const firm = (x, z) => {
    const e = shape.get(key(x, z));
    return !!e && e[2] > y - 0.6;
  };
  const wide = (x, z) => {
    let r = 1;
    while (
      r < 12 &&
      [
        [r, 0],
        [-r, 0],
        [0, r],
        [0, -r],
        [r * 0.7, r * 0.7],
        [r * 0.7, -r * 0.7],
        [-r * 0.7, r * 0.7],
        [-r * 0.7, -r * 0.7],
      ].every(([a, b]) => shape.has(key(x + Math.round(a), z + Math.round(b))))
    ) {
      r++;
    }
    return r;
  };
  // near the middle, and with floor under most of the circle
  let best = cells[0],
    room = 0,
    top = -1e9;
  for (const e of cells) {
    if (!firm(e[0], e[1])) {
      continue;
    }
    let n = 0,
      all = 0;
    for (let a = -3; a <= 3; a++) {
      for (let b = -3; b <= 3; b++) {
        if (a * a + b * b < 12) {
          all++;
          if (firm(e[0] + a, e[1] + b)) {
            n++;
          }
        }
      }
    }
    const r = wide(e[0], e[1]),
      s = Math.min(r, 5) - Math.hypot(e[0] - mx, e[1] - mz) + Math.min(n / all, 0.7) * 14;
    if (s > top) {
      top = s;
      best = e;
      room = r;
    }
  }
  // on a plain roof the exact middle, also between two blocks
  const exact = Math.hypot(best[0] - mx, best[1] - mz) < 1.1 && firm(Math.floor(mx + 0.5), Math.floor(mz + 0.5));
  const here = usual(cells.filter((e) => Math.hypot(e[0] - best[0], e[1] - best[1]) < 3.4));
  return Object.assign(
    V(Math.floor(q.x) + 0.5 + (exact ? mx : best[0]), here, Math.floor(q.z) + 0.5 + (exact ? mz : best[1])),
    { room },
  );
}
function tower() {
  const W = G.world,
    B = W.bounds;
  let best = null;
  for (let x = -B.x + 5; x < B.x - 4; x += 2) {
    for (let z = -B.z + 5; z < B.z - 4; z += 2) {
      const y = W.ground(x, z, 60);
      if (
        isFinite(y) &&
        y < 45 &&
        (!best || y > best.y + 0.2) &&
        Math.abs(W.ground(x + 1, z, 60) - y) < 0.6 &&
        Math.abs(W.ground(x, z + 1, 60) - y) < 0.6
      ) {
        best = V(x, y, z);
      }
    }
  }
  return best ? centre(best) : spot('high')[0];
}
function rng(seed) {
  let s = seed >>> 0 || 1;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// how a sound is heard: like my own without a place, at a point, or from where somebody stands
function heardAt(p) {
  if (!p) {
    return { own: 1 };
  }
  if (p.isVector3) {
    return { p };
  }
  return p.id == G.me ? { own: 1 } : { p: p.p || p };
}

// ---------- the kit ----------
const words = (d) => Object.fromEntries(Object.entries(d).filter((e) => e[1] !== undefined));
function kit(k) {
  const f = facts(k),
    layer = new THREE.Group();
  G.scene.add(layer);
  return {
    G,
    layer,
    score,
    TEAMC,
    TEAMN,
    id: k,
    sides: !!f.teams,
    facts: f,
    data: wantData,
    get host() {
      return G.isHost;
    },
    // the same number on every page of the room, and another one each match
    seed: G.variants.seed,
    // host to everybody, itself included
    send(name, d = {}) {
      if (G.isHost) {
        G.send('vx', { w: name, d: words(d) });
      }
    },
    // anybody to the host. Names that may be asked stand in asks: [] of the kind
    ask(name, d = {}) {
      const m = { w: name, d: words(d) };
      if (G.isHost) {
        G.local('vq', m);
      } else {
        G.net?.to?.(G.net.hostId, 'vq', m);
      }
    },
    add(i, n, p = null, why = 'splat') {
      G.rules.addScore(i, n, why, p);
    },
    team: teamOf,
    foe,
    people,
    spot,
    tower,
    centre,
    side,
    rng,
    place,
    get teams() {
      const l = people();
      return [0, 1].map((t) => l.filter((p) => teamOf(p) == t));
    },
    point(t, n = 1) {
      if (G.isHost && G.phase == 'play') {
        G.send('vpoint', { t: t ? 1 : 0, n: Math.min(9999, Math.max(0, score[t ? 1 : 0] + n)) });
      }
    },
    say(title, sub = '') {
      G.ui?.banner?.(title, sub);
    },
    sound(name, p) {
      G.audio?.play?.(name, heardAt(p));
    },
    // puts somebody I run somewhere, alive and well
    put(p, at, yaw = p.yaw) {
      if (!G.mine(p)) {
        return;
      }
      p.alive = false;
      G.send('spawn', { id: p.id, p: arr(at), yaw: +(+yaw || 0).toFixed(3) });
    },
  };
}

// ---------- what the rules ask ----------
function allow(to, by, d) {
  return !by || by === to ? true : foe(to, by) && call('allow', to, by, d) !== false;
}
// where somebody comes back: false is not yet, undefined as always
function home(p) {
  const o = call('respawn', p);
  if (o === false) {
    return false;
  }
  if (o?.p) {
    return { p: o.p, yaw: +o.yaw || 0 };
  }
  const t = X?.sides ? teamOf(p) : -1;
  if (t < 0) {
    return undefined;
  }
  let best = null,
    top = -1e9;
  for (const s of sidesOf()[t]) {
    const q = place(s);
    if (
      !isFinite(q.y) ||
      G.world.hazard?.(q.x, q.y, q.z, G.time) ||
      G.world.solid?.(q.x, q.y + 1.5, q.z) ||
      call('avoid', q)
    ) {
      continue;
    }
    let n = Math.random() * 6;
    for (const e of G.players.values()) {
      if (e.alive && e !== p) {
        n += Math.min(20, e.p.distanceTo(q)) * (foe(p, e) ? 1 : 0.2);
      }
    }
    if (n > top) {
      top = n;
      best = q;
    }
  }
  // no yaw: js/rules.js turns them to where it is open, not nose first into a wall
  return best ? { p: best } : undefined;
}
// host, each frame: null, or how it ended
function end() {
  if (over) {
    return null;
  }
  const late = G.time >= G.endsAt;
  let o = call('over', late);
  if (!o && late && (!G.variant?.over || G.time > G.endsAt + 5)) {
    o = X.sides ? { team: score[0] == score[1] ? -1 : +(score[1] > score[0]) } : { win: [G.rules.ranks()[0]?.id] };
  }
  if (!o) {
    return null;
  }
  over = true;
  thank();
  const t = o.team === 0 || o.team === 1 ? o.team : -1;
  return {
    team: t,
    win: (
      o.win ||
      people()
        .filter((p) => teamOf(p) == t)
        .map((p) => p.id)
    )
      .filter((i) => P(i))
      .slice(0, 8),
  };
}
function steps() {
  for (const p of G.players.values()) {
    if (p.bot || p.dummy) {
      continue;
    }
    let q = was.get(p.id);
    if (!q) {
      was.set(p.id, (q = p.p.clone()));
    }
    const d = Math.hypot(p.p.x - q.x, p.p.z - q.z);
    // a jump this long is a spawn, not a walk
    if (p.alive && d < 3) {
      walked.set(p.id, (walked.get(p.id) || 0) + d);
    }
    q.copy(p.p);
  }
}
// win or lose, whoever took part gets a few bananas, and with them the pay for finishing (js/rules.js)
function thank() {
  if (G.time < 40 || id == 'adventure') {
    return;
  }
  for (const p of people()) {
    if (!p.bot && walked.get(p.id) > 60) {
      G.rules.addScore(p.id, 5, 'played');
    }
  }
}
function weapon(p) {
  const w = call('weapon', p);
  // a streak item in the hand stays until it is used
  if (w == null || p.w === w || (p.power && p.w === p.power)) {
    return;
  }
  if (w && !G.weapons.defs?.[w]) {
    return;
  }
  if (w) {
    p.load = [w];
  }
  p.w = w;
  p.power = null;
  if (p.ammo && w) {
    delete p.ammo[w];
  }
}

// ---------- module ----------
function off() {
  if (!X) {
    return;
  }
  call('stop');
  const kill = (o) => {
    o.geometry?.dispose?.();
    for (const m of [o.material].flat()) {
      m?.dispose?.();
    }
  };
  X.layer.traverse((o) => {
    if (!o.userData.shared) {
      kill(o);
    }
  });
  X.layer.removeFromParent();
  X.layer.clear();
  G.extra.length = 0;
  root?.remove();
  root = null;
  X = null;
  G.variant = null;
  id = '';
}
// the kind of the match that starts next. Without a word of somebody: what the room, or my own settings say
// alone it is my own pick, also from the menu, where there is no mode yet
const kindNow = () => want || (G.net?.busy ? G.net.opts : forMode(G.save.data.set, 'match')).kind || '';
// the kinds that are played without a room, such as the missions
async function play(k, data = {}, map) {
  await load(k);
  if (!got[k]) {
    return;
  }
  want = k;
  wantData = data;
  await G.maps.go('match', map);
}
export function init(g) {
  G = g;
  G.variant = null;
  G.variants = {
    load,
    all: () => Promise.all(Object.keys(KINDS).map(code)),
    has: (k) => !k || !!got[k],
    here: () => Object.keys(KINDS).every((k) => got[k]),
    call,
    play,
    allow,
    foe: (a, b) => !X || foe(a, b),
    team: teamOf,
    home,
    end,
    weapon,
    TEAMC,
    TEAMN,
    score,
    seed: 1,
    begin,
    get sides() {
      return !!X?.sides;
    },
    get id() {
      return id;
    },
    get name() {
      return facts(id).name || '';
    },
    kindNow,
    // scoring of the normal match, with its golden banana, crates and crown
    get normal() {
      return !G.variant || !!G.variant.plain;
    },
    get delay() {
      return G.variant ? (G.variant.delay ?? 3) : 2.5;
    },
    bot: (p) => call('bot', p),
    // down or out: the words for the death box, whether I am back soon (no need to watch), whether fire is taken
    deadText: (p) => call('deadText', p) || '',
    soon: (p) => !!call('soon', p),
    fireTaken: (p) => !!call('fireTaken', p),
    // how many take part, when a kind wants less than a full match
    // false in a kind without streak items
    streaks: () => !X || id == 'adventure' || !!X.facts.has?.includes('strk'),
    seats: (n) => (G.mode == 'match' ? Math.min(n, facts(kindNow()).bots ?? 99) : n),
    forget() {
      want = '';
      wantData = null;
    },
    snapshot: () => (X ? { id, team: [...team], score: [...score], s: call('snapshot') ?? null } : null),
    restore(s) {
      if (!X || !s || s.id !== id) {
        return;
      }
      if (Array.isArray(s.team)) {
        onTeam(
          {
            a: s.team.filter((e) => e?.[1] === 0).map((e) => String(e[0])),
            b: s.team.filter((e) => e?.[1] === 1).map((e) => String(e[0])),
          },
          G.me,
        );
      }
      for (const t of [0, 1]) {
        if (Number.isInteger(s.score?.[t])) {
          score[t] = s.score[t];
        }
      }
      if (s.s) {
        call('restore', s.s);
      }
    },
  };
  G.on('vteam', onTeam);
  // colour blind settings push the two team colours apart (js/comfort.js)
  G.on('colours', () =>
    G.PAL.team?.forEach((c, t) => {
      TEAMC[t] = c;
    }),
  );
  G.on('vpoint', (d, from) => {
    if (X && fromHost(from)) {
      score[d.t] = d.n;
      G.local('points', d);
    }
  });
  G.on('vx', (d, from) => {
    const f = X && fromHost(from) && Object.hasOwn(G.variant.on || {}, d.w) && G.variant.on[d.w];
    if (f) {
      try {
        f.call(G.variant.on, d.d, from);
      } catch (e) {
        if (bad++ < 8) {
          console.error(id + ' ' + d.w, e);
        }
      }
    }
  });
  G.on('vq', (d, from) => {
    const f = X && G.isHost && G.phase == 'play' && G.variant.asks?.includes(d.w) && G.variant.on?.[d.w];
    if (f) {
      try {
        f.call(G.variant.on, d.d, from);
      } catch (e) {
        if (bad++ < 8) {
          console.error(id + ' ' + d.w, e);
        }
      }
    }
  });
  G.on('gone', (d) => {
    team.delete(d.id);
  });
  // a match that turns into a room gives me another id, and my side stays with me
  G.on('renamed', (d) => {
    if (team.has(d.from)) {
      team.set(d.to, team.get(d.from));
      team.delete(d.from);
    }
  });
  G.on('left', () => {
    want = '';
    wantData = null;
  });
}
export function reset(g, mode) {
  off();
  team.clear();
  walked.clear();
  was.clear();
  score[0] = score[1] = 0;
  over = false;
  homes = null;
  told = '';
  tellT = 0;
  sortT = 0;
  bad = 0;
  const k = mode == 'match' ? kindNow() : '';
  if (!k || !got[k]) {
    return;
  }
  // a guest was told by the sync that started this
  if (G.isHost) {
    G.variants.seed = 1 + Math.floor(Math.random() * 1e6);
  }
  id = k;
  G.variant = got[k];
  X = kit(k);
  if (facts(k).time) {
    G.endsAt = facts(k).time;
  }
  G.goal = 150;
  if (G.isHost) {
    sort();
  }
}
// after the rules have made everybody fresh, and before anybody is put somewhere
export function begin() {
  if (!X) {
    return;
  }
  call('start', X);
  root = document.createElement('div');
  root.className = 'vhud v-' + id;
  document.querySelector('.h-top')?.append(root);
  call('hud', root);
}
export function update(g, dt) {
  if (!X || G.mode != 'match') {
    return;
  }
  if (G.phase == 'play') {
    if (G.isHost && (sortT -= dt) < 0) {
      sortT = 0.5;
      sort();
    }
    if (G.isHost) {
      steps();
    }
    call('update', dt);
    if (!X) {
      return;
    }
    // a mode without streak items hands none out: the meter stays empty
    const noStreaks = id != 'adventure' && !X.facts.has?.includes('strk');
    for (const p of G.players.values()) {
      if (G.mine(p) && p.alive && !p.dummy) {
        if (noStreaks) {
          p.meter = 0;
        }
        if (G.variant.weapon) {
          weapon(p);
        }
        if (G.variant.move) {
          call('move', p, p.v, dt);
        }
      }
    }
  }
  call('draw', dt);
}
