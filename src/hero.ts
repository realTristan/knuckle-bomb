// The big monke on the home page: pick him up, fling him, and he comes back with his jetpack. Only on this screen, no game
// state. ui.ts says where he stands and calls tossed() every home page frame; hero = showMonke() (locker.ts) plus x y z
// (feet, in camera space), k (size) and yaw. In here one unit is one unit of the monke, 0,0 is the middle of the window
// and p is his belly. mode goes rest -> held -> fly -> catch -> jet -> drop -> rest.
// Careful: every screen change calls reset(); anything added (flames, face, puffs, cursor class) must be undone there.
import * as THREE from 'three';
import { V, clamp, rr, pick } from './core.ts';
import { toon, FX } from './toon.ts';
import { paint } from './rules.ts';
import { flameGeometry } from './monkes.ts';
import { calm } from './comfort.ts';

const MID = 1.5,
  FAR = 3,
  UP = V(0, 1, 0),
  FRONT = V(0, 0, 1);
const LOUD = { play: null, move: 'air', v: V(0, -16, 0), yaw: Math.PI }; // a fast fall is the pose with the most flailing
const JET = { play: null, move: 'jet', v: V(), yaw: Math.PI },
  DROP = { play: null, move: 'air', v: V(0, -7, 0), yaw: Math.PI };

/** one puff of jetpack smoke, in hero units, see puff() */
type Puff = Record<string, any>;
let G,
  page,
  hero = null,
  fx,
  flames,
  face,
  puffs: Puff[] = [];
let grab = null,
  mouse = null,
  cursor = '';
let mode = 'rest',
  t = 0,
  out = 0,
  still = 0,
  hits = 0,
  lit = false,
  sndT = 0,
  puffT = 0,
  yellAt = -9;
const p = V(),
  v = V(),
  w = V(),
  q = new THREE.Quaternion(),
  from = V(),
  c1 = V(),
  c2 = V(),
  home = V();
// two springs that squash him, side to side and up and down
let ax = 0,
  axv = 0,
  ay = 0,
  ayv = 0;
const a = V(),
  b = V(),
  q1 = new THREE.Quaternion(),
  q2 = new THREE.Quaternion(),
  e1 = new THREE.Euler(),
  m1 = new THREE.Matrix4();

const play = (n, o?) => G.audio?.play?.(n, { own: 1, ...o });
const smooth = (k) => k * k * (3 - 2 * k);
// pixels in one unit, and half the window in units
const unit = () => (G.H / 2 / Math.tan((G.cam.fov * Math.PI) / 360) / hero.z) * hero.k;
const halfW = () => G.W / 2 / unit(),
  halfH = () => G.H / 2 / unit();
const point = (e, o) => {
  const u = unit();
  return o.set((e.clientX - G.W / 2) / u, (G.H / 2 - e.clientY) / u, 0);
};

