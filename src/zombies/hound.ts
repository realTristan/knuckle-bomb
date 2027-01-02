// The two on four legs. Dogs come in packs, ring whoever they are after, dart in from the sides, bite and hop back. The wolf
// howls the pack faster and leaps from a crouch, with a ring where it will come down. Bodies: bodies/hound.ts.
// move() is run by the host through moves.MOVE (added in moves2.ts init); watch() is what every page sees and hears
// (called from moves2.fx.ts), read from z.sk and z.sp alone.
// Careful: z.mv is the host's memory only. After a change of host a leap has no start: end it and let it fall, never wait.
import { V, rr, pick } from '../core.ts';
import { KINDS } from './kinds.ts';
import * as moves from './moves.ts';
import * as more from './moves2.ts';
import { bite, sight, turn } from './brain.ts';
import { chilled } from '../weapons/combat.ts';
import { QUICK } from './hardcore.ts';

const RING = 4.2, // how far off a dog circles
  NEAR = 8.5, // from here on it minds its own feet
  HOWL = 15, // who hears it
  FAST = 6; // seconds they are faster
let G;
const A = V(),
  B = V();
const flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const bitten = new Map();
/** Once at start. */
export function init(g) {
  G = g;
}
const end = (z, rest) => {
  moves.stop(z, rest);
  moves.mind(z).from = null;
};
function snapAt(z, p, reach) {
  if (flat(z.p, p.p) > reach || Math.abs(z.p.y - p.p.y) > 2 || G.time - (bitten.get(p.id) ?? -9) < 0.45) {
    return;
  }
  bitten.set(p.id, G.time);
  bite(p, KINDS[z.k].dmg, z.p, z.k == 'wolf' ? 14 : 3);
}
// runs the way x,zz on its own legs. True when a wall it cannot jump is in the way
function go(z, dt, x, zz, speed) {
  const W = G.world,
    v = z.v,
    r = z.r * z.scale,
    grip = 1 - Math.exp(-(z.ground ? 9 : 2) * dt);
  speed *= (G.zombies.hardcore ? QUICK : 1) * (chilled(z) ? 0.45 : 1) * more.pace(z);
  v.x += (x * speed - v.x) * grip;
  v.z += (zz * speed - v.z) * grip;
  v.y = Math.max(-40, v.y - 25 * G.grav * dt);
  z.p.addScaledVector(v, dt);
  const c = W.collide(z.p, r, z.h * z.scale, v);
  z.ground = !!c.ground && v.y <= 0.5;
  z.move = 'ground';
  if (z.act != 'swing' && z.act != 'hurt') {
    z.act = Math.hypot(v.x, v.z) > 4.2 ? 'run' : 'walk';
  }
  if (!c.wallN || c.wallN.x * x + c.wallN.z * zz > -0.3) {
    return false;
  }
  // over something low: a jump
  const px = z.p.x - c.wallN.x * (r + 0.35),
    pz = z.p.z - c.wallN.z * (r + 0.35),
    top = W.ground(px, pz, z.p.y + 2.2) - z.p.y;
  if (z.ground && top > 0.03 && top <= 1.15 && !W.solid(px, z.p.y + top + 1, pz)) {
    v.y = 9.5;
    return false;
  }
  return z.ground;
}
// where a jump from z comes down if it goes for `to`: a free place with a clear way over, or nothing
function landing(z, p) {
  const x = p.p.x + p.v.x * 0.2 - z.p.x,
    zz = p.p.z + p.v.z * 0.2 - z.p.z,
    d = Math.hypot(x, zz) || 1;
  // short of them by a head's length
  for (const back of [1, 2, 3]) {
    const k = Math.max(0, d - back) / d,
      to = V(z.p.x + x * k, 0, z.p.z + zz * k);
    to.y = G.world.ground(to.x, to.z, p.p.y + 1);
    if (Math.abs(to.y - z.p.y) > 3 || !G.world.free?.(A.set(to.x, to.y + 0.05, to.z), z.r, z.h)) {
      continue;
    }
    let clear = true;
    for (let i = 1; i < 8 && clear; i++) {
      B.lerpVectors(z.p, to, i / 8);
      clear = !G.world.solid(B.x, B.y + 1.2 + 8.8 * (i / 8) * (1 - i / 8), B.z);
    }
    if (clear) {
      return to;
    }
  }
  return null;
}
// a howl: everybody on four legs near it runs faster
function howl(z) {
  for (const o of G.zombies.list) {
    if (o.alive && KINDS[o.k].hound && o.p.distanceTo(z.p) < HOWL) {
      o.rage = G.time + FAST;
    }
  }
}
function wolf(z, b, p, d, busy, dt) {
  const m = moves.mind(z),
    sk = z.sk;
  if (sk == 'howl') {
    if (busy) {
      end(z, 3);
      return false;
    }
    if (moves.passes(z, dt, 0.35)) {
      howl(z);
    }
    if (z.sp >= 1) {
      end(z, rr(1, 2));
    }
    return true;
  }
  if (sk == 'hop') {
    // room for the next leap
    if (busy || !p) {
      end(z, 2);
      return false;
    }
    const l = flat(z.p, p.p) || 1;
    moves.passes(z, dt, 1);
    go(z, dt, (z.p.x - p.p.x) / l, (z.p.z - p.p.z) / l, 9);
    turn(z, p.p.x - z.p.x, p.p.z - z.p.z, dt * 14);
    if (z.sp >= 1 && z.ground) {
      m.to = null;
      moves.start(z, 'crouch');
    }
    return 'own';
  }
  if (sk == 'crouch') {
    if (busy || !p) {
      end(z, 3);
      return false;
    }
    // the spot is picked half way through: who moves after that is not there any more
    if (moves.passes(z, dt, 0.4) || (z.sp > 0.4 && !m.to)) {
      m.to = landing(z, p);
      if (!m.to) {
        end(z, 1.5);
        return false;
      }
      G.send('zfx', { k: 'leap', p: [+m.to.x.toFixed(2), +m.to.y.toFixed(2), +m.to.z.toFixed(2)] });
    }
    const at = m.to || p.p;
    turn(z, at.x - z.p.x, at.z - z.p.z, dt * 10);
    if (z.sp >= 1) {
      moves.start(z, 'pounce');
      m.from = z.p.clone();
    }
    return true;
  }
  if (sk == 'pounce') {
    // a new host does not know where from: it falls where it is
    if (!m.from || !m.to) {
      end(z, 2);
      return false;
    }
    moves.passes(z, dt, 1);
    z.p.lerpVectors(m.from, m.to, z.sp).y += 8.8 * z.sp * (1 - z.sp);
    z.v.set(0, 0, 0);
    z.ground = false;
    turn(z, m.to.x - m.from.x, m.to.z - m.from.z, 1);
    if (z.sp >= 1) {
      z.ground = true;
      for (const q of G.players.values()) {
        if (api(q) && q.p.distanceTo(z.p) < 2.4) {
          bite(q, KINDS.wolf.dmg * 1.25, z.p, 18);
        }
      }
      G.send('zfx', { k: 'thud', p: [+z.p.x.toFixed(2), +z.p.y.toFixed(2), +z.p.z.toFixed(2)] });
      moves.start(z, 'land');
      m.to = m.from = null;
    }
    return 'own';
  }
  if (sk == 'land') {
    // winded for a moment
    moves.passes(z, dt, 1);
    if (z.sp >= 1) {
      end(z, rr(0.5, 1));
      b.at = -1;
      b.pathT = G.time;
      b.cool = G.time + 0.4;
      m.leapT = G.time + rr(3, 5);
    }
    return true;
  }
  if (busy || !p || z.act == 'swing' || z.act == 'hurt' || !z.ground || G.time < m.cool || d > 22 || !sight(z, p)) {
    return false;
  }
  if (
    d > 5 &&
    G.time > (m.howlT || 0) &&
    G.zombies.list.some((o) => o.alive && o !== z && KINDS[o.k].hound && o.p.distanceTo(z.p) < HOWL)
  ) {
    m.howlT = G.time + rr(11, 14);
    moves.start(z, 'howl');
    return true;
  }
  const ready = G.time > (m.leapT || 0) && Math.abs(p.p.y - z.p.y) < 2.5;
  // too close to leap: when its bite is done it springs back first
  if (ready && d <= 4.5 && b.done && z.act != 'swing' && G.time < b.cool) {
    z.v.y = 7;
    z.ground = false;
    moves.start(z, 'hop');
    return 'own';
  }
  if (ready && d > 4.5 && d < 11) {
    m.to = null;
    moves.start(z, 'crouch');
    return true;
  }
  return false;
}
const api = (p) => p.alive && !G.zombies.isDown(p);
function dog(z, b, p, d, busy, dt) {
  const m = moves.mind(z);
  if (busy || !p || p.ride) {
    if (z.sk) {
      end(z, 1);
    }
    return false;
  }
  // far off, or behind something: like everybody else, by the path
  if (!z.sk && (d > NEAR || Math.abs(p.p.y - z.p.y) > 2 || G.time < (m.off || 0) || !sight(z, p))) {
    return false;
  }
  if (z.act == 'swing' || (z.act == 'hurt' && G.time - z.actT > 0.3)) {
    z.act = 'run';
  }
  m.side ||= z.n & 1 ? 1 : -1;
  const dx = p.p.x - z.p.x,
    dz = p.p.z - z.p.z,
    l = Math.hypot(dx, dz) || 1,
    speed = KINDS.dog.speed;
  if (z.sk == 'hop') {
    moves.passes(z, dt, 1);
    go(z, dt, -dx / l, -dz / l, speed * 0.75);
    turn(z, dx, dz, dt * 14);
    if (z.sp >= 1 && z.ground) {
      end(z, 0);
      m.dart = G.time + rr(0.9, 2.6);
    }
    return 'own';
  }
  if (z.sk == 'snap') {
    const was = z.sp;
    // it runs in; at half way it is there (or gives up) and the jaws go
    if (was < 0.5) {
      z.sp = l < 2 ? 0.5 : Math.min(0.49, was + dt / 2.4);
      if (was + dt / 2.4 >= 0.49 && l >= 2) {
        end(z, 0);
        m.dart = G.time + 1;
      }
      go(z, dt, dx / l, dz / l, speed * 1.15);
    } else {
      z.sp = Math.min(1, was + dt / 0.5);
      go(z, dt, dx / l, dz / l, l > 1.6 ? speed * 0.5 : 0);
      if (was < 0.76 && z.sp >= 0.76) {
        snapAt(z, p, 2.5);
      }
      if (z.sp >= 1) {
        moves.start(z, 'hop');
        z.v.y = 6.5;
        z.v.x = (-dx / l) * speed;
        z.v.z = (-dz / l) * speed;
        z.ground = false;
      }
    }
    turn(z, dx, dz, dt * 12);
    return 'own';
  }
  m.dart ||= G.time + rr(0.4, 2);
  if (G.time > m.dart && l < 6.5) {
    moves.start(z, 'snap');
    return 'own';
  }
  // round and round, each from its own side
  const a = Math.atan2(-dz, -dx) + m.side * 0.65,
    x = p.p.x + Math.cos(a) * RING - z.p.x,
    zz = p.p.z + Math.sin(a) * RING - z.p.z,
    n = Math.hypot(x, zz) || 1;
  if (go(z, dt, x / n, zz / n, speed * 0.85)) {
    m.side = -m.side;
    m.walls = (m.walls || 0) + 1;
    if (m.walls > 2) {
      // no room here: by the path for a while, straight at them
      m.walls = 0;
      m.off = G.time + 2.5;
    }
  }
  turn(z, z.v.x, z.v.z, dt * 10);
  return 'own';
}
/** Host: one of them, each frame. Same answers as moves.run. */
export function move(z, b, p, d, busy, dt) {
  const held = (z.k == 'dog' ? dog : wolf)(z, b, p, d, busy, dt);
  if (held == 'own') {
    b.bestT = G.time;
  }
  return held;
}

