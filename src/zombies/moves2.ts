// The later kinds: what they do, what can be shot off them, and what they leave behind. Run by the host like moves.js.
// z.sk and z.sp say what one is doing, z.off what has come off it; all three go over the network.
// What they throw (s.lobs) and what lies about (s.patches) everybody keeps, the host alone says who it hurts.
// Called through moves.ts (init, born, update, look, clear, parts, lasts, harm, pace) and damage.ts, brain.ts, sync.ts.
// harm() runs on every page (guests show their own numbers), parts() and dead() on the host only.
// Careful: anything shot off is a bit in z.off, which goes over the network; call rig(z) after changing it.
import { V, arr, rr, clamp } from '../core.ts';
import { KINDS } from './kinds.ts';
import * as moves from './moves.ts';
import { bite, sight, turn, seen, splash } from './brain.ts';
import * as draw from './moves2.fx.ts';
import * as hound from './hound.ts';

const GRAV = 25,
  BALLS = [
    [1.55, 0.66],
    [1.05, 0.68],
    [0.5, 0.55],
  ],
  PILE = [[0.25, 0.58]];
// what puts a fire out
const WET = ['freeze', 'snowball', 'water', 'hotwash', 'bubble', 'fish'];
let G, api;
const A = V(),
  B = V();
const flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const rules = () => G.isHost && !G.net?.settling && G.phase == 'play';
const round = (p) => [+p.x.toFixed(2), +p.y.toFixed(2), +p.z.toFixed(2)];
const land0 = (x, z, y) => G.world.ground(x, z, y + 1);
const fxm = (k, more) => G.send('zfx', { k, ...more });

// ---------- where it can be shot, and what has come off ----------
/** Where it can be shot, after something came off or it changed. */
export function rig(z) {
  const K = KINDS[z.k];
  let balls = K.balls,
    top = K.top,
    headR = K.headR,
    headZ = K.headZ;
  // drawn as another kind for want of a model of its own (look.js): shot as it looks
  if (K.stand) {
    balls = top = headR = headZ = undefined;
  } else if (z.sk == 'pile') {
    [balls, top, headR] = [PILE, 0.6, 0.45];
  } else if (z.off & 1) {
    if (z.k == 'stilts' || z.k == 'mascot' || z.k == 'seesaw') {
      balls = top = headR = undefined;
    } else if (z.k == 'patient') {
      balls = BALLS;
    }
  }
  z.balls = balls;
  z.top = top;
  z.headR = headR;
  z.headZ = headZ;
}
/** Fields of the later kinds on a new zombie. */
export function born(z) {
  const K = KINDS[z.k];
  z.off = 0;
  z.sh = K.sh || 0;
  z.safe = z.rage = 0;
  z.rigSk = null;
  rig(z);
}
function lose(z) {
  z.off |= 1;
  z.sh = 0;
  rig(z);
}

// how much slower or faster a kind is once a thing has been shot off it
const offPace = (k) => ({ torch: 0.8, seesaw: 0.8, stilts: 0.65, mascot: 1.25, patient: 1.25 })[k] ?? 1;
// faster or slower than its kind just now
export function pace(z) {
  const off = z.off & 1;
  return (
    (z.rage > G.time ? 1.45 : 1) *
    (z.sk == 'drill' ? 0.35 : 1) *
    (z.sk == 'sunk' ? 1.2 : 1) *
    (off ? offPace(z.k) : 1) *
    (z.k == 'bigfoam' ? 1 + 0.55 * z.off : 1)
  );
}

