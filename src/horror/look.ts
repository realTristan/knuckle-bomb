// What Horror looks like: night and fog over any map, lamps that flicker, torches, what the monsters wear, ghosts, and the
// things on the floor. Only looks, nothing here is known to the rules. The lights are the ones the map has anyway: a new one
// would make the graphics card build every material again. What a map may bring for it is in js/maps/README.md.
import * as THREE from 'three';
import { V, clamp, rng, rr } from '../core.ts';
import { toon, inkMat, TORCH } from '../toon.ts';
import { U, mats } from '../world/build.ts';
import { geo } from '../things.ts';
import { paint } from '../rules.ts';
import { HEADS, makeSet, putOn, takeOff, part, talons, PAW } from './beast.ts';
import { rakeGeo } from '../guns/j.ts';
import { pose } from '../guns/melee.ts';
import { MONSTERS } from './monsters.ts';
import * as noise from './noise.ts';
import type { Many, Glows, Ghost, GhostMaker, Fangs, ClawRig } from '../types/horror.ts';

// maps that say nothing about the night get this one
const NIGHT = {
  top: '#070b1e',
  low: '#0c1224',
  fog: [1, 17],
  sun: ['#9db8ff', 0.2],
  hemi: ['#7088d8', '#241d3c', 0.15],
  moon: [40, 62, 35],
};
const BLOOD = new THREE.Color('#3a030c'),
  ALARM = new THREE.Color('#ff3048'),
  DEEP = new THREE.Color('#06223a'),
  BOLT = new THREE.Color('#b9c8ff'),
  LAMP = new THREE.Color('#ffc45c');
const FUR = new THREE.Color(),
  MOSTGLOW = 96,
  LAMPS = 24,
  BLIND = 9.5,
  RINGS = 30;
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const UP = V(0, 1, 0),
  A = V(),
  B = V(),
  C = V(),
  PV = V(),
  SV = V(),
  Q = new THREE.Quaternion(),
  ONE = new THREE.Quaternion(),
  M = new THREE.Matrix4(),
  E = new THREE.Euler(0, 0, 0, 'YXZ'),
  K = new THREE.Color();

const ghosts = [], // one sheet for every ghost on show
  ripples = [], // rings in the air (a boo, a noise)
  flashes = []; // flashes that are still fading
let G,
  root,
  N = null,
  dark = false,
  lamps = [],
  t = 0,
  bolt = 0,
  gloom = 0,
  boltT = 20,
  out = false;
let stow = 0,
  moon,
  glows,
  cones,
  pools,
  posts,
  bats,
  peels,
  torches,
  rings,
  beast,
  hand,
  eyes = null,
  heard = 0;
const sightless = () => S().kind == 'howl' && S().monster === G.me && S().phase != 'wait';

const S = () => G.horror.s;
const basic = (o = {}) => new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, ...o });
const light = (o = {}) =>
  basic({ transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, ...o });

// ---------- small shapes ----------
const at = (g, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) =>
  g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz)).setPosition(x, y, z));
// fades to black from the middle out (a pool) or from the tip on (a cone), which is nothing when it is added
function fade(g, f) {
  const p = g.attributes.position,
    c = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    c.fill(f(p.getX(i), p.getY(i), p.getZ(i)), i * 3, i * 3 + 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  return g;
}
// one drawing for many of the same. With an outline when there is one
function many(g, mat, n, line?) {
  const make = (geo, m) => {
    const o = new THREE.InstancedMesh(geo, m, n) as Many;
    o.frustumCulled = false;
    o.count = 0;
    root.add(o);
    return o;
  };
  const o = make(g.geo || g, mat);
  // it has a colour from the start, so the material is never built a second time
  if (mat.blending == THREE.AdditiveBlending) {
    o.setColorAt(0, K.set('#fff'));
  }
  if (line) {
    o.ink = make(g.ink, line.isMaterial ? line : inkMat(line));
    o.ink.instanceMatrix = o.instanceMatrix;
  }
  o.put = (p, q, s, c) => {
    if (o.count >= n) {
      return;
    }
    o.setMatrixAt(o.count, M.compose(p, q, C.setScalar(1).multiply(typeof s != 'number' ? s : B.setScalar(s))));
    if (c) {
      o.setColorAt(o.count, c);
    }
    o.count++;
  };
  o.done = () => {
    o.instanceMatrix.needsUpdate = true;
    if (o.instanceColor) {
      o.instanceColor.needsUpdate = true;
    }
    o.visible = o.count > 0;
    if (o.ink) {
      o.ink.count = o.count;
      o.ink.visible = o.visible;
    }
  };
  return o;
}
// soft round lights that always face the camera, all in one drawing
function makeGlows() {
  const g = new THREE.BufferGeometry(),
    b = (k) => {
      const a = new THREE.BufferAttribute(new Float32Array(MOSTGLOW * k), k);
      a.setUsage(THREE.DynamicDrawUsage);
      return a;
    };
  g.setAttribute('position', b(3));
  g.setAttribute('color', b(3));
  g.setAttribute('aS', b(1));
  const o: Glows = new THREE.Points(
    g,
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: { uH: { value: 500 } },
      vertexShader:
        'attribute vec3 color;attribute float aS;uniform float uH;varying vec3 vC;void main(){vec4 m=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*m;gl_PointSize=clamp(aS*uH/max(.1,-m.z),1.,420.);vC=color;}',
      fragmentShader:
        'varying vec3 vC;void main(){float d=length(gl_PointCoord-.5)*2.;if(d>1.)discard;float a=pow(1.-d,2.6)*.75+step(d,.24)*.35;gl_FragColor=vec4(vC*a,1.);\n#include <colorspace_fragment>\n}',
    }),
  );
  o.frustumCulled = false;
  o.renderOrder = 5;
  let n = 0;
  o.put = (p, c, size, k = 1) => {
    if (n >= MOSTGLOW || k <= 0.01) {
      return;
    }
    g.attributes.position.setXYZ(n, p.x, p.y, p.z);
    g.attributes.color.setXYZ(n, c.r * k, c.g * k, c.b * k);
    g.attributes.aS.setX(n++, size);
  };
  o.done = () => {
    o.material.uniforms.uH.value = G.gl.domElement.height / Math.tan((G.cam.fov * Math.PI) / 360) / 2;
    g.setDrawRange(0, n);
    o.visible = n > 0;
    n = 0;
    for (const k in g.attributes) {
      g.attributes[k].needsUpdate = true;
    }
  };
  root.add(o);
  return o;
}

