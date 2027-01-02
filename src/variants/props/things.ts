// The things on the map one can become: finding them, extra ones, turning a player into one and drawing all of it.
import * as THREE from 'three';
import { Vinyl } from '../../world/soft.ts';
import { mats } from '../../world/build.ts';
import { G, clamp } from '../../core.ts';
import { material, Many } from '../../world/props.look.ts';
import {
  X,
  ALWAYS,
  FROM_MAP,
  SEATS,
  world,
  setWorld,
  snapT,
  setSnapT,
  Q,
  UP,
  R,
  FWD,
  M,
  A,
  ONE,
  SIZE,
  B,
  used,
  S,
  hider,
} from './state.ts';

// ---------- the things ----------
function crates(n, mat) {
  const b = new Vinyl();
  b.cushion('#d9952f', 1.1, 1.1, 1.1, 0, 0.6, 0, { r: 0.08, puff: 0.02, seg: 4 });
  for (const y of [0.08, 1.14]) {
    b.cushion('#9a5f22', 1.22, 0.16, 1.22, 0, y, 0, { r: 0.05, puff: 0, seg: 3 });
  }
  for (const x of [-0.54, 0.54]) {
    for (const z of [-0.54, 0.54]) {
      b.cushion('#9a5f22', 0.17, 1.1, 0.17, x, 0.61, z, { r: 0.05, puff: 0, seg: 3 });
    }
  }
  for (const s of [1, -1]) {
    b.tube('#ffb52e', 0.07, [-0.45, 0.18, 0.57 * s], [0.45, 1.04, 0.57 * s], 0.025, 6);
    b.tube('#ffb52e', 0.07, [0.57 * s, 0.18, -0.45], [0.57 * s, 1.04, 0.45], 0.025, 6);
  }
  const o = b.mesh(mat),
    g = o.geometry,
    ink = o.children[0]?.geometry;
  const all = [new THREE.InstancedMesh(g, mat, n), ink && new THREE.InstancedMesh(ink, mats.ink, n)].filter(Boolean);
  const none = new THREE.Matrix4().makeScale(0, 0, 0);
  for (const t of all) {
    t.frustumCulled = false;
    t.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    X.layer.add(t);
  }
  const m = {
    set(i, x) {
      for (const t of all) {
        t.setMatrixAt(i, x);
        t.instanceMatrix.needsUpdate = true;
      }
    },
    hide(i) {
      m.set(i, none);
    },
    drop() {
      for (const t of all) {
        t.removeFromParent();
        t.geometry.dispose();
        t.dispose();
      }
    },
  };
  for (let i = 0; i < n; i++) {
    m.hide(i);
  }
  return m;
}
// x, z, kind and turn follow from the seed alone, the height from what stands there now
export function build() {
  drop();
  const f = X.rng(X.seed ^ 0x9a0b),
    W = G.world,
    b = W.bounds,
    starts = W.spawns;
  const kinds = [...new Set([...ALWAYS, ...(W.map.props || []).map((q) => q.k).filter((k) => FROM_MAP.includes(k))])];
  const list = [],
    n = clamp(Math.round((b.x * b.z * 4) / 100), 28, 64);
  for (let i = 0; i < n * 2 && list.length < n; i++) {
    const a = f(),
      c = f(),
      d = f(),
      e = f(),
      g = f();
    const s = starts[(c * starts.length) | 0],
      near = i % 2 == 0 && s;
    const x = clamp(near ? s.x + (d - 0.5) * 14 : (d * 2 - 1) * b.x, 2 - b.x, b.x - 2),
      z = clamp(near ? s.z + (e - 0.5) * 14 : (e * 2 - 1) * b.z, 2 - b.z, b.z - 2);
    if (list.some((q) => Math.hypot(q.x - x, q.z - z) < 1.7)) {
      continue;
    }
    list.push({
      k: kinds[(a * kinds.length) | 0],
      x,
      z,
      y: 0,
      y0: near ? s.y + 1.5 : [14, 3][+(c < 0.7)],
      yaw: g * 6.28,
      wob: 0,
      hop: 0,
      mesh: null,
      at: 0,
    });
  }
  const mat = material(),
    sets = new Map();
  for (const k of kinds) {
    const mine = list.filter((q) => q.k == k),
      mesh = k == 'crate' ? crates(mine.length + SEATS, mat) : new Many(X.layer, k, '', mine.length + SEATS, mat);
    sets.set(k, { mesh, base: mine.length });
    mine.forEach((q, i) => {
      q.mesh = mesh;
      q.at = i;
    });
  }
  setWorld({ kinds, list, sets, mat });
  setSnapT(0);
}
// Throws the map's things away
export function drop() {
  if (!world) {
    return;
  }
  for (const s of world.sets.values()) {
    s.mesh.drop();
  }
  world.mat.dispose();
  setWorld(null);
}
function pose(x, y, z, yaw, tilt = 0) {
  Q.setFromAxisAngle(UP, yaw);
  if (tilt) {
    Q.multiply(R.setFromAxisAngle(FWD, tilt));
  }
  return M.compose(A.set(x, y, z), Q, ONE);
}
const leap = (k) => Math.sin(clamp(k, 0, 1) * Math.PI) * 0.9;
// Drops things whose ground broke
export function settle(dt) {
  const all = setSnapT(snapT - dt) < 0;
  if (all) {
    setSnapT(0.6);
  }
  for (const q of world.list) {
    if (!all && !q.wob && !q.hop) {
      continue;
    }
    if (all) {
      q.y = G.world.ground(q.x, q.z, q.y0);
    }
    q.wob = Math.max(0, q.wob - dt * 2.5);
    q.hop = Math.max(0, q.hop - dt * 1.7);
    q.mesh.set(q.at, pose(q.x, q.y + leap(q.hop), q.z, q.yaw, Math.sin(q.wob * 18) * q.wob * 0.25));
  }
}
// every thing that is only a thing: ours and those of the map that still stand
export function* things() {
  for (const q of world.list) {
    yield q;
  }
  for (const q of G.props?.list || []) {
    if (q.s || !SIZE(q.k)) {
      continue;
    }
    const at = q.o?.p || q;
    yield { k: q.k, x: at.x, y: at.y, z: at.z, real: true };
  }
}
// the nearest thing along a ray, { q, t }
export function along(o, d, max, wide = 0, only = null) {
  let best = null,
    near = max;
  for (const q of things()) {
    const K = SIZE(q.k);
    B.set(q.x, q.y + K.h / 2, q.z).sub(o);
    const t = B.dot(d),
      r = Math.max(K.w, K.h) * 0.45 + wide;
    if (t < 0 || t > near || B.lengthSq() - t * t > r * r || (only && !only(q))) {
      continue;
    }
    near = t;
    best = q;
  }
  return best && { q: best, t: near };
}

