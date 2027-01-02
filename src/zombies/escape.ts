// The way out of a run. A broken ride stands in the middle (a rescue chopper, or a rail car where there are trains) and
// misses three parts, one in each of the first areas to open, and each takes doing: a big zombie has one, one has to be
// pumped full under attack, one lies high up. Carry them back and fit them, from wave 10 start the engine, hold out for
// 75 seconds, then get on. Nobody has to: a ride that has left comes back later with one part missing, and it pays more
// the longer you waited. The host decides everything and says the whole state (zesc), so anybody can go on as the host.
import * as THREE from 'three';
import { V, arr, rng, rr, pick, clamp } from '../core.ts';
import { mats, thing as sculpt } from '../world/build.ts';
import { LINES } from '../maps/subway.train.ts';
import { icon } from '../icons.ts';
import { cap } from '../ui.ts';
import * as shop from './shop.ts';
import * as secret from './secret.ts';

const FROM = 10,
  DEFEND = 75,
  DOORS = 20,
  AWAY = 7,
  AGAIN = 20;
const REACH = 4.4,
  TAKE = 1.9,
  HOLD = [1.5, 3, 0.7],
  HP = 2000,
  MORE_HP = 500;
const PUMP = 2.8,
  JOB = 9,
  PULSE = 0.5,
  BEAT = 1.45,
  ZONE = 0.22; // the beat is the one of the jobs in Horror
const NAMES = { chopper: ['Rotor', 'Fuel', 'Battery'], car: ['Wheel', 'Fuel', 'Battery'] };
const ICONS = { chopper: ['rotor', 'fuel', 'battery'], car: ['cartwheel', 'fuel', 'battery'] };
// what has to be done for each part: 0 off a big zombie, 1 filled at a pump, 2 fetched from up high
const HELD = 4,
  LOCKED = 5; // states of a part: 0 not out yet, 1 lying, 2 carried, 3 fitted
const PART = 0,
  RUN = 1,
  STALL = 2,
  DOOR = 3,
  OFF = 4,
  GONE = 5;
let G,
  api,
  group = null,
  map = null,
  view = null;
let S = null,
  seen = null,
  ride = null;
let row = null,
  ui = null,
  box = null,
  hinted = null;
let held = 0,
  sendT = 0,
  sirenT = 0,
  boomT = 0,
  hordeT = 0,
  workedT = -9,
  gateN = 0,
  shot = 0;
let last = [null, null, null],
  posts = [];
const paid = new Map();
const job = { t: -9, at: -1, next: 0, pulse: 0, zone: 0.6, ok: -9, bad: -9, tap: false };
const A = V(),
  B = V(),
  C = V();

const rail = () => !!G.world?.map?.trains;
const kinds = () => (rail() ? 'car' : 'chopper');
const name = (k) => NAMES[kinds()][k];
const low = (k) => name(k).toLowerCase();
const thing = () => (rail() ? 'rail car' : 'chopper');
const Thing = () => (rail() ? 'Rail car' : 'Chopper');
const fitted = () => !!S && S.q.every((q) => q.s == 3);
const wave = () => api.D()?.wave || 0;
const carries = (id) => (S ? S.q.findIndex((q) => q.s == 2 && q.by === id) : -1);
const areas = () => G.world.map?.areas;
const zed = (n) => (n ? G.zombies.get('z' + n) : null);
const dist = (me, x, z) => Math.hypot(me.p.x - x, me.p.z - z);
export const payFor = (w) => Math.min(300, (40 + 6 * Math.max(0, w - FROM)) * (G.zombies.hardcore ? 2 : 1));

// ---------- what the rules ask ----------
export const gone = (id) => !!S && (S.ab.includes(id) || S.out.some((o) => o[0] === id));
export const horde = () => !!S && (S.n == RUN || S.n == DOOR);
export const away = () => !!S && S.n == OFF;
// the run does not end under somebody who has got on
export const holds = () => !!S && (S.n == OFF || (S.n == DOOR && S.ab.length > 0));
// every person is out: the computer friends do not play on alone
export const allGone = (all) => !!S && S.out.length > 0 && all.filter((p) => !p.bot).every((p) => gone(p.id));
// what zombies go for besides people
export function target() {
  if (!S || S.n != RUN || !S.r) {
    return null;
  }
  ride ||= { id: 'ride', ride: true, p: V(), v: V(), r: 1.8, yaw: 0 };
  ride.p.set(S.r[0], S.r[1], S.r[2]);
  return ride;
}
export function bite(dmg) {
  if (S?.n == RUN && api.rules()) {
    S.hp = Math.max(0, S.hp - dmg * 0.5);
  }
}
// one way in after the other, so that they come from all sides
export const gate = (gates) => gates[gateN++ % gates.length];
// where a computer friend would go: to whoever carries a part, to the ride while it is held
export function wants(p) {
  if (!S?.r || !p.bot || !api.standing(p) || S.n >= OFF) {
    return null;
  }
  const front = () => V(S.r[0] + Math.sin(S.r[3]) * 3, S.r[1], S.r[2] + Math.cos(S.r[3]) * 3);
  for (const q of S.q) {
    const o = q.s == 2 && G.players.get(q.by);
    if (o) {
      return o.p.distanceTo(p.p) > 5 ? o.p : null;
    }
  }
  return S.n == RUN && dist(p, S.r[0], S.r[2]) > 8 ? front() : null;
}