// ---------- grab and let go ----------
// a fat line along his body
function over(e) {
  if (!hero?.g.visible || !hero.k) {
    return false;
  }
  if (mode == 'rest') {
    stand();
  }
  point(e, a).sub(p);
  b.copy(UP).applyQuaternion(q).setZ(0);
  const s = clamp(a.dot(b) / (b.lengthSq() || 1), -0.5, 0.5);
  return a.addScaledVector(b, -s).length() < (e.pointerType == 'mouse' ? 1.1 : 1.3);
}
// take over from where ui.js has him
function stand() {
  q.copy(hero.g.quaternion);
  p.copy(hero.g.position)
    .divideScalar(hero.k)
    .setZ(0)
    .add(a.set(0, MID, 0).applyQuaternion(q).setZ(0));
}
const busy = (e) => !!e.target.closest?.('button,input,a,aside');
function look(k) {
  if (k == cursor) {
    return;
  }
  cursor = k;
  page.classList.toggle('over', k == 'over');
  page.classList.toggle('grab', k == 'grab');
}
function down(e) {
  if (e.button > 0 || grab || busy(e) || !over(e)) {
    return;
  }
  page.setPointerCapture?.(e.pointerId);
  grab = {
    id: e.pointerId,
    x: e.clientX,
    y: e.clientY,
    t: performance.now(),
    held: false,
    at: V(),
    on: point(e, V()),
    c: V(),
    cv: V(),
    path: [],
  };
  track(e);
  look('grab');
  if (mode != 'rest') {
    lift();
  }
}
function track(e) {
  const now = performance.now(),
    l = grab.path;
  point(e, grab.at);
  l.push({ x: grab.at.x, y: grab.at.y, t: now });
  while (l.length > 2 && now - l[0].t > 90) {
    l.shift();
  }
}
function lift() {
  if (mode == 'rest') {
    stand();
  }
  const g = grab;
  g.held = true;
  // where he is held, along his body. He swings round that point, so by the feet he ends up upside down
  b.copy(UP).applyQuaternion(q).setZ(0).normalize();
  const h = a.copy(g.on).sub(p).dot(b),
    s = h < -0.3 ? -1 : 1;
  g.r = clamp(Math.abs(h), 0.7, 1.3);
  g.c.copy(p).addScaledVector(b, g.r * s);
  g.a = Math.atan2(p.x - g.c.x, g.c.y - p.y);
  const kick = g.at.x < g.c.x ? 5 : -5;
  g.av = s < 0 && !calm ? kick : 0;
  g.turn = s < 0 ? Math.PI : 0;
  g.yaw = clamp(hero.yaw, -0.5, 0.5);
  enter('held');
  worry(true);
  const now = performance.now();
  if (now - yellAt > 1500) {
    yellAt = now;
    play('yell', { vol: 0.6, pitch: rr(1, 1.25) });
  } else {
    play('bubble', { vol: 0.5 });
  }
  ayv += 5;
}
function move(e) {
  if (!grab) {
    mouse =
      e.pointerType == 'mouse' ? { clientX: e.clientX, clientY: e.clientY, pointerType: 'mouse', busy: busy(e) } : null;
    hover();
    return;
  }
  if (e.pointerId != grab.id) {
    return;
  }
  track(e);
  if (!grab.held && Math.hypot(e.clientX - grab.x, e.clientY - grab.y) > 7) {
    lift();
  }
}
const hover = () => look(mouse && !mouse.busy && over(mouse) ? 'over' : '');
function up(e) {
  if (!grab || e.pointerId != grab.id) {
    return;
  }
  const g = grab;
  grab = null;
  look('');
  if (!g.held) {
    if (e.type == 'pointerup') {
      poke();
    }
    return;
  }
  // the speed of the last moment. Holding still first means a drop, not a throw
  const l = g.path,
    a0 = l[0],
    a1 = l[l.length - 1],
    now = performance.now();
  v.set(0, 0, 0);
  if (e.type == 'pointerup' && now - a1.t < 80) {
    v.set(a1.x - a0.x, a1.y - a0.y, 0)
      .divideScalar(Math.max(0.016, (now - a0.t) / 1000))
      .clampLength(0, calm ? 9 : 34);
  }
  w.set(rr(-2, 2), clamp(v.x * 0.2, -4, 4), clamp(-v.x * 0.4, -10, 10));
  enter('fly');
  if (v.length() > 5) {
    play('fling');
    if (v.length() > 15) {
      play('yell', { vol: 0.5, pitch: rr(1.1, 1.4) });
    }
  }
}
function poke() {
  ayv -= 8;
  play(pick(['bubble', 'pop']), { vol: 0.6, pitch: rr(1, 1.4) });
  hero.anim.emote(pick(calm ? ['laugh', 'wave'] : ['laugh', 'wave', 'flex', 'clap', 'flip']));
}

