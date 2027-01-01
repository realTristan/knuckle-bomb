// The secret of a run. An odd radio; use it and three dead lamps wake: shoot them on. Then three things nobody should
// have lost are hidden about: walk to them. Then the radio plays the lamps in an order, shoot them so. After that
// everybody has a special weapon that hits zombies much harder, until the game ends. The host checks every step and
// says the whole state (zsec), so anybody can go on as the host.
import * as THREE from 'three';
import { V, arr, rng, WEAPONS } from '../core.js';
import { Batch, mats } from '../world/build.js';
import * as shop from './shop.js';

const PRIZES = ['lightning', 'laser', 'railgun', 'fireworks'], COLS = ['#ff4d5e', '#4be1ff', '#ffcb1f'];
const BOOST = 2.5, REACH = 2.6, TAKE = 1.8, LAMP_Y = 2.9, TONES = [.75, 1, 1.35];
const TIPS = { 1: 'Shoot the lamps', 2: 'Find three things', 3: 'Shoot them in order' };
let G, api, group = null, glow = null, map = null, at = null, view = null;
let S = null, seen = null, lastHit = [-9, -9, -9], playT = -99, saidT = -99, callT = 0, flash = -1, flashT = -99;
const A = V(), B = V();

// n: 0 nothing yet, 1 lamps, 2 things, 3 the order, 4 done. i: which lamps or things, j: how far in the order
const prize = () => PRIZES[S.s % PRIZES.length];
export const boost = w => (S?.n == 4 && w === prize() ? BOOST : 1);

// ---------- the host ----------
function say(e) { G.send('zsec', { s: S.s, n: S.n, i: S.i, j: S.j, l: S.l.slice(), e }); }
export function start() {
  if (!api.rules()) return;
  const s = Math.random() * 1e6 | 0, r = rng(s + 1), l = [];
  while (l.length < 4) { const c = r() * 3 | 0; if (c != l[l.length - 1]) l.push(c); }
  S = { s, n: 0, i: 0, j: 0, l };
  say(3);
}
function onUse(d, from) {
  const p = G.players.get(d.id);
  if (api.on() && from !== G.me && p && p.owner === from) used(p);
}
function used(p) {
  if (!S || !at || !api.rules() || !api.standing(p) || Math.hypot(p.p.x - at.radio.x, p.p.z - at.radio.z) > REACH + 2) return;
  if (S.n == 0) { S.n = 1; say(1); }
  else if (G.time - playT > 3) { S.j = 0; say(1); }
}
// a shot that goes through a lamp, with nothing in the way
function onShot(d) {
  // only people: a computer friend that shoots at a zombie must not undo the order
  if (!api.on() || !S || !at || S.n != 1 && S.n != 3 || !api.rules() || G.players.get(d.id)?.bot || !Array.isArray(d.o) || !Array.isArray(d.d)) return;
  A.fromArray(d.o); B.fromArray(d.d).normalize();
  for (let k = 0; k < 3; k++) {
    const q = at.lamps[k], x = q.x - A.x, y = q.y + LAMP_Y - A.y, z = q.z - A.z, t = x * B.x + y * B.y + z * B.z;
    if (t < 0 || t > 60 || Math.hypot(x - B.x * t, y - B.y * t, z - B.z * t) > .85) continue;
    if (t > 1.4 && G.world.ray(A, B, t - 1.2)) continue;
    // a hose of bullets is one hit
    const was = lastHit[k];
    lastHit[k] = G.time;
    if (G.time - was < .7 && G.time >= was) continue;
    if (S.n == 1) {
      if (S.i & 1 << k) continue;
      S.i |= 1 << k;
      if (S.i == 7) { S.n = 2; S.i = 0; }
      say(1);
    } else if (S.l[S.j] == k) {
      if (++S.j >= S.l.length) { S.n = 4; S.j = 0; }
      say(1);
    } else { S.j = 0; say(2); }
    return;
  }
}
function gather() {
  for (let k = 0; k < 3; k++) {
    if (S.i & 1 << k) continue;
    const q = at.things[k];
    for (const p of G.players.values()) {
      if (p.dummy || p.bot || !api.standing(p) || Math.hypot(p.p.x - q.x, p.p.z - q.z) > TAKE || Math.abs(p.p.y - q.y) > 2) continue;
      S.i |= 1 << k;
      if (S.i == 7) { S.n = 3; S.i = 0; S.j = 0; }
      return say(1);
    }
  }
}

