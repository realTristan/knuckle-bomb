// The secret of a run. An odd radio; use it and three dead lamps wake: shoot them on. Then three things nobody should
// have lost are hidden about: walk to them. Then the radio plays the lamps in an order, shoot them so. After that
// everybody has a special weapon that hits zombies much harder, until the game ends. The host checks every step and
// says the whole state (zsec), so anybody can go on as the host. Use on the radio always answers: it says the step
// again and shows where to go next.
// Called by zombies.ts: init, update, start (first wave), onBreak, clear, reset, snapshot, restore; shop's hands() asks
// prompt() and use(); weapons ask boost(). State: S (step), seen (last said), at (places), view (models).
// The radio, lamps and things stand at places every page works out the same way (layout, after the shop has placed itself).
// Careful: S is replaced by every 'zsec'; compare with `seen`, not with S. clear() must reset all timers.
import * as THREE from 'three';
import { V, arr, rng, WEAPONS } from '../core.ts';
import { Batch, mats } from '../world/build.ts';
import * as shop from './shop.ts';

const PRIZES = ['lightning', 'laser', 'railgun', 'fireworks'],
  COLS = ['#ff4d5e', '#4be1ff', '#ffcb1f'];
const BOOST = 2.5,
  REACH = 2.6,
  TAKE = 1.8,
  LAMP_Y = 2.9,
  LAMP_HIT = 1.05,
  TONES = [0.75, 1, 1.35];
const PULSE = 5,
  CALL = 14; // seconds the way is shown, and how near a hidden thing calls
const TIPS = { 1: 'Shoot the lamps', 2: 'Find three things', 3: 'Shoot them in order' },
  WORDS = { 1: 'Lamps', 2: 'Find', 3: 'Order' };
let G,
  api,
  group = null,
  map = null,
  at = null,
  view = null;
let S = null,
  seen = null,
  lastHit = [-9, -9, -9],
  playT = -99,
  saidT = -99,
  callT = 0,
  calledN = 0,
  flash = -1,
  flashT = -99;
let pulseT = -99,
  hopT = -99,
  bad = -1,
  badT = -99,
  wobble = [-9, -9, -9],
  calls = [0, 0, 0],
  row = null;
const A = V(),
  B = V();

// n: 0 nothing yet, 1 lamps, 2 things, 3 the order, 4 done. i: which lamps or things, j: how far in the order
const prize = () => PRIZES[S.s % PRIZES.length];
/** How much harder weapon w hits (the prize of the secret). */
export const boost = (w) => (S?.n == 4 && w === prize() ? BOOST : 1);