// ---------- on every page ----------
const seen = new WeakMap(),
  howled = new WeakMap();
const play = (name, o) => G.audio?.play?.(name, o);
function puff(x, y, z, vy, s, life, c) {
  G.fx?.puff?.({
    p: V(x, y, z),
    v: V(rr(-0.4, 0.4), vy, rr(-0.4, 0.4)),
    s,
    life,
    c,
    c2: c,
    g: 0,
    drag: 2,
    grow: 0.1,
    op: 0.75,
  });
}
const ring = (p, r, t, c) => G.fx?.ring?.(A.set(p.x, p.y + 0.15, p.z), r, t, c);
// growls, barks, the howl and who it drives on
export function watch(z, tick) {
  let v = seen.get(z);
  if (!v) {
    seen.set(z, (v = { sk: null, sp: 0, act: z.act, ring: 0 }));
  }
  const p = z.p,
    wolf_ = z.k == 'wolf';
  if (z.sk != v.sk && z.sp < 0.45) {
    if (z.sk == 'snap') {
      play('zombie_bark', { p, pitch: rr(0.92, 1.12) });
    } else if (z.sk == 'howl') {
      play('zombie_howl', { p });
    } else if (z.sk == 'crouch') {
      play('zombie_growl', { p, pitch: 0.75, vol: 1 });
    } else if (z.sk == 'pounce') {
      play('zombie_bark', { p, pitch: 0.55 });
    }
  }
  if (z.sk == 'howl' && z.sp >= 0.35 && (v.sk != 'howl' || v.sp < 0.35)) {
    ring(p, HOWL * 0.6, 0.6, '#ff5a3c');
    G.fx?.pop?.('Faster!', A.set(p.x, p.y + 3.6, p.z), 26, '#ff8a3c', true);
    for (const o of G.zombies.list) {
      if (o.alive && KINDS[o.k].hound && o.p.distanceTo(p) < HOWL) {
        howled.set(o, G.time + FAST);
      }
    }
  }
  v.sk = z.sk;
  v.sp = z.sp;
  if (!z.alive || !tick) {
    return;
  }
  // the crouch: dust scraped up behind it
  if (z.sk == 'crouch') {
    puff(
      p.x + Math.sin(z.yaw) * 1.4 + rr(-0.5, 0.5),
      p.y + 0.2,
      p.z + Math.cos(z.yaw) * 1.4,
      1.5,
      rr(0.3, 0.55),
      0.4,
      '#cbb89a',
    );
  }
  // driven on: red steam off its back and a ring at its feet
  if (howled.get(z) > G.time) {
    const back = rr(-0.7, 0.5);
    puff(
      p.x - Math.sin(z.yaw) * back + rr(-0.25, 0.25),
      p.y + (z.k == 'dog' ? 1.2 : 2),
      p.z - Math.cos(z.yaw) * back,
      rr(2, 3.5),
      rr(0.14, 0.26),
      0.45,
      pick(['#ff3b2e', '#ff8a1c']),
    );
    if (G.time > v.ring) {
      v.ring = G.time + 0.55;
      ring(p, wolf_ ? 1.8 : 1.1, 0.4, '#ff5a3c');
    }
  } else if (Math.random() < 0.006) {
    play('zombie_growl', { p, pitch: wolf_ ? 0.75 : rr(1.1, 1.35), vol: 0.7 });
  }
}
