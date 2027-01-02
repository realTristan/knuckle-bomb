// A boss every five waves, each with a trick of its own, then mixed. The host runs the tricks (they are special moves,
// see moves.js) and says what has to be seen or heard with zboss. The entrance, the weak spot and the copied gun are
// drawn on every page from what the zombie is doing.
import * as THREE from 'three';
import { V, arr, rr, pick, WEAPONS } from '../core.js';
import { Batch, mats } from '../world/build.js';
import { KINDS } from './kinds.js';
import * as moves from './moves.js';
import * as more from './moves2.js';
import * as waves from './waves.js';
import { bite, sight, turn } from './brain.js';

const ORDER = ['chief', 'mole', 'bride', 'baby', 'mirror', 'ringmaster', 'doctor', 'bigfoam'], PRIZE = ['nuke', 'blackhole', 'piano'];
let G, api, group = null, marks = [], gun = null, gunW = '', cars = [];
const worn = new Map();
const seen = new Map(), fallen = [], booms = [];
const flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const round = p => [+p.x.toFixed(2), +p.y.toFixed(2), +p.z.toFixed(2)];

// wave 5, 10 and so on bring one each, later they come back in another order. Where the newest open area has a boss
// of its own, that one takes every other turn
export function pickFor(wave) {
  const i = Math.max(0, Math.round(wave / 5) - 1), n = ORDER.length;
  if (i % 2) {
    const theirs = waves.opened(wave).flatMap(a => ORDER.filter(k => KINDS[k].home?.some(h => a.name.toLowerCase().includes(h))));
    if (theirs.length) return theirs[theirs.length - 1];
  }
  return ORDER[i < n ? i : (i * 3 + (i / n | 0)) % n];
}

// ---------- the tricks, on the host ----------
// from above, at where somebody will be
function lob(z, p, k, height, speed) {
  const from = V(z.p.x, z.p.y + height, z.p.z), t = .6 + flat(z.p, p.p) / speed;
  const x = p.p.x + p.v.x * t * .5, zz = p.p.z + p.v.z * t * .5;
  G.send('zboss', { id: z.id, k, p: round(from), aim: round(V(x, G.world.ground(x, zz, p.p.y + 1), zz)), t: +t.toFixed(2) });
}
const randomFoe = () => pick([...G.players.values()].filter(api.standing));

