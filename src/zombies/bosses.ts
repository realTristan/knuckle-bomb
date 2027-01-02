// A boss every five waves, each with a trick of its own, then mixed. The host runs the tricks (they are special moves,
// see moves.js) and says what has to be seen or heard with zboss. The entrance, the weak spot and the copied gun are
// drawn on every page from what the zombie is doing.
// Called by zombies.ts: init (which also adds the boss tricks to moves.MOVE), update, died, beaten, clear, reset;
// director.ts asks pickFor. State: what the bride can raise (host only), blasts to come, marks and the mirror's gun.
// Careful: a new boss needs KINDS (boss, weak), ORDER (its place matters for pickFor), a body in bodies/ and a move.
import * as THREE from 'three';
import { V, arr, rr, pick, WEAPONS } from '../core.ts';
import { Batch, mats } from '../world/build.ts';
import { KINDS } from './kinds.ts';
import * as moves from './moves.ts';
import * as more from './moves2.ts';
import * as waves from './waves.ts';
import { bite, sight, turn } from './brain.ts';

const ORDER = ['chief', 'mole', 'bride', 'baby', 'mirror', 'ringmaster', 'doctor', 'bigfoam'],
  PRIZE = ['nuke', 'blackhole', 'piano'];
let G,
  api,
  group = null,
  marks = [],
  gun = null,
  gunW = '';
const cars = [];
const seen = new Map(),
  fallen = [],
  booms = [];
const flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const round = (p) => [+p.x.toFixed(2), +p.y.toFixed(2), +p.z.toFixed(2)];

// wave 5, 10 and so on bring one each, later they come back in another order. Every other turn goes to the boss of the
// newest open area, but only the first time: once it has been, the order goes on, or that one would come for ever
export function pickFor(wave) {
  const n = ORDER.length,
    met = new Set();
  let k = ORDER[0];
  for (let i = 0; i <= Math.max(0, Math.round(wave / 5) - 1); i++) {
    k = ORDER[i < n ? i : (i * 3 + ((i / n) | 0)) % n];
    if (i % 2) {
      const own = waves
        .opened((i + 1) * 5)
        .flatMap((a) => ORDER.filter((o) => KINDS[o].home?.some((h) => a.name.toLowerCase().includes(h))))
        .pop();
      if (own && !met.has(own)) {
        k = own;
      }
    }
    met.add(k);
  }
  return k;
}

// ---------- the tricks, on the host ----------
// from above, at where somebody will be
function lob(z, p, k, height, speed) {
  const from = V(z.p.x, z.p.y + height, z.p.z),
    t = 0.6 + flat(z.p, p.p) / speed;
  const x = p.p.x + p.v.x * t * 0.5,
    zz = p.p.z + p.v.z * t * 0.5;
  G.send('zboss', {
    id: z.id,
    k,
    p: round(from),
    aim: round(V(x, G.world.ground(x, zz, p.p.y + 1), zz)),
    t: +t.toFixed(2),
  });
}
const randomFoe = () => pick([...G.players.values()].filter(api.standing));

