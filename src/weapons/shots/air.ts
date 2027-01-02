// What others can do to a thing in the air: shoot it down, push it back with the boom box, bounce it off a trampoline,
// or remove it because its owner's page says it went off.
// Network: shooting somebody else's thing down sends a 'shot' with x = its owner's id, and the owner pops it.
import { live, drop } from './flight.ts';
import { TYPES } from '../shots.ts';
import { d2 } from './scratch.ts';
import { G, arr } from '../../core.ts';
import { eyeOf, burst, spark } from '../util.ts';
import { gunOf } from './hit.ts';
import { dye } from '../../skins/ammo.ts';
import { turn, syncHole } from './bits.ts';

// ---- shooting at, pushing and blowing up things in the air
// closest shootable along a ray, for hitscan guns
const sh = { t: 0, s: null };

export function rayShots(o, d, max, by) {
  sh.s = null;
  sh.t = max;
  for (const s of live) {
    const T = TYPES[s.type];
    // a trampoline has a size but cannot be popped: it throws shots back instead (hitscan.ts)
    if (!T.size || !T.shot || (s.by === by && s.type != 'jam' && s.type != 'bubble' && !T.own)) {
      continue;
    }
    if (s.by === by && s.t < 0.15) {
      continue;
    }
    d2.copy(s.p).sub(o);
    if (T.up && s.state) {
      d2.y += T.up;
    }
    const t = d2.dot(d);
    if (t < 0 || t > sh.t || d2.lengthSq() - t * t > T.size * T.size) {
      continue;
    }
    sh.t = t;
    sh.s = s;
  }
  return sh.s ? sh : null;
}

// pop it here. If it is not mine, a shot event naming its owner and number asks the owner to pop it
export function shootDown(s, by) {
  if (s.mine) {
    return shotDown(s);
  }
  const p = G.players.get(by);
  if (!p) {
    return;
  }
  eyeOf(p, d2);
  drop(s);
  G.send('shot', { id: by, w: gunOf(s), o: arr(d2), d: [0, 0, 1], s: s.seed, x: s.by });
}

const shotDown = (s) => {
  const was = dye(s.dye);
  TYPES[s.type].shot(s);
  dye(was);
};

export function popShot(type, by, seed) {
  const s = live.find((s) => gunOf(s) === type && s.by === by && s.seed === seed);
  if (!s || !TYPES[s.type].shot) {
    return;
  }
  if (s.mine) {
    shotDown(s);
  } else {
    drop(s);
  }
}

// boom box: everything in the cone flies back where it came from
export const PUSH = new Set([
  'rpg',
  'nuke',
  'toaster',
  'freeze',
  'bees',
  'bubble',
  'disco',
  'jam',
  'boomerang',
  'blackhole',
]);

export function pushShots(o, d, R, cone, by) {
  for (const s of live) {
    if (!PUSH.has(s.type) || s.by === by || (s.type == 'blackhole' && s.state)) {
      continue;
    }
    d2.copy(s.p).sub(o);
    const l = d2.length();
    if (l > R || d2.dot(d) < l * cone) {
      continue;
    }
    const sp = Math.max(20, s.v.length());
    s.v.copy(d).multiplyScalar(sp);
    s.v.y += 2;
    s.skip = null;
    s.life += 0.8;
    s.target = s.by;
    if (s.type == 'jam') {
      s.state = 0;
      s.p.y += 0.3;
    }
    if (s.type == 'boomerang') {
      turn(s);
    }
    burst(spark, s.p, 5, 8, 7, () => ({ c: '#4be1ff' }));
  }
}

// a trampoline: what falls onto it (not its owner's own) goes back the way it came
export function sendBack(at, R, by, f) {
  for (const s of live) {
    if (
      !PUSH.has(s.type) ||
      s.by === by ||
      s.v.y >= 0 ||
      (s.type == 'blackhole' && s.state) ||
      d2.copy(s.p).addScaledVector(s.v, 0.04).distanceTo(at) > R
    ) {
      continue;
    }
    s.v.multiplyScalar(-1);
    s.skip = null;
    s.life += 1.5;
    s.target = s.by;
    if (s.type == 'jam') {
      s.state = 0;
      s.p.y += 0.4;
    }
    if (s.type == 'boomerang') {
      turn(s);
    }
    f(s);
  }
}

// an explosion elsewhere ended somebody's shot: remove the copy nearest to it. Jam jars caught in it go off too
export function onBlast(p, d) {
  if (d.w == 'suck') {
    return syncHole(d.by, p);
  }
  let best = null,
    bd = 14;
  for (const s of live) {
    if (!s.mine && s.by === d.by && gunOf(s) === d.w && !TYPES[s.type].stays) {
      const l = s.p.distanceTo(p);
      if (l < bd) {
        bd = l;
        best = s;
      }
    }
  }
  if (best) {
    drop(best, true);
  }
  for (const s of live) {
    if (s.mine && s.type == 'jam' && s.p.distanceTo(p) < d.r) {
      s.life = Math.min(s.life, s.t + 0.12);
    }
  }
}
