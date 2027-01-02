// Runaway train: two long trains side by side, racing through the desert. Walls, roofs and the bridge break.
// The wagons with open cargo can be unhooked at their coupling (the host says 'wagon'), and tunnels come by the clock.
import * as THREE from 'three';
import { G, V, rng } from '../core.ts';
import {
  Plan,
  Batch,
  rise,
  pad,
  newMap,
  fix,
  spot,
  hash,
  blockAt,
  cellAt,
  HALF,
  STATIC,
  mats,
  INK,
  YEL,
  CREAM,
  CYAN,
  WAIT,
} from '../world/build.ts';
import { arena } from '../world/duel.ts';

export const SCULPTS = ['train'];
const SKY = ['#1f7fd6', '#ffe2b0', '#fff0d0', 3.1],
  HEMI = ['#fff3dc', '#c98a5a', 1.4];
const RED = '#d9454f',
  BLUE = '#3f6fd6',
  TRIM = CREAM,
  WOOD = '#b9713f',
  DARK = '#3a2f55';
const SPEED = 24,
  LOOP = 240;
// one train is written down, the other is its half turn: cell x becomes -1-x
const flip = { [RED]: BLUE, '#b83a48': '#3159b8' };
const twice = (to, from) => {
  for (const q of from.cells.values()) {
    const o = { glass: q.glass, a: q.a, bx: q.bx, bz: q.bz };
    to.set(q.x, q.y, q.z, q.c, o);
    to.set(-1 - q.x, q.y, -1 - q.z, flip[q.c] || q.c, { ...o, bx: -q.bx, bz: -q.bz });
  }
  return to;
};

// ---------- tunnels: one every 45 s or so, the same on every page ----------
const FIRST = 30,
  EVERY = 45,
  WARN = 4,
  RUSH = 48,
  LONG = 90,
  FROM = -90,
  BEAM = 6.4;
// s: seconds since the warning began, front: where the mouth is
function tunnel(t) {
  if (t < FIRST) {
    return null;
  }
  const n = Math.floor((t - FIRST) / EVERY),
    s = t - FIRST - n * EVERY - hash(71, n) * 10;
  if (s < 0 || s > WARN + (LONG - FROM * 2) / RUSH) {
    return null;
  }
  return { n, s, front: s < WARN ? null : FROM + (s - WARN) * RUSH };
}

// ---------- wagons that can be unhooked ----------
const SHAKE = 2,
  BACK = 20,
  END = 23;
let cur = null; // the map that has them, while it is the one in use

const fromHost = (from) => from === G.me || G.net?.hostId == null || !!G.net.rules?.(from);
function solidify(w, on) {
  if (w.solid == on) {
    return;
  }
  w.solid = on;
  for (const [x, y, z] of w.cells) {
    cur.grid[cellAt(x + HALF, y, z + HALF)] = on ? STATIC : 0;
  }
  w.mesh.castShadow = on;
  G.world?.shadows?.();
}
function calm() {
  if (!cur) {
    return;
  }
  for (const w of cur.wagons) {
    w.at = null;
    w.armed = false;
    solidify(w, true);
    w.mesh.visible = true;
    w.mesh.position.set(0, 0, 0);
  }
}
G.on('started', calm);
G.on('left', calm);
G.on('wagon', (d, from) => {
  const w = cur?.wagons[d?.i];
  if (!w || w.at != null || !fromHost(from) || !(d.at <= G.time + 3 && G.time - d.at < END)) {
    return;
  }
  w.at = d.at;
  w.armed = false;
  w.by = d.by ?? null;
  if (G.time - d.at < SHAKE) {
    const me = G.players.get(G.me);
    if (me?.alive && aboard(w, me)) {
      G.ui?.banner?.('Wagon loose', 'Jump off');
    } else if (w.by === G.me) {
      G.ui?.toast?.('You unhooked a wagon', YEL);
    }
  }
  const p = V(-w.side * 7, 3, w.hook);
  G.audio?.play?.('clank', { p, vol: 1, pitch: 0.6 });
  for (let i = 0; i < 8; i++) {
    G.fx?.cube?.({
      p: p.clone(),
      v: V(Math.cos(i * 0.8) * 4, 5 + (i % 3), Math.sin(i * 0.8) * 4),
      s: 0.22,
      c: i % 2 ? YEL : INK,
      life: 0.8,
      g: 18,
      b: 0,
      fl: -2,
    });
  }
});

