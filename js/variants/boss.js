// Boss raid: everybody together against one huge mech monke. Its parts come off one by one, the chest core last.
// The host walks it and says what it does. Every page draws it and hurts the players it owns, so an attack needs one
// message. A part is a thing in G.extra, so every weapon can hit it: a client gathers what it did and asks the host (bh).
// Every ten seconds something huge happens, and who is down still fights: shooting then calls a rocket on it (bc).
import * as THREE from 'three';
import { V, clamp, rr } from '../core.js';
import { toon, inkMat } from '../toon.js';
import { paint, levelNow } from '../rules.js';
import { icon } from '../icons.js';
import { makeMark } from './mark.js';

const PI = Math.PI, SEND = .2, MINIS = 6, LIFT = 2.5, DOWN = 8, PAY_PART = 10, PAY_WIN = 60;
const BIG_EVERY = 10, STRIKE_EVERY = 2.5, FINALE = 3, FIRES = 6;
const BIGS = ['leap', 'carpet', 'gift'];
const HARD = { easy: .7, medium: 1, hard: 1.4 };
// the parts: share of all health, radius of the ball that is hit, which group it hangs on and where its middle is
const PARTS = [
  { n: 'cannon', share: .12, r: 1.05, on: 'armL', at: [.95, -3, .9] },
  { n: 'cannon', share: .12, r: 1.05, on: 'armR', at: [-.95, -3, .9] },
  { n: 'rocket', share: .11, r: 1.1, on: 'torso', at: [2.5, 4.7, 0] },
  { n: 'rocket', share: .11, r: 1.1, on: 'torso', at: [-2.5, 4.7, 0] },
  { n: 'knee', share: .1, r: 1.05, on: 'legL', at: [0, -2.6, 1.05] },
  { n: 'knee', share: .1, r: 1.05, on: 'legR', at: [0, -2.6, 1.05] },
  { n: 'core', share: .34, r: 1, on: 'torso', at: [0, 2.3, 1.65] },
];
const CORE = 6;
const GONE = { cannon: 'Cannon off', rocket: 'Rockets off', knee: 'Knee gone' };
// what only stops shots
const ARMOUR = [['torso', [0, 2.3, -.35], 1.95], ['head', [0, 1, 0], 1.35], ['body', [0, 5.2, 0], 1.5], ['legL', [0, -3.7, 0], .9], ['legR', [0, -3.7, 0], .9]];
const C = { steel: '#6c5c93', dark: '#2d2247', light: '#9d8fc2', yel: '#ffcb1f', orange: '#ff8a1e', skin: '#f2b98a', red: '#ff3048', cyan: '#4be1ff', white: '#fff6e6', pink: '#ee2f78' };

let X = null, G = null, S = null, M = null, hud = null, flushT = 0;
const targets = [], parts = [], minis = [], atks = [], down = new Map(), pending = new Map(), T = V(), T2 = V(), A = V(), B = V(), botGo = V();
const num = (x, d = 0) => (typeof x == 'number' && isFinite(x) ? x : d);
const P = id => G.players.get(id);
// without a place it is news for everybody, heard like my own
const play = (n, p) => G.audio?.play?.(n, p ? { p } : { own: true });
const standing = p => p.alive && !p.dummy;
const broken = () => { let n = 0; for (let i = 0; i < CORE; i++) if (S.f[i] <= 0) n++; return n; };
const phase = () => (broken() >= CORE ? 3 : broken() >= 2 ? 2 : 1);
const health = () => PARTS.reduce((s, q, i) => s + q.share * S.f[i], 0);

// ---------- shapes ----------
// a block with bevelled edges
function bev(w, h, d, r = .16) {
  r = Math.min(r, w * .3, h * .3, d * .3);
  const s = new THREE.Shape(), x = w / 2 - r, y = h / 2 - r, c = r * 1.2;
  s.moveTo(-x + c, -y); s.lineTo(x - c, -y); s.lineTo(x, -y + c); s.lineTo(x, y - c); s.lineTo(x - c, y); s.lineTo(-x + c, y); s.lineTo(-x, y - c); s.lineTo(-x, -y + c); s.closePath();
  return new THREE.ExtrudeGeometry(s, { depth: d - r * 2, bevelThickness: r, bevelSize: r, bevelSegments: 1, curveSegments: 1 }).translate(0, 0, r - d / 2);
}
const cyl = (a, b, h, n = 10) => new THREE.CylinderGeometry(a, b, h, n);
const ball = (r, n = 10) => new THREE.SphereGeometry(r, n, 8);
const cone = (r, h) => new THREE.ConeGeometry(r, h, 8);
const across = g => g.rotateZ(PI / 2);
const ahead = g => g.rotateX(PI / 2);
const hoop = (r, t) => new THREE.TorusGeometry(r, t, 8, 16);
const group = (parent, x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); return g; };
function solid(parent, list, thin) {
  const g = paint(list), o = new THREE.Mesh(g.geo, M.mat);
  o.castShadow = true;
  o.add(new THREE.Mesh(g.ink, thin ? M.thin : M.ink));
  parent.add(o);
  return o;
}
const flat = (geo, colour, op) => {
  const o = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: colour, transparent: true, opacity: op, depthWrite: false, side: THREE.DoubleSide }));
  o.visible = false; o.frustumCulled = false;
  return o;
};

