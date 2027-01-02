// Local first person body: movement and camera. Fixed 120 Hz steps, drawn in between.
// For the monke animations it keeps on self: move, grab, grabHand, landT, landV, stride
// (stride grows by PI per footstep, the foot lands at every multiple of PI).
import type { PlayerApi, World } from './types/body.ts';
import { V, clamp, lerp, arr, rr } from './core.ts';
import { aim, firing, reset as resetAim } from './aim.ts';
import { run, spring } from './powerups.ts';
import { feetOf, fuelOf } from './upgrades.ts';
import { FLOAT, LEAP, splash, surface, swim, wet } from './world/water.ts';
import { less as calm } from './comfort.ts';

const boost = (p) => run(p) * feetOf(p);
const STEP = 1 / 120;
export const T = {
  run: 11,
  accel: 95,
  stop: 62,
  airAccel: 46,
  hopMax: 20,
  cap: 32,
  gravity: 25,
  jump: 11.6,
  coyote: 0.14,
  buffer: 0.18,
  slideBoost: 4.5,
  slideMin: 15,
  slideMax: 24,
  slideDrag: 3.5,
  slideEvery: 0.8,
  slideJump: 2.5,
  slam: 42,
  slamR: 5,
  slamJump: 16.5,
  jetTime: 1.6,
  jetUp: 9.5,
  jetRefill: 2.5,
  // seconds of strength, metres a second up and sideways, the leap up the wall, and running along one
  climb: 3.2,
  climbUp: 7.4,
  climbSide: 6.5,
  climbDown: 6,
  leap: 14.5,
  leapCost: 0.8,
  wallRun: 1.5,
  wallRunMin: 6.5,
  wallRunTop: 15,
  flingReach: 7.5,
  flingMin: 21,
  flingMax: 30,
  flingAdd: 9,
  flingEvery: 0.26,
};
// stand in until the world module is there
const FLAT: World = {
  pads: [],
  ground: () => 0,
  solid: (x, y) => y < 0,
  collide(p, r, h, v) {
    const hit = p.y <= 0;
    if (hit) {
      p.y = 0;
      if (v.y < 0) {
        v.y = 0;
      }
    }
    return { ground: hit, wallN: null, ceil: false };
  },
  ray: (o, d, max) =>
    d.y < 0 && -o.y / d.y <= max
      ? { t: -o.y / d.y, p: o.clone().addScaledVector(d, -o.y / d.y), n: V(0, 1, 0), kind: 'floor' }
      : null,
};

let G,
  W = FLAT,
  P;
const prev = V(),
  safe = V(),
  wish = V(),
  wall = V(),
  lastWall = V(),
  grabV = V(),
  tmp = V(),
  dir = V();
const a: Record<string, any> = {}; // everything that is cleared on spawn
function clean() {
  Object.assign(a, {
    acc: 0,
    jump: 0,
    slide: 0,
    coyote: 0,
    airT: 0,
    groundT: 0,
    jetHold: 0,
    jumped: false,
    sliding: false,
    slideCd: 0,
    slam: 0,
    slamT: 9,
    climbT: 0,
    climbP: 0,
    climbing: false,
    runT: 0,
    wallRun: 0,
    turns: 0,
    wallT: 0,
    wallJumps: 0,
    charges: 2,
    flingCd: 0,
    grabT: 0,
    hand: 1,
    deny: 0,
    pops: 0,
    hop: 0,
    jetSnd: 0,
    impact: 0,
    padT: 0,
    dip: 0,
    dipV: 0,
    step: 0,
    low: 0,
    roll: 0,
    fov: 0,
    dive: 0,
    bob: 0,
    hover: 0,
    pull: 0,
    zoom: 0,
    mag: 1.35,
    noZoom: 0,
    walk: 1,
    fx: 0,
    fxV: 0,
    swim: false,
    out: 0,
    loose: 0,
    stroke: 0,
    float: 0,
    chute: 0,
  });
}
const death = { on: false, t: 0, by: null, yaw: 0, pitch: -0.3, p: V(), own: 0 };
const has = (k) => P.st[k] > G.time;
// Bodies push each other apart softly, and landing on a head or a parked car bounces. Everybody moves only the
// players they own, so both sides give way. Call it before collide, which keeps the result out of walls.
// Returns the player or vehicle that was bounced on.
const ROOM = 0.5;
// diving: in a ground slam, which lands on a car but not on a head. 'fist': the Giant's own, which bounces off nothing
export function apart(p, dt, diving) {
  const v = p.v,
    s = p.scale || 1;
  let on = null;
  for (const q of G.targets()) {
    if (q === p || !q.alive || q.ghost || G.vehicles?.of?.(q.id)) {
      continue;
    }
    const k = q.scale || 1;
    if (
      shove(
        p,
        q.p.x,
        q.p.z,
        p.p.y - q.p.y,
        p.r * s + q.r * k + ROOM * Math.min(1, s),
        q.h * k,
        p.h * s,
        p.id < q.id ? 1 : -1,
        dt,
      ) &&
      !diving
    ) {
      on = q;
    }
  }
  for (const c of G.vehicles?.list || []) {
    if (c.dead || c.v.lengthSq() > 6) {
      continue;
    } // a moving one runs you over instead
    const K = c.K,
      x = -Math.sin(c.yaw) * K.len,
      z = -Math.cos(c.yaw) * K.len;
    for (let e = -1; e < 2; e += 2) {
      if (
        shove(p, c.p.x + x * e, c.p.z + z * e, p.p.y - c.p.y, K.rad * 0.85 + p.r * s, K.h - 0.5, p.h * s, e, dt) &&
        diving != 'fist'
      ) {
        on = c;
      }
    }
  }
  if (on) {
    v.y = clamp(-v.y * 0.6, 8, 14);
  }
  return on;
}
function shove(p, x, z, dy, R, h, tall, way, dt) {
  const v = p.v,
    dx = p.p.x - x,
    dz = p.p.z - z,
    d = Math.hypot(dx, dz);
  if (d >= R || dy >= h || -dy >= tall) {
    return false;
  }
  if (v.y < -3 && dy > h * 0.6 && d < R * 0.8) {
    return true;
  }
  const nx = d > 0.01 ? dx / d : way,
    nz = d > 0.01 ? dz / d : 0,
    gap = R - d,
    go = Math.min(10, 1.5 + gap * 14) * dt;
  p.p.x += nx * Math.min(go, gap);
  p.p.z += nz * Math.min(go, gap);
  const into = v.x * nx + v.z * nz;
  if (into < 0) {
    const k = into * clamp(gap * 2.5, 0, 1) * (1 - Math.exp(-30 * dt));
    v.x -= nx * k;
    v.z -= nz * k;
  }
  return false;
}
const snd = (n, vol = 1, pitch = 1) => {
  const o = { vol, pitch, own: true };
  G.audio?.play?.(n, o);
};

export function init(g) {
  G = g;
  clean();
  const api: PlayerApi = {
    fling,
    knock,
    teleport,
    zoom: 0,
    charges: 2,
    T,
    view: { recoil: 0, punch: 0 },
    // strength left in the arms, 1 to 0, and is this a run along a wall
    get arms() {
      return Math.max(0, 1 - a.climbT / strength());
    },
    get onRun() {
      return a.wallRun !== 0;
    },
    get atWall() {
      return a.wallT > 0;
    },
    get pops() {
      return a.pops;
    },
    // still flying from a fling (goals), and when a fling was last refused (js/status.js)
    flung: 0,
    noFling: 0,
  };
  G.player = api;
  G.on('spawn', (d) => {
    if (d.id != G.me || !G.self()) {
      return;
    }
    death.on = false;
    teleport(V(d.p[0], d.p[1], d.p[2]), d.yaw || 0);
  });
  G.on('die', (d) => {
    if (d.id != G.me || !G.self()) {
      return;
    }
    P = G.self();
    death.on = true;
    death.t = 0;
    death.by = d.by;
    death.p.copy(P.p);
    death.yaw = P.yaw;
    death.pitch = -0.28;
    death.own = 0;
    G.player.zoom = 0;
  });
  // effects others should see too
  G.on('slam', (d) => slamLook(V(...d.p), d.k, d.r, d.id));
  G.on('slap', (d) => slapLook(V(...d.p)));
  // my own dance is watched from outside for a moment
  G.on('emote', (d) => {
    if (d.id === G.me) {
      a.showT = G.time + 2.5;
    }
  });
  G.on('hurt', (d) => {
    if (d.id === G.me) {
      a.showT = 0;
    }
  });
}

