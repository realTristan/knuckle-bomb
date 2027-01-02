// Growing back and everything that puts blocks: the regrow animation, player made blocks (put/unput), restore for a new
// round, places a mode keeps free (keepFree) and the packed state a late joiner gets (state/setState).
// The host says what grows ('rebuild'), every screen animates it. world.update steps it.
// Careful: restore() must reset every per block and per building field, it is what makes a second match clean.
// state() holds broken blocks only: blocks that players put are not in it, and no one sends them to a late joiner.

import type { Building } from '../types/world.ts';
import { G } from '../core.ts';
import { N, HALF, TALL, cellAt } from './build.ts';
import { HP, HP_GLASS, M, POP, REGROW, now, tmpP } from '../world.ts';
import { BUDGET, drop, kill, settle, wake } from './damage.ts';
import { refreshAround, writeBlock, writeColor, writeScale } from './grid.ts';
import { st } from './state.ts';

// ------------------------------------------------------------------ growing back

function occupied(m, id) {
  const x = m.X[id],
    y = m.Y[id],
    z = m.Z[id];
  // a bent block (bend.ts) reaches beyond its cell
  const out = m.bent?.[id] ? 0.7 : 0;
  const inside = (p, r, h) =>
    p &&
    p.x + r > x - out &&
    p.x - r < x + 1 + out &&
    p.z + r > z - out &&
    p.z - r < z + 1 + out &&
    p.y < y + 1.05 + out &&
    p.y + h > y - 0.05;
  for (const p of G.players.values()) {
    if (p.alive && inside(p.p, p.r * p.scale + 0.2, p.h * p.scale + 0.1)) {
      return true;
    }
  }
  // nor on a zombie: one that is walled in can hold up the whole wave
  if (G.mode == 'zombie') {
    for (const z of G.zombies.list) {
      if (z.alive && inside(z.p, 0.62 * z.scale + 0.2, 2.9 * z.scale + 0.1)) {
        return true;
      }
    }
  }
  const L = G.vehicles?.list;
  if (L) {
    for (const v of L) {
      if (inside(v.p, (v.r || 2) + 0.5, v.h || 2.6)) {
        return true;
      }
    }
  }
  return false;
}
// Somebody hit a building while it was growing. It waits for quiet again, and the host names the blocks that are
// not back yet, so they are gone for everybody no matter how far the growing had come there.
export function pause(m, q) {
  q.stop = false;
  if (!G.isHost) {
    return;
  }
  const L = [];
  for (let id = q.s; id < q.e; id++) {
    if (m.due[id]) {
      L.push(id);
    }
  }
  for (let i = 0; i < L.length; i += 399) {
    G.send('rebuild', { b: [q.i, ...L.slice(i, i + 399)] });
  }
}
function onPause(m, L) {
  const q = m.builds[L[0]];
  if (!q || q.hard) {
    return;
  }
  q.hitAt = now;
  for (let i = 1; i < L.length; i++) {
    const id = L[i];
    if (!(id >= q.s && id < q.e)) {
      continue;
    }
    if (m.due[id]) {
      m.due[id] = 0;
      q.due--;
    } else if (m.on[id]) {
      kill(m, id);
    }
  }
  if (!q.due) {
    q.grow = null;
  }
  drop(m, q);
}
/** The message 'rebuild': the host says what grows back, or what stays gone. */
export function onRebuild(d) {
  if (M && Array.isArray(d?.b)) {
    return onPause(M, d.b);
  }
  const m = M,
    q = Number.isInteger(d?.b) ? m?.builds[d.b] : null;
  if (!q || q.hard || m.flat || q.wait == Infinity) {
    return;
  }
  const L = new Int32Array(q.lost + q.burnt);
  let n = 0;
  for (let id = q.s; id < q.e && n < L.length; id++) {
    if ((!m.on[id] || m.sc[id]) && !m.open?.[id]) {
      L[n++] = id;
    }
  }
  if (!n) {
    return;
  }
  for (let i = 0; i < n; i++) {
    if (!m.on[L[i]] && !m.due[L[i]]) {
      m.due[L[i]] = 1;
      q.due++;
    }
  }
  q.grow = { L, n, i: 0, acc: 0, rate: n / REGROW, later: 0, hold: 0 };
}
/** Each frame: lets some blocks of one building pop back where nobody stands. */
export function stepGrow(m, q, dt) {
  const w = q.grow;
  if (w.hold > 0) {
    w.hold -= dt;
    return;
  }
  w.acc += dt * w.rate;
  while (w.acc >= 1 && w.i < w.n) {
    w.acc--;
    const id = w.L[w.i++];
    if (m.on[id]) {
      if (m.sc[id]) {
        m.sc[id] = 0;
        q.burnt--;
        writeColor(m, id);
      }
      continue;
    }
    if (!m.due[id]) {
      continue;
    } // broken again before it was back
    if (occupied(m, id)) {
      w.L[w.later++] = id;
      continue;
    } // someone stands there, try again at the end
    m.due[id] = 0;
    q.due--;
    m.on[id] = 2;
    m.popT[id] = 0;
    m.hp[id] = m.glass[id] ? HP_GLASS : HP;
    q.lost--;
    m.pops.push(id);
    writeBlock(m, id, 0.01);
    refreshAround(m, id);
    if (now - st.popSound > 0.11) {
      st.popSound = now;
      G.audio?.play?.('rebuild', {
        p: tmpP.set(m.X[id] + 0.5, m.Y[id] + 0.5, m.Z[id] + 0.5),
        vol: 0.35,
        pitch: 0.8 + (w.i / w.n) * 0.7,
      });
    }
  }
  if (w.i >= w.n) {
    if (w.later) {
      w.n = w.later;
      w.later = 0;
      w.i = 0;
      w.hold = 0.4;
    } else {
      q.grow = null;
    }
  }
}
/** Each frame: the bounce of blocks that just came back. */
export function stepPops(m, dt) {
  const L = m.pops;
  let k = 0;
  for (let a = 0; a < L.length; a++) {
    const id = L[a];
    if (m.on[id] != 2) {
      continue;
    } // shot while growing
    const t = (m.popT[id] += dt) / POP;
    if (t < 1) {
      const u = t - 1;
      writeScale(m, id, Math.max(0.01, 1 + 2.7 * u * u * u + 1.7 * u * u));
      L[k++] = id;
      continue;
    }
    if (occupied(m, id)) {
      m.popT[id] = POP;
      writeScale(m, id, 0.5);
      L[k++] = id;
      continue;
    }
    m.on[id] = 1;
    writeScale(m, id, 1);
  }
  L.length = k;
}
// Blocks that players put into empty cells. Solid for everybody like any block, whoever put them takes them away again
export const PUT = 64000;
/** Puts a player block into an empty cell. */
export function put(c) {
  const m = M;
  if (!m || !(c >= 0) || c >= m.grid.length || m.put?.has(c)) {
    return false;
  }
  const v = m.grid[c];
  if (v && (v >= PUT || m.on[v - 1] || m.due[v - 1])) {
    return false;
  } // taken, or a block that is about to grow back
  (m.put ||= new Map()).set(c, { was: v, hp: 45 });
  m.grid[c] = PUT;
  return true;
}
/** Takes it away again. */
export function unput(c) {
  const q = M?.put?.get(c);
  if (!q) {
    return;
  }
  M.put.delete(c);
  M.grid[c] = q.was;
}
// the cell of a point, -1 outside the arena, and back
export const cellOf = (p) => {
  const i = Math.floor(p.x) + HALF,
    j = Math.floor(p.y),
    k = Math.floor(p.z) + HALF;
  return !M ||
    Math.abs(p.x) >= M.bx ||
    Math.abs(p.z) >= M.bz ||
    j < 0 ||
    j >= TALL ||
    i < 0 ||
    k < 0 ||
    i >= N ||
    k >= N
    ? -1
    : cellAt(i, j, k);
};
/** Middle of a cell. */
export const cellPos = (c, out) =>
  out.set((c % N) - HALF + 0.5, Math.floor(c / (N * N)) + 0.5, (Math.floor(c / N) % N) - HALF + 0.5);