// ---------- what he wears for it ----------
// eyes that pop out and a round mouth. Every monke has his face in the same place
function makeFace() {
  const ball = (r, x, y, z, sx = 1, sy = 1, sz = 0.5): [THREE.BufferGeometry, number, number, number] => [
      new THREE.SphereGeometry(r, 18, 12).scale(sx, sy, sz),
      x,
      y,
      z,
    ],
    L = [];
  const add = (c, [g, ...at]) => L.push([g, c, ...at]);
  for (const s of [-1, 1]) {
    add('#ffffff', ball(0.28, s * 0.27, 2.19, 0.74, 0.95, 1.14, 0.7));
    add('#1c1230', ball(0.085, s * 0.25, 2.16, 0.91));
    add('#ffffff', ball(0.03, s * 0.25 + 0.03, 2.2, 0.95));
  }
  add('#4a0f2c', ball(0.27, 0, 1.66, 0.7, 1.08, 1, 0.8));
  add('#ff6f91', ball(0.15, 0, 1.53, 0.85, 1.1, 0.65, 0.6));
  const g = paint(L),
    m = new THREE.Mesh(g.geo, toon());
  m.add(new THREE.Mesh(g.ink, G.assets.INK));
  return m;
}
function worry(on) {
  if (face) {
    face.visible = on;
  }
  if (!on) {
    return;
  }
  const r = hero.rig.rest.head;
  face ||= makeFace();
  face.visible = true;
  hero.rig.bones.head.add(face);
  face.position.set(-r.x, -r.y, -r.z);
}
function light(on) {
  lit = on;
  if (flames) {
    flames.visible = on;
  }
  if (!on) {
    return;
  }
  flames ||= new THREE.InstancedMesh(
    flameGeometry(),
    new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, depthWrite: false, transparent: true }),
    2,
  );
  flames.frustumCulled = false;
  flames.renderOrder = 3;
  flames.visible = true;
  hero.rig.bones.chest.add(flames);
  flicker();
}
function flicker() {
  const r = hero.rig.rest.chest;
  for (let i = 0; i < 2; i++) {
    flames.setMatrixAt(
      i,
      m1.makeScale(1.35, calm ? 1.2 : rr(1, 1.9), 1.35).setPosition((i - 0.5) * 0.56, 0.64 - r.y, -0.62 - r.z),
    );
  }
  flames.instanceMatrix.needsUpdate = true;
}
function puff(x, y, n, size, o: { vx?: number; vy?: number; life?: number; heat?: number } = {}) {
  if (calm) {
    n = Math.ceil(n / 3);
  }
  for (let i = 0; i < n && puffs.length < 70; i++) {
    puffs.push({
      x,
      y,
      vx: rr(-2, 2) + (o.vx || 0),
      vy: rr(-0.6, 1.6) + (o.vy || 0),
      p: V(),
      sz: size * rr(0.7, 1.2),
      s0: size,
      rot: rr(0, 6.28),
      seed: i % 4,
      age: 0,
      life: o.life || rr(0.4, 0.7),
      h0: o.heat || 0,
      heat: o.heat || 0,
      cl: '#ffffff',
      cd: '#b9a5e8',
      op: 0.6,
      ink: 0.7,
    });
  }
}
// puffs live a little behind him, drawn bigger so they look as near
function smoke(dt) {
  if (!puffs.length) {
    if (fx) {
      fx.m.visible = false;
    }
    return;
  }
  if (!fx) {
    fx = FX(70);
    G.cam.add(fx.m);
  }
  const s = (hero.k * FAR) / hero.z,
    L = [];
  for (const o of puffs) {
    o.age += dt / o.life;
    if (o.age >= 1) {
      continue;
    }
    const f = Math.exp(-dt * 3);
    o.x += o.vx * dt;
    o.y += o.vy * dt;
    o.vx *= f;
    o.vy *= f;
    o.r = (o.r || o.sz) + dt * o.s0 * 1.1;
    o.p.set(o.x * s, o.y * s, -FAR);
    o.sz = o.r * s;
    o.heat = o.h0 * (1 - o.age);
    L.push(o);
  }
  puffs = L;
  fx.m.visible = L.length > 0;
  fx.write(L, { position: EYE });
}
const EYE = V();

