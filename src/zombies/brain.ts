// How zombies walk and attack. Only the host runs this. They find the way on the same map of places as the bots
// (bots/nav.js), climb what is in the way and break thin blocks when they are stuck.
// Called by zombies.ts: init, update (host only, every frame), clear; bite/splash/sight/turn also by the moves and bosses.
// Owns per zombie z.br (path, goal, cooldowns) and the map `bitten`. onBite runs on the page that owns the bitten player.
// Careful: only 2 paths are searched a frame (`paths`); z.br is null after again() and must be rebuilt by mind(). A new kind
// that must not use the ground walking returns 'own' from moves.run.
import { V, arr, rr } from '../core.ts';
import { KINDS } from './kinds.ts';
import { chilled } from '../weapons/combat.ts';
import * as moves from './moves.ts';
import * as more from './moves2.ts';
import { levelNow } from '../rules.ts';
import { BITE, QUICK } from './hardcore.ts';

const GRAV = 25,
  CLIMB = 4.2,
  TALL = 10,
  RISE = 1.3,
  BOSS_RISE = 3,
  STUCK = 12,
  FORCE = 30,
  HIGH = 1.5;
const LEAP = 3,
  UP = 2; // kinds of a step, see bots/nav.js
let G,
  Z,
  paths = 0,
  smashT = 0;
const bitten = new Map();
const A = V(),
  B = V(),
  C = V();
const flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const rules = () => G.isHost && !G.net?.settling && G.phase == 'play';

/** Once at start: takes G and listens to its messages. */
export function init(g, api) {
  G = g;
  Z = api;
}
/** Between runs: forgets everything of the last one. */
export function clear() {
  bitten.clear();
  smashT = 0;
}

// ---------- harm ----------
// the host says who was bitten, the owner of that player takes it
export const TOUGH = { easy: 0.7, medium: 1, hard: 1.35 }; // how hard they bite and how much they take
/** Host: says that somebody was bitten; toughness and wave are added here. */
export function bite(p, dmg, from, knock) {
  A.subVectors(p.p, from).setY(0).normalize().y = 0.45;
  const harm =
    dmg * (G.zombies.hardcore ? BITE : 1) * TOUGH[levelNow()] * (1 + 0.04 * Math.max(0, G.zombies.s.wave - 1));
  G.send('zbite', { id: p.id, dmg: +Math.min(harm, 150).toFixed(1), d: arr(A.normalize()), k: knock });
}
/** The owner of the bitten player takes the harm. */
export function onBite(d, from) {
  const p = G.players.get(d.id);
  if (!G.zombies?.on || !(from === G.me || G.net?.rules(from)) || !p || !G.mine(p) || !p.alive || G.zombies.isDown(p)) {
    return;
  }
  G.local('hit', { to: p.id, by: null, dmg: d.dmg, w: 'zombie', head: false, dir: d.d, k: d.k });
}
// everybody standing within r of a place, less at the edge
export function splash(at, r, dmg, knock) {
  for (const p of G.players.values()) {
    if (!Z.standing(p)) {
      continue;
    }
    const d = Math.hypot(p.p.x - at.x, p.p.y + 1.2 - at.y, p.p.z - at.z);
    if (d < r) {
      bite(p, dmg * (1 - (d / r) * 0.4), at, knock);
    }
  }
}

// ---------- eyes ----------
function open(a, b) {
  C.subVectors(b, a);
  const l = C.length();
  return l < 1 || !G.world.ray(a, C.multiplyScalar(1 / l), l - 0.5);
}
/** Is there a clear line from the zombie to the player (ray against the blocks). */
export const sight = (z, p) => open(A.copy(z.p).setY(z.p.y + 1.8 * z.scale), B.copy(p.p).setY(p.p.y + 1.6));
// does anybody look at it
export function seen(z) {
  for (const p of G.players.values()) {
    if (!Z.standing(p)) {
      continue;
    }
    const x = z.p.x - p.p.x,
      zz = z.p.z - p.p.z,
      d = Math.hypot(x, zz) || 1;
    if ((d < 6 || (x * -Math.sin(p.yaw) + zz * -Math.cos(p.yaw)) / d > 0.3) && sight(z, p)) {
      return true;
    }
  }
  return false;
}

