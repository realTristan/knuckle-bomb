// The run over the network. The host sends all zombies about eight times a second ('zs', from update) as short arrays;
// guests take them over and glide between them. snapshot and restore carry the whole state to a late joiner or new host
// (net.ts calls them through G.zombies).
// Careful: pack() and fits() must agree on the number of fields, and net/schema.ts on their limits. Whatever is added to D
// must be added to snapshot and restore, and checked there: it comes from another machine.
import { clamp } from '../core.ts';
import { IDS, ACTS, KINDS } from './kinds.ts';
import * as shop from './shop.ts';
import * as hard from './hardcore.ts';
import * as secret from './secret.ts';
import * as escape from './escape.ts';
import * as moves from './moves.ts';
import * as more from './moves2.ts';
import * as areas from './areas.ts';
import * as bosses from './bosses.ts';
import { airborne, landing } from './lobs.ts';
import { settle } from './downed.ts';
import { A, CROWD, D, EYE, G, LOW, PHASES, SEND, STATUS, byId, fromHost, list, num, on, people } from './state.ts';
import { make, refresh, remove } from './horde.ts';

// ---------- over the network ----------
const r2 = (x) => Math.round(x * 100) / 100;
function pack(z) {
  let bits = 0;
  for (let i = 0; i < STATUS.length; i++) {
    if (z.st[STATUS[i]] > G.time) {
      bits |= 1 << i;
    }
  }
  return [
    z.n,
    IDS.indexOf(z.k),
    clamp(r2(z.p.x), -100, 100),
    clamp(r2(z.p.y), -30, 160),
    clamp(r2(z.p.z), -100, 100),
    r2(Math.atan2(Math.sin(z.yaw), Math.cos(z.yaw))),
    ACTS.indexOf(z.act),
    Math.ceil(clamp(z.hp / z.maxHp, 0, 1) * 100 - 1e-6),
    bits,
    moves.code(z),
    z.off,
  ];
}
/** All living zombies as arrays. */
export const packed = () => list.filter((z) => z.alive).map(pack);
const fits = (e) =>
  Array.isArray(e) &&
  e.length == 11 &&
  e.every((x) => Number.isFinite(x)) &&
  Number.isInteger(e[0]) &&
  e[0] > 0 &&
  e[0] <= 1e6 &&
  IDS[e[1]] &&
  ACTS[e[6]];
// what the host saw, for those who only draw
function take(l) {
  const seen = new Set();
  for (const e of l) {
    if (!fits(e)) {
      continue;
    }
    const [n, k, x, y, zz, yaw, act, share, bits, sk, off] = e;
    let z = byId.get('z' + n);
    if (z && !z.alive) {
      continue;
    }
    if (!z) {
      z = make(n, IDS[k], A.set(x, y, zz), yaw);
    }
    seen.add(z.id);
    // seen from outside: should this page become the host, it has no memory of what it is doing
    z.far = true;
    moves.unpack(z, sk);
    if (z.off != off) {
      z.off = off;
      more.rig(z);
    }
    z.from.copy(z.p);
    z.to.set(x, y, zz);
    z.blend = 0;
    z.yawTo = yaw;
    if (z.act != ACTS[act]) {
      z.act = ACTS[act];
      z.actT = G.time;
    }
    z.hp = (z.maxHp * clamp(share, 0, 100)) / 100;
    STATUS.forEach((s, i) => {
      if (bits & (1 << i)) {
        z.st[s] = G.time + 0.4;
      } else {
        delete z.st[s];
      }
    });
  }
  for (let i = list.length; i--;) {
    if (list[i].alive && !seen.has(list[i].id)) {
      remove(i);
    }
  }
  refresh();
}
/** Guest: the zombies as the host has them. */
export function onState(d, from) {
  if (!on() || G.isHost || !fromHost(from)) {
    return;
  }
  D.todo = d.t;
  take(d.l);
}
/** Guest: moves a zombie between two states. */
export function glide(z, dt) {
  if (!z.alive) {
    return;
  }
  z.blend = Math.min(1.5, z.blend + dt / SEND);
  z.p.lerpVectors(z.from, z.to, Math.min(1, z.blend));
  z.v.subVectors(z.to, z.from).multiplyScalar(z.blend < 1.5 ? 1 / SEND : 0);
  z.yaw += Math.atan2(Math.sin(z.yawTo - z.yaw), Math.cos(z.yawTo - z.yaw)) * Math.min(1, dt * 12);
  z.scale = KINDS[z.k].scale * (z.st.shrink ? 0.55 : 1);
  z.move = z.act == 'climb' ? 'climb' : 'ground';
}
// ---------- late joiners ----------
/** For a late joiner or a new host. */
export function snapshot() {
  if (!on()) {
    return null;
  }
  const { wave, phase, at, until, todo, survived = 0, boss = false } = D;
  return {
    wave,
    phase,
    at,
    until,
    todo,
    survived,
    boss,
    down: { ...D.down },
    splats: { ...D.splats },
    goo: moves.puddles(),
    air: airborne(),
    fallen: bosses.snapshot(),
    used: { ...D.used },
    hard: hard.snapshot(),
    shop: shop.snapshot(),
    secret: secret.snapshot(),
    escape: escape.snapshot(),
    l: packed(),
  };
}
/** Takes over what the host had; checks every field, it comes from another machine. */
export function restore(s) {
  if (
    !on() ||
    !s ||
    typeof s !== 'object' ||
    !PHASES.includes(s.phase) ||
    !Number.isInteger(s.wave) ||
    s.wave < 0 ||
    s.wave > 999
  ) {
    return;
  }
  const time = (x) => clamp(num(x), 0, G.time + 60);
  Object.assign(D, {
    wave: s.wave,
    phase: s.phase,
    at: time(s.at),
    until: time(s.until),
    todo: clamp(num(s.todo) | 0, 0, 5000),
    survived: clamp(num(s.survived) | 0, 0, 999),
    boss: s.boss === true,
    down: {},
    lift: {},
    splats: {},
  });
  for (const p of people()) {
    const own = (o) => (o && Object.hasOwn(o, p.id) ? o[p.id] : null),
      down = own(s.down),
      n = own(s.splats);
    if (down != null) {
      D.down[p.id] = time(down);
      D.lift[p.id] = 0;
      p.eye = LOW;
      p.hp = 0;
    } else {
      p.eye = EYE;
    }
    if (n != null) {
      D.splats[p.id] = clamp(num(n) | 0, 0, 1e5);
    }
  }
  list.length = 0;
  byId.clear();
  take(Array.isArray(s.l) ? s.l.slice(0, CROWD) : []);
  for (const z of list) {
    z.p.copy(z.to);
    z.from.copy(z.to);
    z.yaw = z.yawTo;
  }
  moves.puddles(s.goo);
  landing(s.air);
  bosses.restore(s.fallen);
  for (const p of people()) {
    if (s.used && Object.hasOwn(s.used, p.id)) {
      D.used[p.id] = true;
    }
  }
  shop.restore(s.shop);
  hard.restore(s.hard);
  secret.restore(s.secret);
  escape.restore(s.escape);
  areas.sync(D);
  // who joins in the middle of a wave had been put in the middle before this came: over to somebody who stands
  const me = G.self();
  if (me?.alive && D.phase == 'wave' && !(me.id in D.down)) {
    settle(me);
  }
}