function build() {
  M = { mat: toon(), ink: inkMat(.09), thin: inkMat(.045), root: new THREE.Group(), fx: new THREE.Group(), rings: [], marks: [], rockets: [], balls: [], minis: [], downs: [], fires: [] };
  const body = M.body = group(M.root);
  solid(body, [[bev(3.5, 1.2, 2.2, .3), C.dark, 0, 5.2, 0], [bev(1.5, 1, 2.5, .25), C.yel, 0, 5, 0], [across(cyl(.6, .6, 4)), C.light, 0, 5.1, 0]]);
  for (const [name, s] of [['legL', 1], ['legR', -1]]) {
    const leg = M[name] = group(body, s * 1.45, 5, 0);
    solid(leg, [
      [bev(1.3, 2.5, 1.45, .25), C.steel, 0, -1.25, 0], [bev(.5, 1.6, 1.6, .15), C.orange, s * .5, -1.2, 0],
      [across(cyl(.62, .62, 1.6)), C.dark, 0, -2.55, 0], [across(cyl(.28, .28, 1.75)), C.yel, 0, -2.55, 0],
      [bev(1.55, 2.1, 1.65, .3), C.steel, 0, -3.65, 0], [cyl(.16, .16, 1.9), C.light, s * .5, -3.4, -.85],
      [bev(2.1, .85, 2.9, .3), C.dark, 0, -4.57, .35], [bev(.75, .55, .8, .2), C.yel, -.55, -4.66, 1.75], [bev(.75, .55, .8, .2), C.yel, .55, -4.66, 1.75],
    ]);
  }
  const torso = M.torso = group(body, 0, 5.6, 0);
  solid(torso, [
    [cyl(1.15, 1.35, 1.1, 12), C.dark, 0, .25, 0], [cyl(1.3, 1.3, .22, 12), C.yel, 0, .45, 0],
    [bev(4.6, 3.1, 2.7, .55), C.steel, 0, 2.35, 0], [bev(1.5, 2.4, .5, .18), C.light, -1.4, 2.35, 1.3], [bev(1.5, 2.4, .5, .18), C.light, 1.4, 2.35, 1.3],
    [bev(3.4, .55, 2.9, .2), C.orange, 0, 3.8, 0], [hoop(1.05, .24), C.dark, 0, 2.3, 1.42],
    [cyl(.55, .55, 2.6), C.dark, -1, 2.4, -1.65], [cyl(.55, .55, 2.6), C.dark, 1, 2.4, -1.65], [ball(.55), C.pink, -1, 3.7, -1.65], [ball(.55), C.pink, 1, 3.7, -1.65],
    [ball(.85), C.dark, -2.6, 3.1, 0], [ball(.85), C.dark, 2.6, 3.1, 0],
    [ball(.16, 6), C.yel, -1.9, 3.3, 1.45], [ball(.16, 6), C.yel, 1.9, 3.3, 1.45], [ball(.16, 6), C.yel, -1.9, 1.35, 1.45], [ball(.16, 6), C.yel, 1.9, 1.35, 1.45],
  ]);
  const head = M.head = group(torso, 0, 4.25, 0);
  solid(head, [
    [cyl(.6, .75, .5), C.dark, 0, .05, 0], [bev(2.5, 2, 2.2, .6), C.steel, 0, 1.15, 0], [bev(1.9, 1.45, .35, .15), C.skin, 0, 1.05, 1.1],
    [bev(1.7, .8, .8, .3), C.skin, 0, .6, 1.4], [bev(2.2, .4, .5, .15), C.dark, 0, 1.75, 1.15],
    [ball(.1, 6), C.dark, -.2, .75, 1.82], [ball(.1, 6), C.dark, .2, .75, 1.82], [bev(1.1, .14, .1, .03), C.dark, 0, .4, 1.81],
    [across(cyl(.62, .62, .4, 12)), C.orange, -1.4, 1.15, 0], [across(cyl(.62, .62, .4, 12)), C.orange, 1.4, 1.15, 0], [across(cyl(.3, .3, .55)), C.skin, -1.4, 1.15, 0], [across(cyl(.3, .3, .55)), C.skin, 1.4, 1.15, 0],
    [cyl(.07, .07, 1), C.light, .6, 2.55, -.3], [ball(.2, 8), C.red, .6, 3.05, -.3], [bev(.5, .5, 1.6, .2), C.yel, 0, 2.2, 0],
  ]);
  M.eyes = solid(head, [[ball(.25, 8), C.red, -.45, 1.35, 1.25], [ball(.25, 8), C.red, .45, 1.35, 1.25]], true);
  for (const [name, s] of [['armL', 1], ['armR', -1]]) {
    const arm = M[name] = group(torso, s * 3, 3.1, 0);
    solid(arm, [
      [ball(1.05, 12), C.orange, s * .1, .1, 0], [bev(.6, .5, 1.9, .2), C.yel, s * .3, 1, 0], [bev(1, 2, 1.05, .25), C.steel, s * .2, -1.2, 0],
      [across(cyl(.48, .48, 1.25)), C.dark, s * .2, -2.2, 0], [bev(1.35, 2, 1.4, .35), C.steel, s * .25, -3.25, 0], [cyl(.8, .8, .35), C.yel, s * .25, -4.1, 0],
      [bev(1.55, 1.15, 1.55, .4), C.dark, s * .25, -4.75, 0], [bev(.35, .6, .6, .12), C.light, s * .25 - .45, -5.35, .35], [bev(.35, .6, .6, .12), C.light, s * .25, -5.4, .35], [bev(.35, .6, .6, .12), C.light, s * .25 + .45, -5.35, .35],
    ]);
  }
  // the parts one shoots off
  PARTS.forEach((q, i) => {
    const o = group(M[q.on], ...q.at), s = q.at[0] > 0 ? 1 : -1;
    if (q.n == 'cannon') solid(o, [
      [ahead(cyl(.6, .7, 1.6, 12)), C.dark, 0, 0, -.2], [ahead(cyl(.42, .42, 1.5, 12)), C.light, 0, 0, 1], [ahead(cyl(.58, .58, .35, 12)), C.yel, 0, 0, 1.65],
      [ahead(cyl(.3, .3, .1, 10)), C.red, 0, 0, 1.86], [bev(.5, .45, 1.2, .15), C.pink, 0, .65, -.2], [bev(.7, .7, .7, .2), C.steel, -s * .55, 0, -.3],
    ]);
    else if (q.n == 'rocket') {
      const l = [[bev(1.9, 1.35, 1.5, .3), C.pink, 0, 0, 0], [bev(2.05, .3, 1.6, .1), C.yel, 0, -.55, 0], [bev(.9, .7, .9, .2), C.dark, 0, -.9, -.1]];
      for (let a = -1; a < 2; a++) for (const b of [-.28, .28]) l.push([ahead(cyl(.22, .22, .3, 8)), C.dark, a * .55, b, .8], [ahead(cone(.2, .5)), C.white, a * .55, b, 1.05]);
      solid(o, l);
    } else if (q.n == 'knee') solid(o, [
      [bev(1.75, 1.6, .65, .28), C.yel, 0, 0, 0], [bev(1.1, .28, .2, .08), C.dark, 0, .2, .36], [bev(.75, .28, .2, .08), C.dark, 0, -.25, .36],
      [ball(.15, 6), C.dark, -.62, .55, .34], [ball(.15, 6), C.dark, .62, .55, .34], [ball(.15, 6), C.dark, -.62, -.55, .34], [ball(.15, 6), C.dark, .62, -.55, .34],
    ]);
    else {
      solid(o, [[ball(.85, 14), C.cyan, 0, 0, -.1], [hoop(.88, .13), C.white, 0, 0, .25], [ball(.3, 8), C.white, .2, .2, .65]], true);
      // two shutters over it until the rest is off
      M.lids = [-1, 1].map(k => { const lid = group(torso, k * .5, 2.3, 2.62); solid(lid, [[bev(1.02, 1.9, .3, .12), C.steel, 0, 0, 0], [bev(.22, 1.4, .15, .05), C.yel, -k * .25, 0, .18]], true); return lid; });
    }
    parts[i] = { o, home: o.position.clone(), parent: o.parent, v: V(), w: V(), off: 0 };
  });
  // the things it does
  const ringGeo = new THREE.RingGeometry(.9, 1, 56).rotateX(-PI / 2), discGeo = new THREE.CircleGeometry(1, 28).rotateX(-PI / 2);
  for (let i = 0; i < 4; i++) M.fx.add(M.rings[i] = flat(ringGeo, C.yel, .85));
  for (let i = 0; i < 16; i++) {
    const o = flat(ringGeo, C.red, .9), d = flat(discGeo, C.red, .28);
    o.add(d); d.visible = true; M.fx.add(M.marks[i] = o);
  }
  for (let i = 0; i < FIRES; i++) M.fx.add(M.fires[i] = flat(discGeo, C.orange, .7));
  for (let i = 0; i < 12; i++) {
    const o = solid(M.fx, [[cyl(.3, .3, 1.2), C.white, 0, .9, 0], [cone(.3, .6).rotateX(PI), C.red, 0, 0, 0], [bev(1, .4, .12, .04), C.pink, 0, 1.4, 0], [bev(.12, .4, 1, .04), C.pink, 0, 1.4, 0]], true);
    o.visible = false; M.rockets[i] = o;
  }
  for (let i = 0; i < 5; i++) { const o = solid(M.fx, [[ball(.6, 8), C.orange, 0, 0, 0], [ball(.4, 8), C.yel, .2, .15, .2]], true); o.visible = false; M.balls[i] = o; }
  const beam = ahead(cyl(1, 1, 1, 8)).translate(0, 0, .5);
  M.beam = flat(beam, C.red, .75); M.beamIn = flat(beam, C.white, .95); M.line = flat(new THREE.BoxGeometry(.5, .04, 1).translate(0, 0, .5), C.red, .6);
  M.fx.add(M.beam, M.beamIn, M.line);
  // small helpers
  const g = paint([
    [bev(1.1, .95, .9, .22), C.steel, 0, 1.05, 0], [bev(.75, .5, .2, .08), C.skin, 0, 1.1, .5], [ball(.12, 6), C.red, -.18, 1.22, .6], [ball(.12, 6), C.red, .18, 1.22, .6],
    [across(cyl(.28, .28, .18)), C.orange, -.65, 1.15, 0], [across(cyl(.28, .28, .18)), C.orange, .65, 1.15, 0], [cyl(.04, .04, .45), C.light, 0, 1.7, 0], [ball(.12, 6), C.yel, 0, 1.95, 0],
    [bev(.32, .65, .4, .1), C.dark, -.32, .32, 0], [bev(.32, .65, .4, .1), C.dark, .32, .32, 0], [bev(.25, .6, .25, .08), C.yel, -.72, .7, .1], [bev(.25, .6, .25, .08), C.yel, .72, .7, .1],
  ]);
  for (let i = 0; i < MINIS; i++) { const o = new THREE.Mesh(g.geo, M.mat); o.add(new THREE.Mesh(g.ink, M.thin)); o.castShadow = true; o.visible = false; o.rotation.order = 'YXZ'; M.fx.add(o); M.minis[i] = o; }
  // a ring with a cross where somebody fell
  const barX = new THREE.BoxGeometry(.9, .05, .28), barZ = new THREE.BoxGeometry(.28, .05, .9);
  for (let i = 0; i < 8; i++) {
    const o = flat(ringGeo, C.cyan, .9), a = flat(barX, C.cyan, .9), b = flat(barZ, C.cyan, .9);
    a.visible = b.visible = true; o.add(a, b); M.fx.add(o); M.downs[i] = o;
  }
}

