// Bag of Bones (tools/zombies/rattler.js). z.sk 'pile': a heap with the skull on top, which flies together again from
// z.sp .7. z.off & 1: it has been down once and shows the crack
import * as THREE from 'three';

const ALL = ['skull', 'jaw', 'body', 'armL', 'armR', 'legL', 'legR'],
  NONE = [];
const HOME = new THREE.Matrix4(),
  HEAP = new THREE.Matrix4(),
  OUT = new THREE.Matrix4(),
  TMP = new THREE.Matrix4();
const a = new THREE.Vector3(),
  b = new THREE.Vector3(),
  s = new THREE.Vector3(),
  t = new THREE.Vector3(),
  q = new THREE.Quaternion(),
  r = new THREE.Quaternion();
const ease = (k) => k * k * (3 - 2 * k),
  clamp = (k) => Math.max(0, Math.min(1, k));
// from where a part lies (HEAP) to where it belongs (HOME), hopping on the way
function fly(c, name, k, i, size) {
  HEAP.decompose(a, q, s);
  HOME.decompose(b, r, t);
  a.lerp(b, k);
  a.y += Math.sin(k * Math.PI) * (0.45 + i * 0.06) * size;
  q.slerp(r, k);
  s.lerp(t, k);
  c.piece(name, OUT.compose(a, q, s));
}
// [mesh, where it lies: x, y, z, turned x, y, z]
const LIES = [
  ['rattler_body', [0.1, 0.2, -0.5, -1.5, 0.4, 0]],
  ['rattler_arm', [0.5, 0.14, 0.3, -1.5, 0.7, 0]],
  ['rattler_arm', [-0.45, 0.14, -0.1, -1.5, -1.9, 0]],
  ['rattler_leg', [0.15, 0.14, 0.2, -1.57, 2.1, 0]],
  ['rattler_leg2', [-0.2, 0.14, 0.25, -1.57, -0.9, 0]],
];
function extra(z, c) {
  if (z.sk != 'pile') {
    if (z.off & 1) {
      c.piece('rattler_crack', c.HEAD);
    }
    return;
  }
  const size = z.scale || 1,
    sp = z.sp,
    fall = clamp(sp / 0.1),
    up = ease(clamp((sp - 0.7) / 0.3)),
    k = sp < 0.5 ? 1 - ease(fall) : up;
  const heap = (1 - ease(up)) * ease(fall);
  if (heap > 0.02) {
    c.piece('rattler_pile', c.joint(c.M, c.ROOT, 0, 0, 0, 0, 0, 0, heap));
  }
  // the body and the limbs, on the way down or back up
  if (k > 0.02) {
    for (let i = 0; i < LIES.length; i++) {
      const [name, p] = LIES[i],
        side = i == 1 || i == 3 ? 1 : -1;
      c.joint(HEAP, c.ROOT, ...p);
      if (i == 0) {
        c.joint(HOME, c.TORSO, 0, 0, 0, 0, 0, 0);
      } else if (i < 3) {
        c.joint(HOME, c.TORSO, side * 0.57, 0.9, 0, -0.4, 0, side * 0.12);
      } else {
        c.joint(HOME, c.ROOT, side * 0.24, 0.95, 0, 0, 0, side * 0.05);
      }
      fly(c, name, k, i, size);
    }
  }
  // the skull stays on top, rattling and looking about
  const shake = sp > 0.55 && sp < 0.75 ? Math.sin(c.t * 40) * 0.07 : 0;
  c.joint(
    HEAP,
    c.ROOT,
    0,
    0.03 + Math.abs(shake) * 0.6,
    0.02,
    -0.08,
    Math.sin(c.t * 1.7 + (z.seed % 7)) * 0.35 * (1 - up),
    shake + 0.06,
    0.68,
  );
  if (k > 0.02) {
    HOME.copy(c.HEAD);
    HEAP.decompose(a, q, s);
    HOME.decompose(b, r, t);
    a.lerp(b, k);
    q.slerp(r, k);
    s.lerp(t, k);
    TMP.compose(a, q, s);
  } else {
    TMP.copy(HEAP);
  }
  c.piece('rattler_head', TMP);
  c.piece(
    'rattler_jaw',
    c.joint(
      c.M,
      TMP,
      0,
      0.17,
      0.14,
      k > 0.02 ? 0.2 : 0.04 + Math.abs(Math.sin(c.t * 23)) * (sp > 0.55 ? 0.3 : 0.06),
      0,
      0,
    ),
  );
  if (sp > 0.4) {
    c.piece('rattler_crack', TMP);
  }
}

export default {
  kind: 'rattler',
  build: {
    body: 'rattler_body',
    skull: 'rattler_head',
    jaw: 'rattler_jaw',
    arm: 'rattler_arm',
    leg: 'rattler_leg2',
    legR: 'rattler_leg',
    neck: [0.98, 0.2],
    head: 0.9,
    sh: [0.6, 0.9],
    jawAdd: 0.08,
    vary: 0.08,
    off: (z) => (z.sk == 'pile' ? ALL : NONE),
  },
  pose(z, P, c) {
    if (c.dead) {
      return;
    }
    // it clacks and jitters as it goes
    P.jaw += Math.max(0, Math.sin(c.t * 15 + (z.seed % 7))) * 0.14;
    P.hz += Math.sin(c.t * 7 + (z.seed % 11)) * 0.06;
    P.oL += 0.14;
    P.oR -= 0.14;
    if (z.sk == 'pile') {
      P.y = 0;
      P.lean = 0.14;
      P.twist = P.roll = P.hz = 0;
    }
  },
  extra,
  parts: ['rattler_pile', 'rattler_crack', 'rattler_leg', 'rattler_head', 'rattler_jaw'],
};