export function reset(G, mode) {
  clean();
  death.on = false;
  G.player.zoom = G.player.view.recoil = G.player.view.punch = G.player.flung = G.player.noFling = 0;
  if (mode == 'menu' || !G.self()) {
    return;
  }
  P = G.self();
  const s = G.world?.spawns;
  if (s?.length) {
    const q = s[(Math.random() * s.length) | 0];
    teleport(q, Math.atan2(q.x, q.z));
  } else {
    teleport(V(0, 0, 8), 0);
  }
}

function teleport(p, yaw) {
  P = G.self();
  if (!P) {
    return;
  }
  clean();
  resetAim();
  P.p.copy(p);
  P.v.set(0, 0, 0);
  if (yaw != null) {
    P.yaw = yaw;
  }
  P.pitch = 0;
  P.fuel = 1;
  P.grab = null;
  P.grabHand = 'R';
  P.landT = -9;
  P.landV = P.stride = 0;
  P.move = 'air';
  P.ground = P.jet = false;
  prev.copy(p);
  safe.copy(p);
}

// push from hits and blasts
function knock(v) {
  P = G.self();
  if (!P?.alive || !isFinite(v.x + v.y + v.z)) {
    return;
  }
  if (v.lengthSq() < 30) {
    P.v.add(v);
    return;
  } // small hits only nudge
  P.v.x += v.x;
  P.v.y = Math.max(P.v.y, 0) * 0.5 + v.y;
  P.v.z += v.z;
  if (v.y > 2) {
    leave();
  }
  a.sliding = false;
  a.slam = 0;
  a.out = 0.3;
  a.climbing = false; // a hard hit tears you off a wall
  a.loose = 0.25;
}
function leave() {
  P.ground = false;
  a.coyote = 0;
  a.airT = 0;
  a.sliding = false;
}

export function update(G, dt) {
  P = G.self();
  if (G.mode == 'menu' || !P) {
    return;
  }
  W = G.world?.collide ? G.world : FLAT;
  const I = G.input,
    raw = G.raw || dt;
  // the play of the match, a photo, or watching somebody: their own camera
  cut(0);
  if (G.replay?.camera(raw) || G.photo?.camera(raw) || G.watch?.camera(raw) || G.escape?.camera(raw)) {
    return;
  }
  if (G.horror?.control(raw)) {
    lens(0);
    return;
  } // a ghost flies by itself
  if (!P.alive) {
    deadCam(raw);
    return;
  }
  death.on = false;
  if (G.drone && I) {
    G.drone.take(I);
  } // a remote controlled thing has my keys, I just stand

  // look, slower while zoomed in
  const z = a.zoom,
    held = frozen(),
    glass = zoomOf(P.w);
  a.mag = ease(a.mag, glass.mag, 20, raw);
  const slow = 1 / lerp(1, a.mag, z);
  a.walk = lerp(1, glass.move, z);
  const ride = !!G.vehicles?.of?.(G.me);
  if (I) {
    const h = ride || G.drone ? null : aim(P, I, raw),
      k = slow * (h ? h.slow : 1);
    P.yaw += (h ? h.yaw : 0) - I.lookX * k;
    P.pitch = clamp(P.pitch + (h ? h.pitch : 0) + I.lookY * k, -1.54, 1.54);
    if (h && firing()) {
      I.fire = true;
    }
  }
  if (has('dance') && !calm.matches) {
    P.yaw += 0.7 * dt;
  }
  if (P.yaw > Math.PI) {
    P.yaw -= 2 * Math.PI;
  } else if (P.yaw < -Math.PI) {
    P.yaw += 2 * Math.PI;
  }
  if (!isFinite(P.yaw + P.pitch)) {
    P.yaw = P.pitch = 0;
  }

  if (ride) {
    P.move = 'ride';
    P.grab = null;
    P.jet = P.ground = false;
    prev.copy(P.p);
    safe.copy(P.p);
    a.acc = a.slam = a.climbT = 0;
    a.sliding = false;
    return; // the vehicle moves us and the camera
  }

  // down: crawl, and nothing else
  if (G.zombies?.isDown(P) && I) {
    I.fire = I.fireHit = I.jump = I.jumpHit = I.slide = I.slideHit = I.flingHit = I.jet = false;
  }
  if (I) {
    G.escape?.control(P, I);
  }

  if (held && I) {
    I.fwd = I.strafe = 0;
    I.fire = I.fireHit = I.jump = I.jumpHit = I.slide = I.slideHit = I.flingHit = I.jet = false;
    P.v.x = P.v.z = 0;
  }
  // remember presses, they also survive hit stop
  if (I?.jumpHit) {
    a.jump = T.buffer;
  }
  if (I?.slideHit) {
    a.slide = 0.2;
  }
  if (I?.flingHit && fling()) {
    a.noZoom = 0.35;
  }
  // sliding, flinging and slamming need both hands
  a.noZoom -= dt;
  if (I?.alt && (a.sliding || a.slam > 0 || a.noZoom > 0)) {
    I.alt = false;
    I.unzoom?.();
  }

  // a map may carry me along (escalators) or hold me on a ride, see js/maps/park.js
  if (W.map?.carry?.(P, dt, I?.jumpHit)) {
    prev.copy(P.p);
    safe.copy(P.p);
    a.acc = a.jump = a.slam = 0;
    a.sliding = false;
    camera(raw, dt);
    return;
  }
  a.acc = Math.min(a.acc + dt, 0.1);
  while (a.acc >= STEP) {
    a.acc -= STEP;
    prev.copy(P.p);
    step(STEP);
  }
  camera(raw, dt);
}
// before a duel round nobody moves, looking is fine
export const frozen = () =>
  (G.mode == 'duel' && G.rules?.duel?.phase == 'ready') ||
  !!G.horror?.frozen(G.self()) ||
  !!G.variant?.still?.(G.self());
// how long a full jetpack burns
export function jetTime(p) {
  const horror = G.mode == 'horror' ? p.tank || 1 : 1;
  return T.jetTime * fuelOf(p) * (G.mode == 'duel' ? 0.5 : horror);
}
// zoom of a weapon: how much bigger things look and how fast you walk
const ZOOM = { mag: 1.35, move: 0.8 };
export function zoomOf(w) {
  const q = G.weapons?.defs?.[w]?.zoom;
  const own = q?.fov < 1 ? 1 / q?.fov : q?.fov,
    usual = w == 'sniper' ? 4.5 : 1.35;
  ZOOM.mag = q?.fov > 0 ? own : usual;
  ZOOM.move = q?.move ?? 0.8;
  return ZOOM;
}

const toward = (v, x, z, max) => {
  const dx = x - v.x,
    dz = z - v.z,
    l = Math.hypot(dx, dz),
    k = l > max ? max / l : 1;
  v.x += dx * k;
  v.z += dz * k;
};
function setSpeed(s) {
  const v = P.v,
    h = Math.hypot(v.x, v.z);
  if (h > 0.01) {
    v.x *= s / h;
    v.z *= s / h;
  }
}