// ---------- what can be hit ----------
function thing(id, name, r, dud, hit) {
  return {
    id, name, extra: true, ghost: true, dud, ball: r, scale: r / .66, r: .62, h: 2.9, eye: 1.35, p: V(), v: V(), yaw: 0, pitch: 0, hp: 100, maxHp: 100, alive: false,
    owner: null, bot: false, dummy: false, king: false, safe: 0, st: {}, look: { char: 0, fit: 0, skin: 0 }, w: null, load: [], move: 'ground', firing: false, hit,
  };
}
const at = (q, x, y, z) => { q.p.set(x, y - 1.35 * q.scale, z); };
const mid = (q, out) => out.set(q.p.x, q.p.y + 1.35 * q.scale, q.p.z);
// only whoever shot counts what it did
function mine(o) {
  const by = o.by?.id ?? o.by, p = by != null && P(by);
  return p && G.mine(p) ? p : null;
}
function clink(q) {
  if (G.time - (q.clink || 0) < .15 && G.time >= q.clink) return;
  q.clink = G.time;
  mid(q, B).add(T2.set(rr(-1, 1), rr(-1, 1), rr(-1, 1)).setLength(q.ball));
  for (let i = 0; i < 3; i++) G.fx?.spark?.({ p: B.clone(), v: V(rr(-8, 8), rr(-2, 8), rr(-8, 8)), s: rr(.4, .7), line: .6, c: '#fff6e6', life: .18, g: 12 });
}
// i: 0..6 a part, 10.. a helper
function struck(i, q, dmg, o) {
  if (!S || S.deadAt || !(dmg > 0) || G.phase != 'play') return;
  const p = mine(o);
  if (!p) return;
  if (i == CORE && broken() < CORE) { if (p.id == G.me) warn('Break the parts first'); return clink(q); }
  dmg = Math.min(dmg, 600);
  G.local('zhurt', { id: q.id, dmg, by: p.id, head: i == CORE });
  if (X.host) return harm(p.id, i, dmg);
  let l = pending.get(p.id);
  if (!l) pending.set(p.id, l = new Map());
  l.set(i, (l.get(i) || 0) + dmg);
}
function harm(by, i, dmg) {
  if (!S || S.deadAt || !S.max) return;
  if (i >= 10) {
    const m = minis[i - 10];
    if (!m || !(m.hp > 0)) return;
    m.hp -= dmg / (80 * HARD[levelNow()]);
    if (m.hp <= 0) { m.hp = 0; X.add(by, 2); }
    return;
  }
  if (!PARTS[i] || !(S.f[i] > 0) || i == CORE && broken() < CORE) return;
  S.f[i] = Math.max(0, S.f[i] - dmg / (S.max * PARTS[i].share));
  if (S.f[i] > .004) return;
  S.f[i] = 0;
  X.add(by, PAY_PART);
  if (i == 4 || i == 5) S.stag = G.time + 3;
  S.sendT = 0;
}
function hits(d, from) {
  const p = P(d.a);
  if (!X.host || !p || p.owner !== from || !Array.isArray(d.v)) return;
  for (let j = 0; j + 1 < Math.min(d.v.length, 24); j += 2) {
    const i = d.v[j], dmg = num(d.v[j + 1]);
    if (Number.isInteger(i) && dmg > 0) harm(p.id, i, Math.min(dmg, 900));
  }
}
function flush(dt) {
  if ((flushT -= dt) > 0) return;
  flushT = .15;
  for (const [by, l] of pending) {
    const v = [];
    for (const [i, n] of l) if (v.length < 24) v.push(i, Math.round(n * 10) / 10);
    if (v.length) X.ask('bh', { a: by, v });
  }
  pending.clear();
}

// ---------- one fight ----------
function start(x) {
  X = x; G = x.G;
  if (!M) build();
  const b = G.world.bounds, z = -Math.max(0, b.z - 12);
  S = {
    x: 0, z, yaw: PI, f: PARTS.map(() => 1), max: 0, lives: 8, tx: 0, tz: z, tyaw: PI,
    began: G.time, deadAt: 0, stag: 0, busy: 0, cd: 5, shotCd: 4, prey: null, preyT: 0, step: 0, stepT: 1, sendT: 0, walk: 0, moving: 0, phase: 1, paid: false, look: null, arm: 0, leg: 0, gun: 0,
    y: 0, crouch: 0, sized: false, big: BIG_EVERY, bigs: 0, wreck: [], wreckT: 0, fires: [], burnT: 0, strikes: new Map(), cool: 0, word: '', wordT: 0, boomed: false,
  };
  flushT = 0;
  X.layer.add(M.root, M.fx);
  M.root.rotation.set(0, 0, 0);
  M.root.visible = true;
  M.head.position.set(0, 4.25, 0);
  M.armL.position.set(3, 3.1, 0);
  M.armR.position.set(-3, 3.1, 0);
  for (const q of parts) { q.parent.add(q.o); q.o.position.copy(q.home); q.o.rotation.set(0, 0, 0); q.o.scale.setScalar(1); q.o.visible = true; q.off = 0; }
  targets.length = minis.length = atks.length = 0;
  PARTS.forEach((q, i) => targets.push(thing('boss' + i, 'Mech', q.r, false, function (dmg, o) { struck(i, this, dmg, o); })));
  ARMOUR.forEach(([, , r], i) => targets.push(thing('plate' + i, 'Mech', r, true, function (dmg, o) { if (dmg > 0 && mine(o)) clink(this); })));
  for (let i = 0; i < MINIS; i++) {
    const t = thing('mini' + i, 'Helper', .95, false, function (dmg, o) { struck(10 + i, this, dmg, o); });
    t.ghost = false;
    targets.push(t);
    minis.push({ x: 0, z: 0, tx: 0, tz: 0, yaw: 0, hp: 0, was: false, t, bite: 0 });
  }
  for (const q of targets) G.extra.push(q);
  down.clear();
  pending.clear();
  for (const o of [...M.rings, ...M.marks, ...M.rockets, ...M.balls, ...M.minis, ...M.downs, ...M.fires, M.beam, M.beamIn, M.line]) o.visible = false;
  X.say('Boss raid', 'Shoot it apart');
  pose(0);
}
function stop() {
  if (!G) return;
  for (const q of targets) { q.alive = false; const i = G.extra.indexOf(q); if (i >= 0) G.extra.splice(i, 1); }
  targets.length = atks.length = 0;
  down.clear();
  pending.clear();
  // what is built stays for the next fight, so it is taken out before the layer is thrown away
  M?.root.removeFromParent();
  M?.fx.removeFromParent();
  for (const q of parts) q.o.removeFromParent();
  S = null; hud = null;
  sign?.remove(); sign = null;
}

// the way to the nearest friend who is down and needs somebody
let sign = null;
function friendSign() {
  const me = G.self();
  let at = null, near = 1e9;
  if (me?.alive && !S.deadAt) for (const [id, d] of down) {
    const p = P(id), l = Math.hypot(d.x - me.p.x, d.z - me.p.z);
    if (!d.up && id !== me.id && p && !p.alive && !p.bot && l < near) { near = l; at = d; }
  }
  sign ||= makeMark(HEART, '#ff4d7e');
  if (at && near > 2) sign.at(at, 2); else sign.off();
}