const aboard = (w, p) =>
  p.p.y > 2.6 &&
  p.p.y < 8.5 &&
  p.p.x * w.side > -11.5 &&
  p.p.x * w.side < -2.5 &&
  p.p.z * w.side > w.z0 - 0.5 &&
  p.p.z * w.side < w.z0 + w.len + 0.5;
// host: whoever aims closest at the planks when they give way shot them
function breaker(w) {
  let best = null,
    top = 0.93;
  const x = -w.side * 7,
    y = 2.5,
    z = w.side * (w.hz + 1.5);
  for (const p of G.players.values()) {
    if (!p.alive || p.dummy) {
      continue;
    }
    const dx = x - p.p.x,
      dy = y - p.p.y - p.eye * p.scale,
      dz = z - p.p.z,
      d = Math.hypot(dx, dy, dz) || 1,
      c = Math.cos(p.pitch);
    const k = (-Math.sin(p.yaw) * c * dx + Math.sin(p.pitch) * dy - Math.cos(p.yaw) * c * dz) / d;
    if (k > top) {
      top = k;
      best = p.id;
    }
  }
  return best;
}
function stepWagons(m) {
  for (let i = 0; i < m.wagons.length; i++) {
    const w = m.wagons[i];
    let a = w.at == null ? -1 : G.time - w.at;
    if (w.at != null && (a >= END || a < -4)) {
      w.at = null;
      a = -1;
    }
    if (w.at == null) {
      solidify(w, true);
      w.mesh.visible = true;
      w.mesh.position.set(0, 0, 0);
      if (!w.rows) {
        continue;
      }
      let intact = true,
        cut = false;
      for (const row of w.rows) {
        let gone = 0;
        for (const id of row) {
          if (m.on[id] != 1) {
            intact = false;
            if (!m.on[id]) {
              gone++;
            }
          }
        }
        if (gone == row.length) {
          cut = true;
        }
      }
      if (intact) {
        w.armed = true;
      }
      if (cut && w.armed && G.isHost && !G.net?.settling && G.mode != 'menu' && G.phase == 'play') {
        w.sent = G.time;
        G.send('wagon', { i, at: +G.time.toFixed(2), by: breaker(w) });
      }
      continue;
    }
    // said again now and then, for whoever came late
    if (G.isHost && !G.net?.settling && Math.abs(G.time - (w.sent ?? -9)) > 1.5) {
      w.sent = G.time;
      G.send('wagon', { i, at: +w.at.toFixed(2), by: w.by });
    }
    // it drops out: a fall from it is the shooter's doing
    const by = w.solid && a >= SHAKE && G.players.get(w.by);
    if (by) {
      for (const p of G.players.values()) {
        if (p !== by && p.alive && G.mine(p) && aboard(w, p) && G.variants.foe(p, by)) {
          p.lastHit = by.id;
          p.lastHitT = G.time;
        }
      }
    }
    solidify(w, a < SHAKE);
    // off to a siding and falling behind, later up from behind again
    let k;
    if (a < SHAKE) {
      k = 0;
    } else if (a < BACK) {
      k = Math.min(1, (a - SHAKE) / 4);
    } else {
      k = 1 - (a - BACK) / (END - BACK);
    }

    w.mesh.visible = a < SHAKE + 4 || a >= BACK;
    w.mesh.position.set(-w.side * 12 * Math.min(1, k * 2.5) + (a < SHAKE ? Math.sin(a * 55) * 0.08 : 0), 0, 55 * k * k);
  }
}

