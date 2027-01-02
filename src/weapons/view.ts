// first person view model: gun, two arms and everything they do
import * as THREE from 'three';
import { G, V, WEAPONS, clamp, skinOf } from '../core.ts';
import { feed } from '../skins/i.live.ts';
import { ALL } from '../skins/index.ts';
import { on } from './util.ts';
import { tip } from './shots.ts';
import { MORE } from '../guns/index.ts';
import { kit } from '../guns/kit.ts';

const { sin, cos, PI, abs, min, max, exp, tan } = Math;
// s size, p place on screen, m muzzle height and length in gun space, fl muzzle flash size,
// The packs add: load as a function (k,v), pose(v) every frame, draw(v,d) and inspect(v,q,e) in place of the usual ones, see guns/README.md.
// turn = face shown to you, held = a thing in the hand instead of a gun, one = held like a gun with one hand, load = reload move, l r = hand spots when the baked grips do not fit
export const LOOKS = {
  minigun: { s: 0.34, p: [0.5, -0.46, -0.72], m: [0.12, 2.6], fl: 1, l: [-0.3, 0.0, 1], load: 'spin' },
  rpg: { s: 0.34, p: [0.5, -0.4, -0.8], m: [0.25, 2.4], fl: 2, load: 'feed' },
  shotgun: { s: 0.38, p: [0.44, -0.42, -0.8], m: [0.16, 1.9], fl: 2.2, load: 'flip' },
  sniper: { s: 0.32, p: [0.4, -0.42, -0.78], m: [0.17, 3.2], fl: 2, load: 'bolt' },
  glove: { s: 0.36, p: [0.46, -0.4, -0.85], m: [0, 1.5], fl: 0, load: 'dip' },
  boomerang: { s: 0.34, p: [0.42, -0.5, -0.95], m: [0.4, 0.6], held: 1 },
  jam: { s: 0.36, p: [0.42, -0.34, -1], turn: 2.5, m: [0, 0.6], held: 1 },
  bees: { s: 0.34, p: [0.48, -0.42, -0.8], m: [0, 1.5], fl: 0, load: 'shake' },
  flame: { s: 0.38, p: [0.48, -0.42, -0.75], m: [0, 1.8], fl: 0, load: 'shake' },
  freeze: { s: 0.38, p: [0.46, -0.42, -0.75], m: [0.1, 1.95], fl: 0, load: 'pump' },
  toaster: { s: 0.38, p: [0.46, -0.46, -0.85], m: [0.2, 1.45], fl: 1.2, l: [-0.5, 0.05, 0.35], rl: 1.5, load: 'slap' },
  bubble: { s: 0.38, p: [0.46, -0.42, -0.8], m: [0.1, 1.6], fl: 0, load: 'dunk' },
  plunger: { s: 0.36, p: [0.46, -0.42, -0.8], m: [0, 2], fl: 0, load: 'dip' },
  boombox: { s: 0.36, p: [0.5, -0.53, -0.98], m: [0.1, 0.6], fl: 0, load: 'slap' },
  disco: { s: 0.36, p: [0.42, -0.4, -1], m: [0, 0.6], held: 1 },
  piano: { s: 0.26, p: [0.44, -0.4, -1.15], m: [0, 1], held: 1 },
  blackhole: { s: 0.3, p: [0.42, -0.38, -1.05], m: [0, 0.6], held: 1 },
  nuke: { s: 0.34, p: [0.46, -0.36, -1.1], turn: 1.1, m: [0.1, 1.5], held: 1 },
};
for (const k in MORE) {
  LOOKS[k] = { s: 0.36, p: [0.46, -0.42, -0.8], m: [0.1, 1.6], fl: 1, ...MORE[k].look };
}
export const ARM = 0.42; // arm size in the view
let rig,
  hold,
  hold2,
  gun = null,
  gunKey = '',
  flash,
  flashT = 0,
  L = null,
  R = null,
  worn = '';
const o = { x: 0, y: 0, z: 0, rx: 0, ry: 0, rz: 0 },
  o2 = { ...o },
  was = { ...o }; // animation offsets for the gun this frame, and for the left one of a pair
const lh = V(),
  rh = V(),
  le = V(),
  re = V(),
  t1 = V(),
  t2 = V(),
  t3 = V(),
  m4 = new THREE.Matrix4(),
  UPV = V(0, 1, 0);