// roars, then runs you over
function chief(z, b, p, d, busy, dt) {
  const m = moves.mind(z);
  m.charge ??= G.time + 6;
  if (z.sk != 'charge') {
    if (busy || !p || z.act == 'swing' || z.act == 'rise' || G.time < m.charge || d < 8 || d > 24 || !sight(z, p)) return false;
    moves.start(z, 'charge');
    m.hit = new Set();
  }
  if (busy) { moves.stop(z, 1); m.charge = G.time + 6; return false; }
  const was = z.sp;
  moves.passes(z, dt, 1);
  z.act = z.sp < .35 ? 'walk' : 'run';
  if (was < .35) {
    if (p) { turn(z, p.p.x - z.p.x, p.p.z - z.p.z, dt * 9); m.dx = -Math.sin(z.yaw); m.dz = -Math.cos(z.yaw); }
    z.v.set(0, 0, 0);
  } else {
    z.v.set(m.dx * 15, Math.max(-20, z.v.y - 25 * dt), m.dz * 15);
    z.p.addScaledVector(z.v, dt);
    const c = G.world.collide(z.p, .75, 3, z.v);
    for (const q of G.players.values()) {
      if (m.hit.has(q.id) || !api.standing(q) || flat(q.p, z.p) > 2.8 || Math.abs(q.p.y - z.p.y) > 3) continue;
      m.hit.add(q.id);
      bite(q, 28, z.p, 30);
    }
    if (c.wallN && c.wallN.x * m.dx + c.wallN.z * m.dz < -.5) { z.sp = 1; G.send('zstomp', { p: arr(z.p) }); }
  }
  if (z.sp >= 1) {
    moves.stop(z, 1);
    // angry once half gone
    m.charge = G.time + (z.hp < z.maxHp / 2 ? 6 : 11);
    b.cool = G.time + .8;
    b.at = -1;
  }
  return 'own';
}
// burrows, and comes up right under somebody
function mole(z, b, p, d, busy, dt) {
  const m = moves.mind(z);
  if (z.sk != 'under') {
    if (busy || !p || z.act == 'swing' || z.act == 'rise' || !z.ground || G.time < m.cool || d < 4 || d > 60) return false;
    moves.start(z, 'under');
  }
  z.st = {};
  z.v.set(0, 0, 0);
  const was = z.sp;
  if (z.sp < .22) z.sp = Math.min(.22, z.sp + dt * .4);
  else if (z.sp < .7) {
    z.sp = Math.min(.69, z.sp + dt * .1);
    if (p) {
      const l = flat(z.p, p.p), k = l > .01 ? Math.min(1, 11 * dt / l) : 0;
      z.p.x += (p.p.x - z.p.x) * k;
      z.p.z += (p.p.z - z.p.z) * k;
      z.p.y = G.world.ground(z.p.x, z.p.z, p.p.y + 1);
      turn(z, p.p.x - z.p.x, p.p.z - z.p.z, 1);
    }
    // there, or long enough: it stops and rumbles, time to step aside
    if (!p || flat(z.p, p.p) < .8 || z.sp >= .69) z.sp = .7;
  } else {
    z.sp = Math.min(1, z.sp + dt * (z.sp < .78 ? .08 : .7));
    if (was < .78 && z.sp >= .78) {
      G.send('zstomp', { p: arr(z.p) });
      for (const q of G.players.values()) if (api.standing(q) && flat(q.p, z.p) < 3.4 && Math.abs(q.p.y - z.p.y) < 3) bite(q, 34, V(q.p.x, q.p.y - 2, q.p.z), 24);
    }
    if (z.sp >= 1) {
      moves.stop(z, rr(4, 6) * (z.hp < z.maxHp / 2 ? .6 : 1));
      b.cool = G.time + 1;
      b.at = -1;
      b.pathT = G.time;
      z.ground = true;
    }
  }
  return 'own';
}
// raises the fallen again
const wail = moves.special('wail', () => rr(6, 9), d => d < 40 && fallen.length > 0 && api.alive() < 27, (z, p, dt) => {
  if (!moves.passes(z, dt, .6)) return;
  const l = [];
  while (l.length < 4 && fallen.length && api.alive() < 29) {
    const f = fallen.pop();
    const at = V(f.p[0], G.world.ground(f.p[0], f.p[2], f.p[1] + 1), f.p[2]);
    api.make(f.k, at);
    l.push(round(at));
  }
  G.send('zboss', { id: z.id, k: 'raise', l });
});
// throws cars
const heave = moves.special('heave', () => rr(3.5, 5.5), d => d > 7 && d < 40, (z, p, dt) => {
  if (moves.passes(z, dt, .6) && p) lob(z, p, 'car', 3.2 * z.scale, 20);
});
// holds your own weapon against you, and once half gone it mixes everybody's
const copy = moves.special('copy', () => rr(1.5, 3), d => d < 34, (z, p, dt) => {
  const m = moves.mind(z), first = z.sp <= .011;
  moves.passes(z, dt, 1);
  const half = z.hp < z.maxHp / 2;
  if (first || half && (m.mixT -= dt) <= 0) {
    const src = half ? randomFoe() : p, w = src && (WEAPONS[src.w]?.power ? src.load[0] : src.w);
    m.mixT = 1.3;
    m.t = 0;
    if (w && (w != z.mw || first)) G.send('zboss', { id: z.id, k: 'copy', w });
  }
  const t = p && api.standing(p) ? p : randomFoe();
  if (!t) return;
  turn(z, t.p.x - z.p.x, t.p.z - z.p.z, dt * 8);
  if (z.sp < .22 || (m.t -= dt) > 0) return;
  const D = G.weapons?.defs?.[z.mw];
  if (D && Number.isFinite(D.speed)) { m.t = .8; lob(z, t, 'lob', 2 * z.scale, 20); return; }
  m.t = .3;
  if (!sight(z, t)) return;
  const miss = Math.random() < .35;
  if (!miss) bite(t, 6, z.p, 2);
  G.send('zboss', { id: z.id, k: 'shot', p: round(V(z.p.x - Math.sin(z.yaw) * 1.8, z.p.y + 1.7 * z.scale, z.p.z - Math.cos(z.yaw) * 1.8)), aim: round(V(t.p.x + (miss ? rr(-2, 2) : 0), t.p.y + 1.5, t.p.z + (miss ? rr(-2, 2) : 0))) });
});