// ---------- hiding a monke ----------
export function disguise(p, on) {
  // dud: aim help leaves it alone, or it would pick the hider out of the things (src/aim.ts)
  p.disguised = p.dud = on;
  if (!on) {
    p.balls = p.top = p.headR = undefined;
  }
  const m = G.monkes?.get?.(p.id);
  if (!m) {
    return;
  }
  if (on && m.g.parent) {
    m.g.removeFromParent();
  } else if (!on && !m.g.parent) {
    G.scene.add(m.g);
  }
}
// Careful: shots hit what is seen. The balls of weapons/util.ts rayPlayer() are filled from the thing's own size (they
// are in units of p.scale, which tickScale in rules leaves alone while p.disguised).
function shape(p, k) {
  if (p.balls && p.shapeK === k) {
    return;
  }
  p.shapeK = k;
  const { w, h } = SIZE(k),
    s = p.scale,
    r = Math.min(w, h) / 2,
    out = [];
  // stacked up if it is tall, side by side if it is wide
  const up = Math.max(1, Math.ceil((h - 2 * r) / r) + 1),
    side = w > h ? [-(w / 2 - r), 0, w / 2 - r] : [0];
  for (let i = 0; i < up; i++) {
    const y = up > 1 ? r + ((h - 2 * r) * i) / (up - 1) : h / 2;
    for (const x of side) {
      out.push([y / s, r / s, x / s]);
    }
  }
  // no head to hit: a speck in the middle
  p.balls = out;
  p.top = h / 2 / s;
  p.headR = 0.01;
}
// Draws hiders as things, every frame
export function looks(dt) {
  let mine = false;
  used.clear();
  for (const p of G.players.values()) {
    const i = S.hide.indexOf(p.id),
      form = S.forms.get(p.id),
      on = hider(p) && i < SEATS && !!form && p.alive && (S.phase == 'hide' || S.phase == 'hunt');
    if (!on) {
      if (p.disguised) {
        disguise(p, false);
      }
      S.shown.delete(p.id);
      continue;
    }
    disguise(p, true);
    // a thing does not drive
    if (G.mine(p) && G.vehicles?.of?.(p.id)) {
      G.vehicles.exit(p);
      if (p.id === G.me) {
        G.ui?.toast?.('Things do not drive', '#ffcb1f');
      }
    }
    const set = world.sets.get(form.k);
    if (!set) {
      continue;
    }
    p.scale = clamp(SIZE(form.k).h / 2.5, 0.4, 1);
    shape(p, form.k);
    let v = S.shown.get(p.id);
    if (!v) {
      S.shown.set(p.id, (v = p.p.clone()));
    }
    if (G.mine(p) || v.distanceToSquared(p.p) > 30) {
      v.copy(p.p);
    } else {
      v.lerp(p.p, 1 - Math.exp(-dt * 20));
    }
    const pace = Math.min(1, Math.hypot(p.v.x, p.v.z) / 8),
      jump = 1 - (G.time - (S.hop.get(p.id) ?? -9)) * 1.7;
    const hop = (p.ground ? Math.abs(Math.sin(G.time * 11)) * pace * 0.14 : 0) + (jump > 0 ? leap(jump) : 0);
    set.mesh.set(
      set.base + i,
      pose(v.x, v.y + hop, v.z, (form.lock ?? p.yaw) + Math.PI, Math.sin(G.time * 11) * pace * 0.08),
    );
    used.add(form.k + i);
    if (p.id === G.me) {
      mine = true;
    }
  }
  for (const [k, s] of world.sets) {
    for (let i = 0; i < SEATS; i++) {
      if (!used.has(k + i)) {
        s.mesh.hide(s.base + i);
      }
    }
  }
  G.thirdPerson = mine;
}
