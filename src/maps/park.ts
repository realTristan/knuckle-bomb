// Theme park: a coaster that drives its loop and runs people over, a tower to fall from, a log flume, a carousel and stalls.
// Everything that moves follows from G.time alone, so every page agrees and nothing is sent.
import {
  Group,
  Mesh,
  InstancedMesh,
  BoxGeometry,
  BufferGeometry,
  Float32BufferAttribute,
  MeshBasicMaterial,
  Matrix4,
  Quaternion,
  Vector3,
  DoubleSide,
} from 'three';
import { G, V, clamp } from '../core.ts';
import {
  Plan,
  Batch,
  thing,
  palm,
  pine,
  pad,
  land,
  crowd,
  newMap,
  fix,
  spot,
  mats,
  INK,
  YEL,
  CREAM,
  PINK,
  CYAN,
  WAIT,
} from '../world/build.ts';
import { arena } from '../world/duel.ts';
import { cells, covering, put, valance } from './cover.ts';

export const SCULPTS = ['extra', 'fun', 'blocks'];

const SKY = ['#1e8fe8', '#ffe6c9', '#fff2d6', 3],
  HEMI = ['#e6f6ff', '#b9a07a', 1.45];
const STEEL = '#8d93b8',
  RED = '#e8434f',
  BLUE = '#3aa0ff',
  GREEN = '#35c46a';