// ---------- the bosses of the areas ----------
// each has a few tricks, each a move of its own: when it may, and what happens `at` that point of it. They take turns
function tricks(list, rest) {
  return (z, b, p, d, busy, dt) => {
    const m = moves.mind(z);
    let t = list.find(t => t.sk == z.sk);
    if (!t) {
      if (busy || !p || z.act == 'swing' || z.act == 'rise' || z.act == 'hurt' || G.time < m.cool || !sight(z, p)) return false;
      const may = list.filter(t => t.may(d, z));
      if (!may.length) return false;
      t = may[(m.turn = (m.turn || 0) + 1) % may.length];
      moves.start(z, t.sk);
    }
    if (busy) { moves.stop(z, rest); return false; }
    if (p && z.sp < t.at) turn(z, p.p.x - z.p.x, p.p.z - z.p.z, dt * 6);
    t.during?.(z, dt);
    if (moves.passes(z, dt, t.at) && p) t.go(z, p);
    if (z.sp >= 1) moves.stop(z, rest * (z.hp < z.maxHp / 2 ? .6 : 1) * rr(.8, 1.2));
    return true;
  };
}
const ahead = (z, p) => (-(p.p.x - z.p.x) * Math.sin(z.yaw) - (p.p.z - z.p.z) * Math.cos(z.yaw)) / (flat(p.p, z.p) || 1);
const count = k => api.list.reduce((n, z) => n + (z.alive && z.k == k ? 1 : 0), 0);

const ringmaster = tricks([
  // the whip: everybody in front, thrown back
  { sk: 'whip', at: .5, may: d => d < 10, go: z => {
    G.send('zfx', { k: 'whip', id: z.id, p: round(z.p) });
    for (const q of G.players.values()) if (api.standing(q) && flat(q.p, z.p) < 10.5 && Math.abs(q.p.y - z.p.y) < 3 && ahead(z, q) > .75) bite(q, 20, z.p, 24);
  } },
  { sk: 'cannon', at: .6, may: d => d > 7 && d < 40, go: (z, p) => more.lob(z, p, 'ball', 2.3, 18) },
  { sk: 'summon', at: .6, may: () => count('clown') < 5, go: z => more.children(z, 'clown', 3) },
], 3);
const doctor = tricks([
  { sk: 'needle', at: .6, may: d => d > 3 && d < 30, go: (z, p) => {
    for (const a of [-.22, 0, .22]) {
      const dx = p.p.x - z.p.x, dz = p.p.z - z.p.z, c = Math.cos(a), s = Math.sin(a);
      more.lob(z, { p: V(z.p.x + dx * c - dz * s, p.p.y, z.p.z + dx * s + dz * c), v: p.v }, 'needle', 2.2, 19);
    }
  } },
  // heals itself for as long as the tank on its back is left alone
  { sk: 'inject', at: 1, may: (d, z) => z.hp < z.maxHp * .8, go: () => {}, during: (z, dt) => { z.hp = Math.min(z.maxHp, z.hp + z.maxHp * .025 * dt); } },
  { sk: 'summon', at: .6, may: () => count('nurse') < 2, go: z => more.children(z, 'nurse', 2) },
], 3);
const pound = tricks([
  { sk: 'pound', at: .6, may: d => d < 7, go: z => {
    G.send('zstomp', { p: arr(z.p) });
    for (const q of G.players.values()) if (api.standing(q) && q.p.y < z.p.y + 1.6 && q.p.distanceTo(z.p) < 7.5) bite(q, 26, z.p, 20);
  } },
], 2);
// three stages: pounds in its foam, runs you over without the head, leaps about without the suit
function bigfoam(z, b, p, d, busy, dt) {
  const stage = z.hp < z.maxHp * .33 ? 2 : z.hp < z.maxHp * .66 ? 1 : 0;
  if (stage > z.off && !['charge', 'leap', 'perch'].includes(z.sk)) {
    z.off = stage;
    moves.stop(z, 1.5);
  }
  return (z.off == 0 ? pound : z.off == 1 ? chief : moves.MOVE.jumper)(z, b, p, d, busy, dt);
}