// ---------- the host ----------
function send() {
  sendT = 0.25;
  G.send('zesc', pack());
}
const part = (a, s = 0) => ({ s, a, by: null, p: null, z: 0, w: 0 });
export function start() {
  if (!api.rules()) {
    return;
  }
  const seed = (Math.random() * 1e6) | 0,
    r = rng(seed + 7);
  const ids = (areas()?.AREAS || [])
    .filter((a) => a.wave > 1)
    .sort((a, b) => a.wave - b.wave)
    .slice(0, 3)
    .map((a) => a.id);
  for (let i = ids.length - 1; i > 0; i--) {
    const j = (r() * (i + 1)) | 0;
    [ids[i], ids[j]] = [ids[j], ids[i]];
  }
  S = {
    s: seed,
    trip: 0,
    n: PART,
    q: [0, 1, 2].map((k) => part(ids[k] || 0)),
    r: null,
    hp: HP,
    max: HP,
    t: 0,
    left: 0,
    boss: false,
    ab: [],
    out: [],
  };
  send();
}
// open ground with the most room around it, not far from the start
function place() {
  const m = G.world.map,
    h = api.hold(),
    own = shop.spotOf(m.escape),
    at = shop.spot() || h;
  if (own) {
    return [own.x, own.y, own.z, own.yaw];
  }
  const hidden = secret.snapshot()?.at || [],
    used = [...shop.taken(), ...hidden.map((q) => V(q[0], q[1], q[2]))];
  const open = (x, z, y) =>
    G.world.free?.(A.set(x, y + 0.05, z)) !== false &&
    Math.abs(G.world.ground(x, z, y + 1) - y) < 0.5 &&
    !m.shut?.(x, z);
  const on = (v) => {
    let n = 0;
    for (const d of [2, 3.5, 5]) {
      for (let i = 0; i < 12; i++) {
        if (open(v.x + Math.cos(i * 0.5236) * d, v.z + Math.sin(i * 0.5236) * d, v.y)) {
          n++;
        }
      }
    }
    const near = Math.min(...used.map((u) => Math.hypot(u.x - v.x, u.z - v.z)));
    const buy = Math.hypot(at.x - v.x, at.z - v.z); // the shop wants more room than a trap
    return (
      n * 2 -
      Math.abs(Math.hypot(v.x - h.x, v.z - h.z) - 11) -
      (near < 7 ? (7 - near) * 12 : 0) -
      (buy < 16 ? (16 - buy) * 12 : 0)
    );
  };
  const v = shop.place([h], 6, 28, on) || shop.place([], 4, 40, on) || V(h.x + 8, h.y, h.z);
  // it lies along the side with the most room
  let yaw = 0,
    top = -1;
  for (let i = 0; i < 8; i++) {
    const a = i * 0.7854;
    let n = 0;
    for (const way of [1, -1]) {
      for (let d = 1; d < 7 && open(v.x + Math.sin(a) * d * way, v.z + Math.cos(a) * d * way, v.y); d++) {
        n++;
      }
    }
    if (n > top) {
      top = n;
      yaw = a;
    }
  }
  return [v.x, v.y, v.z, yaw];
}
// a spot the map knows, far from the ride. high: up on something, where there is such a spot
function partSpot(a, high?) {
  const m = G.world.map,
    area = m.areas?.AREAS[a],
    from = S.r ? V(S.r[0], S.r[1], S.r[2]) : api.hold();
  const known = area ? [...(area.crates || []), ...(area.power || []), ...(area.players || [])] : [];
  const at = ([x, z, y = 0]) => V(x, G.world.ground(x, z, y + 1.5), z);
  const clear = (v) => v.y > -3 && G.world.free?.(B.set(v.x, v.y + 0.05, v.z)) !== false;
  let l = high
    ? known
        .filter((q) => q[2] >= 3)
        .map(at)
        .filter((v) => v.y >= 2.5 && clear(v))
    : [];
  if (!l.length) {
    l = known
      .filter((q) => !q[2])
      .map(at)
      .filter(clear);
  }
  if (l.length) {
    l.sort((x, y) => y.distanceTo(from) - x.distanceTo(from));
    return arr(l[(Math.random() * Math.ceil(l.length / 2)) | 0]);
  }
  // no areas: far from each other
  const used = [from, ...S.q.filter((q) => q.p).map((q) => V(...q.p))];
  return arr(
    shop.place(used, 16, 44, (w) => Math.min(...used.map((u) => u.distanceTo(w))) + Math.random() * 4) ||
      pick(G.world.spawns),
  );
}
function drop(k, p?) {
  const q = S.q[k],
    at = p || last[k];
  let v = null;
  if (at && isFinite(at.x + at.y + at.z)) {
    const y = G.world.ground(at.x, at.z, at.y + 1);
    // never where nobody gets to: in a hole, in a wall or in an area that is still shut
    if (y > -3 && !G.world.map.shut?.(at.x, at.z) && G.world.free?.(B.set(at.x, y + 0.05, at.z)) !== false) {
      v = arr(V(at.x, y, at.z));
    }
  }
  q.s = 1;
  q.by = null;
  q.z = 0;
  q.p = v || partSpot(q.a);
}
function lead(dt, raw) {
  const t = G.time,
    D = api.D();
  let news = false,
    moved = false;
  if (!S.r) {
    const sec = secret.snapshot();
    if (!shop.spot() || (sec && !sec.at)) {
      return;
    }
    S.r = place();
    news = true;
  }
  S.q.forEach((q, k) => {
    if (S.n == GONE) {
      return;
    }
    if (q.s == 0) {
      if (q.a && !areas()?.isOpen(q.a)) {
        return;
      }
      if (k == 0) {
        q.s = HELD;
      } else {
        q.s = k == 1 ? LOCKED : 1;
        q.p = partSpot(q.a, k == 2);
      }
      news = true;
    } else if (q.s == HELD) {
      const z = zed(q.z);
      if (z?.alive) {
        (last[k] ||= V()).copy(z.p);
        return;
      }
      // it has fallen: there it lies
      if (q.z) {
        drop(k);
        news = true;
        return;
      }
      // the big one comes with the next wave
      if (D.phase != 'wave') {
        return;
      }
      const spot = V(...partSpot(q.a)),
        big = api.summon('brute', spot);
      big.hp = big.maxHp *= 2;
      q.z = big.n;
      news = true;
    } else if (q.s == 1) {
      for (const p of G.players.values()) {
        // computer friends leave the parts to people: they guard whoever carries one
        if (
          p.dummy ||
          p.bot ||
          !api.standing(p) ||
          carries(p.id) >= 0 ||
          dist(p, q.p[0], q.p[2]) > TAKE ||
          Math.abs(p.p.y - q.p[1]) > 2.5
        ) {
          continue;
        }
        q.s = 2;
        q.by = p.id;
        news = true;
        break;
      }
    } else if (q.s == 2) {
      const p = G.players.get(q.by);
      // somebody who has left is played on by the computer, so that counts as letting go too
      if (!p || p.bot || !api.standing(p)) {
        drop(k, p?.p);
        news = true;
      }
    }
  });
  // the pump is loud: they come for whoever works it
  const pump = S.q.find((q) => q.s == LOCKED);
  if (pump && D.phase == 'wave' && t - workedT < 1.5 && t >= hordeT) {
    hordeT = t + 1.6;
    api.summon(null, V(...pump.p));
  }
  if (S.n == RUN) {
    moved = true;
    if (S.hp <= 0) {
      S.n = STALL;
      S.left = Math.max(0, S.t - t);
      news = true;
    } else if (t >= S.t) {
      S.n = DOOR;
      S.t = t + DOORS;
      news = true;
    } else if (!S.boss && S.t - t < DEFEND / 2) {
      S.boss = true;
      api.boss();
      news = true;
    }
  } else if (S.n == DOOR) {
    const waiting = [...G.players.values()].some((p) => !p.dummy && !p.bot && api.standing(p));
    if (t >= S.t || (S.ab.length && !waiting)) {
      depart(waiting);
      news = true;
    }
  } else if (S.n == OFF) {
    if (t >= S.t) {
      S.n = GONE;
      S.ab = [];
      news = true;
    }
  } else if (S.n == GONE && D.phase == 'break' && D.at > S.t) {
    // another one turns up, with one thing wrong
    const k = (rng(S.s + ++S.trip)() * 3) | 0,
      open = (areas()?.AREAS || []).filter((a) => a.wave > 1 && areas().isOpen(a.id));
    S.q = S.q.map((q, i) => (i == k ? part(open.length ? pick(open).id : 0) : part(q.a, 3)));
    S.n = PART;
    S.boss = false;
    news = true;
  }
  sendT -= raw;
  if (news || ((moved || t - workedT < 1) && sendT <= 0)) {
    send();
  }
}
function depart(waiting) {
  // nobody stays behind: the computer friends nearby come along
  if (!waiting && S.ab.length) {
    for (const p of G.players.values()) {
      if (p.bot && api.standing(p) && dist(p, S.r[0], S.r[2]) < 14 && S.ab.length < 8) {
        S.ab.push(p.id);
      }
    }
  }
  for (const id of S.ab) {
    const p = G.players.get(id);
    S.out.push([id, wave()]);
    if (S.out.length > 32) {
      S.out.shift();
    }
    if (p) {
      G.rules.addScore(id, payFor(wave()), 'zescape');
    }
  }
  S.n = OFF;
  S.t = G.time + AWAY;
  api.blast();
}
// what somebody did: 0 fitted, 1 started the engine, 2 got on, 3 pumped for a moment, 4 spilt it
function act(p, k) {
  if (!S?.r || !api.rules() || !api.standing(p) || gone(p.id)) {
    return;
  }
  if (k >= 3) {
    const q = S.q[1];
    if (q.s != LOCKED || dist(p, q.p[0], q.p[2]) > PUMP + 2) {
      return;
    }
    if (k == 4) {
      q.w = Math.max(0, q.w - 0.12);
      for (let i = 0; i < 3; i++) {
        api.summon(null, V(...q.p));
      }
      return send();
    }
    // no faster than one pump a moment for each
    if (G.time - (paid.get(p.id) ?? -9) < PULSE * 0.8) {
      return;
    }
    paid.set(p.id, G.time);
    workedT = G.time;
    q.w = Math.min(1, q.w + PULSE / JOB);
    if (q.w >= 1) {
      q.s = 1;
      drop(1, V(q.p[0] + 1.4, q.p[1], q.p[2]));
      send();
    }
    return;
  }
  if (dist(p, S.r[0], S.r[2]) > REACH + 2) {
    return;
  }
  if (k == 0) {
    const i = carries(p.id);
    if (i < 0) {
      return;
    }
    S.q[i] = part(S.q[i].a, 3);
  } else if (k == 1 && ((S.n == PART && fitted() && wave() >= FROM) || S.n == STALL)) {
    S.t = G.time + (S.n == STALL ? Math.max(AGAIN, S.left) : DEFEND);
    S.max = HP + MORE_HP * Math.max(0, api.people().filter((q) => !q.bot).length - 1);
    S.hp = S.max;
    S.n = RUN;
    api.rush();
  } else if (k == 2 && S.n == DOOR && S.ab.length < 8) {
    S.ab.push(p.id);
  } else {
    return;
  }
  send();
}
function onRide(d, from) {
  const p = G.players.get(d.id);
  if (api.on() && from !== G.me && p && p.owner === from) {
    act(p, d.k);
  }
}
const tellHost = (me, k) => {
  if (G.isHost) {
    act(me, k);
  } else {
    G.net?.broadcast('zride', { id: me.id, k });
  }
};

