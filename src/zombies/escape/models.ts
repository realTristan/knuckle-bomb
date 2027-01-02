// The things of the way out: parts, pump, chopper, rail car, lights. Sculpts are in tools/things/zombieride.js.
// Careful: solid() and unbuild() own the posts that make ride and pump solid; geometry of sculpted things is shared and
// must not be disposed (userData.thing).
import * as THREE from 'three';
import { thing as sculpt } from '../../world/build.ts';
import { ICONS, LOCKED, OFF, REACH, kinds, rail, st } from './state.ts';

let posts = [];
// the ride alone, to hang behind the crew on the results
export function model() {
  const g = new THREE.Group(),
    body = new THREE.Group(),
    track = new THREE.Group();
  const extra = rail() ? car(body, track, []) : chopper(body, []);
  g.add(track, body);
  return {
    g,
    ...extra,
    drop: () => {
      g.removeFromParent();
      g.traverse((c) => (c as THREE.Mesh).geometry?.dispose());
    },
  };
}
// ---------- looks ----------
// the sculpts are in tools/things/zombieride.js. A part as it lies about or rides on a back
const partMesh = (kind) => sculpt('zombieride_' + kind);
function pumpMesh() {
  const o = new THREE.Group(),
    can = partMesh('fuel');
  can.position.set(-0.8, 0.68, 0.35);
  can.rotation.y = 0.4;
  o.add(sculpt('zombieride_pump'), can);
  return o;
}
// the chopper, nose to +z
function chopper(o, fit) {
  const spin = sculpt('zombieride_mainrotor'),
    tail = sculpt('zombieride_tailrotor'),
    f = partMesh('fuel'),
    c = partMesh('battery');
  spin.position.set(0, 3.5, -0.2);
  tail.position.set(0.22, 2.9, -4.2);
  f.position.set(-1.35, 1.1, -0.75);
  f.rotation.y = -Math.PI / 2;
  c.position.set(1.4, 0.6, -0.2);
  c.rotation.y = Math.PI / 2;
  o.add(sculpt('zombieride_chopper'), spin, tail, f, c);
  fit.push(spin, f, c);
  return { spin, tail };
}
// the rail car on its own bit of track. Three wheels are on, the fourth is the part
function car(o, track, fit) {
  const wheel = (x, z) => {
    const w = partMesh('cartwheel');
    w.position.set(x, 0.72, z);
    w.rotation.y = (Math.sign(x) * Math.PI) / 2;
    w.scale.setScalar(0.88);
    o.add(w);
    return w;
  };
  track.add(sculpt('zombieride_track'));
  o.add(sculpt('zombieride_car'));
  for (const [x, z] of [
    [-1.1, 1.5],
    [1.1, -1.5],
    [-1.1, -1.5],
  ]) {
    wheel(x, z);
  }
  const w = wheel(1.1, 1.5),
    f = partMesh('fuel'),
    c = partMesh('battery');
  f.position.set(-0.55, 1.56, 0.6);
  c.position.set(0.55, 1.4, 1.2);
  o.add(f, c);
  fit.push(w, f, c);
  return { spin: null, tail: null };
}
const beamMat = (color, opacity) =>
  new THREE.MeshBasicMaterial({
    color,
    transparent: true,
    opacity,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
    fog: false,
  });
/** Makes all things of the way out for the current map. */
export function build() {
  const o = new THREE.Group(),
    body = new THREE.Group(),
    track = new THREE.Group(),
    fit = [];
  const extra = rail() ? car(body, track, fit) : chopper(body, fit);
  const shine = beamMat('#ffe23d', 0.3),
    lamp = beamMat('#ff4d5e', 0.5),
    sweep = beamMat('#fff3a0', 0.16);
  const pillar = new THREE.CylinderGeometry(0.35, 0.55, 16, 10, 1, true).translate(0, 8, 0),
    ringGeo = new THREE.RingGeometry(1, 1.25, 24).rotateX(-Math.PI / 2);
  const items = ICONS[kinds()].map((kind) => {
    const g = new THREE.Group(),
      lie = new THREE.Group(),
      m = partMesh(kind),
      ring = new THREE.Mesh(ringGeo, shine);
    ring.position.y = 0.08;
    lie.add(new THREE.Mesh(pillar, shine), ring);
    g.add(m, lie);
    o.add(g);
    return { g, m, lie };
  });
  const pump = pumpMesh();
  // a searchlight that turns, and the ring to stand in
  const light = new THREE.Group();
  for (const a of [0, Math.PI]) {
    const c = new THREE.Mesh(new THREE.ConeGeometry(2.2, 18, 12, 1, true).translate(0, -9, 0).rotateX(-1.2), sweep);
    c.rotation.y = a;
    light.add(c);
  }
  const zone = new THREE.Mesh(new THREE.RingGeometry(REACH - 0.25, REACH, 36).rotateX(-Math.PI / 2), shine),
    beacon = new THREE.Mesh(new THREE.SphereGeometry(0.44, 10, 8), lamp);
  beacon.position.set(0, 4.1, rail() ? -1.12 : -0.2);
  body.add(beacon);
  track.add(body);
  o.add(track, light, zone, pump);
  return { o, track, body, fit, items, pump, light, zone, beacon, shine, lamp, sweep, ...extra };
}
// nobody walks through the ride or the pump
export function solid() {
  const m = st.map;
  if (!m?.posts) {
    return;
  }
  const want = [];
  if (st.S && st.S.n < OFF) {
    const [x, y, z, yaw] = st.S.r;
    for (const d of rail() ? [-1.2, 1.2] : [0]) {
      want.push({ x: x + Math.sin(yaw) * d, z: z + Math.cos(yaw) * d, r: rail() ? 1.2 : 1.45, y, h: y + 3.2 });
    }
  }
  const q = st.S?.q[1];
  if (q?.s == LOCKED) {
    want.push({ x: q.p[0], z: q.p[2], r: 0.6, y: q.p[1], h: q.p[1] + 2.3 });
  }
  if (want.length == posts.length) {
    return;
  }
  for (const p of posts) {
    const i = m.posts.indexOf(p);
    if (i >= 0) {
      m.posts.splice(i, 1);
    }
  }
  posts = want;
  m.posts.push(...posts);
}
/** Removes them and their posts. */
export function unbuild() {
  if (st.map?.posts) {
    for (const p of posts) {
      const i = st.map.posts.indexOf(p);
      if (i >= 0) {
        st.map.posts.splice(i, 1);
      }
    }
  }
  posts = [];
  st.map = null;
  if (!st.view) {
    return;
  }
  st.view.o.removeFromParent();
  st.view.o.traverse((c) => c.geometry?.userData.thing || c.geometry?.dispose());
  for (const m of [st.view.shine, st.view.lamp, st.view.sweep]) {
    m.dispose();
  }
  st.view = null;
}