// ---------- what the host said ----------
const push = q => { const s = api.D(); if (s.shots.length < 40) s.shots.push(q); };
function onBoss(d, from) {
  if (!api.on() || !api.fromHost(from)) return;
  const z = G.zombies.get(d.id);
  if (d.k == 'copy') {
    if (!z || !Object.hasOwn(WEAPONS, d.w)) return;
    z.mw = d.w;
    G.assets?.want?.(d.w);
    G.fx?.pop?.(WEAPONS[d.w].n, V(z.p.x, z.p.y + 3.4 * z.scale, z.p.z), 26, '#4be1ff');
    G.fx?.ring?.(V(z.p.x, z.p.y + 2 * z.scale, z.p.z), 3, .4, '#dff6ff', 0);
    G.audio?.play?.('zombie_ghost', { p: z.p, pitch: 1.6 });
  } else if ((d.k == 'car' || d.k == 'lob') && d.p && d.aim) {
    const a = V(...d.p);
    push({ k: d.k == 'car' ? 'car' : 'goo', from: a, to: V(...d.aim), p: a.clone(), at: G.time, t: Math.max(.1, d.t || 1) });
    if (d.k == 'car') { G.fx?.ring?.(V(d.aim[0], d.aim[1] + .1, d.aim[2]), 3.6, d.t || 1, '#ff5a3c', 1); G.audio?.play?.('zombie_throw', { p: a, pitch: .55 }); } else G.audio?.play?.('zombie_spit', { p: a, vol: .8 });
  } else if (d.k == 'shot' && d.p && d.aim) {
    const a = V(...d.p);
    G.fx?.tracer?.(a, V(...d.aim), '#8feaff', 1.1);
    G.fx?.puff?.({ p: a, s: .4, life: .14, heat: 1.5 });
    G.audio?.play?.(z?.mw || 'pistol', { p: a, vol: .6 });
  } else if (d.k == 'raise' && Array.isArray(d.l)) {
    for (const p of d.l) {
      G.fx?.ring?.(V(p[0], p[1] + .15, p[2]), 3, .7, '#dff6ff', 1);
      for (let i = 0; i < 6; i++) G.fx?.smoke?.({ p: V(p[0] + rr(-.5, .5), p[1] + i * .5, p[2] + rr(-.5, .5)), v: V(0, rr(1, 3), 0), s: rr(.4, .8), life: rr(.5, 1), c: '#f4fbff', c2: '#b9c4ff' });
    }
    if (z) G.audio?.play?.('zombie_ghost', { p: z.p, pitch: .7 });
  }
}
// who fell while the bride is about
export function died(d) {
  if (KINDS[d.k]?.boss || !Array.isArray(d.p) || !api.list.some(z => z.k == 'bride' && z.alive)) return;
  if (fallen.length >= 12) fallen.shift();
  fallen.push({ k: d.k, p: d.p });
}
// the reward, on every page: breath for everybody, and the host drops something big where it fell
// a crate falls onto the highest floor, so not under a roof: where the chief went down, or the nearest place under the sky
function openSpot(p) {
  for (let r = 0; r <= 12; r += 2) for (let i = 0; i < (r ? 12 : 1); i++) {
    const a = i * .524, x = p[0] + Math.cos(a) * r, z = p[2] + Math.sin(a) * r, y = G.world.ground(x, z, p[1] + 1);
    if (G.world.ground(x, z, 200) - y < .5 && G.world.free?.(V(x, y + .05, z)) !== false && !G.world.map?.shut?.(x, z)) return [x, y, z];
  }
  return p;
}
export function beaten(d, wave) {
  if (!KINDS[d.k]?.boss || !Array.isArray(d.p)) return;
  for (const p of G.players.values()) if (p.alive && !G.zombies.isDown(p)) p.hp = p.maxHp;
  // it comes apart in a string of blasts
  for (let i = 0; i < 7; i++) booms.push({ at: G.time + i * .22, p: V(d.p[0] + rr(-2.5, 2.5), d.p[1] + rr(.5, 4), d.p[2] + rr(-2.5, 2.5)), r: i == 6 ? 7 : rr(2.5, 4) });
  (G.zombies?.say || G.ui?.banner)?.(`${KINDS[d.k].n} is down`, 'Grab the crate');
  G.fx?.confetti?.(V(d.p[0], d.p[1] + 3, d.p[2]), 90);
  G.fx?.shake?.(.7);
  G.audio?.play?.('zombie_secret', { own: true });
  if (!api.rules()) return;
  const [x, y, z] = openSpot(d.p);
  G.send('crate', { i: 300 + wave, p: [+x.toFixed(2), +y.toFixed(2), +z.toFixed(2)], k: pick(PRIZE) });
}