// ---------- minds ----------
function mind(z) {
  return (z.br ||= {
    path: [],
    at: -1,
    pathT: G.time + (z.n % 20) / 20,
    thinkT: 0,
    goal: null,
    sight: false,
    mark: z.p.clone(),
    markT: G.time + 1.5,
    tries: 0,
    side: 0,
    sideT: 0,
    best: 1e9,
    bestT: G.time,
    cool: G.time + rr(0.5, 2),
    done: true,
    climbing: false,
    from: 0,
    burnT: 0,
    wantX: 0,
    wantZ: 0,
  });
}
// the nearest one who still stands. It does not change its mind for nothing
function choose(z, b) {
  let best = null,
    top = 1e9;
  for (const p of G.players.values()) {
    if (!Z.standing(p) || Z.shut?.(p.p) || (G.powers.hidden(p) && flat(z.p, p.p) > 6)) {
      continue;
    }
    const s = flat(z.p, p.p) + Math.abs(z.p.y - p.p.y) * 2 - (p === b.goal ? 4 : 0);
    if (s < top) {
      top = s;
      best = p;
    }
  }
  // a decoy balloon fools them (guns/h.js)
  for (const q of G.extra) {
    const s = q.decoy && q.alive ? flat(z.p, q.p) + Math.abs(z.p.y - q.p.y) * 2 - 10 : 1e9;
    if (s < top) {
      top = s;
      best = q;
    }
  }
  // and so does the dancing banana of the shop (shop.js)
  best = Z.lure?.(z) || best;
  // some of them go for the ride of the way out, unless somebody is right there
  const ride = !KINDS[z.k].boss && z.n % 5 < 2 && Z.ride?.();
  if (ride && !(best && flat(z.p, best.p) < 4)) {
    best = ride;
  }
  if (best !== b.goal) {
    b.goal = best;
    b.best = 1e9;
    b.bestT = G.time;
    b.pathT = Math.min(b.pathT, G.time);
  }
}
function findPath(z, b, to) {
  const nav = G.bots?.map?.(),
    was = b.at >= 0 && b.at < b.path.length && !b.tries ? b.path[b.at] : -1;
  b.at = -1;
  if (!nav) {
    return;
  }
  const from = nav.nearest(z.p),
    end = nav.nearest(to);
  if (!nav.path(from, end, b.path, { now: G.time })) {
    return;
  }
  b.at = 0;
  // already past the first place: do not turn back for it
  const n = nav.nodes[b.path[0] >> 2];
  if (b.path.length > 1 && flat(n, z.p) < 2.2 && Math.abs(n.y - z.p.y) < 1.6) {
    b.at = 1;
  }
  // on its way to a place that is on the new path too: go on, or it would walk to and fro between two
  const on = b.path.indexOf(was);
  if (on > b.at && on < 4) {
    b.at = on;
  }
}
// where to walk now: the next place on the path, or straight at the goal. Gives the kind of the step
const way = V();
// Paths know blocks only, not things (the shop, cars, lamps, machines: posts of the map). Who stands on top of one has the
// place right under it on the path and would stand there for good: that place counts as reached, so it walks off the edge.
const onThing = (z, n) => z.ground && n.y < z.p.y && !G.world.solid(z.p.x, z.p.y - 0.3, z.p.z);
function step(z, b, to) {
  const nav = b.sight ? null : G.bots?.map?.();
  while (nav && b.at >= 0 && b.at < b.path.length) {
    const n = nav.nodes[b.path[b.at] >> 2];
    if (flat(n, z.p) < 0.9 + z.r * z.scale * 0.5 && (Math.abs(n.y - z.p.y) < 1.4 || onThing(z, n))) {
      b.at++;
      continue;
    }
    way.set(n.x, n.y, n.z);
    return b.path[b.at] & 3;
  }
  way.copy(to);
  return 0;
}

