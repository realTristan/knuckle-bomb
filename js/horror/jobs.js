// Things to do and places to hide: the jobs spread over the map, the early way out they open, and the wardrobes and bins of
// maps that bring none. Places come from m.jobs, m.exit and m.hides, or are found from the seed, the same on every page
import * as THREE from 'three';
import { V, rng } from '../core.js';
import { toon, inkMat } from '../toon.js';
import { paint } from '../rules.js';

export const JOB = 9;                     // seconds of work each one takes
export const NAMES = { gen: 'Generator', wires: 'Wires', valve: 'Valve', bell: 'Bell', fuse: 'Fuse' };
const TYPES = Object.keys(NAMES), MOST = 5, FOUND = 5;
const FURNITURE = ['wardrobe', 'bin', 'bed', 'closet', 'locker'];

let G, root, body, ink, red, green, glow, jobs = [], gate = null, boxes = new Map(), wide = 0;
const flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

function stand(s) {
  const y = G.world.ground?.(s.x, s.z, s.y + 1);
  return V(s.x, isFinite(y) ? y : s.y, s.z);
}
const dry = p => !G.world.hazard?.(p.x, p.y, p.z) && !(p.y < (G.world.map?.deep || -9));
// far from each other: the next is always the one furthest from those taken
function spread(l, n, taken, r) {
  const out = [], all = [...taken];
  if (!all.length && l.length) { const q = l[r() * l.length | 0]; out.push(q); all.push(q.p); }
  while (out.length < n) {
    let best = null, top = 4;
    for (const q of l) {
      if (out.includes(q)) continue;
      const d = Math.min(...all.map(p => flat(p, q.p))) * (.8 + r() * .4);
      if (d > top) { top = d; best = q; }
    }
    if (!best) break;
    out.push(best); all.push(best.p);
  }
  return out;
}
// a wall near s to put something against, and the way it faces then
function wall(s, r) {
  const W = G.world, from = V(s.x, s.y + 1.2, s.z), d = V(), turn = r() * 6.283;
  for (let i = 0; i < 8; i++) {
    const a = turn + i * .785;
    d.set(Math.sin(a), 0, Math.cos(a));
    const h = W.ray(from, d, 7);
    if (!h || h.t < 1.2) continue;
    const p = stand(V(s.x + d.x * (h.t - .8), s.y, s.z + d.z * (h.t - .8)));
    if (Math.abs(p.y - s.y) < .6 && W.free(p)) return { p, yaw: a + Math.PI };
  }
  return { p: s, yaw: turn };
}

export function place(D) {
  const W = G.world, m = W.map || {}, r = rng(D.seed + 11), of = q => ({ p: stand(q.p || q), k: q.k, yaw: q.yaw ?? q.p?.yaw });
  const any = [...m.things || [], ...W.crates || [], ...W.spots?.power || [], ...W.spawns || []].map(of).filter(q => dry(q.p));
  const own = (m.jobs || []).map(of);
  let l = spread(own, MOST, [], r);
  if (l.length < 3) l = [...l, ...spread(any, MOST - l.length, l.map(q => q.p), r)];
  const first = r() * TYPES.length | 0;
  D.jobs = l.map((q, i) => ({ p: q.p, k: Object.hasOwn(NAMES, q.k) ? q.k : TYPES[(first + i) % TYPES.length], yaw: q.yaw ?? r() * 6.283, at: 0, done: false, by: -9 }));
  D.need = Math.min(D.jobs.length, D.ids.length > 4 ? 3 : 2);
  const lair = D.spots[D.monster]?.p, from = [...D.jobs.map(q => q.p), ...lair ? [V(...lair)] : []];
  const out = m.exit ? of(m.exit) : spread((W.spawns || []).map(of).filter(q => dry(q.p)), 1, from, r)[0] || any[0];
  D.exit = out ? { p: out.p, yaw: out.yaw ?? Math.atan2(-out.p.x, -out.p.z) } : null;
  D.hides = (m.hides || []).slice(0, 48).map(h => ({ p: h.p, r: Math.max(1.7, h.r || 0), k: h.k, yaw: h.yaw }));
  if (!D.hides.some(h => FURNITURE.includes(h.k))) {
    const taken = [...from, ...D.exit ? [D.exit.p] : []];
    for (const q of spread(any, FOUND, taken, r)) {
      const w = wall(q.p, r);
      D.hides.push({ p: w.p, yaw: w.yaw, r: 1.9, k: r() < .5 ? 'bin' : 'wardrobe', own: true });
    }
  }
  build(D);
}
export const done = D => D.jobs.reduce((n, q) => n + (q.done ? 1 : 0), 0);