// ---------- drawing ----------
const wheel = (b, x, y, z, r = 0.9) => b.thing('train_wheel', x, y, z, 0, r);
// deck and undercarriage of the car that starts at z0, on the train of side s. The floor is at y 3
function chassis(b, s, z0, len, paint) {
  const X = s * -7,
    Z = s * (z0 + len / 2);
  b.box(WOOD, 8, 0.5, len, X, 2.75, Z, 0.06);
  b.box(paint, 8.1, 0.42, len + 0.1, X, 2.3, Z, 0.04);
  b.box(DARK, 6.6, 1.1, len - 1.4, X, 1.55, Z, 0.06);
  for (let i = 2; i < len - 1; i += 2) {
    b.box('#a8623a', 7.9, 0.04, 0.12, X, 3.005, s * (z0 + i), 0);
  }
  // springs and axle boxes over the wheels, air tanks between them, buffers at both ends
  for (const side of [-1, 1]) {
    for (const e of [3, 5.2, len - 5.2, len - 3]) {
      wheel(b, X + side * 3.55, 0.92, s * (z0 + e));
    }
    for (const e of [4.1, len - 4.1]) {
      b.thing('train_bogie', X + side * 3.86, 0, s * (z0 + e));
    }
    b.thing('train_tank', X + side * 3.15, 1.05, Z);
  }
  for (const e of [0, 1]) {
    b.thing('train_bumper', X, 0, s * (z0 + e * len), s > 0 == !!e ? 0 : Math.PI, 1, paint);
  }
}
const deckCells = (s, z0, len) => {
  const L = [];
  for (let x = -11; x < -3; x++) {
    for (let z = z0; z < z0 + len; z++) {
      for (let y = 0; y < 3; y++) {
        L.push([s > 0 ? x : -1 - x, y, s > 0 ? z : -1 - z]);
      }
    }
  }
  return L;
};
// a wagon that can leave: its deck and cargo never break, they go and come as one
function wagon(m, s, kind, z0, len, hook) {
  const b = new Batch(),
    cells = deckCells(s, z0, len),
    paint = s > 0 ? RED : BLUE;
  // a thing on the deck, in the numbers of the first train: what it is, its corner, the cells it fills
  const load = (name, x, y, z, w, h, d, c?) => {
    for (let i = 0; i < w; i++) {
      for (let j = 0; j < h; j++) {
        for (let k = 0; k < d; k++) {
          cells.push([s > 0 ? x + i : -1 - x - i, y + j, s > 0 ? z + k : -1 - z - k]);
        }
      }
    }
    b.thing('train_' + name, s * (x + w / 2), y, s * (z + d / 2), s > 0 ? 0 : Math.PI, 1, c);
  };
  chassis(b, s, z0, len, paint);
  if (kind == 'flat') {
    load('box6', -10, 3, z0 + 3, 3, 2, 6, s > 0 ? '#ff8a1e' : '#23a99b');
    load('box5', -7, 3, z0 + 12, 3, 2, 5, s > 0 ? '#7c3df0' : '#35c46a');
    load('crate', -6, 3, z0 + 5, 2, 1, 2, '#d99a52');
    load('crate', -10, 3, z0 + 13, 2, 1, 2, '#c6823c');
  } else {
    // low sides with a gap to get in and out
    for (const x of [-11, -4]) {
      load('side', x, 3, z0, 1, 1, 7, paint);
      load('side', x, 3, z0 + 12, 1, 1, len - 12, paint);
    }
    for (const z of [z0, z0 + len - 1]) {
      load('end', -10, 3, z, 2, 1, 1, paint);
      load('end', -6, 3, z, 2, 1, 1, paint);
    }
    load('coal', -10, 3, z0 + 3, 2, 2, 2);
    load('coal', -6, 3, z0 + 14, 2, 2, 2);
    load('coal_low', -8, 3, z0 + 8, 3, 1, 3);
  }
  for (const [x, y, z] of cells) {
    fix(m, x, y, z, 1, 1, 1);
  }
  const mesh = b.mesh(mats.decor, true);
  m.root.add(mesh);
  return {
    side: s,
    z0,
    len,
    by: null,
    mesh,
    cells,
    hook: s * (hook + 1.5),
    at: null,
    armed: false,
    solid: true,
    rows: null,
    hz: hook,
  };
}