// ---------- everybody ----------
const pack = () => ({
  s: S.s,
  trip: S.trip,
  n: S.n,
  q: S.q.map((q) => [q.s, q.a, q.by, q.p, q.z, +q.w.toFixed(3)]),
  r: S.r && S.r.map((v) => +v.toFixed(3)),
  hp: Math.round(S.hp),
  max: S.max,
  t: +S.t.toFixed(3),
  left: +S.left.toFixed(2),
  boss: S.boss,
  ab: S.ab.slice(),
  out: S.out.map((o) => o.slice()),
});
const unpack = (d) => ({
  s: d.s,
  trip: d.trip,
  n: d.n,
  q: d.q.map(([s, a, by, p, z, w]) => ({ s, a, by, p: p && p.slice(), z, w })),
  r: d.r && d.r.slice(),
  hp: d.hp,
  max: d.max,
  t: d.t,
  left: d.left,
  boss: d.boss,
  ab: d.ab.slice(),
  out: d.out.map((o) => o.slice()),
});
function onEsc(d, from) {
  if (!api.on() || !api.fromHost(from) || !Array.isArray(d.q) || d.q.length != 3) {
    return;
  }
  const was = seen && seen.s == d.s ? seen : null;
  S = unpack(d);
  seen = unpack(d);
  if (was) {
    tell(was);
  }
}
const toast = (t, c = '#ffcb1f') => G.ui?.toast?.(t, c);
const say = (t, sub?) => (G.zombies?.say || G.ui?.banner)?.(t, sub);
const sound = (n, o: { own?: boolean; p?: any; pitch?: number; vol?: number } = { own: true }) => G.audio?.play?.(n, o);
const who = (id) => (id === G.me ? 'You' : G.players.get(id)?.name || 'Monke');

// the toast when a part starts lying about, by what it was before
function lyingNews(was, part) {
  if (was == HELD) {
    return `The ${part} is yours to grab`;
  }
  return was == LOCKED ? 'Fuel can is full' : `The ${part} is up high`;
}
function tell(was) {
  const at = S.r && V(S.r[0], S.r[1], S.r[2]);
  S.q.forEach((q, k) => {
    const o = was.q[k];
    // the pump spilt
    if (q.s == LOCKED && o.s == LOCKED && q.w < o.w - 0.01) {
      toast('Fuel spilt', '#ff8fb8');
      sound('zombie_tin', { p: V(...q.p) });
    }
    if (q.s == o.s) {
      return;
    }
    if (q.s == HELD) {
      say(`A big one has the ${low(k)}`);
    } else if (q.s == LOCKED) {
      say('The fuel pump is on');
    } else if (q.s == 1 && o.s == 2) {
      toast(`${name(k)} dropped`, '#ff8fb8');
    } else if (q.s == 1) {
      toast(lyingNews(o.s, low(k)));
      sound('zombie_note');
    } else if (q.s == 2) {
      toast(`${who(q.by)} ${q.by === G.me ? 'have' : 'has'} the ${low(k)}`);
      sound('zombie_note', { own: true, pitch: 1.3 });
    } else if (q.s == 3 && at) {
      toast(`${name(k)} fitted ${S.q.filter((x) => x.s == 3).length}/3`);
      sound('zombie_lift');
      G.fx?.confetti?.(C.copy(at).setY(at.y + 2), 40);
    }
  });
  if (fitted() && !was.q.every((q) => q.s == 3) && S.n == PART) {
    say(wave() >= FROM ? `${Thing()} is ready` : `${Thing()} leaves from wave ${FROM}`);
  }
  if (S.ab.length > was.ab.length && S.n == DOOR) {
    const id = S.ab[S.ab.length - 1];
    toast(`${who(id)} ${id === G.me ? 'are' : 'is'} in`);
    sound('zombie_lift');
  }
  if (S.n == was.n) {
    return;
  }
  if (S.n == RUN) {
    say(was.n == STALL ? 'Engine running' : `Guard the ${thing()}`);
    sound('zombie_wave');
    G.fx?.shake?.(0.5);
  } else if (S.n == STALL) {
    toast('Engine stalled', '#ff8fb8');
    sound('zombie_down');
    if (at) {
      G.fx?.explode?.(C.copy(at).setY(at.y + 2), 2.5);
    }
  } else if (S.n == DOOR) {
    say('Get on or stay');
    sound('zombie_break');
  } else if (S.n == OFF) {
    shot = 0;
    sound('zombie_secret');
    if (S.ab.length) {
      G.local('zescaped', { ids: S.ab.slice(), wave: wave() });
    }
  } else if (S.n == PART && was.n == GONE) {
    toast(`A new ${thing()} is here`);
    sound('zombie_radio');
  }
}
// how it ended, for the results
export function result() {
  if (!S?.out.length) {
    return null;
  }
  const mine = S.out.find((o) => o[0] === G.me),
    out = [],
    left = [];
  for (const p of G.players.values()) {
    if (!p.dummy) {
      (gone(p.id) ? out : left).push(p.name);
    }
  }
  return {
    me: !!mine,
    wave: mine ? mine[1] : Math.max(...S.out.map((o) => o[1])),
    out,
    left,
    got: S.out.map((o) => o[0]),
  };
}
// the ride alone, to hang behind the crew on the results
export function model() {
  const g = new THREE.Group(),
    body = new THREE.Group(),
    track = new THREE.Group();
  const extra = rail() ? car(body, track, []) : chopper(body, []);
  g.add(track, body);
  return {
    g,
    ...extra,
    drop: () => {
      g.removeFromParent();
      g.traverse((c) => (c as THREE.Mesh).geometry?.dispose());
    },
  };
}