// ---------- the host ----------
// e: 1 a step, 2 wrong lamp, 3 a new one, 4 somebody asks the radio
function say(e, more?) {
  G.send('zsec', { s: S.s, n: S.n, i: S.i, j: S.j, l: S.l.slice(), e, ...more });
}
/** Host: a new secret for this run. */
export function start() {
  if (!api.rules()) {
    return;
  }
  const s = (Math.random() * 1e6) | 0,
    r = rng(s + 1),
    l = [];
  while (l.length < 4) {
    const c = (r() * 3) | 0;
    if (c != l[l.length - 1]) {
      l.push(c);
    }
  }
  S = { s, n: 0, i: 0, j: 0, l };
  say(3);
}
function onUse(d, from) {
  const p = G.players.get(d.id);
  if (api.on() && from !== G.me && p && p.owner === from) {
    used(p);
  }
}
function used(p) {
  if (!S || !at || !api.rules() || !api.standing(p) || Math.hypot(p.p.x - at.radio.x, p.p.z - at.radio.z) > REACH + 2) {
    return;
  }
  if (S.n == 0) {
    S.n = 1;
    say(1);
  } else {
    say(4);
  }
}
// which lamp a shot goes through, with nothing in the way, or -1
function lampHit(d) {
  A.fromArray(d.o);
  B.fromArray(d.d).normalize();
  for (let k = 0; k < 3; k++) {
    const q = at.lamps[k],
      x = q.x - A.x,
      y = q.y + LAMP_Y - A.y,
      z = q.z - A.z,
      t = x * B.x + y * B.y + z * B.z;
    if (t < 0 || t > 60 || Math.hypot(x - B.x * t, y - B.y * t, z - B.z * t) > LAMP_HIT) {
      continue;
    }
    if (t <= 1.4 || !G.world.ray(A, B, t - 1.2)) {
      return k;
    }
  }
  return -1;
}
function onShot(d) {
  // only people: a computer friend that shoots at a zombie must not undo the order
  if (!api.on() || !S || !at || G.players.get(d.id)?.bot || !Array.isArray(d.o) || !Array.isArray(d.d)) {
    return;
  }
  const k = lampHit(d);
  if (k < 0) {
    return;
  }
  // a lamp that has nothing to tell just now still clanks and swings, on every page
  if (S.n != 3 && !(S.n == 1 && !(S.i & (1 << k)))) {
    if (G.time - wobble[k] < 0.4 && G.time >= wobble[k]) {
      return;
    }
    wobble[k] = G.time;
    const q = at.lamps[k];
    G.audio?.play?.('zombie_tin', { p: q, pitch: TONES[k] });
    G.fx?.confetti?.(V(q.x, q.y + LAMP_Y, q.z), 4);
    return;
  }
  if (!api.rules()) {
    return;
  }
  // a hose of bullets is one hit
  const was = lastHit[k];
  lastHit[k] = G.time;
  if (G.time - was < 0.7 && G.time >= was) {
    return;
  }
  if (S.n == 1) {
    S.i |= 1 << k;
    if (S.i == 7) {
      S.n = 2;
      S.i = 0;
    }
    say(1);
  } else if (S.l[S.j] == k) {
    if (++S.j >= S.l.length) {
      S.n = 4;
      S.j = 0;
    }
    say(1);
  } else {
    S.j = 0;
    say(2, { i: k });
  }
}
function gather() {
  for (let k = 0; k < 3; k++) {
    if (S.i & (1 << k)) {
      continue;
    }
    const q = at.things[k];
    for (const p of G.players.values()) {
      if (
        p.dummy ||
        p.bot ||
        !api.standing(p) ||
        Math.hypot(p.p.x - q.x, p.p.z - q.z) > TAKE ||
        Math.abs(p.p.y - q.y) > 2
      ) {
        continue;
      }
      S.i |= 1 << k;
      if (S.i == 7) {
        S.n = 3;
        S.i = 0;
        S.j = 0;
      }
      return say(1);
    }
  }
}