// ---------- the monster ----------
// The monke it was, gone dark, with a sculpted head over its own, something on its back and, for three of them, long hands
// made the first time somebody is it
function wardrobe(kind) {
  let w = beast.made[kind];
  if (w) {
    return w;
  }
  w = beast.made[kind] = makeSet(kind);
  for (const o of [w.head, w.back, ...w.hands]) {
    o.traverse((q) => {
      q.frustumCulled = false;
    });
  }
  return w;
}
const makeBeast = () => ({ made: {}, on: null, body: null, shut: 0, jaw: 0 });
function undress() {
  if (!beast.body) {
    return;
  }
  takeOff(beast.on, beast.body);
  if (beast.body.hat) {
    beast.body.hat.visible = true;
  }
  if (beast.body.jet) {
    beast.body.jet.visible = true;
  }
  beast.body = beast.on = null;
}
// how far the mouth of the monster should be open: 0 closed, 1 as far as it goes
function jawTarget(kind, t, dazed, yell, biting) {
  if (dazed) {
    return 0.22 + Math.sin(t * 38) * 0.18;
  }
  if (yell) {
    return 0.95 + Math.sin(t * 50) * 0.05;
  }
  if (biting) {
    return 0.8;
  }
  if (kind == 'puppet') {
    return Math.sin(t * 2.3) > 0.8 ? 0.5 + Math.sin(t * 22) * 0.4 : 0.06;
  }
  return 0.1 + Math.sin(t * 2.3) * 0.06;
}
// how the head is held to one side
function tilt(kind, D, t) {
  if (kind == 'stalk') {
    return D.watched ? 0.45 : Math.sin(t * 0.8) * 0.12;
  }
  return kind == 'puppet' ? Math.sin(Math.floor(t * 3) * 2.4) * 0.2 : 0;
}

function monster(dt) {
  const D = S(),
    m = D.phase != 'wait' && G.monkes.get(D.monster),
    p = G.players.get(D.monster);
  if (!m?.body || !p) {
    return undress();
  }
  const kind = D.kind,
    w = wardrobe(kind),
    head = w.head;
  // the body is built again when its clothes change, and the one it is may still change its mind
  if (beast.body !== m.body || beast.on !== w || (!w.own && G.assets.has(`${HEADS[kind].pre}_body`))) {
    undress();
    beast.body = m.body;
    beast.on = w;
    putOn(w, m.body);
  }
  // no funny hats on a monster, and no jetpack through its spikes and bones
  if (m.body.hat) {
    m.body.hat.visible = false;
  }
  if (m.body.jet) {
    m.body.jet.visible = false;
  }
  if (!m.g.visible) {
    return;
  }
  // a body of its own has its own colours. Until it is here, the monke goes dark
  if (w.own) {
    w.own[1].visible = m.d <= 50 && m.near > 0.99;
  } // no outline far off, or in my face
  else if (!(m.fl > 0.05)) {
    m.u.uC.value.copy(FUR.set(MONSTERS[kind].fur));
    m.u.uF.value = 0.93;
  }
  const speed = Math.hypot(p.v.x, p.v.z),
    shut = D.blind > G.time,
    swipe = clamp((G.time - D.swipe) / 0.35, 0, 1),
    hit = Math.sin(swipe * Math.PI);
  w.back.rotation.set(Math.sin(t * 9) * 0.03 * Math.min(1, speed / 8), 0, Math.sin(t * 1.7) * 0.03);
  for (const o of w.hands) {
    const h = o.side == D.side ? hit : 0;
    o.scale.setScalar((PAW + h * 0.25) / o.parent.scale.x);
    o.rotation.set(-h * 0.9 + Math.sin(t * 7 + o.side) * 0.12 * Math.min(1, speed / 6), 0, o.side * (0.7 - h * 0.5));
  }
  act(D, kind, m.body, head);
  // it breathes, gapes with the saw, a lunge, a swipe or a scream, and its teeth chatter while it is dazed
  const yell = since(D, 'scream') < 1.4 || (kind == 'howl' && swipe < 0.35);
  const biting = p.firing || D.dash > G.time || hit > 0.05;
  const jaw = jawTarget(kind, t, shut, yell, biting);
  beast.jaw += (jaw - beast.jaw) * Math.min(1, dt * (shut ? 60 : 14));
  head.open(beast.jaw);
  // it blinks now and then, and does not look at all after a flash
  beast.shut += ((shut || t % 4.3 < 0.12 ? 1 : 0) - beast.shut) * Math.min(1, dt * 30);
  head.blink(beast.shut);
  // the Stalker holds its head on one side while it is looked at
  head.rotation.z = tilt(kind, D, t);
  onNeck(head, head.userData.ahead);
  head.updateWorldMatrix(true, false);
  for (const e of head.eyeAt) {
    glows.put(
      A.copy(e).applyMatrix4(head.matrixWorld),
      K.set(head.glow),
      shut ? 0.5 : ({ stalk: 0.55, saw: 1.4 }[kind] || 0.75) + Math.sin(t * 7) * 0.12,
      shut ? 0.2 : 0.7,
    );
  }
}

// ---------- what a monster does with its body ----------
// seconds since it last did k
const since = (D, k) => G.time - (D.used[D.monster + k] - G.horror.WAIT[k]);
// [seconds, how far the arm is up (radians), how far in]
const SLASH = [
  [0, 0, 0],
  [0.09, 2.5, -0.55],
  [0.2, 1, 0.65],
  [0.3, 0.4, 0.9],
  [0.5, 0, 0],
];
const GRAB = [
  [0, 0, 0],
  [0.07, 1.1, -0.9],
  [0.18, 1.5, 0.45],
  [0.45, 0, 0],
];
const HIGH = [
  [0, 0, 0],
  [0.14, 2.1, -0.7],
  [0.7, 2.3, -0.8],
  [1, 0, 0],
];
const ARMS = [
  ['armR', -1],
  ['armL', 1],
];
// turns a bone on top of what js/anim.js has just set. Put back first, if nothing else has since
function twist(b, rx, ry) {
  const u = b.userData;
  if (u.last && b.quaternion.equals(u.last)) {
    b.quaternion.copy(u.base);
  }
  (u.base ||= new THREE.Quaternion()).copy(b.quaternion);
  b.quaternion.premultiply(Q.setFromEuler(E.set(rx, ry, 0, 'YXZ')));
  (u.last ||= new THREE.Quaternion()).copy(b.quaternion);
}
// the ability it used last, that is shown with both hands up
const casting = (D) =>
  Math.min(
    ...['scream', 'step', 'string', 'puppet'].map((k) => {
      const s = since(D, k);
      return s >= 0 ? s : 99;
    }),
  );