// roars, then runs you over
function chief(z, b, p, d, busy, dt) {
  const m = moves.mind(z);
  m.charge ??= G.time + 6;
  if (z.sk != 'charge') {
    if (busy || !p || z.act == 'swing' || z.act == 'rise' || G.time < m.charge || d < 8 || d > 24 || !sight(z, p)) {
      return false;
    }
    moves.start(z, 'charge');
    m.hit = new Set();
  }
  if (busy) {
    moves.stop(z, 1);
    m.charge = G.time + 6;
    return false;
  }
  const was = z.sp;
  moves.passes(z, dt, 1);
  z.act = z.sp < 0.35 ? 'walk' : 'run';
  if (was < 0.35) {
    if (p) {
      turn(z, p.p.x - z.p.x, p.p.z - z.p.z, dt * 9);
      m.dx = -Math.sin(z.yaw);
      m.dz = -Math.cos(z.yaw);
    }
    z.v.set(0, 0, 0);
  } else {
    z.v.set(m.dx * 15, Math.max(-20, z.v.y - 25 * dt), m.dz * 15);
    z.p.addScaledVector(z.v, dt);
    const c = G.world.collide(z.p, 0.75, 3, z.v);
    for (const q of G.players.values()) {
      if (m.hit.has(q.id) || !api.standing(q) || flat(q.p, z.p) > 2.8 || Math.abs(q.p.y - z.p.y) > 3) {
        continue;
      }
      m.hit.add(q.id);
      bite(q, 28, z.p, 30);
    }
    if (c.wallN && c.wallN.x * m.dx + c.wallN.z * m.dz < -0.5) {
      z.sp = 1;
      G.send('zstomp', { p: arr(z.p) });
    }
  }
  if (z.sp >= 1) {
    moves.stop(z, 1);
    // angry once half gone
    m.charge = G.time + (z.hp < z.maxHp / 2 ? 6 : 11);
    b.cool = G.time + 0.8;
    b.at = -1;
  }
  return 'own';
}
// burrows, and comes up right under somebody
function mole(z, b, p, d, busy, dt) {
  const m = moves.mind(z);
  if (z.sk != 'under') {
    if (busy || !p || z.act == 'swing' || z.act == 'rise' || !z.ground || G.time < m.cool || d < 4 || d > 60) {
      return false;
    }
    moves.start(z, 'under');
  }
  z.st = {};
  z.v.set(0, 0, 0);
  const was = z.sp;
  if (z.sp < 0.22) {
    z.sp = Math.min(0.22, z.sp + dt * 0.4);
  } else if (z.sp < 0.7) {
    z.sp = Math.min(0.69, z.sp + dt * 0.1);
    if (p) {
      const l = flat(z.p, p.p),
        k = l > 0.01 ? Math.min(1, (11 * dt) / l) : 0;
      z.p.x += (p.p.x - z.p.x) * k;
      z.p.z += (p.p.z - z.p.z) * k;
      z.p.y = G.world.ground(z.p.x, z.p.z, p.p.y + 1);
      turn(z, p.p.x - z.p.x, p.p.z - z.p.z, 1);
    }
    // there, or long enough: it stops and rumbles, time to step aside
    if (!p || flat(z.p, p.p) < 0.8 || z.sp >= 0.69) {
      z.sp = 0.7;
    }
  } else {
    z.sp = Math.min(1, z.sp + dt * (z.sp < 0.78 ? 0.08 : 0.7));
    if (was < 0.78 && z.sp >= 0.78) {
      G.send('zstomp', { p: arr(z.p) });
      for (const q of G.players.values()) {
        if (api.standing(q) && flat(q.p, z.p) < 3.4 && Math.abs(q.p.y - z.p.y) < 3) {
          bite(q, 34, V(q.p.x, q.p.y - 2, q.p.z), 24);
        }
      }
    }
    if (z.sp >= 1) {
      moves.stop(z, rr(4, 6) * (z.hp < z.maxHp / 2 ? 0.6 : 1));
      b.cool = G.time + 1;
      b.at = -1;
      b.pathT = G.time;
      z.ground = true;
    }
  }
  return 'own';
}
// raises the fallen again
const wail = moves.special(
  'wail',
  () => rr(6, 9),
  (d) => d < 40 && fallen.length > 0 && api.alive() < 27,
  (z, p, dt) => {
    if (!moves.passes(z, dt, 0.6)) {
      return;
    }
    const l = [];
    while (l.length < 4 && fallen.length && api.alive() < 29) {
      const f = fallen.pop();
      const at = V(f.p[0], G.world.ground(f.p[0], f.p[2], f.p[1] + 1), f.p[2]);
      api.make(f.k, at);
      l.push(round(at));
    }
    G.send('zboss', { id: z.id, k: 'raise', l });
  },
);
// throws cars
const heave = moves.special(
  'heave',
  () => rr(3.5, 5.5),
  (d) => d > 7 && d < 40,
  (z, p, dt) => {
    if (moves.passes(z, dt, 0.6) && p) {
      lob(z, p, 'car', 3.2 * z.scale, 20);
    }
  },
);
// holds your own weapon against you, and once half gone it mixes everybody's
const copy = moves.special(
  'copy',
  () => rr(1.5, 3),
  (d) => d < 34,
  (z, p, dt) => {
    const m = moves.mind(z),
      first = z.sp <= 0.011;
    moves.passes(z, dt, 1);
    const half = z.hp < z.maxHp / 2;
    if (first || (half && (m.mixT -= dt) <= 0)) {
      const src = half ? randomFoe() : p,
        w = src && (WEAPONS[src.w]?.power ? src.load[0] : src.w);
      m.mixT = 1.3;
      m.t = 0;
      if (w && (w != z.mw || first)) {
        G.send('zboss', { id: z.id, k: 'copy', w });
      }
    }
    const t = p && api.standing(p) ? p : randomFoe();
    if (!t) {
      return;
    }
    turn(z, t.p.x - z.p.x, t.p.z - z.p.z, dt * 8);
    if (z.sp < 0.22 || (m.t -= dt) > 0) {
      return;
    }
    const D = G.weapons?.defs?.[z.mw];
    if (D && Number.isFinite(D.speed)) {
      m.t = 0.8;
      lob(z, t, 'lob', 2 * z.scale, 20);
      return;
    }
    m.t = 0.3;
    if (!sight(z, t)) {
      return;
    }
    const miss = Math.random() < 0.35;
    if (!miss) {
      bite(t, 6, z.p, 2);
    }
    G.send('zboss', {
      id: z.id,
      k: 'shot',
      p: round(V(z.p.x - Math.sin(z.yaw) * 1.8, z.p.y + 1.7 * z.scale, z.p.z - Math.cos(z.yaw) * 1.8)),
      aim: round(V(t.p.x + (miss ? rr(-2, 2) : 0), t.p.y + 1.5, t.p.z + (miss ? rr(-2, 2) : 0))),
    });
  },
);