// ---------- everybody ----------
function onSec(d, from) {
  if (!api.on() || !api.fromHost(from) || !Array.isArray(d.l)) {
    return;
  }
  // the host changes S before it says so: compare with what was said last
  const was = seen && seen.s == d.s ? seen : null;
  S = { s: d.s, n: d.n, i: d.i, j: d.j, l: d.l.slice(0, 4) };
  seen = { ...S };
  if (d.e == 3 || !at) {
    return;
  }
  if (d.e == 4) {
    return answer();
  }
  const step = was ? S.n - was.n : 1;
  if (d.e == 2) {
    return wrong(S.i % 3);
  }
  if (S.n == 4 && step > 0) {
    return win();
  }
  if (step > 0 && TIPS[S.n]) {
    G.ui?.toast?.(TIPS[S.n], '#ffcb1f');
  }
  // one more lamp or thing than before
  if (was && S.n < 3 && S.i & ~was.i) {
    found(Math.log2(S.i & ~was.i) | 0, S.n);
  }
  if (S.n == 3 && S.j > 0) {
    return note(S.l[S.j - 1]);
  }
  // a new step shows where it is, and the radio plays the order from the start
  if (step > 0) {
    pulseT = hopT = G.time;
  }
  if (S.n == 3) {
    playT = G.time + 1.2;
  }
  G.audio?.play?.('zombie_radio', { p: at.radio });
}
// how far the step is
const done = () => (S.n == 3 ? [S.j, S.l.length] : [(S.i & 1) + ((S.i >> 1) & 1) + ((S.i >> 2) & 1), 3]);
// the radio was asked: the step again, and the way
function answer() {
  hopT = G.time;
  G.audio?.play?.('zombie_radio', { p: at.radio });
  G.fx?.ring?.(V(at.radio.x, at.radio.y + 1.3, at.radio.z), 4, 0.6, '#8dff3c', 0);
  if (S.n == 4) {
    G.audio?.play?.('zombie_secret', { own: true, vol: 0.6 });
    G.fx?.confetti?.(V(at.radio.x, at.radio.y + 2, at.radio.z), 30);
    for (const p of api.people()) {
      arm(p);
    }
    return;
  }
  const [j, of] = done();
  G.ui?.toast?.(`${TIPS[S.n]} ${j}/${of}`, '#ffcb1f');
  pulseT = G.time;
  if (S.n == 3) {
    playT = G.time + 0.6;
  }
}
function wrong(k) {
  bad = k;
  badT = G.time + 1.2;
  playT = G.time + 1.8;
  G.ui?.toast?.('Wrong lamp. Start over', '#ff8fb8');
  G.audio?.play?.('zombie_radio', { p: at.radio, pitch: 0.6 });
  G.audio?.ui?.('error');
  const q = at.lamps[k];
  G.fx?.ring?.(V(q.x, q.y + LAMP_Y, q.z), 3, 0.5, '#ff2a3c', 0);
  if (!row) {
    return;
  }
  row.classList.remove('bad');
  void row.offsetWidth;
  row.classList.add('bad');
}
function found(k, n) {
  const q = (n == 1 ? at.lamps : at.things)[k];
  if (!q) {
    return;
  }
  G.audio?.play?.('zombie_note', { own: true, pitch: 0.8 + k * 0.25 });
  G.fx?.ring?.(V(q.x, q.y + (n == 1 ? LAMP_Y : 0.5), q.z), 3, 0.45, '#ffcb1f', 0);
  G.fx?.confetti?.(V(q.x, q.y + 1, q.z), 14);
}
// one right: that lamp answers, so the progress can be seen
function note(k) {
  const q = at.lamps[k];
  flash = k;
  flashT = G.time + 0.6;
  G.audio?.play?.('zombie_note', { own: true, pitch: TONES[k] });
  G.fx?.ring?.(V(q.x, q.y + LAMP_Y, q.z), 2.5, 0.4, COLS[k], 0);
  G.fx?.confetti?.(V(q.x, q.y + LAMP_Y, q.z), 10);
}
function arm(p) {
  const w = prize();
  if (G.mine(p) && !p.load.includes(w)) {
    const had = [...p.load];
    G.weapons?.give?.(p, w);
    // a full load gives one up for it: which one is said
    const lost = p.id === G.me && had.find((k) => !p.load.includes(k));
    if (lost) {
      G.ui?.toast?.(`${WEAPONS[w].n} for your ${WEAPONS[lost].n}`, '#ffcb1f');
    }
  }
}
function win() {
  G.assets?.want?.(prize());
  G.audio?.play?.('zombie_secret', { own: true });
  G.zombies.say(WEAPONS[prize()].n, 'Secret found');
  G.fx?.confetti?.(V(at.radio.x, at.radio.y + 2, at.radio.z), 80);
  G.fx?.shake?.(0.5);
  for (const p of api.people()) {
    arm(p);
  }
}
// whoever lost it to a crate or came later gets it back at the break
export function onBreak() {
  if (S?.n == 4) {
    for (const p of api.people()) {
      arm(p);
    }
  }
}
const near = (me) =>
  !!S && !!at && Math.hypot(me.p.x - at.radio.x, me.p.z - at.radio.z) < REACH && Math.abs(me.p.y - at.radio.y) < 2.5;
// what use would do here, for the hint and the touch button
const PROMPTS = ['Radio', 'Show me', 'Show me', 'Play again', 'Play', 'Take it'].map((text) => ({ key: 'E', text, mid: true }));
/** The key hint at the radio, or null. */
export const prompt = (me) => (near(me) ? PROMPTS[S.n == 4 && !me.load.includes(prize()) ? 5 : S.n] : null);
/** The own player uses the radio. */
export function use(p) {
  // a hop and a click at once, whatever the host says a moment later
  hopT = G.time;
  G.audio?.ui?.('press');
  if (G.isHost) {
    return used(p);
  }
  G.net?.broadcast('zuse', { id: p.id });
}