// ---------- what they wear: sculpted in the space of the head (chin at 0, crown at about 1) and of the body (from the hips) ----------
const WEAR = {
  mole: {
    head: b => {
      b.ball('#ffc21a', .6, 0, .84, -.04, .06, .68); b.cyl('#ffc21a', .68, .72, .09, 0, .8, -.02, .04, 18); b.box('#d98f00', .16, .14, .9, 0, 1.22, -.04, .03);
      b.cyl('#8d93a8', .19, .22, .22, 0, 1.04, .55, .04, 12, [Math.PI / 2, 0, 0]); b.ball('#fff6b0', .14, 0, 1.04, .68, 0);
      b.ball('#ff7aa8', .17, 0, .34, .6, .04, .8);
      for (const s of [-1, 1]) for (const y of [.26, .36]) b.beam('#241a38', .018, [s * .12, .33, .66], [s * .62, y, .52], 0, 5);
    },
    body: b => { b.box('#6b4a2e', 1.05, .18, .8, 0, .16, 0, .05); b.box('#ffc21a', .2, .2, .08, 0, .16, .42, .025); b.cyl('#8d93a8', .24, .24, .7, 0, .82, -.55, .05, 12); b.cyl('#ee2f78', .12, .12, .14, 0, 1.24, -.55, .03, 10); },
  },
  bride: {
    head: b => {
      b.ball('#ffffff', .62, 0, .7, -.14, .045, .82);
      for (const [x, y, z, r] of [[-.42, .3, -.34, .3], [.42, .3, -.34, .3], [0, .22, -.48, .38], [-.34, -.08, -.5, .3], [.34, -.08, -.5, .3], [0, -.3, -.56, .34]]) b.ball('#eef2ff', r, x, y, z, .035, 1.15);
      for (let i = 0; i < 7; i++) { const a = -1.2 + i * .4; b.ball(i % 2 ? '#ff7aa8' : '#ffd23d', .11, Math.sin(a) * .54, 1.02 + Math.cos(a) * .12, .16 + Math.cos(a) * .1, .025); }
    },
    body: b => {
      b.cyl('#f4f6ff', .5, .82, .42, 0, .04, 0, .045, 18); b.cyl('#ffffff', .74, 1.04, .42, 0, -.34, 0, .045, 18); b.cyl('#eef2ff', .98, 1.2, .3, 0, -.68, 0, .045, 18);
      for (let i = 0; i < 12; i++) b.ball('#ffffff', .15, Math.sin(i * .524) * 1.14, -.82, Math.cos(i * .524) * 1.14, .025, .8);
      b.box('#c98ad9', .96, .14, .72, 0, .24, 0, .035);
      for (const [x, y] of [[0, .68], [-.17, .58], [.17, .58], [-.08, .82], [.1, .8]]) b.ball('#ee2f78', .14, x, y, .58, .025);
      b.beam('#1fa35a', .06, [0, .6, .56], [0, .24, .52], .025, 6);
    },
  },
  baby: {
    head: b => {
      b.beam('#5a3a22', .055, [0, 1.06, 0], [.08, 1.34, .04], .02, 6); b.beam('#5a3a22', .05, [.08, 1.34, .04], [.28, 1.3, .06], .02, 6); b.ball('#5a3a22', .07, .28, 1.22, .07, .02);
      b.cyl('#4be1ff', .24, .24, .09, 0, .2, .6, .035, 14, [Math.PI / 2, 0, 0]); b.ball('#ffcb1f', .13, 0, .2, .69, .03);
      for (const s of [-1, 1]) b.ball('#ff8fa8', .14, s * .42, .36, .42, 0, .7);
    },
    body: b => {
      b.ball('#ffffff', .68, 0, .06, 0, .05, .72); b.box('#dfe6f2', 1.2, .16, .95, 0, .34, 0, .045);
      for (const s of [-1, 1]) b.box('#4be1ff', .28, .18, .1, s * .34, .3, .5, .025);
      b.ball('#ffcb1f', .11, 0, .2, .66, .03);
      b.box('#ee2f78', .66, .34, .08, 0, .98, .52, .035, [-.12, 0, 0]);
    },
  },
  mirror: {
    head: b => {
      b.cyl('#ffc21a', .56, .56, .14, 0, .52, .5, .05, 18, [Math.PI / 2, 0, 0]); b.cyl('#bfefff', .43, .43, .06, 0, .52, .59, .025, 18, [Math.PI / 2, 0, 0]);
      b.beam('#ffffff', .05, [-.22, .62, .64], [-.02, .8, .64], 0, 6); b.beam('#ffffff', .03, [-.16, .46, .64], [.14, .74, .64], 0, 6);
      for (let i = 0; i < 8; i++) { const a = i * .785; b.ball('#ffe27a', .09, Math.sin(a) * .58, .52 + Math.cos(a) * .58, .5, .025); }
    },
    body: b => {
      for (const s of [-1, 1]) for (const [dx, h, tilt] of [[0, .7, .45], [.24, .5, .9]]) b.cyl('#bfefff', 0, .17, h, s * (.72 + dx), 1.32, -.1, .03, 5, [0, 0, -s * tilt]);
      b.box('#dff6ff', .52, .6, .08, 0, .8, .5, .035, [0, 0, .785]);
    },
  },
};
function part(draw) {
  const b = new Batch();
  draw(b);
  const o = b.mesh(mats.decor);
  o.matrixAutoUpdate = false;
  o.frustumCulled = false;
  group.add(o);
  return o;
}
const drop = o => { o.removeFromParent(); o.traverse(c => c.geometry?.dispose()); };
function undress(id) {
  const w = worn.get(id);
  if (!w) return;
  drop(w.head);
  drop(w.body);
  worn.delete(id);
}
// look.js calls this as it draws one, with the places of its head and body
export function wear(z, head, torso) {
  const set = WEAR[z.k];
  if (!set || !mats.decor) return;
  let w = worn.get(z.id);
  if (!w) worn.set(z.id, w = { head: part(set.head), body: part(set.body) });
  w.head.matrix.copy(head);
  w.body.matrix.copy(torso);
  w.head.matrixWorldNeedsUpdate = w.body.matrixWorldNeedsUpdate = true;
  w.seen = true;
}
// the baby's toys: a little car
function makeCar() {
  const b = new Batch();
  b.box('#ee2f78', 2.6, .7, 1.4, 0, 0, 0, .08); b.box('#ee2f78', 1.4, .6, 1.25, -.2, .6, 0, .07); b.box('#bfefff', .6, .36, 1.3, -.5, .65, 0, .025); b.box('#bfefff', .5, .36, 1.3, .18, .65, 0, .025);
  for (const x of [-.85, .85]) for (const z of [-.72, .72]) { b.cyl('#241a38', .38, .38, .26, x, -.34, z, .05, 12, [Math.PI / 2, 0, 0]); b.cyl('#cfd8ea', .16, .16, .3, x, -.34, z, 0, 8, [Math.PI / 2, 0, 0]); }
  for (const z of [-.45, .45]) b.ball('#fff6b0', .15, 1.32, .08, z, .03);
  b.box('#8d93a8', .18, .2, 1.5, 1.34, -.25, 0, .03);
  const o = b.mesh(mats.decor);
  group.add(o);
  return o;
}
function drawCars() {
  let n = 0;
  for (const q of api.D().shots) {
    if (q.k != 'car' || n >= 6 || !mats.decor) continue;
    const o = cars[n] ||= makeCar();
    o.position.copy(q.p);
    o.rotation.set((G.time - q.at) * 5, (G.time - q.at) * 3, .3);
    o.visible = true;
    n++;
  }
  for (; n < cars.length; n++) cars[n].visible = false;
}

