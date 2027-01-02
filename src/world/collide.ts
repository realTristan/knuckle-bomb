// Moving bodies and rays through the blocks: collide (an upright cylinder with a cone foot, which makes steps and ramps
// smooth), fits, floorAt, solid and ray. Players, bots, zombies, vehicles and bullets all use these, on every screen.
// State: where each body was last (a WeakMap keyed by the position object) and scratch numbers.
// Careful: p is moved by the caller first and walked there from its last place, so a teleport has to be seen as one.
// Reuse of scratch objects means the result of one call must be read before the next.

import { G, V, clamp } from '../core.ts';
import { N, HALF, TALL, STATIC, cellAt } from './build.ts';
import { PUT } from './regrow.ts';
import { UNIT } from './bend.ts';
import { M, SKIN, STEP } from '../world.ts';

// ------------------------------------------------------------------ collision

// Bodies are upright cylinders with a cone shaped foot: a ledge at the rim lifts the body a little, a ledge
// under the middle lifts it fully. That is what makes one block steps and stairs smooth.
let lift = 0,
  liftD = 0,
  lnx = 0,
  lnz = 0,
  deep = 0,
  pnx = 0,
  pnz = 0;
const filled = (v) => v >= PUT || (v > 0 && M.on[v - 1] == 1);
// a block with bent corners (bend.ts): what it covers is the outline of its top or bottom corners, not its cell
const bentCell = (v) => !!M.bent && v < PUT && M.bent[v - 1] == 1;
const FOOT = [0, 1, 5, 4], // corners round the outline: north, east, south, west edge follow
  BEYOND = [
    [0, -1],
    [1, 0],
    [0, 1],
    [-1, 0],
  ],
  qx = [0, 0, 0, 0],
  qz = [0, 0, 0, 0],
  near = { d: 0, x: 0, z: 0, edge: 0, nx: 0, nz: 0 };