// ---------- the host: walking and choosing ----------
function prey() {
  let best = null, near = 1e9;
  for (const p of G.players.values()) {
    if (!standing(p)) continue;
    const l = Math.hypot(p.p.x - S.x, p.p.z - S.z) + Math.random() * 14;
    if (l < near) { near = l; best = p; }
  }
  return best;
}
const pick = l => l[Math.random() * l.length | 0];
const r1 = x => Math.round(x * 10) / 10;
function attack() {
  const ph = phase(), up = [...G.players.values()].filter(standing);
  if (!up.length) return;
  const near = up.filter(p => Math.hypot(p.p.x - S.x, p.p.z - S.z) < 9 && p.p.y < 7), l = [];
  if (up.some(p => Math.hypot(p.p.x - S.x, p.p.z - S.z) < 20 && p.p.y < 2)) l.push('stomp', 'stomp');
  if (ph == 3 || S.f[2] > 0 || S.f[3] > 0) l.push('rain', 'rain');
  if (ph >= 2) l.push('laser', 'laser');
  if (near.length) l.push('grab', 'grab');
  if (ph >= 2 && minis.filter(m => m.hp > 0).length < 3) l.push('minis');
  const k = pick(l);
  if (!k) return;
  if (k == 'stomp') { S.busy = G.time + 2; X.send('batk', { k, p: [r1(S.x), 0, r1(S.z)] }); }
  else if (k == 'rain') {
    const v = [], n = Math.min(12, 6 + ph + (up.length / 2 | 0));
    for (let i = 0; i < n; i++) {
      const p = up[i % up.length], far = i < up.length ? 1 : 7;
      v.push(inX(p.p.x + rr(-far, far)), inZ(p.p.z + rr(-far, far)));
    }
    S.busy = G.time + 1.5;
    X.send('batk', { k, v, n: Math.random() * 1e6 | 0 });
  } else if (k == 'laser') {
    const p = pick(up), a = Math.atan2(p.p.x - S.x, p.p.z - S.z), d = clamp(Math.hypot(p.p.x - S.x, p.p.z - S.z), 7, 30), s = Math.random() < .5 ? .8 : -.8;
    S.busy = G.time + 3.4;
    X.send('batk', { k, p: [inX(S.x + Math.sin(a - s) * d), 0, inZ(S.z + Math.cos(a - s) * d)], q: [inX(S.x + Math.sin(a + s) * d), 0, inZ(S.z + Math.cos(a + s) * d)] });
  } else if (k == 'grab') { S.busy = G.time + 2.6; X.send('batk', { k, b: pick(near).id }); }
  else {
    let n = ph;
    for (const m of minis) if (n > 0 && !(m.hp > 0)) { m.hp = 1; m.x = m.tx = S.x + rr(-3, 3); m.z = m.tz = S.z + rr(-3, 3); n--; }
    play('power', A.set(S.x, 5, S.z));
  }
}
function lead(dt) {
  const t = G.time;
  // as tough as there are many. Early hits count too, and it is measured once more when everybody is here
  if (!S.max || !S.sized && t - S.began >= 2) {
    S.sized = t - S.began >= 2;
    size();
  }
  if (S.deadAt) return;
  demolish(dt);
  const ph = phase();
  if (t > S.preyT || !P(S.prey) || !standing(P(S.prey))) { S.prey = prey()?.id ?? null; S.preyT = t + 4; }
  const p = P(S.prey);
  S.moving = 0;
  if (p && t > S.busy && t > S.stag) {
    const dx = p.p.x - S.x, dz = p.p.z - S.z, d = Math.hypot(dx, dz), want = Math.atan2(-dx, -dz), turn = Math.atan2(Math.sin(want - S.yaw), Math.cos(want - S.yaw));
    S.yaw += clamp(turn, -1.1 * dt, 1.1 * dt);
    if (d > 6 && Math.abs(turn) < 1) {
      let v = ph == 3 ? 3.6 : ph == 2 ? 3 : 2.4;
      if (S.f[4] <= 0) v *= .8;
      if (S.f[5] <= 0) v *= .8;
      const b = G.world.bounds;
      S.x = clamp(S.x - Math.sin(S.yaw) * v * dt, -b.x + 5, b.x - 5);
      S.z = clamp(S.z - Math.cos(S.yaw) * v * dt, -b.z + 5, b.z - 5);
      S.moving = 1;
    }
  }
  // it goes through the buildings
  if (S.moving && (S.stepT -= dt) <= 0) {
    S.stepT = .9;
    const s = ++S.step % 2 ? 1.5 : -1.5, fx = -Math.sin(S.yaw), fz = -Math.cos(S.yaw);
    G.weapons?.explode?.(A.set(S.x + fx * 2.2 + fz * s, 1.4, S.z + fz * 2.2 - fx * s), 2.8, 0, null, 'zsmash');
    if (S.step % 2) G.weapons?.explode?.(A.set(S.x + fx * 2.4, 5.5, S.z + fz * 2.4), 3.2, 0, null, 'zsmash');
  }
  const age = t - S.began, free = t > S.busy && t > S.stag;
  if (age >= S.big && free) {
    huge();
    S.big = age + BIG_EVERY;
  } else if (age >= S.cd && free) {
    attack();
    S.cd = age + (ph == 3 ? 2.8 : ph == 2 ? 3.4 : 4.2) + Math.random();
  }
  if ((S.shotCd -= dt) <= 0) {
    // whoever hovers out of reach of all the rest gets shot at more often
    const high = [...G.players.values()].filter(p => standing(p) && p.p.y > 7), flier = high.length ? pick(high) : null;
    S.shotCd = flier ? 1.3 : ph == 1 ? 3 : 2.4;
    const guns = [0, 1].filter(i => S.f[i] > 0), q = flier || prey(), far = flier ? 1.1 : .4;
    if (guns.length && q && t > S.stag) {
      mid(targets[pick(guns)], A);
      X.send('batk', { k: 'shot', p: [r1(A.x), r1(A.y), r1(A.z)], q: [r1(q.p.x + q.v.x * far), r1(Math.max(0, q.p.y)), r1(q.p.z + q.v.z * far)] });
    }
  }
  // the helpers run at whoever is nearest
  for (const m of minis) {
    if (!(m.hp > 0)) continue;
    let q = null, near = 1e9;
    for (const o of G.players.values()) { const l = Math.hypot(o.p.x - m.x, o.p.z - m.z); if (standing(o) && l < near) { near = l; q = o; } }
    if (q && near > 1.2) { const v = 4.6 * dt / near; m.x += (q.p.x - m.x) * v; m.z += (q.p.z - m.z) * v; }
    m.tx = m.x; m.tz = m.z;
  }
  // getting somebody up
  for (const [id, d] of down) {
    if (d.up) continue;
    const q = P(id);
    if (!q || q.alive) continue;
    let by = false;
    for (const o of G.players.values()) if (o !== q && standing(o) && Math.hypot(o.p.x - d.x, o.p.z - d.z) < 2.2 && Math.abs(o.p.y - d.y) < 2.5) { by = true; break; }
    d.lift = clamp(d.lift + (by ? dt : -dt) / LIFT, 0, 1);
    if (d.lift >= 1) X.send('bup', { a: id });
  }
  if (G.online && (S.sendT -= dt) <= 0) {
    S.sendT = SEND;
    X.send('bs', { p: [r1(S.x), 0, r1(S.z)], v: [+S.yaw.toFixed(2), ...S.f.map(f => +f.toFixed(3)), S.max, S.moving, S.stag > t ? r1(S.stag - t) : 0], n: S.lives });
    const v = [];
    for (const m of minis) v.push(r1(m.x), r1(m.z), +m.hp.toFixed(2));
    X.send('bm', { v });
  }
}
function onState(d) {
  if (!S || X.host || !Array.isArray(d.v) || !Array.isArray(d.p)) return;
  S.tx = num(d.p[0], S.tx); S.tz = num(d.p[2], S.tz);
  S.tyaw = num(d.v[0], S.tyaw);
  for (let i = 0; i < PARTS.length; i++) S.f[i] = clamp(num(d.v[1 + i], S.f[i]), 0, 1);
  S.max = clamp(num(d.v[8]), 0, 1e6);
  S.moving = d.v[9] ? 1 : 0;
  S.stag = G.time + clamp(num(d.v[10]), 0, 5);
  S.lives = clamp(num(d.n), 0, 99);
  // measured by the host that said it: taking over must not measure again and hand out new lives
  if (S.max) S.sized = true;
}
function onMinis(d) {
  if (!S || X.host || !Array.isArray(d.v)) return;
  minis.forEach((m, i) => {
    const hp = clamp(num(d.v[i * 3 + 2]), 0, 1);
    m.tx = num(d.v[i * 3]); m.tz = num(d.v[i * 3 + 1]);
    if (!(m.hp > 0)) { m.x = m.tx; m.z = m.tz; }
    m.hp = hp;
  });
}

function size() {
  let n = 0;
  for (const p of X.people()) n += p.bot ? .6 : 1;
  S.max = Math.round((2600 + 1900 * Math.max(1, n)) * HARD[levelNow()]);
  if (!S.deadAt && !down.size) S.lives = 3 + 2 * Math.max(1, X.people().filter(p => !p.bot).length);
}
// kept on the map, `edge` metres in
const inX = (x, edge = 1) => r1(clamp(x, edge - G.world.bounds.x, G.world.bounds.x - edge));
const inZ = (z, edge = 1) => r1(clamp(z, edge - G.world.bounds.z, G.world.bounds.z - edge));
// the every ten seconds one
function huge() {
  const up = [...G.players.values()].filter(standing);
  if (!up.length) return;
  const k = BIGS[S.bigs++ % BIGS.length], p = pick(up);
  if (k == 'leap') {
    S.busy = G.time + 3.2;
    X.send('batk', { k, p: [r1(S.x), 0, r1(S.z)], q: [inX(p.p.x, 5), 0, inZ(p.p.z, 5)] });
  } else if (k == 'carpet') {
    // a line of rockets that sweeps right through somebody
    const a = rr(0, PI), v = [];
    for (let i = -5; i <= 6; i++) v.push(inX(p.p.x + Math.cos(a) * i * 3.5), inZ(p.p.z + Math.sin(a) * i * 3.5));
    S.busy = G.time + 2.4;
    X.send('batk', { k: 'rain', v, n: Math.random() * 1e6 | 0, i: 1 });
  } else X.send('batk', { k });
}
// buildings that go one after the other
function demolish(dt) {
  if (!S.wreck.length || (S.wreckT -= dt) > 0) return;
  S.wreckT = .16;
  G.weapons?.explode?.(A.copy(S.wreck.shift()), 4.2, 0, null, 'mechwreck');
}
const ringOf = (x, z, y, r, n) => Array.from({ length: n }, (_, i) => V(x + Math.cos(i / n * PI * 2) * r, y, z + Math.sin(i / n * PI * 2) * r));
// host: a new phase changes the place. First the high spots go, later the ground burns
function rearrange(ph) {
  if (ph == 2) S.wreck.push(...X.spot('high').slice(0, 10).map(p => p.clone().setY(p.y + .5)));
  else {
    S.wreck.push(...ringOf(S.x, S.z, 1.5, 12, 10));
    const v = [];
    for (let i = 0; i < FIRES; i++) { const a = i / FIRES * PI * 2 + Math.random(), r = rr(8, 18); v.push(inX(S.x + Math.cos(a) * r), inZ(S.z + Math.sin(a) * r)); }
    X.send('batk', { k: 'fire', v });
  }
}
// somebody who is down wants a rocket on it
function strike(d, from) {
  const p = P(d.a);
  if (!X.host || !S || S.deadAt || !S.max || !p || p.owner !== from || p.alive || G.time < (S.strikes.get(p.id) || 0)) return;
  S.strikes.set(p.id, G.time + STRIKE_EVERY - .2);
  const live = PARTS.map((_, i) => i).filter(i => S.f[i] > 0 && (i != CORE || broken() >= CORE));
  if (live.length) X.send('batk', { k: 'strike', a: p.id, i: pick(live) });
}
function askStrike() {
  const me = G.self(), I = G.input;
  if (!me || me.alive || S.deadAt || G.time < S.cool || !G.canPlay() || !(I?.fireHit || I?.jumpHit)) return;
  S.cool = G.time + STRIKE_EVERY;
  X.ask('bc', { a: me.id });
}
function warn(word) {
  if (!S) return;
  S.word = word;
  S.wordT = G.time + 1.4;
}
function setFires(v) {
  S.fires = [];
  for (let i = 0; i + 1 < Math.min(v.length, FIRES * 2); i += 2) {
    const x = num(v[i]), z = num(v[i + 1]), y = G.world.ground(x, z, 3);
    if (isFinite(y)) S.fires.push({ x, z, y });
  }
}
function gift() {
  X.say('Supply drop', 'Big guns for everybody');
  for (const p of G.players.values()) {
    if (!standing(p)) continue;
    G.fx?.confetti?.(A.copy(p.p).setY(p.p.y + 3), 20);
    if (G.mine(p) && !p.power) G.rules.give(p, Math.random() < .5 ? 'piano' : 'blackhole');
  }
}