// ---------- the bosses of the areas ----------
// each has a few tricks, each a move of its own: when it may, and what happens `at` that point of it. They take turns
function tricks(list, rest) {
  return (z, b, p, d, busy, dt) => {
    const m = moves.mind(z);
    let t = list.find((t) => t.sk == z.sk);
    if (!t) {
      if (busy || !p || z.act == 'swing' || z.act == 'rise' || z.act == 'hurt' || G.time < m.cool || !sight(z, p)) {
        return false;
      }
      const may = list.filter((t) => t.may(d, z));
      if (!may.length) {
        return false;
      }
      t = may[(m.turn = (m.turn || 0) + 1) % may.length];
      moves.start(z, t.sk);
    }
    if (busy) {
      moves.stop(z, rest);
      return false;
    }
    if (p && z.sp < t.at) {
      turn(z, p.p.x - z.p.x, p.p.z - z.p.z, dt * 6);
    }
    t.during?.(z, dt);
    if (moves.passes(z, dt, t.at) && p) {
      t.go(z, p);
    }
    if (z.sp >= 1) {
      moves.stop(z, rest * (z.hp < z.maxHp / 2 ? 0.6 : 1) * rr(0.8, 1.2));
    }
    return true;
  };
}
const ahead = (z, p) =>
  (-(p.p.x - z.p.x) * Math.sin(z.yaw) - (p.p.z - z.p.z) * Math.cos(z.yaw)) / (flat(p.p, z.p) || 1);
const count = (k) => api.list.reduce((n, z) => n + (z.alive && z.k == k ? 1 : 0), 0);