// what the row says about one part that is still out
function partTask(q, k, big, p) {
  if (q.s == HELD) {
    return big ? `${name(k)}: kill the big one` : `${name(k)}: next wave`;
  }
  if (q.s == LOCKED) {
    return 'Fuel: work the pump';
  }
  if (q.s == 2) {
    return `Cover the ${low(k)}`;
  }
  return p && p.y > 2.5 ? `${name(k)}: up high` : `Grab the ${low(k)}`;
}

// ---------- what to do now ----------
// one thing at a time, in words, and where it is: for the row and the arrow
function task(me) {
  const ride = (t) => ({ t, at: S.r && V(S.r[0], S.r[1] + 2, S.r[2]), k: 'exit', far: REACH });
  if (gone(me.id)) {
    return { t: 'You escaped' };
  }
  if (S.n == RUN) {
    return { ...ride(`Guard ${clock(S.t - G.time)}`), far: 9 };
  }
  if (S.n == DOOR) {
    return ride(`Get on ${clock(S.t - G.time)}`);
  }
  if (S.n == STALL) {
    return ride('Restart the engine');
  }
  if (S.n == GONE) {
    return { t: 'Next ride soon' };
  }
  const mine = carries(me.id);
  if (mine >= 0) {
    return ride(`Bring the ${low(mine)} back`);
  }
  if (fitted()) {
    return ride(wave() < FROM ? `Leaves from wave ${FROM}` : 'Start, or stay and fight');
  }
  const open = [];
  S.q.forEach((q, k) => {
    const z = q.s == HELD && zed(q.z),
      by = q.s == 2 && G.players.get(q.by);
    const p = (() => {
      if (q.s == HELD) {
        return z?.p;
      }
      return q.s == 2 ? by?.p : q.p && V(...q.p);
    })();
    if (q.s == 0 || q.s == 3) {
      return;
    }
    open.push({
      at: p ? V(p.x, p.y + (z ? 2.5 : 1), p.z) : null,
      k: ICONS[kinds()][k],
      far: 0,
      t: partTask(q, k, z, p),
    });
  });
  if (open.length) {
    return open.sort((a, b) => (a.at ? a.at.distanceTo(me.p) : 1e4) - (b.at ? b.at.distanceTo(me.p) : 1e4))[0];
  }
  const next = S.q
    .map((q) => areas()?.AREAS[q.a]?.wave)
    .filter((w, i) => w && S.q[i].s == 0)
    .sort((a, b) => a - b)[0];
  return { t: next ? `Next part at wave ${next}` : 'Find the parts' };
}
// the arrow on the HUD
export function way(me) {
  if (!S?.r || !me || !api.standing(me) || S.n >= OFF) {
    return null;
  }
  const j = task(me);
  return j.at && dist(me, j.at.x, j.at.z) > (j.far || 0) ? j : null;
}

// ---------- holding use ----------
const atRide = (me) => !!S?.r && dist(me, S.r[0], S.r[2]) <= REACH && Math.abs(me.p.y - S.r[1]) <= 3;
const atPump = (me) => {
  const q = S?.q[1];
  return !!q && q.s == LOCKED && S.n != GONE && dist(me, q.p[0], q.p[2]) < PUMP && Math.abs(me.p.y - q.p[1]) < 2.5;
};
// what use does at the ride: k what holding it does, or why nothing happens. short is for the round touch button
function action(me) {
  if (!me || !api.standing(me) || gone(me.id) || !atRide(me) || S.n >= OFF) {
    return null;
  }
  const mine = carries(me.id);
  if (mine >= 0) {
    return { k: 0, t: `hold to fit the ${low(mine)}`, short: 'Fit' };
  }
  if (S.n == STALL) {
    return { k: 1, t: 'hold to restart the engine', short: 'Restart' };
  }
  if (S.n == DOOR) {
    return { k: 2, t: 'hold to get on and escape', short: 'Get on' };
  }
  if (S.n == RUN) {
    return { t: `guard it ${clock(S.t - G.time)}`, short: 'Guard' };
  }
  if (!fitted()) {
    return {
      t: `needs the ${S.q
        .map((q, k) => (q.s == 3 ? null : low(k)))
        .filter(Boolean)
        .join(', ')}`,
      short: 'Parts missing',
    };
  }
  return wave() < FROM
    ? { t: `leaves from wave ${FROM}`, short: `Wave ${FROM}` }
    : { k: 1, t: `hold to start, then guard it ${DEFEND} s`, short: 'Start' };
}
function hint(v) {
  if (!G.ui) {
    return;
  }
  if (v) {
    if (!G.ui.hint || G.ui.hint === hinted || G.ui.hint !== v) {
      G.ui.hint = hinted = v;
    }
    return;
  }
  if (hinted && G.ui.hint === hinted) {
    G.ui.hint = null;
  }
  hinted = null;
}
let said: { key: string; text: string; short?: string } = { key: 'E', text: '' };
const PUMPING = { key: 'E', text: 'Fuel pump: hold to fill', short: 'Pump' };