// ---------- what it does, on every page ----------
const pos = a => Array.isArray(a) && a.length == 3 && a.every(x => typeof x == 'number' && isFinite(x));
function onAttack(d) {
  if (!S || atks.length > 20) return;
  if (d.k == 'gift') return gift();
  if (d.k == 'fire') { if (Array.isArray(d.v)) { setFires(d.v); warn('The floor burns'); } return; }
  const a = { k: d.k, at: G.time, done: {}, t: 0, p: V(), q: V(), tick: 0 };
  if (pos(d.p)) a.p.fromArray(d.p);
  if (pos(d.q)) a.q.fromArray(d.q);
  if (d.k == 'rain') {
    if (!Array.isArray(d.v)) return;
    a.seed = num(d.n) | 0;
    a.marks = [];
    for (let i = 0; i + 1 < Math.min(d.v.length, 24); i += 2) {
      const x = num(d.v[i]), z = num(d.v[i + 1]);
      a.marks.push({ x, z, y: G.world.ground(x, z, 60), t: 1.6 + i * .07, hit: false });
    }
    play('whistle');
    warn(d.i ? 'Take cover!' : 'Move!');
  } else if (d.k == 'grab') { a.b = d.b; if (d.b === G.me) warn('Run!'); }
  else if (d.k == 'laser') { play('orbital_charge'); warn('Laser!'); }
  else if (d.k == 'leap') { play('siren'); warn('Get clear!'); }
  else if (d.k == 'stomp') warn('Jump!');
  else if (d.k == 'shot') { play('zap', a.p); G.fx?.explode?.(a.p, 1.3, { quiet: true }); }
  else if (d.k == 'strike' && Number.isInteger(d.i) && PARTS[d.i]) { a.by = d.a; a.i = d.i; play('whistle'); }
  else return;
  atks.push(a);
}
// hurt the players I own within reach of a place
function blow(x, z, y, r, dmg, w, up = 10) {
  for (const p of G.players.values()) {
    if (!standing(p) || !G.mine(p)) continue;
    const dx = p.p.x - x, dz = p.p.z - z, d = Math.hypot(dx, dz);
    if (d > r || Math.abs(p.p.y - y) > r + 1.5) continue;
    G.rules.hit(p, dmg, { w, dir: [dx / (d || 1), .8, dz / (d || 1)], knock: up });
  }
}
function land(p, r) {
  G.fx?.explode?.(p, r);
  G.fx?.shake?.(clamp(.35 - G.cam.position.distanceTo(p) * .008, 0, .35));
}
function acts(dt) {
  M.beam.visible = M.beamIn.visible = M.line.visible = false;
  for (const o of M.marks) o.visible = false;
  for (const o of M.rockets) o.visible = false;
  for (const o of M.balls) o.visible = false;
  for (const o of M.rings) o.visible = false;
  let ring = 0, mark = 0, rocket = 0, fire = 0;
  S.look = null;
  S.arm = S.leg = S.gun = S.crouch = S.y = 0;
  for (let i = atks.length; i--;) {
    const a = atks[i], t = a.t = G.time - a.at;
    let done = t > 5;
    if (a.k == 'leap') leaping(a, t, M.marks[mark++], dt);
    else if (a.k == 'strike') {
      const o = t < .7 && M.rockets[rocket++];
      mid(targets[a.i], A);
      if (o) { o.visible = true; o.position.set(A.x, A.y + (.7 - t) * 40, A.z); o.rotation.y = t * 12; o.scale.setScalar(2); }
      else if (t >= .7) {
        done = true;
        land(A, 3);
        if (X.host && P(a.by)) harm(a.by, a.i, S.max * .008);
      }
    } else if (a.k == 'stomp') {
      if (t < .9) S.leg = t / .9;
      else {
        if (!a.bang) {
          a.bang = true;
          play('stone', a.p);
          G.fx?.shake?.(clamp(.6 - G.cam.position.distanceTo(a.p) * .01, 0, .6));
          G.fx?.ring?.(A.copy(a.p).setY(.3), 12, .5, C.white, true);
        }
        const r = (t - .9) * 14, o = M.rings[ring++];
        if (o) { o.visible = true; o.position.set(a.p.x, .6, a.p.z); o.scale.setScalar(Math.max(.1, r)); o.material.opacity = clamp(1.4 - r / 18, 0, .9); }
        if (r < 18 && (a.tick -= dt) <= 0) {
          a.tick = .05;
          for (let k = 0; k < 6; k++) {
            const q = rr(0, PI * 2), x = a.p.x + Math.cos(q) * r, z = a.p.z + Math.sin(q) * r;
            if (k % 2) G.fx?.puff?.({ p: V(x, .3, z), v: V(Math.cos(q) * 3, rr(1, 3), Math.sin(q) * 3), s: rr(.4, .8), c: C.white, c2: '#c9b199', life: .45 });
            else G.fx?.cube?.({ p: V(x, .3, z), v: V(Math.cos(q) * 4, rr(5, 10), Math.sin(q) * 4), s: rr(.2, .45), c: k % 4 ? '#8a6a44' : C.light, life: rr(.5, .9), g: 24, fl: .1 });
          }
        }
        for (const p of G.players.values()) {
          if (a.done[p.id] || !standing(p) || !G.mine(p) || p.p.y > 1.8) continue;
          const dx = p.p.x - a.p.x, dz = p.p.z - a.p.z, d = Math.hypot(dx, dz);
          if (Math.abs(d - r) > 1.3) continue;
          a.done[p.id] = 1;
          G.rules.hit(p, 26, { w: 'slam', dir: [dx / (d || 1), .9, dz / (d || 1)], knock: 17 });
        }
        done = r > 22;
      }
    } else if (a.k == 'rain') {
      done = true;
      for (let j = 0; j < a.marks.length; j++) {
        const m = a.marks[j], left = m.t - t;
        if (left > 0) {
          done = false;
          const o = M.marks[mark++], r = left < .8 && M.rockets[rocket++];
          if (o) { o.visible = true; o.position.set(m.x, m.y + .12 + j * .003, m.z); o.scale.setScalar(2.6 * (1 + .1 * Math.sin(t * 16))); }
          if (r) { r.visible = true; r.position.set(m.x, m.y + left * 34, m.z); r.rotation.y = t * 8; r.scale.setScalar(1); }
        } else if (!m.hit) {
          m.hit = true;
          A.set(m.x, m.y + .4, m.z);
          land(A, 2.4);
          G.world.blast?.(A, 2, a.seed + j);
          blow(m.x, m.z, m.y, 3, 30, 'meteor');
        }
      }
    } else if (a.k == 'laser') {
      const k = clamp((t - .9) / 2.2, 0, 1);
      A.lerpVectors(a.p, a.q, k);
      S.look = B.copy(A);
      if (t < .9) {
        M.line.visible = true; M.line.position.copy(a.p).y = .2; M.line.lookAt(a.q.x, .2, a.q.z); M.line.scale.set(1 + .6 * Math.sin(t * 20), 1, a.p.distanceTo(a.q));
      } else if (t < 3.1) {
        T.set(0, 1.35, 1.5).applyMatrix4(M.head.matrixWorld);
        const len = T.distanceTo(A), w = .32 + .06 * Math.sin(t * 50);
        for (const [o, s] of [[M.beam, w], [M.beamIn, w * .4]]) { o.visible = true; o.position.copy(T); o.lookAt(A); o.scale.set(s, s, len); }
        if ((a.tick -= dt) <= 0) {
          a.tick = .2;
          G.fx?.smoke?.({ p: A.clone().setY(.3), v: V(0, 3, 0), s: .6, c: '#fff6e8', c2: '#8f8296', life: .6 });
          blow(A.x, A.z, 1, 2.1, 9, 'flame', 3);
          if (X.host) G.weapons?.explode?.(T2.copy(A).setY(Math.max(.5, A.y)), 1.5, 0, null, 'zsmash');
          for (let k = 0; k < 3; k++) G.fx?.cube?.({ p: A.clone(), v: V(rr(-6, 6), rr(5, 11), rr(-6, 6)), s: rr(.12, .3), c: k ? C.dark : C.orange, life: rr(.5, 1), g: 22, fl: .1 });
        }
      } else done = true;
    } else if (a.k == 'grab') {
      const p = P(a.b);
      done = !p || t > 2.3;
      S.arm = clamp(t / .9, 0, 1) * clamp((2.5 - t) * 3, 0, 1);
      if (p && G.mine(p) && t > .9 && p.alive) {
        // it only gets who is still close: run
        if (a.got === undefined) { a.got = Math.hypot(p.p.x - S.x, p.p.z - S.z) < 10 && p.p.y < 9 && !G.vehicles?.of?.(p.id); if (a.got) play('clank', p.p); }
        if (a.got && t < 2) {
          T.set(-.25, -5.2, .3).applyMatrix4(M.armR.matrixWorld);
          p.p.set(T.x, Math.max(0, T.y - 1.4), T.z); p.v.set(0, 0, 0);
        } else if (a.got && !a.thrown) {
          a.thrown = true;
          T.set(-Math.sin(S.yaw) * 24, 17, -Math.cos(S.yaw) * 24);
          p.v.set(0, 0, 0);
          if (p.id === G.me && G.player?.knock) G.player.knock(T.clone()); else { p.v.copy(T); p.ground = false; }
          G.rules.hit(p, 25, { w: 'fling' });
          play('boing', p.p);
        }
      }
    } else if (a.k == 'shot') {
      const k = t / 1.1;
      S.gun = clamp(1.4 - t, 0, 1);
      if (k < 1) {
        const o = M.balls[fire++], m = M.marks[mark++];
        if (o) {
          o.visible = true; o.position.lerpVectors(a.p, a.q, k).y += 12 * k * (1 - k); o.rotation.set(t * 9, t * 7, 0);
          if ((a.tick -= dt) <= 0) { a.tick = .05; G.fx?.puff?.({ p: o.position.clone(), s: rr(.4, .7), heat: 1.7, c: C.yel, c2: C.orange, life: .25 }); }
        }
        if (m) { m.visible = true; m.position.set(a.q.x, a.q.y + .14, a.q.z); m.scale.setScalar(2.4); }
      } else {
        done = true;
        A.copy(a.q).y += .4;
        land(A, 2);
        if (X.host) G.weapons?.explode?.(A, 2.2, 0, null, 'zsmash');
        blow(a.q.x, a.q.z, a.q.y, 2.8, 18, 'meteor');
      }
    }
    if (done) atks.splice(i, 1);
  }
}