// ---------- the flight ----------
function enter(m) {
  mode = m;
  t = out = still = 0;
  if (m == 'held' || m == 'fly') {
    hits = 0;
    light(false);
  }
}
function held(dt) {
  const g = grab,
    k = Math.exp(-dt * 16);
  a.subVectors(g.at, g.c)
    .multiplyScalar(190 * dt)
    .add(g.cv)
    .multiplyScalar(k);
  const gx = clamp((a.x - g.cv.x) / dt, -160, 160),
    gy = clamp((a.y - g.cv.y) / dt, -160, 160);
  g.cv.copy(a);
  g.c.addScaledVector(a, dt);
  // a pendulum, shaken by the hand
  const s = Math.sin(g.a),
    c = Math.cos(g.a);
  g.av += ((-(30 + gy) * s - gx * c) / (calm ? 3 : 1.5)) * dt;
  g.av = clamp(g.av * Math.exp(-dt * (calm ? 6 : 2.2)), -14, 14);
  g.a += g.av * dt;
  p.set(g.c.x + Math.sin(g.a) * g.r, g.c.y - Math.cos(g.a) * g.r, 0);
  q1.setFromAxisAngle(FRONT, g.a + g.turn).multiply(
    q2.setFromAxisAngle(UP, g.yaw + (calm ? 0 : Math.sin(t * 5) * 0.35)),
  );
  q.slerp(q1, 1 - Math.exp(-dt * 22));
  ay += (clamp(g.cv.length() * 0.012, 0, 0.25) - ay) * (1 - Math.exp(-dt * 12));
}
function bump(x, y, speed) {
  if (x) {
    axv -= Math.min(11, speed * 0.55);
  } else {
    ayv -= Math.min(11, speed * 0.55);
  }
  if (speed < 3) {
    return;
  }
  puff(p.x + x, p.y + y, 5, 0.42, { vx: -x * 3, vy: -y * 2 });
  play(hits++ ? 'land' : 'hit', { vol: clamp(speed / 26, 0.2, 0.7) });
}
function fly(dt) {
  v.y -= 26 * dt;
  p.addScaledVector(v, dt);
  const s = w.length();
  if (s > 0.01) {
    q.premultiply(q1.setFromAxisAngle(a.copy(w).divideScalar(s), calm ? 0 : s * dt));
  }
  const W = halfW(),
    H = halfH(),
    side = Math.max(0.2, W - 1.05),
    top = home.y - 0.45;
  // on a phone the buttons fill the lower half, so he bounces on top of them. Let go below that he falls behind them
  const low = G.W < G.H && p.y - v.y * dt >= top ? top : 1.05 - H;
  // a really hard throw goes straight out of the window
  if (Math.abs(p.x) > side && p.x * v.x > 0 && Math.abs(p.x) < W + 0.6 && (hits || Math.abs(v.x) < 21)) {
    const d = Math.sign(p.x);
    bump(d, 0, Math.abs(v.x));
    p.x = d * side;
    v.x *= -0.7;
    w.z *= -0.8;
  }
  if (p.y < low && Math.abs(p.x) < W + 0.6) {
    p.y = low;
    if (v.y < -2.5) {
      bump(0, -1, -v.y);
      v.y *= -0.55;
      v.x *= 0.8;
      w.z = -v.x * 0.9;
      w.x *= 0.6;
    } else {
      v.y = 0;
    }
  }
  if (p.y == low) {
    v.x *= Math.exp(-dt * 3);
    w.multiplyScalar(Math.exp(-dt * 4));
    if (!v.y) {
      still += dt;
    }
  }
  if (Math.abs(p.x) > W + 1.5 || p.y < -H - 2 || p.y > H + 3) {
    out += dt;
  }
  if (still > 0.25 || out > 0.3 || t > (calm ? 0.7 : 1.7)) {
    // out of sight he needs no time to catch himself, and comes back in at the edge
    if (out) {
      p.set(clamp(p.x, -W - 2, W + 2), clamp(p.y, -H * 0.2, H + 2), 0);
      q.identity();
      light(true);
      leave(1);
    } else {
      enter('catch');
    }
  }
}
const upright = (lean, yaw, k) => q.slerp(q1.setFromAxisAngle(FRONT, lean).multiply(q2.setFromAxisAngle(UP, yaw)), k);
function caught(dt) {
  // the jetpack coughs once, then lights
  v.multiplyScalar(Math.exp(-dt * 7));
  v.y += 3 * dt;
  p.addScaledVector(v, dt);
  upright(0, 0, 1 - Math.exp(-dt * 9));
  const on = calm ? t > 0.2 : (t > 0.12 && t < 0.2) || t > 0.36;
  if (on != lit) {
    light(on);
    if (on) {
      nozzle();
      puff(a.x, a.y, 6, 0.4, { vy: -3, heat: 1.2 });
      ayv += t > 0.3 ? 6 : 2;
      play(t > 0.3 || calm ? 'fling' : 'pop', { vol: 0.5 });
    }
  }
  if (t > 0.5) {
    leave(0);
  }
}
function leave(quick) {
  worry(false);
  const W = halfW(),
    H = halfH(),
    far = Math.hypot(p.x - home.x, p.y - home.y),
    s = Math.sign(p.x - home.x) || 1;
  enter('jet');
  from.copy(p);
  v.set(0, 0, 0);
  hurry = quick;
  trip = clamp(0.9 + far * 0.1, 1.1, 2.1);
  // up first, past his place, and down onto it from above
  const high = G.W < G.H ? 2 : 4;
  c1.set(p.x + s * (calm ? 0 : 1.5), Math.min(p.y + high, H + 1), 0);
  c2.set(clamp(home.x - (calm ? 0 : s * 3.5), -W, W), Math.min(home.y + high + 0.5, H + 0.5), 0);
  loop = !calm && Math.abs(p.x - home.x) > 5 ? -s : 0;
}
let trip = 1,
  loop = 0,
  hurry = 0,
  turn = 0;
