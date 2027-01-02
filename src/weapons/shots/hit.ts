// What a flying thing meets: the map, players and vehicles (sweep), and what follows (bounce, boom, strike, reel).
// Used by the behaviours in blasts.ts, thrown.ts and big.ts and by the packs through kit.
// Careful: sweep returns one shared object, use it before the next call. Damage only where s.mine.
import { d1, d2, Z, d3 } from './scratch.ts';
import { kit } from '../../guns/kit.ts';
import { rayWorld, rayPlayers, eyeOf } from '../util.ts';
import { G } from '../../core.ts';
import { explode, hurt, hurtVehicle } from '../combat.ts';
import { drop, crumble } from './flight.ts';
import { TYPES } from '../shots.ts';

// move along velocity, stop at the first thing. Returns null | {wall} | {pl}
const res = { wall: null, pl: null, head: false, veh: null };

export function sweep(s, dt, o: { ghost?: boolean; noPl?: boolean } = {}) {
  const sp = s.v.length(),
    len = sp * dt;
  if (len < 1e-5) {
    return null;
  }
  d1.copy(s.v).divideScalar(sp);
  if (kit.warp?.(s, d1, len)) {
    return null;
  } // into a portal pipe, out of the other (guns/h.js)
  const w = o.ghost ? null : rayWorld(s.p, d1, len + s.r),
    wt = w && w.kind != 'none' && w.t <= len + s.r ? w.t : 1e9;
  const h = o.noPl ? null : rayPlayers(s.p, d1, Math.min(len, wt), s.skip, s.r, s.hit.length ? s.hit : null, s.by);
  res.wall = res.pl = res.veh = null;
  const car = o.noPl ? null : hitCar(s.p, d1, Math.min(len, h ? h.t : wt), s.by, s.hit);
  if (car) {
    s.p.addScaledVector(d1, car.t);
    res.veh = car.v;
    return res;
  }
  if (h) {
    s.p.addScaledVector(d1, h.t);
    res.pl = h.pl;
    res.head = h.head;
    return res;
  }
  if (wt < 1e9) {
    if (s.mine && w.raw?.post) {
      G.props?.struck(w.raw, 25, s.by);
    }
    s.p.addScaledVector(d1, Math.max(0, wt - s.r));
    res.wall = w;
    return res;
  }
  s.p.addScaledVector(s.v, dt);
  return null;
}

const car = { t: 0, v: null };

export function hitCar(o, d, max, by, skip?) {
  car.v = null;
  car.t = max;
  for (const v of G.vehicles?.list || []) {
    if (!v.p || v.hp <= 0 || v.dead || skip?.includes(v) || (by && (v.driver === by || v.by === by))) {
      continue;
    }
    const r = v.r || 1.4;
    d2.set(v.p.x - o.x, v.p.y + r * 0.7 - o.y, v.p.z - o.z);
    const t = d2.dot(d),
      l = d2.lengthSq();
    if (l > r * r && t < 0) {
      continue;
    }
    const q = l - t * t;
    if (q > r * r) {
      continue;
    }
    const u = l < r * r ? 0 : t - Math.sqrt(r * r - q);
    if (u < car.t) {
      car.t = u;
      car.v = v;
    }
  }
  return car.v ? car : null;
}

export function bounce(s, n, k, slide = 0.8) {
  const q = s.v.dot(n);
  if (q < 0) {
    s.v.addScaledVector(n, -q * (1 + k));
  }
  s.v.multiplyScalar(slide);
  s.p.addScaledVector(n, 0.03);
}

export const face = (s, v) => {
  if (v.lengthSq() > 0.01) {
    s.g.quaternion.setFromUnitVectors(Z, d3.copy(v).normalize());
  }
};

export const boom = (s, r, dmg, o?) => {
  if (s.mine) {
    explode(s.p, r, dmg, s.by, gunOf(s), o);
  }
  drop(s, true);
};

export const owner = (s) => G.players.get(s.by) || G.replay?.owner(s.by); // the play of the match has its own

// the weapon a flying thing belongs to. Packs may have several kinds for one weapon
export const gunOf = (s) => TYPES[s.type].w || s.type;

// drags whoever fired towards s.p, on a rope or a tongue. True once there, or after `most` seconds. s.stuck starts at 0
export function reel(s, o, dt, speed = 30, near = 2.1, most = 1.15) {
  s.stuck += dt;
  eyeOf(o, d2).y -= 0.9;
  d3.copy(s.p).sub(d2);
  const l = d3.length();
  if (!s.mine) {
    return l < near + 0.3 || s.stuck > most + 0.05;
  }
  if (l < near || s.stuck > most) {
    if (l < 5) {
      o.v.y = Math.max(o.v.y, 8);
    }
    return true;
  }
  o.v.lerp(d3.multiplyScalar(speed / l), Math.min(1, dt * 16));
  o.ground = false;
  return false;
}

export function strike(s, h, dmg, knock, head = 1) {
  crumble(s);
  if (!s.mine) {
    return;
  }
  d3.copy(s.v).normalize();
  d3.y = Math.max(d3.y, 0.1);
  if (h.pl) {
    hurt(h.pl, dmg * (h.head ? head : 1), s.by, gunOf(s), d3, { head: h.head && head > 1, knock });
  } else if (h.veh) {
    hurtVehicle(h.veh, dmg, s.by, gunOf(s));
  }
}
