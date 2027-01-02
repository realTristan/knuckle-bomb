// What the later kinds make seen and heard: what they throw and leave behind, the moment something comes off,
// and pie in the face. Read from z.sk, z.off and what everybody keeps, so it is the same on every screen.
// Effects, sounds and what flies or lies for the later kinds (moves2.ts), on every page; said() shows what the host
// sent with 'zfx'. Changes nothing of the game. Called through moves2.ts.
import * as THREE from 'three';
import { V, rr, pick } from '../core.ts';
import { toy } from '../weapons/util.ts';
import { toon } from '../toon.ts';
import { KINDS } from './kinds.ts';
import * as hound from './hound.ts';

const MANY = 24,
  PATCHES = 40;
const FIRE = ['#ffcb1f', '#ff7a1a', '#ee3a2f'],
  SLIME = ['#8dff3c', '#52c41a'],
  BONE = ['#fff6e6', '#d9ccb0'];
// what is heard when a move begins: [sound, pitch]
const BEGIN = {
  scream: ['zombie_scream', 1],
  leap: ['zombie_run', 1.35],
  pie: ['zombie_honk', 1],
  hoist: ['zombie_throw', 0.7],
  wipe: ['zombie_stomp', 2],
  heal: ['zombie_heal', 1],
  taze: ['zombie_zap', 1.5],
  pile: ['zombie_bones', 1],
  whip: ['zombie_swing', 0.6],
  cannon: ['zombie_dig', 1.6],
  summon: ['zombie_honk', 0.6],
  needle: ['zombie_throw', 1.5],
  inject: ['zombie_heal', 0.6],
  pound: ['zombie_chief', 1.2],
  skate: ['zombie_swing', 1.6],
};
// the moment something comes off: what is said, and of what the bits are
const OFF = {
  shield: ['Shield down', ['#4f8fbf', '#dff6ff', '#aab4c8']],
  stilts: ['Timber!', ['#c6823c', '#ee2f78']],
  mascot: ['Head off!', ['#ffcb1f', '#ff8fa8', '#fff6e6']],
  seesaw: ['Knocked off', ['#a35b45', '#c6823c']],
  patient: ['Gas!', ['#52c41a', '#aab4c8']],
  torch: ['Put out', ['#dff6ff', '#8feaff']],
  bigfoam: ['', ['#ee2f78', '#ffcb1f', '#fff6e6']],
};
const A = V(),
  B = V(),
  M = new THREE.Matrix4(),
  Q = new THREE.Quaternion(),
  E = new THREE.Euler(),
  S = V(),
  C = new THREE.Color();
const O = { p: V(), v: V(), s: 0.2, life: 0.6, c: '#fff', c2: undefined, g: 0, drag: 0, grow: 0, op: 1, fl: undefined };
let G,
  root = null,
  meshes = null,
  discs = null,
  views = new WeakMap(),
  t = 0,
  since = 0,
  face = null;
const play = (name, o) => G.audio?.play?.(name, o);

function bit(kind, x, y, z, vx, vy, vz, s, life, c, op = 1) {
  O.p.set(x, y, z);
  O.v.set(vx, vy, vz);
  O.s = s;
  O.life = life;
  O.c = c;
  O.c2 = c;
  O.op = op;
  O.g = kind == 'cube' ? 20 : 0;
  O.drag = kind == 'puff' ? 2.5 : 0;
  O.grow = kind == 'puff' ? 0.15 : 0;
  O.fl = kind == 'puff' ? undefined : y - 1.2;
  G.fx?.[kind]?.(O);
}
const ring = (p, r, d, c) => G.fx?.ring?.(B.set(p.x, p.y + 0.12, p.z), r, d, c);
const scatter = (p, h, n, colours, reach = 5) => {
  for (let i = 0; i < n; i++) {
    bit(
      'cube',
      p.x,
      p.y + h + rr(-0.4, 0.4),
      p.z,
      rr(-reach, reach),
      rr(2, 8),
      rr(-reach, reach),
      rr(0.1, 0.26),
      rr(0.6, 1.2),
      pick(colours),
    );
  }
};