// the nearest place of the outline of block id to (x, z). d 0: inside, then nx, nz lead out over the edge `edge` away
function outline(id, top, x, z, i, j, k) {
  const K = M.K;
  for (let a = 0; a < 4; a++) {
    const c = FOOT[a],
      o = id * 24 + (c + (top ? 2 : 0)) * 3;
    qx[a] = M.X[id] + (c & 1) + K[o] / UNIT;
    qz[a] = M.Z[id] + (c >> 2) + K[o + 2] / UNIT;
  }
  let inside = false,
    best = Infinity,
    out = Infinity;
  for (let a = 0, b = 3; a < 4; b = a++) {
    if (qz[a] > z != qz[b] > z && x < ((qx[b] - qx[a]) * (z - qz[a])) / (qz[b] - qz[a]) + qx[a]) {
      inside = !inside;
    }
    const ex = qx[a] - qx[b],
      ez = qz[a] - qz[b],
      l = ex * ex + ez * ez;
    if (l < 1e-6) {
      continue;
    }
    const t = clamp(((x - qx[b]) * ex + (z - qz[b]) * ez) / l, 0, 1),
      cx = qx[b] + ex * t,
      cz = qz[b] + ez * t,
      // not Math.hypot, which is several times slower and this runs for every bent block near a body
      d = Math.sqrt((x - cx) * (x - cx) + (z - cz) * (z - cz));
    if (d < best) {
      best = d;
      near.x = cx;
      near.z = cz;
    }
    // edge b of the outline, and what lies beyond it: rather leave where no block is
    const [sx, sz] = BEYOND[b],
      ii = i + sx,
      kk = k + sz,
      taken = ii >= 0 && kk >= 0 && ii < N && kk < N && filled(M.grid[cellAt(ii, j, kk)]);
    if (d + (taken ? 3 : 0) < out) {
      out = d + (taken ? 3 : 0);
      near.edge = d;
      near.nx = ez / Math.sqrt(l);
      near.nz = -ex / Math.sqrt(l);
    }
  }
  near.d = inside ? 0 : best;
  if (inside) {
    near.x = x;
    near.z = z;
  }
  return near;
}
// height of the top or bottom (up 0) of a bent block over (x, z), on top of what the unbent block has there
function lifted(id, up, x, z) {
  const K = M.K,
    o = id * 24 + up * 6 + 1,
    u = clamp(x - M.X[id], 0, 1),
    w = clamp(z - M.Z[id], 0, 1);
  return ((K[o] * (1 - u) + K[o + 3] * u) * (1 - w) + (K[o + 12] * (1 - u) + K[o + 15] * u) * w) / UNIT;
}
// the top of bent block v over (x, z), or -1 when its outline does not cover the point
function bentTop(v, j, x, z, i, k) {
  const id = v - 1;
  return outline(id, true, x, z, i, j, k).d ? -1 : topOf(v, j, x, z) + lifted(id, 1, x, z);
}
function scanBent(x, y, z, r, h, step) {
  const g = M.grid;
  for (let k = Math.max(0, Math.floor(z - r - 1 + HALF)); k <= Math.min(N - 1, Math.floor(z + r + 1 + HALF)); k++) {
    for (let i = Math.max(0, Math.floor(x - r - 1 + HALF)); i <= Math.min(N - 1, Math.floor(x + r + 1 + HALF)); i++) {
      for (let j = Math.max(0, Math.floor(y - 1)); j <= Math.min(TALL - 1, Math.ceil(y + h)); j++) {
        const v = g[cellAt(i, j, k)];
        if (!v || !filled(v) || !bentCell(v)) {
          continue;
        }
        const id = v - 1;
        let q = outline(id, true, x, z, i, j, k);
        let top = topOf(v, j, q.x, q.z) + lifted(id, 1, q.x, q.z);
        // too high to step on: then the side of the block is what is in the way
        if (top - y > step) {
          q = outline(id, y + h / 2 > j + 0.5, x, z, i, j, k);
          top = topOf(v, j, q.x, q.z) + lifted(id, 1, q.x, q.z);
        }
        if (q.d >= r - SKIN * 0.5 || top <= y || j + lifted(id, 0, q.x, q.z) >= y + h - SKIN) {
          continue;
        }
        if (q.d) {
          touchCell(top, y, r, q.d, x - q.x, z - q.z, step, x, z, -1, 0, 0);
        } else {
          touchCell(top, y, r, 0, q.nx, q.nz, step, x, z, -1, 0, 0, 1, 1 + q.edge);
        }
      }
    }
  }
}
function topOf(v, j, x, z) {
  if (v >= PUT || !M.slope[v - 1]) {
    return j + 1;
  }
  const id = v - 1;
  return j + clamp(M.A[id] + M.SX[id] * (x - M.X[id] - 0.5) + M.SZ[id] * (z - M.Z[id] - 0.5), 0, 1);
}
function scan(x, y, z, r, h, step) {
  lift = 0;
  deep = 0;
  const g = M.grid,
    rr2 = (r - SKIN * 0.5) ** 2;
  const i0 = Math.max(0, Math.floor(x - r + HALF)),
    i1 = Math.min(N - 1, Math.floor(x + r + HALF));
  const k0 = Math.max(0, Math.floor(z - r + HALF)),
    k1 = Math.min(N - 1, Math.floor(z + r + HALF));
  const j0 = Math.max(0, Math.floor(y)),
    j1 = Math.min(TALL - 1, Math.ceil(y + h - SKIN) - 1);
  for (let k = k0; k <= k1; k++) {
    for (let i = i0; i <= i1; i++) {
      const cx = clamp(x, i - HALF, i - HALF + 1),
        cz = clamp(z, k - HALF, k - HALF + 1),
        dx = x - cx,
        dz = z - cz,
        d2 = dx * dx + dz * dz;
      if (d2 >= rr2) {
        continue;
      }
      for (let j = j0; j <= j1; j++) {
        const v = g[cellAt(i, j, k)];
        if (!v || !filled(v) || bentCell(v)) {
          continue;
        }
        touchCell(topOf(v, j, cx, cz), y, r, Math.sqrt(d2), dx, dz, step, x, z, i, j, k);
      }
    }
  }
  if (M.bent) {
    scanBent(x, y, z, r, h, step);
  }
  for (const p of M.posts) {
    const dx = x - p.x,
      dz = z - p.z,
      R = r + p.r;
    if (dx > R || dx < -R || dz > R || dz < -R || y >= p.h || (p.y && y + h <= p.y)) {
      continue;
    }
    const q = Math.sqrt(dx * dx + dz * dz),
      d = Math.max(0, q - p.r);
    if (d >= r - SKIN * 0.5) {
      continue;
    }
    touchCell(p.h, y, r, d, dx, dz, step, x, z, -1, 0, 0, q, p.r);
  }
}
function touchCell(top, y, r, d, dx, dz, step, x, z, i, j, k, post?, wide?) {
  if (top - y <= step) {
    const need = top - y - (d / r) * STEP;
    if (need > lift) {
      lift = need;
      liftD = d;
      lnx = d > 0 ? dx / d : 0;
      lnz = d > 0 ? dz / d : 0;
    }
    return;
  }
  let push = r - d + SKIN,
    nx = 0,
    nz = 0;
  const q = post ?? d;
  if (q > 1e-5) {
    nx = dx / q;
    nz = dz / q;
    if (post != null && d == 0) {
      push = r + wide - q + SKIN;
    }
  } else if (i >= 0) {
    // the middle is inside the block: leave by the nearest open side
    const fx = x + HALF - i,
      fz = z + HALF - k;
    let best = 9;
    for (const [a, b, t] of [
      [1, 0, 1 - fx],
      [-1, 0, fx],
      [0, 1, 1 - fz],
      [0, -1, fz],
    ]) {
      const ii = i + a,
        kk = k + b,
        free = ii >= 0 && kk >= 0 && ii < N && kk < N && !filled(M.grid[cellAt(ii, j, kk)]);
      if (t + (free ? 0 : 3) < best) {
        best = t + (free ? 0 : 3);
        nx = a;
        nz = b;
        push = t + r + SKIN;
      }
    }
  } else {
    nx = 1;
  }
  if (push > deep) {
    deep = push;
    pnx = nx;
    pnz = nz;
  }
}
const B = { x: 0, y: 0, z: 0 };
/** Is there room for a body here. */
export const fits = (x, y, z, r, h) => {
  scan(x, y, z, r, h, STEP);
  return deep < 0.004 && lift < 0.004 && y >= -0.001;
};
function slideOut(r, h) {
  for (let t = 0; t < 7; t++) {
    scan(B.x, B.y, B.z, r, h, STEP);
    if (deep < 0.0015) {
      break;
    }
    if (t == 6) {
      return false;
    }
    B.x += pnx * deep;
    B.z += pnz * deep;
    hitWall(pnx, pnz);
  }
  for (let t = 0; t < 3 && lift > 1e-4; t++) {
    const y = B.y + lift;
    scan(B.x, y, B.z, r, h, STEP);
    if (deep > 0.0015) {
      return false;
    }
    B.y = y;
  }
  return lift < 0.004;
}
let wx = 0,
  wz = 0,
  wn = 0,
  bound = false;