// ---------- a closed way through space, and where one is on it after so many seconds
function way(ctrl, speed, fine = 10) {
  const n = ctrl.length,
    p = [],
    u = [];
  for (let i = 0; i < n; i++) {
    const a = ctrl[(i + n - 1) % n],
      b = ctrl[i],
      c = ctrl[(i + 1) % n],
      d = ctrl[(i + 2) % n];
    for (let j = 0; j < fine; j++) {
      const t = j / fine,
        q = (k) =>
          0.5 *
          (2 * b[k] +
            (c[k] - a[k]) * t +
            (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t +
            (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t);
      p.push(new Vector3(q(0), Math.max(0.3, q(1)), q(2)));
      u.push(new Vector3(...(b[3] || [0, 1, 0])).lerp(new Vector3(...(c[3] || [0, 1, 0])), t).normalize());
    }
  }
  const m = p.length,
    S = new Float32Array(m + 1),
    T = new Float32Array(m + 1);
  for (let i = 0; i < m; i++) {
    S[i + 1] = S[i] + p[i].distanceTo(p[(i + 1) % m]);
  }
  const len = S[m];
  for (let i = 0; i < m; i++) {
    const q = p[(i + 1) % m];
    T[i + 1] =
      T[i] +
      (S[i + 1] - S[i]) /
        speed((S[i] + S[i + 1]) / 2, (p[i].y + q.y) / 2, (q.y - p[i].y) / Math.max(0.01, S[i + 1] - S[i]), len);
  }
  const find = (l, v) => {
    let lo = 0,
      hi = m;
    while (hi - lo > 1) {
      const k = (lo + hi) >> 1;
      if (l[k] <= v) {
        lo = k;
      } else {
        hi = k;
      }
    }
    return lo;
  };
  return {
    p,
    u,
    S,
    len,
    lap: T[m],
    // distance travelled s seconds into a lap
    far(s) {
      const i = find(T, s),
        k = (s - T[i]) / (T[i + 1] - T[i] || 1);
      return S[i] + (S[i + 1] - S[i]) * k;
    },
    // place, up and forward at a distance
    at(s, pos, up, fwd) {
      s = ((s % len) + len) % len;
      const i = find(S, s),
        j = (i + 1) % m,
        k = (s - S[i]) / (S[i + 1] - S[i] || 1);
      pos.lerpVectors(p[i], p[j], k);
      if (up) {
        up.lerpVectors(u[i], u[j], k).normalize();
      }
      if (fwd) {
        fwd.subVectors(p[j], p[i]).normalize();
      }
      return pos;
    },
  };
}
const basis = new Matrix4(),
  bx = V(),
  by = V();
function face(o, up, fwd) {
  bx.crossVectors(up, fwd).normalize();
  by.crossVectors(fwd, bx);
  o.quaternion.setFromRotationMatrix(basis.makeBasis(bx, by, fwd));
}

// ---------- the coaster. It starts in the station at the south and goes west
const LOOP = [];
for (let k = 0; k <= 12; k++) {
  const a = (k / 12) * Math.PI * 2;
  LOOP.push([32.5 - k / 4, 1.2 + 5.5 * (1 - Math.cos(a)), -2 + 5.5 * Math.sin(a), [0, Math.cos(a), -Math.sin(a)]]);
}
const TRACK = [
  [-2, 0.3, 30],
  [-10, 0.3, 30],
  [-18, 0.8, 30],
  [-26, 3, 28],
  [-31, 7, 21],
  [-31.5, 11, 9],
  [-31.5, 14, -3],
  [-31.5, 14.5, -14],
  [-29, 13, -24],
  [-21, 10, -30],
  [-11, 4, -31],
  [-1, 0.5, -31],
  [9, 1.5, -31],
  [19, 5.5, -31],
  [27, 7, -28],
  [31, 5, -21],
  [32.5, 2, -14],
  [32.5, 1.2, -8],
  ...LOOP,
  [29.5, 1.2, 4],
  [30.5, 2.5, 12],
  [30, 2, 21],
  [24, 0.8, 28],
  [16, 0.3, 30],
  [7, 0.3, 30],
];
const CARS = 4,
  GAP = 2.9,
  WAITS = 10;

// ---------- the drop tower
const TX = -16,
  TZ = -16,
  BEAT = 24,
  TOP = 24;
const soft = (k) => k * k * (3 - 2 * k);
const towerY = (u) => {
  if (u < 9) {
    return 0.3;
  }
  if (u < 17) {
    return 0.3 + (TOP - 0.3) * soft((u - 9) / 8);
  }
  if (u < 20) {
    return TOP;
  }
  if (u < 21.8) {
    return TOP - (TOP - 0.3) * soft((u - 20) / 1.8);
  }
  return 0.3;
};
const SEAT = Array.from({ length: 8 }, (_, i) => [
  TX + Math.cos(i * 0.7854 + 0.3927) * 3,
  TZ + Math.sin(i * 0.7854 + 0.3927) * 3,
]);

// ---------- the flume and the carousel
const FLUME = [
  [8, 0.3, -8],
  [16, 0.3, -7],
  [23, 0.3, -9],
  [24, 0.3, -15],
  [23, 2.5, -21],
  [19, 5.5, -23],
  [15, 6, -23],
  [11, 5, -23],
  [8, 1.2, -21],
  [7, 0.3, -15],
];
const LOGS = 3,
  CX = -16,
  CZ = 16,
  CR = 6.2,
  SPIN = 0.5;

function machines() {
  const ride = way(TRACK, (s, y, dy, len) =>
    Math.min(
      s < 75 ? 6 : clamp(Math.sqrt(Math.max(36, 36 + 14 * (14.5 - y))), 6, 17),
      2 + s * 0.6,
      2 + (len - s) * 0.6,
    ),
  );
  const water = way(FLUME, (s, y, dy) => {
    if (dy > 0.08) {
      return 3;
    }
    if (dy < -0.15) {
      return 10;
    }
    return 4;
  });
  const beat = WAITS + ride.lap;
  const car = Array.from({ length: CARS }, () => ({ p: V(), u: V(), f: V() })),
    log = Array.from({ length: LOGS }, () => ({ p: V(), f: V() }));
  let carT = NaN,
    logT = NaN;
  const head = (t) => {
    const u = t % beat;
    return u < WAITS ? 0 : ride.far(u - WAITS);
  };
  return {
    ride,
    water,
    still: (t) => t % beat < WAITS,
    cars(t) {
      if (t !== carT) {
        carT = t;
        const s = head(t);
        car.forEach((c, i) => ride.at(s - i * GAP, c.p, c.u, c.f));
      }
      return car;
    },
    speed: (t) => (t % beat < WAITS ? 0 : Math.max(0, head(t + 0.05) - head(t)) / 0.05),
    logs(t) {
      if (t !== logT) {
        logT = t;
        log.forEach((c, i) => water.at(water.far((t + (i * water.lap) / LOGS) % water.lap), c.p, null, c.f));
      }
      return log;
    },
  };
}

// ---------- riding. What a player sits on: { k: 'car' | 'tower' | 'log', i, side, at }
function riding(R) {
  const riders = new Map(),
    cool = new WeakMap(),
    at = V(),
    was = V();
  // where the feet are
  function seat(r, t, out) {
    if (r.k == 'car') {
      const c = R.cars(t)[r.i];
      bx.crossVectors(c.u, c.f).normalize();
      out
        .copy(c.p)
        .addScaledVector(c.u, 1.8)
        .addScaledVector(bx, r.side * 0.55);
      out.y -= 1.45;
    } else if (r.k == 'tower') {
      out.set(SEAT[r.i][0], towerY(t % BEAT) + 0.05, SEAT[r.i][1]);
    } else {
      const c = R.logs(t)[r.i];
      out.copy(c.p).addScaledVector(c.f, r.side * 0.7);
      out.y += 0.55;
    }
    return out;
  }
  const hint = { key: '', text: 'Hop off' };
  const free = (p, q) => {
    for (const o of G.players.values()) {
      if (o !== p && o.alive && o.p.distanceToSquared(q) < 0.3) {
        return false;
      }
    }
    return true;
  };
  const take = (p, t, k, i, sides) => {
    for (const side of sides) {
      const r = { k, i, side, at: t, moved: false, x: 0, y: 0, z: 0 };
      if (free(p, seat(r, t, at))) {
        return r;
      }
    }
    return null;
  };
  function board(p, t) {
    const c = cool.get(p);
    if ((c > t && c < t + 10) || p.stun > 0) {
      return null;
    }
    const { x, y, z } = p.p;
    if (R.still(t) && y < 2.5) {
      const cars = R.cars(t);
      for (let i = 0; i < CARS; i++) {
        if (Math.abs(x - cars[i].p.x) < 1.4 && Math.abs(z - cars[i].p.z) < 1.4) {
          return take(p, t, 'car', i, [1, -1]);
        }
      }
    }
    if (y < 1.5 && (t % BEAT < 9 || t % BEAT > 22)) {
      for (let i = 0; i < 8; i++) {
        if (Math.hypot(x - SEAT[i][0], z - SEAT[i][1]) < 1) {
          return take(p, t, 'tower', i, [0]);
        }
      }
    }
    const logs = R.logs(t);
    for (let i = 0; i < LOGS; i++) {
      if (logs[i].p.y < 1.2 && Math.hypot(x - logs[i].p.x, z - logs[i].p.z) < 1.2 && Math.abs(y - logs[i].p.y) < 1.6) {
        return take(p, t, 'log', i, [0, 1, -1]);
      }
    }
    return null;
  }
  // the carousel takes along who stands on it, the water who stands in it
  function nudge(p, dt) {
    if (!p.ground) {
      return;
    }
    const { x, y, z } = p.p;
    const dx = x - CX,
      dz = z - CZ;
    if (y < 0.6 && dx * dx + dz * dz < CR * CR) {
      const a = SPIN * dt,
        c = Math.cos(a),
        s = Math.sin(a);
      p.p.x = CX + dx * c - dz * s;
      p.p.z = CZ + dx * s + dz * c;
      p.yaw -= a;
    } else if (y < 0.8 && x > 5 && x < 26 && z > -25 && z < -5) {
      const W = R.water.p;
      for (let i = 0; i < W.length; i++) {
        const q = W[i];
        if (q.y > 0.8 || (x - q.x) ** 2 + (z - q.z) ** 2 > 2) {
          continue;
        }
        const n = W[(i + 1) % W.length],
          l = Math.hypot(n.x - q.x, n.z - q.z) || 1;
        p.p.x += ((n.x - q.x) / l) * 2.6 * dt;
        p.p.z += ((n.z - q.z) / l) * 2.6 * dt;
        break;
      }
    }
  }
  function carry(p, dt, jump) {
    const t = G.time;
    let r = riders.get(p);
    // a ride grabs you: say how to get off
    const tell = (on) => {
      if (p.id != G.me || !G.ui) {
        return;
      }
      if (on) {
        if (G.input?.touch) {
          hint.key = 'Jump';
        } else if (G.input?.pad) {
          hint.key = 'A';
        } else {
          hint.key = G.input?.keyOf?.('jump') || 'Space';
        }
        G.ui.hint = hint;
      } else if (G.ui.hint === hint) {
        G.ui.hint = null;
      }
    };
    // a new match, or somebody put elsewhere
    if (r && (!p.alive || t < r.at - 1 || Math.hypot(p.p.x - r.x, p.p.y - r.y, p.p.z - r.z) > 2.5)) {
      riders.delete(p);
      r = null;
    }
    if (!p.alive) {
      tell(false);
      return false;
    }
    if (!r) {
      r = board(p, t);
      if (!r) {
        tell(false);
        nudge(p, dt);
        return false;
      }
      riders.set(p, r);
      G.audio?.play?.('clank', { p: p.p, vol: 0.6, own: p.id == G.me });
    } else {
      let moving;
      if (r.k == 'car') {
        moving = !R.still(t);
      } else if (r.k == 'tower') {
        moving = towerY(t % BEAT) > 0.6;
      } else {
        moving = false;
      }

      if (moving) {
        r.moved = true;
      }
      const done = r.k == 'log' ? t - r.at > R.water.lap * 0.92 : r.moved && !moving;
      if (jump || done) {
        riders.delete(p);
        cool.set(p, t + 4);
        seat(r, t, at);
        seat(r, t + 0.05, was)
          .sub(at)
          .multiplyScalar(20);
        if (jump) {
          p.v.set(was.x, 12 + Math.max(0, was.y * 0.3), was.z).clampLength(0, 30);
          p.p.copy(at).y += 0.3;
        } else {
          p.v.set(0, 0, 0);
          p.p.copy(at);
          // off to the side one got on from
          if (r.k == 'car') {
            p.p.set(at.x, 0, 27.3);
          } else if (r.k == 'tower') {
            p.p.y = 0;
          } else {
            p.p.y += 0.2;
          }
        }
        p.ground = false;
        tell(false);
        return false;
      }
    }
    tell(true);
    seat(r, t, p.p);
    r.x = p.p.x;
    r.y = p.p.y;
    r.z = p.p.z;
    p.v.set(0, 0, 0);
    p.ground = true;
    p.jet = false;
    p.fuel = 1;
    p.move = 'ground';
    return true;
  }
  const sits = (x, z) => {
    for (const r of riders.values()) {
      if (Math.abs(r.x - x) < 0.01 && Math.abs(r.z - z) < 0.01) {
        return true;
      }
    }
    return false;
  };
  const sweep = () => {
    for (const p of riders.keys()) {
      if (G.players.get(p.id) !== p || !p.alive) {
        riders.delete(p);
      }
    }
  };
  return { carry, sits, sweep };
}

// ---------- looks
function track(R, m, b) {
  const { p, u, S } = R.ride,
    n = p.length,
    a = V(),
    c = V(),
    f = V(),
    s0 = V();
  const rail = (i, side, out) => {
    f.subVectors(p[(i + 1) % n], p[i]).normalize();
    s0.crossVectors(u[i], f).normalize();
    return out
      .copy(p[i])
      .addScaledVector(s0, side * 0.75)
      .addScaledVector(u[i], -0.12);
  };
  let last = 0,
    post = 0;
  for (let i = 1; i <= n; i++) {
    const j = i % n,
      d = i == n ? R.ride.len : S[i];
    if (d - S[last] < 1.6 && i < n) {
      continue;
    }
    for (const side of [-1, 1]) {
      rail(last, side, a);
      rail(j, side, c);
      b.beam(RED, 0.14, a.toArray(), c.toArray(), 0.04, 5);
    }
    rail(j, -1, a);
    rail(j, 1, c);
    b.beam(INK, 0.09, a.toArray(), c.toArray(), 0, 4);
    const q = p[j];
    // columns under the high parts, never inside the loop
    if (d - post > 8 && q.y > 3.6 && u[j].y > 0.95 && !(q.x > 27 && q.z > -12 && q.z < 10)) {
      post = d;
      b.cyl(CREAM, 0.26, 0.34, q.y - 0.6, q.x, (q.y - 0.6) / 2, q.z, 0.05, 8);
      b.cyl(STEEL, 0.5, 0.5, 0.25, q.x, q.y - 0.5, q.z, 0.04, 8);
      m.posts.push({ x: q.x, z: q.z, r: 0.32, h: q.y - 0.6 });
    }
    last = j;
  }
  // stripes where the train comes down to the ground
  for (const [x, z, w, d] of [
    [-1, -31, 8, 3],
    [31.6, -2, 3, 7],
  ]) {
    for (let i = 0; i < 6; i++) {
      b.box(
        i % 2 ? INK : YEL,
        w > d ? w / 6 : w,
        0.04,
        w > d ? d : d / 6,
        w > d ? x - w / 2 + ((i + 0.5) * w) / 6 : x,
        0.06,
        w > d ? z : z - d / 2 + ((i + 0.5) * d) / 6,
        0,
      );
    }
  }
  return Array.from({ length: CARS }, (_, i) => {
    const car = thing('extra_coaster_car', i ? [BLUE, GREEN, PINK][i - 1] : YEL);
    if (!i) {
      car.add(thing('extra_coaster_face'));
    }
    m.root.add(car);
    return car;
  });
}

function tower(m, b) {
  fix(m, TX - 1, 0, TZ - 1, 2, 28, 2);
  b.thing('fun_mast', TX, 0, TZ).thing('fun_clown', TX, 28, TZ, 0.785);
  b.cyl(INK, 4.5, 4.5, 0.06, TX, 0.05, TZ, 0, 32);
  b.cyl('#ffd968', 4.2, 4.2, 0.06, TX, 0.07, TZ, 0, 32);
  m.labels.push({ t: 'DROP', c: YEL, x: TX, y: 6, z: TZ + 1.3, w: 5 });
  const plate = thing('fun_seats');
  plate.position.set(TX, 0.3, TZ);
  m.root.add(plate);
  return plate;
}

function flume(R, m, b) {
  const p = R.water.p,
    n = p.length,
    verts = [],
    ix = [],
    f = V();
  for (let i = 0; i < n; i++) {
    const a = p[i],
      c = p[(i + 1) % n];
    f.subVectors(c, a);
    const l = Math.hypot(f.x, f.z) || 1,
      sx = -f.z / l,
      sz = f.x / l;
    verts.push(a.x + sx, a.y + 0.05, a.z + sz, a.x - sx, a.y + 0.05, a.z - sz);
    const k = i * 2,
      q = ((i + 1) % n) * 2;
    ix.push(k, k + 1, q, k + 1, q + 1, q);
    for (const s of [-1.2, 1.2]) {
      b.beam(
        i % 2 ? '#b9713f' : '#a8623a',
        0.24,
        [a.x + sx * s, a.y + 0.2, a.z + sz * s],
        [c.x + sx * s, c.y + 0.2, c.z + sz * s],
        0.04,
        6,
      );
    }
    b.beam(
      '#8d5a3a',
      0.14,
      [a.x - sx * 1.2, a.y - 0.15, a.z - sz * 1.2],
      [a.x + sx * 1.2, a.y - 0.15, a.z + sz * 1.2],
      0,
      4,
    );
  }
  for (let i = 0; i < n; i += 7) {
    const q = p[i];
    if (q.y < 2.4) {
      continue;
    }
    b.cyl('#8d5a3a', 0.25, 0.32, q.y - 0.3, q.x, (q.y - 0.3) / 2, q.z, 0.05, 8);
    m.posts.push({ x: q.x, z: q.z, r: 0.3, h: q.y - 0.4 });
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(verts, 3));
  g.setIndex(ix);
  const wet = new MeshBasicMaterial({
    color: '#35c4e8',
    transparent: true,
    opacity: 0.72,
    side: DoubleSide,
    depthWrite: false,
  });
  m.root.add(new Mesh(g, wet));
  const white = new MeshBasicMaterial({ color: '#eafcff' }),
    flecks = new InstancedMesh(new BoxGeometry(0.16, 0.05, 0.7), white, 40);
  flecks.frustumCulled = false;
  m.root.add(flecks);
  m.own.push(wet, white);
  const logs = Array.from({ length: LOGS }, () => {
    const log = thing('fun_log');
    m.root.add(log);
    return log;
  });
  m.labels.push({ t: 'LOG FLUME', c: CYAN, x: 15, y: 3, z: -22.7, w: 7 });
  return { flecks, logs };
}

function carousel(m, b) {
  b.cyl(INK, CR + 0.3, CR + 0.3, 0.06, CX, 0.04, CZ, 0, 40);
  fix(m, CX - 1, 0, CZ - 1, 2, 6, 2);
  const g = new Group(),
    o = new Batch();
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    o.box(i % 2 ? PINK : CREAM, 3, 0.05, 1.5, Math.cos(a) * 4.5, 0.09, Math.sin(a) * 4.5, 0, Math.PI / 2 - a);
  }
  g.add(o.mesh(mats.decor), thing('fun_canopy'), thing('fun_drum'));
  const horses = Array.from({ length: 8 }, (_, i) => {
    const a = (i / 8) * Math.PI * 2,
      kind = ['extra_carousel_mount', 'fun_mount_banana', 'fun_mount_shark', 'fun_mount_pig'][i % 4];
    let choice;
    if (i % 4) {
      choice = '';
    } else if (i) {
      choice = BLUE;
    } else {
      choice = CREAM;
    }
    const q = thing(kind, choice);
    // nose first round the middle
    q.position.set(Math.cos(a) * 4.6, 0, Math.sin(a) * 4.6);
    q.rotation.y = -a;
    g.add(q);
    return q;
  });
  g.position.set(CX, 0, CZ);
  m.root.add(g);
  return { g, horses };
}

function blocks(P, m) {
  const station = new Plan('station');
  for (const x of [-9, 13]) {
    for (const z of [27, 32]) {
      station.fill(x, 0, z, 1, 7, 1, (i, j) => (j % 2 ? CREAM : RED));
    }
  }
  station.fill(-9, 7, 27, 23, 1, 6, (i) => ((i >> 1) & 1 ? CREAM : RED));
  P.push(station);
  m.labels.push({ t: 'COASTER', c: YEL, x: 2.5, y: 7.5, z: 26.94, w: 9, ry: Math.PI });
  // stalls with striped roofs and something on the counter
  (
    [
      [9, 9, RED, 'CANDY'],
      [19, 9, BLUE, 'PRIZES'],
      [9, 19, GREEN, 'LEMONS'],
      [20, 18, PINK, 'HOT DOGS'],
    ] as [number, number, string, string][]
  ).forEach(([x, z, c, name], n) => {
    const s = new Plan('stall' + n);
    for (const i of [0, 4]) {
      for (const k of [0, 3]) {
        s.fill(x + i, 0, z + k, 1, 4, 1, CREAM);
      }
    }
    s.fill(x + 1, 0, z, 3, 1, 1, c);
    s.fill(x, 0, z + 3, 5, 3, 1, (i, j) => (j == 2 ? CREAM : c));
    s.fill(x, 4, z, 5, 1, 4, (i) => (i & 1 ? CREAM : c));
    s.o.roof = [x, 5, z, 5, 4, c];
    for (let i = 1; i < 4; i++) {
      s.set(x + i, 1, z, ['#ffcb1f', '#ff5a8c', '#4be1ff'][(i + n) % 3]);
    }
    P.push(s);
    m.labels.push({ t: name, c: YEL, x: x + 2.5, y: 4.6, z: z - 0.04, w: 4.6, ry: Math.PI });
  });
  // the banana in the middle
  const s = new Plan('statue');
  s.fill(-2, 0, -2, 4, 1, 4, CREAM);
  s.fill(-1, 1, -1, 2, 2, 2, PINK);
  for (const [x, y] of [
    [-2, 3],
    [-1, 3],
    [0, 3],
    [1, 4],
    [-1, 4],
    [0, 4],
    [2, 5],
    [1, 5],
    [2, 6],
    [2, 7],
  ]) {
    s.fill(x, y, -1, 1, 1, 2, YEL);
  }
  s.fill(2, 8, -1, 1, 1, 2, '#7a4a30');
  s.fill(-2, 3, -1, 1, 1, 2, '#7a4a30');
  P.push(s);
  m.labels.push({ t: 'THEME PARK', c: PINK, x: 0, y: 0.5, z: 2.04, w: 4 });
}

export function match() {
  const m = newMap('park', 44, 44, WAIT),
    P = [],
    b = new Batch(),
    g = new Batch();
  const R = machines(),
    on = riding(R);
  // Small keeps the coaster's station inside
  Object.assign(m, { sky: SKY, hemi: HEMI, land: [47, 47], own: [], carry: on.carry, minZ: 32 });
  blocks(P, m);
  m.plans = P;
  const cars = track(R, m, b),
    plate = tower(m, b),
    wet = flume(R, m, b),
    merry = carousel(m, b);

  // the train and the falling tower run people over. Only asked with a time: bots walk where they like
  m.hazard = (x, y, z, t) => {
    if (t === undefined || on.sits(x, z)) {
      return '';
    }
    const u = t % BEAT;
    if (u > 20 && u < 21.9) {
      const top = towerY(u),
        d = Math.hypot(x - TX, z - TZ);
      if (y < top - 0.1 && y > top - 3 && d > 1 && d < 4.4) {
        return 'boulder';
      }
    }
    if (!R.still(t)) {
      const c = R.cars(t);
      for (let i = 0; i < CARS; i++) {
        const q = c[i].p;
        if (y < q.y + 0.1 && y > q.y - 2.9 && (x - q.x) ** 2 + (z - q.z) ** 2 < 2.6) {
          return R.speed(t) > 2.5 ? 'boulder' : '';
        }
      }
    }
    return '';
  };

  // grass, and wide ways to everything
  land(g, 47, 47, ['#86d06c', '#f2dcc0', '#e3bd92', '#d9ae82']);
  const way_ = (x, z, w, d, y = 0.04) => g.box('#f0d39c', w, 0.02, d, x, y, z, 0);
  g.cyl('#f0d39c', 25, 25, 0.04, 0, 0.02, 0, 0, 48);
  g.cyl('#86d06c', 19, 19, 0.04, 0, 0.03, 0, 0, 48);
  way_(0, 0, 9, 84, 0.055);
  way_(0, 0, 60, 8, 0.058);
  way_(0, 26, 40, 5);
  g.cyl('#f8e4b8', 8, 8, 0.04, 0, 0.065, 0, 0, 32);
  for (const [x, z, a] of [
    [-39, -20, 1],
    [-39, 12, 3],
    [39, -30, 2],
    [39, 20, 4],
    [-22, -39, 5],
    [22, -39, 0],
    [-24, 39, 2],
    [24, 39, 1],
  ]) {
    palm(b, m, x, z, 7, a);
  }
  for (const [x, z] of [
    [-39, -38],
    [39, 38],
    [-40, 38],
    [40, -40],
    [-24, -2],
    [26, 2],
  ]) {
    pine(b, m, x, z, 7, '#2a9a5c');
  }
  // bunting on poles along the middle ways
  for (const x of [-5.5, 5.5]) {
    for (const z of [-22, -12, 12, 22]) {
      b.thing('fun_pole', x, 0, z, x > 0 ? -Math.PI / 2 : Math.PI / 2, 1, x * z > 0 ? PINK : CYAN);
      m.posts.push({ x, z, r: 0.12, h: 4.4 });
    }
  }
  for (const z of [-17, 17]) {
    b.rope(INK, 0.04, [-5.5, 4.3, z - 5], [-5.5, 4.3, z + 5], 0.6);
    b.rope(INK, 0.04, [5.5, 4.3, z - 5], [5.5, 4.3, z + 5], 0.6);
  }
  for (const [x, z, up] of [
    [-7, -16, 24],
    [27, 22, 26],
    [-25, -4, 27],
  ]) {
    pad(b, m, x, 0, z, up);
  }
  const bunting = [PINK, YEL, CYAN].map((c) => [c, []] as [string, number[][]]);
  for (const z of [-17, 17]) {
    for (const x of [-5.5, 5.5]) {
      for (let i = 1; i < 14; i++) {
        const t = i / 14;
        bunting[i % 3][1].push([x, 4.27 - Math.sin(t * Math.PI) * 0.6, z - 5 + t * 10, Math.PI / 2, 0.6]);
      }
    }
  }
  m.root.add(g.mesh(mats.ground), b.mesh(mats.decor, true), ...bunting.map(([c, l]) => crowd('common_pennant', l, c)));

  const mat = new Matrix4(),
    q = new Quaternion(),
    at = V(),
    f = V(),
    one = V(1, 1, 1),
    zed = new Vector3(0, 0, 1);
  const splashed = [false, false, false];
  let fell = false;
  m.tick = (t) => {
    const now = G.mode == 'menu' ? t : G.time;
    on.sweep();
    R.cars(now).forEach((c, i) => {
      cars[i].position.copy(c.p);
      face(cars[i], c.u, c.f);
    });
    const u = now % BEAT;
    plate.position.y = towerY(u);
    if (u > 20 && u < 21 && !fell) {
      G.audio?.play?.('fling', { p: plate.position, pitch: 0.5 });
    }
    fell = u > 20 && u < 21;
    R.logs(now).forEach((c, i) => {
      const o = wet.logs[i];
      o.position.copy(c.p);
      o.quaternion.setFromUnitVectors(zed, c.f);
      // into the water at the foot of the drop
      const low = c.p.y < 1.3 && c.p.x < 10 && c.p.z < -17;
      if (low && !splashed[i]) {
        G.audio?.play?.('splash', { p: c.p, vol: 0.8 });
        for (let k = 0; k < 12; k++) {
          G.fx?.cube?.({
            p: V(c.p.x, c.p.y + 0.3, c.p.z),
            v: V(Math.cos(k * 0.52) * 4, 5 + (k % 3) * 2, Math.sin(k * 0.52) * 4),
            s: 0.22,
            c: k % 2 ? '#eafcff' : '#35c4e8',
            life: 0.8,
            g: 18,
            b: 0,
            fl: -2,
          });
        }
      }
      splashed[i] = low;
    });
    for (let i = 0; i < 40; i++) {
      R.water.at(R.water.far((now * 1.1 + (i / 40) * R.water.lap) % R.water.lap), at, null, f);
      q.setFromUnitVectors(zed, f);
      at.x += ((i % 5) - 2) * 0.3 * f.z;
      at.z -= ((i % 5) - 2) * 0.3 * f.x;
      at.y += 0.08;
      wet.flecks.setMatrixAt(i, mat.compose(at, q, one));
    }
    wet.flecks.instanceMatrix.needsUpdate = true;
    // the same way round as it carries
    merry.g.rotation.y = -now * SPIN;
    merry.horses.forEach((h, i) => {
      h.position.y = Math.max(0, Math.sin(now * 2.2 + i * 2.4)) * 0.5;
    });
  };

  m.spawns = [
    [-38, 0, 0],
    [38, 0, 0],
    [0, 0, -38],
    [0, 0, 38],
    [-22, 0, 2],
    [22, 0, 0],
    [0, 0, -23],
    [0, 0, 20],
    [-38, 0, 28],
    [38, 0, -28],
    [-9, 0, -8],
    [9, 0, -3],
    [-8, 0, 7],
    [6, 0, 14],
  ].map((p) => spot(...(p as [number, number, number, number?])));
  m.crates = [
    [-38, 0, -30],
    [38, 0, 30],
    [-38, 0, 33],
    [38, 0, -38],
    [0, 0, -18],
    [0, 0, 17],
    [-14, 0, 0],
    [15, 0, 0],
    [21, 5, 11],
    [2, 8, 30],
  ].map((p) => V(...p));
  m.spots = {
    buggy: spot(-3, 0, 12, 0),
    buggy2: spot(3, 0, -13, 3.14),
    chopper: spot(38, 0, 11, 0),
    banana: V(0, 0, 8),
    power: [
      [0, 0, -8],
      [-12, 0, 16],
      [15, 0, -15],
      [-16, 0, -8],
      [15, 0, 15],
      [-9, 8, 30],
      [11, 5, 21],
      [-24, 0, 24],
      [26, 0, -2],
      [-27, 0, 0],
      [0, 0, 26],
      [0, 0, -27],
      [-16, 0, -24],
    ].map((p) => V(...p)),
  };
  m.props = [
    { k: 'vend', x: 7, z: 25 },
    { k: 'vend', x: -8, z: -24 },
    { k: 'vend', x: 25, z: 14 },
    { k: 'trash', x: -6, z: 25 },
    { k: 'trash', x: 6, z: -8 },
    { k: 'trash', x: 17, z: 14 },
    { k: 'ball', x: 22, z: 14 },
    { k: 'ball', x: 14, z: 24 },
    { k: 'gas', x: -22, z: -24 },
    { k: 'cone', x: -4, z: -27.5 },
    { k: 'cone', x: 28, z: 3 },
  ];
  // the stalls get a scalloped edge, and the banana its peel
  const hang = covering(m);
  for (const plan of m.plans) {
    if (plan.o.roof) {
      valance(hang, ...(plan.o.roof as [number, number, number, number, number, string]));
    }
  }
  put(hang, 'blocks_banana', 0, 0, 0, 0, cells([-1, 1, -1, 2, 2, 2], [-2, 3, -1, 5, 6, 2]));

  return m;
}

export const duel = () =>
  arena({
    kind: 'park1v1',
    sky: SKY,
    hemi: HEMI,
    skin: {
      wall: ['#e8434f', '#3aa0ff'],
      shield: ['#ee2f78', '#35c46a'],
      pane: ['#ffcb1f', '#4be1ff'],
      tower: ['#fff6e6', '#fff6e6'],
      low: ['#ff8a1e', '#7c3df0'],
      glass: ['#ffe27a', '#8ff0ff'],
    },
    mid: ['#ee2f78', '#fff6e6', '#ffcb1f'],
    tiles: ['#f0d39c', '#ffe0e6', '#dceaff', '#3a2f4f', '#86d06c'],
  });