// ---------- what flies and lies
function build() {
  const cyl = (r, h, x, y, z, rz = 0) => new THREE.CylinderGeometry(r, r, h, 10).rotateZ(rz).translate(x, y, z);
  const ball = (r, x, y, z) => new THREE.IcosahedronGeometry(r, 1).translate(x, y, z);
  const shapes = {
    tnt: [
      [cyl(0.11, 0.62, 0, 0, 0), '#ee2f3a'],
      [cyl(0.125, 0.1, 0, 0.16, 0), '#fff1c9'],
      [cyl(0.022, 0.18, 0, 0.4, 0), '#241a38'],
      [ball(0.06, 0, 0.5, 0), '#ffe23d'],
    ],
    bundle: [
      ...[-0.16, 0, 0.16].map((x) => [cyl(0.1, 0.6, x, 0, 0), '#ee2f3a']),
      [cyl(0.26, 0.09, 0, 0, 0), '#241a38'],
      [ball(0.09, 0, 0.42, 0), '#ffe23d'],
    ],
    gas: [
      [cyl(0.26, 0.8, 0, 0, 0), '#3fae4a'],
      [ball(0.26, 0, 0.4, 0), '#3fae4a'],
      [cyl(0.08, 0.16, 0, 0.7, 0), '#aab4c8'],
    ],
    pie: [
      [cyl(0.44, 0.16, 0, 0, 0), '#d9a05a'],
      [ball(0.3, 0, 0.1, 0), '#fff6e6'],
      [ball(0.08, 0, 0.42, 0), '#ee2f3a'],
    ],
    needle: [
      [cyl(0.09, 0.55, 0, 0, 0), '#bfefff'],
      [cyl(0.016, 0.34, 0, 0.44, 0), '#8d93a8'],
      [cyl(0.13, 0.05, 0, -0.3, 0), '#ee2f78'],
    ],
    ball: [
      [ball(0.55, 0, 0, 0), '#2b2740'],
      [cyl(0.05, 0.2, 0, 0.6, 0), '#c6823c'],
      [ball(0.1, 0, 0.74, 0), '#ffcb1f'],
    ],
  };
  root = new THREE.Group();
  G.scene.add(root);
  const mat = toon();
  meshes = {};
  for (const [k, parts] of Object.entries(shapes)) {
    const o = (meshes[k] = new THREE.InstancedMesh(toy(parts), mat, MANY));
    o.frustumCulled = false;
    o.count = 0;
    root.add(o);
  }
  discs = new THREE.InstancedMesh(
    new THREE.CircleGeometry(1, 14).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -3,
      polygonOffsetUnits: -3,
    }),
    PATCHES,
  );
  discs.setColorAt(0, C.set('#fff'));
  discs.frustumCulled = false;
  discs.count = 0;
  root.add(discs);
}
function drawLobs(s) {
  for (const k in meshes) {
    meshes[k].count = 0;
  }
  for (const q of s.lobs || []) {
    const k = q.k == 'fuse' ? 'tnt' : q.k,
      o = meshes[k];
    if (!o || o.count >= MANY) {
      continue;
    }
    const a = G.time - q.at,
      still = q.k == 'fuse';
    if (k == 'pie' || k == 'needle') {
      E.set(k == 'needle' ? 1.4 : a * 7, Math.atan2(q.to.x - q.from.x, q.to.z - q.from.z), 0, 'YXZ');
    } else if (still) {
      E.set(0, (q.at * 9) % 6, 1.5708);
    } else {
      E.set(a * 9, a * 4, 0);
    }
    // what is about to go off swells and shakes
    const size = still || q.k == 'gas' || q.k == 'bundle' ? 1 + Math.max(0, Math.sin(a * (14 + a * 20))) * 0.3 : 1;
    o.setMatrixAt(
      o.count++,
      M.compose(A.copy(q.p).setY(q.p.y + (still ? 0.14 : 0)), Q.setFromEuler(E), S.setScalar(size)),
    );
    if (Math.random() < 0.4) {
      bit(
        'cube',
        q.p.x,
        q.p.y + 0.4,
        q.p.z,
        rr(-1, 1),
        rr(1, 3),
        rr(-1, 1),
        0.07,
        0.25,
        { pie: '#fff6e6', needle: '#8dff3c' }[k] || '#ffe23d',
      );
    }
    // where it comes down
    if (!q.shown) {
      q.shown = true;
      if (!still) {
        ring(q.to, { ball: 3.8, tnt: 3.4 }[k] || 1.8, Math.min(1.4, q.t + 0.2), k == 'pie' ? '#fff6e6' : '#ff5a3c');
      } else {
        ring(q.to, 3.6, 0.9, '#ff5a3c');
      }
    }
  }
  for (const k in meshes) {
    const o = meshes[k];
    o.visible = o.count > 0;
    o.instanceMatrix.needsUpdate = true;
  }
}
function drawPatches(s, tick) {
  let n = 0;
  for (const q of s.patches || []) {
    if (n >= PATCHES) {
      break;
    }
    const age = G.time - q.at,
      fire = q.k == 'fire',
      life = fire ? 4 : 7;
    const size =
      Math.min(1, age * 4) *
      Math.max(0, Math.min(1, (life - age) * 1.5)) *
      (1.2 + Math.sin(t * (fire ? 13 : 2) + q.at * 7) * (fire ? 0.12 : 0.04));
    discs.setMatrixAt(n, M.compose(A.copy(q.p).setY(q.p.y + 0.06), Q.identity(), S.setScalar(size)));
    discs.setColorAt(n++, C.set(fire ? '#ff7a1a' : '#6fd62a'));
    if (tick && Math.random() < (fire ? 0.5 : 0.08)) {
      bit(
        fire ? 'cube' : 'puff',
        q.p.x + rr(-0.8, 0.8),
        q.p.y + 0.2,
        q.p.z + rr(-0.8, 0.8),
        0,
        rr(1, fire ? 4 : 1),
        0,
        rr(0.09, 0.2),
        rr(0.25, 0.6),
        pick(fire ? FIRE : SLIME),
        0.8,
      );
    }
  }
  discs.count = n;
  discs.visible = n > 0;
  discs.instanceMatrix.needsUpdate = true;
  if (discs.instanceColor) {
    discs.instanceColor.needsUpdate = true;
  }
}