// walls, windows, a roof and a ramp up through it
function boxcar(s, z0, len) {
  const x0 = -11,
    mid = z0 + (len >> 1),
    red = (i, j, k) => ((k - z0) % 4 ? RED : '#b83a48');
  for (let y = 3; y < 7; y++) {
    for (let k = 0; k < len; k++) {
      const z = z0 + k,
        door = z >= mid - 3 && z < mid + 3,
        win = (y == 4 || y == 5) && (k == 2 || k == 3 || k == len - 4 || k == len - 3);
      for (const x of [x0, x0 + 7]) {
        if (!door) {
          s.set(x, y, z, win ? '#8ff0ff' : red(0, y, z), { glass: win ? 1 : 0 });
        }
      }
      if (k == 0 || k == len - 1) {
        for (let i = 1; i < 7; i++) {
          if (i < 3 || i > 5) {
            s.set(x0 + i, y, z, i == 1 || i == 6 ? TRIM : RED);
          }
        }
      }
    }
  }
  s.fill(x0, 7, z0, 8, 1, len, (i, j, k) => {
    if (i == 0 || i == 7 || k == 0 || k == len - 1) {
      return TRIM;
    }
    if (k % 3) {
      return '#e9c9a0';
    }
    return '#d9b284';
  });
  for (let z = z0 + 3; z < z0 + 7; z++) {
    for (const x of [x0 + 1, x0 + 2]) {
      s.del(x, 7, z);
    }
  }
  rise(s, x0 + 1, 3, z0 + 2, 5, 2, 's', 1, () => YEL, 0);
  for (const z of [z0 + 8, z0 + len - 6]) {
    s.fill(x0 + 4, 8, z, 2, 1, 1, '#8b97b8');
  }
  s.fill(x0 + 5, 3, z0 + len - 5, 2, 2, 2, (i, j, k) => ((i + j + k) % 2 ? '#d99a52' : '#c6823c'));
}

// the engine that pulls, out in front of the arena, nose first
function engine(b, s) {
  const X = s * -7,
    c = s > 0 ? RED : BLUE;
  b.thing('train_loco', X, 0, -52, Math.PI, 1, c).thing('train_cow', X, 0, -58.5, Math.PI, 1, c);
  for (const side of [-1, 1]) {
    for (const z of [-56, -53, -50, -47]) {
      wheel(b, X + side * 3.5, 1.15, z, 1.15);
    }
  }
}

// what rushes by: sleepers, cactus, rocks and table mountains. One long strip, twice, moved round
function desert(m, ties, wide) {
  const a = new Batch(),
    b = new Batch(),
    r = rng(31);
  for (let z = -LOOP / 2; z < LOOP / 2; z += 2) {
    for (const x of ties) {
      a.box('#8d5a3a', 7.4, 0.16, 0.8, x, 0.06, z, 0);
    }
  }
  for (let i = 0; i < 70; i++) {
    const side = i & 1 ? 1 : -1,
      z = r() * LOOP - LOOP / 2,
      x = side * (wide + r() * 38),
      k = r(),
      q = 0.7 + r() * 0.8;
    // faces and skulls look at the track
    const yaw = (-side * Math.PI) / 2 + r() - 0.5;
    if (k < 0.45) {
      b.thing('train_cactus', x, 0, z, yaw, q * 0.85);
    } else if (k < 0.85) {
      b.thing('train_rock', x, -0.05, z, r() * 6.283, q);
      if (r() < 0.4) {
        b.thing('train_skull', x - side * 2.4 * q, 0, z + 0.8, yaw, q);
      }
    } else {
      b.thing('train_bush', x, 0, z, r() * 6.283, q);
    }
  }
  for (let i = 0; i < 9; i++) {
    const side = i & 1 ? 1 : -1,
      z = ((i + r() * 0.6) / 9) * LOOP - LOOP / 2,
      x = side * (wide + 48 + r() * 24),
      R = 7 + r() * 7,
      H = 9 + r() * 12;
    b.cyl('#c25f45', R, R * 1.3, H, x, H / 2, z, 0.25, 9);
    b.cyl('#e08a55', R * 1.03, R * 1.07, H * 0.16, x, H * 0.62, z, 0, 9);
    b.cyl('#a84a3d', R * 0.6, R, H * 0.3, x, H * 1.14, z, 0.2, 9);
  }
  const strips = [a.mesh(mats.decor), b.mesh(mats.decor)];
  const all = [...strips, ...strips.map((o) => o.clone())];
  m.root.add(...all);
  return (t) => {
    const z = (t * SPEED) % LOOP;
    all.forEach((o, i) => {
      o.position.z = i < 2 ? z : z - LOOP;
    });
  };
}