// ---------- hits ----------
// a blast or something as big: it does not care where it lands
const big = (m) => m.dmg >= 60 || (m.x == null && m.k >= 12);
const low = (m, h) => m.y != null && m.y < h;
const riders = (m) => m.head || (m.y != null && (m.y > 2.85 || (m.y > 1.9 && Math.abs(m.x) > 0.75)));
const stand = (m) => m.x != null && m.x < -0.55 && m.y < 2.4;
const airborne = (z) => z.sk == 'leap' && z.sp > 0.3;
// how much of a hit gets through. Every page works it out for its own numbers
export function harm(z, m, front) {
  const d = m.dmg,
    off = z.off & 1;
  if (z.sk == 'pile') {
    return m.head || big(m) ? d : 0;
  }
  if (z.sk == 'wipe') {
    return d * 2;
  }
  if (airborne(z)) {
    return d * 2;
  }
  switch (z.k) {
    case 'shield':
      return !off && !big(m) && m.d && front(z, -m.d[0], -m.d[2]) ? d * 0.06 : d;
    case 'stilts':
      return !off && !big(m) && low(m, 1.7) ? d * 0.2 : d;
    case 'mascot':
      return !off && m.head ? d * 0.2 : d;
    case 'seesaw':
      return !off && !big(m) && riders(m) ? d * 0.35 : d;
    case 'patient':
      return !off && stand(m) ? 0 : d;
    case 'miner':
      return z.sk == 'drill' ? d * 1.5 : d;
    case 'sewage':
      return z.sk == 'sunk' && !big(m) && !WET.includes(m.w) ? d * 0.35 : d;
    case 'bigfoam':
      return !z.off && m.head ? d * 0.4 : d;
  }
  return d;
}
// what to say to somebody who hits what does not count
export const NOTE = { shield: 'Shield! Go round', stilts: 'The stilts', mascot: 'Foam!', rattler: 'The skull!' };
// the host: what the hit does besides taking health. Before the health goes
export function parts(z, m) {
  const head = m.head || m.dmg >= Math.max(35, z.maxHp * 0.1);
  // shut up, or interrupted
  if (
    head &&
    (z.sk == 'scream' || z.sk == 'taze' || z.sk == 'hoist' || z.sk == 'heal' || (z.sk == 'pull' && z.k == 'surgeon'))
  ) {
    moves.stop(z, 4);
  }
  if (z.k == 'doctor' && z.sk == 'inject' && moves.weak(z, m)) {
    moves.stop(z, 5);
  }
  if (z.k == 'skater' && z.sk == 'skate' && m.dmg >= 8 && (low(m, 1.1) || big(m))) {
    moves.start(z, 'wipe');
    z.v.set(0, 0, 0);
  }
  if (z.k == 'torch' && !(z.off & 1) && (WET.includes(m.w) || z.st.ice > G.time)) {
    lose(z);
  }
  if (z.off & 1) {
    return;
  }
  if (z.k == 'shield') {
    if ((big(m) || (m.d && moves.front(z, -m.d[0], -m.d[2]))) && (z.sh -= m.dmg * (big(m) ? 2.5 : 1)) <= 0) {
      lose(z);
    }
  } else if (z.k == 'stilts') {
    if ((big(m) || low(m, 1.7)) && (z.sh -= m.dmg) <= 0) {
      lose(z);
      z.stun = 1.2;
    }
  } else if (z.k == 'mascot') {
    if ((m.head || big(m)) && (z.sh -= m.dmg) <= 0) {
      lose(z);
    }
  } else if (z.k == 'seesaw') {
    if ((big(m) || riders(m)) && (z.sh -= m.dmg) <= 0) {
      lose(z);
      children(z, 'rider', 2);
    }
  } else if (z.k == 'patient' && (stand(m) || big(m))) {
    lose(z);
    lobbed('gas', A.set(z.p.x, z.p.y + 1.2, z.p.z), z.p, 0.15, m.id);
  }
}
// a heap of bones: not dead yet, unless the skull went or it was far too much
export function lasts(z, m) {
  if (z.k != 'rattler' || z.sk == 'pile' || m.head || m.dmg >= z.maxHp || (z.lives ||= 0) >= 2) {
    return false;
  }
  z.lives++;
  moves.start(z, 'pile');
  z.hp = 1;
  z.st = {};
  z.v.set(0, 0, 0);
  rig(z);
  return true;
}
// the small ones that come out of one
export function children(z, kind, n) {
  // never more at once than a message holds
  for (let i = 0; i < Math.min(n, api.room()); i++) {
    const a = z.yaw + (i / n) * Math.PI * 2 + 0.6,
      o = A.set(z.p.x + Math.cos(a) * 1.1, z.p.y, z.p.z + Math.sin(a) * 1.1);
    const c = api.make(kind, G.world.free?.(B.set(o.x, o.y + 0.05, o.z)) === false ? z.p : o);
    c.act = 'walk';
    c.yaw = z.yaw;
    c.safe = G.time + 0.45;
    c.v.set(Math.cos(a) * 5, 6, Math.sin(a) * 5);
  }
}
// the host, as one dies
export function dead(z) {
  if (z.burst) {
    return;
  }
  if (z.k == 'bomber') {
    lobbed('bundle', A.set(z.p.x, z.p.y + 1, z.p.z), z.p, 0.35, z.by);
  }
  // fire or one big blow takes it whole
  else if (z.k == 'splitter') {
    if (!z.big && !(z.st.burn > G.time)) {
      children(z, 'mite', 3);
    }
  } else if (z.k == 'seesaw') {
    if (!(z.off & 1)) {
      children(z, 'rider', 2);
    }
  } else if (z.k == 'clowncar') {
    fxm('honk', { p: round(z.p) });
    children(z, 'clown', 4);
  }
}

