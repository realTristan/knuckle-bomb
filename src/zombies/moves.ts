// The special moves of the area zombies. The host decides them (run, from brain.js). What one is doing is z.sk and how far
// it is z.sp (0 to 1): both go to everybody with the state, so a new host just goes on. What flies or lies about
// (cases, pulls, puddles) everybody keeps, and the host alone says who it hurts. look2.js draws the zombies and
// what they carry, moves.fx.js adds warnings, effects and when it is heard.
// Called by zombies.ts (init, update, look, clear, born, code, unpack, gone, lasts, harm, weak, died, puddles) and
// brain.ts (run). moves2.ts and bosses.ts add to MOVE. Per zombie: z.sk, z.sp (sent to all) and z.mv (host memory).
// Careful: the place of a name in SK goes over the network, new ones go at the end with a time in LONG. What flies or lies
// about must also be cleared with the run (it hangs on D).
import { V, arr, rr, clamp } from '../core.ts';
import { KINDS } from './kinds.ts';
import { bite, sight, turn } from './brain.ts';
import * as draw from './moves.fx.ts';
import * as more from './moves2.ts';
import { chilled } from '../weapons/combat.ts';

const SK = [
  'throw',
  'doze',
  'pull',
  'under',
  'fade',
  'zap',
  'ooze',
  'charge',
  'wail',
  'heave',
  'copy',
  'scream',
  'leap',
  'perch',
  'pie',
  'hoist',
  'flung',
  'wipe',
  'heal',
  'drill',
  'still',
  'taze',
  'sunk',
  'pile',
  'skate',
  'whip',
  'cannon',
  'summon',
  'needle',
  'inject',
  'pound',
  'snap',
  'hop',
  'crouch',
  'pounce',
  'land',
  'howl',
]; // the place in this list goes over the network
const LONG = {
  throw: 1,
  doze: 0.875,
  pull: 2.1,
  fade: 2.4,
  zap: 0.8,
  ooze: 0.7,
  charge: 1.7,
  wail: 2.2,
  heave: 1.5,
  copy: 4,
  scream: 3,
  leap: 1.3,
  perch: 1.4,
  pie: 1,
  hoist: 1.4,
  wipe: 2.2,
  heal: 1.2,
  taze: 1.1,
  pile: 3.5,
  whip: 1.2,
  cannon: 1.6,
  summon: 1.4,
  needle: 1.2,
  inject: 3,
  pound: 1.5,
  snap: 1,
  hop: 0.45,
  crouch: 0.85,
  pounce: 0.6,
  land: 0.6,
  howl: 1.6,
}; // seconds
// look2.js draws by sp too: when the case is gone from the hand, how deep the digger is, how faint the ghost
const LET = 0.6,
  TUG = 0.6 / 2.1; // sp when the case leaves the hand, and when the pull starts
const WAKE = 12,
  DOZE_MOST = 30,
  ZAP = 5,
  DIG = 9,
  DIG_MOST = 4,
  RUMBLE = 0.8,
  SINK = 0.22,
  UP = 0.78,
  SOLID = 3.4,
  SLOWED = 5;
export const ASLEEP = 0.2,
  RUMBLING = 0.7;
const PUDDLE = 1.75,
  OOZE = 6;
let G, api;
const A = V();
const flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const rules = () => G.isHost && !G.net?.settling && G.phase == 'play';
/** What the moves remember about one zombie (host only). */
export const mind = (z) => (z.mv ||= { cool: G.time + rr(1.5, 3.5), solid: G.time + SOLID, dozed: 0 });

// ---------- what the rules ask ----------
/** A new zombie gets its move fields. */
export function born(z) {
  z.sk = z.k == 'sleeper' ? 'doze' : null;
  z.sp = z.sk ? ASLEEP : 0;
  z.mv = null;
  more.born(z);
}
// cannot be hit just now
export const gone = (z) =>
  z.sk == 'ooze' || (z.sk == 'under' && z.sp > 0.15 && z.sp < 0.85) || (z.sk == 'fade' && z.sp > 0.12 && z.sp < 0.88);