// ---------- places ----------
function layout() {
  const m = G.world.map,
    own = m.secret,
    all = shop.taken(),
    h = api.hold();
  const given = Array.isArray(own) ? { radio: own[0], lamps: own.slice(1, 4), things: own.slice(4, 7) } : own || {};
  const r = rng(S.s);
  const find = (q, r0, r1, like) => {
    const p =
      shop.spotOf(q) ||
      shop.place(all, r0, r1, like) ||
      shop.place([], 4, 40, like) ||
      Object.assign(V(h.x + r() * 8 - 4, h.y, h.z + r() * 8 - 4), { yaw: 0 });
    all.push(p);
    return p;
  };
  const any = () => r() * 10;
  // tucked in: something close by on as many sides as can be
  const dir = V(),
    eye = V();
  const snug = (v) =>
    [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ].reduce((s, [x, z]) => s + (G.world.ray(eye.set(v.x, v.y + 0.5, v.z), dir.set(x, 0, z), 3.5) ? 4 : 0), 0) +
    r() * 6;
  at = {
    radio: find(given.radio, 9, 24, any),
    lamps: [0, 1, 2].map((k) => find(given.lamps?.[k], 10, 30, any)),
    things: [0, 1, 2].map((k) => find(given.things?.[k], 14, 44, snug)),
  };
}