// ---------- one zombie
function watch(z, tick) {
  if (KINDS[z.k].hound) {
    return hound.watch(z, tick);
  }
  let v = views.get(z);
  if (!v) {
    views.set(z, (v = { sk: null, off: z.off, next: 0 }));
  }
  const p = z.p,
    h = z.h * z.scale;
  if (z.sk != v.sk) {
    const s = BEGIN[z.sk];
    if (s && z.sp < 0.4) {
      play(s[0], { p, pitch: s[1] });
    }
    if (v.sk == 'pile' && z.alive) {
      play('zombie_bones', { p, pitch: 1.4 });
      scatter(p, 1, 8, BONE, 2);
    }
    if (z.sk == 'pile') {
      scatter(p, 1.6, 18, BONE);
    }
    v.sk = z.sk;
    v.next = 0;
  }
  if (z.off != v.off) {
    const o = OFF[z.k];
    if (o && z.off > v.off) {
      scatter(p, h * 0.7, 20, o[1], 6);
      ring(p, 2.5, 0.3, '#fff3a0');
      if (o[0]) {
        G.fx?.pop?.(o[0], A.set(p.x, p.y + h + 0.4, p.z), 28, '#ffcb1f', true);
      }
      play(z.k == 'torch' ? 'zombie_splash' : 'zombie_tin', { p, pitch: 0.7 });
    }
    v.off = z.off;
  }
  if (!z.alive) {
    return;
  }
  if (!tick) {
    return;
  }
  const x = p.x,
    y = p.y,
    w = p.z;
  if (z.k == 'torch' && !(z.off & 1)) {
    for (let i = 0; i < 2; i++) {
      bit(
        'cube',
        x + rr(-0.45, 0.45),
        y + rr(1.6, 2.8) * z.scale,
        w + rr(-0.45, 0.45),
        rr(-0.4, 0.4),
        rr(1.5, 3.5),
        rr(-0.4, 0.4),
        rr(0.1, 0.22),
        rr(0.2, 0.45),
        pick(FIRE),
      );
    }
  } else if (z.k == 'torch' && Math.random() < 0.25) {
    bit('puff', x, y + 2.6 * z.scale, w, 0, 1.2, 0, rr(0.2, 0.4), 0.8, '#6e6a7e', 0.6);
  } else if (z.k == 'bomber' && Math.random() < 0.5) {
    bit('spark', x, y + 2.4, w, rr(-3, 3), rr(1, 4), rr(-3, 3), 0.25, 0.18, '#ffe23d');
  } else if (z.k == 'sewage' && Math.random() < (z.sk == 'sunk' ? 0.9 : 0.15)) {
    bit(
      'puff',
      x + rr(-0.6, 0.6),
      y + rr(0.1, z.sk == 'sunk' ? 0.5 : 2),
      w + rr(-0.6, 0.6),
      0,
      rr(0.2, 0.8),
      0,
      rr(0.15, 0.4),
      0.6,
      pick(SLIME),
      0.6,
    );
  } else if (z.k == 'nurse' && z.sk == 'heal') {
    bit('cube', x + rr(-0.4, 0.4), y + 3, w + rr(-0.4, 0.4), 0, rr(2, 4), 0, 0.14, 0.4, '#8dff3c');
  } else if (z.k == 'miner' && z.sk == 'drill') {
    for (let i = 0; i < 3; i++) {
      bit(
        'spark',
        x - Math.sin(z.yaw) * 1.2,
        y + 1.3,
        w - Math.cos(z.yaw) * 1.2,
        rr(-5, 5),
        rr(-1, 6),
        rr(-5, 5),
        0.35,
        0.2,
        '#ffcb1f',
      );
    }
    if (G.time > v.next) {
      v.next = G.time + 0.5;
      play('zombie_drill', { p });
    }
  } else if (z.k == 'skater' && z.sk == 'skate') {
    bit('spark', x + rr(-0.3, 0.3), y + 0.1, w + rr(-0.3, 0.3), rr(-1, 1), rr(0, 2), rr(-1, 1), 0.25, 0.16, '#fff3a0');
  }
  if ((z.sk == 'scream' || z.sk == 'inject' || z.sk == 'taze') && G.time > v.next) {
    v.next = G.time + (z.sk == 'taze' ? 0.2 : 0.45);
    ring(p, { scream: 9, taze: 1.4 }[z.sk] || 3, 0.45, { scream: '#ff5a7a', taze: '#4be1ff' }[z.sk] || '#8dff3c');
    if (z.sk == 'scream') {
      for (let i = 0; i < 5; i++) {
        const a = rr(0, 6.3);
        bit('puff', x, y + 2.3 * z.scale, w, Math.cos(a) * 7, rr(-1, 2), Math.sin(a) * 7, 0.3, 0.35, '#ff8fb8', 0.7);
      }
    }
  }
}