const ringmaster = tricks(
  [
    // the whip: everybody in front, thrown back
    {
      sk: 'whip',
      at: 0.5,
      may: (d) => d < 10,
      go: (z) => {
        G.send('zfx', { k: 'whip', id: z.id, p: round(z.p) });
        for (const q of G.players.values()) {
          if (api.standing(q) && flat(q.p, z.p) < 10.5 && Math.abs(q.p.y - z.p.y) < 3 && ahead(z, q) > 0.75) {
            bite(q, 20, z.p, 24);
          }
        }
      },
    },
    { sk: 'cannon', at: 0.6, may: (d) => d > 7 && d < 40, go: (z, p) => more.lob(z, p, 'ball', 2.3, 18) },
    { sk: 'summon', at: 0.6, may: () => count('clown') < 5, go: (z) => more.children(z, 'clown', 3) },
  ],
  3,
);
const doctor = tricks(
  [
    {
      sk: 'needle',
      at: 0.6,
      may: (d) => d > 3 && d < 30,
      go: (z, p) => {
        for (const a of [-0.22, 0, 0.22]) {
          const dx = p.p.x - z.p.x,
            dz = p.p.z - z.p.z,
            c = Math.cos(a),
            s = Math.sin(a);
          more.lob(z, { p: V(z.p.x + dx * c - dz * s, p.p.y, z.p.z + dx * s + dz * c), v: p.v }, 'needle', 2.2, 19);
        }
      },
    },
    // heals itself for as long as the tank on its back is left alone
    {
      sk: 'inject',
      at: 1,
      may: (d, z) => z.hp < z.maxHp * 0.8,
      go: () => {},
      during: (z, dt) => {
        z.hp = Math.min(z.maxHp, z.hp + z.maxHp * 0.025 * dt);
      },
    },
    { sk: 'summon', at: 0.6, may: () => count('nurse') < 2, go: (z) => more.children(z, 'nurse', 2) },
  ],
  3,
);
const pound = tricks(
  [
    {
      sk: 'pound',
      at: 0.6,
      may: (d) => d < 7,
      go: (z) => {
        G.send('zstomp', { p: arr(z.p) });
        for (const q of G.players.values()) {
          if (api.standing(q) && q.p.y < z.p.y + 1.6 && q.p.distanceTo(z.p) < 7.5) {
            bite(q, 26, z.p, 20);
          }
        }
      },
    },
  ],
  2,
);
// three stages: pounds in its foam, runs you over without the head, leaps about without the suit
function bigfoam(z, b, p, d, busy, dt) {
  const stage = (() => {
    if (z.hp < z.maxHp * 0.33) {
      return 2;
    }
    return z.hp < z.maxHp * 0.66 ? 1 : 0;
  })();
  if (stage > z.off && !['charge', 'leap', 'perch'].includes(z.sk)) {
    z.off = stage;
    moves.stop(z, 1.5);
  }
  return [pound, chief, moves.MOVE.jumper][Math.min(z.off, 2)](z, b, p, d, busy, dt);
}

