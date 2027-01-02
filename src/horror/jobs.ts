// Things to do and places to hide: the jobs spread over the map, the early way out they open, and the wardrobes and bins of
// maps that bring none. Places come from m.jobs, m.exit and m.hides, or are found from the seed, the same on every page
//
// rounds.ts calls place(D) on every screen at the start of a round (same seed, same places); the host counts the work
// (judge, events); draw() every frame. It owns the models, D.jobs / D.hides / D.exit are the state.
// Careful: the host alone moves a job forward; a late joiner gets the progress from snap().
import * as THREE from 'three';
import { V, rng } from '../core.ts';
import { thing } from '../world/build.ts';
import type { ExitGate } from '../types/horror.ts';

export const JOB = 9; // seconds of work each one takes
export const NAMES = { gen: 'Generator', wires: 'Wires', valve: 'Valve', bell: 'Bell', fuse: 'Fuse' };
const TYPES = Object.keys(NAMES),
  MOST = 5,
  FOUND = 5;
const FURNITURE = ['wardrobe', 'bin', 'bed', 'closet', 'locker'];

// the bins and wardrobes of this round, by their place in D.hides
const boxes = new Map();
let G,
  root,
  red,
  green,
  glow,
  jobs = [],
  gate = null,
  wide = 0;
const flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

function stand(s) {
  const y = G.world.ground?.(s.x, s.z, s.y + 1);
  return V(s.x, isFinite(y) ? y : s.y, s.z);
}
const dry = (p) => !G.world.hazard?.(p.x, p.y, p.z) && !(p.y < (G.world.map?.deep || -9));
// far from each other: the next is always the one furthest from those taken
function spread(l, n, taken, r) {
  const out = [],
    all = [...taken];
  if (!all.length && l.length) {
    const q = l[(r() * l.length) | 0];
    out.push(q);
    all.push(q.p);
  }
  while (out.length < n) {
    let best = null,
      top = 4;
    for (const q of l) {
      if (out.includes(q)) {
        continue;
      }
      const d = Math.min(...all.map((p) => flat(p, q.p))) * (0.8 + r() * 0.4);
      if (d > top) {
        top = d;
        best = q;
      }
    }
    if (!best) {
      break;
    }
    out.push(best);
    all.push(best.p);
  }
  return out;
}
// a wall near s to put something against, and the way it faces then
function wall(s, r) {
  const W = G.world,
    from = V(s.x, s.y + 1.2, s.z),
    d = V(),
    turn = r() * 6.283;
  for (let i = 0; i < 8; i++) {
    const a = turn + i * 0.785;
    d.set(Math.sin(a), 0, Math.cos(a));
    const h = W.ray(from, d, 7);
    if (!h || h.t < 1.2) {
      continue;
    }
    const p = stand(V(s.x + d.x * (h.t - 0.8), s.y, s.z + d.z * (h.t - 0.8)));
    if (Math.abs(p.y - s.y) < 0.6 && W.free(p)) {
      return { p, yaw: a + Math.PI };
    }
  }
  return { p: s, yaw: turn };
}