// ---------- looks ----------
const mesh = (b, cast = true) => b.mesh(mats.decor, cast);
function build() {
  const o = new THREE.Group();
  // the radio: a fat wooden box on a stump, one big glowing eye
  const radio = new THREE.Group(),
    b = new Batch();
  b.cyl('#6b4a2e', 0.5, 0.62, 0.8, 0, 0.4, 0, 0.06, 10);
  b.box('#c6823c', 1.15, 0.78, 0.55, 0, 1.2, 0, 0.07);
  b.box('#8a5a32', 1.23, 0.12, 0.62, 0, 1.63, 0, 0.04);
  for (let i = 0; i < 5; i++) {
    b.box('#241a38', 0.42, 0.06, 0.06, -0.28, 0.98 + i * 0.11, 0.28, 0);
  }
  b.cyl('#fff6e6', 0.2, 0.2, 0.06, 0.28, 1.36, 0.28, 0.035, 14, [Math.PI / 2, 0, 0]);
  b.ball('#ee2f78', 0.08, 0.16, 0.98, 0.3, 0.025);
  b.ball('#4be1ff', 0.08, 0.42, 0.98, 0.3, 0.025);
  b.beam('#8d93a8', 0.035, [0.4, 1.68, 0], [0.85, 2.5, 0], 0.02, 6);
  b.ball('#ee2f78', 0.1, 0.86, 2.54, 0, 0.03);
  radio.add(mesh(b));
  const dial = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), new THREE.MeshBasicMaterial({ color: '#8dff3c' }));
  dial.position.set(0.28, 1.36, 0.34);
  radio.add(dial);
  radio.position.copy(at.radio);
  radio.rotation.y = at.radio.yaw + Math.PI;
  o.add(radio);
  // see through light: halos, beams and the shine of what is near
  const glows = [];
  const light = (geo, color, opacity) => {
    const m = new THREE.Mesh(
      geo,
      new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        opacity,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        fog: false,
        side: THREE.DoubleSide,
      }),
    );
    glows.push(m.material);
    o.add(m);
    return m;
  };
  // the order on top of the radio, one bead for each shot
  const pips = S.l.map((c, i) => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), new THREE.MeshBasicMaterial({ color: COLS[c] }));
    m.position.set((i - 1.5) * 0.3, 2.05, 0.1);
    radio.add(m);
    return m;
  });
  // three lamps, each its own colour
  const bulbGeo = new THREE.SphereGeometry(0.55, 16, 12);
  const lamps = at.lamps.map((q) => {
    const g = new THREE.Group(),
      p = new Batch();
    p.cyl('#4a3c6e', 0.3, 0.42, 0.25, 0, 0.12, 0, 0.05, 10);
    p.beam('#6d6a80', 0.09, [0, 0.2, 0], [0, LAMP_Y - 0.4, 0], 0.04, 7);
    p.cyl('#8d93a8', 0.22, 0.3, 0.18, 0, LAMP_Y - 0.36, 0, 0.04, 10);
    p.cyl('#8d93a8', 0.06, 0.24, 0.18, 0, LAMP_Y + 0.42, 0, 0.035, 10);
    const bulb = new THREE.Mesh(bulbGeo, new THREE.MeshBasicMaterial({ color: '#453a5c' }));
    bulb.position.y = LAMP_Y;
    g.add(mesh(p), bulb);
    g.position.copy(q);
    o.add(g);
    const halo = light(new THREE.SphereGeometry(1, 16, 12), '#ffffff', 0.35);
    halo.position.set(q.x, q.y + LAMP_Y, q.z);
    return { g, bulb, halo };
  });
  // a golden idol, a rubber duck, an old boot
  const things = at.things.map((q, k) => {
    const p = new Batch();
    if (k == 0) {
      p.cyl('#ffc93c', 0.14, 0.22, 0.34, 0, 0.2, 0, 0.04, 10);
      p.ball('#ffc93c', 0.22, 0, 0.55, 0, 0.04);
      for (const x of [-0.22, 0.22]) {
        p.ball('#ffc93c', 0.1, x, 0.6, 0, 0.03);
      }
      for (const x of [-0.08, 0.08]) {
        p.ball('#241a38', 0.035, x, 0.58, 0.2, 0);
      }
    } else if (k == 1) {
      p.thing('extra_duck', 0, 0, 0, 0, 0.75);
    } else {
      p.box('#7a5232', 0.3, 0.52, 0.32, 0, 0.42, -0.08, 0.05);
      p.box('#7a5232', 0.34, 0.24, 0.6, 0, 0.16, 0.08, 0.05);
      p.box('#241a38', 0.38, 0.08, 0.66, 0, 0.04, 0.09, 0.025);
      p.box('#fff6e6', 0.34, 0.07, 0.36, 0, 0.66, -0.08, 0.02);
    }
    const g = mesh(p);
    g.position.copy(q);
    g.scale.setScalar(1.5);
    o.add(g);
    return g;
  });
  const halos = at.things.map((q) => {
    const m = light(new THREE.SphereGeometry(1, 14, 10), '#ffe23d', 0.22);
    m.position.set(q.x, q.y + 0.6, q.z);
    return m;
  });
  const beams = [0, 1, 2].map(() =>
    light(new THREE.CylinderGeometry(0.45, 0.7, 40, 12, 1, true).translate(0, 20, 0), '#fff3a0', 0.5),
  );
  return { o, radio, dial, lamps, things, bulbGeo, pips, glows, halos, beams };
}
function unbuild() {
  if (!view) {
    return;
  }
  view.o.removeFromParent();
  view.o.traverse((c) => c.geometry?.userData.thing || c.geometry?.dispose());
  for (const m of [view.dial, ...view.lamps.map((l) => l.bulb), ...view.pips]) {
    m.material.dispose();
  }
  for (const m of view.glows) {
    m.dispose();
  }
  view = null;
}
// where the step wants somebody to go
function targets() {
  if (S.n == 1) {
    return [0, 1, 2].filter((k) => !(S.i & (1 << k))).map((k) => ({ q: at.lamps[k], c: COLS[k] }));
  }
  if (S.n != 2) {
    return [];
  }
  const from = (q) => q.distanceTo(at.radio);
  const q = at.things.filter((_, k) => !(S.i & (1 << k))).sort((a, b) => from(a) - from(b))[0];
  return q ? [{ q, c: '#fff3a0' }] : [];
}

