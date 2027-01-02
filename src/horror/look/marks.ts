// Horror, the look: short lived marks in the air: the rake of a claw, fangs that snap, dust, rings.
// clawed() is called when somebody is cut (cuts.ts), drawActs every frame.
import * as THREE from 'three';
import { V, rr, clamp } from '../../core.ts';
import { K, basic, L, S, Q, UP } from './shared.ts';
import type { Fangs } from '../../types/horror.ts';
import { rakeGeo } from '../../guns/j.ts';
import { since } from './monster.ts';

// ---------- marks in the air ----------
export const fx = [];
let dusted = 0;
const flatMat = (color, o = {}) =>
  new THREE.MeshBasicMaterial({
    color,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    fog: false,
    ...o,
  });
// a round thing along a line, thick as r(t) says, pale towards the end: a fang or a gum
function horn(pts, r, from, to, R = 10, S = 10) {
  const line = new THREE.CatmullRomCurve3(pts.map((p) => V(...p))),
    g = new THREE.TubeGeometry(line, R, 1, S),
    p = g.attributes.position;
  const c = new Float32Array(p.count * 3),
    a = new THREE.Color(from),
    b = new THREE.Color(to),
    mid = V();
  for (let i = 0; i <= R; i++) {
    const t = i / R,
      w = r(t);
    line.getPointAt(t, mid);
    for (let j = 0; j <= S; j++) {
      const n = i * (S + 1) + j;
      p.setXYZ(n, mid.x + (p.getX(n) - mid.x) * w, mid.y + (p.getY(n) - mid.y) * w, mid.z + (p.getZ(n) - mid.z) * w);
      K.copy(a)
        .lerp(b, Math.min(1, t * 1.6))
        .toArray(c, n * 3);
    }
  }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  g.computeVertexNormals();
  return g;
}
// two rows of fangs that snap shut, upper and lower, each on a gum. The lower ones go between the upper ones, so they
// never run through each other. Facing +z, about a metre wide
export function fangs() {
  const o = new THREE.Group() as Fangs;
  o.rows = [1, -1].map((way) => {
    const row = new THREE.Group() as Fangs['rows'][number],
      edge = (u) => way * (0.15 - u * u * 0.17),
      back = (u) => -u * u * 0.2;
    const add = (g, line) => {
      const m = new THREE.Mesh(g, basic());
      // the outline is the same thing a little bigger, seen from inside
      const n = g.attributes.normal,
        q = g.clone(),
        p = q.attributes.position;
      for (let i = 0; i < p.count; i++) {
        p.setXYZ(i, p.getX(i) + n.getX(i) * line, p.getY(i) + n.getY(i) * line, p.getZ(i) + n.getZ(i) * line);
      }
      m.add(new THREE.Mesh(q, new THREE.MeshBasicMaterial({ color: '#1c1230', side: THREE.BackSide, fog: false })));
      row.add(m);
    };
    const n = way > 0 ? 8 : 7;
    for (let i = 0; i < n; i++) {
      const u = (i - (n - 1) / 2) / 4.2,
        big = way > 0 ? i == 1 || i == 6 : i == 1 || i == 5;
      const long = big ? 0.3 : 0.13 + (i % 2) * 0.035,
        w = big ? 0.058 : 0.042,
        x = u * 0.55,
        y = edge(u) + way * 0.02;
      add(
        horn(
          [
            [x, y, back(u)],
            [x * 1.03, y - way * long * 0.6, back(u) + 0.06],
            [x * 0.97, y - way * long, back(u) + 0.04],
          ],
          (t) => Math.max(0.001, w * (1 - t ** 1.7)),
          '#d9b98a',
          '#fff6da',
        ),
        0.012,
      );
    }
    add(
      horn(
        [-1.08, -0.7, -0.35, 0, 0.35, 0.7, 1.08].map((u) => [u * 0.6, edge(u) + way * 0.05, back(u) - 0.02]),
        (t) => 0.075 * Math.max(0.02, Math.sin(Math.PI * (t * 0.96 + 0.02))) ** 0.45,
        '#b8284f',
        '#a31f45',
        36,
        12,
      ),
      0.014,
    );
    row.way = way;
    o.add(row);
    return row;
  });
  // 0 wide open, 1 shut
  o.shut = (k) => {
    for (const r of o.rows) {
      r.position.y = r.way * 0.42 * (1 - k);
    }
  };
  return o;
}
// The shape of three claw marks, made once.
export function makeRake(color) {
  const o = new THREE.Group();
  for (const [w, c, i] of [
    [0.095, color, 0],
    [0.035, '#ffffff', 1],
  ]) {
    const m = new THREE.Mesh(rakeGeo(THREE, w), flatMat(c, { depthTest: !i }));
    m.position.z = i * 0.01;
    m.renderOrder = 7 + i;
    o.add(m);
  }
  o.visible = false;
  L.root.add(o);
  return o;
}
// claw marks torn into the air at a place. tilt: which way the hand went
function mark(p, color, size, tilt) {
  const o = L.rakes[color].pop();
  if (!o) {
    return;
  }
  o.position.copy(p);
  fx.push({ o, color, size, tilt, t: 0 });
}
// somebody was cut, on every page (src/horror.ts). The one it happened to sees it big
export function clawed(p, kind) {
  const mine = p.id === L.G.me,
    at = V(p.p.x, p.p.y + 1.7, p.p.z),
    color = kind == 'puppet' ? 'pink' : 'red';
  if (mine) {
    at.addScaledVector(V(-Math.sin(p.yaw), 0, -Math.cos(p.yaw)), 1.6);
  }
  mark(at, color, mine ? 1.5 : 1.3, 0.6);
  mark(at, color, mine ? 1.2 : 1.1, -0.7);
  for (let i = 0; i < 8; i++) {
    L.G.fx?.spark?.({
      p: V(p.p.x, p.p.y + 1.7, p.p.z),
      v: V(rr(-7, 7), rr(0, 7), rr(-7, 7)),
      g: 16,
      s: 0.9,
      line: 0.8,
      c: i % 2 ? '#ff3048' : '#ffffff',
      life: 0.3,
    });
  }
  L.G.audio?.play?.('horror_rip', mine ? { own: true } : { p: p.p });
}
// Every frame: move and remove the marks.
export function drawActs(raw) {
  const D = S(),
    m = L.G.players.get(D.monster),
    kind = D.kind,
    hunting = m && D.phase != 'wait',
    me = m === L.G.self();
  const fwd = hunting && V(-Math.sin(m.yaw), 0, -Math.cos(m.yaw));
  // a swing or a bite that just started
  if (hunting && D.swipe !== L.did) {
    L.did = D.swipe;
    if (L.G.time - D.swipe < 0.4) {
      if (kind == 'howl') {
        if (!me) {
          fx.push({ o: L.jaws, jaws: true, t: 0 });
        }
      } else if (!me) {
        mark(V(m.p.x, m.p.y + 2, m.p.z).addScaledVector(fwd, 2), kind == 'puppet' ? 'pink' : 'red', 1.5, D.side * 0.75);
      }
    }
  }
  for (let i = fx.length; i--;) {
    const q = fx[i],
      k = (q.t += raw) / (q.jaws ? 0.42 : 0.3);
    if (k >= 1 || (q.jaws && !hunting)) {
      q.o.visible = false;
      if (!q.jaws) {
        L.rakes[q.color].push(q.o);
      }
      fx.splice(i, 1);
      continue;
    }
    q.o.visible = true;
    if (q.jaws) {
      q.o.position.set(m.p.x, m.p.y + 2.2, m.p.z).addScaledVector(fwd, 1.5 + k);
      q.o.rotation.set(0, Math.atan2(fwd.x, fwd.z), 0);
      q.o.scale.setScalar(1.8);
      q.o.shut(clamp((k - 0.15) * 4, 0, 1));
      continue;
    }
    q.o.quaternion.copy(L.G.cam.quaternion);
    q.o.rotateZ(q.tilt);
    const open = Math.min(1, k * 4);
    q.o.scale.set(q.size * (1 + k * 0.15), q.size * (0.25 + 0.75 * open), q.size);
    for (const [j, c] of q.o.children.entries()) {
      c.material.opacity = (j ? 1 : 0.8) * (1 - k * k);
    }
  }
  if (!hunting) {
    return;
  }
  // the scream goes out of the mouth in rings
  const cry = kind == 'howl' ? since(D, 'scream') : 99;
  if (cry >= 0 && cry < 1.3 && !me && m.p.distanceTo(L.G.cam.position) < 40) {
    for (let i = 0; i < 3; i++) {
      const k = cry * 1.4 - i * 0.25;
      if (k > 0 && k < 1) {
        L.rings.put(
          V(m.p.x, m.p.y + 2.6, m.p.z).addScaledVector(fwd, 1 + k * 6),
          Q.setFromAxisAngle(UP, Math.atan2(fwd.x, fwd.z)),
          0.4 + k * 2.4,
          K.set('#ff8a5a').multiplyScalar(1 - k),
        );
      }
    }
  }
  // the lunge tears up the floor behind it
  if (D.dash > L.G.time && (dusted += raw) > 0.04) {
    dusted = 0;
    L.G.fx?.puff?.({
      p: V(m.p.x + rr(-0.5, 0.5), m.p.y + rr(0.2, 1.4), m.p.z + rr(-0.5, 0.5)),
      v: V(0, 0.8, 0),
      drag: 3,
      s: 0.35,
      grow: 0.4,
      c: '#5a4a7a',
      c2: '#1c1230',
      op: 0.6,
      life: 0.45,
    });
  }
}