/** The one word for how a body moves right now (animations and sounds read p.move). Bots use it too. */
export function moveName(is: {
  slam: boolean;
  climb: boolean;
  swim: boolean;
  jet: boolean;
  slide: boolean;
  ground: boolean;
}) {
  if (is.slam) {
    return 'slam';
  }
  if (is.climb) {
    return 'climb';
  }
  if (is.swim) {
    return 'swim';
  }
  if (is.jet) {
    return 'jet';
  }
  if (is.slide) {
    return 'slide';
  }
  return is.ground ? 'ground' : 'air';
}
function step(dt) {
  const I = G.input,
    v = P.v,
    s = P.scale || 1,
    grav = T.gravity * (G.grav ?? 1);
  const stunned = P.stun > 0,
    bubble = has('bubble'),
    dance = has('dance'),
    ice = has('ice') || !!G.world?.slick?.(P.p) || P.slickT > G.time;
  const steer = dance ? 0.35 : 1,
    ctl = stunned || bubble ? 0 : steer,
    iced = has('ice');
  if (stunned) {
    P.stun -= dt;
  }
  a.jump -= dt;
  a.slide -= dt;
  a.slideCd -= dt;
  a.flingCd -= dt;
  a.slamT += dt;
  a.wallT -= dt;
  a.padT -= dt;
  a.out -= dt;
  a.loose -= dt;
  a.chute -= dt;
  if ((a.grabT -= dt) <= 0 && !a.climbing) {
    P.grab = null;
  }

  // where the keys point
  const sin = Math.sin(P.yaw),
    cos = Math.cos(P.yaw);
  let f = (I?.fwd || 0) * ctl,
    r = (I?.strafe || 0) * ctl;
  const il = Math.hypot(f, r);
  if (il > 1) {
    f /= il;
    r /= il;
  }
  wish.set(-sin * f + cos * r, 0, -cos * f - sin * r);
  const push = Math.min(1, il * ctl);
  const jumpKey = !!I?.jump && ctl > 0 && !iced;
  // an ice block slides, and that is all: no jump, jet, climb or slam
  if (iced) {
    a.jump = a.slam = 0;
    a.slide = Math.min(a.slide, 0);
    a.loose = 0.1;
  }

  const dry = !a.swim;
  a.swim = !bubble && !a.climbing && wet(P, a);
  if (bubble) {
    inBubble(dt);
  } else if (a.swim) {
    inWater(dt, f, r, dry, jumpKey, s);
  } else if (P.ground) {
    onGround(dt, push, ice, stunned);
  } else {
    inAir(dt, push, jumpKey, grav, s);
  }
  if (bubble || a.swim || P.ground || a.slam) {
    a.wallRun = 0;
  } // or the view stays tilted

  // limits
  const h = Math.hypot(v.x, v.z);
  if (h > T.cap) {
    setSpeed(T.cap + (h - T.cap) * Math.exp(-7 * dt));
  }
  v.y = clamp(v.y, -46, 36);

  const on = apart(P, dt, P.giantS?.wind > 0 ? 'fist' : a.slam > 0);
  if (on) {
    if (a.slam) {
      slam(a.slam - P.p.y, s);
    } // it comes down on the roof
    leave();
    a.jump = 0;
    a.jetHold = -0.15;
    a.dipV += 2;
    P.fuel = Math.min(1, P.fuel + 0.3);
    snd('jump', 0.8, 1.3);
    G.monkes?.get?.(on.id)?.anim.pop(-7);
  }
  const was = P.ground,
    fall = v.y;
  P.p.addScaledVector(v, dt);
  const c = W.collide(P.p, P.r * s, P.h * s, v);
  if (!isFinite(P.p.x + P.p.y + P.p.z + v.x + v.y + v.z)) {
    P.p.copy(safe);
    v.set(0, 0, 0);
  }
  P.p.x = clamp(P.p.x, -W.bounds.x, W.bounds.x);
  P.p.z = clamp(P.p.z, -W.bounds.z, W.bounds.z);
  if (c.ceil && a.climbing) {
    a.climbT = T.climb;
  }
  const under = P.p.y < 0; // the ground is at 0 everywhere, never below it
  if (under) {
    P.p.y = 0;
    v.y = Math.max(0, v.y);
  }

  P.ground = (c.ground || under) && v.y <= 0.5 && !a.swim; // nobody walks on the sand below
  if (c.wallN && Math.abs(c.wallN.y) < 0.5) {
    wall.copy(c.wallN);
    a.wallT = 0.14;
    if (P.ground) {
      stepUp(s);
    }
  } else if (a.climbing && !P.ground && a.wallT < 0.1 && v.y > 0) {
    // reached the top: pop over the edge
    a.climbing = false;
    v.y = Math.max(v.y, 7);
    v.x += -wall.x * 5.5;
    v.z += -wall.z * 5.5;
    a.dipV += 1.5;
    snd('jump', 0.5, 1.2);
  }
  if (P.ground && was) {
    // a ledge lifts the body at once, the view follows smoothly
    const rise = P.p.y - prev.y,
      most = 1.1 * Math.hypot(P.p.x - prev.x, P.p.z - prev.z) + 0.004,
      jolt = rise - clamp(rise, -most, most);
    prev.y += jolt;
    a.step = clamp(a.step - jolt, -1.3, 1.3);
  }
  if (P.ground) {
    safe.copy(P.p);
    if (!was) {
      land(-fall, s);
    }
    if (!was && boing(-fall, jumpKey)) {
      a.airT = 0;
      pads();
      return;
    }
    a.groundT += dt;
    a.airT = 0;
    a.coyote = T.coyote;
    if (a.groundT > 0.05) {
      P.fuel = Math.min(1, P.fuel + T.jetRefill * dt);
      if (a.flingCd <= 0) {
        a.charges = 2;
      }
    }
  } else {
    a.groundT = 0;
    a.airT += dt;
    a.coyote -= dt;
    if (!jumpKey) {
      a.jetHold = 0;
    }
  }
  pads();
  footsteps(dt);
  P.move = moveName({
    slam: !!a.slam,
    climb: a.climbing || !!a.wallRun,
    swim: a.swim,
    jet: P.jet,
    slide: a.sliding || a.chute > 0,
    ground: P.ground,
  });
  G.player.charges = a.charges;
}

