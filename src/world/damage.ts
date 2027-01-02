// Breaking: explosions (blast), single bullets (chip), the nuke (flatten) and the fall of what has lost its support.
// Called through G.world by weapons, vehicles and modes. chip is decided by the shooter alone and sent as 'brk';
// blast and flatten run on every screen from the same numbers and seed, so all end with the same blocks gone.
// State: the map object, and BUDGET (how many flying cubes and dust puffs one event may still spend).
// Careful: a block that is due to grow back still counts as standing, or screens drift apart. Hit points are counted by
// each shooter for itself. A message from another round (st.epoch) is ignored.

import { G, V, rr } from '../core.ts';
import * as props from './props.ts';
import * as impact from './impact.ts';
import { N, HALF, TALL, STATIC, cellAt, hash } from './build.ts';
import { M, WAIT_NUKE, col, now } from '../world.ts';
import { NEAR, neighbour, refreshAround, writeColor, writeScale } from './grid.ts';
import { PUT, unput } from './regrow.ts';
import { st } from './state.ts';

// ------------------------------------------------------------------ breaking

export const _cubeV = V(),
  BUDGET = { cubes: 0, smoke: 0 };
function chunk(m, id, vx, vy, vz) {
  if (BUDGET.cubes <= 0 || !G.fx?.cube) {
    return;
  }
  BUDGET.cubes--;
  const o = id * 3;
  col.setRGB(m.C[o], m.C[o + 1], m.C[o + 2]);
  G.fx.cube({
    p: V(m.X[id] + 0.5, m.Y[id] + 0.5, m.Z[id] + 0.5),
    v: V(vx, vy, vz),
    s: rr(0.5, 0.92),
    c: '#' + col.getHexString(),
    life: rr(1.5, 2.6),
    g: 22,
    b: 0.38,
  });
}
const hue = (m, id) => '#' + col.setRGB(m.C[id * 3], m.C[id * 3 + 1], m.C[id * 3 + 2]).getHexString();
function dust(x, y, z, s) {
  if (BUDGET.smoke <= 0 || !G.fx?.smoke) {
    return;
  }
  BUDGET.smoke--;
  G.fx.smoke({
    p: V(x, y, z),
    v: V(rr(-1.5, 1.5), rr(0.5, 2.5), rr(-1.5, 1.5)),
    s,
    grow: 0.2,
    c: '#fff1dc',
    c2: '#c9b199',
    heat: 0,
    op: 0.8,
    life: rr(0.7, 1.3),
    drag: 1.5,
  });
}
// A block that is due to grow back counts as being there. Clients grow at slightly different moments, so this
// is what keeps them in agreement when a building is hit in the middle of it.
export function kill(m, id) {
  if (!m.on[id] && !m.due[id]) {
    return false;
  }
  const q = m.builds[m.B[id]];
  if (q.hard) {
    return false;
  }
  if (m.due[id]) {
    m.due[id] = 0;
    q.due--;
    return true;
  }
  m.on[id] = 0;
  m.doom[id] = 0;
  q.lost++;
  if (m.sc[id]) {
    m.sc[id] = 0;
    q.burnt--;
  }
  writeScale(m, id, 0);
  refreshAround(m, id);
  return true;
}
function scorch(m, id) {
  const q = m.builds[m.B[id]];
  if (!m.on[id] || m.sc[id] || q.hard) {
    return;
  }
  m.sc[id] = 1;
  q.burnt++;
  writeColor(m, id);
}
/** A building was hit: its wait for growing back starts again. */
export function wake(m, q, wait?) {
  q.hitAt = now;
  q.wait = wait || m.wait;
  if (q.due) {
    q.stop = true;
  }
}
// everything that no longer reaches the ground falls
export function drop(m, q) {
  if (q.hard) {
    return 0;
  }
  const { seen, stack, on, due, base, rest } = m,
    held = (id) => base[id] || (rest[id] && (on[rest[id] - 1] || due[rest[id] - 1]));
  let top = 0,
    n = 0;
  for (let id = q.s; id < q.e; id++) {
    seen[id] = 0;
    if ((on[id] || due[id]) && held(id)) {
      seen[id] = 1;
      stack[top++] = id;
    }
  }
  while (top) {
    const id = stack[--top];
    for (const d of NEAR) {
      const o = neighbour(m, id, d);
      if (o >= q.s && o < q.e && (on[o] || due[o]) && !seen[o]) {
        seen[o] = 1;
        stack[top++] = o;
      }
    }
  }
  for (let id = q.s; id < q.e; id++) {
    if ((on[id] || due[id]) && !seen[id]) {
      kill(m, id);
      n++;
      m.fell?.(m.X[id], m.Y[id], m.Z[id]);
      chunk(m, id, rr(-1.5, 1.5), rr(-2, 1), rr(-1.5, 1.5));
      if (n % 14 == 1) {
        dust(m.X[id] + 0.5, m.Y[id] * 0.5, m.Z[id] + 0.5, rr(1, 2));
      }
    }
  }
  if (n > 60) {
    G.fx?.shake?.(Math.min(0.5, n / 400));
    G.audio?.play?.('land', { p: q.mesh.boundingSphere.center, vol: 1, pitch: 0.5 });
  }
  return n;
}
// hit: a bit for every build that lost something. Then what stood on those
export function settle(m, hit, wait?) {
  let n = 0;
  for (let round = 0; hit && round < 8; round++) {
    let more = 0;
    for (const q of m.builds) {
      if (!(hit & (1 << q.i)) || q.hard) {
        continue;
      }
      const k = drop(m, q);
      if (k) {
        wake(m, q, wait);
      }
      n += k;
      if (!round || k) {
        more |= q.carries;
      }
    }
    hit = more;
  }
  return n;
}
/** An explosion at p with radius r: same blocks on every screen for the same seed. Returns how many fell. */
export function blast(p, r, seed = 1) {
  const m = M;
  if (!m || !p || !(r > 0) || !isFinite(p.x + p.y + p.z + r)) {
    return 0;
  }
  r = Math.min(r, 30);
  seed = seed | 0;
  BUDGET.cubes = 90;
  BUDGET.smoke = 10;
  const R = r + 1.7,
    lo = (v) => Math.max(0, Math.floor(v - R + HALF)),
    hi = (v) => Math.min(N - 1, Math.floor(v + R + HALF));
  const j1 = Math.min(TALL - 1, Math.floor(p.y + R));
  let n = 0,
    hit = 0,
    chunks = 0;
  for (let j = Math.max(0, Math.floor(p.y - R)); j <= j1; j++) {
    for (let k = lo(p.z); k <= hi(p.z); k++) {
      for (let i = lo(p.x); i <= hi(p.x); i++) {
        const g = m.grid[cellAt(i, j, k)];
        if (g >= PUT && g < STATIC) {
          if (Math.hypot(i - HALF + 0.5 - p.x, j + 0.5 - p.y, k - HALF + 0.5 - p.z) < r) {
            unput(cellAt(i, j, k));
          }
          continue;
        }
        if (!g || g == STATIC) {
          continue;
        }
        const id = g - 1,
          dx = i - HALF + 0.5 - p.x,
          dy = j + 0.5 - p.y,
          dz = k - HALF + 0.5 - p.z;
        const d = Math.sqrt(dx * dx + dy * dy + dz * dz),
          e = r + hash(seed, id) - 0.5;
        if (d < e) {
          hit |= 1 << m.B[id];
          if (kill(m, id)) {
            n++;
            if (chunks++ < 50) {
              const s = rr(7, 14) / Math.max(0.5, d);
              chunk(m, id, dx * s, dy * s + rr(2, 7), dz * s);
            }
          }
        } else if (d < e + 1.1) {
          scorch(m, id);
        }
      }
    }
  }
  for (const q of m.builds) {
    if (hit & (1 << q.i) && !q.hard) {
      wake(m, q);
    }
  }
  return n ? n + settle(m, hit) : 0;
}
// a bullet hit. n is its damage. Only the shooter decides, then everyone hears about it.
export function chip(hit, n = 10, own = true) {
  const id = hit?.b,
    m = M;
  if (m && hit?.p && !(id >= 0) && !(id < -1)) {
    impact.solid(m, hit, n, props.kindAt(hit));
  }
  if (hit?.post?.prop != null) {
    if (own) {
      props.struck(hit, n);
    }
    return false;
  }
  // a put block: the shooter counts the damage and tells everyone when it breaks
  if (m && id < -1) {
    const c = -2 - id,
      q = m.put?.get(c);
    impact.block(hit.p, hit.n, n, '#c98b5a');
    if (own && q && (q.hp -= n) <= 0) {
      G.send('hbrk', { id: G.me, c });
      return true;
    }
    return false;
  }
  if (!m || !(id >= 0) || id >= m.n || !m.on[id]) {
    return false;
  }
  const q = m.builds[m.B[id]];
  impact.block(hit.p, hit.n, n, hue(m, id));
  if (q.hard || !own) {
    return false;
  }
  if (m.hp[id] > n) {
    m.hp[id] -= n;
    q.hitAt = now;
    return false;
  }
  G.send('brk', { i: [id], e: st.epoch });
  return true;
}
/** The message 'brk': a shooter says which blocks are gone. */
export function onBreak(d) {
  const m = M;
  if (!m || !Array.isArray(d?.i) || (d.e != null && d.e != st.epoch)) {
    return;
  }
  BUDGET.cubes = 24;
  BUDGET.smoke = 4;
  let hit = 0,
    said = 0;
  for (const id of d.i.slice(0, 64)) {
    if (!Number.isInteger(id) || id < 0 || id >= m.n) {
      continue;
    }
    const q = m.builds[m.B[id]];
    if (!kill(m, id)) {
      continue;
    }
    chunk(m, id, rr(-3, 3), rr(3, 7), rr(-3, 3));
    if (said++ < 3) {
      impact.block(V(m.X[id] + 0.5, m.Y[id] + 0.5, m.Z[id] + 0.5), null, 0, hue(m, id), true);
    }
    wake(m, q);
    hit |= 1 << q.i;
  }
  settle(m, hit);
}
// The nuke. Which blocks go is fixed by the seed, they vanish from the middle outwards over a second.
export function flatten(seed = 1) {
  const m = M;
  if (!m) {
    return;
  }
  for (let id = 0; id < m.n; id++) {
    const q = m.builds[m.B[id]];
    if (q.hard) {
      continue;
    }
    const d = Math.hypot(m.X[id] + 0.5, m.Z[id] + 0.5),
      e = 18 + hash(seed, id) * 6;
    if (d < e && (m.Y[id] > 1 || hash(seed + 7, id) < 0.8)) {
      m.doom[id] = 0.02 + d / 24;
    } else if (d < e + 4) {
      scorch(m, id);
    }
  }
  m.flat = { t: 0, n: 0 };
}
/** Each frame of the nuke: blocks vanish from the middle outwards. */
export function stepFlatten(m, dt) {
  m.flat.t += dt;
  BUDGET.cubes = 8;
  BUDGET.smoke = 2;
  for (let id = 0; id < m.n; id++) {
    if (m.doom[id] && m.doom[id] <= m.flat.t) {
      const x = m.X[id] + 0.5,
        z = m.Z[id] + 0.5,
        s = 14 / Math.max(3, Math.hypot(x, z));
      if (kill(m, id)) {
        if (Math.random() < 0.08) {
          chunk(m, id, x * s, rr(8, 18), z * s);
        }
        if (Math.random() < 0.01) {
          dust(x, m.Y[id], z, 2);
        }
      }
      m.doom[id] = 0;
    }
  }
  if (m.flat.t < 1.1) {
    return;
  }
  m.flat = null;
  m.doom.fill(0);
  BUDGET.cubes = 90;
  BUDGET.smoke = 12;
  let hit = 0;
  for (const q of m.builds) {
    if (q.lost) {
      wake(m, q, WAIT_NUKE);
      hit |= 1 << q.i;
    }
  }
  settle(m, hit, WAIT_NUKE);
}