const touchPump = (show) => (show ? PUMPING : null);
function hands(me, raw) {
  const I = G.input,
    may = !!S && !!me && !G.screen && G.phase == 'play';
  const pumping = may && api.standing(me) && !gone(me.id) && atPump(me);
  const a = may && !pumping ? action(me) : null;
  if (a && said.text !== `${Thing()}: ${a.t}`) {
    said = { key: 'E', text: `${Thing()}: ${a.t}`, short: a.short };
  }
  // a finger has no key to hold: the button for it comes up
  hint(a ? said : touchPump(pumping && I?.touch));
  work(me, I, pumping);
  // held must be let go before it counts again
  if (a?.k == null) {
    held = 0;
    if (a && I?.useHit) {
      toast(S.n == RUN ? 'Keep them off it' : task(me).t, '#ff8fb8');
      G.audio?.ui?.('error');
      I.useHit = false;
    }
    return;
  }
  if (!I?.use) {
    held = 0;
    return;
  }
  I.useHit = false;
  if (held < 0 || (held += raw) < HOLD[a.k]) {
    return;
  }
  held = -1;
  tellHost(me, a.k);
}

// ---------- the pump: held down, and now and then a beat to hit, as the jobs in Horror are ----------
function missed(me) {
  job.bad = G.time;
  job.at = -1;
  job.next = G.time + rr(1.6, 3);
  G.audio?.ui?.('error');
  tellHost(me, 4);
}
// at the pump the keys of the beat are not for jumping and shooting (player.js asks before it reads them)
function control(p, I) {
  if (!I?.use || !S || !api.standing(p) || gone(p.id) || !atPump(p)) {
    return;
  }
  if (I.jumpHit || I.fireHit) {
    job.tap = true;
  }
  I.jump = I.jumpHit = I.jet = I.fire = I.fireHit = I.slide = I.slideHit = I.flingHit = false;
  I.fwd = I.strafe = 0;
}
function work(me, I, here) {
  const t = G.time,
    on = here && !!I?.use;
  if (!on) {
    // letting go while the beat runs is a miss
    if (job.at >= 0 && here) {
      missed(me);
    }
    job.at = -1;
  } else {
    if (t - job.t > 0.3 || t < job.t) {
      job.next = t + rr(1.4, 2.4);
      job.at = -1;
      job.pulse = t + PULSE;
    }
    job.t = t;
    I.useHit = false;
    const strike = job.tap;
    job.tap = false;
    if (t >= job.pulse) {
      job.pulse = t + PULSE;
      tellHost(me, 3);
    }
    if (job.at < 0 && t >= job.next) {
      job.at = t;
      job.zone = rr(0.45, 0.7);
      G.audio?.ui?.('press');
    }
    if (job.at >= 0) {
      const k = (t - job.at) / BEAT;
      if (strike || k > 1) {
        if (strike && k >= job.zone - 0.03 && k <= job.zone + ZONE + 0.03) {
          job.ok = t;
          sound('zombie_note', { own: true, pitch: 1.4 });
          job.at = -1;
          job.next = t + rr(1.6, 3);
        } else {
          missed(me);
        }
      }
    }
  }
  drawJob(I, here, on);
}

// the word over the pump bar
function pumpWord(t, on) {
  if (t - job.ok < 0.6) {
    return 'Nice';
  }
  if (t - job.bad < 0.9) {
    return 'Spilt';
  }
  return on ? 'Pumping fuel' : 'Pump: hold to fill the fuel';
}
function drawJob(I, here, on) {
  if (!box) {
    const hud = document.querySelector('#hud');
    if (!hud || !here) {
      return;
    }
    box = document.createElement('div');
    box.className = 'h2-use ze-job';
    box.innerHTML =
      '<div class="h2-ask"><span></span><b></b></div><div class="h2-bar"><i></i></div><div class="h2-beat"><i></i><b></b><span></span></div>';
    hud.append(box);
  }
  show(box, here);
  if (!here) {
    return;
  }
  const touch = !!I?.touch,
    [ask, bar, beat] = box.children,
    [key, word] = ask.children,
    t = G.time;
  put(word, pumpWord(t, on));
  show(key, !touch && !on);
  html(key, cap(I?.keyOf?.('use') || 'E'));
  html(beat.children[2], touch ? 'Tap here' : cap(I?.pad ? 'RT' : I?.keyOf?.('jump') || 'Space'));
  box.classList.toggle('h2-good', t - job.ok < 0.6);
  box.classList.toggle('h2-bad', t - job.bad < 0.9);
  bar.firstChild.style.transform = `scaleX(${S.q[1].w.toFixed(3)})`;
  const beating = on && job.at >= 0;
  show(beat, beating);
  if (!beating) {
    return;
  }
  const k = (t - job.at) / BEAT;
  beat.children[0].style.left = `${(job.zone * 100).toFixed(1)}%`;
  beat.children[0].style.width = `${ZONE * 100}%`;
  beat.children[1].style.left = `${(clamp(k, 0, 1) * 100).toFixed(1)}%`;
  beat.classList.toggle('h2-now', k >= job.zone && k <= job.zone + ZONE);
}
// a finger on the beat, while another one holds use
function onTap(e) {
  const b = box && !box.hidden && box.children[2];
  if (!b || b.hidden || !G.input?.touch) {
    return;
  }
  const r = b.getBoundingClientRect();
  if (e.clientX > r.left - 30 && e.clientX < r.right + 30 && e.clientY > r.top - 30 && e.clientY < r.bottom + 40) {
    job.tap = true;
  }
}

// ---------- looks ----------
// the sculpts are in tools/things/zombieride.js. A part as it lies about or rides on a back
const partMesh = (kind) => sculpt('zombieride_' + kind);
function pumpMesh() {
  const o = new THREE.Group(),
    can = partMesh('fuel');
  can.position.set(-0.8, 0.68, 0.35);
  can.rotation.y = 0.4;
  o.add(sculpt('zombieride_pump'), can);
  return o;
}
// the chopper, nose to +z
function chopper(o, fit) {
  const spin = sculpt('zombieride_mainrotor'),
    tail = sculpt('zombieride_tailrotor'),
    f = partMesh('fuel'),
    c = partMesh('battery');
  spin.position.set(0, 3.5, -0.2);
  tail.position.set(0.22, 2.9, -4.2);
  f.position.set(-1.35, 1.1, -0.75);
  f.rotation.y = -Math.PI / 2;
  c.position.set(1.4, 0.6, -0.2);
  c.rotation.y = Math.PI / 2;
  o.add(sculpt('zombieride_chopper'), spin, tail, f, c);
  fit.push(spin, f, c);
  return { spin, tail };
}
// the rail car on its own bit of track. Three wheels are on, the fourth is the part
function car(o, track, fit) {
  const wheel = (x, z) => {
    const w = partMesh('cartwheel');
    w.position.set(x, 0.72, z);
    w.rotation.y = (Math.sign(x) * Math.PI) / 2;
    w.scale.setScalar(0.88);
    o.add(w);
    return w;
  };
  track.add(sculpt('zombieride_track'));
  o.add(sculpt('zombieride_car'));
  for (const [x, z] of [
    [-1.1, 1.5],
    [1.1, -1.5],
    [-1.1, -1.5],
  ]) {
    wheel(x, z);
  }
  const w = wheel(1.1, 1.5),
    f = partMesh('fuel'),
    c = partMesh('battery');
  f.position.set(-0.55, 1.56, 0.6);
  c.position.set(0.55, 1.4, 1.2);
  o.add(f, c);
  fit.push(w, f, c);
  return { spin: null, tail: null };
}
const beamMat = (color, opacity) =>
  new THREE.MeshBasicMaterial({
    color,
    transparent: true,
    opacity,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
    fog: false,
  });