// ---------- thrown things ----------
function lobbed(k, from, to, t, by?) {
  G.send('zlob', { k, p: round(from), aim: round(to), t: +t.toFixed(2), ...(by != null && { by }) });
}
// at where somebody will be, if they stay on their way
export function lob(z, p, k, height, speed) {
  const t = 0.45 + flat(z.p, p.p) / speed,
    x = p.p.x + p.v.x * t * 0.5,
    zz = p.p.z + p.v.z * t * 0.5;
  lobbed(k, V(z.p.x, z.p.y + height * z.scale, z.p.z), V(x, land0(x, zz, p.p.y), zz), t);
}
function onLob(d, from) {
  const s = api.data(from);
  if (!s || (s.lobs ||= []).length > 40) {
    return;
  }
  const a = V(...d.p);
  s.lobs.push({ k: d.k, from: a, to: V(...d.aim), p: a.clone(), at: G.time, t: Math.max(0.1, d.t), by: d.by ?? null });
}
// a blast that hurts both sides
function boom(q, r, people, zombies) {
  draw.blast(q.to, r);
  if (!rules()) {
    return;
  }
  splash(A.copy(q.to).setY(q.to.y + 1), r, people, 18);
  for (const o of G.zombies.list) {
    if (!o.alive || o.p.distanceTo(q.to) > r + 0.5) {
      continue;
    }
    api.apply(o, {
      id: q.by,
      dmg: zombies,
      w: null,
      head: false,
      d: arr(B.subVectors(o.p, q.to).setY(1).normalize()),
      k: 16,
    });
  }
}
function land(s, q) {
  // a stick lies a moment before it goes off, on every page alike
  if (q.k == 'tnt') {
    s.lobs.push({ k: 'fuse', from: q.to, to: q.to, p: q.to.clone(), at: G.time, t: 0.9, by: q.by });
  } else if (q.k == 'fuse') {
    boom(q, 3.6, 30, 90);
  } else if (q.k == 'bundle') {
    boom(q, 4.8, 30, 260);
  } else if (q.k == 'gas') {
    boom(q, 4.5, 24, 240);
  } else if (q.k == 'ball') {
    boom(q, 3.8, 34, 60);
    if (rules()) {
      G.send('boom', { p: arr(q.to), r: 2, w: 'zsmash', by: null, s: (Math.random() * 1e9) | 0 });
    }
  } else {
    draw.splat(q);
    if (!rules()) {
      return;
    }
    for (const p of G.players.values()) {
      if (!api.standing(p) || p.p.distanceTo(q.to) > (q.k == 'pie' ? 1.9 : 1.4)) {
        continue;
      }
      bite(p, q.k == 'pie' ? 5 : 11, q.from, 6);
      if (q.k == 'pie') {
        fxm('pie', { id: p.id });
      }
    }
  }
}
// ---------- what is said, on every page ----------
function onFx(d, from) {
  const s = api.data(from);
  if (!s) {
    return;
  }
  const p = d.id != null && G.players.get(d.id);
  if (d.k == 'fire' || d.k == 'slime') {
    const l = (s.patches ||= []);
    if (l.length >= 40) {
      l.shift();
    }
    if (d.p) {
      l.push({ k: d.k, p: V(...d.p), at: G.time, next: G.time });
    }
    return;
  }
  if (d.k == 'jam' && p) {
    p.jamT = G.time + 2;
  }
  if (d.k == 'pie' && p) {
    p.pieT = G.time + 2.4;
  }
  draw.said(d);
}