// crouch, jetpacks up, come down where the ring is, and the ground shakes
function leaping(a, t, mark, dt) {
  if (t < .9) S.crouch = t / .9;
  const k = clamp((t - .9) / 1.2, 0, 1);
  S.x = S.tx = a.p.x + (a.q.x - a.p.x) * k;
  S.z = S.tz = a.p.z + (a.q.z - a.p.z) * k;
  S.y = Math.sin(k * PI) * 18;
  if (mark && k < 1) { mark.visible = true; mark.position.set(a.q.x, .2, a.q.z); mark.scale.setScalar(8 * (1 + .06 * Math.sin(t * 18))); }
  if (k > 0 && k < 1) {
    if ((a.tick -= dt) <= 0) {
      a.tick = .06;
      for (const s of [-1.5, 1.5]) G.fx?.smoke?.({ p: V(S.x + s, S.y + 1, S.z), v: V(0, -9, 0), s: 1, c: '#ff9a1f', c2: '#8f8296', life: .5 });
    }
    return;
  }
  if (k < 1) return;
  G.fx?.shake?.(.7);
  for (const q of ringOf(a.q.x, a.q.z, 1, 5, 7)) G.fx?.explode?.(q, 3);
  blow(a.q.x, a.q.z, 0, 8, 34, 'slam', 18);
  if (X.host) S.wreck.push(...ringOf(a.q.x, a.q.z, 2, 6, 6));
  // from here on it is a stomp that has just landed
  a.k = 'stomp';
  a.at = G.time - .9;
  a.p.copy(a.q);
}
function burn(dt) {
  const tick = (S.burnT -= dt) <= 0;
  if (tick) S.burnT = .5;
  M.fires.forEach((o, i) => {
    const f = !S.deadAt && S.fires[i];
    o.visible = !!f;
    if (!f) return;
    o.position.set(f.x, f.y + .1 + i * .004, f.z);
    o.scale.setScalar(2.6 + .25 * Math.sin(G.time * 9 + i));
    if (!tick) return;
    for (let k = 0; k < 4; k++) G.fx?.puff?.({ p: V(f.x + rr(-2, 2), f.y + .3, f.z + rr(-2, 2)), v: V(0, rr(3, 6), 0), s: rr(.4, .9), heat: 1.6, c: '#ffcb1f', c2: '#ff5a1e', life: rr(.3, .6) });
    blow(f.x, f.z, f.y, 2.6, 7, 'flame', 4);
  });
}