function hitWall(nx, nz) {
  wx += nx;
  wz += nz;
  wn++;
}
function keepIn(r) {
  const ex = Math.max(0, M.bx - r),
    ez = Math.max(0, M.bz - r);
  if (B.x > ex) {
    B.x = ex;
    bound = true;
  } else if (B.x < -ex) {
    B.x = -ex;
    bound = true;
  }
  if (B.z > ez) {
    B.z = ez;
    bound = true;
  } else if (B.z < -ez) {
    B.z = -ez;
    bound = true;
  }
}
// one small sideways move. Never ends in a worse place than it started.
function moveFlat(dx, dz, r, h) {
  const x = B.x,
    y = B.y,
    z = B.z;
  for (let t = 0; t < 3; t++) {
    B.x = x + (t == 2 ? 0 : dx);
    B.y = y;
    B.z = z + (t == 1 ? 0 : dz);
    keepIn(r);
    if (
      slideOut(r, h) &&
      Math.abs(B.x) <= M.bx - r + 0.002 &&
      Math.abs(B.z) <= M.bz - r + 0.002 &&
      (!M.shut || !M.shut(B.x, B.z) || M.shut(x, z))
    ) {
      return;
    }
    if (t == 0) {
      if (Math.abs(dx) > Math.abs(dz)) {
        hitWall(-Math.sign(dx), 0);
      } else if (dz) {
        hitWall(0, -Math.sign(dz));
      }
    }
  }
  B.x = x;
  B.y = y;
  B.z = z;
}
// push a body that is inside something to the nearest free place, upwards when it is equally far
function unstick(r, h) {
  B.y = clamp(B.y, 0, M.roof || 90);
  keepIn(r);
  if (fits(B.x, B.y, B.z, r, h)) {
    return;
  }
  const x = B.x,
    y = B.y,
    z = B.z,
    mx = M.bx - r,
    mz = M.bz - r;
  scan(x, y, z, r, h, STEP);
  const on = y + lift;
  if (deep < 0.004 && lift > 0 && fits(x, on, z, r, h)) {
    B.y = on;
    return;
  }
  for (let s = 0.2; s < TALL + 2; s += s < 3 ? 0.2 : 0.5) {
    if (fits(x, y + s, z, r, h)) {
      B.y = y + s;
      return;
    }
    if (s < 12) {
      for (let a = 0; a < 8; a++) {
        const nx = x + Math.cos(a * 0.7854) * s,
          nz = z + Math.sin(a * 0.7854) * s;
        if (Math.abs(nx) > mx || Math.abs(nz) > mz || M.shut?.(nx, nz)) {
          continue;
        }
        for (const up of [0, 0.5, 1]) {
          if (fits(nx, y + up, nz, r, h)) {
            B.x = nx;
            B.y = y + up;
            B.z = nz;
            return;
          }
        }
      }
    }
  }
  B.y = M.roof || TALL + 0.01;
}
const memory = new WeakMap();
// p has already been moved by the caller. Walks it there from where it last was, in small steps.
export function collide(p, r = 0.62, h = 2.9, v) {
  let L = memory.get(p);
  if (!L) {
    memory.set(
      p,
      (L = { m: 0, x: 0, y: 0, z: 0, ground: false, wallN: null, ceil: false, bound: false, n: V(), floor: 0 }),
    );
  }
  if (!M) {
    return L;
  }
  if (!isFinite(p.x + p.y + p.z)) {
    if (L.m == M.no) {
      p.set(L.x, L.y, L.z);
    } else {
      p.copy(M.spawns[0]);
    }
    v.set(0, 0, 0);
  }
  if (!isFinite(v.x + v.y + v.z)) {
    v.set(0, 0, 0);
  }
  const was = L.ground;
  const lid = M.roof || (M.closed?.() ? TALL - 8 : 70); // below the top of the walls round a closed area
  let ground = false,
    ceil = false;
  wx = wz = wn = 0;
  bound = false;
  let dx = p.x - L.x,
    dy = p.y - L.y,
    dz = p.z - L.z;
  const far = Math.hypot(dx, dy, dz);
  if (L.m != M.no || far > v.length() * 0.08 + 1 || !fits(L.x, L.y, L.z, r, h)) {
    B.x = p.x;
    B.y = p.y;
    B.z = p.z;
    unstick(r, h);
  } else {
    B.x = L.x;
    B.y = L.y;
    B.z = L.z;
    const n = Math.max(1, Math.ceil(far / Math.min(0.3, r * 0.5)));
    dx /= n;
    dy /= n;
    dz /= n;
    for (let s = 0; s < n; s++) {
      if (dx || dz) {
        moveFlat(dx, dz, r, h);
      }
      if (dy > 0 && !ceil) {
        const top = Math.ceil(B.y + h - SKIN * 2),
          y = B.y + dy;
        scan(B.x, y, B.z, r, h, STEP);
        if (deep > 0.0015 || lift > 0.004) {
          B.y = Math.max(B.y, top - h);
          if (!fits(B.x, B.y, B.z, r, h)) {
            B.y = Math.min(y, top - h - SKIN);
          }
          if (!fits(B.x, B.y, B.z, r, h)) {
            B.y = y - dy;
          }
          ceil = true;
        } else {
          B.y = y;
        }
        if (B.y > lid) {
          B.y = lid;
          ceil = true;
        }
      } else if (dy < 0) {
        const y = B.y;
        B.y = Math.max(0, y + dy);
        if (B.y == 0) {
          ground = true;
        }
        scan(B.x, B.y, B.z, r, h, STEP - dy + 0.01);
        if (lift > 0) {
          B.y += lift;
          ground = true;
          if (!fits(B.x, B.y, B.z, r, h)) {
            B.y = y;
          }
        } else if (!fits(B.x, B.y, B.z, r, h)) {
          B.y = y;
          ground = true;
        }
      }
    }
  }
  // standing test, and glue to stairs on the way down
  if (!ground && v.y <= 0.01) {
    const d = was ? 0.5 : 0.03;
    if (B.y <= d) {
      if (fits(B.x, 0, B.z, r, h)) {
        B.y = 0;
        ground = true;
      }
    }
    if (!ground) {
      const y = B.y - d;
      scan(B.x, y, B.z, r, h, STEP + d + 0.01);
      const at = y + lift;
      if (lift > 0 && lift <= d + 0.004 && fits(B.x, at, B.z, r, h)) {
        B.y = at;
        ground = true;
      }
    }
  }
  // hanging on a ledge by the toes: slip off it
  if (ground && B.y > 0.05) {
    scan(B.x, B.y - 0.02, B.z, r, h, STEP + 0.03);
    if (lift > 0 && liftD > 0.02 && floorAt(B.x, B.z, B.y + 0.05) < B.y - 0.06) {
      const s = Math.min(0.05, (G.dt || 0.016) * 3);
      moveFlat(lnx * s, lnz * s, r, h);
    }
  }
  const wall = wn > 0 && Math.hypot(wx, wz) > 0.01;
  if (wall) {
    const q = Math.hypot(wx, wz);
    wx /= q;
    wz /= q;
    const into = v.x * wx + v.z * wz;
    if (into < 0) {
      v.x -= wx * into;
      v.z -= wz * into;
    }
  }
  if (bound) {
    if (Math.abs(B.x) >= M.bx - r - 0.002 && v.x * B.x > 0) {
      v.x = 0;
    }
    if (Math.abs(B.z) >= M.bz - r - 0.002 && v.z * B.z > 0) {
      v.z = 0;
    }
  }
  if (ceil && v.y > 0) {
    v.y = 0;
  }
  if (M.roof && v.y > 0) {
    v.y = Math.min(v.y, Math.max(0, lid - B.y) * 5);
  } // a soft lid instead of a bump
  if (ground && v.y < 0) {
    v.y = 0;
  }
  L.wallN = null;
  if (wall) {
    L.wallN = L.n.set(wx, 0, wz);
  } else {
    scan(B.x, B.y, B.z, r + 0.09, h, STEP);
    if (deep > 0 && (pnx || pnz)) {
      L.wallN = L.n.set(pnx, 0, pnz);
    }
  }
  // nobody gets a grip on the wall of a closed area
  if (L.wallN && M.barred?.(B.x - L.n.x * (r + 0.5), B.z - L.n.z * (r + 0.5))) {
    L.wallN = null;
  }
  p.x = L.x = B.x;
  p.y = L.y = B.y;
  p.z = L.z = B.z;
  L.m = M.no;
  L.ground = ground;
  L.ceil = ceil;
  L.bound = bound;
  return L;
}
// highest floor at or below y
export function floorAt(x, z, y = 99) {
  if (!M) {
    return 0;
  }
  const i = Math.floor(x) + HALF,
    k = Math.floor(z) + HALF;
  if (i < 0 || k < 0 || i >= N || k >= N) {
    return 0;
  }
  for (let j = Math.min(TALL - 1, Math.floor(y + 0.05)); j >= 0; j--) {
    const v = M.grid[cellAt(i, j, k)];
    if (v && filled(v) && !bentCell(v)) {
      const t = topOf(v, j, x, z);
      if (t <= y + 0.05) {
        return t;
      }
    }
    if (M.bent) {
      const t = bentOver(x, j, z, y + 0.05);
      if (t >= 0) {
        return t;
      }
    }
  }
  return 0;
}
// the highest top, at most `most`, of the bent blocks of layer j over (x, z): they reach into the cells next to theirs
function bentOver(x, j, z, most) {
  const i0 = Math.floor(x) + HALF,
    k0 = Math.floor(z) + HALF;
  let top = -1;
  for (let k = Math.max(0, k0 - 1); k <= Math.min(N - 1, k0 + 1); k++) {
    for (let i = Math.max(0, i0 - 1); i <= Math.min(N - 1, i0 + 1); i++) {
      const v = M.grid[cellAt(i, j, k)];
      if (v && filled(v) && bentCell(v)) {
        const t = bentTop(v, j, x, z, i, k);
        if (t <= most && t > top) {
          top = t;
        }
      }
    }
  }
  return top;
}
/** Is this point inside something. */
export function solid(x, y, z) {
  if (y < 0) {
    return true;
  }
  if (!M || Math.abs(x) >= M.bx || Math.abs(z) >= M.bz) {
    return true;
  }
  if (y >= TALL) {
    return false;
  }
  const j = Math.floor(y),
    v = M.grid[cellAt(Math.floor(x) + HALF, j, Math.floor(z) + HALF)];
  if (M.bent) {
    // a top that was bent up reaches into the layer above
    if (bentOver(x, j, z, Infinity) > y || (j && bentOver(x, j - 1, z, Infinity) > y)) {
      return true;
    }
    if (v && filled(v) && bentCell(v)) {
      return false;
    }
  }
  return !!v && filled(v) && y < topOf(v, j, x, z);
}
// d must be a unit vector
export function ray(o, d, max = 200) {
  if (!M || !isFinite(o.x + o.y + o.z + d.x + d.y + d.z)) {
    return null;
  }
  let t = 0,
    end = max,
    kind = null,
    nx = 0,
    ny = 0,
    nz = 0,
    post = null;
  // the box of the arena: start at its edge when outside, stop at its edge when inside
  const inside = Math.abs(o.x) <= M.bx && Math.abs(o.z) <= M.bz;
  let t0 = 0,
    t1 = max,
    bx = 0,
    bz = 0;
  for (const a of [0, 2]) {
    const p = a ? o.z : o.x,
      q = a ? d.z : d.x,
      e = a ? M.bz : M.bx;
    if (Math.abs(q) < 1e-9) {
      if (Math.abs(p) > e) {
        t1 = -1;
      }
      continue;
    }
    const u = (-Math.sign(q) * e - p) / q,
      w = (Math.sign(q) * e - p) / q;
    if (u > t0) {
      t0 = u;
    }
    if (w < t1) {
      t1 = w;
      bx = a ? 0 : -Math.sign(q);
      bz = a ? -Math.sign(q) : 0;
    }
  }
  if (inside && t1 < end) {
    end = Math.max(0, t1);
    kind = 'bound';
    nx = bx;
    nz = bz;
  }
  if (d.y < -1e-6 && !M.stars) {
    const f = -o.y / d.y;
    if (f >= 0 && f < end) {
      end = f;
      kind = 'floor';
      nx = nz = 0;
      ny = 1;
    }
  }
  if (t0 <= Math.min(t1, end)) {
    for (const p of M.posts) {
      const x = o.x - p.x,
        z = o.z - p.z,
        a = d.x * d.x + d.z * d.z,
        b = x * d.x + z * d.z,
        c = x * x + z * z - p.r * p.r,
        D = b * b - a * c;
      // a prop can be hit from above too
      if (p.prop != null && d.y < -1e-6) {
        const s = (p.h - o.y) / d.y;
        if (s >= 0 && s < end && (x + d.x * s) ** 2 + (z + d.z * s) ** 2 < p.r * p.r) {
          end = s;
          kind = 'block';
          nx = nz = 0;
          ny = 1;
          post = p;
        }
      }
      if (a < 1e-9 || D < 0) {
        continue;
      }
      const s = (-b - Math.sqrt(D)) / a,
        y = o.y + d.y * s;
      if (s >= 0 && s < end && y > (p.y || 0) && y < p.h) {
        end = s;
        kind = 'block';
        nx = (x + d.x * s) / p.r;
        ny = 0;
        nz = (z + d.z * s) / p.r;
        post = p;
      }
    }
    const stop = Math.min(end, t1);
    t = t0;
    const e = 1e-6;
    let i = Math.floor(o.x + d.x * (t + e)) + HALF,
      j = Math.floor(o.y + d.y * (t + e)),
      k = Math.floor(o.z + d.z * (t + e)) + HALF;
    const si = d.x > 0 ? 1 : -1,
      sj = d.y > 0 ? 1 : -1,
      sk = d.z > 0 ? 1 : -1;
    const di = Math.abs(1 / d.x),
      dj = Math.abs(1 / d.y),
      dk = Math.abs(1 / d.z);
    let ti = d.x ? (i - HALF + (d.x > 0 ? 1 : 0) - o.x) / d.x : Infinity,
      tj = d.y ? (j + (d.y > 0 ? 1 : 0) - o.y) / d.y : Infinity,
      tk = d.z ? (k - HALF + (d.z > 0 ? 1 : 0) - o.z) / d.z : Infinity;
    let fx = 0,
      fy = 0,
      fz = 0;
    for (let guard = 0; guard < 400 && t <= stop; guard++) {
      if (j >= TALL && d.y >= 0) {
        break;
      }
      const next = Math.min(ti, tj, tk);
      if (i >= 0 && k >= 0 && i < N && k < N && j >= 0 && j < TALL) {
        const v = M.grid[cellAt(i, j, k)];
        if (v && filled(v)) {
          let id;
          if (v == STATIC) {
            id = -1;
          } else if (v >= PUT) {
            id = -2 - cellAt(i, j, k);
          } else {
            id = v - 1;
          }
          // below -1: a put block
          if (id < 0 || !M.slope[id]) {
            return {
              t,
              p: V(o.x + d.x * t, o.y + d.y * t, o.z + d.z * t),
              n: fx || fy || fz ? V(fx, fy, fz) : V(-d.x, -d.y, -d.z),
              kind: 'block',
              b: id,
            };
          }
          const a = o.y + d.y * t - topOf(v, j, o.x + d.x * t, o.z + d.z * t),
            b = o.y + d.y * next - topOf(v, j, o.x + d.x * next, o.z + d.z * next);
          if (a <= 1e-5 || b < 0) {
            const s = a <= 1e-5 ? t : t + (a / (a - b)) * (next - t);
            if (s <= stop) {
              return {
                t: s,
                p: V(o.x + d.x * s, o.y + d.y * s, o.z + d.z * s),
                n: a <= 1e-5 && (fx || fy || fz) ? V(fx, fy, fz) : V(-M.SX[id], 1, -M.SZ[id]).normalize(),
                kind: 'block',
                b: id,
              };
            }
          }
        }
      }
      t = next;
      fx = fy = fz = 0;
      if (ti <= tj && ti <= tk) {
        i += si;
        ti += di;
        fx = -si;
      } else if (tj <= tk) {
        j += sj;
        tj += dj;
        fy = -sj;
      } else {
        k += sk;
        tk += dk;
        fz = -sk;
      }
    }
  }
  if (!kind) {
    return null;
  }
  return {
    t: end,
    p: V(o.x + d.x * end, o.y + d.y * end, o.z + d.z * end),
    n: V(nx, ny, nz),
    kind,
    b: -1,
    ...(post?.prop != null && { post, o: o.clone() }),
  };
}