function onGround(dt, push, ice, stunned) {
  const v = P.v;
  let h = Math.hypot(v.x, v.z);
  P.jet = a.climbing = false;
  a.climbT = a.wallJumps = a.turns = a.runT = a.wallRun = 0;
  lastWall.set(0, 0, 0);
  v.y = -1;

  if (has('dance')) {
    if (a.groundT > 0.22) {
      v.y = 7.5;
      leave();
      snd('jump', 0.4, rr(1.1, 1.4));
      return;
    }
  }
  if (a.jump > 0 && !stunned) {
    jump(h, push);
    return;
  }

  // a water slide takes you along
  const flow = G.world?.soft?.(P.p)?.flow;
  if (flow) {
    if ((a.jetSnd -= dt) <= 0) {
      a.jetSnd = 0.16;
      snd('chute', clamp(h * 0.04, 0.2, 0.7), 0.85 + h * 0.015);
    }
    a.chute = 0.15;
    v.x += flow[0] * dt;
    v.z += flow[1] * dt;
    h = Math.hypot(v.x, v.z);
    v.y = -1 - h;
  }

  // slide: a fresh press, or still holding it when landing fast
  const hold = !!G.input?.slide && !stunned;
  if (!a.sliding && hold && (a.slide > 0 || (a.groundT < 0.03 && h > 8)) && (push > 0.2 || h > 3)) {
    a.sliding = true;
    a.slide = 0;
    if (a.slideCd <= 0 && h < T.slideMax) {
      a.slideCd = T.slideEvery;
      const to = Math.min(T.slideMax, Math.max(T.slideMin, h + T.slideBoost));
      if (push > 0.2 && h < T.run + 1) {
        v.x = (wish.x / push) * to;
        v.z = (wish.z / push) * to;
      } else {
        setSpeed(to);
      }
      snd('slide', 0.8, rr(0.95, 1.05));
      dust(P.p, 3, 2);
      h = Math.hypot(v.x, v.z);
    }
  }
  if (a.sliding && (!hold || h < 5)) {
    a.sliding = false;
  }
  if (a.sliding) {
    if ((a.jetSnd -= dt) <= 0) {
      a.jetSnd = 0.15;
      snd('slide', clamp(h * 0.025, 0.15, 0.6), 0.7 + h * 0.02);
    }
    if (push) {
      toward(v, (wish.x / push) * h, (wish.z / push) * h, h * 1.7 * dt);
      setSpeed(h);
    }
    setSpeed(Math.max(0, h - (ice ? 1 : T.slideDrag) * dt));
    return;
  }

  // run: snappy up to run speed, extra speed fades slowly so a late hop still keeps it
  if (stunned) {
    toward(v, 0, 0, 14 * dt);
    return;
  }
  if (push) {
    const top = T.run * push * boost(P) * (ice ? 1.25 : 1) * a.walk,
      keep = a.groundT < 0.1 ? h : h - 15 * dt,
      to = Math.max(top, keep) / push;
    toward(v, wish.x * to, wish.z * to, (ice ? 13 : T.accel * (G.weather?.grip(P.p) ?? 1)) * dt);
  } else {
    toward(v, 0, 0, (ice ? 2 : (h > T.run + 2 ? 34 : T.stop) * (G.weather?.grip(P.p) ?? 1)) * dt);
  }
}

function jump(h, push) {
  const v = P.v;
  const big = a.slamT < 0.3;
  v.y = (big ? T.slamJump : T.jump) * spring(P);
  if (a.sliding) {
    if (h < 26) {
      setSpeed(h + T.slideJump);
    }
    v.y += 0.8;
  } else if (push > 0.5 && h > T.run * 0.85 && a.groundT < 0.1 && a.hop > 0 && h < T.hopMax) {
    setSpeed(Math.min(T.hopMax, h * 1.05 + 0.3)); // well timed hops add speed
  }
  a.hop = 1;
  a.jump = 0;
  a.jetHold = -0.13;
  leave();
  a.slamT = 9;
  a.dipV += 1.1;
  snd('jump', big ? 1 : 0.6, big ? 0.8 : rr(0.95, 1.1));
  if (big) {
    dust(P.p, 6, 4);
    G.fx?.shake?.(0.12);
  }
}

function inAir(dt, push, jumpKey, grav, s) {
  const v = P.v,
    h = Math.hypot(v.x, v.z);
  a.sliding = false;
  const touching = a.wallT > 0;

  if (a.jump > 0 && P.stun <= 0 && !a.slam) {
    if (a.coyote > 0) {
      jump(h, push);
      return;
    }
    if (touching) {
      if (facesWall() && P.pitch > -0.5 && !a.wallRun && a.climbT < strength()) {
        leapUp(s);
      } else {
        wallJump(s);
      }
      return;
    }
  }
  if (a.slam) {
    v.y = -T.slam;
    toward(v, 0, 0, 20 * dt);
    return;
  }
  if (a.slide > 0 && P.stun <= 0) {
    const gap = P.p.y - W.ground(P.p.x, P.p.z, P.p.y + 0.3);
    if (gap > 1.7) {
      a.slide = 0;
      a.slam = P.p.y;
      a.climbing = P.jet = false;
      v.y = -T.slam;
      v.x *= 0.4;
      v.z *= 0.4;
      snd('fling', 0.5, 0.6);
      return;
    }
  }

  // steer: turning never adds speed beyond what we have
  if (push) {
    const most = Math.max(h, T.run * push * boost(P)),
      acc = (P.jet ? 40 : T.airAccel) * dt;
    v.x += wish.x * acc;
    v.z += wish.z * acc;
    const n = Math.hypot(v.x, v.z);
    if (n > most) {
      v.x *= most / n;
      v.z *= most / n;
    }
  }

  // hand over hand up a wall
  const into = -(wish.x * wall.x + wish.z * wall.z);
  if (touching && lastWall.dot(wall) < 0.5) {
    lastWall.copy(wall);
    if (++a.turns < 4) {
      a.climbT = Math.max(0, a.climbT - T.climb * 0.6);
    } // a new wall gives new strength, a corner not forever
  }
  const can = touching && a.loose <= 0 && into > (a.climbing ? 0.1 : 0.4) && G.input.fwd > 0.3 && a.airT > 0.05;
  // coming in fast at a flat angle is a wall run, not a climb that would stop you
  const runs = !a.climbing && into < 0.7 && a.runT < T.wallRun && Math.abs(v.z * wall.x - v.x * wall.z) > T.wallRunMin;
  // the last bit to an edge always works, however tired the arms are
  if (can && !runs && (a.climbT < strength() || edgeNear(s)) && (a.climbing || v.y < 9)) {
    climb(dt, s);
    return;
  }
  if (wallRun(dt, push, grav)) {
    return;
  }
  a.climbing = false;

  // jetpack: hold, a quick tap stays a buffered jump
  a.jetHold = jumpKey ? a.jetHold + dt : 0;
  const near = v.y < 0 && a.jump > 0 && P.p.y - W.ground(P.p.x, P.p.z, P.p.y + 0.3) < -v.y * T.buffer;
  P.jet = jumpKey && a.jetHold > 0.1 && P.fuel > 0 && !near;
  if (P.jet) {
    P.fuel = Math.max(0, P.fuel - dt / jetTime(P));
    if (v.y < T.jetUp) {
      v.y = Math.min(T.jetUp, v.y + (v.y < 0 ? 85 : 44) * dt);
    } else {
      v.y -= grav * dt;
    }
    if ((a.jetSnd -= dt) <= 0) {
      a.jetSnd = 0.13;
      snd('jet', 0.45, 0.9 + (1 - P.fuel) * 0.35);
    }
    return;
  }
  // a little hang at the top, a bit heavier on the way down
  const falling = v.y < 0 ? 1.12 : 1,
    hang = Math.abs(v.y) < 2.5 && jumpKey ? 0.6 : falling;
  v.y -= grav * hang * dt;
  if (can && v.y < -5) {
    v.y = -5;
  } // tired arms still slow the fall
}