// ---------- drawing ----------
function tumble(q, dt) {
  q.off += dt;
  const o = q.o;
  if (o.position.y > 1) { q.v.y -= 22 * dt; o.position.addScaledVector(q.v, dt); o.rotation.x += q.w.x * dt; o.rotation.z += q.w.z * dt; }
  else { o.position.y = 1; if (q.v.y < -8) { q.v.y *= -.35; q.v.x *= .5; q.v.z *= .5; o.position.y = 1.05; play('clank', o.position); land(o.position, 2); } }
  if (q.off > 6) o.scale.setScalar(Math.max(.001, 7 - q.off));
  if (q.off > 7) o.visible = false;
}
function pose(dt) {
  const R = M.root, t = G.time, dead = S.deadAt ? t - S.deadAt : 0;
  S.walk += S.moving && !S.deadAt ? dt * 3.5 : 0;
  const sw = S.moving ? Math.sin(S.walk) : 0, stag = clamp((S.stag - t) * 2, 0, 1);
  R.position.set(S.x, S.y, S.z);
  R.rotation.set(Math.min(.35, dead * dead * .08), S.yaw + PI, dead ? Math.sin(t * 25) * .04 : 0, 'YXZ');
  M.body.position.y = Math.abs(sw) * .3 - stag * .5 - S.crouch * 1.2 + Math.sin(t * 2) * .06;
  // dying: the head takes off and the arms give up
  const up = Math.max(0, dead - 1.4), out = Math.max(0, dead - .8);
  M.head.position.y = 4.25 + up * up * 16;
  M.armL.position.set(3 + out * out * 5, 3.1 + out * 4 - out * out * 4, 0);
  M.armR.position.set(-M.armL.position.x, M.armL.position.y, 0);
  M.legL.rotation.x = sw * .38;
  M.legR.rotation.x = -sw * .38 - S.leg * .9;
  M.torso.rotation.set(stag * .35 + S.arm * .2, sw * .08, stag * Math.sin(t * 20) * .06);
  M.armL.rotation.x = -sw * .35 - S.gun * .8;
  M.armR.rotation.x = sw * .35 - S.arm * 1.25 - S.gun * .8;
  let turn = Math.sin(t * .7) * .25, nod = 0;
  if (S.look) {
    const a = Math.atan2(S.look.x - S.x, S.look.z - S.z) - (S.yaw + PI);
    turn = clamp(Math.atan2(Math.sin(a), Math.cos(a)), -1, 1);
    nod = clamp(Math.atan2(10, Math.hypot(S.look.x - S.x, S.look.z - S.z)), 0, .7);
  }
  M.head.rotation.set(nod, turn + up * 12, 0, 'YXZ');
  M.eyes.visible = !S.deadAt && (phase() < 3 || Math.sin(t * 14) > -.6);
  const open = broken() >= CORE;
  M.lids.forEach((lid, i) => { const k = i ? 1 : -1; lid.position.x += (k * (.5 + (open ? 1.35 : 0)) - lid.position.x) * Math.min(1, dt * 3); });
  R.updateMatrixWorld(true);
  // a part with nothing left comes off
  PARTS.forEach((info, i) => {
    const q = parts[i], h = targets[i];
    if (S.f[i] > 0) {
      T.set(0, 0, 0).applyMatrix4(q.o.matrixWorld);
      at(h, T.x, T.y, T.z);
      h.alive = !S.deadAt && (i != CORE || open);
    } else {
      h.alive = false;
      if (!q.off) {
        M.fx.attach(q.o);
        q.off = .001;
        q.v.set(rr(-6, 6), rr(8, 13), rr(-6, 6)); q.w.set(rr(-6, 6), 0, rr(-6, 6));
        land(q.o.position, 3.6);
        G.fx?.confetti?.(q.o.position, 30);
        play('clank', q.o.position);
        if (!S.deadAt && GONE[info.n]) X.say(GONE[info.n], i < CORE && broken() < CORE ? `${CORE - broken()} to go` : '');
      }
      if (dt) tumble(q, dt);
    }
    // smoke from where something was, or is badly hurt
    if (dt && !S.boomed && S.f[i] < .35 && i != CORE && Math.random() < dt * 5) {
      T.set(...info.at).applyMatrix4(q.parent.matrixWorld);
      G.fx?.smoke?.({ p: T.clone(), v: V(rr(-1, 1), rr(2, 4), rr(-1, 1)), s: rr(.4, .8), c: '#8f8296', c2: '#3a2d44', life: rr(.7, 1.2) });
    }
  });
  ARMOUR.forEach(([name, local], i) => {
    const h = targets[PARTS.length + i];
    T.set(...local).applyMatrix4(M[name].matrixWorld);
    at(h, T.x, T.y, T.z);
    h.alive = !S.deadAt;
  });
}
function helpers(dt) {
  minis.forEach((m, i) => {
    const o = M.minis[i], alive = m.hp > 0 && !S.deadAt;
    if (m.was && !alive) { A.set(m.x, 1, m.z); G.fx?.explode?.(A, 1.2); }
    m.was = alive;
    o.visible = m.t.alive = alive;
    if (!alive) return;
    if (!X.host) { const k = Math.min(1, dt * 8); m.x += (m.tx - m.x) * k; m.z += (m.tz - m.z) * k; }
    const y = G.world.ground(m.x, m.z, 3), hop = Math.abs(Math.sin(G.time * 9 + i)) * .25;
    let near = 1e9;
    for (const p of G.players.values()) {
      if (!standing(p)) continue;
      const dx = p.p.x - m.x, dz = p.p.z - m.z, d = Math.hypot(dx, dz);
      if (d < near) { near = d; m.yaw = Math.atan2(dx, dz); }
      if (d < 1.6 && Math.abs(p.p.y - y) < 2 && G.time > m.bite) {
        m.bite = G.time + 1;
        play('clank', A.set(m.x, y + 1, m.z));
        for (let k = 0; k < 8; k++) G.fx?.spark?.({ p: B.set(p.p.x, p.p.y + 1.4, p.p.z), v: V(rr(-8, 8), rr(-2, 9), rr(-8, 8)), c: k % 2 ? C.yel : C.white, s: rr(.6, 1.1), line: 1, life: .22, g: 14 });
        G.fx?.puff?.({ p: V((m.x + p.p.x) / 2, y + 1.2, (m.z + p.p.z) / 2), s: .5, life: .2, heat: 1.5, c: C.yel, c2: C.orange });
        if (G.mine(p)) G.rules.hit(p, 9, { w: 'slam', dir: [dx / (d || 1), .6, dz / (d || 1)], knock: 9 });
      }
    }
    // it jumps at whoever it swipes
    const lunge = Math.max(0, m.bite - G.time - .75) * 4;
    o.position.set(m.x + Math.sin(m.yaw) * lunge * .6, y + hop + lunge * .5, m.z + Math.cos(m.yaw) * lunge * .6);
    o.rotation.x = lunge * .5;
    o.rotation.y = m.yaw;
    m.t.p.set(m.x, y + 1 - 1.35 * m.t.scale, m.z);
  });
}
function update(dt) {
  if (!S || !(dt > 0)) return;
  if (X.host) lead(dt);
  else {
    const k = Math.min(1, dt * 6);
    S.x += (S.tx - S.x) * k; S.z += (S.tz - S.z) * k;
    S.yaw += Math.atan2(Math.sin(S.tyaw - S.yaw), Math.cos(S.tyaw - S.yaw)) * k;
  }
  if (!S.deadAt && health() <= 0) { S.deadAt = G.time; atks.length = 0; S.wreck.length = 0; X.say('It is down', 'Stand back'); play('stone', A.set(S.x, 6, S.z)); }
  if (S.deadAt) dying(dt);
  flush(dt);
  askStrike();
  acts(dt);
  burn(dt);
  pose(dt);
  helpers(dt);
  // nobody walks through its legs
  for (const p of G.players.values()) {
    if (S.deadAt || S.y > 1 || !standing(p) || !G.mine(p) || p.p.y > 5 || G.vehicles?.of?.(p.id)) continue;
    const dx = p.p.x - S.x, dz = p.p.z - S.z, d = Math.hypot(dx, dz);
    if (d < 2.4) { p.p.x = S.x + (d > .01 ? dx / d : 1) * 2.4; p.p.z = S.z + (d > .01 ? dz / d : 0) * 2.4; }
  }
  const ph = phase();
  if (ph != S.phase) {
    if (ph > S.phase && !S.deadAt) {
      X.say(ph == 2 ? 'Now it is angry' : 'The core is open', ph == 2 ? 'There goes the neighbourhood' : 'Finish it');
      play('countdown');
      G.fx?.shake?.(.5);
      if (X.host) rearrange(ph);
    }
    S.phase = ph;
  }
  let n = 0;
  for (const [id, d] of down) {
    const p = P(id), o = M.downs[n];
    if (!p || p.alive && G.time - d.at > 1) { down.delete(id); continue; }
    if (d.up || p.alive || !o) continue;
    n++;
    o.visible = true; o.position.set(d.x, d.y + .15, d.z); o.rotation.y = G.time * 2; o.scale.setScalar(1.4 + .12 * Math.sin(G.time * 5) + d.lift * .6);
  }
  for (; n < M.downs.length; n++) M.downs[n].visible = false;
}

// bigger and faster bangs, then one that is far too big
function dying(dt) {
  const t = G.time - S.deadAt;
  if (t < FINALE) {
    if (Math.random() < dt * (6 + t * 8)) land(A.set(S.x + rr(-3, 3), rr(1, 11), S.z + rr(-3, 3)), rr(1.5, 2.5 + t));
    return;
  }
  if (S.boomed) return;
  S.boomed = true;
  M.root.visible = false;
  G.fx?.explode?.(A.set(S.x, 5, S.z), 16);
  for (const q of ringOf(S.x, S.z, 3, 7, 8)) { G.fx?.explode?.(q, 4); G.fx?.confetti?.(q, 40); }
  for (const p of X.people()) G.fx?.banana?.(A.set(S.x, 8, S.z), 16, p.id);
  X.say('KABOOM', `+${PAY_WIN} bananas`);
  play('win');
}

// ---------- going down and coming back ----------
function onDie(d) {
  const p = S && P(d.id);
  if (!p || !pos(d.p)) return;
  // bots spend no lives, or a person is out through no fault of their own
  const out = S.lives <= 0;
  if (!out && !p.bot) S.lives--;
  const y = G.world.ground(d.p[0], d.p[2], d.p[1] + .5);
  if (p.id !== G.me && !p.bot && G.self()?.alive) G.ui?.toast?.('Stand in the ring to lift ' + p.name, C.cyan);
  down.set(p.id, { x: d.p[0], y: y > d.p[1] - 4 ? y : d.p[1], z: d.p[2], at: G.time, up: false, out, lift: 0 });
}
// somebody stood by long enough
function onUp(d) {
  const p = S && P(d.a), q = p && down.get(p.id);
  if (!q || q.up || p.alive) return;
  q.up = true;
  if (!q.out && !p.bot) S.lives++;
  play('power', V(q.x, q.y, q.z));
  X.put(p, V(q.x, q.y + .05, q.z), p.yaw);
}
// on the ground but coming back by myself
const soon = p => !!down.get(p.id) && (!down.get(p.id).out || down.get(p.id).up);
const fireTaken = p => !!p && !p.alive && down.has(p.id);
const deadText = p => (down.get(p.id)?.out && !down.get(p.id).up ? 'A friend can get you up' : '');
function respawn(p) {
  const q = down.get(p.id);
  if (q?.up) return { p: V(q.x, q.y + .05, q.z), yaw: p.yaw };
  if (q?.out) return false;
}

// ---------- the end ----------
function over(late) {
  if (!S) return late ? { win: [] } : null;
  if (S.deadAt) {
    if (!late && G.time - S.deadAt < FINALE + 2.5) return null;
    const win = X.people().map(p => p.id);
    if (!S.paid) { S.paid = true; for (const id of win) X.add(id, PAY_WIN); }
    return { win };
  }
  if (late) return { win: [] };
  const all = X.people();
  if (G.time - S.began < 8 || !all.length || all.some(p => p.alive || !down.get(p.id)?.out || down.get(p.id).up)) return null;
  return { win: [] };
}