function arch(m, half) {
  const b = new Batch(),
    dark = new THREE.MeshBasicMaterial({
      color: INK,
      transparent: true,
      opacity: 0.4,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
  const wide = half * 2 + 12;
  // a mouth of rock, then timber and rock ribs. The beam and what dangles from it show how low one has to be
  b.thing('train_mouth', 0, 0, 0);
  for (let i = 0; i <= 9; i++) {
    const z = (-i * LONG) / 9;
    for (const s of [-1, 1]) {
      b.thing('train_prop', s * (half + 2.2), 0, z, s > 0 ? 0 : Math.PI);
      if (i) {
        b.thing('train_pillar', s * (half + 4.5), 0, z, i * s);
      }
    }
    for (let k = -2; k <= 2; k++) {
      b.thing('train_beam', k * 9.1, 10.2, z);
    }
    for (const x of i & 1 ? [-13, -4, 5, 14] : [-15, -6, 3, 12]) {
      b.thing('train_chain', x, 9.5, z, x);
    }
  }
  const o = b.mesh(mats.decor),
    roof = new THREE.Mesh(new THREE.PlaneGeometry(wide, LONG), dark);
  roof.rotation.x = -Math.PI / 2;
  roof.position.set(0, 14, -LONG / 2);
  o.add(roof);
  (m.own ||= []).push(dark);
  o.visible = false;
  m.root.add(o);
  return o;
}

// who stands up on a roof when the beam comes gets swept off
const inside = (p) => {
  const s = p.x < 0 ? 1 : -1,
    x = p.x * s,
    z = p.z * s;
  return p.y < 7.4 && x > -11 && x < -3 && ((z >= -44 && z < -25) || (z >= 2 && z < 22));
};
function sweep(front) {
  for (const p of G.players.values()) {
    if (!p.alive || p.dummy || !G.mine(p) || Math.abs(G.time - (p.tunnelT ?? -9)) < 1) {
      continue;
    }
    if (
      p.p.z > front ||
      p.p.z < front - LONG ||
      p.p.y < BEAM ||
      inside(p.p) ||
      p.move == 'slide' ||
      G.time < p.duckT ||
      (p.id == G.me && G.input?.slide)
    ) {
      continue;
    }
    p.tunnelT = G.time;
    p.ground = false;
    G.rules?.hit?.(p, 24, { w: 'tunnel', knock: [0, 5, 22] });
    G.audio?.play?.('punch', p.id == G.me ? { own: true } : { p: p.p });
  }
}

export function match() {
  const m = newMap('train', 18, 44, WAIT),
    b = new Batch(),
    g = new Batch();
  Object.assign(m, { sky: SKY, hemi: HEMI, sea: null, without: ['lava'] });
  // off the train is on the track
  m.hazard = (x, y) => (y < 0.7 ? 'rails' : '');

  // ---------- the cars of the first train, and their twins
  const boxes = [
      [-44, 19],
      [2, 20],
    ],
    plans = [];
  for (const [z0, len] of boxes) {
    const one = new Plan('');
    boxcar(one, z0, len);
    for (const s of [1, -1]) {
      const p = new Plan('car' + plans.length);
      for (const q of one.cells.values()) {
        p.set(s > 0 ? q.x : -1 - q.x, q.y, s > 0 ? q.z : -1 - q.z, s > 0 ? q.c : flip[q.c] || q.c, {
          glass: q.glass,
          a: q.a,
          bx: q.bx * s,
          bz: q.bz * s,
        });
      }
      plans.push(p);
      for (const [x, y, z] of deckCells(s, z0, len)) {
        fix(m, x, y, z, 1, 1, 1);
      }
      chassis(b, s, z0, len, s > 0 ? RED : BLUE);
    }
  }
  // for the bots: is the beam about to pass over these feet
  m.duck = (p) => {
    const u = tunnel(G.time),
      front = u && (u.front ?? (u.s > WARN - 0.4 ? FROM : null));
    return front !== null && front !== undefined && p.y >= BEAM && !inside(p) && p.z < front + 22 && p.z > front - LONG;
  };
  m.wagons = [];
  for (const s of [1, -1]) {
    m.wagons.push(wagon(m, s, 'flat', -22, 20, -25), wagon(m, s, 'open', 25, 19, 22));
  }

  // ---------- couplings, and the planks in the middle
  const hooks = new Plan('hooks'),
    half = new Plan('');
  for (const z of [-25, 22]) {
    half.fill(-8, 2, z, 3, 1, 3, (i, j, k) => ((i + k) % 2 ? INK : YEL));
  }
  twice(hooks, half);
  const links = new Plan('links');
  links.fill(-8, 2, -2, 16, 1, 4, (i, j, k) => ((i + (k >> 1)) % 3 ? '#c98a52' : WOOD));
  m.plans = [...plans, hooks, links];
  m.after = () => {
    for (const w of m.wagons) {
      w.rows = [0, 1, 2].map((k) =>
        [-8, -7, -6]
          .map((x) => blockAt(m, (w.side > 0 ? x : -1 - x) + 0.5, 2.5, (w.side > 0 ? w.hz + k : -1 - w.hz - k) + 0.5))
          .filter((id) => id >= 0),
      );
    }
  };

  // ---------- hand carts that race along between the trains, with a pad on top
  for (const s of [1, -1]) {
    const z = s * 13;
    fix(m, -1, 0, z - 1, 2, 3, 2);
    b.thing('train_cart', 0, 0, z, s > 0 ? 0 : Math.PI);
    for (const x of [-0.9, 0.9]) {
      for (const e of [-0.7, 0.7]) {
        wheel(b, x, 0.6, z + e, 0.55);
      }
    }
    pad(b, m, 0, 3, z, 24);
    engine(b, s);
  }
  // rails and the sand they lie on
  g.box('#e9b877', 300, 0.1, 460, 0, -0.16, 0, 0);
  for (const s of [-1, 1]) {
    g.box('#b08a78', 10, 0.1, 460, s * 7, -0.07, 0, 0);
    for (const x of [-2.9, 2.9]) {
      g.box('#8b97b8', 0.34, 0.26, 460, s * 7 + x, 0.2, 0, 0);
      g.box('#dfe6f7', 0.2, 0.05, 460, s * 7 + x, 0.35, 0, 0);
    }
  }
  // a cage round each warning lamp
  for (const s of [1, -1]) {
    b.thing('common_bulbcage', 0, 10.2, s * 14.5, [-Math.PI / 2, 0, 0], 2.1);
    for (const x of [-4.4, 4.4]) {
      b.thing('common_bulbcage', s * -7 + x * 0.5, 8.9, -47, 0, 1.75);
    }
  }
  m.root.add(g.mesh(mats.ground), b.mesh(mats.decor, true));
  // on the car ends beside the planks
  for (const s of [1, -1]) {
    for (const z of [-24.96, 22.04]) {
      m.labels.push({ t: 'SHOOT TO UNHOOK', c: YEL, x: s * -7, y: 7.5, z: s * z, w: 6, ry: s > 0 ? 0 : Math.PI });
    }
  }

  // ---------- warning lamps
  const glow = new THREE.MeshBasicMaterial({ color: '#5a2432' }),
    lamps = new Batch();
  for (const s of [1, -1]) {
    lamps.ball('#ffffff', 0.6, 0, 10.2, s * 14.5, 0);
    for (const x of [-4.4, 4.4]) {
      lamps.ball('#ffffff', 0.5, s * -7 + x * 0.5, 8.9, -47, 0);
    }
  }
  m.root.add(lamps.mesh(glow));
  (m.own ||= []).push(glow);

  const scroll = desert(m, [-7, 7], 26),
    mouth = arch(m, 18);
  let told = -1,
    horn = -1,
    puff = 0;
  m.tick = (t, raw) => {
    if (G.world?.map !== m) {
      return;
    }
    const live = G.mode != 'menu' && G.phase == 'play';
    scroll(t);
    stepWagons(m);
    const u = live ? tunnel(G.time) : null;
    mouth.visible = !!u && u.front !== null;
    if (mouth.visible) {
      mouth.position.z = u.front;
    }
    glow.color.set(u && Math.sin(t * 18) > 0 ? '#ff3b3b' : '#5a2432');
    if (u && u.s < WARN) {
      if (told != u.n) {
        told = u.n;
        horn = -1;
        const I = G.input;
        let key;
        if (I?.touch) {
          key = 'Slide';
        } else if (I?.pad) {
          key = 'B';
        } else {
          key = I?.keyOf?.('slide') || 'Shift';
        }

        G.ui?.banner?.('Tunnel', 'Drop down or hold ' + key);
      }
      const beat = u.s < 1.6 ? 0 : 1;
      if (horn != beat) {
        horn = beat;
        G.audio?.play?.('train_horn', { own: true, vol: 0.8 });
      }
    }
    if (mouth.visible) {
      sweep(u.front);
    }
    if (!u) {
      told = -1;
    }
    if ((puff -= raw) <= 0) {
      puff = 0.14;
      for (const x of [-7, 7]) {
        G.fx?.smoke?.({
          p: V(x, 10, -55),
          v: V(0, 2.5, 15),
          s: 1.3,
          grow: 0.5,
          c: '#fff6e8',
          c2: '#c9b199',
          heat: 0,
          op: 0.75,
          life: 1.6,
          drag: 0.2,
        });
      }
    }
  };
  cur = m;

  m.labels.push(
    { t: 'BANANA', c: YEL, x: -2.96, y: 6.4, z: -28.5, w: 5, ry: Math.PI / 2 },
    { t: 'EXPRESS', c: CYAN, x: 2.96, y: 6.4, z: 28.5, w: 5, ry: -Math.PI / 2 },
  );
  const both = (L) =>
    L.flatMap(([x, y, z]) => [
      [x, y, z],
      [-x, y, -z],
    ]);
  m.spawns = both([
    [-7, 3, -33],
    [-7, 8, -40],
    [-8.5, 3, -12],
    [-6, 3, 12],
    [-7, 8, 13],
    [-8, 3, 41],
  ]).map((p) => spot(...(p as [number, number, number, number?])));
  m.crates = both([
    [-7, 8, -28],
    [-7, 8, 19],
    [-7, 3, 31],
    [-8.5, 3, -4.5],
    [1.5, 3, -1.5],
  ]).map((p) => V(...p));
  m.spots = {
    banana: V(0, 3, 0),
    power: both([
      [-7, 8, -34],
      [-8.5, 5, -16.5],
      [-7, 3, 6],
      [-5.5, 5, -7.5],
      [-7, 8, 6],
      [-6, 3, 27],
    ]).map((p) => V(...p)),
  };
  m.props = [
    { k: 'barrel', x: -5.6, y: 3, z: 5 },
    { k: 'barrel', x: 5.6, y: 3, z: -5 },
    { k: 'gas', x: -9.3, y: 3, z: -28 },
    { k: 'gas', x: 9.3, y: 3, z: 28 },
  ];
  return m;
}

// ---------- one against one: a freight yard on the move ----------
export function duel() {
  cur = null;
  return arena({
    kind: 'train1v1',
    sky: SKY,
    hemi: HEMI,
    sea: null,
    land: [24, 29],
    skin: {
      wall: [RED, BLUE],
      shield: ['#ff8a1e', '#23a99b'],
      pane: ['#b83a48', '#3159b8'],
      tower: ['#ff8a1e', '#23a99b'],
      low: ['#d99a52', '#c6823c'],
      glass: ['#8ff0ff', '#b6f4ff'],
    },
    mid: ['#647493', '#c98a52', '#b9713f'],
    tiles: ['#c98a52', '#d9a05f', '#b9713f', INK, '#e9c9a0'],
    ground: (m, g) => g.box('#e9b877', 300, 0.1, 300, 0, -0.16, 0, 0),
    cover(both, hole, capped, S) {
      both(-3, 0, 8, 6, 2, 1, capped(S.low, 1));
      // half a boxcar on each side, with doors to run through
      both(-14, 0, 4, 6, 5, 8, capped(S.pane, 4));
      hole(-13, 0, 5, 4, 4, 6);
      hole(-14, 0, 7, 1, 4, 2);
      hole(-9, 0, 7, 1, 4, 2);
      hole(-12, 1, 4, 2, 2, 1);
      both(9, 0, 5, 3, 2, 6, capped(S.tower, 1));
      both(12, 0, 1, 2, 4, 2, capped(S.low, 3));
      both(5, 0, 11, 2, 2, 2, capped(S.low, 1));
      both(-15, 0, -1, 4, 2, 1, capped(S.low, 1));
      both(-8, 0, 16, 2, 2, 2, capped(S.low, 1));
    },
    out(m, b) {
      for (const s of [1, -1]) {
        for (const e of [-1, 1]) {
          for (let i = 0; i < 6; i++) {
            wheel(b, e * 17.4, 1.6, s * (3 + i * 3.2), 1.5);
          }
        }
        // an engine idles behind each end, high enough to look over the wall
        b.thing('train_loco', s * -7, 5.2, -s * 27, (-s * Math.PI) / 2, 1, s > 0 ? RED : BLUE);
      }
      const scroll = desert(m, [], 24);
      m.tick = (t) => scroll(t);
    },
  });
}