function route(k, o) {
  const j = 1 - k,
    y = home.y + 1.1;
  o.set(
    j * j * j * from.x + 3 * j * j * k * c1.x + 3 * j * k * k * c2.x + k * k * k * home.x,
    j * j * j * from.y + 3 * j * j * k * c1.y + 3 * j * k * k * c2.y + k * k * k * y,
    0,
  );
  if (!calm) {
    o.x += Math.sin(t * 9) * 0.16 * Math.sin(k * Math.PI);
  }
  return o;
}
// the jetpack's nozzles, in units
const nozzle = () => a.set(0, -0.75, -0.6).applyQuaternion(q).add(p);
function jet(dt) {
  const k = Math.min(1, t / trip),
    go = (x) => route(hurry ? 1 - (1 - x) ** 2 : smooth(x), b);
  go(Math.max(0, k - dt / trip));
  v.copy(b).negate();
  v.add(go(k)).divideScalar(dt);
  p.copy(b);
  // one loop on the long way, downwards, as the name and the logo are above
  turn = -loop * smooth(clamp((k - 0.28) / 0.42, 0, 1)) * Math.PI * 2;
  p.x -= Math.sin(turn) * 1.5;
  p.y -= (1 - Math.cos(turn)) * 1.5;
  const end = smooth(clamp((k - 0.7) / 0.3, 0, 1));
  upright(
    turn + clamp(-v.x * 0.06, -0.75, 0.75) * (1 - end * 0.7),
    clamp(v.x * 0.14, -1.1, 1.1) * (1 - end) + hero.yaw * end,
    1 - Math.exp(-dt * 16),
  );
  flicker();
  if ((sndT -= dt) <= 0) {
    sndT = 0.14;
    play('jet', { vol: 0.3, pitch: 0.9 + k * 0.3 });
  }
  if ((puffT -= dt) <= 0) {
    puffT = calm ? 0.16 : 0.035;
    nozzle();
    b.copy(UP).applyQuaternion(q);
    puff(a.x, a.y, 1, 0.5, { vx: -b.x * 4, vy: -b.y * 4, heat: 0.75, life: 0.8 });
  }
  if (k < 1) {
    return;
  }
  light(false);
  puff(a.x, a.y, 2, 0.3);
  v.set(0, 0, 0);
  enter('drop');
}
function drop(dt) {
  v.y -= 30 * dt;
  p.x += (home.x - p.x) * (1 - Math.exp(-dt * 20));
  p.y += v.y * dt;
  // exactly how ui.js draws him at the start of his idle
  hero.t = -1.208;
  upright(calm ? 0 : -0.029, hero.yaw - (calm ? 0 : 0.112), 1 - Math.exp(-dt * 16));
  if (p.y > home.y) {
    return;
  }
  p.copy(home);
  ayv -= 9;
  for (const s of [-1, 1]) {
    puff(p.x + s * 0.6, p.y - MID + 0.15, 3, 0.36, { vx: s * 3.5 });
  }
  play('land', { vol: 0.6 });
  enter('rest');
}
const STEP = { held, fly, catch: caught, jet, drop };