// a glow one does not go at once: it swells first, and the puddle spreads under it (true: not dead yet)
export function lasts(z, m) {
  if (more.lasts(z, m)) {
    return true;
  }
  if (z.k != 'glow' || z.sk == 'ooze') {
    return false;
  }
  start(z, 'ooze');
  z.hp = 1;
  z.st = {};
  z.v.set(0, 0, 0);
  z.p.y = G.world.ground(z.p.x, z.p.z, z.p.y + 0.5);
  return true;
}
// how much of a hit gets through: a tin one has its plate in front
export function harm(z, m) {
  if (weak(z, m)) {
    return +(m.dmg * 2.5).toFixed(1);
  }
  if (z.k != 'tin' || !m.d) {
    return +more.harm(z, m, front).toFixed(1);
  }
  return front(z, -m.d[0], -m.d[2]) ? +(m.dmg * 0.25).toFixed(1) : m.dmg;
}
// a boss has one place that hurts much more: its head, or its back
export function weak(z, m) {
  const w = KINDS[z.k].weak;
  // the park mascot's head counts once the foam is off it
  if (z.k == 'bigfoam' && !z.off) {
    return false;
  }
  return w == 'head' ? !!m.head : w == 'back' && !!m.d && front(z, m.d[0], m.d[2]);
}
// is the way x,zz from it within 60 degrees of where it faces
export function front(z, x, zz) {
  const l = Math.hypot(x, zz);
  return l > 0.2 && (x * -Math.sin(z.yaw) + zz * -Math.cos(z.yaw)) / l > 0.5;
}
/** Move and progress as one number for the network. */
export const code = (z) => (z.sk ? (SK.indexOf(z.sk) + 1) * 128 + Math.round(clamp(z.sp, 0, 1) * 100) : 0);
/** The other way round. */
export function unpack(z, c) {
  z.sk = SK[(c >> 7) - 1] || null;
  z.sp = Math.min(100, c & 127) / 100;
}
// where a glow one went, the puddle bites. Runs on every screen
export function died(d) {
  const z = G.zombies.get(d.id);
  if (z) {
    z.sk = null;
    z.sp = 0;
  }
  if (d.k != 'glow' || !Array.isArray(d.p)) {
    return;
  }
  const l = (G.zombies.s.puddles ||= []),
    p = V(...d.p);
  if (l.length >= 24) {
    l.shift();
  }
  l.push({ p, at: G.time - LONG.ooze, next: G.time });
}

// the puddles for somebody who comes later: where, and how old. With a list: lay those down
export function puddles(l?) {
  const s = G.zombies.s;
  if (!l) {
    return (s.puddles || []).map((q) => [...arr(q.p), +(G.time - q.at).toFixed(1)]);
  }
  if (Array.isArray(l)) {
    s.puddles = l
      .slice(0, 24)
      .filter((q) => Array.isArray(q) && q.length == 4 && q.every(Number.isFinite))
      .map((q) => ({ p: V(q[0], q[1], q[2]), at: G.time - clamp(q[3], 0, OOZE), next: G.time }));
  }
}

// these need no memory and go on as they are
const PLAIN = ['doze', 'pile', 'ooze', 'perch', 'still', 'sunk', 'under', 'fade'];
// ---------- one zombie, on the host ----------
/** Begins a special move. */
export function start(z, sk) {
  z.sk = sk;
  z.sp = sk ? 0.01 : 0;
}
/** Ends it and rests for `rest` seconds. */
export function stop(z, rest) {
  z.sk = null;
  z.sp = 0;
  mind(z).cool = G.time + rest;
}
// moves sp on. True at the moment it passes k
export function passes(z, dt, k) {
  const was = z.sp;
  z.sp = Math.min(1, was + dt / LONG[z.sk]);
  return was < k && z.sp >= k;
}
const face = (z, p, dt) => turn(z, p.p.x - z.p.x, p.p.z - z.p.z, dt * 8);