// ---------- walls ----------
// nobody gets away over a roof in horror
const strength = () => (G.mode == 'horror' ? 1.2 : T.climb);
const facesWall = () => G.input.fwd > 0.3 && -(wish.x * wall.x + wish.z * wall.z) > 0.4;
function edgeNear(s) {
  const d = P.r * s + 0.5,
    x = P.p.x - wall.x * d,
    z = P.p.z - wall.z * d,
    y = W.ground(x, z, P.p.y + 3.2 * s),
    top = y - P.p.y;
  // only with air above it: half way up a tall wall is no edge
  return top > 0.1 && top < 2.8 * s && !W.solid(x, y + 0.3, z) && !W.solid(x, y + 1.3, z);
}
// hand over hand: up, down when looking down, and sideways
function climb(dt, s) {
  const v = P.v;
  if (!a.climbing) {
    a.climbing = true;
    a.climbP = 0;
    pull(s);
  }
  a.climbT += dt;
  const was = Math.floor(a.climbP / Math.PI);
  a.climbP += (dt * Math.PI) / 0.2;
  if (Math.floor(a.climbP / Math.PI) != was) {
    pull(s);
  }
  const k = Math.sin(a.climbP),
    down = P.pitch < -0.7;
  const up = down ? -T.climbDown : T.climbUp * (0.8 + 0.4 * k * k);
  // what speed is left from a jump is kept
  v.y = v.y > up && !down ? Math.max(up, v.y - T.gravity * 0.6 * dt) : lerp(v.y, up, 1 - Math.exp(-22 * dt));
  const tx = -wall.z,
    tz = wall.x,
    side = (wish.x * tx + wish.z * tz) * T.climbSide,
    hold = 1 - Math.exp(-14 * dt),
    now = v.x * tx + v.z * tz,
    go = lerp(now, side, hold);
  v.x = tx * go - wall.x * 0.6;
  v.z = tz * go - wall.z * 0.6;
  P.jet = false;
}
// jump while climbing: a big pull up the same wall
function leapUp(s) {
  const v = P.v;
  a.jump = 0;
  a.jetHold = -0.2;
  a.climbT += T.leapCost;
  a.climbing = false;
  v.y = Math.max(v.y, G.mode == 'horror' ? T.jump : T.leap);
  v.x = v.x * 0.5 - wall.x;
  v.z = v.z * 0.5 - wall.z;
  a.dipV += 1.8;
  pull(s);
  snd('fling', 0.5, 1.3);
  slapLook(tmp);
}
// fast along a wall: run on it for a moment
function wallRun(dt, push, grav) {
  const v = P.v,
    tx = -wall.z,
    tz = wall.x,
    along = v.x * tx + v.z * tz,
    fast = Math.abs(along);
  const on =
    a.wallT > 0 &&
    a.loose <= 0 &&
    !(P.stun > 0) &&
    push > 0.5 &&
    G.input.fwd > 0.3 &&
    fast > T.wallRunMin &&
    v.y < 7 &&
    a.runT < T.wallRun &&
    wish.x * wall.x + wish.z * wall.z < 0.45;
  if (!on) {
    a.wallRun = 0;
    return false;
  }
  const way = Math.sign(along);
  if (!a.wallRun) {
    v.y = Math.max(v.y, 3.5);
    snd('tap', 0.6, 1.1);
  }
  a.wallRun = way;
  a.runT += dt;
  a.climbing = P.jet = false;
  const go = way * Math.min(Math.max(fast, T.wallRunTop), fast + 12 * dt);
  v.x = tx * go - wall.x * 1.5;
  v.z = tz * go - wall.z * 1.5;
  v.y -= grav * (a.runT < T.wallRun * 0.6 ? 0.18 : 0.5) * dt;
  const was = Math.floor(P.stride / Math.PI);
  P.stride += (fast * dt * Math.PI) / 2.6;
  if (Math.floor(P.stride / Math.PI) != was) {
    snd('step', 0.6, rr(1, 1.2));
  }
  return true;
}

// Float with the head out, swim where you look, down with crouch or by looking down, up with jump.
// At the surface a jump kicks you out of it, and a wall in front of you is climbed
function inWater(dt, f, r, dry, jumpKey, s) {
  const v = P.v,
    I = G.input,
    limp = P.stun > 0,
    over = surface() - FLOAT * s - P.p.y,
    top = over < 0.5,
    sin = Math.sin(P.yaw),
    cos = Math.cos(P.yaw);
  a.sliding = P.jet = false;
  a.chute = 0;
  if (dry) {
    a.dipV -= clamp(-v.y * 0.25, 0, 6);
    a.hop = 0;
    if (v.y < -16) {
      G.fx?.shake?.(0.15);
    }
  }
  if (a.slam) {
    slam(a.slam - P.p.y, s);
  }
  a.climbT = a.wallJumps = a.turns = 0;
  lastWall.set(0, 0, 0);
  P.fuel = Math.min(1, P.fuel + T.jetRefill * dt);
  if (a.flingCd <= 0) {
    a.charges = 2;
  }
  if (!limp && top && (a.jump > 0 || (jumpKey && v.y > 4.5))) {
    // pressed in time, or still going up from a dive
    v.y = LEAP * spring(P);
    a.jump = 0;
    a.jetHold = -0.2;
    a.out = 0.35;
    a.swim = false;
    a.dipV += 1.4;
    leave();
    snd('jump', 0.6, 0.9);
    return;
  }
  if (!limp && top && a.wallT > 0 && a.loose <= 0 && I.fwd > 0.3 && -(wish.x * wall.x + wish.z * wall.z) > 0.4) {
    a.climbing = true;
    a.swim = false;
    a.climbP = 0;
    a.airT = 1;
    a.out = 0.1;
    v.y = 3;
    pull(s);
    return;
  }
  // under water forward is where the eyes point. At the surface a glance down does not dive yet
  const free = top && P.pitch > -0.55 ? 0 : P.pitch,
    cp = Math.cos(free);
  const up = limp ? 0 : clamp(Math.sin(free) * f + (jumpKey ? 1 : 0) - (I?.slide ? 1 : 0), -1, 1);
  a.slide = 0;
  swim(P, a, dt, -sin * f * cp + cos * r, -cos * f * cp - sin * r, up, boost(P) * a.walk);
  const h = Math.hypot(v.x, v.z, top ? 0 : v.y);
  a.stroke += dt * (1.6 + h * 0.5);
  // the free hand pulls through the water, the other one holds the gun
  if (h < 3 || firing() || I?.fire || I?.alt || a.zoom > 0.2 || a.flingCd > 0) {
    return;
  }
  const c = Math.cos(a.stroke),
    q = Math.sin(a.stroke),
    ahead = 0.95 + c * 0.5,
    left = 0.42 + Math.max(0, q) * 0.12;
  P.grab = grabV.set(
    P.p.x - sin * ahead * s - cos * left * s,
    P.p.y + (P.eye - 0.5 + q * 0.42 + Math.sin(P.pitch) * 0.7) * s,
    P.p.z - cos * ahead * s + sin * left * s,
  );
  P.grabHand = 'L';
  a.grabT = 0.1;
}
// vinyl throws you back up, more so with jump held
function boing(fall, jumpKey) {
  const q = G.world?.soft?.(P.p),
    v = P.v;
  if (!q?.k || fall < 3.5) {
    return false;
  }
  const up = Math.min(q.most || 15, fall * q.k + (jumpKey ? 4 : 0));
  if (up < 4) {
    return false;
  }
  v.y = up;
  leave();
  a.jump = 0;
  a.jetHold = -0.15;
  a.dipV += 1.5;
  P.fuel = Math.min(1, P.fuel + 0.25);
  a.charges = 2;
  return true;
}

function wallJump(s) {
  const v = P.v,
    k = Math.max(0.45, 1 - a.wallJumps * 0.14),
    fx = -Math.sin(P.yaw),
    fz = -Math.cos(P.yaw);
  // looking into the wall kicks straight off it
  const into = Math.min(0, fx * wall.x + fz * wall.z),
    dx = fx - wall.x * into * 1.6,
    dz = fz - wall.z * into * 1.6;
  const along = Math.max(0, v.x * dx + v.z * dz);
  const go = clamp(along * 0.6 + 6, 8, 20);
  v.x = wall.x * 7 + dx * go;
  v.z = wall.z * 7 + dz * go;
  v.y = (12 + Math.max(0, P.pitch) * 3) * k;
  a.wallJumps++;
  a.runT = Math.max(0, a.runT - 0.8);
  a.jump = a.wallT = 0;
  a.climbing = false;
  a.jetHold = -0.2;
  if (a.climbT < strength()) {
    a.climbT = Math.max(0, a.climbT - 0.5);
  } // tired arms stay tired
  a.dipV += 1.2;
  a.roll += (wall.x * Math.cos(P.yaw) - wall.z * Math.sin(P.yaw)) * 0.05;
  a.hand = -a.hand;
  handAt(
    tmp
      .copy(P.p)
      .addScaledVector(wall, -P.r * s)
      .setY(P.p.y + 1.6 * s),
    0.2,
  );
  snd('tap', 0.9, 0.8);
  snd('jump', 0.6, 1.15);
  G.fx?.shake?.(0.06);
  slapLook(tmp);
}