// ---------- the moves ----------
const rageAround = (z) => {
  for (const o of G.zombies.list) {
    if (o.alive && o !== z && !KINDS[o.k].boss && o.p.distanceTo(z.p) < 15) {
      o.rage = G.time + 3.5;
    }
  }
};
function leapTo(z, to, perch) {
  const m = moves.mind(z);
  moves.start(z, 'leap');
  m.to = to.clone();
  m.from = null;
  m.perch = perch;
}
// somewhere high near them to sit first
function high(z, p) {
  for (let i = 0; i < 10; i++) {
    const a = rr(0, 6.3),
      r = rr(4, 11),
      x = p.p.x + Math.cos(a) * r,
      zz = p.p.z + Math.sin(a) * r,
      y = G.world.ground(x, zz, p.p.y + 8);
    if (y - p.p.y > 2.2 && y - z.p.y < 9 && !G.world.solid(x, y + 0.8, zz) && !G.world.map?.shut?.(x, zz)) {
      return V(x, y, zz);
    }
  }
  return null;
}
// the arc of a leap or a throw. True when it has landed
function arc(z, m, k, height) {
  z.p.lerpVectors(m.from, m.to, k).y += height * 4 * k * (1 - k);
  z.v.set(0, 0, 0);
  return k >= 1;
}
function jump(z, b, p, d, busy, dt) {
  const m = moves.mind(z);
  if (z.sk == 'perch') {
    if (p) {
      turn(z, p.p.x - z.p.x, p.p.z - z.p.z, dt * 8);
    }
    moves.passes(z, dt, 1);
    if (z.sp >= 1) {
      if (p && d < 20) {
        leapTo(z, p.p, false);
      } else {
        moves.stop(z, 2);
      }
    }
    return true;
  }
  if (z.sk != 'leap') {
    if (busy || !p || (z.act != 'walk' && z.act != 'run') || !z.ground || G.time < m.cool || d < 5 || d > 20) {
      return false;
    }
    const spot = Math.random() < 0.5 && p.p.y - z.p.y < 2 ? high(z, p) : null;
    if (!spot && !sight(z, p)) {
      m.cool = G.time + 1;
      return false;
    }
    leapTo(z, spot || p.p, !!spot);
  }
  const was = z.sp;
  moves.passes(z, dt, 1);
  if (z.sp < 0.3) {
    if (busy) {
      moves.stop(z, 2);
      return false;
    }
    turn(z, m.to.x - z.p.x, m.to.z - z.p.z, dt * 10);
    return true;
  }
  if (!m.from || was < 0.3) {
    m.from = z.p.clone();
    // a pounce goes where they are headed as it takes off
    if (!m.perch && p) {
      m.to.set(p.p.x + p.v.x * 0.35, land0(p.p.x + p.v.x * 0.35, p.p.z + p.v.z * 0.35, p.p.y), p.p.z + p.v.z * 0.35);
    }
    fxm('leap', { p: round(m.to) });
  }
  if (arc(z, m, (z.sp - 0.3) / 0.7, Math.max(2.2, (m.to.y - m.from.y) * 0.6 + 1.5))) {
    z.ground = true;
    for (const q of G.players.values()) {
      if (api.standing(q) && q.p.distanceTo(z.p) < 2.1) {
        bite(q, KINDS[z.k].dmg, z.p, 10);
      }
    }
    b.cool = G.time + 0.6;
    b.at = -1;
    b.pathT = G.time;
    if (m.perch) {
      moves.start(z, 'perch');
    } else {
      moves.stop(z, rr(2.5, 4.5));
    }
    m.from = null;
  }
  return 'own';
}
// in somebody's hands, or on the way down
function flung(z, dt) {
  const m = moves.mind(z);
  z.st = {};
  if (!z.sp) {
    const h = m.holder && G.zombies.get(m.holder);
    if (h?.alive && h.sk == 'hoist') {
      return 'own';
    }
    z.sk = null;
    return false;
  }
  if (!m.from) {
    return ((z.sk = null), false);
  }
  z.sp = Math.min(1, z.sp + dt / 0.9);
  if (arc(z, m, z.sp, 3)) {
    z.sk = null;
    z.sp = 0;
    z.ground = true;
    for (const q of G.players.values()) {
      if (api.standing(q) && q.p.distanceTo(z.p) < 2.4) {
        bite(q, 20, z.p, 20);
      }
    }
    fxm('thud', { p: round(z.p) });
  }
  return 'own';
}
const THROWN = ['walker', 'runner', 'popper', 'crawler', 'rattler', 'mite', 'clown'];
function strongman(z, b, p, d, busy, dt) {
  const m = moves.mind(z);
  if (z.sk != 'hoist') {
    if (busy || !p || z.act == 'swing' || z.act == 'hurt' || G.time < m.cool || d < 7 || d > 24 || !sight(z, p)) {
      return false;
    }
    const f = G.zombies.list.find(
      (o) => o.alive && !o.sk && THROWN.includes(o.k) && o.act != 'rise' && o.p.distanceTo(z.p) < 7,
    );
    if (!f) {
      m.cool = G.time + 1.5;
      return false;
    }
    moves.start(z, 'hoist');
    m.held = f.id;
    moves.start(f, 'flung');
    f.sp = 0;
    moves.mind(f).holder = z.id;
  }
  const f = m.held && G.zombies.get(m.held),
    holds = f?.alive && f.sk == 'flung' && !f.sp;
  if (busy || !holds) {
    if (holds) {
      f.sk = null;
    }
    moves.stop(z, 4);
    return false;
  }
  if (p) {
    turn(z, p.p.x - z.p.x, p.p.z - z.p.z, dt * 8);
  }
  f.p.set(z.p.x, z.p.y + 3.1 * z.scale, z.p.z);
  f.v.set(0, 0, 0);
  moves.passes(z, dt, 1);
  if (z.sp >= 1) {
    if (p) {
      const t = moves.mind(f);
      t.from = f.p.clone();
      t.to = V(p.p.x + p.v.x * 0.4, land0(p.p.x + p.v.x * 0.4, p.p.z + p.v.z * 0.4, p.p.y), p.p.z + p.v.z * 0.4);
      f.sp = 0.01;
      fxm('leap', { p: round(t.to) });
    } else {
      f.sk = null;
    }
    moves.stop(z, rr(5, 7));
  }
  return true;
}
// rolls by, hits in passing, comes round again
function skater(z, b, p, d, busy, dt) {
  const m = moves.mind(z);
  if (z.sk == 'wipe') {
    moves.passes(z, dt, 1);
    if (z.sp >= 1) {
      moves.stop(z, 1.5);
    }
    return true;
  }
  if (z.sk != 'skate') {
    if (busy || !p || z.act == 'swing' || !z.ground || G.time < m.cool || d > 30 || !sight(z, p)) {
      return false;
    }
    moves.start(z, 'skate');
    m.a = Math.atan2(p.p.x - z.p.x, p.p.z - z.p.z);
    m.lost = 0;
  }
  z.sp = 0.5;
  if (busy || !p) {
    moves.stop(z, 2);
    return false;
  }
  m.lost = sight(z, p) ? 0 : m.lost + dt;
  // lost them, or they are up somewhere: on foot again
  if (m.lost > 1.2 || d > 35 || Math.abs(p.p.y - z.p.y) > 3) {
    moves.stop(z, 2.5);
    b.pathT = G.time;
    return false;
  }
  // close by it does not steer any more: it drifts past
  if (d > 4.5) {
    const want = Math.atan2(p.p.x - z.p.x, p.p.z - z.p.z);
    m.a += clamp(Math.atan2(Math.sin(want - m.a), Math.cos(want - m.a)), -2 * dt, 2 * dt);
  }
  const speed = KINDS.skater.speed * (z.st.ice > G.time ? 0.4 : 1);
  z.v.set(Math.sin(m.a) * speed, Math.max(-30, z.v.y - GRAV * G.grav * dt), Math.cos(m.a) * speed);
  z.p.addScaledVector(z.v, dt);
  const c = G.world.collide(z.p, z.r, 2.7, z.v);
  z.ground = !!c.ground;
  if (c.wallN && c.wallN.x * Math.sin(m.a) + c.wallN.z * Math.cos(m.a) < -0.5) {
    m.a += Math.PI + rr(-0.6, 0.6);
  }
  turn(z, Math.sin(m.a), Math.cos(m.a), dt * 10);
  z.act = 'run';
  if (d < 1.7 && Math.abs(p.p.y - z.p.y) < 2 && G.time > (m.bit || 0)) {
    m.bit = G.time + 1.4;
    bite(p, KINDS.skater.dmg, z.p, 12);
  }
  return 'own';
}
/** Adds the later kinds to moves.MOVE. */
export function init(g, a) {
  G = g;
  hound.init(g);
  api = a;
  draw.init(g);
  G.on('zlob', onLob);
  G.on('zfx', onFx);
  const special = moves.special;
  Object.assign(moves.MOVE, {
    jumper: jump,
    dog: hound.move,
    wolf: hound.move,
    strongman,
    skater,
    // calls a pack, and they all run while it screams
    screamer: special(
      'scream',
      () => rr(6, 9),
      (d) => d < 22,
      (z, p, dt) => {
        if (moves.passes(z, dt, 0.15)) {
          const s = G.zombies.s,
            n = Math.min(3, s.todo, Math.max(0, 30 - api.alive()));
          if (n > 0) {
            s.todo -= n;
            children(z, 'runner', n);
          }
        }
        rageAround(z);
        moves.passes(z, dt, 1);
      },
    ),
    bomber: special(
      'throw',
      () => rr(3.5, 5.5),
      (d) => d > 5 && d < 19,
      (z, p, dt) => {
        if (moves.passes(z, dt, 0.6) && p) {
          lob(z, p, 'tnt', 2.6, 14);
        }
      },
    ),
    clown: special(
      'pie',
      () => rr(3.5, 6),
      (d) => d > 4 && d < 16,
      (z, p, dt) => {
        if (moves.passes(z, dt, 0.6) && p) {
          lob(z, p, 'pie', 2.2, 17);
        }
      },
    ),
    surgeon: special(
      'pull',
      () => rr(4, 6),
      (d) => d > 3.5 && d < 12,
      (z, p, dt) => {
        if (!moves.passes(z, dt, 0.6 / 2.1)) {
          return;
        }
        if (p && flat(z.p, p.p) < 13 && sight(z, p)) {
          G.send('zpull', { id: z.id, to: p.id });
        } else {
          moves.stop(z, 2);
        }
      },
    ),
    guard: special(
      'taze',
      () => rr(5, 7.5),
      (d) => d < 7.5,
      (z, p, dt) => {
        if (!moves.passes(z, dt, 0.8) || !p || flat(z.p, p.p) > 8.5 || !sight(z, p)) {
          return;
        }
        bite(p, 5, z.p, 0);
        fxm('jam', { id: p.id, p: round(V(z.p.x, z.p.y + 1.8 * z.scale, z.p.z)) });
      },
    ),
    torch(z, b, p, d, busy, dt) {
      const m = moves.mind(z),
        deep = G.world.map?.deep;
      if (z.off & 1) {
        return false;
      }
      if ((deep != null && z.p.y < deep - 0.6) || (G.weather?.now == 'rain' && (m.wet = (m.wet || 0) + dt) > 6)) {
        lose(z);
        return false;
      }
      if (z.ground && G.time > (m.drop || 0) && Math.hypot(z.v.x, z.v.z) > 0.5) {
        m.drop = G.time + 0.8;
        fxm('fire', { p: round(z.p) });
      }
      return false;
    },
    rattler(z, b, p, d, busy, dt) {
      if (z.sk != 'pile') {
        return false;
      }
      z.st = {};
      z.v.set(0, 0, 0);
      moves.passes(z, dt, 1);
      if (z.sp >= 1) {
        z.sk = null;
        z.sp = 0;
        z.hp = z.maxHp * 0.6;
        z.off = 1;
        rig(z);
        b.cool = G.time + 0.8;
      }
      return 'own';
    },
    nurse(z, b, p, d, busy, dt) {
      const m = moves.mind(z);
      if (z.sk != 'heal') {
        if (busy || z.act == 'swing' || G.time < m.cool) {
          return false;
        }
        if (!G.zombies.list.some((o) => o.alive && o !== z && o.hp < o.maxHp && o.p.distanceTo(z.p) < 10)) {
          m.cool = G.time + 0.8;
          return false;
        }
        moves.start(z, 'heal');
      }
      if (busy) {
        moves.stop(z, 2);
        return false;
      }
      if (moves.passes(z, dt, 0.6)) {
        const l = [];
        for (const o of G.zombies.list) {
          if (l.length >= 8 || !o.alive || o === z || o.hp >= o.maxHp || o.p.distanceTo(z.p) > 10) {
            continue;
          }
          o.hp = Math.min(o.maxHp, o.hp + o.maxHp * (KINDS[o.k].boss ? 0.015 : 0.22));
          l.push(o.id);
        }
        if (l.length) {
          fxm('heal', { id: z.id, l });
        }
      }
      if (z.sp >= 1) {
        moves.stop(z, rr(1.5, 2.5));
      }
      return true;
    },
    // honks, and lets them all out when it has reached somebody
    clowncar(z, b, p, d, busy) {
      const m = moves.mind(z);
      if (G.time > (m.honk || 0) && p && d < 25) {
        m.honk = G.time + rr(2.5, 4);
        fxm('honk', { p: round(z.p) });
      }
      if (p && !busy && d < 3.2 && Math.abs(p.p.y - z.p.y) < 2) {
        bite(p, KINDS.clowncar.dmg, z.p, 24);
        api.kill(z);
        return 'own';
      }
      return false;
    },
    // only while nobody looks
    mannequin(z, b, p, d, busy) {
      if (busy || z.act == 'rise' || !z.ground || !seen(z)) {
        if (z.sk == 'still') {
          z.sk = null;
          z.sp = 0;
        }
        return false;
      }
      z.sk = 'still';
      z.sp = 0.5;
      z.v.x = z.v.z = 0;
      if (z.act == 'swing') {
        z.act = 'walk';
      }
      return true;
    },
    sewage(z, b, p, d, busy) {
      const m = moves.mind(z),
        under = !busy && z.act != 'swing' && (!p || d > 8);
      if (under != (z.sk == 'sunk')) {
        z.sk = under ? 'sunk' : null;
        z.sp = under ? 0.5 : 0;
      }
      if (z.ground && G.time > (m.drop || 0) && Math.hypot(z.v.x, z.v.z) > 0.5) {
        m.drop = G.time + 1.3;
        fxm('slime', { p: round(z.p) });
      }
      return false;
    },
  });
}
export { flung };
// a miner at a wall: straight through
export function drill(z, x, zz) {
  const m = moves.mind(z);
  if (z.sk != 'drill') {
    moves.start(z, 'drill');
  }
  z.sp = 0.5;
  m.drilled = G.time + 0.35;
  if (G.time < (m.bore || 0) || !rules()) {
    return;
  }
  const h = G.world.ray(A.copy(z.p).setY(z.p.y + 1.2), B.set(x, 0, zz).normalize(), z.r * z.scale + 1.5);
  if (h?.kind != 'block') {
    return;
  }
  m.bore = G.time + 0.45;
  G.send('boom', { p: arr(h.p), r: 1.8, w: 'zsmash', by: null, s: (Math.random() * 1e9) | 0 });
}
/** Ends the drilling once the miner is through. */
export const drilled = (z) => {
  if (z.sk == 'drill' && G.time > (moves.mind(z).drilled || 0)) {
    z.sk = null;
    z.sp = 0;
  }
};
// every frame, on every page
export function update(_dt?: number) {
  const s = G.zombies.s;
  // what a pile or a move does to where it can be shot
  for (const z of G.zombies.list) {
    if (z.sk !== z.rigSk || KINDS[z.k].stand !== z.rigAs) {
      z.rigSk = z.sk;
      z.rigAs = KINDS[z.k].stand;
      rig(z);
    }
  }
  for (let i = 0; i < (s.lobs?.length || 0); i++) {
    const q = s.lobs[i],
      k = (G.time - q.at) / q.t;
    if (k < 1) {
      q.p.lerpVectors(q.from, q.to, k).y += q.from === q.to ? 0 : q.t * q.t * 13 * k * (1 - k);
      continue;
    }
    s.lobs.splice(i--, 1);
    land(s, q);
  }
  for (let i = s.patches?.length; i--;) {
    const q = s.patches[i];
    if (G.time - q.at > (q.k == 'fire' ? 4 : 7)) {
      s.patches.splice(i, 1);
      continue;
    }
    for (const p of G.players.values()) {
      if (!api.standing(p) || flat(p.p, q.p) > 1.25 || Math.abs(p.p.y - q.p.y) > 1) {
        continue;
      }
      if (q.k == 'slime') {
        // heavy and slippery: the owner of the body feels it
        if (!G.mine(p)) {
          continue;
        }
        p.slickT = G.time + 0.25;
        const h = Math.hypot(p.v.x, p.v.z);
        if (h > 6) {
          p.v.x *= 6 / h;
          p.v.z *= 6 / h;
        }
      } else if (rules() && G.time - (p.fireT ?? -9) > 0.6) {
        p.fireT = G.time;
        bite(p, 4, q.p, 0);
      }
    }
  }
}
/** Between runs: forgets everything of the last one. */
export const clear = () => draw.clear();
/** Every frame: their effects. */
export const look = () => draw.update();
