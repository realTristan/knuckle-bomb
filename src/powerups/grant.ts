// Getting and losing a power up, on every screen: what the host's 'pow' does, the shield that breaks, and what a guest
// who joins late is told.
// Careful: anything new on a player (p.up, p.soak, p.haze) has to be cleared in clear(), and belongs in the snapshot.
import { POWERS } from '../powers.ts';
import { G, rr, V, clamp } from '../core.ts';
import { HEAL, SOAK, A, play, on, items, P, has, B, shared, MOST } from './state.ts';
import { name } from './hud.ts';

// ---------- getting and losing ----------
const TUNE = { heal: 1.12, speed: 1.26, jump: 1.34, shield: 0.84, fuel: 0.94, rage: 0.7, ghost: 1 };

export function grant(p, k) {
  const D = POWERS[k],
    me = p.id == G.me;
  if (k == 'heal') {
    p.hp = Math.min(p.maxHp, p.hp + HEAL);
    delete p.st.burn;
  } else {
    (p.up ||= {})[k] = G.time + D.secs;
    if (k == 'shield') {
      p.soak = SOAK;
    }
  }
  A.copy(p.p).y += 1.4 * p.scale;
  burst(A, D.c, me);
  play('power', me ? { own: true, pitch: TUNE[k] } : { p: A, pitch: TUNE[k] });
  if (me) {
    name(k);
  }
}

function burst(p, c, me) {
  const fx = G.fx;
  if (!fx) {
    return;
  }
  fx.ring(p, 3.2, 0.4, c, 0);
  fx.ring(p, 2.2, 0.3, '#fff', 1);
  for (let i = me ? 9 : 16; i--;) {
    const a = rr(0, 6.28),
      v = V(Math.cos(a) * 8, rr(-2, 8), Math.sin(a) * 8);
    fx.spark({ p, v, s: rr(0.5, 1.1), c: i % 3 ? c : '#fff', life: rr(0.2, 0.45), g: 10, line: 0.7 });
    if (i % 3 == 0) {
      fx.cube({
        p,
        v: v.multiplyScalar(0.7),
        s: rr(0.12, 0.22),
        c: i % 2 ? c : '#fff',
        life: rr(0.5, 1),
        g: 16,
        b: 0.4,
        fl: p.y - 1.3,
      });
    }
  }
}

export function clear(p) {
  if (p) {
    p.up = {};
    p.soak = 0;
    p.haze = 1;
  }
}

export function onPow(d, from) {
  if ((from !== G.me && from !== G.net?.hostId) || !on()) {
    return;
  }
  const old = items.get(d.i),
    p = P(d.id);
  if (old && !p && G.time >= old.at) {
    A.copy(old.p).y += 1.2;
    G.fx?.puff?.({ p: A, s: 0.7, grow: 0.1, c: '#fff6e8', c2: '#c9b199' });
  }
  items.set(d.i, { i: d.i, k: d.k, p: V(...d.p), at: G.time + d.t, t: 0 });
  if (p?.alive && d.g) {
    grant(p, d.g);
  }
}

export function onHurt(d) {
  const p = P(d.id);
  if (!p || d.s == null || !has(p, 'shield')) {
    return;
  }
  p.soak = Math.min(p.soak, d.s);
  p.shockT = 1;
  A.copy(p.p).y += 1.5 * p.scale;
  const o = p.id == G.me ? { own: true } : { p: A };
  if (p.soak > 0) {
    return play('clank', o);
  }
  delete p.up.shield;
  play('crack', o);
  G.fx?.ring?.(A, 3.4, 0.35, '#bfe0ff', 0);
  for (let i = 16; i--;) {
    const a = rr(0, 6.28);
    G.fx?.cube?.({
      p: A,
      v: B.set(Math.cos(a) * rr(3, 8), rr(1, 8), Math.sin(a) * rr(3, 8)),
      s: rr(0.14, 0.3),
      c: i % 3 ? '#4b9bff' : '#e4f2ff',
      life: rr(0.5, 1),
      g: 18,
      b: 0.4,
      fl: p.p.y,
    });
  }
}

// ---------- late joiners ----------
export function snapshot() {
  if (!shared()) {
    return null;
  }
  const up = [];
  for (const p of G.players.values()) {
    for (const k in p.up) {
      if (has(p, k)) {
        up.push([p.id, k, p.up[k] - G.time, p.soak || 0]);
      }
    }
  }
  return { items: [...items.values()].map((o) => [o.i, o.k, o.p.x, o.p.y, o.p.z, o.at - G.time]), up };
}

export function restore(s) {
  if (G.isHost || !shared() || !s || typeof s !== 'object') {
    return;
  }
  const num = Number.isFinite,
    list = (x) => (Array.isArray(x) ? x.slice(0, 64).filter(Array.isArray) : []),
    kind = (k) => typeof k === 'string' && Object.hasOwn(POWERS, k);
  items.clear();
  for (const [i, k, x, y, z, t] of list(s.items)) {
    if (Number.isInteger(i) && i >= 0 && i < MOST && kind(k) && [x, y, z, t].every(num)) {
      items.set(i, { i, k, p: V(x, y, z), at: G.time + clamp(t, -99, 60), t: 0 });
    }
  }
  for (const [id, k, t, soak] of list(s.up)) {
    const p = P(id);
    if (!p?.alive || !kind(k) || !num(t) || t <= 0) {
      continue;
    }
    (p.up ||= {})[k] = G.time + Math.min(t, POWERS[k].secs);
    if (k == 'shield') {
      p.soak = clamp(num(soak) ? soak : 0, 0, SOAK);
    }
  }
}