// ---------- attacks ----------
function swing(z, b) {
  z.act = 'swing';
  z.actT = G.time;
  b.done = false;
}
// something thrown. It lands where they will be, if they stay on their way. src/zombies.ts flies it
function lob(z, p, rock) {
  const from = A.copy(z.p).setY(z.p.y + 2.5 * z.scale),
    t = 0.4 + flat(z.p, p.p) / (rock ? 16 : 18);
  const x = p.p.x + p.v.x * t * 0.5,
    zz = p.p.z + p.v.z * t * 0.5;
  G.send('zspit', {
    id: z.id,
    p: arr(from),
    aim: [x, G.world.ground(x, zz, p.p.y + 1), zz].map((n) => +n.toFixed(2)),
    t: +t.toFixed(2),
    rock,
  });
}
function strike(z, b, p) {
  const K = KINDS[z.k];
  if (p?.ride && flat(z.p, p.p) - p.r < K.reach + z.r * z.scale + 0.8) {
    Z.bump(K.dmg);
  }
  if (z.k == 'popper') {
    return Z.pop(z, true);
  }
  if (b.kind == 'stomp') {
    G.send('zstomp', { p: arr(z.p) });
    // a jump at the right moment clears it
    for (const q of G.players.values()) {
      if (Z.standing(q) && q.p.y < z.p.y + 1.6 && q.p.distanceTo(z.p) < 6.5) {
        bite(q, 22, z.p, 18);
      }
    }
  } else if (b.kind) {
    if (p) {
      lob(z, p, b.kind == 'rock');
    }
  } else {
    // the big ones hit everybody in front of them
    const reach = (z.k == 'seesaw' && z.off & 1 ? 1.3 : K.reach) + z.r * z.scale + 0.6,
      wide = z.k == 'brute' || z.k == 'strongman' || (z.k == 'seesaw' && !(z.off & 1)) || K.boss;
    for (const q of G.players.values()) {
      if ((!wide && q !== p) || !Z.standing(q) || flat(z.p, q.p) > reach || Math.abs(q.p.y - z.p.y) > 2.4 * z.scale) {
        continue;
      }
      if (G.time - (bitten.get(q.id) ?? -9) < 0.45) {
        continue;
      }
      bitten.set(q.id, G.time);
      // without the two on its shoulders there is no bat, only fists
      bite(q, K.dmg, z.p, wide ? 14 : 4);
      const v = G.vehicles?.of?.(q.id);
      if (v) {
        G.vehicles.hurt(v, K.dmg, {});
      }
    }
  }
}

// seconds on top of the swing before it may attack again
function rest(kind) {
  if (kind == 'rock') {
    return 3.5;
  }
  if (kind == 'goo') {
    return rr(2, 3.5);
  }
  return kind == 'stomp' ? 2 : 0.25;
}
// start something if there is somebody for it. b.kind: what the swing does
function attack(z, b, p, d) {
  if (G.time < b.cool) {
    return;
  }
  // the ride is big, and nothing is thrown at it
  if (p.ride) {
    d -= p.r;
  }
  const K = KINDS[z.k],
    dy = Math.abs(p.p.y - z.p.y),
    near = d < (z.k == 'seesaw' && z.off & 1 ? 1.3 : K.reach) + z.r * z.scale + 0.3 && dy < 2.2 * z.scale;
  let kind = near ? '' : null;
  if (z.k == 'chief') {
    if (d < 5.5 && dy < 3 && Math.random() < 0.35) {
      kind = 'stomp';
    } else if (d > 8 && d < 26 && b.sight) {
      kind = 'rock';
    }
  } else if (z.k == 'spitter' && !near && d < 16 && d > 4 && b.sight) {
    kind = 'goo';
  }
  if (kind === null || (p.ride && kind)) {
    return;
  }
  b.kind = kind;
  b.cool = G.time + K.swing + rest(kind);
  swing(z, b);
}