/** Everything as new, for a new round. Must reset every field that play changes. */
export function restore(m) {
  if (m.put) {
    for (const [c, q] of m.put) {
      m.grid[c] = q.was;
    }
    m.put.clear();
  }
  for (const q of m.builds) {
    q.lost = q.burnt = q.due = 0;
    q.hitAt = -99;
    q.grow = null;
    q.stop = false;
    q.wait = m.wait;
  }
  for (let id = 0; id < m.n; id++) {
    const fresh = m.on[id] == 1 && !m.sc[id];
    m.on[id] = 1;
    m.due[id] = 0;
    m.sc[id] = 0;
    m.doom[id] = 0;
    m.hp[id] = m.glass[id] ? HP_GLASS : HP;
    m.popT[id] = 0;
    if (!fresh) {
      m.seen[id] = 2;
    } else {
      m.seen[id] = 0;
    }
  }
  for (let id = 0; id < m.n; id++) {
    if (m.seen[id] == 2) {
      writeBlock(m, id, 1);
      refreshAround(m, id);
    }
  }
  m.pops.length = 0;
  m.flat = null;
  if (m.rip) {
    m.rip.length = 0;
  }
  if (m.open) {
    for (let id = 0; id < m.n; id++) {
      if (m.open[id]) {
        m.open[id] = 0;
        empty(m, id);
      }
    }
  }
}
// a block that stays away: it is not counted as lost, so nothing grows it back
function empty(m, id) {
  const q = m.builds[m.B[id]];
  if (q.hard || m.open[id]) {
    return;
  }
  kill(m, id);
  m.open[id] = 1;
  q.lost--;
}
// A mode keeps a place free, for a goal: no block stands where inside(x, y, z) says so until the next game.
// What loses its hold by that goes too. Hard walls stay
export function keepFree(inside) {
  const m = M;
  if (!m) {
    return;
  }
  m.open ||= new Uint8Array(m.n);
  const hit = new Set<Building>(),
    cubes = BUDGET.cubes,
    smoke = BUDGET.smoke;
  BUDGET.cubes = BUDGET.smoke = 0;
  for (let id = 0; id < m.n; id++) {
    if (!m.open[id] && inside(m.X[id] + 0.5, m.Y[id] + 0.5, m.Z[id] + 0.5)) {
      empty(m, id);
      hit.add(m.builds[m.B[id]]);
    }
  }
  for (const q of hit) {
    drop(m, q);
    for (let id = q.s; id < q.e; id++) {
      if (!m.on[id] && !m.due[id]) {
        empty(m, id);
      }
    }
  }
  BUDGET.cubes = cubes;
  BUDGET.smoke = smoke;
  st.shadowDirty = true;
}
/** New round: all stands at once and ripples up on screen. n is the round. */
export function rebuild(n = 0) {
  const m = M;
  if (!m) {
    return;
  }
  st.epoch = n & 1023;
  restore(m);
  m.rip = [];
  for (let id = 0; id < m.n; id++) {
    if (m.seen[id] == 2) {
      m.popT[id] = -Math.hypot(m.X[id] + 0.5, m.Y[id], m.Z[id] + 0.5) / 45;
      writeScale(m, id, 0.01);
      m.rip.push(id);
    }
  }
  if (m.rip.length) {
    G.audio?.play?.('rebuild', { vol: 0.6, own: true });
  }
  st.shadowDirty = true;
}
/** Each frame of that ripple. */
export function stepRipple(m, dt) {
  const L = m.rip;
  let k = 0;
  for (let a = 0; a < L.length; a++) {
    const id = L[a];
    if (m.on[id] != 1) {
      continue;
    }
    const t = (m.popT[id] += dt) / POP,
      u = t - 1;
    let choice;
    if (t >= 1) {
      choice = 1;
    } else if (t <= 0) {
      choice = 0.01;
    } else {
      choice = Math.max(0.01, 1 + 2.7 * u * u * u + 1.7 * u * u);
    }
    writeScale(m, id, choice);
    if (t < 1) {
      L[k++] = id;
    }
  }
  L.length = k;
}
// late joiners: one bit per block, 1 = gone
export function state() {
  const m = M;
  if (!m) {
    return '';
  }
  let any = false,
    s = '';
  const u = new Uint8Array(Math.ceil(m.n / 8));
  for (let id = 0; id < m.n; id++) {
    if ((!m.on[id] && !m.due[id]) || m.doom[id]) {
      u[id >> 3] |= 1 << (id & 7);
      any = true;
    }
  }
  if (!any) {
    return m.kind;
  }
  for (const c of u) {
    s += String.fromCharCode(c);
  }
  return m.kind + ':' + btoa(s);
}
/** A late joiner takes over what is already broken. */
export function setState(s) {
  const m = M;
  if (!m || typeof s !== 'string') {
    return false;
  }
  const [kind, bits] = s.split(':');
  if (kind != m.kind) {
    return false;
  }
  let u = '';
  try {
    u = bits ? atob(bits) : '';
  } catch {
    return false;
  }
  if (bits && u.length != Math.ceil(m.n / 8)) {
    return false;
  }
  restore(m);
  BUDGET.cubes = BUDGET.smoke = 0;
  if (bits) {
    for (let id = 0; id < m.n; id++) {
      if ((u.charCodeAt(id >> 3) >> (id & 7)) & 1) {
        kill(m, id);
      }
    }
    let hit = 0;
    for (const q of m.builds) {
      if (q.lost) {
        wake(m, q);
        hit |= 1 << q.i;
      }
    }
    settle(m, hit);
  }
  return true;
}