function act(D, kind, body, head) {
  const s = G.time - D.swipe,
    B_ = body.bones,
    cast = casting(D),
    dash = D.dash > G.time;
  let lean = 0;
  for (const [n, side] of ARMS) {
    let up = 0,
      inward = 0;
    if (kind == 'howl') {
      if (s >= 0 && s < 0.45) {
        [up, inward] = pose(GRAB, s);
      }
    } else if (kind != 'saw' && side == D.side && s >= 0 && s < 0.5) {
      [up, inward] = pose(SLASH, s);
    }
    if (kind != 'saw' && cast < 1) {
      [up, inward] = pose(HIGH, cast);
    }
    if (B_[n]) {
      twist(B_[n], -up, -side * inward);
    }
  }
  const bite = kind == 'howl' && s >= 0 && s < 0.4 ? Math.sin((s / 0.4) * Math.PI) : 0;
  if (bite) {
    lean = bite * 0.55;
  } else if (s >= 0 && s < 0.4 && kind != 'saw') {
    lean = Math.sin((s / 0.4) * Math.PI) * 0.25;
  }
  if (dash) {
    lean = 0.6;
  }
  // the scream: chest out, head thrown back
  const yell = kind == 'howl' && cast < 1.2 ? Math.sin(Math.min(1, cast / 1.2) * Math.PI) : 0;
  twist(B_.chest, lean - yell * 0.35, 0);
  // the bite: the whole head goes for them
  head.rotation.x = -yell * 0.4;
  onNeck(head, bite * 0.6);
}
// the head turns about its neck, not about its feet, so it never comes off
function onNeck(head, ahead = 0) {
  PV.set(0, 1.92, 0.08).multiply(head.scale);
  head.position.copy(head.userData.home).add(PV).sub(SV.copy(PV).applyQuaternion(head.quaternion));
  head.position.z += ahead;
  head.userData.ahead = ahead;
}