const blend = { run: 0, slide: 0, climb: 0, jet: 0, slam: 0, air: 0, reach: 0, emote: 0, tuck: 0 };
const zero = {
  rec: 0,
  recV: 0,
  draw: 1,
  idle: 0,
  inspect: 0,
  swayX: 0,
  swayY: 0,
  yaw: 0,
  pitch: 0,
  land: 0,
  landV: 0,
  landAt: -9,
  throwT: 9,
  act2: 9,
  rec2: 0,
  recV2: 0,
  fling: 9,
  emoteT: 9,
  emoteN: 0,
  act: 9,
  spin: 0,
  boltT: 9,
  zoom: 0,
  gl: 1,
  gr: 1,
};
const a = { ...zero };
const grabAt = V();
let grabSide = 'L';

export function initView(at = G.cam) {
  rig = new THREE.Group();
  rig.name = 'viewmodel';
  at.add(rig);
  hold = new THREE.Group();
  hold.rotation.order = 'YXZ';
  hold2 = new THREE.Group();
  hold2.rotation.order = 'YXZ';
  rig.add(hold, hold2);
  flash = new THREE.Group();
  const c1 = new THREE.MeshBasicMaterial({ color: '#fff3a0' }),
    c2 = new THREE.MeshBasicMaterial({ color: '#ff9a1f' });
  const ray = new THREE.ConeGeometry(0.13, 1, 6);
  for (let i = 0; i < 5; i++) {
    const c = new THREE.Mesh(ray, i % 2 ? c2 : c1),
      q = (i / 5) * PI * 2;
    c.position.set(cos(q) * 0.3, sin(q) * 0.3, 0.15);
    c.rotation.z = q - PI / 2;
    flash.add(c);
  }
  const c = new THREE.Mesh(new THREE.ConeGeometry(0.2, 1.3, 7), c1);
  c.rotation.x = PI / 2;
  c.position.z = 0.6;
  flash.add(c);
  flash.visible = false;
  front(flash);
  rig.visible = false;
}
// Drawn in the first tenth of the depth range, so the gun never pokes into walls. Keeps its own depth order.
const near = (r) => r.getContext().depthRange(0, 0.1),
  far = (r) => r.getContext().depthRange(0, 1);
function front(g) {
  g.traverse((m) => {
    if (m.isMesh) {
      m.castShadow = m.receiveShadow = false;
      m.frustumCulled = false;
      m.onBeforeRender = near;
      m.onAfterRender = far;
    }
  });
  return g;
}

// ---- arms. Forearm and hand along +z, palm down
function dress(look) {
  // the Sawman has hands of its own
  const own =
    G.horror?.on && G.horror.s?.kind == 'saw' && G.horror.s.monster === G.me && G.horror.s.phase != 'wait'
      ? 'beast_arm'
      : '';
  const key = (look.char | 0) + '.' + (look.fit | 0) + own;
  if (worn === key) {
    return;
  }
  worn = key;
  for (const q of [L, R]) {
    if (q) {
      rig.remove(q);
      q.dispose?.();
    }
  }
  L = front(G.assets.arm('L', look.char | 0, look.fit | 0, own));
  R = front(G.assets.arm('R', look.char | 0, look.fit | 0, own));
  rig.add(L, R);
}
// hand = where the palm goes, elbow = where the arm comes from, roll turns the palm
function putArm(q, hand, elbow, roll, grip) {
  t1.copy(hand).sub(elbow).normalize();
  t2.copy(UPV);
  if (abs(t1.y) > 0.95) {
    t2.set(0, 0, 1);
  }
  t3.crossVectors(t2, t1).normalize();
  t2.crossVectors(t1, t3);
  q.quaternion.setFromRotationMatrix(m4.makeBasis(t3, t2, t1));
  if (roll) {
    q.rotateZ(roll);
  }
  q.scale.setScalar(ARM);
  q.position.copy(hand).addScaledVector(t1, -0.2 * ARM);
  q.setGrip(grip);
}