function build() {
  const o = new THREE.Group(),
    body = new THREE.Group(),
    track = new THREE.Group(),
    fit = [];
  const extra = rail() ? car(body, track, fit) : chopper(body, fit);
  const shine = beamMat('#ffe23d', 0.3),
    lamp = beamMat('#ff4d5e', 0.5),
    sweep = beamMat('#fff3a0', 0.16);
  const pillar = new THREE.CylinderGeometry(0.35, 0.55, 16, 10, 1, true).translate(0, 8, 0),
    ringGeo = new THREE.RingGeometry(1, 1.25, 24).rotateX(-Math.PI / 2);
  const items = ICONS[kinds()].map((kind) => {
    const g = new THREE.Group(),
      lie = new THREE.Group(),
      m = partMesh(kind),
      ring = new THREE.Mesh(ringGeo, shine);
    ring.position.y = 0.08;
    lie.add(new THREE.Mesh(pillar, shine), ring);
    g.add(m, lie);
    o.add(g);
    return { g, m, lie };
  });
  const pump = pumpMesh();
  // a searchlight that turns, and the ring to stand in
  const light = new THREE.Group();
  for (const a of [0, Math.PI]) {
    const c = new THREE.Mesh(new THREE.ConeGeometry(2.2, 18, 12, 1, true).translate(0, -9, 0).rotateX(-1.2), sweep);
    c.rotation.y = a;
    light.add(c);
  }
  const zone = new THREE.Mesh(new THREE.RingGeometry(REACH - 0.25, REACH, 36).rotateX(-Math.PI / 2), shine),
    beacon = new THREE.Mesh(new THREE.SphereGeometry(0.44, 10, 8), lamp);
  beacon.position.set(0, 4.1, rail() ? -1.12 : -0.2);
  body.add(beacon);
  track.add(body);
  o.add(track, light, zone, pump);
  return { o, track, body, fit, items, pump, light, zone, beacon, shine, lamp, sweep, ...extra };
}
// nobody walks through the ride or the pump
function solid() {
  const m = map;
  if (!m?.posts) {
    return;
  }
  const want = [];
  if (S && S.n < OFF) {
    const [x, y, z, yaw] = S.r;
    for (const d of rail() ? [-1.2, 1.2] : [0]) {
      want.push({ x: x + Math.sin(yaw) * d, z: z + Math.cos(yaw) * d, r: rail() ? 1.2 : 1.45, y, h: y + 3.2 });
    }
  }
  const q = S?.q[1];
  if (q?.s == LOCKED) {
    want.push({ x: q.p[0], z: q.p[2], r: 0.6, y: q.p[1], h: q.p[1] + 2.3 });
  }
  if (want.length == posts.length) {
    return;
  }
  for (const p of posts) {
    const i = m.posts.indexOf(p);
    if (i >= 0) {
      m.posts.splice(i, 1);
    }
  }
  posts = want;
  m.posts.push(...posts);
}
function unbuild() {
  if (map?.posts) {
    for (const p of posts) {
      const i = map.posts.indexOf(p);
      if (i >= 0) {
        map.posts.splice(i, 1);
      }
    }
  }
  posts = [];
  map = null;
  if (!view) {
    return;
  }
  view.o.removeFromParent();
  view.o.traverse((c) => c.geometry?.userData.thing || c.geometry?.dispose());
  for (const m of [view.shine, view.lamp, view.sweep]) {
    m.dispose();
  }
  view = null;
}
// where the ride is in the shot of it leaving, k seconds in
function flight(k, out) {
  const [x, y, z, yaw] = S.r;
  if (rail()) {
    // a cut to the line: off into the tunnel
    const L = LINES[0],
      u = clamp(k / (AWAY - 1.5), 0, 1);
    return out.set(L.x1 - 34 + 40 * u * u, 0.05, L.z);
  }
  const up = Math.min(1, k / 2.5),
    off = Math.max(0, k - 2);
  return out.set(
    x + Math.sin(yaw) * off * off * 1.5,
    y + 11 * up * up * (3 - 2 * up) + off * 1.2,
    z + Math.cos(yaw) * off * off * 1.5,
  );
}
function animate(raw) {
  const t = performance.now() / 1000,
    [x, y, z, yaw] = S.r,
    icons = ICONS[kinds()];
  view.items.forEach((it, k) => {
    const q = S.q[k],
      p = q.s == 2 ? G.players.get(q.by) : null,
      big = q.s == HELD ? zed(q.z) : null;
    if (p) {
      (last[k] ||= V()).copy(p.p);
    }
    if (big) {
      (last[k] ||= V()).copy(big.p);
    }
    const on = (q.s == 1 && !!q.p) || !!big?.alive || (!!p?.alive && (p.id !== G.me || !!G.player?.third));
    it.g.visible = on;
    if (!on) {
      return;
    }
    it.lie.visible = !p;
    it.m.scale.setScalar(1);
    if (p) {
      it.g.position.set(p.p.x + Math.sin(p.yaw) * 0.68, p.p.y + 1.6, p.p.z + Math.cos(p.yaw) * 0.68);
      it.g.rotation.y = p.yaw;
      it.m.position.y = 0;
      it.m.rotation.set(0, 0, icons[k] == 'rotor' ? 0.9 : 0);
      it.m.scale.setScalar(icons[k] == 'rotor' ? 0.7 : 0.85);
    } else {
      it.g.position.copy(big ? big.p : A.fromArray(q.p));
      it.g.rotation.y = 0;
      // over the head of the big one, so that it can be told from the others
      it.m.position.y = (big ? 3.4 * big.scale : 1) + Math.sin(t * 3 + k) * 0.18;
      it.m.rotation.set(0, t * 1.6 + k, 0);
      if (Math.random() < raw * 5) {
        G.fx?.spark?.({
          p: V(
            it.g.position.x + rr(-0.7, 0.7),
            it.g.position.y + it.m.position.y + rr(-0.5, 0.8),
            it.g.position.z + rr(-0.7, 0.7),
          ),
          v: V(0, 2.5, 0),
          s: 0.45,
          c: '#fff3a0',
          life: 0.45,
          g: 0,
          line: 0.3,
        });
      }
    }
  });
  view.fit.forEach((m, k) => {
    m.visible = S.q[k].s == 3;
  });
  const pump = S.q[1];
  view.pump.visible = pump.s == LOCKED;
  if (pump.s == LOCKED) {
    view.pump.position.fromArray(pump.p);
    view.pump.rotation.y = Math.atan2(api.hold().x - pump.p[0], api.hold().z - pump.p[2]);
    view.pump.rotation.z = G.time - workedT < 1 || G.time - job.t < 0.2 ? Math.sin(t * 30) * 0.03 : 0;
  }
  view.track.position.set(x, y, z);
  view.track.rotation.y = yaw;
  view.body.position.set(0, 0, 0);
  view.body.rotation.set(0, 0, 0);
  view.body.visible = S.n != GONE;
  const runs = S.n == RUN || S.n == DOOR || S.n == OFF;
  if (view.spin && runs) {
    view.spin.rotation.y += raw * 18;
  }
  if (view.tail && runs) {
    view.tail.rotation.x += raw * 25;
  }
  if (S.n == OFF) {
    const k = AWAY - (S.t - G.time);
    view.track.position.copy(flight(k, A));
    if (rail()) {
      view.track.rotation.y = Math.PI / 2;
    } else {
      view.body.rotation.x = clamp(k - 2, 0, 1) * 0.22;
    }
  } else if (runs) {
    view.body.position.y = Math.sin(t * 38) * 0.025;
  }
  // broken: it smokes
  if ((S.n == STALL || (S.n == PART && !fitted())) && Math.random() < raw * (S.n == STALL ? 9 : 1.6)) {
    G.fx?.smoke?.({
      p: V(x + rr(-0.6, 0.6), y + 2.8, z + rr(-0.6, 0.6)),
      v: V(rr(-0.4, 0.4), rr(1, 2.2), rr(-0.4, 0.4)),
      s: rr(0.4, 0.9),
      life: rr(0.8, 1.4),
      grow: 0.4,
      drag: 1,
      c: '#8a7ab0',
      c2: '#453a5c',
    });
  }
  view.light.visible = horde();
  view.light.position.set(x, y + 4, z);
  view.light.rotation.y = t * 2.4;
  view.zone.visible =
    S.n == DOOR || S.n == STALL || (S.n == PART && (carries(G.me) >= 0 || (fitted() && wave() >= FROM)));
  view.zone.position.set(x, y + 0.1, z);
  view.zone.scale.setScalar(1 + Math.sin(t * 4) * 0.03);
  view.beacon.visible = (horde() || S.n == STALL) && ((t * 4) | 0) % 2 == 0;
  solid();
}
// sirens, blasts all round and loud music while it is held, and the big one behind it as it leaves
function noise(raw) {
  const [x, y, z] = S.r;
  if (horde() && G.dt > 0) {
    if (G.audio) {
      G.audio.intensity = 1;
    }
    if ((sirenT -= raw) <= 0) {
      sirenT = 2.4;
      sound('siren', { p: V(x, y + 3, z) });
    }
    if ((boomT -= raw) <= 0) {
      boomT = rr(0.7, 1.6);
      const a = rr(0, 6.28),
        d = rr(13, 30),
        p = V(x + Math.cos(a) * d, y + rr(1, 7), z + Math.sin(a) * d);
      G.fx?.explode?.(p, rr(2, 3.6));
      sound('boom', { p, vol: 0.6 });
    }
  }
  if (S.n != OFF) {
    return;
  }
  const k = AWAY - (S.t - G.time);
  if (shot < 1 && k > 2.6) {
    shot = 1;
    const p = rail() ? V(LINES[0].x1 - 24, 2, LINES[0].z) : V(x, y + 1.5, z);
    G.fx?.explode?.(p, 11);
    G.fx?.ring?.(V(p.x, y + 0.3, p.z), 20, 0.8, '#fff3a0', 1);
    G.fx?.confetti?.(V(p.x, p.y + 3, p.z), 90);
    G.fx?.shake?.(1);
    sound('bigboom', { p });
  }
}
// the shared look at it leaving, and for whoever is out, a friend who is still at it. True: the camera is mine
export function camera(raw) {
  if (!S?.r || G.mode != 'zombie' || G.phase != 'play') {
    return false;
  }
  const cam = G.cam,
    off = S.n == OFF && S.ab.length > 0;
  if (!off && !gone(G.me)) {
    return false;
  }
  if (off) {
    flight(AWAY - (S.t - G.time), B);
    if (rail()) {
      C.set(LINES[0].x1 - 38, 4.5, LINES[0].z + 8);
    } else {
      C.set(
        S.r[0] + Math.cos(S.r[3]) * 15 - Math.sin(S.r[3]) * 7,
        S.r[1] + 6,
        S.r[2] - Math.sin(S.r[3]) * 15 - Math.cos(S.r[3]) * 7,
      );
    }
    B.y += 1.8;
  } else {
    const l = [...G.players.values()].filter((q) => !q.dummy && api.standing(q)),
      p = l.find((q) => !q.bot) || l[0];
    if (p) {
      B.copy(p.p);
    } else {
      B.set(S.r[0], S.r[1], S.r[2]);
    }
    B.y += 2.3;
    C.copy(B);
    if (p) {
      C.x += Math.sin(p.yaw) * 6;
      C.z += Math.cos(p.yaw) * 6;
    } else {
      C.z += 12;
    }
    C.y += 2.5;
  }
  // pulled in when a wall is in the way
  A.subVectors(C, B);
  const l = A.length(),
    hit = G.world.ray(B, A.divideScalar(l || 1), l);
  if (hit) {
    C.copy(B).addScaledVector(A, Math.max(1, hit.t - 0.4));
  }
  if (off) {
    cam.position.copy(C);
  } else {
    cam.position.lerp(C, Math.min(1, raw * 6));
  }
  cam.lookAt(B);
  G.fx?.camera?.(cam);
  return true;
}