function inBubble(dt) {
  const v = P.v;
  a.climbing = P.jet = a.sliding = false;
  a.slam = 0;
  if (P.ground) {
    leave();
  }
  v.y += (2.4 + Math.sin(G.time * 2.4) * 0.6 - v.y) * 3 * dt;
  toward(v, 0, 0, 4 * dt);
  if (P.p.y > 24) {
    v.y = Math.min(v.y, 0);
  }
  if (a.jump <= 0) {
    return;
  }
  a.jump = 0;
  a.dipV += 1.4;
  snd('bubble', 0.5, 1 + a.pops * 0.12);
  if (++a.pops < 6) {
    return;
  }
  a.pops = 0;
  (P.stEnd ||= {}).bubble = G.time; // rules give a short break before the next one
  G.send('status', { id: P.id, k: 'bubble', t: 0 });
  snd('pop');
}

// right mouse: grab something close and throw yourself where you look
const REACH = [
  [1, 0, 0],
  [1, 0, -1],
  [0, 0, -1],
  [1, 1, 0],
  [1, -1, 0],
  [0, 1, 0],
  [0, -1, 0],
  [1, 0, 1],
];
function fling() {
  P = G.self();
  if (!P?.alive || !G.canPlay() || P.stun > 0 || has('bubble') || has('ice') || a.flingCd > 0) {
    return false;
  }
  const s = P.scale || 1,
    cp = Math.cos(P.pitch),
    look = V(-Math.sin(P.yaw) * cp, Math.sin(P.pitch), -Math.cos(P.yaw) * cp);
  const eye = tmp
      .copy(P.p)
      .setY(P.p.y + P.eye * s)
      .clone(),
    cos = Math.cos(P.yaw),
    sin = Math.sin(P.yaw);
  let hit = null;
  if (a.charges > 0) {
    for (const [f, r, u] of REACH) {
      dir.set(look.x * f + cos * r, look.y * f + u, look.z * f - sin * r).normalize();
      hit = W.ray(eye, dir, T.flingReach * Math.max(1, s)); // a giant has long arms
      if (hit && !(hit.kind == 'bound' && hit.n.y < 0)) {
        break;
      }
      hit = null;
    }
  }
  if (!hit) {
    // nothing in reach is a small tick, no charge left is a dull one, and the pips shake
    if (G.time > a.deny) {
      a.deny = G.time + 0.2;
      if (a.charges > 0) {
        snd('tap', 0.25, 1.7);
      } else {
        G.player.noFling = G.time;
        snd('empty', 0.6, 0.7);
      }
    }
    return false;
  }
  const n = hit.n,
    v = P.v,
    vn = look.dot(n);
  dir.copy(look);
  if (vn < 0) {
    if (n.y > 0.5) {
      dir.y -= 2 * vn;
    } // slap the floor: bounce off it
    else {
      dir.addScaledVector(n, -vn); // wall or ceiling: along the surface
      if (n.y > -0.5) {
        dir.y += -vn * 0.9;
      } // and over the top of a wall
    }
  }
  if (P.p.y - W.ground(P.p.x, P.p.z, P.p.y + 0.3) < 1) {
    dir.y = Math.max(dir.y, 0.45);
  }
  dir.normalize();
  const speed = clamp(Math.max(0, v.dot(dir)) + T.flingAdd, T.flingMin, T.flingMax);
  v.copy(dir).multiplyScalar(speed);
  if (n.y < 0.5) {
    v.addScaledVector(n, 1.5);
  }
  const side = (hit.p.x - P.p.x) * cos - (hit.p.z - P.p.z) * sin;
  a.hand = Math.abs(side) > 0.3 ? Math.sign(side) : -a.hand;
  handAt(hit.p, 0.24);
  G.player.charges = --a.charges;
  G.player.flung = G.time + 2;
  a.flingCd = T.flingEvery;
  a.slam = a.climbT = 0;
  a.climbing = false;
  a.jetHold = -0.15;
  a.dipV += 2;
  a.roll += a.hand * 0.035;
  a.fxV += 30;
  a.out = 0.3;
  a.loose = 0.2;
  leave();
  snd('fling', 0.9, rr(0.95, 1.08));
  G.fx?.shake?.(0.12);
  G.input?.rumble?.(0.5, 90);
  G.send('slap', { p: arr(hit.p) });
  return true;
}

function handAt(p, t) {
  P.grab = grabV.copy(p);
  P.grabHand = a.hand > 0 ? 'R' : 'L';
  a.grabT = t;
}
function pull(s) {
  a.hand = -a.hand;
  const side = a.hand * 0.38 * s;
  tmp.set(P.p.x - wall.x * P.r * s + wall.z * side, P.p.y + 2.9 * s, P.p.z - wall.z * P.r * s - wall.x * side);
  // keep the hand on the player's own right or left
  if ((tmp.x - P.p.x) * Math.cos(P.yaw) - (tmp.z - P.p.z) * Math.sin(P.yaw) > 0 != a.hand > 0) {
    tmp.x -= wall.z * side * 2;
    tmp.z += wall.x * side * 2;
  }
  handAt(tmp, 0.3);
  snd('tap', 0.5, rr(0.85, 1.1) * (a.climbT > strength() - 0.9 ? 0.6 : 1)); // the arms are going
}

function land(v, s) {
  P.landT = G.time;
  P.landV = Math.max(0, v);
  a.groundT = 0;
  a.pops = 0;
  P.fuel = Math.min(1, P.fuel + 0.15);
  P.stride = Math.round((P.stride || 0) / Math.PI) * Math.PI; // the next step starts from a planted foot
  if (a.flingCd <= 0) {
    G.player.flung = 0;
  }
  if (a.slam) {
    slam(a.slam - P.p.y, s);
    return;
  }
  a.dipV -= clamp(v * 0.22, 0, 6);
  if (v > 5) {
    snd('land', clamp(v / 24, 0.2, 1), rr(0.9, 1.1));
  }
  if (v > 13) {
    dust(P.p, 5, 3);
    G.fx?.shake?.(clamp((v - 13) * 0.012, 0, 0.2));
  }
}

function slam(drop, s) {
  a.slam = 0;
  a.slamT = 0;
  a.dipV -= 8;
  // a big one hits a little wider, not by its whole size
  const k = clamp(drop / 14, 0.25, 1),
    R = T.slamR * (0.8 + k * 0.5) * Math.min(s, 1.5);
  G.fx?.shake?.(0.25 + k * 0.3);
  G.input?.rumble?.(0.9, 180);
  G.send('slam', { id: P.id, p: arr(P.p), k: +k.toFixed(2), r: +R.toFixed(2) });
  let got = 0;
  for (const t of G.targets()) {
    if (t == P || !t.alive) {
      continue;
    }
    const dx = t.p.x - P.p.x,
      dz = t.p.z - P.p.z,
      d = Math.hypot(dx, dz);
    if (d > R || Math.abs(t.p.y - P.p.y) > 2.6 || slamWall(P.p, t.p)) {
      continue;
    }
    const near = 1 - (d / R) * 0.6,
      l = d || 1;
    G.rules?.hit?.(t, Math.round((12 + 20 * k) * near), {
      by: P.id,
      w: 'slam',
      head: false,
      dir: [dx / l, 0.6, dz / l],
      knock: (8 + 8 * k) * near,
    });
    got++;
  }
  got += slamCars(P, R, 20 + 40 * k);
  if (!got) {
    return;
  }
  G.hitstop(0.07);
  G.fx?.flash?.('#fff6e6', 0.12);
  G.fx?.pop?.('Slam', V(P.p.x, P.p.y + 3 * s, P.p.z), 34, '#ffcb1f', true);
}
// is there a wall between the one who slams and the one next to it
const low = V(),
  to = V();