// ---------- what the host said ----------
const push = (q) => {
  const s = api.D();
  if (s.shots.length < 40) {
    s.shots.push(q);
  }
};
function onBoss(d, from) {
  if (!api.on() || !api.fromHost(from)) {
    return;
  }
  const z = G.zombies.get(d.id);
  if (d.k == 'copy') {
    if (!z || !Object.hasOwn(WEAPONS, d.w)) {
      return;
    }
    z.mw = d.w;
    G.assets?.want?.(d.w);
    G.fx?.pop?.(WEAPONS[d.w].n, V(z.p.x, z.p.y + 3.4 * z.scale, z.p.z), 26, '#4be1ff');
    G.fx?.ring?.(V(z.p.x, z.p.y + 2 * z.scale, z.p.z), 3, 0.4, '#dff6ff', 0);
    G.audio?.play?.('zombie_ghost', { p: z.p, pitch: 1.6 });
  } else if ((d.k == 'car' || d.k == 'lob') && d.p && d.aim) {
    const a = V(...d.p);
    push({
      k: d.k == 'car' ? 'car' : 'goo',
      from: a,
      to: V(...d.aim),
      p: a.clone(),
      at: G.time,
      t: Math.max(0.1, d.t || 1),
    });
    if (d.k == 'car') {
      G.fx?.ring?.(V(d.aim[0], d.aim[1] + 0.1, d.aim[2]), 3.6, d.t || 1, '#ff5a3c', 1);
      G.audio?.play?.('zombie_throw', { p: a, pitch: 0.55 });
    } else {
      G.audio?.play?.('zombie_spit', { p: a, vol: 0.8 });
    }
  } else if (d.k == 'shot' && d.p && d.aim) {
    const a = V(...d.p);
    G.fx?.tracer?.(a, V(...d.aim), '#8feaff', 1.1);
    G.fx?.puff?.({ p: a, s: 0.4, life: 0.14, heat: 1.5 });
    G.audio?.play?.(z?.mw || 'pistol', { p: a, vol: 0.6 });
  } else if (d.k == 'raise' && Array.isArray(d.l)) {
    for (const p of d.l) {
      G.fx?.ring?.(V(p[0], p[1] + 0.15, p[2]), 3, 0.7, '#dff6ff', 1);
      for (let i = 0; i < 6; i++) {
        G.fx?.smoke?.({
          p: V(p[0] + rr(-0.5, 0.5), p[1] + i * 0.5, p[2] + rr(-0.5, 0.5)),
          v: V(0, rr(1, 3), 0),
          s: rr(0.4, 0.8),
          life: rr(0.5, 1),
          c: '#f4fbff',
          c2: '#b9c4ff',
        });
      }
    }
    if (z) {
      G.audio?.play?.('zombie_ghost', { p: z.p, pitch: 0.7 });
    }
  }
}
// who fell while the bride is about
export function died(d) {
  if (KINDS[d.k]?.boss || !Array.isArray(d.p) || !api.list.some((z) => z.k == 'bride' && z.alive)) {
    return;
  }
  if (fallen.length >= 12) {
    fallen.shift();
  }
  fallen.push({ k: d.k, p: d.p });
}
// the reward, on every page: breath for everybody, and the host drops something big where it fell
// a crate falls onto the highest floor, so not under a roof: where the chief went down, or the nearest place under the sky
function openSpot(p) {
  for (let r = 0; r <= 12; r += 2) {
    for (let i = 0; i < (r ? 12 : 1); i++) {
      const a = i * 0.524,
        x = p[0] + Math.cos(a) * r,
        z = p[2] + Math.sin(a) * r,
        y = G.world.ground(x, z, p[1] + 1);
      if (
        G.world.ground(x, z, 200) - y < 0.5 &&
        G.world.free?.(V(x, y + 0.05, z)) !== false &&
        !G.world.map?.shut?.(x, z)
      ) {
        return [x, y, z];
      }
    }
  }
  return p;
}
/** Every page, when a boss dies: heals all (not in Hardcore), string of blasts; the host drops the prize crate. */
export function beaten(d, wave) {
  if (!KINDS[d.k]?.boss || !Array.isArray(d.p)) {
    return;
  }
  for (const p of G.players.values()) {
    if (!G.zombies.hardcore && p.alive && !G.zombies.isDown(p)) {
      p.hp = p.maxHp;
    }
  }
  // it comes apart in a string of blasts
  for (let i = 0; i < 7; i++) {
    booms.push({
      at: G.time + i * 0.22,
      p: V(d.p[0] + rr(-2.5, 2.5), d.p[1] + rr(0.5, 4), d.p[2] + rr(-2.5, 2.5)),
      r: i == 6 ? 7 : rr(2.5, 4),
    });
  }
  (G.zombies?.say || G.ui?.banner)?.(`${KINDS[d.k].n} is down`);
  G.fx?.confetti?.(V(d.p[0], d.p[1] + 3, d.p[2]), 90);
  G.fx?.shake?.(0.7);
  G.audio?.play?.('zombie_secret', { own: true });
  if (!api.rules()) {
    return;
  }
  const [x, y, z] = openSpot(d.p);
  G.send('crate', { i: 300 + wave, p: [+x.toFixed(2), +y.toFixed(2), +z.toFixed(2)], k: pick(PRIZE) });
}