// ---------- the row on the HUD ----------
function buildUi() {
  const info = document.querySelector('#hud .z-top .z-info');
  if (!info) {
    return false;
  }
  row = document.createElement('div');
  row.className = 'z-esc box';
  row.hidden = true;
  row.innerHTML = `<span class="ze-parts">${ICONS[kinds()].map((n) => `<span>${icon(n, '')}</span>`).join('')}</span><i></i><b></b><span class="ze-pay">${icon('banana', '')}<i></i></span><span class="bar ze-hp"><i></i></span><span class="ze-hold"></span>`;
  info.after(row);
  const q = (s) => row.querySelector(s);
  ui = {
    parts: [...q('.ze-parts').children],
    list: q('.ze-parts'),
    have: q(':scope>i'),
    text: q(':scope>b'),
    pay: q('.ze-pay'),
    payT: q('.ze-pay i'),
    hp: q('.ze-hp'),
    hpFill: q('.ze-hp i'),
    hold: q('.ze-hold'),
    kind: rail(),
  };
  return true;
}
const put = (e, v) => {
  if (e._t !== v) {
    e._t = v;
    e.textContent = v;
  }
};
const html = (e, v) => {
  if (e._h !== v) {
    e._h = v;
    e.innerHTML = v;
  }
};
const show = (e, v) => {
  if (e.hidden === v) {
    e.hidden = !v;
  }
};
const clock = (s) => {
  s = Math.max(0, Math.ceil(s));
  return `${(s / 60) | 0}:${String(s % 60).padStart(2, '0')}`;
};
function draw(me) {
  if (ui && ui.kind != rail()) {
    row.remove();
    row = ui = null;
  }
  if (!ui && !buildUi()) {
    return;
  }
  const D = api.D(),
    on = !!S && !!me && D.phase != 'wait' && D.phase != 'over' && S.n != OFF;
  // the arrow and the light over a part say where: the row is only there when something changed or at the ride
  const sig = S && S.n + S.q.map((q) => q.s).join(),
    at = !!S?.r && dist(me, S.r[0], S.r[2]) < REACH + 3;
  if (on && row._was !== sig) {
    row._was = sig;
    row._t = S.q.every((q) => !q.s) ? -99 : G.time;
  }
  const idle = on && (S.n == PART || S.n == GONE) && !at && carries(me.id) < 0 && G.time - row._t > 5;
  show(row, on && !idle);
  if (!on || idle) {
    return;
  }
  const out = gone(me.id),
    have = S.q.filter((q) => q.s == 3).length,
    parts = S.n == PART && have < 3 && !out;
  row.classList.toggle('hot', horde() && !out);
  show(ui.list, parts);
  show(ui.have, false);
  show(ui.text, !parts);
  put(ui.have, `${have}/3`);
  ui.parts.forEach((e, k) => {
    e.classList.toggle('in', S.q[k].s == 3);
    e.classList.toggle('held', S.q[k].s == 2);
    e.classList.toggle('mine', S.q[k].s == 2 && S.q[k].by === me.id);
  });
  put(ui.text, task(me).t);
  // what leaving now would bring: it grows with every wave
  const pays =
    !out &&
    S.n != GONE &&
    ((S.n == PART && have == 3) || S.n == DOOR || (S.n == PART && !!S.r && dist(me, S.r[0], S.r[2]) < REACH + 3));
  show(ui.pay, pays);
  if (pays) {
    put(ui.payT, String(payFor(Math.max(FROM, wave()))));
  }
  show(ui.hp, !out && (S.n == RUN || S.n == STALL));
  const hp = Math.round(clamp(S.hp / S.max, 0, 1) * 100);
  if (ui.hpFill._k !== hp) {
    ui.hpFill._k = hp;
    ui.hpFill.style.transform = `translateX(${hp - 100}%)`;
  }
  const a = held > 0 ? action(me) : null,
    f = a?.k != null ? Math.round(clamp(held / HOLD[a.k], 0, 1) * 50) / 50 : 0;
  if (ui.hold._k !== f) {
    ui.hold._k = f;
    ui.hold.style.transform = `scaleX(${f})`;
  }
}