export function slamWall(from, at) {
  low.copy(from).y += 1;
  to.copy(at).y += 1;
  const l = to.sub(low).length();
  if (l < 1.5) {
    return false;
  }
  const h = G.world?.ray?.(low, to.divideScalar(l), l);
  return !!h && h.t < l - 0.8;
}
export function slamCars(by, R, dmg) {
  let got = 0;
  for (const v of G.vehicles?.list || []) {
    if (v.dead || Math.hypot(v.p.x - by.p.x, v.p.z - by.p.z) > R + v.K.rad || Math.abs(v.p.y - by.p.y) > 3.5) {
      continue;
    }
    G.vehicles.hurt(v, Math.round(dmg), { by: by.id, w: 'slam' });
    got++;
  }
  return got;
}
// what everybody sees and hears: r is how far it really reaches
function slamLook(p, k, r, id) {
  G.audio?.play?.('slam', { p, own: id == G.me, vol: 0.6 + 0.4 * k });
  const sea = surface();
  if (sea - p.y > 1) {
    splash(p.x, p.z, 0.6 + k * 0.5);
    G.fx?.ring?.(p.setY(sea + 0.1), r, 0.5, '#ffffff', true);
    return;
  } // a cannonball
  const me = G.self();
  if (id != G.me && me?.alive) {
    const n = 1 - me.p.distanceTo(p) / (r * 3);
    if (n > 0) {
      G.fx?.shake?.(0.35 * n);
    }
  }
  p.y += 0.12;
  G.fx?.ring?.(p, r, 0.4, '#fff6e6', true);
  G.fx?.ring?.(p, r * 0.6, 0.7, '#54506a', true); // the cracked floor
  dust(p, 10, 6 + 4 * k);
  // bits of the floor fly up in a circle
  for (let i = 0, n = Math.round(8 + 12 * k); i < n; i++) {
    const q = (i / n) * 6.28,
      c = Math.cos(q),
      t = Math.sin(q),
      R = 1 + k;
    G.fx?.cube?.({
      p: V(p.x + c * R, p.y + 0.1, p.z + t * R),
      v: V(c * rr(3, 7), rr(5, 7 + 5 * k), t * rr(3, 7)),
      s: rr(0.14, 0.2 + 0.22 * k),
      c: ['#8d8799', '#b3a9b8', '#54506a'][i % 3],
      life: rr(0.6, 1),
      g: 26,
    });
  }
}
function slapLook(p) {
  dust(p, 5, 3);
}
function dust(p, n, speed) {
  if (!G.fx?.puff) {
    return;
  }
  for (let i = 0; i < n; i++) {
    const q = (i / n) * 6.28 + rr(-0.3, 0.3);
    G.fx.puff({
      p: V(p.x + Math.cos(q) * 0.4, p.y + 0.15, p.z + Math.sin(q) * 0.4),
      v: V(Math.cos(q) * speed, rr(0.5, 1.8), Math.sin(q) * speed),
      drag: 4,
      s: rr(0.18, 0.36),
      grow: 0.06,
      c: '#fff6e8',
      c2: '#c9b199',
      op: 0.75,
      life: 0.4,
    });
  }
}

// small rubble is walked over, not bumped into
function stepUp(s) {
  const into = P.v.x * wall.x + P.v.z * wall.z,
    going = wish.x * wall.x + wish.z * wall.z;
  if (into > 0.2 || going > -0.2) {
    return;
  }
  const d = P.r * s + 0.2,
    x = P.p.x - wall.x * d,
    z = P.p.z - wall.z * d,
    y = P.p.y;
  const up = W.ground(x, z, y + 1.15) - y;
  if (up < 0.03 || up > 1.12) {
    return;
  }
  for (let q = 0.15; q < P.h * s; q += 0.5) {
    if (W.solid(x, y + up + q, z) || W.solid(P.p.x, y + up + q, P.p.z)) {
      return;
    }
  }
  P.p.y += up + 0.01;
  P.p.x -= wall.x * 0.06;
  P.p.z -= wall.z * 0.06;
}

function pads() {
  const list = G.world?.pads;
  if (!list || a.padT > 0) {
    return;
  }
  for (let i = 0; i < list.length; i++) {
    const q = list[i],
      dx = P.p.x - q.p.x,
      dz = P.p.z - q.p.z,
      y = P.p.y - q.p.y;
    if (dx * dx + dz * dz > q.r * q.r || y < -0.6 || y > 0.8) {
      continue;
    }
    a.padT = 0.3;
    a.slam = a.climbT = 0;
    a.climbing = false;
    P.v.y = q.up || 20;
    P.fuel = 1;
    a.charges = 2;
    a.jump = 0;
    a.jetHold = -0.3;
    a.dipV += 3;
    leave();
    P.p.y += 0.02;
    snd('jump', 1, 0.7);
    G.fx?.ring?.(P.p.clone(), 2.4, 0.3, G.PAL.yel, true);
    return;
  }
}

function footsteps(dt) {
  if (!P.ground || a.sliding) {
    return;
  }
  const h = Math.hypot(P.v.x, P.v.z);
  if (h < 0.6) {
    return;
  }
  // the King is heavy: slower, deeper steps that shake the ground
  const was = Math.floor(P.stride / Math.PI),
    king = P.king && !(P.giantT > G.time);
  P.stride += (h * dt * Math.PI) / (1.05 + h * 0.125) / (king ? 1.5 : 1);
  if (Math.floor(P.stride / Math.PI) == was) {
    return;
  }
  snd('step', king ? 1 : clamp(h * 0.05, 0.1, 0.6), king ? rr(0.5, 0.6) : rr(0.9, 1.1));
  if (king) {
    G.fx?.shake?.(0.1);
  }
}