// false: walk and bite as always. true: stand still. 'own': it has been moved here
export function run(z, b, p, d, busy, dt) {
  if (z.sk == 'ooze') {
    passes(z, dt, 1);
    if (z.sp >= 1) {
      api.kill(z);
    }
    return 'own';
  }
  if (z.sk == 'flung') {
    return more.flung(z, dt);
  }
  // Careful: a new host knows sk and sp but not what the move had in mind (z.mv): it starts afresh, or the first tick
  // of a leap or a charge throws and every zombie after it stands still
  if (z.far) {
    z.far = false;
    z.mv = null;
    if (z.sk && !PLAIN.includes(z.sk)) {
      z.sk = null;
      z.sp = 0;
    }
  }
  more.drilled(z);
  return MOVE[z.k]?.(z, b, p, d, busy, dt) || false;
}
// what porter, magnet and sparky share: wait, then stand and do it
export function special(sk, rest, may, during) {
  return (z, b, p, d, busy, dt) => {
    const m = mind(z);
    if (z.sk != sk) {
      if (
        busy ||
        !p ||
        z.act == 'swing' ||
        z.act == 'hurt' ||
        G.time < m.cool ||
        Math.abs(p.p.y - z.p.y) > 6 ||
        !may(d) ||
        !sight(z, p)
      ) {
        return false;
      }
      start(z, sk);
    }
    if (busy) {
      stop(z, rest());
      return false;
    }
    if (p && z.sp < LET) {
      face(z, p, dt);
    }
    during(z, p, dt);
    if (z.sp >= 1) {
      stop(z, rest());
    }
    return true;
  };
}
export const MOVE: Record<string, (z, b, p, d, busy, dt) => any> = {
  porter: special(
    'throw',
    () => rr(3.5, 5.5),
    (d) => d > 4 && d < 18,
    (z, p, dt) => {
      if (!passes(z, dt, LET) || !p) {
        return;
      }
      const from = A.copy(z.p).setY(z.p.y + 2.8 * z.scale),
        t = 0.5 + flat(z.p, p.p) / 16;
      const x = p.p.x + p.v.x * t * 0.5,
        zz = p.p.z + p.v.z * t * 0.5;
      G.send('zbag', {
        p: arr(from),
        aim: [x, G.world.ground(x, zz, p.p.y + 1), zz].map((n) => +n.toFixed(2)),
        t: +t.toFixed(2),
      });
    },
  ),
  magnet: special(
    'pull',
    () => rr(3, 4.5),
    (d) => d > 3 && d < 16,
    (z, p, dt) => {
      if (!passes(z, dt, TUG)) {
        return;
      }
      if (p && flat(z.p, p.p) < 17 && sight(z, p)) {
        G.send('zpull', { id: z.id, to: p.id });
      } else {
        stop(z, 2);
      }
    },
  ),
  sparky: special(
    'zap',
    () => rr(4, 6),
    (d) => d < ZAP - 0.5,
    (z, p, dt) => {
      if (!passes(z, dt, 1)) {
        return;
      }
      const ids = [];
      for (const q of G.players.values()) {
        if (ids.length >= 8 || !api.standing(q) || q.p.distanceTo(z.p) > ZAP || !sight(z, q)) {
          continue;
        }
        ids.push(q.id);
        bite(q, 6, z.p, 0);
      }
      G.send('zzap', { p: arr(z.p), ids });
    },
  ),

  sleeper(z, b, p, d, busy, dt) {
    if (z.sk != 'doze') {
      return false;
    }
    const m = mind(z);
    // after a long time it wakes by itself, so a wave cannot hang on one nobody finds
    m.dozed += dt;
    if (z.sp > ASLEEP || z.hp < z.maxHp || m.dozed > DOZE_MOST || (p && d < WAKE && Math.abs(p.p.y - z.p.y) < 5)) {
      z.sp = Math.max(z.sp, ASLEEP + 0.01);
      passes(z, dt, 1);
      if (p && !busy) {
        face(z, p, dt);
      }
      if (z.sp >= 1) {
        start(z, null);
      }
    }
    return true;
  },

  digger(z, b, p, d, busy, dt) {
    const m = mind(z);
    if (z.sk != 'under') {
      if (busy || !p || z.act == 'swing' || !z.ground || G.time < m.cool || d < 7 || d > 45) {
        return false;
      }
      start(z, 'under');
    }
    z.st = {};
    z.v.set(0, 0, 0);
    if (z.sp < SINK) {
      z.sp = Math.min(SINK, z.sp + (dt * SINK) / 0.5);
    } else if (z.sp < RUMBLING) {
      z.sp = Math.min(RUMBLING, z.sp + (dt * (RUMBLING - SINK)) / DIG_MOST);
      if (p && d > 3) {
        const k = Math.min(d - 3, DIG * dt) / d;
        z.p.x += (p.p.x - z.p.x) * k;
        z.p.z += (p.p.z - z.p.z) * k;
        z.p.y = G.world.ground(z.p.x, z.p.z, p.p.y + 1);
        turn(z, p.p.x - z.p.x, p.p.z - z.p.z, 1);
      }
      if (!p || flat(z.p, p.p) <= 3.1 || z.sp >= RUMBLING) {
        surfaceAt(z, p);
        z.sp = RUMBLING;
      }
    } else {
      // it rumbles where it will come up, then climbs out
      z.sp = Math.min(1, z.sp + dt * (z.sp < UP ? (UP - RUMBLING) / RUMBLE : (1 - UP) / 0.45));
      if (p) {
        face(z, p, dt);
      }
      if (z.sp >= 1) {
        stop(z, rr(5, 8));
        // a moment before it may bite
        b.cool = G.time + 0.8;
        b.at = -1;
        b.pathT = G.time;
        z.ground = true;
      }
    }
    return 'own';
  },

  ghost(z, b, p, d, busy, dt) {
    const m = mind(z);
    if (z.sk == 'fade') {
      z.st = {};
      passes(z, dt, 1);
      if (z.sp >= 1) {
        z.sk = null;
        z.sp = 0;
        m.solid = G.time + SOLID;
      }
    } else if (busy) {
      return false;
    } else if (G.time >= m.solid && z.act != 'swing') {
      start(z, 'fade');
    }
    // solid and close: it bites like any other
    if (
      !z.sk &&
      p &&
      (z.act == 'swing' || (d < KINDS.ghost.reach + z.r * z.scale + 0.3 && Math.abs(p.p.y - z.p.y) < 2 && sight(z, p)))
    ) {
      return false;
    }
    const to = p ? p.p : api.hold(),
      l = flat(z.p, to),
      speed = KINDS.ghost.speed * (chilled(z) ? 0.45 : 1);
    const go = l > z.r * z.scale + 0.8 ? speed : 0,
      grip = 1 - Math.exp(-4 * dt);
    z.v.x += (((to.x - z.p.x) / (l || 1)) * go - z.v.x) * grip;
    z.v.z += (((to.z - z.p.z) / (l || 1)) * go - z.v.z) * grip;
    z.v.y = clamp((to.y - z.p.y) * 2, -2, 2);
    z.p.addScaledVector(z.v, dt);
    turn(z, to.x - z.p.x, to.z - z.p.z, dt * 5);
    z.ground = true;
    z.move = 'ground';
    if (z.act != 'swing' && z.act != 'hurt') {
      z.act = 'walk';
    } else if (z.act == 'hurt' && G.time - z.actT > 0.3) {
      z.act = 'walk';
    }
    return 'own';
  },
};
// a free place about 3 m from somebody to come up at
function surfaceAt(z, p) {
  if (!p) {
    z.p.y = G.world.ground(z.p.x, z.p.z, z.p.y + 3);
    return;
  }
  const a0 = Math.atan2(z.p.z - p.p.z, z.p.x - p.p.x);
  for (let i = 0; i < 8; i++) {
    const a = a0 + ((i + 1) >> 1) * (i & 1 ? 0.8 : -0.8),
      x = p.p.x + Math.cos(a) * 3,
      zz = p.p.z + Math.sin(a) * 3,
      y = G.world.ground(x, zz, p.p.y + 1);
    if (Math.abs(y - p.p.y) < 2 && !G.world.solid(x, y + 0.6, zz) && !G.world.solid(x, y + 2, zz)) {
      z.p.set(x, y, zz);
      return;
    }
  }
  z.p.copy(p.p);
}