// the bead of the order that is next beats
function pipSize(i, t) {
  if (i < S.j) {
    return 1.7;
  }
  return i == S.j ? 1.1 + Math.sin(t * 8) * 0.3 : 0.85;
}

// the colour of lamp k this frame
function lampColour(miss, on, k, t) {
  if (miss) {
    return Math.sin(t * 30) > 0 ? '#ff2a3c' : '#ffffff';
  }
  if (on) {
    return COLS[k];
  }
  return S.n == 1 && Math.sin(t * 9 + k * 2) > 0.6 ? '#b8a8e0' : '#453a5c';
}
function animate() {
  const t = performance.now() / 1000,
    raw = G.raw || 0,
    me = G.self();
  // the radio plays the order: one lamp after the other, again and again
  let blink = -1;
  if (S.n == 3) {
    if (G.time - playT > 9) {
      playT = G.time + 1;
    }
    const k = Math.floor((G.time - playT) / 0.75);
    if (k >= 0 && k < S.l.length && (G.time - playT) % 0.75 < 0.5) {
      blink = S.l[k];
      if (saidT != playT + k * 0.75) {
        saidT = playT + k * 0.75;
        G.audio?.play?.('zombie_note', { p: at.radio, pitch: TONES[blink] });
      }
    }
  }
  if (G.time < flashT) {
    blink = flash;
  }
  // an odd radio calls now and then, until somebody looks into it
  else if (S.n == 0 && G.time > callT && calledN < 2) {
    callT = G.time + 9;
    calledN++;
    G.audio?.play?.('zombie_radio', { p: at.radio, vol: 0.45 });
  }
  view.lamps.forEach(({ g, bulb, halo }, k) => {
    const miss = G.time < badT && bad == k;
    const on = S.n == 4 || S.n == 2 || (S.n == 1 && S.i & (1 << k)) || blink == k || miss;
    const c = lampColour(miss, on, k, t);
    if (bulb._c != c) {
      bulb._c = c;
      bulb.material.color.set(c);
      halo.material.color.set(c);
    }
    bulb.scale.setScalar(blink == k ? 1.35 : 1);
    halo.visible = !!on;
    halo.scale.setScalar((blink == k ? 1.5 : 0.85) + Math.sin(t * 6 + k) * 0.06);
    const swing = miss ? 1 : Math.max(0, 1 - (G.time - wobble[k]) / 0.7) * Number(G.time >= wobble[k]);
    g.rotation.z = swing ? Math.sin(t * 24) * 0.12 * swing : 0;
  });
  view.pips.forEach((m, i) => {
    m.visible = S.n == 3;
    m.scale.setScalar(pipSize(i, t));
  });
  view.things.forEach((g, k) => {
    const out = S.n == 2 && !(S.i & (1 << k)),
      q = at.things[k];
    const d = out && me ? Math.hypot(me.p.x - q.x, me.p.z - q.z) : 99,
      close = Math.max(0, 1 - d / CALL);
    g.visible = out;
    view.halos[k].visible = close > 0;
    view.halos[k].scale.setScalar(0.6 + close * 0.6 + Math.sin(t * 5 + k) * 0.12);
    if (!out) {
      return;
    }
    g.position.y = q.y + close * (0.15 + Math.sin(t * 4 + k) * 0.12);
    g.rotation.y = t * close * 2;
    g.rotation.z = Math.sin(t * 3 + k * 2) * 0.1 * Math.max(0, Math.sin(t * 0.8 + k));
    // soft calls, more often the nearer one is
    if (close > 0 && G.time > calls[k]) {
      calls[k] = G.time + 1.2 + (1 - close) * 2;
      G.audio?.play?.('zombie_note', { p: q, vol: 0.3, pitch: 1.5 + k * 0.2 });
    }
    if (Math.random() < raw * (0.8 + close * 8)) {
      G.fx?.spark?.({
        p: V(q.x, q.y + 0.6, q.z),
        v: V(Math.random() * 2 - 1, 2 + close * 2, Math.random() * 2 - 1),
        s: 0.35 + close * 0.2,
        c: '#fff3a0',
        life: 0.5,
        g: 0,
        line: 0.3,
      });
    }
  });
  // beams of light over what comes next, and sparks that run there from the radio
  // one beam stands over the next hidden thing for as long as it is looked for. Asking the radio lights it up
  const age = G.time - pulseT,
    asked = age >= 0 && age < PULSE,
    l = asked || S.n == 2 ? targets() : [];
  view.beams.forEach((m, i) => {
    const x = l[i];
    m.visible = !!x;
    if (!x) {
      return;
    }
    m.position.copy(x.q);
    m.material.color.set(x.c);
    m.material.opacity = Math.max(
      S.n == 2 ? 0.28 + Math.sin(t * 2) * 0.05 : 0,
      asked ? 0.55 * Math.min(1, (PULSE - age) / 1.5) * (0.8 + Math.sin(t * 9) * 0.2) : 0,
    );
    if (!asked || Math.random() >= raw * 40) {
      return;
    }
    const u = (age * 0.6 + Math.random() * 0.12) % 1;
    G.fx?.spark?.({
      p: V()
        .lerpVectors(at.radio, x.q, u)
        .setY(at.radio.y + (x.q.y - at.radio.y) * u + 1.6),
      v: V(0, 1.2, 0),
      s: 0.55,
      c: x.c,
      life: 0.7,
      g: 0,
      line: 0.3,
    });
  });
  // it crackles and hops a little, more before anybody has touched it, high when asked
  const hop = G.time >= hopT ? Math.max(0, 1 - (G.time - hopT) / 0.6) : 0;
  view.radio.position.y = at.radio.y + Math.abs(Math.sin(hop * 9)) * hop * 0.45;
  view.radio.rotation.z = Math.sin(t * 23) * 0.04 * Math.max(hop * 3, Math.sin(t * (S.n ? 0.7 : 1.6)));
  view.dial.scale.setScalar(S.n == 4 ? 1.5 : 1 + Math.sin(t * 5) * 0.4);
  if (blink >= 0) {
    view.dial.material.color.set(COLS[blink]);
  } else {
    view.dial.material.color.set('#8dff3c');
  }
}