// ---- the gun in the hands
function setGun(w, skin) {
  const A = G.assets,
    key = w + skin + A.has(w) + !!G.horror?.on;
  if (gunKey === key && gun) {
    return;
  }
  if (gun) {
    hold.remove(gun);
    hold2.clear();
  }
  gunKey = key;
  gun = A.gun(w, skin);
  gun.skin = skin;
  gun.gear = gun.children.filter(
    (c) => c !== gun.body && c !== gun.spin && c !== gun.second && !gun.moving.includes(c),
  );
  if (gun.second) {
    hold2.add(front(gun.second));
    gun.second.position.set(0, 0, 0);
    gun.second.rotation.set(0, 0, 0);
  }
  const turn = LOOKS[w].turn || 0;
  if (turn) {
    gun.rotation.y = turn;
    gun.position.set(-sin(turn) * 0.5, 0, 0.5 - cos(turn) * 0.5);
  } // spun around its middle
  front(gun);
  hold.add(gun);
  hold.add(flash);
}
// the glove gun without its fist, for while the fist is away
const stubs: Record<string, any> = {};
function stub(g) {
  if (stubs[g.uuid]) {
    return stubs[g.uuid];
  }
  const q = g.clone(),
    p = g.attributes.position,
    I = g.index.array,
    out = [],
    n = g.drawRange.count < 1e9 ? g.drawRange.count : I.length;
  for (let i = 0; i < n; i += 3) {
    if (max(p.getZ(I[i]), p.getZ(I[i + 1]), p.getZ(I[i + 2])) < 0.22) {
      out.push(I[i], I[i + 1], I[i + 2]);
    }
  }
  q.setIndex(out);
  q.setDrawRange(0, 1e9);
  return (stubs[g.uuid] = q);
}
function fistAway(out) {
  const b = gun.body;
  if (!!b.whole === out || !b.geometry.index) {
    return;
  } // no index: the mesh is not here yet
  const m = [b, b.children[0]];
  if (out) {
    b.whole = m.map((x) => x.geometry);
    for (const x of m) {
      x.geometry = stub(x.geometry);
    }
  } else {
    m.forEach((x, i) => (x.geometry = b.whole[i]));
    b.whole = null;
  }
}
const NOGRIP = { r: [0, -0.35, -0.3], l: [0, -0.1, 0.7] };

// ---- things the rest of the weapon code tells the view
export const view = {
  draw() {
    Object.assign(a, {
      draw: 1,
      idle: 0,
      inspect: 0,
      act: 9,
      act2: 9,
      throwT: 9,
      boltT: 9,
      rec: 0,
      recV: 0,
      rec2: 0,
      recV2: 0,
    });
  },
  kick(D, soft = 1, side = 0) {
    const k = LOOKS[D.k];
    a.idle = a.inspect = 0;
    if (side) {
      a.recV2 += D.kick * soft;
      a.act2 = 0;
    } else {
      a.recV += D.kick * soft;
      a.act = 0;
    }
    (side ? hold2 : hold).add(flash);
    if (k.held) {
      a.throwT = 0;
    }
    if (k.fl) {
      flashT = 0.045;
      flash.rotation.z = Math.random() * 6;
      flash.scale.setScalar(k.fl * (0.8 + Math.random() * 0.4));
      flash.position.set(0, k.m[0], k.m[1]);
    }
    if (D.k == 'sniper') {
      a.boltT = 0;
    }
  },
  emote(k) {
    a.emoteT = 0;
    a.emoteN = typeof k === 'number' ? k : ('' + k).length;
  },
  reset() {
    Object.assign(a, zero);
    for (const k in blend) {
      blend[k] = 0;
    }
    if (flash) {
      flash.visible = false;
    }
  },
  state: a,
  blend,
};

const toward = (k, to, rate, dt) => {
  blend[k] += (to - blend[k]) * (1 - exp(-rate * dt));
};
const bump = (k, from = 0, to = 1) => (k <= from || k >= to ? 0 : sin(((k - from) / (to - from)) * PI));
const ease = (k) => k * k * (3 - 2 * k);

// reload moves. k runs 0 to 1
const LOAD = {
  dip(k) {
    o.y -= 0.34 * bump(k);
    o.rx += 0.7 * bump(k);
  },
  flip(k) {
    o.y -= 0.12 * bump(k);
    o.rx -= ease(clamp((k - 0.15) / 0.6, 0, 1)) * PI * 2;
    lh.y -= 0.5 * bump(k, 0.05, 0.85);
  },
  spin(k) {
    const b = bump(k);
    o.rx -= 0.5 * b;
    o.rz += 0.25 * b;
    o.y -= 0.06 * b;
    a.spin += 0.5 * b;
    lh.y -= 0.55 * bump(k, 0.1, 0.6);
    lh.y += 0.1 * bump(k, 0.6, 0.9);
  },
  feed(k) {
    const b = bump(k);
    o.rz -= 0.55 * b;
    o.rx -= 0.28 * b;
    o.y -= 0.05 * b;
    lh.y -= 0.7 * bump(k, 0.05, 0.55);
    lh.z -= 0.5 * bump(k, 0.5, 0.9);
  },
  bolt(k) {
    o.rz += 0.4 * bump(k);
    o.y -= 0.16 * bump(k);
    lh.y -= 0.5 * bump(k, 0.1, 0.65);
  },
  shake(k) {
    const b = bump(k);
    o.y += 0.05 * b + sin(k * PI * 10) * 0.085 * b;
    o.rz += 0.5 * b;
    o.rx -= 0.35 * b;
  },
  pump(k) {
    const b = bump(k),
      q = abs(sin(k * PI * 4)) * b;
    o.rx -= 0.25 * b;
    lh.z += 0.2 * q;
    o.y += 0.03 * q;
  },
  // a pair: up, once around the finger, and back
  twirl(k) {
    const q = ease(clamp((k - 0.15) / 0.6, 0, 1));
    o.y -= 0.1 * bump(k);
    o.z += 0.06 * bump(k);
    o.rx -= q * PI * 4;
    o.rz += 0.2 * bump(k);
  },
  slap(k) {
    const b = bump(k);
    o.rz += 0.35 * b;
    o.y -= 0.05 * b;
    lh.x -= 0.25 * abs(sin(k * PI * 3)) * b;
    lh.y += 0.3 * b;
    o.x += 0.02 * sin(k * PI * 6) * b;
  },
  dunk(k) {
    o.rx += 0.95 * bump(k, 0, 0.7);
    o.y -= 0.3 * bump(k, 0, 0.7);
    o.rx -= 0.5 * bump(k, 0.6, 1);
    o.y += sin(k * 50) * 0.02 * bump(k, 0.6, 1);
  },
};