// ---------- what flies, pulls and lies about, on every screen ----------
// a case flies with the goo and rocks: src/zombies.ts moves it, look.js draws it
function onBag(d, from) {
  const s = api.data(from);
  if (!s || s.shots.length > 40) {
    return;
  }
  const a = V(...d.p);
  s.shots.push({ k: 'case', from: a, to: V(...d.aim), p: a.clone(), at: G.time, t: Math.max(0.1, d.t) });
}
/** A case lands: the host hurts who is there. */
export function land(q) {
  draw.landed(q);
  if (!rules()) {
    return;
  }
  for (const p of G.players.values()) {
    if (api.standing(p) && p.p.distanceTo(q.to) < 1.9) {
      bite(p, 9, q.from, 20);
    }
  }
}
function onPull(d, from) {
  const s = api.data(from);
  if (s && (s.pulls ||= []).length < 24) {
    s.pulls.push({ id: d.id, to: d.to, until: G.time + LONG.pull * (1 - TUG) });
  }
}
function onZap(d, from) {
  if (!api.data(from)) {
    return;
  }
  for (const id of d.ids) {
    const p = G.players.get(id);
    if (p) {
      p.zapT = G.time + 1;
    }
  }
}
/** Every frame on every page: pulls, puddles, being jammed. */
export function update(dt) {
  more.update(dt);
  const s = G.zombies.s;
  for (let i = s.pulls?.length; i--;) {
    const q = s.pulls[i],
      z = G.zombies.get(q.id),
      p = G.players.get(q.to);
    if (G.time >= q.until || !z?.alive || z.sk != 'pull' || !p || !api.standing(p)) {
      s.pulls.splice(i, 1);
      continue;
    }
    const l = flat(z.p, p.p);
    if (!G.mine(p) || l < 2.2) {
      continue;
    }
    // running or flinging the other way still gets them out
    p.p.x += ((z.p.x - p.p.x) / l) * 7 * dt;
    p.p.z += ((z.p.z - p.p.z) / l) * 7 * dt;
    G.world.collide(p.p, 0.62, 2.9, p.v);
  }
  for (let i = s.puddles?.length; i--;) {
    const q = s.puddles[i];
    if (G.time - q.at > OOZE) {
      s.puddles.splice(i, 1);
      continue;
    }
    if (!rules() || G.time < q.next) {
      continue;
    }
    q.next = G.time + 0.25;
    for (const p of G.players.values()) {
      // one bite a second, however many puddles
      if (!api.standing(p) || G.time - (p.oozeT ?? -9) < 1 || flat(p.p, q.p) > PUDDLE || Math.abs(p.p.y - q.p.y) > 1) {
        continue;
      }
      p.oozeT = G.time;
      bite(p, 4, q.p, 0);
    }
  }
  for (const p of G.players.values()) {
    if (!(p.zapT > G.time) || !G.mine(p)) {
      continue;
    }
    const h = Math.hypot(p.v.x, p.v.z);
    if (h > SLOWED) {
      p.v.x *= SLOWED / h;
      p.v.z *= SLOWED / h;
    }
  }
}

// ---------- called from src/zombies.ts ----------
/** Once at start: takes G and listens to its messages. */
export function init(g, a) {
  G = g;
  api = a;
  draw.init(g);
  G.on('zbag', onBag);
  G.on('zpull', onPull);
  G.on('zzap', onZap);
  more.init(g, a);
}
/** Between runs: forgets everything of the last one. */
export const clear = () => {
  draw.clear();
  more.clear();
};
/** Every frame: the effects of moves. */
export const look = () => {
  draw.update();
  more.look();
};
