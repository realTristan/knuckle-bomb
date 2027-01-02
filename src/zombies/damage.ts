// Harm to zombies. Weapons come in through G.zombies.hit (weapons/combat and rules call it) on every page: a guest only
// shows the number and tells the host ('zhit'), the host applies it. Status effects, death and the popper's burst too.
// Careful: apply() and kill() must only count on the host. Damage goes through might() and shop.sauce() and moves.harm()
// on both sides: change one path and guests show other numbers than the host takes.
import { WEAPONS, V, clamp, arr } from '../core.ts';
import type { ZombieHit } from '../types/zombies.ts';
import { KINDS } from './kinds.ts';
import * as brain from './brain.ts';
import * as shop from './shop.ts';
import * as hard from './hardcore.ts';
import * as secret from './secret.ts';
import * as moves from './moves.ts';
import * as more from './moves2.ts';
import { effects } from '../weapons/combat.ts';
import { A, D, G, HARDEST, P, STATUS, byId, list, num, on, rules } from './state.ts';

// ---------- damage ----------
let sparked = 0;
// the big ones hit twice as hard on all but bosses, so nothing small walks away from a nuke
const might = (z, w) => secret.boost(w) * (WEAPONS[w]?.power && !KINDS[z.k].boss ? 2 : 1);
/** Hardcore: no second lift for this player in this wave. */
export const spent = (p) => hard.on() && !!D?.used[p.id];
// Hardcore: one lift a wave
let toldT = -9;
function no(z, by, text) {
  if ((by?.id ?? by) !== G.me || performance.now() < toldT) {
    return;
  }
  toldT = performance.now() + 2500;
  G.fx?.pop?.(text, V(z.p.x, z.p.y + 3 * z.scale, z.p.z), 24, '#dff6ff', true);
}
// the height and the side (from its middle, as its model has them) where a shot from somebody went into it.
// Nothing for what did not come from that direction: a blast goes where it likes
function where(z, m, p) {
  if (!p || !m.d || !G.mine(p)) {
    return;
  }
  const [dx, dy, dz] = m.d,
    flat2 = dx * dx + dz * dz,
    x = z.p.x - p.p.x,
    zz = z.p.z - p.p.z,
    t = (x * dx + zz * dz) / (flat2 || 1);
  if (flat2 < 0.04 || t <= 0 || (x * dx + zz * dz) / Math.sqrt(flat2 * (x * x + zz * zz) || 1) < 0.9) {
    return;
  }
  const ox = p.p.x + dx * t - z.p.x,
    oz = p.p.z + dz * t - z.p.z;
  m.y = +clamp((p.p.y + p.eye * p.scale + dy * t - z.p.y) / z.scale, -2, 6).toFixed(2);
  m.x = +clamp((oz * Math.sin(z.yaw) - ox * Math.cos(z.yaw)) / z.scale, -3, 3).toFixed(2);
}
// a direction that came as three numbers
const fromList = (d) => (Array.isArray(d) ? A.fromArray(d) : null);
// Weapons and everything else come through here (src/rules.ts). On the host it counts, a client tells the host
export function hit(z, dmg, o: { by?: any; dir?: any; w?: string; head?: boolean; knock?: any } = {}) {
  if (!on() || !z.alive || !(dmg > 0) || G.phase != 'play') {
    return;
  }
  // a ghost faded out or a digger underground: say why nothing happens
  if (moves.gone(z)) {
    return z.sk == 'ooze' ? undefined : no(z, o.by, 'Wait till it shows');
  }
  const by = o.by?.id ?? o.by ?? null;
  const d = o.dir?.isVector3 ? o.dir : fromList(o.dir);
  const m: ZombieHit = {
    id: by,
    z: z.id,
    dmg: +Math.min(num(dmg), HARDEST).toFixed(1),
    w: o.w || null,
    head: !!o.head,
    d: d && d.lengthSq() > 1e-6 ? arr(V().copy(d).normalize()) : null,
    k: +clamp(o.knock?.length?.() ?? num(o.knock), 0, 45).toFixed(1),
  };
  where(z, m, P(by));
  if (by === G.me && moves.weak(z, m) && G.time - sparked > 0.12) {
    sparked = G.time;
    G.fx?.confetti?.(V(z.p.x, z.p.y + 2.4 * z.scale, z.p.z), 5);
  }
  if (z.k == 'tin' && by === G.me && moves.harm(z, m) < m.dmg) {
    no(z, by, 'Armour! Hit the back');
  } else if (more.NOTE[z.k] && by === G.me && moves.harm(z, m) < m.dmg * 0.5) {
    no(z, by, more.NOTE[z.k]);
  }
  if (G.isHost) {
    return apply(z, m);
  }
  const p = P(by);
  if (!p || !G.mine(p)) {
    return;
  }
  z.hitT = G.time;
  G.local('zhurt', { id: z.id, dmg: moves.harm(z, m) * might(z, m.w) * shop.sauce(by), by, w: m.w, head: m.head });
  G.net?.broadcast('zhit', m);
}
/** Host: the one place where health goes down. */
export function apply(z, m) {
  const K = KINDS[z.k];
  // the small ones that have only just burst out are let be for a moment
  if (moves.gone(z) || G.time < z.safe) {
    return;
  }
  const by = m.id != null && P(m.id);
  if (by) {
    m.dmg = G.powers.defend(z, by, m.dmg)[0];
  }
  const raw = m.dmg * might(z, m.w) * shop.sauce(m.id);
  m.dmg = moves.harm(z, m) * might(z, m.w) * shop.sauce(m.id);
  more.parts(z, { ...m, dmg: raw });
  z.big = raw >= z.maxHp * 0.8 || (m.y == null && m.k >= 12 && raw >= z.maxHp * 0.4);
  z.hp -= m.dmg;
  z.hitT = G.time;
  z.by = m.id;
  z.w = m.w;
  if (m.d) {
    z.hitDir.fromArray(m.d);
    const f = m.k * K.push;
    z.v.addScaledVector(z.hitDir, f);
    if (z.v.y > 3) {
      z.ground = false;
    }
  }
  G.local('zhurt', { id: z.id, dmg: m.dmg, by: m.id, w: m.w, head: m.head });
  if (z.hp <= 0) {
    return moves.lasts(z, m) || kill(z);
  }
  const p = m.id != null && P(m.id);
  if (p) {
    effects(z, { to: z.id, by: m.id, w: m.w, dmg: m.dmg }, p);
  }
  // a good one makes it stagger. The big ones do not care
  if (!K.boss && z.act != 'rise' && m.dmg >= Math.max(30, z.maxHp * 0.22)) {
    z.act = 'hurt';
    z.actT = G.time;
  }
}
/** Host: a guest says what it hit; only its own players count. */
export function onHit(d, from) {
  const p = P(d.id),
    z = byId.get(d.z);
  if (on() && rules() && from !== G.me && p && p.owner === from && z?.alive) {
    apply(z, d);
  }
}
// share of a status time that sticks: bosses shake it off quickly, brutes fairly quickly
function toughness(k) {
  if (KINDS[k].boss) {
    return 0.25;
  }
  return k == 'brute' ? 0.6 : 1;
}
// ice, bubble and the rest. Only the host keeps them, bosses shake them off quickly
export function status(z, k, t, by) {
  if (!on() || !G.isHost || !z.alive || !STATUS.includes(k)) {
    return;
  }
  const s = t * toughness(z.k);
  if (s > 0) {
    z.st[k] = Math.max(z.st[k] || 0, G.time + s);
  } else {
    delete z.st[k];
  }
  if (k == 'burn') {
    z.burnBy = by?.id ?? null;
  }
}
/** Marks it dead and tells everybody (zdie). */
export function kill(z) {
  z.alive = false;
  z.hp = 0;
  z.act = 'dead';
  z.actT = G.time;
  if (rules()) {
    more.dead(z);
  }
  G.send('zdie', { id: z.id, k: z.k, p: arr(z.p), by: z.by, w: z.w });
  if (z.k == 'popper' && !z.burst) {
    pop(z, false);
  }
}
// a popper bursts: when it reaches somebody, and then it hurts them, or when it is shot, and then only its friends
export function pop(z, reached) {
  z.burst = true;
  G.send('zpop', { p: arr(z.p) });
  if (reached) {
    brain.splash(z.p, 4.2, KINDS.popper.dmg, 18);
  }
  for (const o of list) {
    if (o !== z && o.alive && o.p.distanceTo(z.p) < 4) {
      apply(o, {
        id: z.by,
        dmg: 60,
        w: null,
        head: false,
        d: arr(V().subVectors(o.p, z.p).setY(1).normalize()),
        k: 14,
      });
    }
  }
  if (z.alive) {
    z.by = z.w = null;
    kill(z);
  }
}