// ---------- everybody ----------
function onSec(d, from) {
  if (!api.on() || !api.fromHost(from) || !Array.isArray(d.l)) return;
  // the host changes S before it says so: compare with what was said last
  const was = seen && seen.s == d.s ? seen : null;
  S = { s: d.s, n: d.n, i: d.i, j: d.j, l: d.l.slice(0, 4) };
  seen = { ...S };
  if (d.e == 3 || !at) return;
  const step = was ? S.n - was.n : 1;
  if (d.e == 2) {
    playT = -99;
    G.ui?.toast?.('Wrong lamp', '#ff8fb8');
    G.audio?.play?.('zombie_radio', { p: at.radio, pitch: .6 });
    return;
  }
  if (S.n == 4 && step > 0) return win();
  if (step > 0 && TIPS[S.n]) G.ui?.toast?.(TIPS[S.n], '#ffcb1f');
  // one more lamp or thing than before
  if (was && S.n < 3 && S.i & ~was.i) found(Math.log2(S.i & ~was.i) | 0, S.n);
  if (S.n == 3 && S.j > 0) return note(S.l[S.j - 1]);
  // the radio plays the order from the start
  if (S.n == 3) playT = G.time + 1.2;
  G.audio?.play?.('zombie_radio', { p: at.radio });
}
function found(k, n) {
  const q = (n == 1 ? at.lamps : at.things)[k];
  if (!q) return;
  G.audio?.play?.('zombie_note', { own: true, pitch: .8 + k * .25 });
  G.fx?.ring?.(V(q.x, q.y + (n == 1 ? LAMP_Y : .5), q.z), 3, .45, '#ffcb1f', 0);
  G.fx?.confetti?.(V(q.x, q.y + 1, q.z), 14);
}
// one right: that lamp answers, so the progress can be seen
function note(k) {
  const q = at.lamps[k];
  flash = k;
  flashT = G.time + .6;
  G.audio?.play?.('zombie_note', { own: true, pitch: TONES[k] });
  G.fx?.ring?.(V(q.x, q.y + LAMP_Y, q.z), 2.5, .4, COLS[k], 0);
  G.fx?.confetti?.(V(q.x, q.y + LAMP_Y, q.z), 10);
}
function arm(p) {
  const w = prize();
  if (G.mine(p) && !p.load.includes(w)) G.weapons?.give?.(p, w);
}
function win() {
  G.assets?.want?.(prize());
  G.audio?.play?.('zombie_secret', { own: true });
  G.ui?.banner?.(WEAPONS[prize()].n, 'Secret found');
  G.fx?.confetti?.(V(at.radio.x, at.radio.y + 2, at.radio.z), 80);
  G.fx?.shake?.(.5);
  for (const p of api.people()) arm(p);
}
// whoever lost it to a crate or came later gets it back at the break
export function onBreak() { if (S?.n == 4) for (const p of api.people()) arm(p); }
export const near = me => !!S && !!at && S.n < 4 && Math.hypot(me.p.x - at.radio.x, me.p.z - at.radio.z) < REACH && Math.abs(me.p.y - at.radio.y) < 2.5;
export function use(p) {
  if (G.isHost) return used(p);
  G.net?.broadcast('zuse', { id: p.id });
}

// ---------- places ----------
function layout() {
  const m = G.world.map, own = m.secret, all = shop.taken(), h = api.hold();
  const given = Array.isArray(own) ? { radio: own[0], lamps: own.slice(1, 4), things: own.slice(4, 7) } : own || {};
  const r = rng(S.s);
  const find = (q, r0, r1, like) => {
    const p = shop.spotOf(q) || shop.place(all, r0, r1, like) || shop.place([], 4, 40, like) || Object.assign(V(h.x + r() * 8 - 4, h.y, h.z + r() * 8 - 4), { yaw: 0 });
    all.push(p);
    return p;
  };
  const any = () => r() * 10;
  // tucked in: something close by on as many sides as can be
  const dir = V(), eye = V();
  const snug = v => [[1, 0], [-1, 0], [0, 1], [0, -1]].reduce((s, [x, z]) => s + (G.world.ray(eye.set(v.x, v.y + .5, v.z), dir.set(x, 0, z), 3.5) ? 4 : 0), 0) + r() * 6;
  at = {
    radio: find(given.radio, 9, 24, any),
    lamps: [0, 1, 2].map(k => find(given.lamps?.[k], 10, 30, any)),
    things: [0, 1, 2].map(k => find(given.things?.[k], 14, 44, snug)),
  };
}