// ---------- on every page ----------
function blasts() {
  while (booms.length && G.time >= booms[0].at) {
    const b = booms.shift();
    G.fx?.explode?.(b.p, b.r);
    G.fx?.confetti?.(b.p, 24);
  }
}
function entrance(z) {
  const s = seen.get(z.id);
  if (!s) {
    // show: this page saw it climb out, so it gets the burst at the end of that too
    seen.set(z.id, { next: 0, show: z.act == 'rise' });
    // somebody who joins in the middle of a fight does not get the show
    if (z.act != 'rise') return;
    const weak = KINDS[z.k].weak;
    G.ui?.banner?.(KINDS[z.k].n, z.k == 'bigfoam' ? 'Pop its head' : weak == 'head' ? 'Shoot the head' : weak == 'back' ? 'Shoot the back' : '');
    G.audio?.play?.('zombie_chief', { own: true });
    return;
  }
  if (z.act != 'rise' && s.show) {
    s.show = false;
    G.fx?.explode?.(V(z.p.x, z.p.y + 1, z.p.z), 5);
    G.fx?.ring?.(V(z.p.x, z.p.y + .2, z.p.z), 12, .6, '#ee2f78', 1);
    G.fx?.shake?.(.8);
  }
  if (z.act != 'rise' || G.time < s.next) return;
  s.next = G.time + .4;
  G.fx?.ring?.(V(z.p.x, z.p.y + .15, z.p.z), 4 + z.scale * 2, .5, '#ee2f78', 1);
  G.fx?.shake?.(.35);
  for (let i = 0; i < 10; i++) G.fx?.cube?.({ p: V(z.p.x + rr(-1.5, 1.5), z.p.y + .2, z.p.z + rr(-1.5, 1.5)), v: V(rr(-4, 4), rr(5, 12), rr(-4, 4)), s: rr(.2, .45), c: pick(['#6b4a2e', '#8a6a44', '#ee2f78']), life: rr(.6, 1.2), g: 20, b: .4, fl: z.p.y + .1 });
}
// a pulsing target where it hurts most
function mark(z, o) {
  const back = KINDS[z.k].weak == 'back', s = z.scale, out = (back ? .68 : .36) * s * (back ? 1 : -1);
  o.position.set(z.p.x + Math.sin(z.yaw) * out, z.p.y + (back ? 1.75 : 2.85) * s, z.p.z + Math.cos(z.yaw) * out);
  o.quaternion.copy(G.cam.quaternion);
  o.scale.setScalar((1 + Math.sin(performance.now() / 120) * .18) * s * .55);
  o.visible = true;
}
function holding(z) {
  const w = z?.mw;
  if (!w || !G.assets.has(w)) { if (gun) gun.visible = false; return; }
  if (!gun) { gun = G.assets.mesh(w); gunW = w; group.add(gun); }
  if (gunW != w) { G.assets.swap(gun, w); gunW = w; }
  const fx = -Math.sin(z.yaw), fz = -Math.cos(z.yaw);
  gun.position.set(z.p.x + fx * 1.5 - fz * .8, z.p.y + 1.6 * z.scale, z.p.z + fz * 1.5 + fx * .8);
  gun.rotation.y = z.yaw;
  gun.scale.setScalar(2.4);
  gun.visible = true;
}
export function update() {
  group.visible = true;
  let n = 0, mirror = null;
  for (const z of api.list) {
    if (!z.alive || !KINDS[z.k].boss) continue;
    entrance(z);
    if (z.k == 'mirror') mirror = z;
    if (n < marks.length && z.act != 'rise' && !moves.gone(z) && !(z.k == 'bigfoam' && !z.off)) mark(z, marks[n++]);
  }
  for (; n < marks.length; n++) marks[n].visible = false;
  holding(mirror);
  drawCars();
  blasts();
  // not drawn just now (underground): hidden. Gone for good: thrown away
  for (const [id, w] of worn) {
    if (!w.seen && !G.zombies.get(id)) undress(id);
    else { w.head.visible = w.body.visible = w.seen; w.seen = false; }
  }
}