// ---------- every frame ----------
export function update(dt) {
  const m = G.world?.map,
    raw = G.raw || 0,
    me = G.self();
  if (S && m && mats.decor) {
    if (dt > 0 && api.rules()) {
      lead(dt, raw);
    }
    // in the ride or gone with it: out of the fight on every page
    for (const p of G.players.values()) {
      if (gone(p.id)) {
        p.alive = false;
        p.firing = p.jet = false;
        p.backAt = 0;
      }
    }
  }
  const up = !!S?.r && !!m && !!mats.decor;
  if (up) {
    if (map !== m) {
      unbuild();
      map = m;
      view = build();
      group.add(view.o);
    }
    group.visible = true;
    animate(raw);
    noise(raw);
  }
  hands(me, raw);
  draw(me);
}

// ---------- late joiners ----------
export const snapshot = () => (S ? pack() : null);
export function restore(s) {
  const n = (x, lo, hi) => (Number.isFinite(x) ? clamp(x, lo, hi) : lo),
    int = (x, hi) => n(x, 0, hi) | 0,
    pos = (p) => (Array.isArray(p) && p.length == 3 && p.every(Number.isFinite) ? p.slice() : null);
  const str = (x) => (typeof x === 'string' ? x : null);
  if (!s || typeof s !== 'object' || !Array.isArray(s.q) || s.q.length != 3 || !s.q.every(Array.isArray)) {
    return;
  }
  clear();
  S = {
    s: int(s.s, 1e6),
    trip: int(s.trip, 999),
    n: int(s.n, GONE),
    q: s.q.map(([st, a, by, p, z, w]) => {
      const q = { s: int(st, LOCKED), a: int(a, 15), by: str(by), p: pos(p), z: int(z, 1e6), w: n(w, 0, 1) };
      if ((q.s == 1 || q.s == LOCKED) && !q.p) {
        q.s = 0;
      }
      return q;
    }),
    r: Array.isArray(s.r) && s.r.length == 4 && s.r.every(Number.isFinite) ? s.r.slice() : null,
    hp: n(s.hp, 0, 2e4),
    max: n(s.max, 1, 2e4),
    t: n(s.t, 0, 1e5),
    left: n(s.left, 0, 100),
    boss: s.boss === true,
    ab: (Array.isArray(s.ab) ? s.ab : []).filter(str).slice(0, 8),
    out: (Array.isArray(s.out) ? s.out : [])
      .filter((o) => Array.isArray(o) && str(o[0]))
      .slice(0, 32)
      .map((o) => [o[0], int(o[1], 999)]),
  };
  seen = unpack(pack());
  shot = S.n == OFF ? 1 : 0;
}
export function rename(from, to) {
  for (const s of [S, seen]) {
    if (s) {
      for (const q of s.q) {
        if (q.by === from) {
          q.by = to;
        }
      }
      s.ab = s.ab.map((id) => (id === from ? to : id));
      for (const o of s.out) {
        if (o[0] === from) {
          o[0] = to;
        }
      }
    }
  }
}

// ---------- module ----------
export function clear() {
  unbuild();
  S = seen = null;
  held = sirenT = boomT = sendT = hordeT = 0;
  gateN = shot = 0;
  workedT = -9;
  Object.assign(job, { t: -9, at: -1, ok: -9, bad: -9, tap: false });
  paid.clear();
  last = [null, null, null];
  reset();
}
export function reset() {
  hint(null);
  if (group) {
    group.visible = false;
  }
  if (row) {
    row.hidden = true;
  }
  if (box) {
    box.hidden = true;
  }
}
export function init(g, a) {
  G = g;
  api = a;
  group = new THREE.Group();
  group.visible = false;
  G.scene.add(group);
  G.on('zride', onRide);
  G.on('zesc', onEsc);
  addEventListener('pointerdown', onTap, true);
  G.escape = {
    camera,
    way,
    result,
    control,
    model,
    get seed() {
      return S?.s;
    },
  };
}