// ---------- bots ----------
function bot(b) {
  if (!S || S.deadAt) return null;
  let foe = null, near = 1e9;
  for (const q of G.extra) {
    if (!q.alive || q.dud) continue;
    const l = Math.hypot(q.p.x - b.p.x, q.p.z - b.p.z) - (q.ghost ? 0 : 12);
    if (l < near) { near = l; foe = q; }
  }
  let friend = null;
  for (const [id, d] of down) if (!d.up && id !== b.id && Math.hypot(d.x - b.p.x, d.z - b.p.z) < 18 && P(id) && !P(id).alive) { friend = d; break; }
  const bad = danger(b.p), w = G.world.bounds;
  if (bad) {
    const dx = b.p.x - bad.x, dz = b.p.z - bad.z, d = Math.hypot(dx, dz) || 1;
    botGo.set(clamp(b.p.x + dx / d * 7, -w.x + 2, w.x - 2), 0, clamp(b.p.z + (d > .1 ? dz / d : 1) * 7, -w.z + 2, w.z - 2));
    botGo.y = G.world.ground(botGo.x, botGo.z, b.p.y + 1);
  } else if (friend) botGo.set(friend.x, friend.y, friend.z);
  else {
    // round it, not under it, and not all the same way
    const n = b.id.charCodeAt(b.id.length - 1), a = Math.atan2(b.p.x - S.x, b.p.z - S.z) + (n % 2 ? .35 : -.35), r = 10 + n % 4 * 3;
    botGo.set(clamp(S.x + Math.sin(a) * r, -w.x + 2, w.x - 2), 0, clamp(S.z + Math.cos(a) * r, -w.z + 2, w.z - 2));
    botGo.y = G.world.ground(botGo.x, botGo.z, b.p.y + 1);
  }
  return { go: botGo.clone(), at: foe, fire: !!foe, run: !!bad };
}
// a warning on the floor near this place, the middle of it
function danger(p) {
  const near = (q, r) => Math.hypot(p.x - q.x, p.z - q.z) < r;
  for (const a of atks) {
    if (a.k == 'leap' && near(a.q, 9)) return a.q;
    if (a.k == 'shot' && near(a.q, 3)) return a.q;
    if (a.k == 'rain') { const m = a.marks.find(q => !q.hit && near(q, 3.2)); if (m) return m; }
  }
  return S.fires.find(f => near(f, 3.5)) || null;
}

// ---------- late joiners ----------
function snapshot() {
  if (!S) return null;
  return {
    x: r1(S.x), z: r1(S.z), yaw: +S.yaw.toFixed(2), f: S.f.map(f => +f.toFixed(3)), max: S.max, lives: S.lives, dead: S.deadAt ? 1 : 0,
    down: [...down].map(([id, d]) => [id, r1(d.x), r1(d.y), r1(d.z), d.out ? 1 : 0]),
    minis: minis.map(m => [r1(m.x), r1(m.z), +m.hp.toFixed(2)]),
    fires: S.fires.flatMap(f => [r1(f.x), r1(f.z)]),
  };
}
function restore(s) {
  if (!S || !s || typeof s != 'object' || !Array.isArray(s.f)) return;
  S.x = S.tx = clamp(num(s.x), -60, 60); S.z = S.tz = clamp(num(s.z), -60, 60); S.yaw = S.tyaw = num(s.yaw);
  S.f = PARTS.map((_, i) => clamp(num(s.f[i], 1), 0, 1));
  S.max = clamp(num(s.max), 0, 1e6); S.lives = clamp(num(s.lives) | 0, 0, 99);
  S.phase = phase();
  S.began = G.time - 8;
  S.cd = 12;
  S.big = 18;
  S.sized = true;
  if (s.dead) S.deadAt = G.time;
  if (Array.isArray(s.fires)) setFires(s.fires);
  // what is gone already does not blow off again for me
  parts.forEach((q, i) => { if (!(S.f[i] > 0)) { q.off = 8; q.o.visible = false; } });
  down.clear();
  for (const e of Array.isArray(s.down) ? s.down.slice(0, 8) : []) {
    if (Array.isArray(e) && P(e[0])) down.set(e[0], { x: num(e[1]), y: num(e[2]), z: num(e[3]), at: G.time, up: false, out: !!e[4], lift: 0 });
  }
  (Array.isArray(s.minis) ? s.minis : []).slice(0, MINIS).forEach((e, i) => {
    const m = minis[i];
    m.x = m.tx = num(e?.[0]); m.z = m.tz = num(e?.[1]); m.hp = clamp(num(e?.[2]), 0, 1);
  });
}

// ---------- on the screen ----------
const svg = d => `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">${d}</svg>`;
const ICON = {
  cannon: svg('<path d="M3 8h11V6.500h4V8h3v8h-3v1.500h-4V16H3Zm-2 1h1v6H1Z"/>'),
  rocket: svg('<path d="M12 2c3.500 2.700 4.500 7 3.500 12h-7C7.500 9 8.500 4.700 12 2ZM8 12l-3.500 4v3.500L8.500 16Zm8 0 3.500 4v3.500L15.500 16ZM9.500 15.500h5L12 22Z"/>'),
  knee: svg('<path d="M5 3h14l2 5-2 11-7 3-7-3L3 8Zm3 6v2.500h8V9Zm1.500 5v2.500h5V14Z"/>'),
  core: svg('<path fill-rule="evenodd" d="M12 2l8.700 5v10L12 22l-8.700-5V7Zm0 5.500a4.500 4.500 0 1 0 .01 0Z"/>'),
};
const HEART = icon('heart', '');
function makeHud(root) {
  const e = document.createElement('div');
  e.className = 'vb';
  e.innerHTML = `<div class="vb-top box"><b>Mech</b><span class="vb-bar"><i></i></span><span class="vb-lives">${HEART}<b></b></span></div><div class="vb-parts">${PARTS.map(q => `<i>${ICON[q.n]}<s></s></i>`).join('')}</div><div class="vb-down box" hidden><b></b><span class="vb-bar"><i></i></span><em>Shoot: rocket strike</em></div><div class="vb-warn box" hidden></div>`;
  root.append(e);
  const q = s => e.querySelector(s);
  hud = { bar: q('.vb-top .vb-bar i'), lives: q('.vb-lives b'), parts: [...e.querySelectorAll('.vb-parts i')], down: q('.vb-down'), downT: q('.vb-down b'), downFill: q('.vb-down .vb-bar i'), hint: q('.vb-down em'), warn: q('.vb-warn'), box: q('.vb-parts') };
}
const put = (e, k) => { k = Math.round(clamp(k, 0, 1) * 200) / 200; if (e._k !== k) { e._k = k; e.style.transform = `translateX(${(k - 1) * 100}%)`; } };
const write = (e, v) => { if (e._t !== v) { e._t = v; e.textContent = v; } };
function draw() {
  if (!hud || !S) return;
  friendSign();
  put(hud.bar, health());
  write(hud.lives, '' + S.lives);
  const open = broken() >= CORE;
  // the parts show when one takes a hit, then make room
  const sig = S.f.map(f => Math.ceil(f * 20)).join() + open;
  if (hud.sig !== sig) { hud.sig = sig; hud.until = G.time + 5; }
  const rest = G.time > hud.until || G.time < hud.until - 6;
  if (hud.rest !== rest) { hud.rest = rest; hud.box.classList.toggle('rest', rest); }
  hud.parts.forEach((e, i) => {
    const f = S.f[i], c = f <= 0 ? 'off' : i == CORE && !open ? 'shut' : f < .4 ? 'low' : '';
    if (e.className !== c) e.className = c;
    const s = e.lastElementChild, k = Math.round(f * 40) / 40;
    if (s._k !== k) { s._k = k; s.style.transform = `scaleX(${k})`; }
  });
  const me = G.self(), d = me && !me.alive && down.get(me.id);
  if (hud.down.hidden == !!d) hud.down.hidden = !d;
  if (d) {
    write(hud.downT, d.lift > 0 ? 'Getting up' : d.out ? 'Out' : 'Down');
    put(hud.downFill, d.lift);
    write(hud.hint, G.time < S.cool ? 'Reloading' : 'Shoot: rocket strike');
  }
  const word = me?.alive && !S.deadAt && G.time < S.wordT ? S.word : '';
  if (hud.warn.hidden == !!word) hud.warn.hidden = !word;
  if (word) write(hud.warn, word);
}

export default {
  coop: true, delay: DOWN,
  // friends can not hurt each other
  allow: () => false,
  start, stop, update, onDie, respawn, soon, fireTaken, deadText, over, bot, snapshot, restore, draw,
  hud: makeHud,
  asks: ['bh', 'bc'],
  on: { bh: hits, bc: strike, bs: onState, bm: onMinis, batk: onAttack, bup: onUp },
};