// ---------- looks ----------
const mesh = (b, cast = true) => b.mesh(mats.decor, cast);
function build() {
  const o = new THREE.Group();
  // the radio: a fat wooden box on a stump, one big glowing eye
  const radio = new THREE.Group(), b = new Batch();
  b.cyl('#6b4a2e', .5, .62, .8, 0, .4, 0, .06, 10); b.box('#c6823c', 1.15, .78, .55, 0, 1.2, 0, .07); b.box('#8a5a32', 1.23, .12, .62, 0, 1.63, 0, .04);
  for (let i = 0; i < 5; i++) b.box('#241a38', .42, .06, .06, -.28, .98 + i * .11, .28, 0);
  b.cyl('#fff6e6', .2, .2, .06, .28, 1.36, .28, .035, 14, [Math.PI / 2, 0, 0]); b.ball('#ee2f78', .08, .16, .98, .3, .025); b.ball('#4be1ff', .08, .42, .98, .3, .025);
  b.beam('#8d93a8', .035, [.4, 1.68, 0], [.85, 2.5, 0], .02, 6); b.ball('#ee2f78', .1, .86, 2.54, 0, .03);
  radio.add(mesh(b));
  const dial = new THREE.Mesh(new THREE.SphereGeometry(.09, 10, 8), new THREE.MeshBasicMaterial({ color: '#8dff3c' }));
  dial.position.set(.28, 1.36, .34);
  radio.add(dial);
  radio.position.copy(at.radio);
  radio.rotation.y = at.radio.yaw + Math.PI;
  o.add(radio);
  // three lamps, each its own colour
  const bulbGeo = new THREE.SphereGeometry(.38, 14, 10);
  const lamps = at.lamps.map(q => {
    const g = new THREE.Group(), p = new Batch();
    p.cyl('#4a3c6e', .3, .42, .25, 0, .12, 0, .05, 10); p.beam('#6d6a80', .09, [0, .2, 0], [0, LAMP_Y - .4, 0], .04, 7); p.cyl('#8d93a8', .22, .3, .18, 0, LAMP_Y - .36, 0, .04, 10);
    p.cyl('#8d93a8', .06, .24, .18, 0, LAMP_Y + .42, 0, .035, 10);
    const bulb = new THREE.Mesh(bulbGeo, new THREE.MeshBasicMaterial({ color: '#453a5c' }));
    bulb.position.y = LAMP_Y;
    g.add(mesh(p), bulb);
    g.position.copy(q);
    o.add(g);
    return { g, bulb };
  });
  // a golden idol, a rubber duck, an old boot
  const things = at.things.map((q, k) => {
    const p = new Batch();
    if (k == 0) { p.cyl('#ffc93c', .14, .22, .34, 0, .2, 0, .04, 10); p.ball('#ffc93c', .22, 0, .55, 0, .04); for (const x of [-.22, .22]) p.ball('#ffc93c', .1, x, .6, 0, .03); for (const x of [-.08, .08]) p.ball('#241a38', .035, x, .58, .2, 0); }
    else if (k == 1) { p.ball('#ffdf1f', .3, 0, .28, 0, .045, .8); p.ball('#ffdf1f', .19, 0, .62, .14, .04); p.cyl('#ff8a1e', .03, .09, .18, 0, .59, .36, .025, 8, [Math.PI / 2, 0, 0]); for (const x of [-.08, .08]) p.ball('#241a38', .03, x, .68, .3, 0); }
    else { p.box('#7a5232', .3, .52, .32, 0, .42, -.08, .05); p.box('#7a5232', .34, .24, .6, 0, .16, .08, .05); p.box('#241a38', .38, .08, .66, 0, .04, .09, .025); p.box('#fff6e6', .34, .07, .36, 0, .66, -.08, .02); }
    const g = mesh(p);
    g.position.copy(q);
    o.add(g);
    return g;
  });
  return { o, radio, dial, lamps, things, bulbGeo };
}
function unbuild() {
  if (!view) return;
  view.o.removeFromParent();
  view.o.traverse(c => c.geometry?.dispose());
  for (const m of [view.dial, ...view.lamps.map(l => l.bulb)]) m.material.dispose();
  view = null;
}
function animate() {
  const t = performance.now() / 1000;
  // the radio plays the order: one lamp after the other, again and again
  let blink = -1;
  if (S.n == 3) {
    if (G.time - playT > 14) playT = G.time + 1;
    const k = Math.floor((G.time - playT) / .75);
    if (k >= 0 && k < S.l.length && (G.time - playT) % .75 < .5) {
      blink = S.l[k];
      if (saidT != playT + k * .75) { saidT = playT + k * .75; G.audio?.play?.('zombie_note', { p: at.radio, pitch: TONES[blink] }); }
    }
  }
  if (G.time < flashT) blink = flash;
  // an odd radio calls now and then, until somebody looks into it
  else if (S.n == 0 && G.time > callT) { callT = G.time + 9; G.audio?.play?.('zombie_radio', { p: at.radio, vol: .45 }); }
  view.lamps.forEach(({ bulb }, k) => {
    const on = S.n == 4 || S.n == 2 || S.n == 1 && S.i & 1 << k || blink == k;
    const c = on ? COLS[k] : S.n == 1 && Math.sin(t * 9 + k * 2) > .6 ? '#8a7ab0' : '#453a5c';
    if (bulb._c != c) { bulb._c = c; bulb.material.color.set(c); }
    bulb.scale.setScalar(blink == k ? 1.35 : 1);
  });
  view.things.forEach((g, k) => {
    g.visible = S.n == 2 && !(S.i & 1 << k);
    g.rotation.z = Math.sin(t * 3 + k * 2) * .1 * Math.max(0, Math.sin(t * .8 + k));
    if (g.visible && Math.random() < (G.raw || 0) * .8) G.fx?.spark?.({ p: V(g.position.x, g.position.y + .6, g.position.z), v: V(0, 2, 0), s: .35, c: '#fff3a0', life: .4, g: 0, line: .3 });
  });
  // it crackles and hops a little, more before anybody has touched it
  view.radio.rotation.z = Math.sin(t * 23) * .04 * Math.max(0, Math.sin(t * (S.n ? .7 : 1.6)));
  view.dial.scale.setScalar(S.n == 4 ? 1.5 : 1 + Math.sin(t * 5) * .4);
}
export function update() {
  const m = G.world?.map;
  if (!S || !m || !mats.decor || !shop.spot()) return;
  if (map !== m) {
    unbuild();
    map = m;
    if (!at) layout();
    view = build();
    group.add(view.o);
  }
  group.visible = true;
  if (S.n == 2 && api.rules()) gather();
  animate();
}