// ---------- on screen ----------
// the three things and the lamps, drawn
const art = (d) =>
  `<svg viewBox="0 0 24 24" aria-hidden="true"><g stroke="#1c1230" stroke-width="1.6" stroke-linejoin="round">${d}</g></svg>`;
const THINGS = [
  art(
    '<path d="M8 22h8l-2-8h-4z" fill="#ffc93c"/><circle cx="6.500" cy="6" r="3" fill="#ffc93c"/><circle cx="17.500" cy="6" r="3" fill="#ffc93c"/><circle cx="12" cy="9" r="6" fill="#ffc93c"/><path d="M9.500 8.500h1M13.500 8.500h1M9.500 11.500q2.500 2 5 0" fill="none"/>',
  ),
  art(
    '<path d="M3 13c2 0 4 1 6 1 0-3 0-9 6-9 4 0 5 5 3 7 3 1 3 3 2 5-2 4-13 5-16 0-1-2-1-3-1-4z" fill="#ffdf1f"/><path d="M18.500 8h4.500l-3 3.500z" fill="#ff8a1e"/><circle cx="15.500" cy="8.500" r="1" fill="#1c1230"/>',
  ),
  art(
    '<path d="M5 2h8v10c5 1 9 2 9 6v2H5z" fill="#b07a4a"/><path d="M5 20h17v2.500H5z" fill="#fff6e6"/><path d="M4.500 3h9" stroke-width="3"/><path d="M8 8h5M8 11h5" fill="none"/>',
  ),
];
const LAMP = (c) => art(`<path d="M10.500 13h3v9h-3z" fill="#8d93a8"/><circle cx="12" cy="8" r="6.500" fill="${c}"/>`);
const DOT = (c) => art(`<circle cx="12" cy="12" r="8" fill="${c}"/>`);
function buildRow() {
  const info = document.querySelector('#hud .z-info');
  if (!info) {
    return false;
  }
  // the line of the secret, under the wave
  let box = document.querySelector('#hud .z-tasks');
  if (!box) {
    box = document.createElement('div');
    box.className = 'z-tasks';
    info.after(box);
  }
  row = document.createElement('div');
  row.className = 'z-secret box';
  row.hidden = true;
  box.append(row);
  return true;
}
function draw() {
  if (!row && !buildRow()) {
    return;
  }
  const D = api.D(),
    me = G.self(),
    sig = `${S.n},${S.i},${S.j}`;
  if (row._was !== sig) {
    row._was = sig;
    row._t = G.time;
  }
  // small, without words, and only when it changed or the radio is at hand
  const show =
    !!WORDS[S.n] &&
    D.phase != 'wait' &&
    D.phase != 'over' &&
    (G.time - row._t < 5 || (!!me && !!at && me.p.distanceTo(at.radio) < 7));
  row.hidden = !show;
  if (!show) {
    return;
  }
  const [j, of] = done();
  if (row._s === sig) {
    return;
  }
  row._s = sig;
  const icons =
    S.n == 3
      ? S.l.map((c, i) => DOT(i < j ? COLS[c] : '#453a5c'))
      : [0, 1, 2].map((k) =>
          S.n == 1
            ? LAMP(S.i & (1 << k) ? COLS[k] : '#453a5c')
            : `<i class="${S.i & (1 << k) ? 'got' : ''}">${THINGS[k]}</i>`,
        );
  row.setAttribute('aria-label', `${WORDS[S.n]} ${j}/${of}`);
  row.innerHTML = icons.join('');
}
/** Every frame. */
export function update() {
  const m = G.world?.map;
  if (!S || !m || !mats.decor || !shop.spot()) {
    return;
  }
  if (map !== m) {
    unbuild();
    map = m;
    if (!at) {
      layout();
    }
    view = build();
    group.add(view.o);
  }
  group.visible = true;
  if (S.n == 2 && api.rules()) {
    gather();
  }
  animate();
  draw();
}