// Called for every home page frame, after ui.js worked out x y z k and yaw. True when he is not standing in his place
export function tossed(h, raw) {
  hero = h;
  const springs = Math.abs(ax) + Math.abs(ay) + Math.abs(axv) + Math.abs(ayv) > 0.002;
  if (grab && !grab.held && performance.now() - grab.t > 350) {
    lift();
  }
  if (puffs.length || fx?.m.visible) {
    smoke(raw);
  }
  if (mode == 'rest' && !springs) {
    if (mouse && !grab) {
      hover();
    }
    return false;
  }
  home.set(h.x / h.k, h.y / h.k + MID, 0);
  const n = Math.max(1, Math.ceil(raw / 0.0125)),
    dt = raw / n;
  for (let i = 0; i < n; i++) {
    t += dt;
    STEP[mode]?.(dt);
    ayv += (-ay * 260 - ayv * 13) * dt;
    ay = clamp(ay + ayv * dt, -0.45, 0.5);
    axv += (-ax * 260 - axv * 13) * dt;
    ax = clamp(ax + axv * dt, -0.45, 0.5);
  }
  if (!springs && mode == 'rest') {
    ax = ay = axv = ayv = 0;
  }
  // squash along the window, whichever way up he is
  const s = calm ? 0.3 : 1,
    of = (x, y) => (1 + ax * s * (1.5 * x * x - 0.5)) * (1 + ay * s * (1.5 * y * y - 0.5));
  const r = m1.makeRotationFromQuaternion(mode == 'rest' ? h.g.quaternion : q).elements;
  h.g.scale.set(of(r[0], r[1]), of(r[4], r[5]), of(r[8], r[9])).multiplyScalar(h.k);
  if (mode == 'rest') {
    return false;
  }
  h.g.quaternion.copy(q);
  h.g.position
    .copy(a.set(0, -MID, 0).multiply(h.g.scale).applyQuaternion(q))
    .addScaledVector(p, h.k)
    .setZ(a.z - h.z);
  if (mode == 'jet') {
    // forwards for him, so he leans into it
    JET.v.copy(v).applyAxisAngle(UP, -e1.setFromQuaternion(q, 'YXZ').y);
    h.tick(raw, JET);
  } else {
    h.tick(raw, { drop: DROP, catch: CAUGHT }[mode] || LOUD);
  }
  if (mouse && !grab) {
    hover();
  }
  return true;
}
const CAUGHT = { ...DROP, v: V(0, -2, 0) };

// back on his spot at once
function reset() {
  grab = null;
  mouse = null;
  look('');
  mode = 'rest';
  ax = ay = axv = ayv = 0;
  puffs.length = 0;
  if (fx) {
    fx.m.visible = false;
  }
  if (face) {
    face.visible = false;
  }
  light(false);
  if (hero?.k) {
    hero.g.scale.setScalar(hero.k);
  }
}
// once, with the home page element that gets the pointer
export function init(g, el) {
  G = g;
  page = el;
  page.addEventListener('pointerdown', down);
  page.addEventListener('pointermove', move);
  page.addEventListener('pointerleave', () => {
    if (!grab) {
      mouse = null;
      look('');
    }
  });
  for (const k of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    page.addEventListener(k, up);
  }
  // alt tab in the middle of a drag: let go
  addEventListener('blur', () => {
    if (grab) {
      up({ type: 'blur', pointerId: grab.id });
    }
  });
  G.on('screen', reset);
  // for the tests: what he does and where he is, in pixels
  G.hero = () => {
    if (mode == 'rest' && hero) {
      stand();
    }
    return {
      mode,
      lit,
      hits,
      puffs: puffs.length,
      worried: !!face?.visible,
      x: G.W / 2 + p.x * unit(),
      y: G.H / 2 - p.y * unit(),
    };
  };
}