// ---------- late joiners ----------
export function snapshot() {
  if (!S) return null;
  return { s: S.s, n: S.n, i: S.i, j: S.j, l: S.l.slice(), at: at ? [at.radio, ...at.lamps, ...at.things].map(q => [...arr(q), +q.yaw.toFixed(3)]) : null };
}
export function restore(s) {
  const int = (x, hi) => (Number.isInteger(x) && x >= 0 && x <= hi ? x : 0);
  if (!s || typeof s != 'object' || !Array.isArray(s.l)) return;
  clear();
  S = { s: int(s.s, 1e6), n: int(s.n, 4), i: int(s.i, 7), j: int(s.j, 4), l: s.l.slice(0, 4).map(x => int(x, 2)) };
  seen = { ...S };
  if (Array.isArray(s.at) && s.at.length == 7 && s.at.every(q => Array.isArray(q) && q.length == 4 && q.every(Number.isFinite))) {
    const p = s.at.map(([x, y, z, yaw]) => Object.assign(V(x, y, z), { yaw }));
    at = { radio: p[0], lamps: p.slice(1, 4), things: p.slice(4) };
  }
}

// ---------- module ----------
export function clear() {
  unbuild();
  S = seen = at = map = null;
  lastHit = [-9, -9, -9];
  playT = saidT = flashT = -99;
  callT = 0;
  reset();
}
export function reset() { if (group) group.visible = false; }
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