// ---------- pie in the face: cream over the view that slides off
const CREAM = [
  [8, 22, 22],
  [30, 58, 30],
  [62, 30, 26],
  [84, 66, 24],
  [52, 82, 20],
  [16, 82, 16],
  [88, 18, 14],
];
function pie() {
  const me = G.self(),
    left = me?.pieT > G.time && me.alive ? me.pieT - G.time : 0;
  if (!left) {
    if (face) {
      face.hidden = true;
    }
    return;
  }
  if (!face) {
    face = document.createElement('div');
    face.style.cssText =
      'position:absolute;inset:0;pointer-events:none;background:' +
      CREAM.map(
        ([x, y, r]) =>
          `radial-gradient(circle at ${x}% ${y}%,#fff6e6 0 ${r * 0.62}vmin,#f0dcb4 ${r * 0.68}vmin,transparent ${r * 0.72}vmin)`,
      ).join(',');
    (document.querySelector('#hud') || document.body).prepend(face);
  }
  face.hidden = false;
  face.style.opacity = Math.min(1, left / 0.9).toFixed(2);
  face.style.transform = `translateY(${Math.max(0, 1 - left / 0.9) * 12}%)`;
}

// ---------- what the host said
/** An effect the host asked for (zfx). */
export function said(d) {
  const z = d.id != null && G.zombies.get(d.id);
  const p = d.p && V(...d.p);
  if (d.k == 'jam') {
    const q = G.players.get(d.id);
    if (p && q) {
      G.fx?.tracer?.(p, A.set(q.p.x, q.p.y + 1.6, q.p.z), '#8feaff', 1.1);
    }
    play('zombie_zap', { p, pitch: 2 });
    if (d.id === G.me) {
      G.ui?.toast?.('Weapon jammed', '#8feaff');
    }
  } else if (d.k == 'pie') {
    play('zombie_splash', { own: d.id === G.me, p: G.players.get(d.id)?.p, pitch: 1.6 });
  } else if (d.k == 'heal' && z && d.l) {
    for (const id of d.l) {
      const o = G.zombies.get(id);
      if (!o) {
        continue;
      }
      G.fx?.tracer?.(V(z.p.x, z.p.y + 2.6 * z.scale, z.p.z), V(o.p.x, o.p.y + 1.6 * o.scale, o.p.z), '#8dff3c', 1.2);
      ring(o.p, 1.4, 0.4, '#8dff3c');
    }
  } else if (d.k == 'honk' && p) {
    play('zombie_honk', { p, pitch: rr(0.9, 1.15) });
    G.fx?.pop?.('Honk', A.set(p.x, p.y + 3.4, p.z), 22, '#ffcb1f', true);
  } else if (d.k == 'leap' && p) {
    ring(p, 2.2, 0.9, '#ff5a3c');
  } else if (d.k == 'thud' && p) {
    play('zombie_stomp', { p, pitch: 1.6 });
    ring(p, 2.4, 0.35, '#cbb89a');
    scatter(p, 0.3, 8, ['#cbb89a', '#7d6a58']);
  } else if (d.k == 'whip' && p && z) {
    for (const a of [-0.5, 0, 0.5]) {
      G.fx?.tracer?.(
        V(z.p.x, z.p.y + 2.4 * z.scale, z.p.z),
        V(z.p.x - Math.sin(z.yaw + a) * 9, z.p.y + 0.8, z.p.z - Math.cos(z.yaw + a) * 9),
        '#c6823c',
        1,
      );
    }
    play('crate', { p, pitch: 2.4 });
  }
}
/** Shows an explosion of a thrown thing. */
export function blast(p, r) {
  G.fx?.explode?.(p, r);
  G.fx?.shake?.(0.25);
}
/** Shows what hit the ground. */
export function splat(q) {
  if (q.k == 'pie') {
    scatter(q.to, 0.5, 14, ['#fff6e6', '#f0dcb4', '#d9a05a'], 4);
    G.fx?.splat?.(q.to, '#fff1d6', 1.8);
  } else {
    scatter(q.to, 0.3, 5, ['#bfefff', '#8dff3c'], 2);
  }
  play('zombie_splash', { p: q.to, pitch: q.k == 'pie' ? 1.3 : 2 });
}

/** Once at start: takes G and listens to its messages. */
export function init(g) {
  G = g;
}
/** Between runs: forgets everything of the last one. */
export function clear() {
  views = new WeakMap();
  if (root) {
    root.visible = false;
  }
  if (face) {
    face.hidden = true;
  }
}
/** Every frame: what flies and lies, and the effects of the later kinds. */
export function update() {
  if (!G.zombies?.on) {
    return;
  }
  const raw = G.raw || 0;
  t += raw;
  const tick = (since += raw) > 0.07;
  if (tick) {
    since = 0;
  }
  if (!root) {
    build();
  }
  root.visible = true;
  const s = G.zombies.s;
  for (const z of G.zombies.list) {
    watch(z, tick);
  }
  drawLobs(s);
  drawPatches(s, tick);
  pie();
}