// the baby's toys: a little car
function makeCar() {
  const b = new Batch();
  b.box('#ee2f78', 2.6, 0.7, 1.4, 0, 0, 0, 0.08);
  b.box('#ee2f78', 1.4, 0.6, 1.25, -0.2, 0.6, 0, 0.07);
  b.box('#bfefff', 0.6, 0.36, 1.3, -0.5, 0.65, 0, 0.025);
  b.box('#bfefff', 0.5, 0.36, 1.3, 0.18, 0.65, 0, 0.025);
  for (const x of [-0.85, 0.85]) {
    for (const z of [-0.72, 0.72]) {
      b.cyl('#241a38', 0.38, 0.38, 0.26, x, -0.34, z, 0.05, 12, [Math.PI / 2, 0, 0]);
      b.cyl('#cfd8ea', 0.16, 0.16, 0.3, x, -0.34, z, 0, 8, [Math.PI / 2, 0, 0]);
    }
  }
  for (const z of [-0.45, 0.45]) {
    b.ball('#fff6b0', 0.15, 1.32, 0.08, z, 0.03);
  }
  b.box('#8d93a8', 0.18, 0.2, 1.5, 1.34, -0.25, 0, 0.03);
  const o = b.mesh(mats.decor);
  group.add(o);
  return o;
}
function drawCars() {
  let n = 0;
  for (const q of api.D().shots) {
    if (q.k != 'car' || n >= 6 || !mats.decor) {
      continue;
    }
    const o = (cars[n] ||= makeCar());
    o.position.copy(q.p);
    o.rotation.set((G.time - q.at) * 5, (G.time - q.at) * 3, 0.3);
    o.visible = true;
    n++;
  }
  for (; n < cars.length; n++) {
    cars[n].visible = false;
  }
}

// ---------- on every page ----------
function blasts() {
  while (booms.length && G.time >= booms[0].at) {
    const b = booms.shift();
    G.fx?.explode?.(b.p, b.r);
    G.fx?.confetti?.(b.p, 24);
  }
}

// what the banner of a boss says to aim at
const weakSpotTip = (weak) => ({ head: 'Shoot the head', back: 'Shoot the back' })[weak] || '';
function entrance(z) {
  const s = seen.get(z.id);
  if (!s) {
    // show: this page saw it climb out, so it gets the burst at the end of that too
    seen.set(z.id, { next: 0, show: z.act == 'rise' });
    // somebody who joins in the middle of a fight does not get the show
    if (z.act != 'rise') {
      return;
    }
    const weak = KINDS[z.k].weak;
    G.zombies.say(KINDS[z.k].n, z.k == 'bigfoam' ? 'Pop its head' : weakSpotTip(weak));
    G.audio?.play?.('zombie_chief', { own: true });
    return;
  }
  if (z.act != 'rise' && s.show) {
    s.show = false;
    G.fx?.explode?.(V(z.p.x, z.p.y + 1, z.p.z), 5);
    G.fx?.ring?.(V(z.p.x, z.p.y + 0.2, z.p.z), 12, 0.6, '#ee2f78', 1);
    G.fx?.shake?.(0.8);
  }
  if (z.act != 'rise' || G.time < s.next) {
    return;
  }
  s.next = G.time + 0.4;
  G.fx?.ring?.(V(z.p.x, z.p.y + 0.15, z.p.z), 4 + z.scale * 2, 0.5, '#ee2f78', 1);
  G.fx?.shake?.(0.35);
  for (let i = 0; i < 10; i++) {
    G.fx?.cube?.({
      p: V(z.p.x + rr(-1.5, 1.5), z.p.y + 0.2, z.p.z + rr(-1.5, 1.5)),
      v: V(rr(-4, 4), rr(5, 12), rr(-4, 4)),
      s: rr(0.2, 0.45),
      c: pick(['#6b4a2e', '#8a6a44', '#ee2f78']),
      life: rr(0.6, 1.2),
      g: 20,
      b: 0.4,
      fl: z.p.y + 0.1,
    });
  }
}
// a pulsing target where it hurts most
function mark(z, o) {
  const back = KINDS[z.k].weak == 'back',
    s = z.scale,
    out = (back ? 0.68 : 0.36) * s * (back ? 1 : -1);
  o.position.set(z.p.x + Math.sin(z.yaw) * out, z.p.y + (back ? 1.75 : 2.85) * s, z.p.z + Math.cos(z.yaw) * out);
  o.quaternion.copy(G.cam.quaternion);
  o.scale.setScalar((1 + Math.sin(performance.now() / 120) * 0.18) * s * 0.55);
  o.visible = true;
}
function holding(z) {
  const w = z?.mw;
  if (!w || !G.assets.has(w)) {
    if (gun) {
      gun.visible = false;
    }
    return;
  }
  if (!gun) {
    gun = G.assets.mesh(w);
    gunW = w;
    group.add(gun);
  }
  if (gunW != w) {
    G.assets.swap(gun, w);
    gunW = w;
  }
  const fx = -Math.sin(z.yaw),
    fz = -Math.cos(z.yaw);
  gun.position.set(z.p.x + fx * 1.5 - fz * 0.8, z.p.y + 1.6 * z.scale, z.p.z + fz * 1.5 + fx * 0.8);
  gun.rotation.y = z.yaw;
  gun.scale.setScalar(2.4);
  gun.visible = true;
}
/** Every frame. */
export function update() {
  group.visible = true;
  let n = 0,
    mirror = null;
  for (const z of api.list) {
    if (!z.alive || !KINDS[z.k].boss) {
      continue;
    }
    entrance(z);
    if (z.k == 'mirror') {
      mirror = z;
    }
    if (n < marks.length && z.act != 'rise' && !moves.gone(z) && !(z.k == 'bigfoam' && !z.off)) {
      mark(z, marks[n++]);
    }
  }
  for (; n < marks.length; n++) {
    marks[n].visible = false;
  }
  holding(mirror);
  drawCars();
  blasts();
}