// s: {reload 0..1 or -1, spin, firing, out (thrown thing not back yet), zoom}
export function updateView(dt, s) {
  const me = G.self(),
    raw = min(G.raw || dt || 0, 0.05),
    W = LOOKS[me?.w];
  rig.visible = !!(
    W &&
    me.alive &&
    G.mode != 'menu' &&
    !G.vehicles?.of?.(G.me) &&
    G.screen != 'locker' &&
    G.screen != 'home' &&
    !G.thirdPerson &&
    !me.third &&
    !(me.giantT > G.time)
  );
  tip.on = rig.visible;
  if (!rig.visible) {
    flash.visible = false;
    return;
  }
  dress(me.look);
  setGun(me.w, skinOf(me.look, me.w));

  // the rig looks the same at every field of view: undo the camera's own stretch
  const cam = G.cam,
    f = tan((cam.fov * PI) / 360) / tan((31 * PI) / 180),
    thin = cam.aspect < 1 ? 0.5 : 1;
  rig.scale.set(f, f, 1);

  // ---- what the body is doing
  const sp = Math.hypot(me.v.x, me.v.z),
    t = G.time,
    dance = on(me, 'dance');
  // a run along a wall is 'climb' too, but that fast the gun stays up
  const mv = me.move == 'climb' && sp > 6.8 ? 'ground' : me.move || (me.ground ? 'ground' : 'air');
  toward('run', mv == 'ground' ? clamp(sp / 10, 0, 1.25) : 0, 10, raw);
  toward('slide', mv == 'slide' ? 1 : 0, 13, raw);
  toward('climb', mv == 'climb' ? 1 : 0, 16, raw);
  toward('jet', mv == 'jet' ? 1 : 0, 8, raw);
  toward('slam', mv == 'slam' ? 1 : 0, 20, raw);
  toward('air', mv == 'air' ? clamp(me.v.y / 12, -1, 1) : 0, 9, raw);
  a.emoteT += raw;
  a.act += raw;
  a.act2 += raw;
  a.throwT += raw;
  a.boltT += raw;
  toward('emote', a.emoteT < 1.7 || dance ? 1 : 0, 11, raw);
  // a hand reaches for whatever the body grabbed, then pulls it down
  if (me.grab) {
    grabAt.copy(me.grab);
    grabSide = me.move == 'climb' && me.grabHand == 'R' ? 'R' : 'L';
  } // on a fling the right hand keeps the gun
  toward('reach', me.grab ? 1 : 0, me.grab ? 34 : 12, raw);
  toward('tuck', max(blend.climb, blend.slam, blend.emote * 0.9), 14, raw);
  if (me.landT != null && me.landT !== a.landAt) {
    a.landAt = me.landT;
    if (t - me.landT < 0.3) {
      a.landV -= clamp((me.landV || 0) * 0.11, 0, 2.6);
    }
  }

  // ---- springs: recoil, landing, look sway, draw
  for (let left = raw; left > 0; left -= 0.008) {
    const h = min(0.008, left);
    a.recV += (-a.rec * 260 - a.recV * 22) * h;
    a.rec += a.recV * h;
    a.recV2 += (-a.rec2 * 260 - a.recV2 * 22) * h;
    a.rec2 += a.recV2 * h;
    a.landV += (-a.land * 190 - a.landV * 17) * h;
    a.land += a.landV * h;
  }
  a.rec = clamp(a.rec, -1.4, 2.2);
  a.rec2 = clamp(a.rec2, -1.4, 2.2);
  let dy = me.yaw - a.yaw;
  dy = Math.atan2(sin(dy), cos(dy));
  const dp = me.pitch - a.pitch;
  a.yaw = me.yaw;
  a.pitch = me.pitch;
  const kS = 1 - exp(-9 * raw),
    per = 0.016 / max(raw, 0.004);
  a.swayX += (clamp(dy * per, -0.1, 0.1) - a.swayX) * kS;
  a.swayY += (clamp(dp * per, -0.08, 0.08) - a.swayY) * kS;
  a.draw = max(0, a.draw - raw * 4.2);
  a.zoom = s.zoom;
  const busy =
    s.firing ||
    s.reload >= 0 ||
    sp > 1 ||
    mv != 'ground' ||
    dance ||
    a.emoteT < 2 ||
    a.act < 2 ||
    a.act2 < 2 ||
    abs(dy) > 0.002 ||
    abs(dp) > 0.002;
  a.idle = busy ? 0 : a.idle + raw;
  if (a.idle > 7 && !a.inspect) {
    a.inspect = 0.001;
  }
  if (a.inspect) {
    a.inspect += raw / 2.6;
    if (a.inspect >= 1 || busy) {
      a.inspect = a.idle = 0;
    }
  }
  if (G.player?.view) {
    G.player.view.recoil = max(0, a.rec, a.rec2) * 0.008;
  }

  // ---- gun offsets
  o.x = o.y = o.z = o.rx = o.ry = o.rz = 0;
  lh.set(0, 0, 0);
  rh.set(0, 0, 0);
  const st = me.stride || 0,
    steady = 1 - a.zoom * 0.85,
    rec = max(0, a.rec);
  const run = blend.run * steady,
    j = blend.jet,
    sl = blend.slide,
    tk = blend.tuck;
  o.y += sin(t * 2) * 0.008 * steady + sin(t * 1.3) * 0.004;
  o.x += sin(t * 0.9) * 0.005;
  o.rz += sin(t * 1.1) * 0.012; // breathing
  o.x += sin(st) * 0.034 * run;
  o.y -= (abs(cos(st)) * 0.034 - 0.016) * run;
  o.z += sin(st * 2) * 0.02 * run; // gallop
  o.rz += sin(st) * 0.055 * run;
  o.ry += sin(st) * 0.05 * run;
  o.rx += cos(st * 2) * 0.025 * run;
  o.x -= a.swayX * 0.5;
  o.y -= a.swayY * 0.45;
  o.ry += a.swayX * 0.9;
  o.rx += a.swayY * 0.8;
  o.rz += a.swayX * 0.8; // drags behind the look
  o.y -= blend.air * 0.055;
  o.rx -= blend.air * 0.1;
  o.rz -= abs(blend.air) * 0.03; // sinks going up, floats coming down
  o.y += clamp(a.land, -0.3, 0.12) * 0.55;
  o.rx -= clamp(a.land, -0.3, 0.1) * 0.7;
  o.rz += sl * 0.55;
  o.x -= sl * 0.08;
  o.y += sl * (0.06 + sin(t * 31) * 0.004); // on its side
  o.y += j * (0.05 + sin(t * 3.4) * 0.022);
  o.x += j * (sin(t * 2.3) * 0.018 + sin(t * 67) * 0.0022);
  o.rz += j * sin(t * 2) * 0.05;
  o.rx -= j * 0.07;
  o.x += tk * 0.13;
  o.y -= tk * 0.3;
  o.rx += tk * 0.75;
  o.rz -= tk * 0.35;
  o.z += tk * 0.08;
  Object.assign(was, o);
  Object.assign(hv, {
    act: a.act,
    k: s.reload,
    t,
    dt: raw,
    fire: s.firing,
    charge: s.charge || 0,
    zoom: a.zoom,
    inspect: a.inspect,
  });
  const d = ease(a.draw);
  if (W.draw) {
    W.draw(hv, d);
  } else {
    o.y -= d * 0.55;
    o.rx += d * 1.1;
    o.rz -= d * 0.3;
  }
  if (a.inspect && W.inspect) {
    W.inspect(hv, a.inspect, ease(clamp(min(a.inspect * 6, (1 - a.inspect) * 6), 0, 1)));
  } else if (a.inspect) {
    const q = a.inspect,
      e = ease(clamp(min(q * 6, (1 - q) * 6), 0, 1));
    o.x -= 0.2 * e;
    o.y += 0.12 * e;
    o.z -= 0.1 * e;
    o.ry += (0.95 + sin(q * 9) * 0.22) * e;
    o.rz += sin(q * 12) * 0.14 * e;
    o.rx -= 0.1 * e;
    lh.y -= 0.55 * e;
  }
  let size = 1;
  if (s.reload >= 0 && !W.held) {
    if (typeof W.load === 'function') {
      W.load(s.reload, hv);
    } else {
      LOAD[W.load || (gun.second ? 'twirl' : 'dip')](s.reload);
    }
  }
  hv.size = 1;
  W.pose?.(hv);
  size = hv.size;
  // the left gun does the same in the mirror, and each has its own kick
  for (const k in o) {
    o2[k] = was[k] + (o[k] - was[k]) * (k == 'x' || k == 'ry' || k == 'rz' ? -1 : 1);
  }
  o.z += rec * 0.16;
  o.y += min(0, a.rec) * 0.35;
  o2.z += max(0, a.rec2) * 0.16;
  o2.y += min(0, a.rec2) * 0.35;
  if (me.w == 'sniper' && a.boltT < 0.7) {
    const b = bump(a.boltT, 0.22, 0.66);
    o.rz += 0.3 * b;
    o.y -= 0.04 * b;
    rh.set(0.1 * b, 0.1 * b, 0.16 * b);
  }
  if (me.w == 'toaster' && a.act < 0.3) {
    o.rx -= 0.2 * bump(a.act / 0.3);
  }
  if (me.w == 'boombox') {
    size = 1 + 0.05 * (1 - (G.audio?.beat ?? 0)) ** 4 + (a.act < 0.2 ? 0.1 * (1 - a.act / 0.2) : 0);
  }
  if (me.w == 'glove' && a.act < 0.3) {
    o.z += 0.1 * bump(a.act / 0.3);
  }
  // throws: whip forward, empty hand, then a new one pops in
  let gone = false,
    whip = 0;
  if (W.held) {
    const q = a.throwT;
    if (q < 0.28) {
      whip = sin((q / 0.28) * PI);
      o.z -= 0.45 * whip;
      o.y += 0.2 * whip;
      o.rx += 0.8 * whip;
    }
    gone = (q > 0.05 && q < 0.3) || s.out || (s.reload >= 0 && s.reload < 0.72);
    const grow = s.reload >= 0 ? (s.reload - 0.72) / 0.28 : (q - 0.3) / 0.14;
    if (!gone && q > 0.05) {
      size = ease(clamp(grow, 0.05, 1));
    }
    if (gone && q > 0.28) {
      o.y -= 0.12;
    }
  }
  const P = W.p,
    glass = me.w == 'sniper',
    z = ease(clamp(a.zoom, 0, 1));
  // zooming pulls the gun in to the middle, low enough to keep the target free. The scope takes its place
  hold.position.set(
    P[0] * thin * (1 - z * (glass ? 0.9 : 0.62)) + o.x,
    P[1] + o.y - z * (glass ? 0.25 : 0.07),
    P[2] + o.z + (glass ? 0 : z * 0.1),
  );
  // nose at the crosshair, then the offsets on top
  const hx = -hold.position.x + o.x,
    hy = -hold.position.y + o.y;
  hold.rotation.set(-Math.atan2(hy, 16) + o.rx - rec * 0.13, Math.atan2(hx, -16) + o.ry, o.rz);
  hold.scale.setScalar(W.s * size);
  if (gun.second) {
    hold2.position.set(-P[0] * thin * (1 - z * 0.62) + o2.x, P[1] + o2.y - z * 0.07, P[2] + o2.z + z * 0.1);
    hold2.rotation.set(
      -Math.atan2(-hold2.position.y + o2.y, 16) + o2.rx - max(0, a.rec2) * 0.13,
      Math.atan2(-hold2.position.x + o2.x, -16) + o2.ry,
      o2.rz,
    );
    hold2.scale.setScalar(W.s * size);
    hold2.updateMatrix();
  }
  const hide = glass && a.zoom >= 0.75;
  gun.visible = !gone && !hide;
  if (gun.spin) {
    a.spin += s.spin * raw * 34;
    gun.spin.rotation.z = a.spin;
  }
  const move = !gun.toy && MORE[me.w]?.move;
  if (move) {
    move(gun.parts, hv);
    if (gun.second) {
      hv.act = a.act2;
      move(gun.second.parts, hv);
    }
  }
  if (gun.live) {
    feed(gun, me, s.reload, s.firing);
  }
  gun.animate(t);
  const fp = ALL[gun.skin].view; // keeps the view free
  if (fp) {
    for (const g of gun.gear) {
      g.position.z += fp[0];
      g.position.x += fp[1];
      g.scale.multiplyScalar(fp[2]);
    }
  }
  const away = me.w == 'glove' && s.fist;
  if (me.w == 'glove') {
    fistAway(!!away);
  }
  flashT -= raw;
  flash.visible = flashT > 0;
  hold.updateMatrix();
  // frozen: my own gun is in a block of ice too
  const ice = on(me, 'ice');
  if (ice && !rig.ice) {
    rig.ice = front(
      new THREE.Mesh(
        new THREE.IcosahedronGeometry(1, 0),
        new THREE.MeshBasicMaterial({ color: '#aef0ff', transparent: true, opacity: 0.42, depthWrite: false }),
      ),
    );
    rig.add(rig.ice);
  }
  if (rig.ice) {
    rig.ice.visible = ice;
    rig.ice.position.copy(hold.position);
    rig.ice.position.z -= 0.15;
    rig.ice.scale.set(0.3, 0.24, 0.55);
    rig.ice.rotation.set(0.3, 0.6, 0.2);
  }

  // ---- hands
  const g = G.assets.grips?.[me.w] || NOGRIP,
    gl = W.l || g.l,
    gr = W.r || g.r;
  t1.set(gl[0], gl[1], gl[2]).applyMatrix4(hold.matrix);
  lh.add(t1);
  t1.set(gr[0], gr[1], gr[2]).applyMatrix4(hold.matrix);
  rh.add(t1);
  le.set(lh.x - 0.48 * thin, lh.y - 0.42, lh.z + 0.5);
  re.set(rh.x + 0.2, rh.y - 0.5, rh.z + 0.42);
  let rollL = W.rl ?? 2.4,
    rollR = W.rr ?? (W.held ? 2.9 : -1.3),
    gripL = 0.75;
  let gripR;
  if (W.held) {
    if (gone) {
      gripR = 0.1;
    } else {
      gripR = 0.45;
    }
  } else {
    gripR = 1;
  }
  if (gun.second) {
    lh.set(gr[0], gr[1], gr[2]).applyMatrix4(hold2.matrix);
    le.set(lh.x - 0.2 * thin, lh.y - 0.5, lh.z + 0.42);
    rollL = -rollR;
    gripL = 1;
  }
  // one handed things leave the left arm free: it swings with the run and balances in the air
  if (W.held || W.one) {
    lh.set(
      -0.5 * thin + sin(st + PI) * 0.05 * run,
      -0.56 - abs(cos(st)) * 0.05 * run + j * 0.1 + abs(blend.air) * 0.16 + 0.2 * whip,
      -0.78 - sin(st) * 0.12 * run + 0.15 * whip,
    );
    le.set(lh.x - 0.18, lh.y - 0.5, lh.z + 0.5);
    rollL = 0.2;
    gripL = 0.3 + 0.5 * blend.run;
  }
  // free hands: climbing, slamming, emotes
  if (tk > 0.02) {
    const c = blend.climb,
      z = blend.slam,
      e = blend.emote;
    // the hand that is not reaching is down low, finishing its pull
    t1.set(-0.34 * thin, -0.4, -0.68);
    t2.set(0.34 * thin, -0.4, -0.68);
    lh.lerp(t1, c);
    rh.lerp(t2, c);
    rollL *= 1 - c;
    rollR *= 1 - c;
    if (z > 0.02) {
      // both fists, straight down
      const q = sin(t * 40) * 0.006;
      t1.set(-0.24 * thin, -0.3 - q, -0.78);
      t2.set(0.24 * thin, -0.3 + q, -0.78);
      lh.lerp(t1, z);
      rh.lerp(t2, z);
      t1.set(-0.34, 0.35, -0.45);
      t2.set(0.34, 0.35, -0.45);
      le.lerp(t1, z);
      re.lerp(t2, z);
      rollL *= 1 - z;
      rollR *= 1 - z;
      gripL += (1 - gripL) * z;
      gripR += (1 - gripR) * z;
    }
    if (e > 0.02) {
      const q = dance ? t * 8 : a.emoteT * 11,
        n = dance ? 0 : a.emoteN % 3;
      if (n == 1) {
        t1.set(-0.13 + 0.09 * sin(q), -0.16, -0.72);
        t2.set(0.13 - 0.09 * sin(q), -0.16, -0.72);
      } // clap
      else if (n == 2) {
        t1.set(-0.34 * thin, -0.1 + 0.05 * sin(q), -0.75);
        t2.set(0.34 * thin, -0.1 + 0.05 * sin(q), -0.75);
      } // flex
      else {
        t1.set(-0.4 * thin, -0.3 - 0.12 * sin(q), -0.75);
        t2.set((0.34 + 0.1 * sin(q)) * thin, -0.06 + 0.08 * max(0, sin(q * 0.5)), -0.75);
      }
      lh.lerp(t1, e);
      rh.lerp(t2, e);
      const open = n == 2 ? 1 : 0;
      gripL += (open - gripL) * e;
      gripR += (open - gripR) * e;
      rollL += ((n == 1 ? -1.5 : 0) - rollL) * e;
      rollR += ((n == 1 ? 1.5 : 0.3 * sin(q)) - rollR) * e;
      t1.set(lh.x - 0.1, lh.y - 0.55, lh.z + 0.35);
      t2.set(rh.x + 0.1, rh.y - 0.55, rh.z + 0.35);
      le.lerp(t1, e);
      re.lerp(t2, e);
    }
  }
  // reach out to the grabbed spot
  const rc = blend.reach;
  if (rc > 0.02) {
    rig.updateMatrixWorld(true);
    t1.copy(grabAt);
    rig.worldToLocal(t1);
    if (t1.z > -0.35) {
      t1.z = -0.35;
    }
    const l = t1.length();
    t1.multiplyScalar(min(l, 1.1) / l);
    t1.x = grabSide == 'L' ? clamp(t1.x, -0.62 * thin, 0.08) : clamp(t1.x, -0.08, 0.62 * thin);
    t1.y = clamp(t1.y, -0.42, 0.3);
    t1.z = min(t1.z, -0.92);
    const grip = me.grab ? 0.15 : 0.9;
    if (grabSide == 'L') {
      lh.lerp(t1, rc);
      t2.set(lh.x - 0.3, lh.y - 0.6, lh.z + 0.2);
      le.lerp(t2, rc);
      gripL += (grip - gripL) * rc;
      rollL *= 1 - rc;
    } else {
      rh.lerp(t1, rc);
      t2.set(rh.x + 0.3, rh.y - 0.6, rh.z + 0.2);
      re.lerp(t2, rc);
      gripR += (grip - gripR) * rc;
      rollR *= 1 - rc;
    }
  }
  L.visible = R.visible = !hide;
  putArm(L, lh, le, rollL, gripL);
  putArm(R, rh, re, rollR, gripR);

  rig.updateMatrixWorld(true);
  tip.p.set(W.m[2] || 0, W.m[0], away ? 0.15 : W.m[1]).applyMatrix4(hold.matrixWorld);
  if (gun.second) {
    tip.q.set(W.m[2] || 0, W.m[0], W.m[1]).applyMatrix4(hold2.matrixWorld);
  }
}
// what the packs get: o = gun offsets, lh rh = hand offsets, act = seconds since this gun fired, k = reload 0..1 or -1, size = scale of the gun.
// One object for every frame
const hv = {
  o,
  lh,
  rh,
  a,
  blend,
  act: 9,
  k: -1,
  t: 0,
  dt: 0,
  fire: false,
  charge: 0,
  zoom: 0,
  inspect: 0,
  first: true,
  size: 1,
  bump,
  ease,
  clamp,
};
kit.LOAD = LOAD;
// ---- a second view model for the locker: the same code with its own meshes, hung from parent
const pack = () => ({ rig, hold, hold2, gun, gunKey, flash, flashT, L, R, worn, a: { ...a }, blend: { ...blend } });
function unpack(s) {
  ({ rig, hold, hold2, gun, gunKey, flash, flashT, L, R, worn } = s);
  Object.assign(a, s.a);
  Object.assign(blend, s.blend);
}
export function spareView(parent) {
  let mine = null,
    seen = null;
  // the depth trick is for walls in a match, here the gun sits among other things
  const plain = (m) => {
    if (m.isMesh) {
      m.onBeforeRender = m.onAfterRender = THREE.Object3D.prototype.onBeforeRender;
    }
  };
  return {
    looks: (w) => LOOKS[w],
    two: (w) => !!WEAPONS[w].two,
    // f runs with this view model in place of the game's. pal = colours of the skin, for the flash
    run(f, pal) {
      const was = pack();
      if (mine) {
        unpack(mine);
      } else {
        gun = L = R = null;
        gunKey = worn = '';
        flashT = 0;
        Object.assign(a, zero);
        for (const k in blend) {
          blend[k] = 0;
        }
        initView(parent);
      }
      try {
        return f();
      } finally {
        flash.children.forEach((c, i) => {
          let picked;
          if (pal) {
            picked = pal[i < 5 && i % 2 ? 1 : 0];
          } else if (i < 5 && i % 2) {
            picked = '#ff9a1f';
          } else {
            picked = '#fff3a0';
          }
          return c.material.color.set(picked);
        });
        mine = pack();
        unpack(was);
      }
    },
    // after an update, inside run: no arms, and new meshes lose the depth trick
    place() {
      if (L) {
        L.visible = R.visible = false;
      }
      if (seen !== gun) {
        seen = gun;
        rig.traverse(plain);
      }
    },
  };
}
// shell cases leave the gun here
export const ejectAt = (out) => out.set(0.3, 0.2, 0.3).applyMatrix4(hold.matrixWorld);