// ---------- what they look like ----------
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d), cyl = (a, b, h, n = 14) => new THREE.CylinderGeometry(a, b, h, n);
const ball = (r, n = 12) => new THREE.SphereGeometry(r, n, 8), ring = (r, t) => new THREE.TorusGeometry(r, t, 8, 20);
function solid(parts) {
  const q = paint(parts), o = new THREE.Mesh(q.geo, body);
  o.add(new THREE.Mesh(q.ink, ink));
  return o;
}
const INK = '#1c1230', IRON = '#5b6078', RUST = '#a8633a', YEL = '#e8b64a', WOOD = '#8a5a3c', PALE = '#d9d3e6';
const MAKE = {
  gen: () => ({
    base: [[box(1.7, .18, 1), INK, 0, .09], [box(1.25, .8, .8), '#b8462f', -.12, .62], [box(1.29, .12, .84), YEL, -.12, .86], [cyl(.3, .3, .5), IRON, .68, .55], [cyl(.09, .09, .55, 8), INK, -.55, 1.24], [cyl(.13, .13, .08, 8), IRON, -.55, 1.55], [cyl(.32, .32, .34).rotateZ(Math.PI / 2), IRON, -.1, 1.16], [box(.5, .34, .04), INK, -.2, .6, .42], [ball(.05), PALE, -.34, .66, .45], [ball(.05), PALE, -.08, .66, .45]],
    move: [[ring(.22, .05), INK], [box(.42, .07, .05), YEL], [box(.07, .42, .05), YEL]], at: [.24, .58, .45],
  }),
  wires: () => ({
    base: [[box(.16, 1.2, .16), IRON, 0, .6], [box(1.1, .95, .3), '#3f6f7a', 0, 1.5], [box(.94, .8, .06), INK, 0, 1.5, .15], ...['#ee2f78', '#4be1ff', '#ffcb1f', '#35c46a'].flatMap((c, i) => [[cyl(.035, .035, .55, 6).rotateZ(.9 - i * .55), c, -.08, 1.75 - i * .17, .2], [box(.1, .1, .1), c, -.36, 1.78 - i * .17, .18], [box(.1, .1, .1), c, .36, 1.78 - i * .17, .18]]), [box(1.2, .1, .42), IRON, 0, 2.02]],
    move: [[box(.5, .9, .05), '#4a8592', .25], [ball(.05), YEL, .42, 0, .05]], at: [-.57, 1.5, .2],
  }),
  valve: () => ({
    base: [[cyl(.24, .24, 1.5), '#6d8f6a', 0, .75], [cyl(.32, .32, .12), IRON, 0, .06], [cyl(.32, .32, .14), IRON, 0, 1.5], [cyl(.18, .18, 1.5).rotateZ(Math.PI / 2), '#6d8f6a', .2, .55], [ring(.2, .05).rotateY(Math.PI / 2), IRON, .93, .55], [cyl(.06, .06, .35, 8).rotateX(Math.PI / 2), IRON, 0, 1.2, .3], [cyl(.17, .17, .08).rotateX(Math.PI / 2), PALE, -.42, 1.12, .2], [box(.02, .13, .02), INK, -.42, 1.16, .26]],
    move: [[ring(.42, .075), '#d8352f'], [box(.8, .08, .07), '#d8352f'], [box(.08, .8, .07), '#d8352f'], [ball(.11), YEL]], at: [0, 1.2, .5],
  }),
  bell: () => ({
    base: [[box(.22, 2.5, .22), WOOD, -.75, 1.25], [box(.22, 2.5, .22), WOOD, .75, 1.25], [box(2, .24, .34), WOOD, 0, 2.56], [box(.5, .16, .6), INK, -.75, .08], [box(.5, .16, .6), INK, .75, .08], [box(2.2, .1, .6), '#574066', 0, 2.74]],
    move: [[cyl(.2, .46, .62, 18), YEL, 0, -.45], [ball(.21), YEL, 0, -.18], [ring(.45, .055).rotateX(Math.PI / 2), '#c9903a', 0, -.76], [cyl(.03, .03, .5, 6), INK, 0, -.75], [ball(.1), INK, 0, -1], [cyl(.02, .02, .9, 5), PALE, .5, -.95]], at: [0, 2.44, 0],
  }),
  fuse: () => ({
    base: [[box(1.05, 1.6, .55), '#6a5a8f', 0, .8], [box(1.15, .14, .65), IRON, 0, 1.66], [box(1.15, .14, .65), INK, 0, .07], [box(.8, 1.05, .06), INK, 0, .9, .27], ...[-.25, 0, .25].map(x => [box(.15, .3, .08), x ? PALE : RUST, x, 1.1, .31]), ...[-.25, 0, .25].map(x => [cyl(.07, .07, .1, 8).rotateX(Math.PI / 2), IRON, x, .7, .31]), [box(.6, .1, .04), YEL, 0, 1.45, .29]],
    move: [[box(.08, .45, .1), IRON, 0, .2], [box(.3, .14, .16), '#d8352f', 0, .42]], at: [.62, .8, .1],
  }),
};
function job(j) {
  const q = MAKE[j.k](), o = new THREE.Group(), move = solid(q.move), lamp = new THREE.Mesh(ball(.13), red);
  move.position.set(...q.at);
  lamp.position.y = j.k == 'bell' ? 3 : j.k == 'fuse' || j.k == 'wires' ? 2.25 : 2;
  o.add(solid(q.base), move, lamp);
  o.position.copy(j.p); o.rotation.y = j.yaw;
  Object.assign(o, { move, lamp, k: j.k, home: q.at });
  return o;
}
function exit(e) {
  const o = new THREE.Group(), leaf = s => {
    const g = new THREE.Group(), d = solid([[box(1.05, 2.9, .16), WOOD, -s * .52, 1.5], [box(1.05, .14, .2), IRON, -s * .52, .6], [box(1.05, .14, .2), IRON, -s * .52, 2.4], [box(.12, 2.1, .2), '#6d4430', -s * .52, 1.5], [ball(.1), YEL, -s * .9, 1.45, .13]]);
    g.position.x = s * 1.1; g.add(d); o.add(g);
    return g;
  };
  o.add(solid([[box(.4, 3.4, .45), IRON, -1.35, 1.7], [box(.4, 3.4, .45), IRON, 1.35, 1.7], [box(3.3, .45, .55), IRON, 0, 3.55], [box(3.1, .08, .9), INK, 0, .04], [box(1.3, .5, .12), INK, 0, 4.02]]));
  o.left = leaf(-1); o.right = leaf(1);
  o.lamp = new THREE.Mesh(box(1.05, .3, .16), red);
  o.lamp.position.set(0, 4.02, 0);
  // the night outside, which is less dark than in here
  o.light = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 3.2), glow);
  o.light.position.set(0, 1.65, -.16); o.light.visible = false;
  o.add(o.lamp, o.light);
  o.position.copy(e.p); o.rotation.y = e.yaw;
  return o;
}
function furniture(h) {
  const o = new THREE.Group();
  let move;
  if (h.k == 'bin') {
    o.add(solid([[cyl(.78, .66, 1.75), '#4d7a70', 0, .9], [ring(.74, .06).rotateX(Math.PI / 2), IRON, 0, 1.3], [ring(.68, .06).rotateX(Math.PI / 2), IRON, 0, .45], [cyl(.7, .7, .1), INK, 0, .05]]));
    move = solid([[cyl(.84, .86, .16), IRON, 0, 0, .8], [ball(.2), IRON, 0, .14, .8], [box(.36, .06, .08), INK, 0, .34, .8]]);
    move.position.set(0, 1.84, -.8);
  } else {
    o.add(solid([[box(1.7, 3.1, .9), '#6d4430', 0, 1.65, -.05], [box(1.9, .18, 1.1), WOOD, 0, 3.26], [box(1.86, .16, 1.06), INK, 0, .08], [box(.8, 2.75, .04), INK, -.41, 1.65, .41], [box(.8, 2.75, .1), WOOD, -.41, 1.65, .46], [box(.5, 1.1, .04), '#6d4430', -.41, 2.25, .52], [box(.5, 1.1, .04), '#6d4430', -.41, 1.05, .52], [ball(.07), YEL, -.1, 1.65, .54]]));
    move = solid([[box(.8, 2.75, .1), WOOD, -.4], [box(.5, 1.1, .04), '#6d4430', -.4, .6, .06], [box(.5, 1.1, .04), '#6d4430', -.4, -.6, .06], [ball(.07), YEL, -.72, 0, .08]]);
    move.position.set(.82, 1.65, .47);
  }
  o.add(move);
  o.position.copy(h.p); o.rotation.y = h.yaw || 0;
  Object.assign(o, { move, k: h.k, t: 9 });
  return o;
}
function drop() {
  if (!root) return;
  root.traverse(o => { if (o.isMesh) o.geometry.dispose(); });
  root.clear();
  jobs = []; gate = null; boxes.clear();
}
function build(D) {
  drop();
  jobs = D.jobs.map(job);
  if (D.exit) gate = exit(D.exit);
  D.hides.forEach((h, i) => { if (h.own) boxes.set(i, furniture(h)); });
  root.add(...jobs, ...boxes.values(), ...gate ? [gate] : []);
  wide = 0;
}
// a door or a lid that somebody just went through
export function swing(i) { const o = boxes.get(i); if (o) o.t = 0; }
export function draw(D, raw) {
  root.visible = true;
  const t = G.time;
  jobs.forEach((o, i) => {
    const j = D.jobs[i];
    if (!j) return;
    const on = t - j.by < .7, m = o.move;
    o.lamp.material = j.done || on && Math.sin(t * 14) > 0 ? green : red;
    if (o.k == 'gen') { if (on || j.done) m.rotation.z += raw * 14; o.position.y = j.p.y + (on || j.done ? Math.abs(Math.sin(t * 31)) * .04 : 0); }
    else if (o.k == 'valve') m.rotation.z += (-j.at * 1.6 - m.rotation.z) * Math.min(1, raw * 8);
    else if (o.k == 'bell') m.rotation.z = on ? Math.sin(t * 7) * .7 : j.done ? Math.sin(t * 3) * .25 : 0;
    else if (o.k == 'fuse') m.rotation.x += ((j.done ? 0 : 2.2 - j.at / JOB * 1.4) - m.rotation.x) * Math.min(1, raw * 10);
    else m.rotation.y += ((j.done ? 0 : on ? -2 + Math.sin(t * 20) * .08 : -1.2) - m.rotation.y) * Math.min(1, raw * 6);
  });
  if (gate) {
    const open = done(D) >= D.need && D.need > 0;
    wide += ((open ? 1.9 : 0) - wide) * Math.min(1, raw * 2.5);
    gate.left.rotation.y = wide; gate.right.rotation.y = -wide;
    gate.light.visible = open; glow.opacity = .35 + Math.sin(t * 3) * .1;
    gate.lamp.material = open ? green : red;
  }
  for (const o of boxes.values()) {
    const k = (o.t += raw) < .6 ? Math.sin(o.t / .6 * Math.PI) : 0;
    if (o.k == 'bin') o.move.rotation.x = -k * 1.2; else o.move.rotation.y = k * 1.7;
  }
}
export function hide() { if (root) root.visible = false; }
export function reset() { drop(); }
export function init(g) {
  G = g;
  root = new THREE.Group(); root.visible = false;
  G.scene.add(root);
  body = toon(); ink = inkMat(.028);
  red = new THREE.MeshBasicMaterial({ color: '#ff3d5a', fog: false });
  green = new THREE.MeshBasicMaterial({ color: '#6dff8a', fog: false });
  glow = new THREE.MeshBasicMaterial({ color: '#8fffc0', fog: false, transparent: true, opacity: .4, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
}
export const snap = D => D.jobs.map(q => +q.at.toFixed(1));
