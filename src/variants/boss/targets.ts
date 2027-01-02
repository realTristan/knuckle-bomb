// What can be hit: invisible bodies in G.extra. Only the page that owns the shooter counts its damage; a guest gathers it
// and asks the host (`bh`). harm() is host only and is where a part breaks and pays.
import { V, rr } from '../../core.ts';
import { levelNow } from '../../rules.ts';
import {
  P,
  G,
  B,
  T2,
  S,
  CORE,
  broken,
  X,
  pending,
  minis,
  HARD,
  PARTS,
  PAY_PART,
  num,
  flushT,
  setFlushT,
} from './state.ts';
import { warn } from './attacks.ts';

// ---------- what can be hit ----------
export function thing(id, name, r, dud, hit) {
  return {
    id,
    name,
    extra: true,
    ghost: true,
    dud,
    ball: r,
    scale: r / 0.66,
    r: 0.62,
    h: 2.9,
    eye: 1.35,
    p: V(),
    v: V(),
    yaw: 0,
    pitch: 0,
    hp: 100,
    maxHp: 100,
    alive: false,
    owner: null,
    bot: false,
    dummy: false,
    king: false,
    safe: 0,
    st: {},
    look: { char: 0, fit: 0, skin: 0 },
    w: null,
    load: [],
    move: 'ground',
    firing: false,
    hit,
  };
}
// Moves a target so that its ball sits on a point
export const at = (q, x, y, z) => {
  q.p.set(x, y - 1.35 * q.scale, z);
};
// The middle of a target's ball
export const mid = (q, out) => out.set(q.p.x, q.p.y + 1.35 * q.scale, q.p.z);
// only whoever shot counts what it did
export function mine(o) {
  const by = o.by?.id ?? o.by,
    p = by != null && P(by);
  return p && G.mine(p) ? p : null;
}
// Sparks for a shot that does no harm
export function clink(q) {
  if (G.time - (q.clink || 0) < 0.15 && G.time >= q.clink) {
    return;
  }
  q.clink = G.time;
  mid(q, B).add(T2.set(rr(-1, 1), rr(-1, 1), rr(-1, 1)).setLength(q.ball));
  for (let i = 0; i < 3; i++) {
    G.fx?.spark?.({
      p: B.clone(),
      v: V(rr(-8, 8), rr(-2, 8), rr(-8, 8)),
      s: rr(0.4, 0.7),
      line: 0.6,
      c: '#fff6e6',
      life: 0.18,
      g: 12,
    });
  }
}
// i: 0..6 a part, 10.. a helper
export function struck(i, q, dmg, o) {
  if (!S || S.deadAt || !(dmg > 0) || G.phase != 'play') {
    return;
  }
  const p = mine(o);
  if (!p) {
    return;
  }
  if (i == CORE && broken() < CORE) {
    if (p.id == G.me) {
      warn('Break the parts first');
    }
    return clink(q);
  }
  dmg = Math.min(dmg, 600);
  G.local('zhurt', { id: q.id, dmg, by: p.id, head: i == CORE });
  if (X.host) {
    return harm(p.id, i, dmg);
  }
  let l = pending.get(p.id);
  if (!l) {
    pending.set(p.id, (l = new Map()));
  }
  l.set(i, (l.get(i) || 0) + dmg);
}
// Host only: damage to a part or helper, and what it pays
export function harm(by, i, dmg) {
  if (!S || S.deadAt || !S.max) {
    return;
  }
  if (i >= 10) {
    const m = minis[i - 10];
    if (!m || !(m.hp > 0)) {
      return;
    }
    m.hp -= dmg / (80 * HARD[levelNow()]);
    if (m.hp <= 0) {
      m.hp = 0;
      X.add(by, 2);
    }
    return;
  }
  if (!PARTS[i] || !(S.f[i] > 0) || (i == CORE && broken() < CORE)) {
    return;
  }
  S.f[i] = Math.max(0, S.f[i] - dmg / (S.max * PARTS[i].share));
  if (S.f[i] > 0.004) {
    return;
  }
  S.f[i] = 0;
  X.add(by, PAY_PART);
  if (i == 4 || i == 5) {
    S.stag = G.time + 3;
  }
  S.sendT = 0;
}
// The host takes a guest's gathered damage (`bh`), only for its own players
export function hits(d, from) {
  const p = P(d.a);
  if (!X.host || !p || p.owner !== from || !Array.isArray(d.v)) {
    return;
  }
  for (let j = 0; j + 1 < Math.min(d.v.length, 24); j += 2) {
    const i = d.v[j],
      dmg = num(d.v[j + 1]);
    if (Number.isInteger(i) && dmg > 0) {
      harm(p.id, i, Math.min(dmg, 900));
    }
  }
}
// A guest sends the gathered damage now and then
export function flush(dt) {
  if (setFlushT(flushT - dt) > 0) {
    return;
  }
  setFlushT(0.15);
  for (const [by, l] of pending) {
    const v = [];
    for (const [i, n] of l) {
      if (v.length < 24) {
        v.push(i, Math.round(n * 10) / 10);
      }
    }
    if (v.length) {
      X.ask('bh', { a: by, v });
    }
  }
  pending.clear();
}