// camera motion is gentle, follows the animation state, and is off with shake at 0 or reduced motion
const ease = (x, to, k, dt) => x + (to - x) * (1 - Math.exp(-k * dt));
function camera(raw, _dt) {
  const cam = G.cam,
    set = G.save.data.set,
    s = P.scale || 1,
    M = calm.matches ? 0 : clamp(set.shake ?? 1, 0, 1.5);
  const h = Math.hypot(P.v.x, P.v.z),
    m = P.move,
    strafe = G.input?.strafe || 0;
  for (let left = Math.min(raw, 0.05); left > 0; left -= STEP) {
    const t = Math.min(left, STEP);
    a.dipV += (-170 * a.dip - 19 * a.dipV) * t;
    a.dip += a.dipV * t;
    a.fxV += (-120 * a.fx - 20 * a.fxV) * t;
    a.fx += a.fxV * t;
  }
  a.step = ease(a.step, 0, 16, raw);
  a.low = ease(a.low, m == 'slide' ? 1 : 0, 14, raw);
  a.dive = ease(a.dive, m == 'slam' ? 1 : 0, 16, raw);
  a.bob = ease(a.bob, m == 'ground' && h > 0.6 ? 0.35 + 0.65 * clamp(h / T.run, 0, 1) : 0, 10, raw);
  a.hover = ease(a.hover, m == 'jet' ? 1 : 0, 9, raw);
  a.float = ease(a.float, m == 'swim' ? 1 : 0, 8, raw);
  a.pull = ease(a.pull, m == 'climb' ? 1 : 0, 14, raw);
  // on a wall the head leans away from it
  const lean = a.wallRun ? -(wall.x * Math.cos(P.yaw) - wall.z * Math.sin(P.yaw)) * 0.13 : 0;
  a.roll = ease(a.roll, lean || -strafe * (m == 'ground' ? 0.012 : 0.02), 9, raw);
  a.fov = ease(a.fov, clamp((h - 11.5) / 20, 0, 1) * 11 + (m == 'slam' ? 5 : 0), 6, raw);
  a.zoom = ease(a.zoom, G.player.zoom || 0, 20, raw);

  const foot = P.stride || 0,
    t = G.time,
    steady = 1 - a.zoom * 0.85,
    K = M * steady;
  const climb = a.pull * a.hand;
  const side = (Math.sin(foot) * 0.035 * a.bob + Math.sin(t * 2.1) * 0.05 * a.hover + climb * 0.05) * K;
  const lift =
    ((Math.abs(Math.sin(foot)) - 0.5) * 0.09 * a.bob +
      Math.sin(t * 3.3) * 0.05 * a.hover +
      Math.sin(a.climbP) ** 2 * 0.08 * a.pull +
      (Math.sin(t * 1.9) * 0.05 + Math.sin(a.stroke * 2) * 0.02) * a.float +
      clamp(a.dip, -0.55, 0.3)) *
    K;
  const k = clamp(a.acc / STEP, 0, 1),
    cos = Math.cos(P.yaw),
    sin = Math.sin(P.yaw);
  cam.position.lerpVectors(prev, P.p, k);
  cam.position.x += cos * side;
  cam.position.z -= sin * side;
  cam.position.y += P.eye * s - a.low * 1.05 * s + a.step + lift * s;
  cam.rotation.set(
    clamp(
      P.pitch + G.player.view.recoil + (a.dip * 0.05 - a.dive * 0.07 - Math.sin(a.climbP * 2) * 0.012 * a.pull) * K,
      -1.56,
      1.56,
    ),
    P.yaw,
    (a.roll +
      a.low * 0.05 +
      Math.sin(foot) * 0.0035 * a.bob +
      Math.sin(t * 1.7) * 0.012 * a.hover -
      climb * 0.022 +
      Math.sin(a.stroke) * clamp(h / 9, 0, 1) * 0.022 * a.float) *
      K,
    'YXZ',
  );
  // a giant is watched from behind, so there is something to see
  if (P.giantT > t) {
    const cp = Math.cos(cam.rotation.x);
    dir.set(sin * cp, -Math.sin(cam.rotation.x), cos * cp);
    // over the right shoulder, always from as far. What stands between is cut away
    const eye = tmp.copy(cam.position);
    cam.position.addScaledVector(dir, 19);
    cam.position.x += cos * 6.5;
    cam.position.z -= sin * 6.5;
    cam.position.y = Math.max(P.p.y + 1.5, cam.position.y - 3);
    const mid = eye.sub(cam.position).dot(dir) * -1;
    let edge = 0;
    for (const up of [0.95, 0.5, 0.12]) {
      to.copy(P.p);
      to.y += P.eye * s * up;
      const back = low.copy(cam.position).sub(to),
        far = back.length(),
        hit = W.ray?.(to, back.divideScalar(far), far);
      if (hit) {
        edge = Math.max(edge, mid - hit.t * back.dot(dir) + 0.4);
      }
    }
    // but nothing of the giant itself, which leans out of or into the picture when one looks up or down
    cut((a.cut = Math.min(mid - Math.abs(dir.y) * P.eye * s - 2.8, ease(a.cut || 0, edge, 14, raw))));
    P.third = P.giantSee = true;
  } else if (P.giantSee) {
    P.third = P.giantSee = false;
    a.cut = 0;
  }
  // from the front, and back as soon as you move or shoot
  if (a.showT > t && !(P.giantT > t) && P.alive && !G.input?.fire && Math.hypot(P.v.x, P.v.z) < 2) {
    const yaw = P.yaw,
      out = dir.set(-Math.sin(yaw), 0.12, -Math.cos(yaw)).normalize(),
      hit = W.ray?.(cam.position, out, 6);
    cam.position.addScaledVector(out, hit ? Math.max(1.5, hit.t - 0.4) : 5.5);
    cam.position.y -= 0.5;
    cam.rotation.set(-0.08, yaw + Math.PI, 0, 'YXZ');
    P.third = P.showing = true;
  } else {
    a.showT = 0;
    if (P.showing) {
      P.showing = false;
      if (!(P.giantT > t)) {
        P.third = false;
      }
    }
  }
  lens(a.fov * M + a.fx * M + G.player.view.punch * 6 * M);
  G.drone?.camera(cam);
  G.fx?.camera?.(cam);
}
// nothing nearer than this is drawn
function cut(d) {
  d = Math.max(0.08, d);
  if (Math.abs(G.cam.near - d) < 0.01) {
    return;
  }
  G.cam.near = d;
  G.cam.updateProjectionMatrix();
}
// the setting is the sideways view on a 4:3 screen, as in most shooters
const RAD = Math.PI / 180;
function lens(add) {
  const cam = G.cam,
    set = clamp(G.save.data.set.fov || 85, 50, 120);
  let v = (2 * Math.atan(Math.tan((set * RAD) / 2) * 0.75)) / RAD;
  if (cam.aspect < 1) {
    v = Math.min(92, v / Math.sqrt(cam.aspect));
  }
  v =
    (2 * Math.atan(Math.tan((Math.min(v + add * (1 - a.zoom), 110) * RAD) / 2) / lerp(1, a.mag, clamp(a.zoom, 0, 1)))) /
    RAD;
  if (Math.abs(v - cam.fov) < 0.01) {
    return;
  }
  cam.fov = v;
  cam.updateProjectionMatrix();
}

// dead: circle the spot and look at who did it
function deadCam(raw) {
  const cam = G.cam,
    I = G.input,
    who = death.by && death.by != G.me ? G.players.get(death.by) : null;
  if (!death.on) {
    death.on = true;
    death.t = 0;
    death.by = null;
    death.p.copy(P.p);
    death.yaw = P.yaw;
    death.pitch = -0.28;
    death.own = 0;
  }
  P.jet = false;
  P.grab = null;
  P.move = 'air';
  death.t += raw;
  if (I) {
    death.pitch = clamp(death.pitch + I.lookY, -1.2, 0.9);
  }
  // it turns to who did it, until I look around myself
  death.own += Math.abs(I?.lookX || 0) + Math.abs(I?.lookY || 0);
  if (who && !(death.own > 0.04)) {
    const to = Math.atan2(death.p.x - who.p.x, death.p.z - who.p.z);
    const d = Math.atan2(Math.sin(to - death.yaw), Math.cos(to - death.yaw));
    death.yaw += d * (1 - Math.exp(-3.5 * raw));
    // up or down to them as well, for a roof or a chopper
    const up = clamp(
      Math.atan2(who.p.y - death.p.y, Math.hypot(who.p.x - death.p.x, who.p.z - death.p.z) || 1) - 0.2,
      -0.9,
      0.9,
    );
    death.pitch += (up - death.pitch) * (1 - Math.exp(-3.5 * raw));
  } else {
    death.yaw += (calm.matches || death.own > 0.04 ? 0 : 0.35) * raw - (I?.lookX || 0);
  }
  const cp = Math.cos(death.pitch),
    eye = tmp.copy(death.p);
  eye.y += 2;
  dir.set(Math.sin(death.yaw) * cp, -Math.sin(death.pitch), Math.cos(death.yaw) * cp);
  let far = lerp(2.5, 7, clamp(death.t * 2.5, 0, 1));
  const hit = W.ray(eye, dir, far + 0.4);
  if (hit) {
    far = Math.max(0.6, hit.t - 0.4);
  }
  cam.position.copy(eye).addScaledVector(dir, far);
  cam.position.y = Math.max(0.4, cam.position.y);
  cam.rotation.set(death.pitch, death.yaw, 0, 'YXZ');
  a.zoom = 0;
  lens(0);
  G.fx?.camera?.(cam);
}