// ---------- module ----------
export function clear() {
  seen.clear();
  fallen.length = booms.length = 0;
  for (const id of [...worn.keys()]) undress(id);
  reset();
}
export function reset() { if (group) group.visible = false; }
export function init(g, a) {
  G = g;
  api = a;
  Object.assign(moves.MOVE, { chief, mole, bride: wail, baby: heave, mirror: copy, ringmaster, doctor, bigfoam });
  group = new THREE.Group();
  group.visible = false;
  G.scene.add(group);
  const flatm = color => new THREE.MeshBasicMaterial({ color, depthWrite: false, transparent: true });
  const dot = new THREE.CircleGeometry(.24, 20), ring = new THREE.RingGeometry(.36, .52, 24), ink = new THREE.RingGeometry(.52, .62, 24), inner = new THREE.RingGeometry(.24, .36, 24);
  const paint = [flatm('#ffe23d'), flatm('#ee2f78'), flatm('#1c1230'), flatm('#fff6e6')];
  marks = [0, 1].map(() => {
    const o = new THREE.Group();
    [[dot, paint[0]], [ring, paint[1]], [ink, paint[2]], [inner, paint[3]]].forEach(([geo, m]) => { const q = new THREE.Mesh(geo, m); q.renderOrder = 8; o.add(q); });
    o.visible = false;
    group.add(o);
    return o;
  });
  G.on('zboss', onBoss);
}