// At the start of a round on every screen: where jobs, way out and hiding places are, from D.seed.
export function place(D) {
  const W = G.world,
    m = W.map || {},
    r = rng(D.seed + 11),
    of = (q) => ({ p: stand(q.p || q), k: q.k, yaw: q.yaw ?? q.p?.yaw });
  const any = [...(m.things || []), ...(W.crates || []), ...(W.spots?.power || []), ...(W.spawns || [])]
    .map(of)
    .filter((q) => dry(q.p));
  const own = (m.jobs || []).map(of);
  let l = spread(own, MOST, [], r);
  if (l.length < 3) {
    l = [
      ...l,
      ...spread(
        any,
        MOST - l.length,
        l.map((q) => q.p),
        r,
      ),
    ];
  }
  const first = (r() * TYPES.length) | 0;
  D.jobs = l.map((q, i) => ({
    p: q.p,
    k: Object.hasOwn(NAMES, q.k) ? q.k : TYPES[(first + i) % TYPES.length],
    yaw: q.yaw ?? r() * 6.283,
    at: 0,
    done: false,
    by: -9,
  }));
  D.need = Math.min(D.jobs.length, D.ids.length > 4 ? 3 : 2);
  const lair = D.spots[D.monster]?.p,
    from = [...D.jobs.map((q) => q.p), ...(lair ? [V(...lair)] : [])];
  const out = m.exit
    ? of(m.exit)
    : spread(
        (W.spawns || []).map(of).filter((q) => dry(q.p)),
        1,
        from,
        r,
      )[0] || any[0];
  D.exit = out ? { p: out.p, yaw: out.yaw ?? Math.atan2(-out.p.x, -out.p.z) } : null;
  D.hides = (m.hides || []).slice(0, 48).map((h) => ({ p: h.p, r: Math.max(1.7, h.r || 0), k: h.k, yaw: h.yaw }));
  if (!D.hides.some((h) => FURNITURE.includes(h.k))) {
    const taken = [...from, ...(D.exit ? [D.exit.p] : [])];
    for (const q of spread(any, FOUND, taken, r)) {
      const w = wall(q.p, r);
      D.hides.push({ p: w.p, yaw: w.yaw, r: 1.9, k: r() < 0.5 ? 'bin' : 'wardrobe', own: true });
    }
  }
  build(D);
}
// How many jobs are finished.
export const done = (D) => D.jobs.reduce((n, q) => n + (q.done ? 1 : 0), 0);