// ---------- blocks in the way ----------
function smash(z, x, zz, r) {
  if (G.time < smashT || !rules()) {
    return;
  }
  const h = G.world.ray(A.copy(z.p).setY(z.p.y + 1.3), B.set(x, 0, zz).normalize(), z.r * z.scale + 1.4);
  if (h?.kind != 'block') {
    return;
  }
  smashT = G.time + 1.2;
  G.send('boom', { p: arr(h.p), r, w: 'zsmash', by: null, s: (Math.random() * 1e9) | 0 });
}
// back out of another way in: it was stuck, or fell
function again(z) {
  const g = Z.gate();
  z.p.copy(Z.spot(g));
  z.v.set(0, 0, 0);
  z.yaw = g.yaw;
  z.act = 'rise';
  z.actT = G.time;
  z.br = null;
}

const gait = (v) => (Math.hypot(v.x, v.z) > 4.2 ? 'run' : 'walk');

// ---------- one zombie ----------
function think(z, dt) {
  const K = KINDS[z.k],
    b = mind(z),
    t = G.time,
    st = z.st,
    v = z.v;
  for (const k in st) {
    if (st[k] <= t) {
      delete st[k];
    }
  }
  z.scale += (K.scale * (st.shrink ? 0.55 : 1) - z.scale) * Math.min(1, dt * 7);
  if (st.burn && (b.burnT -= dt) <= 0) {
    b.burnT = 0.5;
    Z.hit(z, 5, { by: z.burnBy, w: null });
    if (!z.alive) {
      return;
    }
  }
  if (z.stun > 0) {
    z.stun -= dt;
  }
  if (z.act == 'rise') {
    if (t - z.actT < (K.boss ? BOSS_RISE : RISE)) {
      return;
    }
    z.act = 'walk';
    b.bestT = t;
  }
  if (t >= b.thinkT) {
    b.thinkT = t + 0.4;
    choose(z, b);
  }
  const p = b.goal && (b.goal.ride ? Z.ride() : Z.standing(b.goal)) ? b.goal : null,
    to = p ? p.p : Z.hold();
  const d = flat(z.p, to),
    ice = st.ice > t,
    bubble = st.bubble > t,
    dance = st.dance > t;
  if (t >= b.pathT && paths > 0) {
    paths--;
    b.pathT = t + rr(0.9, 1.2);
    b.sight =
      !!p && d < 9 && Math.abs(to.y - z.p.y) < 1.2 && open(A.copy(z.p).setY(z.p.y + 0.8), B.copy(to).setY(to.y + 0.8));
    if (!b.sight) {
      findPath(z, b, to);
    }
  }

  let wx = 0,
    wz = 0,
    kind = 0;
  const busy = ice || bubble || dance || z.stun > 0 || st.lift > t;
  // a special move, see moves.js
  const held = moves.run(z, b, p?.ride ? null : p, d, busy, dt);
  if (held == 'own') {
    b.bestT = t;
    return;
  }
  if (z.act == 'hurt' && t - z.actT > 0.3) {
    z.act = 'walk';
  }
  if (busy) {
    if (z.act == 'swing') {
      z.act = 'walk';
    }
    if (dance) {
      z.yaw += dt * 7;
    }
  } else if (held) {
    b.bestT = t;
  } else if (z.act == 'swing') {
    const gone = t - z.actT;
    if (!b.done && gone >= K.swing * 0.55) {
      b.done = true;
      strike(z, b, p);
      if (!z.alive) {
        return;
      }
    }
    if (gone >= K.swing) {
      z.act = 'walk';
    }
    b.bestT = t;
    if (p) {
      turn(z, to.x - z.p.x, to.z - z.p.z, dt * 8 * (K.turn || 1));
    }
  } else if (z.act != 'hurt') {
    if (p) {
      attack(z, b, p, d);
    }
    // close enough: no need to stand on their toes
    if (p && d < z.r * z.scale + p.r + 0.35 && Math.abs(to.y - z.p.y) < 2) {
      turn(z, to.x - z.p.x, to.z - z.p.z, dt * 8 * (K.turn || 1));
      b.bestT = t;
    }
    // some keep their distance
    else if (p && K.shy && d < K.shy && b.sight) {
      wx = (z.p.x - to.x) / (d || 1);
      wz = (z.p.z - to.z) / (d || 1);
      b.bestT = t;
    } else if (p || d > 3) {
      kind = step(z, b, to);
      wx = way.x - z.p.x;
      wz = way.z - z.p.z;
      const l = Math.hypot(wx, wz) || 1;
      wx /= l;
      wz /= l;
      if (b.sideT > t) {
        const s = wx;
        wx = wx * 0.3 - wz * b.side;
        wz = wz * 0.3 + s * b.side;
      }
    }
  }
  // a way up starts right under it: to that place first, straight up, and only then over the edge (see bots/nav.js)
  const under = kind == UP && !busy && (wx || wz) && z.p.y < way.y + 0.25;
  if (under) {
    const low = G.bots.map().nodes[b.path[b.at - 1] >> 2],
      l = flat(low, z.p);
    if (b.climbing || l < 0.4) {
      if (!b.climbing) {
        climb(z, b);
      }
      wx = wz = 0;
    } else {
      wx = (low.x - z.p.x) / l;
      wz = (low.z - z.p.z) / l;
    }
  }
  b.wantX = wx;
  b.wantZ = wz;

  const speed =
    K.speed *
    (G.zombies.hardcore ? QUICK : 1) *
    (chilled(z) ? 0.45 : 1) *
    (st.shrink > t ? 1.4 : 1) *
    (z.k == 'walker' ? 0.85 + (z.seed % 100) / 330 : 1) *
    (!K.boss && Z.rush() ? 1.5 : 1) *
    more.pace(z);
  const grip = 1 - Math.exp(-(z.ground ? 9 : 2) * dt);
  v.x += (wx * speed - v.x) * grip;
  v.z += (wz * speed - v.z) * grip;
  if (b.climbing && (busy || (!wx && !wz && kind != UP))) {
    b.climbing = false;
  }
  if (bubble) {
    v.y += ((st.bubble - t > 0.3 ? 1.4 : -1) - v.y) * Math.min(1, dt * 4);
  } else if (b.climbing) {
    v.y = kind == UP && !under ? 0 : CLIMB;
  } else {
    v.y = Math.max(-40, v.y - GRAV * G.grav * dt);
  }
  v.y = Math.min(v.y, 30);

  // over a gap, from one roof to the next
  if (kind == LEAP && z.ground && !busy) {
    const l = flat(way, z.p);
    if (l > 1.8) {
      v.y = 10;
      v.x = wx * Math.min(13, l / 0.75);
      v.z = wz * Math.min(13, l / 0.75);
    }
  }
  const r = Math.min(z.r * z.scale, 0.75),
    h = Math.min(z.h * z.scale, 3),
    W = G.world;
  z.p.addScaledVector(v, dt);
  const c = W.collide(z.p, r, h, v);
  z.ground = !!c.ground && v.y <= 0.5;
  const up = way.y - z.p.y;
  if (b.climbing) {
    // over the edge, or no wall any more
    if (!c.wallN && kind != UP) {
      b.climbing = false;
      v.y = 5.5;
      v.x = wx * speed;
      v.z = wz * speed;
    } else if (c.ceil || z.p.y - b.from > TALL) {
      b.climbing = false;
      b.sideT = t + 0.7;
      b.side = Math.random() < 0.5 ? 1 : -1;
    }
  } else if (!busy && (wx || wz)) {
    const wall = c.wallN && c.wallN.x * wx + c.wallN.z * wz < -0.3;
    if (wall) {
      const x = z.p.x - c.wallN.x * (r + 0.35),
        zz = z.p.z - c.wallN.z * (r + 0.35),
        top = W.ground(x, zz, z.p.y + 2.7) - z.p.y;
      // stilts step over what others climb
      if (
        z.ground &&
        top > 0.03 &&
        top <= (z.k == 'stilts' && !(z.off & 1) ? 2.75 : 1.15) &&
        !W.solid(x, z.p.y + top + 1.5, zz)
      ) {
        // those on four legs leap it
        if (K.hound) {
          v.y = 9.5;
        } else {
          z.p.y += top;
        }
      } else if (up < 1.2 && !W.solid(x, z.p.y + 0.5, zz) && !W.solid(x, z.p.y + 1.3, zz)) {
        // a thing, no blocks: round it, not over it
        if (b.sideT <= t) {
          b.side = wz * c.wallN.x - wx * c.wallN.z > 0 ? -1 : 1;
        }
        b.sideT = t + 0.35;
      } else if (z.k == 'miner') {
        more.drill(z, wx, wz);
      } else if (z.k == 'brute' || z.k == 'strongman' || z.k == 'clowncar' || K.boss) {
        smash(z, wx, wz, 2.4);
        if (b.tries) {
          climb(z, b);
        }
      } else if (up > 1.2 || b.tries || W.ground(x, zz, z.p.y + TALL) - z.p.y < 2.7) {
        climb(z, b);
      }
    }
  }
  z.move = b.climbing ? 'climb' : 'ground';
  if (z.act == 'walk' || z.act == 'run' || z.act == 'climb') {
    z.act = b.climbing ? 'climb' : gait(v);
  }
  if (Math.hypot(wx, wz) > 0.1) {
    turn(z, wx, wz, dt * 9 * (K.turn || 1));
  } else if (under) {
    turn(z, way.x - z.p.x, way.z - z.p.z, dt * 9);
  }

  // stuck on a corner or a thing: hop, step aside, break it
  if (t >= b.markT) {
    b.markT = t + 1.5;
    if ((b.wantX || b.wantZ) && !busy && z.p.distanceTo(b.mark) < 0.6) {
      b.tries++;
      b.side = Math.random() < 0.5 ? 1 : -1;
      b.sideT = t + 0.7;
      if (z.ground) {
        v.y = 9;
      }
      if (b.tries > 1) {
        smash(z, b.wantX, b.wantZ, 1.5);
      }
      b.pathT = t;
    } else {
      b.tries = 0;
    }
    b.mark.copy(z.p);
  }
  // no closer for a long time and nobody looks: back to another way in
  const far = z.p.distanceTo(to);
  if (far < b.best - 1 || !p) {
    b.best = far;
    b.bestT = t;
  }
  if (z.p.y < -5 || !isFinite(z.p.x + z.p.y + z.p.z) || (t - b.bestT > STUCK && (t - b.bestT > FORCE || !seen(z)))) {
    again(z);
  }
}
function climb(z, b) {
  b.climbing = true;
  b.from = z.p.y;
}
/** Turns towards (x, zz) by at most the share k. */
export function turn(z, x, zz, k) {
  const a = Math.atan2(-x, -zz);
  z.yaw += Math.atan2(Math.sin(a - z.yaw), Math.cos(a - z.yaw)) * Math.min(1, k);
}
// they push each other apart, the big ones less
function apart(dt) {
  const l = Z.list,
    k = Math.min(1, dt * 12);
  for (let i = 0; i < l.length; i++) {
    const a = l[i];
    if (!a.alive || a.sk == 'under') {
      continue;
    }
    for (let j = i + 1; j < l.length; j++) {
      const q = l[j];
      if (!q.alive || q.sk == 'under' || Math.abs(a.p.y - q.p.y) > HIGH) {
        continue;
      }
      let x = q.p.x - a.p.x,
        z = q.p.z - a.p.z;
      const d = Math.hypot(x, z),
        over = a.r * a.scale + q.r * q.scale - d;
      if (over <= 0) {
        continue;
      }
      if (d < 0.01) {
        x = 0.01;
        z = 0;
      } else {
        x /= d;
        z /= d;
      }
      const m = a.scale ** 3,
        n = q.scale ** 3;
      push(a, (-x * over * k * n) / (m + n), (-z * over * k * n) / (m + n));
      push(q, (x * over * k * m) / (m + n), (z * over * k * m) / (m + n));
    }
  }
}
function push(z, x, zz) {
  if (G.world.solid(z.p.x + x, z.p.y + 1, z.p.z + zz)) {
    return;
  }
  z.p.x += x;
  z.p.z += zz;
}

/** Host, every frame: every living zombie thinks, then they push apart. */
export function update(dt) {
  if (!G.world?.collide) {
    return;
  }
  paths = 2;
  for (const z of Z.list) {
    if (z.alive) {
      think(z, dt);
    }
  }
  apart(dt);
}