// ---------- module ----------
/** The fallen the bride can raise, for a new host. */
export const snapshot = () => fallen.slice();
export function restore(l) {
  fallen.length = 0;
  for (const f of Array.isArray(l) ? l.slice(-12) : []) {
    if (KINDS[f?.k] && Array.isArray(f.p) && f.p.length == 3 && f.p.every(Number.isFinite)) {
      fallen.push({ k: f.k, p: f.p.slice() });
    }
  }
}
/** Between runs: forgets everything of the last one. */
export function clear() {
  seen.clear();
  fallen.length = booms.length = 0;
  reset();
}
/** The screen is left: hides what is on it. */
export function reset() {
  if (group) {
    group.visible = false;
  }
}
/** Once at start: takes G and listens to its messages. */
export function init(g, a) {
  G = g;
  api = a;
  Object.assign(moves.MOVE, { chief, mole, bride: wail, baby: heave, mirror: copy, ringmaster, doctor, bigfoam });
  group = new THREE.Group();
  group.visible = false;
  G.scene.add(group);
  const flatm = (color) => new THREE.MeshBasicMaterial({ color, depthWrite: false, transparent: true });
  const dot = new THREE.CircleGeometry(0.24, 20),
    ring = new THREE.RingGeometry(0.36, 0.52, 24),
    ink = new THREE.RingGeometry(0.52, 0.62, 24),
    inner = new THREE.RingGeometry(0.24, 0.36, 24);
  const paint = [flatm('#ffe23d'), flatm('#ee2f78'), flatm('#1c1230'), flatm('#fff6e6')];
  marks = [0, 1].map(() => {
    const o = new THREE.Group();
    const layers: [THREE.BufferGeometry, THREE.Material][] = [
      [dot, paint[0]],
      [ring, paint[1]],
      [ink, paint[2]],
      [inner, paint[3]],
    ];
    layers.forEach(([geo, m]) => {
      const q = new THREE.Mesh(geo, m);
      q.renderOrder = 8;
      o.add(q);
    });
    o.visible = false;
    group.add(o);
    return o;
  });
  G.on('zboss', onBoss);
}