// ---------- late joiners ----------
/** For a late joiner or a new host. */
export function snapshot() {
  if (!S) {
    return null;
  }
  return {
    s: S.s,
    n: S.n,
    i: S.i,
    j: S.j,
    l: S.l.slice(),
    at: at ? [at.radio, ...at.lamps, ...at.things].map((q) => [...arr(q), +q.yaw.toFixed(3)]) : null,
  };
}
/** Takes over what the host had; checks every field, it comes from another machine. */
export function restore(s) {
  const int = (x, hi) => (Number.isInteger(x) && x >= 0 && x <= hi ? x : 0);
  if (!s || typeof s !== 'object' || !Array.isArray(s.l)) {
    return;
  }
  clear();
  S = { s: int(s.s, 1e6), n: int(s.n, 4), i: int(s.i, 7), j: int(s.j, 4), l: s.l.slice(0, 4).map((x) => int(x, 2)) };
  seen = { ...S };
  if (
    Array.isArray(s.at) &&
    s.at.length == 7 &&
    s.at.every((q) => Array.isArray(q) && q.length == 4 && q.every(Number.isFinite))
  ) {
    const p = s.at.map(([x, y, z, yaw]) => Object.assign(V(x, y, z), { yaw }));
    at = { radio: p[0], lamps: p.slice(1, 4), things: p.slice(4) };
  }
}

// ---------- module ----------
/** Between runs: forgets everything of the last one. */
export function clear() {
  unbuild();
  S = seen = at = map = null;
  lastHit = [-9, -9, -9];
  playT = saidT = flashT = pulseT = hopT = badT = -99;
  callT = 0;
  calledN = 0;
  wobble = [-9, -9, -9];
  calls = [0, 0, 0];
  reset();
}
/** The screen is left: hides what is on it. */
export function reset() {
  if (group) {
    group.visible = false;
  }
  if (row) {
    row.hidden = true;
  }
}
/** Once at start: takes G and listens to its messages. */
export function init(g, a) {
  G = g;
  api = a;
  group = new THREE.Group();
  group.visible = false;
  G.scene.add(group);
  G.on('zuse', onUse);
  G.on('zsec', onSec);
  G.on('shot', onShot);
}