// ---------- what they look like ----------
// what moves on each job, and where it is hung
const MOVES: Record<string, [string, [number, number, number]]> = {
  gen: ['wheel', [0.24, 0.58, 0.45]],
  wires: ['door', [-0.57, 1.5, 0.2]],
  valve: ['wheel', [0, 1.2, 0.5]],
  bell: ['bell', [0, 2.44, 0]],
  fuse: ['lever', [0.62, 0.8, 0.1]],
};
const LAMP_Y = { gen: 2, wires: 2.25, valve: 2.17, bell: 3, fuse: 2.25 };
const ball = (r) => new THREE.SphereGeometry(r, 12, 8);
const sculpt = (name) => thing('horror_' + name, '', false);
function job(j) {
  const [part, at] = MOVES[j.k],
    o = new THREE.Group(),
    move = sculpt(j.k + '_' + part),
    lamp = new THREE.Mesh(ball(0.13), red);
  move.position.set(...at);
  lamp.position.y = LAMP_Y[j.k];
  o.add(sculpt(j.k), move, lamp);
  o.position.copy(j.p);
  o.rotation.y = j.yaw;
  Object.assign(o, { move, lamp, k: j.k });
  return o;
}
function exit(e) {
  const o = new THREE.Group() as ExitGate,
    leaf = (s) => {
      const g = new THREE.Group(),
        d = sculpt('gate_leaf');
      // one shape for both halves, the right one turned round
      d.rotation.y = s > 0 ? Math.PI : 0;
      g.position.x = s * 1.1;
      g.add(d);
      o.add(g);
      return g;
    };
  o.add(sculpt('gate'));
  o.left = leaf(-1);
  o.right = leaf(1);
  // in the cage the gargoyle holds
  o.lamp = new THREE.Mesh(ball(0.17), red);
  o.lamp.position.set(0, 3.56, 0.52);
  // the night outside, which is less dark than in here
  o.light = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 3.3), glow);
  o.light.position.set(0, 1.7, -0.16);
  o.light.visible = false;
  o.add(o.lamp, o.light);
  o.position.copy(e.p);
  o.rotation.y = e.yaw;
  return o;
}
function furniture(h) {
  const o = new THREE.Group(),
    bin = h.k == 'bin',
    move = sculpt(bin ? 'bin_lid' : 'wardrobe_door'),
    at: [number, number, number] = bin ? [0, 1.84, -0.8] : [0.82, 1.65, 0.47];
  move.position.set(...at);
  o.add(sculpt(bin ? 'bin' : 'wardrobe'), move);
  o.position.copy(h.p);
  o.rotation.y = h.yaw || 0;
  Object.assign(o, { move, k: h.k, t: 9 });
  return o;
}
function drop() {
  if (!root) {
    return;
  }
  // the shapes of sculpted things are shared and stay
  root.traverse((o) => {
    if (o.isMesh && !o.geometry.userData.thing) {
      o.geometry.dispose();
    }
  });
  root.clear();
  jobs = [];
  gate = null;
  boxes.clear();
}
function build(D) {
  drop();
  jobs = D.jobs.map(job);
  if (D.exit) {
    gate = exit(D.exit);
  }
  D.hides.forEach((h, i) => {
    if (h.own) {
      boxes.set(i, furniture(h));
    }
  });
  root.add(...jobs, ...boxes.values(), ...(gate ? [gate] : []));
  wide = 0;
}
// a door or a lid that somebody just went through
export function swing(i) {
  const o = boxes.get(i);
  if (o) {
    o.t = 0;
  }
}
// Every frame: lamps, moving parts, the gate.
export function draw(D, raw) {
  root.visible = true;
  const t = G.time;
  jobs.forEach((o, i) => {
    const j = D.jobs[i];
    if (!j) {
      return;
    }
    const on = t - j.by < 0.7,
      m = o.move;
    o.lamp.material = j.done || (on && Math.sin(t * 14) > 0) ? green : red;
    if (o.k == 'gen') {
      if (on || j.done) {
        m.rotation.z += raw * 14;
      }
      o.position.y = j.p.y + (on || j.done ? Math.abs(Math.sin(t * 31)) * 0.04 : 0);
    } else if (o.k == 'valve') {
      m.rotation.z += (-j.at * 1.6 - m.rotation.z) * Math.min(1, raw * 8);
    } else if (o.k == 'bell') {
      const ringing = j.done ? Math.sin(t * 3) * 0.25 : 0;
      m.rotation.z = on ? Math.sin(t * 7) * 0.7 : ringing;
    } else if (o.k == 'fuse') {
      m.rotation.x += ((j.done ? 0 : 2.2 - (j.at / JOB) * 1.4) - m.rotation.x) * Math.min(1, raw * 10);
    } else {
      const swung = on ? -2 + Math.sin(t * 20) * 0.08 : -1.2;
      m.rotation.y += ((j.done ? 0 : swung) - m.rotation.y) * Math.min(1, raw * 6);
    }
  });
  if (gate) {
    const open = D.open;
    wide += ((open ? 1.9 : 0) - wide) * Math.min(1, raw * 2.5);
    gate.left.rotation.y = wide;
    gate.right.rotation.y = -wide;
    gate.light.visible = open;
    glow.opacity = 0.35 + Math.sin(t * 3) * 0.1;
    gate.lamp.material = open ? green : red;
  }
  for (const o of boxes.values()) {
    const k = (o.t += raw) < 0.6 ? Math.sin((o.t / 0.6) * Math.PI) : 0;
    if (o.k == 'bin') {
      o.move.rotation.x = -k * 1.2;
    } else {
      o.move.rotation.y = k * 1.7;
    }
  }
}
// Nothing of the mode is shown (waiting, results).
export function hide() {
  if (root) {
    root.visible = false;
  }
}
// Between matches: remove all models.
export function reset() {
  drop();
}
// Once, from horror.ts.
export function init(g) {
  G = g;
  root = new THREE.Group();
  root.visible = false;
  G.scene.add(root);
  red = new THREE.MeshBasicMaterial({ color: '#ff3d5a', fog: false });
  green = new THREE.MeshBasicMaterial({ color: '#6dff8a', fog: false });
  glow = new THREE.MeshBasicMaterial({
    color: '#8fffc0',
    fog: false,
    transparent: true,
    opacity: 0.4,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });
}
// The progress of the jobs for a late joiner.
export const snap = (D) => D.jobs.map((q) => +q.at.toFixed(1));