// ---------- marks in the air ----------
const fx = [];
let rakes = null,
  jaws = null,
  dusted = 0,
  did = -9;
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
function fangs() {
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
function makeRake(color) {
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
  root.add(o);
  return o;
}
// claw marks torn into the air at a place. tilt: which way the hand went
function mark(p, color, size, tilt) {
  const o = rakes[color].pop();
  if (!o) {
    return;
  }
  o.position.copy(p);
  fx.push({ o, color, size, tilt, t: 0 });
}
// somebody was cut, on every page (js/horror.js). The one it happened to sees it big
export function clawed(p, kind) {
  const mine = p.id === G.me,
    at = V(p.p.x, p.p.y + 1.7, p.p.z),
    color = kind == 'puppet' ? 'pink' : 'red';
  if (mine) {
    at.addScaledVector(V(-Math.sin(p.yaw), 0, -Math.cos(p.yaw)), 1.6);
  }
  mark(at, color, mine ? 1.5 : 1.3, 0.6);
  mark(at, color, mine ? 1.2 : 1.1, -0.7);
  for (let i = 0; i < 8; i++) {
    G.fx?.spark?.({
      p: V(p.p.x, p.p.y + 1.7, p.p.z),
      v: V(rr(-7, 7), rr(0, 7), rr(-7, 7)),
      g: 16,
      s: 0.9,
      line: 0.8,
      c: i % 2 ? '#ff3048' : '#ffffff',
      life: 0.3,
    });
  }
  G.audio?.play?.('horror_rip', mine ? { own: true } : { p: p.p });
}
function drawActs(raw) {
  const D = S(),
    m = G.players.get(D.monster),
    kind = D.kind,
    hunting = m && D.phase != 'wait',
    me = m === G.self();
  const fwd = hunting && V(-Math.sin(m.yaw), 0, -Math.cos(m.yaw));
  // a swing or a bite that just started
  if (hunting && D.swipe !== did) {
    did = D.swipe;
    if (G.time - D.swipe < 0.4) {
      if (kind == 'howl') {
        if (!me) {
          fx.push({ o: jaws, jaws: true, t: 0 });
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
        rakes[q.color].push(q.o);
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
    q.o.quaternion.copy(G.cam.quaternion);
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
  if (cry >= 0 && cry < 1.3 && !me && m.p.distanceTo(G.cam.position) < 40) {
    for (let i = 0; i < 3; i++) {
      const k = cry * 1.4 - i * 0.25;
      if (k > 0 && k < 1) {
        rings.put(
          V(m.p.x, m.p.y + 2.6, m.p.z).addScaledVector(fwd, 1 + k * 6),
          Q.setFromAxisAngle(UP, Math.atan2(fwd.x, fwd.z)),
          0.4 + k * 2.4,
          K.set('#ff8a5a').multiplyScalar(1 - k),
        );
      }
    }
  }
  // the lunge tears up the floor behind it
  if (D.dash > G.time && (dusted += raw) > 0.04) {
    dusted = 0;
    G.fx?.puff?.({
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

// ---------- my own hands, when I am the one ----------
let claws = null;
const ARM_COL = { stalk: '#aaa2a8', howl: '#7a4636', puppet: '#a8704a' };
// [seconds, x, y, z, rx, ry, rz] for the right hand, the left one is the mirror
const STILL = [0, 0, 0, 0, 0, 0];
const SWIPE = [
  [0, ...STILL],
  [0.07, 0.16, 0.3, 0.05, 0.5, -0.4, -0.4],
  [0.16, -0.34, -0.02, -0.3, -0.15, 0.65, 0.7],
  [0.25, -0.46, -0.18, -0.22, -0.4, 0.85, 0.9],
  [0.48, ...STILL],
];
const PAWS = [
  [0, ...STILL],
  [0.07, 0.2, 0.18, 0.1, 0.35, -0.5, -0.3],
  [0.17, -0.22, 0.04, -0.32, -0.1, 0.35, 0.2],
  [0.45, ...STILL],
];
const RAISE = [
  [0, ...STILL],
  [0.14, 0.1, 0.24, -0.08, 0.8, -0.35, -0.5],
  [0.6, 0.1, 0.26, -0.08, 0.85, -0.4, -0.5],
  [0.9, ...STILL],
];
const inFront = (o) =>
  o.traverse((q) => {
    if (q.isMesh) {
      q.frustumCulled = false;
      q.castShadow = q.receiveShadow = false;
      q.onBeforeRender = (r) => r.getContext().depthRange(0, 0.1);
      q.onAfterRender = (r) => r.getContext().depthRange(0, 1);
    }
  });
function makeClaws(kind) {
  const o = new THREE.Group() as ClawRig,
    pre = kind == 'puppet' ? 'beast_doll' : 'beast_' + kind;
  o.kind = kind;
  o.hands = [1, -1].map((side) => {
    const h = new THREE.Group() as ClawRig['hands'][number],
      q = paint([
        [new THREE.CylinderGeometry(0.115, 0.062, 0.8, 14).rotateX(Math.PI / 2).translate(0, 0, 0.42), ARM_COL[kind]],
        [new THREE.SphereGeometry(0.07, 12, 10).translate(0, 0, 0.02), ARM_COL[kind]],
      ]),
      arm = new THREE.Mesh(q.geo, toon()),
      hand = part(pre + '_hand', toon(), inkMat(0.014));
    arm.add(new THREE.Mesh(q.ink, inkMat(0.012)));
    // it hangs from the wrist in the model, here the fingers point ahead
    hand.rotation.x = Math.PI / 2;
    hand.scale.setScalar(0.6);
    if (kind == 'stalk') {
      hand.add(talons());
    }
    h.add(arm, hand);
    h.side = side;
    o.add(h);
    return h;
  });
  inFront(o);
  o.fangs = fangs();
  o.fangs.position.set(0, 0, -1.1);
  o.fangs.visible = false;
  inFront(o.fangs);
  o.add(o.fangs);
  G.cam.add(o);
  return o;
}
function myClaws() {
  const D = S(),
    me = G.self(),
    on =
      D.phase != 'wait' &&
      D.monster === G.me &&
      D.kind != 'saw' &&
      D.win != 'slain' &&
      me?.alive &&
      !G.screen &&
      G.phase == 'play';
  if (claws) {
    claws.visible = false;
  }
  if (!on) {
    return;
  }
  if (claws?.kind != D.kind) {
    claws?.removeFromParent();
    claws = makeClaws(D.kind);
  }
  claws.visible = true;
  const f = Math.tan((G.cam.fov * Math.PI) / 360) / Math.tan((31 * Math.PI) / 180),
    thin = G.cam.aspect < 1 ? 0.6 : 1;
  const walk = me.ground ? Math.min(1, Math.hypot(me.v.x, me.v.z) / 11) : 0,
    s = G.time - D.swipe,
    cast = casting(D),
    dazed = D.blind > G.time;
  claws.scale.set(f, f, 1);
  for (const h of claws.hands) {
    const side = h.side;
    let p = STILL;
    if (D.kind == 'howl') {
      if (s >= 0 && s < 0.45) {
        p = pose(PAWS, s);
      }
    } else if (side == D.side && s >= 0 && s < 0.48) {
      p = pose(SWIPE, s);
    }
    if (cast < 0.9) {
      p = pose(RAISE, cast);
    }
    const [x, y, z, rx, ry, rz] = p,
      step = (me.stride || 0) + (side > 0 ? 0 : Math.PI);
    // back of the hand up, elbows low and out
    h.position.set(
      side * (0.46 + x) * thin + Math.sin(step) * 0.02 * walk,
      -0.42 + y + Math.sin(t * 2.2 + side) * 0.012 + Math.abs(Math.cos(step)) * 0.03 * walk - (dazed ? 0.25 : 0),
      -0.9 + z,
    );
    h.rotation.set(0.42 + rx, side * (0.24 + ry), side * (rz - 0.12) + (dazed ? Math.sin(t * 13) * 0.2 : 0), 'YXZ');
  }
  // the Howler is blind, and sees its own teeth shut
  const b = claws.fangs;
  b.visible = D.kind == 'howl' && s >= 0 && s < 0.34;
  if (b.visible) {
    b.scale.set(1.5 * thin, 1.3, 1);
    b.shut(s < 0.14 ? s / 0.14 : 1 - Math.max(0, s - 0.22) / 0.12);
  }
}

// ---------- ghosts, torches, things ----------
// one sheet, see-through. Its outline is drawn behind it, so only the rim of it shows
function makeGhost() {
  const [g, q] = geo('horror_ghost'),
    o = new THREE.Group() as Ghost;
  const body = new THREE.Mesh(g, ((makeGhost as GhostMaker).mat ||= basic({ transparent: true, opacity: 0.68 })));
  const line = new THREE.Mesh(
    q,
    ((makeGhost as GhostMaker).ink ||= new THREE.MeshBasicMaterial({
      color: '#1c1230',
      side: THREE.BackSide,
      fog: false,
      transparent: true,
      opacity: 0.68,
    })),
  );
  body.renderOrder = 3;
  line.renderOrder = 4;
  body.scale.setScalar(0.93);
  line.scale.setScalar(0.93);
  o.add(body, line);
  o.visible = false;
  o.boo = 0;
  root.add(o);
  return o;
}
function torchShape() {
  const z = (g, k) => g.rotateX(-Math.PI / 2).translate(0, 0, k);
  return paint([
    [z(new THREE.CylinderGeometry(0.075, 0.085, 0.5, 12), 0), '#ffcb1f'],
    [z(new THREE.CylinderGeometry(0.15, 0.09, 0.16, 14), -0.32), '#1c1230'],
    [z(new THREE.CylinderGeometry(0.16, 0.16, 0.07, 14), -0.43), '#ee2f78'],
    [z(new THREE.CylinderGeometry(0.13, 0.13, 0.02, 14), -0.47), '#fff6d0'],
    [z(new THREE.CylinderGeometry(0.09, 0.09, 0.05, 12), 0.25), '#1c1230'],
    [new THREE.BoxGeometry(0.05, 0.03, 0.1).translate(0, 0.09, -0.08), '#ee2f78'],
  ]);
}
// a gun that lies about: the real thing, turning slowly. Made the first time one turns up in its place
const lying = new Map();
function gunMesh(i, w) {
  if (!G.assets.has(w)) {
    return null;
  }
  let o = lying.get(i + w);
  if (!o) {
    const g = G.assets.gun(w),
      s = G.assets.geo[w].boundingSphere;
    g.position.copy(s.center).negate();
    o = new THREE.Group();
    o.add(g);
    o.scale.setScalar(0.8 / s.radius);
    root.add(o);
    lying.set(i + w, o);
  }
  return o;
}
// my own torch, in a hand, drawn in front of everything like the guns are
function holdTorch(p) {
  const key = p.look.char + '.' + p.look.fit;
  if (hand?.key != key) {
    hand?.arm.dispose?.();
    hand?.removeFromParent();
    hand = new THREE.Group();
    hand.key = key;
    const arm = (hand.arm = G.assets.arm('R', p.look.char | 0, p.look.fit | 0)),
      s = torchShape(),
      o = new THREE.Mesh(s.geo, toon());
    o.add(new THREE.Mesh(s.ink, inkMat(0.012)));
    o.position.set(0.34, -0.29, -0.72);
    o.rotation.set(0.05, 0.06, 0);
    const from = V(0.52, -0.74, 0.02),
      z = V(0.34, -0.36, -0.68).sub(from).normalize(),
      x = V().crossVectors(UP, z).normalize(),
      y = V().crossVectors(z, x);
    arm.quaternion.setFromRotationMatrix(M.makeBasis(x, y, z));
    arm.rotateZ(-1.35);
    arm.scale.setScalar(0.42);
    arm.position.set(0.34, -0.33, -0.68).addScaledVector(z, -0.084);
    arm.setGrip(0.95);
    hand.add(arm, o);
    hand.traverse((q) => {
      if (q.isMesh) {
        q.frustumCulled = false;
        q.castShadow = q.receiveShadow = false;
        q.onBeforeRender = (r) => r.getContext().depthRange(0, 0.1);
        q.onAfterRender = (r) => r.getContext().depthRange(0, 1);
      }
    });
    G.cam.add(hand);
  }
  const f = Math.tan((G.cam.fov * Math.PI) / 360) / Math.tan((31 * Math.PI) / 180),
    walk = p.ground ? Math.min(1, Math.hypot(p.v.x, p.v.z) / 11) : 0,
    low = p.move == 'climb' || p.move == 'swim' ? 0.45 : 0;
  hand.scale.set(f * (G.cam.aspect < 1 ? 0.6 : 1), f, 1);
  hand.position.set(
    Math.sin(p.stride || 0) * 0.018 * walk,
    Math.abs(Math.cos(p.stride || 0)) * 0.018 * walk - low * f,
    0,
  );
}
const peelShape = () =>
  paint([
    [new THREE.CylinderGeometry(0.05, 0.09, 0.26, 7).translate(0, 0.34, 0), '#8a5a2a'],
    [new THREE.SphereGeometry(0.15, 10, 7).scale(1, 1.1, 1).translate(0, 0.2, 0), '#ffe27a'],
    ...[0, 1, 2, 3].flatMap((i) => {
      const a = (i * Math.PI) / 2 + 0.3,
        c = Math.cos(a),
        s = Math.sin(a);
      return [
        [
          at(new THREE.SphereGeometry(0.2, 8, 6).scale(1.3, 0.28, 0.7), c * 0.24, 0.17, s * 0.24, 0, -a, -0.45),
          '#ffcb1f',
        ],
        [
          at(new THREE.SphereGeometry(0.17, 8, 6).scale(1.3, 0.22, 0.62), c * 0.5, 0.05, s * 0.5, 0, -a, 0.1),
          '#ffb31a',
        ],
      ];
    }),
  ]);
// many of one sculpted thing, see js/things.js
function sculpted(name, n) {
  const [g, ink] = geo(name);
  return many({ geo: g, ink }, mats.decor, n, mats.ink);
}

// ---------- lamps ----------
// The ones of the map, or a few old lanterns where the crates of a normal match come down
function findLamps() {
  const W = G.world,
    own = W.map?.lamps;
  posts.count = 0;
  if (own?.length) {
    lamps = own
      .slice(0, LAMPS)
      .map((p, i) => ({ p, c: p.c ? new THREE.Color(p.c) : LAMP, r: p.r || 5, fire: p.k == 'fire', i }));
  } else {
    const r = rng(11),
      l = [];
    for (const s of [...(W.crates || []), ...(W.spawns || [])]
      .map((s) => [r(), s])
      .sort((a, b) => a[0] - b[0])
      .map((q) => q[1])) {
      const y = W.ground(s.x, s.z, s.y + 1);
      if (l.length < 9 && !W.hazard(s.x, y, s.z) && !(W.map.deep > y) && l.every((q) => q.distanceTo(s) > 13)) {
        l.push(V(s.x + 1.2, y, s.z));
      }
    }
    for (const p of l) {
      posts.put(p, ONE, 1);
    }
    lamps = l.map((p, i) => ({ p: V(p.x, p.y + 3.34, p.z), c: LAMP, r: 5, fire: false, i }));
  }
  posts.done();
  for (const l of lamps) {
    l.y = W.ground(l.p.x, l.p.z, l.p.y) + 0.07;
  }
}
// how bright a lamp stays with the monster e metres away
function shyness(e, t, i) {
  if (e < 7.5) {
    return 0;
  }
  return e < 15 && Math.sin(t * 41 + i) + Math.sin(t * 17) > 0.2 ? 0.25 : 1;
}
function drawLamps(raw) {
  const c = G.cam.position,
    far = G.scene.fog.far;
  // every half minute all of them go out for a few seconds
  const gone = S().phase == 'hunt' && (G.time + 9) % 32 < 3.6;
  if (gone && !out) {
    G.audio?.play?.('horror_dark', { own: true, vol: 0.5 });
  }
  out = gone;
  gloom += ((gone ? 1 : 0) - gloom) * Math.min(1, raw * 3);
  const m = S().phase != 'wait' && G.players.get(S().monster);
  const none = sightless();
  for (const l of lamps) {
    const d = l.p.distanceTo(c);
    if (d > far + 12 || (none && d > BLIND + 3)) {
      continue;
    }
    const seen = clamp(1.25 - d / (far + 12), 0, 1),
      bad = l.i % 4 == 1 && Math.sin(t * 31) + Math.sin(t * 7.3 + l.i) > 1.1 ? 0.15 : 1; // every fourth lamp is broken
    // the light does not like the monster: it trembles, and dies when it stands below
    const e = m ? m.p.distanceTo(l.p) : 99,
      shy = shyness(e, t, l.i);
    // in the last half minute every lamp turns to a red alarm
    const panic = S().panic,
      c2 = panic ? ALARM : l.c,
      alarm = panic ? 0.45 + 0.55 * Math.max(0, Math.sin(t * 7)) : 1;
    const lit = gone && !panic ? 0 : bad * shy * alarm * (0.93 + Math.sin(t * 9 + l.i) * 0.05);
    const k = (l.fire ? 0.85 + Math.sin(t * 11) * 0.1 + Math.sin(t * 17) * 0.07 : lit) * seen;
    if (k < 0.02) {
      continue;
    }
    glows.put(l.p, c2, l.fire ? 7 : 3.4, k * 0.8);
    const r = l.fire ? 9 : l.r,
      h = l.p.y - l.y;
    pools.put(A.set(l.p.x, l.y, l.p.z), ONE, SV.set(r, 1, r), K.copy(c2).multiplyScalar(k * 0.42));
    if (!l.fire && h > 1.2) {
      cones.put(
        l.p,
        Q.setFromUnitVectors(C.set(0, 0, -1), A.set(0, -1, 0)),
        SV.set(r * 0.55, r * 0.55, h),
        K.copy(c2).multiplyScalar(k * 0.13),
      );
    }
  }
}

// ---------- what others carry ----------
function drawPlayers(raw) {
  const D = S(),
    me = G.self(),
    mine = D.phase == 'wait' ? '' : G.horror.role(G.me);
  let g = 0;
  const none = sightless();
  for (const p of G.players.values()) {
    if (p.dummy || D.phase == 'wait') {
      continue;
    }
    const r = G.horror.role(p.id);
    // who got away is gone
    if (p.id in D.out) {
      continue;
    }
    if (r == 'ghost' && G.time - (D.free[p.id] ?? -9) > 1.2) {
      const o = ghosts[g++];
      if (!o) {
        continue;
      }
      // in front of my own eyes there is nothing
      o.visible = p !== me;
      o.boo = Math.max(0, (o.who == p.id ? o.boo : 0) - raw);
      o.who = p.id;
      o.position.set(p.p.x, p.p.y + 0.5 + Math.sin(t * 2.4 + g) * 0.14, p.p.z);
      o.rotation.set(0, p.yaw + Math.PI, Math.sin(t * 1.9 + g) * 0.1);
      o.scale.setScalar(0.9 + o.boo * 0.9).y *= 1 + Math.sin(t * 5 + g) * 0.03;
      if (o.visible) {
        glows.put(A.copy(o.position).setY(o.position.y + 1.1), K.set('#5f8fff'), 3.2, 0.28);
      }
      continue;
    }
    // without eyes there are no lights to see
    if (
      r == 'runner' &&
      p !== me &&
      p.alive &&
      !D.hid[p.id] &&
      !D.off[p.id] &&
      !(none && p.p.distanceTo(me.p) > BLIND)
    ) {
      const k = clamp(1.3 - p.p.distanceTo(G.cam.position) / 42, 0, 1) * (Math.sin(t * 43 + p.p.x) > -0.96 ? 1 : 0.2);
      Q.setFromEuler(E.set(p.pitch, p.yaw, 0));
      A.set(0.55, 0, -0.5)
        .applyAxisAngle(UP, p.yaw)
        .add(p.p)
        .setY(p.p.y + 1.5);
      // with a gun the hands are full, the light stays
      if (!D.gun[p.id]) {
        torches.put(A, Q, 1.15);
      }
      // a small warm light round everybody who runs
      pools.put(
        PV.set(p.p.x, G.world.float(p.p.x, p.p.z, p.p.y + 0.6) + 0.08, p.p.z),
        ONE,
        SV.set(4, 1, 4),
        K.set('#ffb45c').multiplyScalar(0.3 * k),
      );
      const tip = PV.set(0, 0, -0.52).applyQuaternion(Q).add(A);
      cones.put(tip, Q, SV.set(2.4, 2.4, 8), K.set('#ffe9b0').multiplyScalar(0.16 * k));
      glows.put(tip, K.set('#ffe9b0'), 1.1, 0.9 * k);
    }
  }
  for (; g < ghosts.length; g++) {
    ghosts[g].visible = false;
  }
  // what is heard: the monster sees rings go out from there, through walls
  for (const q of noise.list) {
    if (q.n <= heard) {
      continue;
    }
    heard = q.n;
    if (
      mine == 'monster' &&
      D.phase == 'hunt' &&
      me &&
      q.p.distanceTo(me.p) < MONSTERS[D.kind].hear * (q.loud > 1 ? 1.8 : 1) &&
      ripples.length < RINGS - 4
    ) {
      ripples.push({ p: V(q.p.x, q.p.y + 1.3, q.p.z), t: 0, big: q.loud });
    }
  }
  for (let i = ripples.length; i--;) {
    const q = ripples[i],
      k = (q.t += raw) / 1.1;
    if (k >= 1) {
      ripples.splice(i, 1);
      continue;
    }
    rings.put(
      q.p,
      G.cam.quaternion,
      (0.5 + k * 2.6) * (q.big > 1 ? 1.8 : 1),
      K.set(q.big > 1 ? '#ffcb1f' : '#ff7a3c').multiplyScalar((1 - k) * 0.8),
    );
  }
  // a string, the puppet or a scream has given a runner away
  if (mine == 'monster') {
    for (const p of G.players.values()) {
      if (!p.alive || !(D.seen[p.id] > G.time) || D.in[p.id] != null || G.horror.role(p.id) != 'runner') {
        continue;
      }
      const q = (t * 1.2) % 1;
      rings.put(
        A.set(p.p.x, p.p.y + 1.4, p.p.z),
        G.cam.quaternion,
        0.6 + q * 1.3,
        K.set('#ff5ad0').multiplyScalar(1 - q),
      );
    }
  }
  // a ghost has called: for a while everybody sees where the monster is, through walls
  const m = G.players.get(D.monster);
  if (D.mark > G.time && m && m !== me) {
    for (const k of [0, 0.5]) {
      const q = (t * 1.2 + k) % 1;
      rings.put(V(m.p.x, m.p.y + 1.6, m.p.z), G.cam.quaternion, 0.8 + q * 1.8, K.set('#ff3d6a').multiplyScalar(1 - q));
    }
  }
  for (let i = flashes.length; i--;) {
    const q = flashes[i],
      k = 1 - (q.t += raw) / 0.35;
    if (k <= 0) {
      flashes.splice(i, 1);
      continue;
    }
    glows.put(q.p, K.set('#eaf6ff'), 9 * k, k);
    if (!q.mine) {
      cones.put(q.p, q.q, V(9, 9, 15), K.set('#dff0ff').multiplyScalar(k * 0.7));
    }
  }
  // my own torch
  const on_ = mine == 'runner' && me?.alive && !G.screen && G.phase == 'play';
  const off = !!D.off[G.me];
  stow += ((off ? 1 : 0) - stow) * Math.min(1, raw * 11);
  if (on_) {
    holdTorch(me);
    hand.position.y -= stow * 0.9;
  }
  if (hand) {
    hand.visible = on_ && !D.gun[G.me] && stow < 0.97;
  }
  // my torch flickers when the monster is close
  const scared = D.close < 9 && Math.sin(t * 37) + Math.sin(t * 13.7) > 1.15 ? 0.25 : 1,
    f = flashes.find((q) => q.mine);
  const carried = D.hid[G.me] ? 0.2 : scared;
  const want = on_ || (mine == 'runner' && me?.alive) ? (off ? 0.05 : carried) : 0.22;
  TORCH.value += (want - TORCH.value) * Math.min(1, raw * 22);
  if (f) {
    TORCH.value = Math.max(TORCH.value, 3.4 * (1 - f.t / 0.35));
  }
}
function drawThings() {
  const D = S(),
    see = D.phase != 'wait' && G.horror.role(G.me) != 'monster';
  for (const o of lying.values()) {
    o.visible = false;
  }
  if (see) {
    for (const [i, q] of D.items.entries()) {
      if (G.time < q.back) {
        continue;
      }
      const y = G.world.float(q.p.x, q.p.z, q.p.y + 0.6) + 0.35 + Math.sin(t * 2.2 + q.p.x) * 0.1;
      if (q.k == 'gun') {
        const o = gunMesh(i, q.w);
        if (o) {
          o.visible = true;
          o.position.set(q.p.x, y + 0.45, q.p.z);
          o.rotation.y = t * 0.9 + q.p.z;
        }
        glows.put(A.set(q.p.x, y + 0.45, q.p.z), K.set('#ff7ab8'), 2.6, 0.36 + Math.sin(t * 3 + q.p.x) * 0.08);
        continue;
      }
      (q.k == 'bat' ? bats : peels).put(
        A.set(q.p.x, y, q.p.z),
        Q.setFromAxisAngle(UP, t * 1.5 + q.p.z),
        q.k == 'bat' ? 1 : 0.85,
      );
      glows.put(
        A.setY(y + 0.35),
        K.set(q.k == 'bat' ? '#4be1ff' : '#ffcb1f'),
        2,
        0.34 + Math.sin(t * 3 + q.p.x) * 0.08,
      );
    }
  }
  for (const q of D.peels) {
    peels.put(q.p, Q.setFromAxisAngle(UP, q.p.x * 7), 1);
  }
}

// ---------- night ----------
// what the weather does to it: how far one sees, and a colour in the fog
const AIR = {
  day: [1],
  night: [0.88],
  rain: [0.9, '#101c2e', 0.4],
  sand: [0.8, '#2c1d10', 0.6],
  fog: [0.68, '#1c2432', 0.6],
};
// how far one can see. The monster and ghosts see farther than runners
function fogFar(under, N, r, air) {
  if (under) {
    return 24;
  }
  if (sightless()) {
    return BLIND;
  }
  const far = { monster: 1.45, ghost: 1.4 }[r] || 1;
  const thick = r == 'monster' || r == 'ghost' ? (1 + air[0]) / 2 : air[0];
  return N.fog[1] * far * (1 - gloom * 0.18) * thick;
}

function night(raw) {
  const W = G.world,
    env = W.env,
    f = G.scene.fog,
    r = S().phase == 'wait' ? '' : G.horror.role(G.me),
    under = W.map.deep && G.cam.position.y < W.map.deep;
  // now and then the sky lights up, and a moment later one hears it
  if ((boltT -= raw) < 0) {
    boltT = rr(19, 42);
    bolt = 1;
    setTimeout(
      () => {
        if (dark) {
          G.audio?.play?.('horror_thunder', { own: true, vol: rr(0.4, 0.9) });
        }
      },
      rr(500, 1800),
    );
  }
  bolt = Math.max(0, bolt - raw * 1.9);
  const b = (calm.matches ? 0.25 : 1) * bolt * (bolt > 0.72 || bolt < 0.5 ? 1 : 0.2);
  const sky = G.weather?.now || 'day',
    air = AIR[sky] || AIR.day;
  if (sky == 'rain') {
    boltT -= raw;
  } // twice the lightning in the rain
  U.top.value.copy(N.top).lerp(BOLT, b * 0.5);
  U.low.value.copy(under ? DEEP : N.low).lerp(BOLT, b * 0.3);
  if (air[1] && !under) {
    U.low.value.lerp(K.set(air[1]), air[2]);
  }
  if (S().panic && S().phase == 'hunt' && !calm.matches) {
    U.low.value.lerp(BLOOD, Math.max(0, Math.sin(t * 7)) * 0.6);
  }
  f.color.copy(U.low.value);
  f.near = under ? -4 : N.fog[0];
  f.far = fogFar(under, N, r, air);
  env.sun.color.copy(N.sun);
  env.sun.intensity = N.power * (sky == 'day' ? 1 : 0.7) + b * 2.2;
  env.hemi.color.copy(N.up);
  env.hemi.groundColor.copy(N.down);
  env.hemi.intensity = N.hemi * (r == 'monster' || r == 'ghost' ? 3 : 1) + b * 0.9;
  U.dark.value = 1;
  env.clouds.visible = false;
  // under water the sky belongs to the water (js/world/water.js)
  env.sky.material.uniforms.a = U.top;
  env.sky.material.uniforms.b = U.low;
  // what the fog hides need not be drawn. A map with a moon of its own hangs it further out
  const far = N.own ? 420 : f.far + 8;
  if (Math.abs(G.cam.far - far) > 0.5) {
    G.cam.far = far;
    G.cam.updateProjectionMatrix();
  }
  moon.visible = !N.own;
  if (!N.own) {
    moon.position.copy(G.cam.position).addScaledVector(N.moon, 30);
    moon.lookAt(G.cam.position);
    glows.put(A.copy(G.cam.position).addScaledVector(N.moon, f.far + 4), K.set('#8fa8ff'), 24, 0.3);
  }
}
function prepare() {
  const q = G.world.map?.night,
    own = q?.top,
    n = { ...NIGHT, ...(own ? q : {}) },
    c = (x) => new THREE.Color(x);
  N = {
    own: !!own,
    top: c(n.top),
    low: c(n.low),
    fog: n.fog,
    sun: c(n.sun[0]),
    power: n.sun[1],
    up: c(n.hemi[0]),
    down: c(n.hemi[1]),
    hemi: n.hemi[2],
    moon: V(...n.moon).normalize(),
  };
  // the map made for this is the darkest, whatever it asks for
  if (own) {
    N.fog = [1, Math.min(14, n.fog[1])];
    N.power *= 0.22;
    N.hemi *= 0.26;
    N.top.multiplyScalar(0.35);
    N.low.multiplyScalar(0.2);
  }
  findLamps();
}
function day() {
  if (!dark) {
    return;
  }
  dark = false;
  root.visible = false;
  if (hand) {
    hand.visible = false;
  }
  undress();
  TORCH.value = U.dark.value = 0;
  if (claws) {
    claws.visible = false;
  }
  G.world.day();
  G.world.env.clouds.visible = !G.world.map.stars && !G.world.map.night;
  G.cam.far = 420;
  G.cam.updateProjectionMatrix();
}

// ---------- called from js/horror.js ----------
export const flash = (p, dir) => {
  const q = new THREE.Quaternion().setFromUnitVectors(V(0, 0, -1), dir.lengthSq() ? dir : V(0, 0, -1));
  flashes.push({ p: V(p.p.x, p.p.y + 1.7, p.p.z).addScaledVector(dir, 0.8), q, t: 0, mine: p.id === G.me });
};
export function boo(p) {
  const at = V(p.x, p.y + 1.5, p.z),
    o = ghosts.reduce(
      (a, b) => (b.visible && (!a || b.position.distanceTo(p) < a.position.distanceTo(p)) ? b : a),
      null,
    );
  if (o && o.position.distanceTo(p) < 2) {
    o.boo = 1;
  }
  G.fx?.ring?.(at, 6, 0.55, '#9fc4ff', 0);
  for (let i = 0; i < 8; i++) {
    G.fx?.puff?.({
      p: at.clone(),
      v: V(rr(-4, 4), rr(-1, 3), rr(-4, 4)),
      drag: 3,
      s: rr(0.2, 0.4),
      grow: 0.2,
      c: '#dff0ff',
      c2: '#6f8fe0',
      op: 0.5,
      life: 0.7,
    });
  }
}
export function slip(m) {
  G.monkes?.get?.(m.id)?.anim.pop(-9);
  const p = V(m.p.x, m.p.y + 0.2, m.p.z);
  G.fx?.ring?.(p, 3, 0.4, '#ffcb1f');
  for (let i = 0; i < 9; i++) {
    G.fx?.spark?.({
      p: V(p.x, p.y + 1.4, p.z),
      v: V(rr(-6, 6), rr(3, 9), rr(-6, 6)),
      g: 14,
      s: 0.8,
      line: 0.8,
      c: i % 2 ? '#ffcb1f' : '#fff6e6',
      life: 0.5,
    });
  }
}
// two small eyes out there that look back, and are gone when one goes to see
export const stare = (p, secs) => {
  eyes = { p, t: 0, secs, y: rr(0.16, 0.24), s: rr(0.5, 0.8) };
};
function drawEyes(raw) {
  if (!eyes) {
    return;
  }
  const d = eyes.p.distanceTo(G.cam.position);
  if ((eyes.t += raw) > eyes.secs || d < 7) {
    eyes = null;
    return;
  }
  const k = Math.min(1, eyes.t * 2, (eyes.secs - eyes.t) * 6) * (eyes.t % 1.7 < 0.12 ? 0 : 1);
  A.set(1, 0, 0).applyQuaternion(G.cam.quaternion).multiplyScalar(eyes.y);
  for (const s of [-1, 1]) {
    glows.put(C.copy(eyes.p).addScaledVector(A, s), K.set('#e8ffb0'), eyes.s, k * 0.9);
  }
}
export function round() {
  eyes = null;
  ripples.length = flashes.length = 0;
  boltT = rr(8, 16);
  did = -9;
  for (const q of fx.splice(0)) {
    q.o.visible = false;
    if (!q.jaws) {
      rakes[q.color].push(q.o);
    }
  }
}

export function init(g) {
  G = g;
  root = new THREE.Group();
  root.visible = false;
  G.scene.add(root);
  glows = makeGlows();
  const cone = fade(
    new THREE.CylinderGeometry(1, 0.05, 1, 18, 5, true).translate(0, 0.5, 0).rotateX(-Math.PI / 2),
    (x, y, z) => (1 + z) ** 1.5,
  );
  const pool = fade(
    new THREE.RingGeometry(0, 1, 26, 5).rotateX(-Math.PI / 2),
    (x, y, z) => (1 - Math.min(1, Math.hypot(x, z))) ** 1.4,
  );
  cones = many(cone, light(), 40);
  pools = many(pool, light({ polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }), LAMPS + 8);
  rings = many(
    fade(new THREE.RingGeometry(0.8, 1, 30), () => 1),
    light({ depthTest: false }),
    RINGS,
  );
  cones.renderOrder = 6;
  rings.renderOrder = 8;
  pools.renderOrder = 2;
  bats = sculpted('horror_battery', 16);
  peels = many(peelShape(), toon(), 24, 0.03);
  torches = many(torchShape(), toon(), 8, 0.02);
  posts = sculpted('horror_lantern', 9);
  beast = makeBeast();
  rakes = {
    red: Array.from({ length: 6 }, () => makeRake('#e0103c')),
    pink: Array.from({ length: 4 }, () => makeRake('#ff3db0')),
  };
  jaws = fangs();
  jaws.visible = false;
  root.add(jaws);
  for (let i = 0; i < 8; i++) {
    ghosts.push(makeGhost());
  }
  const disc = (r, c, x = 0, y = 0, z = 0) => [new THREE.CircleGeometry(r, 30).translate(x, y, z), c];
  moon = new THREE.Mesh(
    paint([
      disc(4.2, '#ffefb8'),
      disc(0.8, '#e5cf8e', -1.3, 1, 0.01),
      disc(0.5, '#e5cf8e', 1.2, -0.9, 0.01),
      disc(0.35, '#e5cf8e', 0.6, 1.9, 0.01),
      disc(0.6, '#e5cf8e', -0.6, -1.8, 0.01),
    ]).geo,
    basic({ depthWrite: false, depthTest: false }),
  );
  moon.renderOrder = -9;
  moon.frustumCulled = false;
  root.add(moon);
}
export function reset(mode) {
  round();
  if (mode != 'horror') {
    return day();
  }
  prepare();
}
export function update(_dt) {
  const raw = G.raw || 0;
  t += raw;
  // the winners stand in the light
  if (G.screen == 'results' || G.screen == 'unlocked') {
    return day();
  }
  dark = root.visible = true;
  for (const o of [cones, pools, bats, peels, torches, rings]) {
    o.count = 0;
  }
  night(raw);
  drawLamps(raw);
  monster(raw);
  myClaws();
  drawActs(raw);
  drawPlayers(raw);
  drawThings();
  drawEyes(raw);
  for (const o of [cones, pools, bats, peels, torches, rings, glows]) {
    o.done();
  }
}
