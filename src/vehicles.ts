// Buggy, tank, helicopter and boat.
// The client that owns the driver moves the vehicle, the host moves empty ones. The host alone decides who gets in,
// when one blows up and when it comes back.
// 'veh' event, k: ask exit own s(tate) hurt hp die smash gun, or a kind name (this vehicle now stands here, brand new).
import type { HurtBy, Order, VehMsg, VehicleModel, VehiclesApi, World } from './types/body.ts';
import * as THREE from 'three';
import { V, arr, clamp, lerp, rr, rng } from './core.ts';
import { toon } from './toon.ts';
import { FLOAT, WADE } from './world/water.ts';
import { less as calm } from './comfort.ts';

const PI = Math.PI,
  TAU = PI * 2,
  RESPAWN = 20,
  AWAY = 30,
  REACH = 4.6,
  RATE = 1 / 12,
  FADE = 45;
// armor: how much of each hit still reaches the rider. size: mesh scale. len, rad: two upright cylinders at +-len. seat: where the rider's feet go, in metres
export const KINDS = {
  buggy: {
    hp: 260,
    size: 1.25,
    r: 2.2,
    h: 3.5,
    len: 1.3,
    rad: 1.5,
    seat: [0, 0.6, -0.55],
    cam: [9.5, 5],
    armor: 0.45,
    top: 23,
    boost: 36,
    back: 10,
    acc: 24,
    turn: 2.5,
    grip: 7,
    drift: 1.5,
  },
  tank: {
    hp: 650,
    size: 1.1,
    r: 2.5,
    h: 3.2,
    len: 0.9,
    rad: 2,
    seat: [0, 1.5, -0.8],
    cam: [11, 5.6],
    armor: 0.08,
    top: 10,
    boost: 10,
    back: 7,
    acc: 16,
    turn: 1.7,
    grip: 12,
    drift: 12,
  },
  chopper: {
    hp: 300,
    size: 1.2,
    r: 2.3,
    h: 3.6,
    len: 0,
    rad: 1.9,
    seat: [0, 0.5, 0.3],
    cam: [13, 5],
    armor: 0.15,
    hide: true,
    top: 21,
    rise: 11,
    acc: 2.6,
    ceil: 46,
  },
  // it knows only the water: m.sea of the map, and every block that stands in it is a wall
  boat: {
    hp: 280,
    size: 1,
    r: 2,
    h: 3.3,
    len: 1.45,
    rad: 1.15,
    seat: [0, 0.42, -0.75],
    cam: [9.5, 4.8],
    armor: 0.4,
    top: 21,
    boost: 33,
    back: 8,
    acc: 20,
    turn: 2.3,
    grip: 2.6,
    drift: 0.9,
  },
  // dropped by a streak item: fists that blow up, a swarm of missiles, a dash through walls and jets. Gone for good when it breaks (once)
  mech: {
    hp: 900,
    size: 1,
    r: 2.4,
    h: 6.8,
    len: 0,
    rad: 1.7,
    seat: [0, 3.5, 0.2],
    cam: [13, 8],
    armor: 0.15,
    hide: true,
    top: 14,
    acc: 9,
    once: true,
  },
};
// used when the map names no spots
const SPOTS = { buggy: V(-12, 0, 26), tank: V(13, 0, 4), chopper: V(27, 0, 27) };
// stand in until the world module is there
const FLAT: World = {
  pads: [],
  ground: () => 0,
  float: () => 0,
  solid: (x, y) => y < 0,
  collide: () => ({ ground: false, wallN: null, ceil: false }),
  ray: (o, d, max) =>
    d.y < 0 && -o.y / d.y <= max ? { t: -o.y / d.y, n: V(0, 1, 0), p: o.clone().addScaledVector(d, -o.y / d.y) } : null,
};

let G,
  W = FLAT,
  mode = 'menu',
  now = 0;
const list = [],
  shells = [],
  orders = new Map();
const a1 = V(),
  a2 = V(),
  a3 = V(),
  a4 = V(),
  fwd = V(),
  side = V(),
  camAt = V(),
  Z = V(0, 0, 1);
const q1 = new THREE.Quaternion(),
  e1 = new THREE.Euler(0, 0, 0, 'YXZ');
const P = (id) => G.players.get(id);
const ease = (x, to, k, dt) => x + (to - x) * (1 - Math.exp(-k * dt));
const turnTo = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
const ahead = (yaw, out) => out.set(-Math.sin(yaw), 0, -Math.cos(yaw));
const play = (n, p, vol = 1, pitch = 1) => G.audio?.play?.(n, { p, vol, pitch });
// guns and engines: loud and close for whoever drives
const sound = (n, v, by, vol = 1, pitch = 1) => G.audio?.play?.(n, { p: v.p, vol, pitch, own: by == G.me });
const simulates = (v) => (v.driver ? G.mine(P(v.driver)) : G.isHost);
const of = (id) => {
  for (const v of list) {
    if (v.driver === id && id != null) {
      return v;
    }
  }
  return null;
};
const say = (k: string, v, d: Partial<VehMsg> = {}) => G.send('veh', { i: v.i, k, ...d });

export function init(g) {
  G = g;
  const api: VehiclesApi = {
    // ghost: a machine of that kind to look at, no more, for the play of the match
    ghost: (kind) => build(kind),
    list,
    KINDS,
    of,
    hurt,
    drive,
    simulates,
    snapshot,
    restore,
    why,
    label,
    reach: (p) => freeNear(p),
    enter: (p, call) => ask(p, call),
    exit: (p) => leave(p),
    shore: (v) => !!W.map?.deep || !!shore(v), // from a boat on deep water one simply jumps in
    armor: (id) => {
      const v = of(id);
      return v ? KINDS[v.kind].armor : 1;
    },
    // take the parked ones of the map away, on this page: all below a number, or where at(p) says so
    clear: (a) => {
      if (typeof a === 'function') {
        return clear(a);
      }
      for (let i = list.length; i--;) {
        if (list[i].i < a) {
          drop(list[i]);
        }
      }
    },
    // host: put a new one somewhere. Gives back its index
    // by: who called it down, and may be pulled in from a little way off
    spawn(kind, p, yaw = 0, by = null) {
      if (!KINDS[kind] || !G.isHost || list.length > 11) {
        return -1;
      }
      const old = list.filter((v) => v.K.once && !v.dead);
      // making room takes an empty one, quietly. One that is being driven stays
      const spare = KINDS[kind].once && old.length > 2 && old.find((v) => !v.driver);
      if (spare) {
        say('die', spare, { by: null, p: arr(spare.p), soft: 1 });
      }
      const i = list.length ? Math.max(...list.map((v) => v.i)) + 1 : 0;
      G.send('veh', { i, k: kind, p: arr(p), yaw, by });
      return i;
    },
  };
  G.vehicles = api;
  G.on('veh', onVeh);
  G.on('die', (d) => unseat(d.id));
  G.on('renamed', (d) => {
    const v = of(d.from);
    if (v) {
      v.driver = d.to;
    }
  });
  G.on('gone', (d) => {
    orders.delete(d.id);
    unseat(d.id);
  });
}

// ---------- making and clearing ----------
function build(kind) {
  const A = G.assets,
    K = KINDS[kind],
    g = new THREE.Group(),
    m = { mat: toon(), ink: A.INK } as VehicleModel;
  const part = (k, parent, p?) => {
    const o = A.mesh(k, m.mat, m.ink);
    if (p) {
      o.position.set(...p);
    }
    parent.add(o);
    return o;
  };
  const body = (m.body = new THREE.Group());
  body.scale.setScalar(K.size);
  g.add(body);
  if (kind == 'buggy') {
    part('buggyB', body);
    m.wheels = [
      [1.18, 0.68, -1.2],
      [-1.18, 0.68, -1.2],
      [1.18, 0.62, 1.35],
      [-1.18, 0.62, 1.35],
    ].map(([x, y, z], i) => {
      const hub = new THREE.Group(),
        w = part('buggyW', hub);
      hub.position.set(x, y, z);
      hub.scale.setScalar(i > 1 ? 0.91 : 1);
      if (x < 0) {
        w.scale.x = -1;
      }
      body.add(hub);
      return { hub, w, y, front: i > 1 };
    });
    m.gun = A.gun('minigun');
    m.gun.position.set(0, 3.2, -0.75);
    m.gun.rotation.order = 'YXZ';
    m.gun.scale.setScalar(0.72);
    body.add(m.gun);
  } else if (kind == 'tank') {
    part('tankB', body);
    m.turret = part('tankT', body, [0, 1.7, -0.2]);
    m.turret.rotation.order = 'YXZ';
  } else if (kind == 'boat') {
    part('boatB', body);
    m.motor = part('boatM', body, [0, 0.75, -2.45]);
    m.gun = A.gun('minigun');
    m.gun.position.set(0, 1.42, 1.5);
    m.gun.rotation.order = 'YXZ';
    m.gun.scale.setScalar(0.72);
    body.add(m.gun);
  } else if (kind == 'mech') {
    part('mechdrop.body', body);
    m.legs = [-1, 1].map((s) => part('mechdrop.leg', g, [s * 0.95, 2.7, 0]));
    m.arms = [-1, 1].map((s) => {
      const o = part('mechdrop.arm', body, [s * 2.05, 4.75, 0]);
      o.scale.x = s;
      return o;
    });
  } else {
    part('chopB', body);
    m.rotor = part('chopR', body, [0, 3.3, -0.1]);
    m.tail = part('chopT', body, [0.16, 2.78, -4.1]);
  }
  return Object.assign(m, { g });
}
function place(i, kind, p, yaw) {
  let v = list.find((q) => q.i == i);
  if (v && v.kind != kind) {
    drop(v);
    v = null;
  }
  if (!v) {
    const K = KINDS[kind];
    v = {
      i,
      kind,
      K,
      p: V(),
      v: V(),
      home: V(),
      homeYaw: 0,
      r: K.r,
      maxHp: K.hp,
      m: build(kind),
      hits: new Map(),
      discs: [V(), V()],
    }; // the world remembers each disc between calls
    G.scene.add(v.m.g);
    list.push(v);
  }
  v.home.copy(p);
  v.homeYaw = yaw;
  fresh(v);
  return v;
}
const faced = (v) => v.kind == 'buggy' || v.kind == 'boat'; // the rider looks where it goes
function fresh(v) {
  v.p.copy(v.home);
  v.v.set(0, 0, 0);
  v.hits.clear();
  Object.assign(v, {
    yaw: v.homeYaw,
    hp: v.maxHp,
    driver: null,
    dead: false,
    backAt: 0,
    by: null,
    lastBy: null,
    lastByT: -99,
    steer: 0,
    pitch: 0,
    roll: 0,
    ground: true,
    climb: 0,
    fuel: 1,
    boosting: false,
    aimYaw: v.homeYaw,
    aimPitch: 0,
    seatYaw: faced(v) ? v.homeYaw : undefined,
    hideRider: !!v.K.hide,
    twirl: 0,
    slide: 0,
    bounce: 0,
    bounceV: 0,
    lean: 0,
    leanV: 0,
    tilt: 0,
    kick: 0,
    spin: 0,
    roll0: 0,
    flash: 0,
    gunT: 0,
    bombT: 0,
    sndT: 0,
    smokeT: 0,
    smashT: 0,
    sendT: 0,
    restT: 0,
    hpT: 0,
    stuckT: 0,
    stuck: 0,
    stuckP: v.p.clone(),
    padT: 0,
    netT: -9,
    netAt: -9,
    emptyT: now,
    yawV: 0,
    toYawV: 0,
    touchF: 0,
    touchB: 0,
    nf: V(),
    nb: V(),
    dry: false,
    bumpT: 0,
    edgeSide: 0,
    wallTurn: 0,
    brakeT: 0,
    brake: 0,
    free: 0,
    freeTurn: 0,
    freeDir: 1,
    tries: 0,
    wasAir: false,
    wasBoost: false,
    wasDash: false,
    fallV: 0,
    brokeT: 0,
    to: v.p.clone(),
    toV: V(),
    toYaw: v.homeYaw,
    lastYaw: v.homeYaw,
    turnV: 0,
    vx: 0,
    vz: 0,
  });
  v.m.g.visible = true;
  pose(v, 0);
}
function drop(v) {
  const i = list.indexOf(v);
  if (i >= 0) {
    list.splice(i, 1);
  }
  G.scene.remove(v.m.g);
  v.m.mat.dispose();
}
// a mode keeps a place free: what is parked where at(p) says so goes away for this game
function clear(at) {
  for (const v of [...list]) {
    if (!v.driver && at(v.p)) {
      drop(v);
    }
  }
}
export function reset(g, md) {
  mode = md;
  while (list.length) {
    drop(list[0]);
  }
  for (const s of shells) {
    s.g.visible = s.on = false;
  }
  orders.clear();
  cam.on = false;
  W = G.world?.ground ? G.world : FLAT; // what a variant laid last time is gone
  if (mode == 'menu' || mode == 'duel' || mode == 'horror') {
    return;
  }
  // the map marks them as buggy, buggy2, tank, chopper...
  let named: [string, any][] = Object.entries<any>(G.world?.spots || {}).filter(
    ([n, p]) => p?.isVector3 && KINDS[n.replace(/\d+$/, '')],
  );
  if (!named.length && !G.world?.map) {
    named = Object.entries(SPOTS);
  }
  named.forEach(([n, at], i) => {
    const p = at.clone();
    p.y = n.startsWith('boat') ? afloat() : W.ground(p.x, p.z, p.y + 1);
    place(i, n.replace(/\d+$/, ''), p, at.yaw || 0);
  });
}

// ---------- getting in and out ----------
const near = (p, v, d) => Math.hypot(p.p.x - v.p.x, p.p.z - v.p.z) < d && Math.abs(p.p.y - v.p.y) < 4;
// a machine its caller may be pulled into
const called = (v, id) => v.owner === id && v.K.once && !v.driver && !v.dead && now - v.bornT < 6;
const inReach = (p, v) => Math.hypot(p.p.x - v.p.x, p.p.z - v.p.z) < 12 && Math.abs(p.p.y - v.p.y) < 10;
// why this one cannot get into anything right now, '' when it can
function why(p) {
  if (p.king || p.giantT > G.time) {
    return 'Too big';
  }
  if (G.zombies?.isDown(p)) {
    return 'You are down';
  }
  for (const [k, n] of [
    ['ice', 'Frozen'],
    ['bubble', 'Bubbled'],
    ['dance', 'Dancing'],
  ]) {
    if (p.st[k] > G.time) {
      return n;
    }
  }
  return G.variant?.noRide?.(p) || '';
}
// the free one within reach
function freeNear(p) {
  let best = null,
    d = REACH;
  for (const v of list) {
    const q = near(p, v, d) && !v.driver && !v.dead ? Math.hypot(p.p.x - v.p.x, p.p.z - v.p.z) : 99;
    if (q < d) {
      d = q;
      best = v;
    }
  }
  return best;
}
// for the line near it: what it is and does, why not, or when it is back. key '': fingers see it too, and no key is shown
const WHAT = {
  buggy: 'Buggy: drive and shoot',
  tank: 'Tank: fire big shells',
  chopper: 'Chopper: fly and bomb',
  boat: 'Boat: drive and shoot',
  mech: 'Mech: smash and missiles',
};
const title = (k) => k[0].toUpperCase() + k.slice(1);
function label(p) {
  const v = freeNear(p),
    no = why(p) || (p.stun > 0 ? 'stunned' : '');
  // what it does is said until I rode one
  const known = G.save.data.hints?.includes('ride_' + v?.kind);
  if (v) {
    return no
      ? { text: title(v.kind) + ': ' + no.toLowerCase(), key: '' }
      : { text: known ? title(v.kind) : WHAT[v.kind], ...(G.input?.touch && { key: '' }) };
  }
  const d = list.find(
    (v) => v.dead && !v.K.once && Math.hypot(p.p.x - v.home.x, p.p.z - v.home.z) < 7 && Math.abs(p.p.y - v.home.y) < 5,
  );
  return d ? { text: title(d.kind) + ' back in ' + Math.max(1, Math.ceil(d.backAt - now)), key: '' } : null;
}
function ask(p, call?) {
  if (!p?.alive || of(p.id) || why(p)) {
    return false;
  }
  let best = freeNear(p);
  if (call) {
    best = list.find((v) => called(v, p.id) && inReach(p, v)) || null;
  }
  if (!best) {
    return false;
  }
  say('ask', best, { id: p.id });
  return true;
}
function leave(p) {
  const v = p && of(p.id);
  if (!v || G.variant?.locked) {
    return false;
  }
  const out = freeSpot(v, p);
  say('exit', v, { id: p.id, p: arr(out) });
  return true;
}
// beside the door, else behind, else on the roof
function freeSpot(v, p) {
  const s = p.scale || 1,
    d = v.r + 0.9 * s;
  if (v.kind == 'boat') {
    return shore(v, p) || overboard(v, s) || V(v.p.x, v.p.y + v.K.h + 0.2, v.p.z);
  }
  for (const a of [PI / 2, -PI / 2, PI, 0]) {
    ahead(v.yaw + a, a1);
    const x = clamp(v.p.x + a1.x * d, -edgeX(), edgeX()),
      z = clamp(v.p.z + a1.z * d, -edgeZ(), edgeZ());
    let y = W.ground(x, z, v.p.y + 1.4);
    if (v.p.y - y > 2) {
      y = v.p.y;
    }
    a2.set(x, y + 0.05, z);
    if (W.free ? W.free(a2, 0.62 * s, 2.9 * s) : ![0.3, 1.4, 2.6].some((h) => W.solid(x, y + h * s, z))) {
      return a2.clone();
    }
  }
  return V(v.p.x, v.p.y + v.K.h + 0.2, v.p.z);
}
// out of a boat: the nearest dry place, if there is one
function shore(v, p?) {
  const s = p?.scale || 1;
  for (let d = 1.8; d < 6.5; d += 0.6) {
    for (let i = 0; i < 16; i++) {
      const x = v.p.x + Math.cos((i * TAU) / 16) * d,
        z = v.p.z + Math.sin((i * TAU) / 16) * d;
      if (Math.abs(x) > edgeX() || Math.abs(z) > edgeZ()) {
        continue;
      }
      const y = W.ground(x, z, v.p.y + 2.4);
      if (
        W.hazard?.(x, y, z) ||
        (W.map?.deep && y < W.map.deep - WADE * s) ||
        !W.free?.(a2.set(x, y + 0.05, z), 0.62 * s, 2.9 * s)
      ) {
        continue;
      }
      return a2.clone();
    }
  }
  return null;
}
// into the water next to it
function overboard(v, s) {
  const d = v.r + 0.9 * s,
    y = (W.map?.deep || 0) - FLOAT * s;
  if (y > -1) {
    for (const a of [PI / 2, -PI / 2, PI, 0]) {
      ahead(v.yaw + a, a1);
      a2.set(clamp(v.p.x + a1.x * d, -edgeX(), edgeX()), Math.max(0, y), clamp(v.p.z + a1.z * d, -edgeZ(), edgeZ()));
      if (W.map?.deep && W.free?.(a2, 0.62 * s, 2.9 * s)) {
        return a2.clone();
      }
    }
  }
  return null;
}
function seat(v, id) {
  const old = of(id);
  if (old) {
    old.driver = null;
  }
  v.driver = id;
  v.restT = v.stuck = 0;
  v.stuckP.copy(v.p);
  v.fuel = 1;
  const p = P(id);
  if (!p) {
    return;
  }
  p.jet = p.firing = false;
  if (v.kind == 'mech') {
    v.roarT = now + 1.1;
    v.combo = 0;
    sound('mechdrop_roar', v, id, id == G.me ? 0.9 : 1.4);
    if (G.cam.position.distanceTo(v.p) < 25) {
      G.fx?.shake?.(0.4);
    }
  }
  play('clank', v.p, 0.6, 0.7);
  if (id != G.me) {
    return;
  }
  p.yaw = v.yaw;
  p.pitch = v.kind == 'chopper' ? -0.12 : -0.16;
  cam.on = false;
  if (v.kind != 'chopper') {
    play('honk', v.p, 0.8, { tank: 0.5, boat: 0.7, mech: 0.35 }[v.kind]);
  }
  G.input?.rumble?.(0.3, 80);
}
function unseat(id) {
  const v = of(id);
  if (!v) {
    return;
  }
  v.driver = null;
  v.emptyT = now;
  v.sendT = v.restT = 0;
  if (id == G.me) {
    cam.on = false;
  }
}

// ---------- damage ----------
// same side: a team mate, or anybody among the people in Zombies. Nothing of a ride lands on them
const friend = (t, p) =>
  !!t &&
  !!p &&
  t !== p &&
  !t.zombie &&
  !t.extra &&
  (G.mode == 'zombie' || (!!G.variants?.foe && !G.variants.foe(t, p)));
// called by the client that owns the shooter
function hurt(v, dmg, o: HurtBy = {}) {
  if (typeof v === 'number') {
    v = list.find((q) => q.i == v);
  }
  if (W.tough || !v || v.dead || !(dmg > 0) || G.phase != 'play') {
    return;
  }
  const by = typeof o.by === 'object' ? o.by?.id : o.by,
    rider = v.driver && v.driver !== by && P(v.driver);
  if (rider && by && friend(rider, P(by))) {
    return;
  }
  // rules lets a part through. Without a by every client does this for its own players
  if (rider && by) {
    G.rules?.hit?.(rider, dmg, { by, w: o.w || v.kind });
  }
  say('hurt', v, { hp: Math.round(Math.min(dmg, 400)), by: by ?? null });
}
function wreck(v, d) {
  const p = v.p.clone(),
    rider = v.driver && P(v.driver),
    by = d.by ?? null,
    big = v.kind == 'mech',
    wide = big ? 12 : 6.5;
  p.y += 1.2;
  v.dead = true;
  v.hp = 0;
  v.backAt = now + RESPAWN;
  v.m.g.visible = false;
  // nobody wanted it: it just comes apart, and hurts no one
  if (d.soft) {
    G.fx?.explode?.(p, 3, { quiet: 1 });
    play('clank', p, 0.8, 0.5);
    for (let i = 0; i < 24; i++) {
      G.fx?.cube?.({
        p: p.clone(),
        v: V(rr(-6, 6), rr(4, 11), rr(-6, 6)),
        s: rr(0.2, 0.5),
        c: [COLOUR[v.kind], '#231a3a', '#9aa2b8'][i % 3],
        life: rr(0.8, 1.5),
      });
    }
    return;
  }
  // everybody hurts the players they own, so this needs no extra messages
  if (rider) {
    unseat(rider.id);
    if (G.mine(rider)) {
      popOut(rider, p.clone().setY(p.y + 1), V(rr(-3, 3), 17, rr(-3, 3)), v.yaw);
      G.rules?.hit?.(rider, 45, { by, w: v.kind, dir: V(0, 1, 0), knock: 0 });
    }
  }
  for (const t of G.players.values()) {
    if (!t.alive || t === rider || !G.mine(t)) {
      continue;
    }
    a1.copy(t.p).sub(v.p);
    const far = a1.length();
    if (far > wide) {
      continue;
    }
    a1.y = Math.max(a1.y, 0) + 2;
    G.rules?.hit?.(t, (big ? 130 : 70) * (1 - far / (wide + 2.5)), {
      by,
      w: v.kind,
      dir: a1.normalize().clone(),
      knock: big ? 34 : 14,
    });
  }
  if (G.isHost && G.mode == 'zombie') {
    for (const t of G.targets()) {
      const far = t.alive ? t.p.distanceTo(v.p) : 99;
      if (far < wide) {
        G.rules?.hit?.(t, (big ? 400 : 140) * (1 - far / (wide + 2.5)), {
          by,
          w: v.kind,
          dir: a1.copy(t.p).sub(v.p).setY(2).normalize().clone(),
          knock: 14,
        });
      }
    }
  }
  if (G.isHost) {
    if (G.weapons?.explode) {
      G.weapons.explode(p, 5.5, 0, null, 'rpg');
    } else {
      G.send('boom', { p: arr(p), r: 5.5, w: 'rpg', by: null, s: (Math.random() * 1e9) | 0 });
    }
  }
  // the core goes: one huge blast, a ring of holes, and bits of it everywhere
  if (big) {
    G.fx?.explode?.(p.clone().setY(p.y + 2), 11);
    G.fx?.flash?.('#ffe9a8', 0.5);
    play('mechdrop_land', p, 1.5, 0.7);
    if (G.isHost) {
      for (let i = 0; i < 5; i++) {
        G.weapons?.explode?.(
          a1.set(p.x + Math.cos((i * TAU) / 5) * 6, p.y, p.z + Math.sin((i * TAU) / 5) * 6),
          5.5,
          0,
          null,
          'rpg',
        );
      }
    }
  }
  for (let i = 0; i < (big ? 44 : 18); i++) {
    G.fx?.cube?.({
      p: p.clone(),
      v: V(rr(-11, 11), rr(6, 17), rr(-11, 11)),
      s: rr(0.2, 0.6),
      c: [COLOUR[v.kind], '#231a3a', '#9aa2b8'][i % 3],
      life: rr(1, 2),
    });
  }
}
const COLOUR = { mech: '#ffb01f', boat: '#ff5a3c', buggy: '#ff8a1e', tank: '#ee2f78', chopper: '#23a99b' };
function popOut(p, at, v, yaw) {
  if (p.id == G.me && G.player?.teleport) {
    G.player.teleport(at, p.yaw ?? yaw);
    G.player.knock?.(v);
  } else {
    p.p.copy(at);
    p.v.copy(v);
    p.ground = false;
  }
}

// ---------- messages ----------
const host = (from) => from === G.me || (from != null && from === G.net?.hostId);
function onVeh(d: VehMsg, from: string) {
  if (mode == 'menu' || mode == 'duel' || mode == 'horror' || !d) {
    return;
  }
  if (KINDS[d.k]) {
    if (!host(from) || !Array.isArray(d.p)) {
      return;
    }
    if (!list.some((v) => v.i == d.i) && list.length > 11) {
      return;
    }
    const old = list.find((v) => v.i == d.i);
    const made = place(d.i, d.k, V(...d.p), d.yaw || 0);
    made.owner = d.by ?? null;
    made.bornT = now;
    if (old) {
      G.fx?.ring?.(V(...d.p).setY(d.p[1] + 0.15), 4, 0.5, '#ffcb1f', true);
      play('crate', V(...d.p), 0.7);
    }
    return;
  }
  const v = list.find((q) => q.i == d.i);
  if (!v) {
    return;
  }
  const who = d.id != null ? P(d.id) : null,
    own = who && (who.owner === from || from === G.me),
    h = host(from);
  const sim = (h && !v.driver) || (v.driver && P(v.driver)?.owner === from) || from === G.me;
  switch (d.k) {
    case 'ask': // two people at once: the host hears both, the first one gets it
      if (
        G.isHost &&
        own &&
        who.alive &&
        !v.driver &&
        !v.dead &&
        !of(d.id) &&
        (near(who, v, REACH + 3) || (called(v, d.id) && inReach(who, v)))
      ) {
        say('own', v, { id: d.id });
      }
      break;
    case 'own':
      if (h && who && !v.dead) {
        seat(v, d.id);
      }
      break;
    case 'horn':
      if (own && v.driver === d.id && !(now - v.honked < 0.5)) {
        v.honked = now;
        play('honk', v.p, 1, { tank: 0.5, boat: 0.7, mech: 0.35, chopper: 1.35 }[v.kind] || 1);
      }
      break;
    case 'exit':
      if (!(own || h) || v.driver !== d.id) {
        break;
      }
      unseat(d.id);
      if (who && G.mine(who) && d.p) {
        popOut(who, V(...d.p), V(v.v.x * 0.6, Math.max(4, v.v.y * 0.5 + 4), v.v.z * 0.6), v.yaw);
      }
      play('jump', v.p, 0.7);
      break;
    case 's':
      if (from === G.me || !sim || v.dead || !d.p || !d.v) {
        break;
      }
      v.to.set(...d.p);
      v.toV.set(...d.v);
      {
        // reports leave twelve times a second but arrive unevenly: keep a steady clock for them
        const steps = Math.max(1, Math.round((now - v.netAt) / RATE)),
          due = v.netAt + steps * RATE,
          off = now - due,
          yaw = d.yaw || 0;
        const turned = turnTo(v.toYaw, yaw) / (steps * RATE);
        v.toYawV = steps < 5 ? clamp(turned, -4, 4) : 0;
        v.toYaw = yaw;
        if (now - v.netT > 1.5 || v.to.distanceToSquared(v.p) > 200) {
          v.p.copy(v.to);
          v.v.copy(v.toV);
          v.yaw = yaw;
          v.yawV = 0;
        }
        v.netAt = steps < 5 && off > -0.2 ? due + off * 0.15 : now;
        v.netT = now;
      }
      v.boosting = d.pitch > 0;
      break;
    case 'hurt': {
      const by = d.by != null ? P(d.by) : null;
      if (v.dead || !(d.hp > 0) || d.hp > 400 || (!h && by?.owner !== from)) {
        break;
      }
      v.hp = Math.max(0, v.hp - d.hp);
      v.flash = 1;
      if (by) {
        v.lastBy = by.id;
        v.lastByT = now;
      }
      play('clank', v.p, 1, 0.8);
      if (by?.id == G.me) {
        G.fx?.hitmark?.(false);
        if (d.hp >= 12 && !v.driver) {
          G.fx?.pop?.('' + d.hp, V(v.p.x, v.p.y + v.K.h, v.p.z), 22, '#ffd9a8');
        }
      }
      if (G.isHost && v.hp <= 0) {
        say('die', v, { by: P(v.lastBy) ? v.lastBy : null, p: arr(v.p) });
      }
      break;
    }
    case 'hp':
      if (h && from !== G.me && !v.dead) {
        v.hp = clamp(d.hp, 1, v.maxHp);
      }
      break;
    case 'die':
      if (h && !v.dead) {
        wreck(v, d);
      }
      break;
    case 'smash':
      if (!sim || !d.p) {
        break;
      }
      a1.set(d.p[0], d.p[1], d.p[2]);
      if (a1.distanceTo(v.p) < 14) {
        crash(a1.clone(), clamp(d.yaw || 1.5, 0.5, 3), d.hp | 0, v.driver === G.me);
      }
      break;
    case 'gun':
      if (own && v.driver === d.id && d.p && d.v) {
        if (v.kind == 'mech') {
          salvo(v, who, V(...d.v), V(...d.p));
        } else {
          shoot(v, V(...d.p), V(...d.v), d.id);
        }
      }
  }
}
let broke = 0;
function crash(p, r, seed, own) {
  const n = W.blast?.(p, r, seed) || 0,
    k = rng(seed);
  broke = n;
  if (!n) {
    return;
  }
  G.audio?.play?.('crumble', { p, own, vol: clamp(0.35 + n / 24, 0.35, 1) });
  G.fx?.shake?.(clamp(0.3 - G.cam.position.distanceTo(p) * 0.012, 0, 0.3));
  for (let i = 0; i < 6; i++) {
    G.fx?.puff?.({
      p: p.clone().add(a2.set(k() - 0.5, k() - 0.5, k() - 0.5).multiplyScalar(r)),
      v: V(rr(-4, 4), rr(1, 4), rr(-4, 4)),
      drag: 4,
      s: rr(0.5, 1),
      c: '#fff6e8',
      c2: '#c9b199',
      life: rr(0.4, 0.8),
      op: 0.8,
    });
  }
}
function snapshot() {
  return {
    v: list.map((v) => ({
      i: v.i,
      k: v.kind,
      p: arr(v.p),
      y: +v.yaw.toFixed(2),
      h: arr(v.home),
      hy: +v.homeYaw.toFixed(2),
      hp: Math.round(v.hp),
      d: v.driver,
      w: v.dead ? +Math.max(0, v.backAt - now).toFixed(1) : 0,
    })),
  };
}
const nums = (a) => Array.isArray(a) && a.length == 3 && a.every((x) => Number.isFinite(x) && Math.abs(x) < 200);
function restore(s) {
  if (!Array.isArray(s?.v) || s.v.length > 12 || mode == 'menu' || mode == 'duel' || mode == 'horror') {
    return;
  }
  const seen = new Set();
  const good = s.v.filter(
    (o) => o && Object.hasOwn(KINDS, o.k) && Number.isInteger(o.i) && o.i >= 0 && o.i < 64 && nums(o.p) && nums(o.h),
  );
  if (!good.length) {
    return;
  }
  for (const o of good) {
    const v = place(o.i, o.k, V(...o.h), Number(o.hy) || 0);
    seen.add(o.i);
    v.p.set(...o.p);
    v.to.copy(v.p);
    v.yaw = v.toYaw = Number(o.y) || 0;
    v.hp = clamp(Number(o.hp) || 0, 0, v.maxHp);
    if (o.w > 0 || v.hp <= 0) {
      v.dead = true;
      v.m.g.visible = false;
      v.backAt = now + clamp(Number(o.w) || RESPAWN, 1, RESPAWN);
    } else if (typeof o.d === 'string' && P(o.d) && o.d != G.me) {
      v.driver = o.d;
    }
  }
  for (const v of [...list]) {
    if (!seen.has(v.i)) {
      drop(v);
    }
  }
}

// ---------- controls ----------
// for bots: call every think, orders fade after .4 s. aim with p.yaw and p.pitch
function drive(p, o) {
  let d = orders.get(p.id);
  if (!d) {
    orders.set(p.id, (d = {}));
  }
  Object.assign(d, { fwd: 0, strafe: 0, up: 0, fire: false, alt: false, boost: false, drift: false }, o);
  d.t = now;
}
const IDLE: Order = { fwd: 0, strafe: 0, up: 0, fire: false, alt: false, boost: false, drift: false },
  mine = { ...IDLE };
function control(p) {
  if (!p) {
    return IDLE;
  }
  if (p.id != G.me) {
    const o = orders.get(p.id);
    return o && now - o.t < 0.4 ? o : IDLE;
  }
  const I = G.input;
  if (!I || !G.canPlay()) {
    return IDLE;
  }
  mine.fwd = I.fwd || 0;
  mine.strafe = I.strafe || 0;
  mine.up = (I.jump ? 1 : 0) - (I.slide ? 1 : 0);
  mine.fire = !!I.fire;
  mine.alt = !!I.alt;
  mine.boost = !!I.jump;
  mine.drift = !!I.slide;
  return mine;
}

export function update(g, dt) {
  if (mode == 'menu') {
    return;
  }
  W = G.surface || (G.world?.ground ? G.world : FLAT); // a variant may drive on ground of its own
  const self = G.self(),
    raw = G.raw || dt;
  now += dt;
  const used = G.input?.useHit; // on a pad one button is use and reload
  if (self && used && G.canPlay() && self.alive && !(self.stun > 0)) {
    if (of(G.me) ? leave(self) : ask(self)) {
      G.input.useHit = false;
    } else if (!of(G.me) && why(self) && freeNear(self)) {
      G.audio?.ui?.('error');
      G.ui?.toast?.(why(self));
    }
  }
  // the reload key is the horn while one sits in something
  const car = self?.alive && !used && G.input?.reloadHit && G.canPlay() && of(G.me);
  if (car && !(now - car.hornT < 0.6)) {
    car.hornT = now;
    say('horn', car, { id: G.me });
  }
  if (dt) {
    for (const v of list) {
      step(v, dt);
    }
    for (let i = list.length; i--;) {
      if (list[i].dead && list[i].K.once) {
        drop(list[i]);
      }
    }
    bump(dt);
    for (const v of list) {
      if (v.salvo) {
        swarm(v, dt);
      }
    }
    flyShells(dt);
  }
  for (const v of list) {
    if (v.dead) {
      continue;
    }
    pose(v, dt);
    ride(v);
  }
  const v = self?.alive && of(G.me);
  if (v && !G.replay?.on && !G.photo?.on) {
    chase(v, self, raw);
  } else {
    cam.on = false;
  }
}

function step(v, dt) {
  if (v.dead) {
    if (G.isHost && now > v.backAt) {
      say(v.kind, v, { p: arr(v.home), yaw: v.homeYaw });
    }
    return;
  }
  // a dropped one has no spot to go back to: left alone it falls apart, after flashing and beeping
  if (v.K.once) {
    const idle = v.driver ? 0 : now - v.emptyT;
    v.m.g.visible = idle < FADE - 5 || now % 0.3 < 0.2;
    if (idle > FADE - 5 && now > (v.beepT || 0)) {
      v.beepT = now + 0.6;
      play('tap', v.p, 1.6, 2);
    }
    if (G.isHost && idle > FADE) {
      return say('die', v, { by: null, p: arr(v.p), soft: 1 });
    }
  }
  // left behind somewhere: back to its own spot, once nobody is near
  if (
    G.isHost &&
    !v.driver &&
    !v.K.once &&
    now - v.emptyT > AWAY &&
    (v.hp < v.maxHp || v.p.distanceToSquared(v.home) > 36)
  ) {
    v.emptyT = now - AWAY + 3;
    if (
      ![...G.players.values()].some(
        (q) => q.alive && !q.dummy && Math.min(q.p.distanceTo(v.p), q.p.distanceTo(v.home)) < 12,
      )
    ) {
      return say(v.kind, v, { p: arr(v.home), yaw: v.homeYaw });
    }
  }
  const p = v.driver ? P(v.driver) : null;
  if (v.driver && !p?.alive) {
    unseat(v.driver);
    return;
  }
  const o = control(p),
    local = simulates(v);
  // wheels do not like water or lava
  const bite = local && v.kind != 'chopper' && v.kind != 'boat' && W.hazard?.(v.p.x, v.p.y, v.p.z, G.time);
  if (bite && (v.soak = (v.soak || 0) - dt) < 0) {
    v.soak = 0.5;
    hurt(v, 60);
    if (v.driver == G.me) {
      G.ui?.toast?.(bite == 'magma' || bite == 'lava' ? 'Burning, get out' : 'Sinking, get out', G.PAL.yel);
    }
  }
  v.aimYaw += turnTo(v.aimYaw, p ? p.yaw : v.yaw) * (1 - Math.exp(-(v.kind == 'tank' ? 9 : 16) * dt));
  v.aimPitch = ease(v.aimPitch, p ? p.pitch : 0, 14, dt);
  if (local) {
    v.vx = v.v.x;
    v.vz = v.v.z;
    // one frame is cut into small equal steps, so a slow computer drives the same road
    const n = Math.max(1, Math.ceil(dt * 60 - 0.01)),
      h = dt / n;
    for (let i = 0; i < n; i++) {
      if (W.drive) {
        W.drive(v, p, o, h);
        continue;
      }
      if (v.kind == 'boat') {
        sail(v, p, o, h);
        continue;
      }
      if (v.kind == 'chopper') {
        fly(v, p, o, h);
      } else if (v.kind == 'mech') {
        march(v, p, o, h);
      } else {
        roll(v, p, o, h);
      }
      guard(v, h);
    }
    if (p && W.drive) {
      p.firing = false;
    } else if (p) {
      squash(v, p);
      trigger(v, p, o, dt);
    }
    if (v.dead) {
      return;
    }
    report(v, dt);
  } else {
    follow(v, dt);
  }
  v.turnV = ease(v.turnV, turnTo(v.lastYaw, v.yaw) / dt, 12, dt);
  v.lastYaw = v.yaw;
  if (v.kind == 'boat') {
    rock(v, dt);
  }
  if (!local || !faced(v)) {
    v.steer = clamp(v.turnV / -2, -1, 1);
  }
  if (G.isHost && v.hp < v.maxHp && (v.hpT -= dt) < 0) {
    v.hpT = 1.5;
    if (G.online) {
      say('hp', v, { hp: Math.ceil(v.hp) });
    }
  }
  noise(v, p, dt);
}
// other clients: a soft spring pulls it to where the last report says it is by now
function follow(v, dt) {
  v.vx = v.v.x;
  v.vz = v.v.z;
  if (now - v.netT > 3) {
    v.v.multiplyScalar(Math.exp(-4 * dt));
    v.yawV = 0;
    return;
  }
  const age = clamp(now - v.netAt, 0, 0.25),
    bend = (v.toYawV * age) / 2,
    c = Math.cos(bend),
    s = Math.sin(bend),
    K = 11;
  // it keeps turning the way it did, so follow the bend and not a straight line
  a1.set(v.toV.x * c + v.toV.z * s, v.toV.y, v.toV.z * c - v.toV.x * s);
  a2.copy(v.to).addScaledVector(a1, age);
  a1.set(a1.x * c + a1.z * s, a1.y, a1.z * c - a1.x * s);
  for (let n = Math.ceil(dt * 120), h = dt / n; n > 0; n--) {
    a3.copy(a2)
      .addScaledVector(a1, -(n - 1) * h)
      .sub(v.p);
    v.v.addScaledVector(a3, K * K * h).addScaledVector(a4.copy(a1).sub(v.v), 1 - Math.exp(-2 * K * h));
    v.p.addScaledVector(v.v, h);
    v.yawV +=
      turnTo(v.yaw, v.toYaw + v.toYawV * (age - (n - 1) * h)) * 64 * h + (v.toYawV - v.yawV) * (1 - Math.exp(-16 * h));
    v.yaw += v.yawV * h;
  }
  if (v.kind == 'boat') {
    v.ground = true;
  } else if (v.kind != 'chopper') {
    const y = floorUnder(v);
    v.ground = v.p.y < y + 0.3;
    slope(v, v.ground, dt);
  }
}
function report(v, dt) {
  if (!G.online) {
    return;
  }
  const still = !v.driver && v.v.lengthSq() < 0.05;
  v.restT = still ? v.restT + dt : 0;
  if ((v.sendT -= dt) > 0) {
    return;
  }
  v.sendT = v.restT > 0.5 ? 2 : Math.max(0, v.sendT + RATE);
  say('s', v, { id: v.driver, p: arr(v.p), v: arr(v.v), yaw: +v.yaw.toFixed(3), pitch: v.boosting ? 1 : 0 });
}

// ---------- wheels and tracks ----------
const at = (v, f, s, out) => out.set(v.p.x + fwd.x * f + side.x * s, v.p.y, v.p.z + fwd.z * f + side.z * s);
// floor under the front and back axle. Things up to a block high are climbed
function floorUnder(v) {
  ahead(v.yaw, fwd);
  side.set(-fwd.z, 0, fwd.x);
  const L = v.len ?? (v.len = v.K.len + v.K.rad * 0.55),
    B = v.K.rad * 0.7,
    top = v.p.y + 1.25;
  let f = -99,
    b = -99;
  for (let s = -1; s < 2; s += 2) {
    at(v, L, s * B, a1);
    f = Math.max(f, W.ground(a1.x, a1.z, top));
    at(v, -L, s * B, a1);
    b = Math.max(b, W.ground(a1.x, a1.z, top));
  }
  v.gf = f;
  v.gb = b;
  return Math.max((f + b) / 2, W.ground(v.p.x, v.p.z, top));
}
function slope(v, ground, dt) {
  const L = v.len * 2,
    want = ground ? Math.atan2(clamp(v.gf - v.gb, -2, 2), L) : clamp(v.v.y * 0.022, -0.45, 0.35);
  v.pitch = ease(v.pitch, want, ground ? 14 : 3, dt);
}
// the edge of the map for the whole body, not for each wheel: it takes away only the speed towards the outside,
// softly and early, and gives back how hard the vehicle leans on it (0..1)
const press = { x: 0, z: 0, k: 0 };
function edge(v, dt) {
  const K = v.K,
    fx = K.len * Math.abs(fwd.x) + K.rad + 0.1,
    fz = K.len * Math.abs(fwd.z) + K.rad + 0.1;
  press.x = soft(v, 'x', (W.map?.bx ?? 36) - fx, dt);
  press.z = soft(v, 'z', (W.map?.bz ?? 36) - fz, dt);
  press.k = Math.max(Math.abs(press.x), Math.abs(press.z));
}
function soft(v, a, limit, dt) {
  const s = Math.sign(v.p[a]) || 1,
    room = limit - Math.abs(v.p[a]),
    out = v.v[a] * s;
  const cap = room > 0 ? Math.min(Math.sqrt(180 * room), room * 9) : 0;
  if (out > cap) {
    v.v[a] = cap * s;
  }
  if (room < 0) {
    v.p[a] += s * room * (1 - Math.exp(-9 * dt));
  }
  return -s * clamp(1 - room / 2.5, 0, 1);
}
// whoever drives on against the edge is turned along it and a little back inside
function turnIn(v, dir, steer, dt) {
  const k = press.k,
    hx = fwd.x * dir,
    hz = fwd.z * dir,
    l = Math.hypot(press.x, press.z) || 1,
    inward = (hx * press.x + hz * press.z) / l;
  if (!k || !dir || inward > 0.25) {
    if (!k) {
      v.edgeSide = 0;
    }
    return 0;
  }
  if (Math.abs(steer) > 0.3) {
    v.edgeSide = -Math.sign(steer) * (dir < 0 ? -1 : 1);
  }
  // the shorter way round, towards the middle when it stands straight
  if (!v.edgeSide) {
    const side = hz * press.x - hx * press.z;
    v.edgeSide = Math.abs(side) > 0.08 * l ? Math.sign(side) : Math.sign(hz * -v.p.x - hx * -v.p.z) || 1;
  }
  return v.edgeSide * k * k * clamp((0.3 - inward) * 3, 0, 1) * (v.kind == 'tank' ? 1.7 : 3) * dt;
}
function roll(v, p, o, dt) {
  const K = v.K,
    tank = v.kind == 'tank',
    floor = floorUnder(v),
    grav = 27 * (G.grav ?? 1);
  let run = v.v.x * fwd.x + v.v.z * fwd.z,
    slip = v.v.x * side.x + v.v.z * side.z;

  // up and down
  if (v.ground && floor > v.p.y - 0.4 && v.v.y <= 0.5) {
    const y = v.p.y + clamp(floor - v.p.y, -12 * dt, (8 + Math.abs(run) * 0.6) * dt);
    v.climb = ease(v.climb, (y - v.p.y) / dt, 9, dt);
    v.p.y = y;
    v.v.y = 0;
  } else {
    if (v.ground) {
      v.ground = false;
      v.v.y = Math.max(v.v.y, clamp(v.climb * 1.15, 0, 11), clamp((Math.abs(run) - 12) * 0.2, 0, 4.5));
    } // off the ramp
    v.v.y = Math.max(v.v.y - grav * dt, -40);
    v.p.y += v.v.y * dt;
    if (v.p.y <= floor && v.v.y <= 0) {
      const hard = -v.v.y;
      v.p.y = Math.max(v.p.y, floor - 0.6);
      v.ground = true;
      v.v.y = v.climb = 0;
      v.bounceV -= Math.min(hard * 0.32, 5);
      if (hard > 6) {
        play('land', v.p, clamp(hard / 18, 0.4, 1.2), 0.7);
        dust(v, 8);
      }
      if (hard > 9 && p?.id == G.me) {
        G.fx?.shake?.(clamp(hard * 0.014, 0, 0.35));
        G.input?.rumble?.(0.6, 120);
      }
    }
  }

  // engine and steering
  // backing out of a dead end, see guard()
  const out = v.free > 0 && o.fwd,
    want = out ? -v.freeDir : o.fwd;
  v.free = Math.max(0, v.free - dt);
  const boost = !out && !tank && o.boost && !v.dry && (o.fwd > 0 || run > 6);
  v.boosting = !!boost;
  v.fuel = clamp(v.fuel + (boost ? -dt / 1.9 : dt / 3.5), 0, 1);
  // empty: it comes back when the key is let go or after a moment, instead of stuttering
  if (!v.fuel) {
    v.dry = true;
  } else if (!o.boost || v.fuel > 0.3) {
    v.dry = false;
  }
  const gas = boost ? 1 : want,
    grip = v.ground ? 1 : 0.12,
    icy = W.slick?.(v.p) ? 0.35 : 1;
  if (gas > 0) {
    const top = boost ? K.boost : K.top * gas;
    if (run < top) {
      const braking = run < 0 ? 2.2 : 1;
      run = Math.min(top, run + K.acc * (boost ? 1.9 : braking) * grip * dt);
    } else {
      run = ease(run, top, 1.4, dt);
    }
  } else if (gas < 0) {
    run = Math.max(-K.back, run + gas * K.acc * (run > 0 ? 1.9 : 0.8) * grip * dt);
  } else {
    const coast = p ? 0.9 : 2.5;
    run = ease(run, 0, v.ground ? coast : 0.05, dt);
  }

  v.steer = ease(v.steer, o.strafe, 9, dt);
  const drifting = !tank && o.drift && Math.abs(run) > 6,
    pace = clamp(Math.abs(run) / 9, 0, 1);
  const bite = tank ? 1 : pace * lerp(1, 0.68, clamp((Math.abs(run) - 12) / 22, 0, 1));
  const turn = v.steer * K.turn * bite * (drifting ? 1.5 : 1) * (run < -0.5 && !tank ? -1 : 1) * (v.ground ? 1 : 0.45);
  if (v.ground) {
    slip *= Math.exp(-(drifting ? K.drift : K.grip) * icy * dt);
  }
  // the slide feeds the speed again, so long drifts are worth it
  if (drifting && v.ground) {
    run += Math.sign(run) * Math.min(Math.abs(slip) * 0.35, 6) * dt;
  }
  v.drift = drifting && v.ground && Math.abs(slip) > 3;
  v.v.x = fwd.x * run + side.x * slip;
  v.v.z = fwd.z * run + side.z * slip;
  if (v.brakeT > 0) {
    const k = Math.exp(-v.brake * dt);
    v.brakeT -= dt;
    v.v.x *= k;
    v.v.z *= k;
  }
  edge(v, dt);
  const by = out ? v.freeTurn * dt : turnIn(v, Math.sign(gas), o.strafe, dt) - turn * dt;
  v.yaw += clamp(by, -4 * dt, 4 * dt);

  v.p.x += v.v.x * dt;
  v.p.z += v.v.z * dt;
  slope(v, v.ground, dt);
  walls(v, run, gas, dt);

  if (v.drift && (v.smokeT -= dt) < 0) {
    v.smokeT = 0.05;
    dust(v, 2, true);
    play('slide', v.p, 0.35, 0.8);
  }
  if (boost) {
    for (let s = -1; s < 2; s += 2) {
      at(v, -2.7, s * 0.55, a1);
      a1.y += 1.6;
      G.fx?.puff?.({
        p: a1.clone(),
        v: V(v.v.x * 0.5 + rr(-1, 1), rr(0, 1), v.v.z * 0.5 + rr(-1, 1)),
        s: rr(0.25, 0.45),
        heat: 1.5,
        life: 0.22,
        drag: 3,
        c: '#ffb01f',
        c2: '#ff5a1f',
      });
    }
  }
}
// moves a cylinder through the blocks. The body follows what stopped it smoothly and never in one big step.
// Returns how fast it ran into something, with the direction back out in n
function shove(v, disc, x, y, z, h, n, dt) {
  const bx = (W.map?.bx ?? 36) - v.K.rad - 0.02,
    bz = (W.map?.bz ?? 36) - v.K.rad - 0.02;
  x = clamp(x, -bx, bx);
  z = clamp(z, -bz, bz); // the edge is not a wall here, edge() does that
  // on a kerb the world lets a body that stands or sinks slip back a little, as if it hung there by its toes.
  // So the disc stays as high as it was while it is just above the wheels
  const air = disc.y >= y && disc.y < y + 0.36 && v.kind != 'chopper';
  disc.set(x, air ? disc.y : y, z);
  n.set(0, 0, 0);
  a3.copy(v.v);
  if (air) {
    a3.y = 0.02;
  }
  const c = W.collide(disc, v.K.rad, h, a3),
    dx = disc.x - x,
    dz = disc.z - z,
    l = Math.hypot(dx, dz);
  if (l < 0.002) {
    return 0;
  }
  const w = c?.wallN,
    wall = w && (w.x * dx + w.z * dz) / l > 0.2;
  if (!wall && l < 0.055 && c?.ground && disc.y > 0.05 && W.ground(disc.x, disc.z, disc.y + 0.05) < disc.y - 0.06) {
    return 0;
  }
  const sp = Math.hypot(v.v.x, v.v.z),
    k = Math.min(sp < 3 ? 0.35 : 1, ((sp + 7) * dt) / l); // gently when slow, or it trembles in tight places
  v.p.x += dx * k;
  v.p.z += dz * k;
  if (wall) {
    n.set(w.x, 0, w.z).normalize();
  } else {
    n.set(dx / l, 0, dz / l);
  }
  return Math.max(0, -(v.v.x * n.x + v.v.z * n.z));
}
function stop(v, n, bounce) {
  const into = -(v.v.x * n.x + v.v.z * n.z);
  if (into <= 0) {
    return;
  }
  v.v.x += n.x * into * bounce;
  v.v.z += n.z * into * bounce;
}
function corner(v, n, m) {
  stop(v, m, 1);
  stop(v, n, 1);
  if (v.v.x * m.x + v.v.z * m.z < -0.01) {
    v.v.x = v.v.z = 0;
  }
}
const held = V(),
  held2 = V();
// front and back against the blocks. What does not fit turns the car or gets knocked down
function walls(v, run, gas, dt) {
  const K = v.K,
    tank = v.kind == 'tank',
    speed = Math.hypot(v.v.x, v.v.z);
  ahead(v.yaw, fwd);
  side.set(-fwd.z, 0, fwd.x);
  // the world itself lets things step up one block
  const { nf, nb } = v,
    oldF = held.copy(nf),
    oldB = held2.copy(nb);
  const y = v.p.y + 0.15,
    x0 = v.p.x,
    z0 = v.p.z;
  const f = shove(v, v.discs[0], x0 + fwd.x * K.len, y, z0 + fwd.z * K.len, K.h - 0.3, nf, dt);
  const b = shove(v, v.discs[1], v.p.x - fwd.x * K.len, y, v.p.z - fwd.z * K.len, K.h - 0.3, nb, dt);
  const into = Math.max(f, b),
    twist = (nf.dot(side) - nb.dot(side)) * (tank ? 0.6 : 1) * clamp(speed / 5, 0.25, 1);
  // standing against something and still on the gas: it noses its way round
  const nose = gas > 0 ? nf : nb,
    hold =
      gas && nose.lengthSq() && speed < 4
        ? Math.sign(Math.abs(v.steer) > 0.2 ? v.steer * gas : nose.dot(side) * gas) || 1
        : 0;
  v.wallTurn = ease(v.wallTurn, -twist * 2.2 - hold * 2.2, 10, dt);
  if (!v.free) {
    v.yaw += v.wallTurn * (1 - press.k * 0.8) * dt;
  }
  // a touch counts a moment longer, or sliding along a wall would tremble
  v.touchF = nf.lengthSq() ? 0.07 : v.touchF - dt;
  v.touchB = nb.lengthSq() ? 0.07 : v.touchB - dt;
  if (!nf.lengthSq() && v.touchF > 0) {
    stop(v, nf.copy(oldF), 1);
  }
  if (!nb.lengthSq() && v.touchB > 0) {
    stop(v, nb.copy(oldB), 1);
  }
  // in a corner the blocks take turns to push back. What pushed a moment ago still counts
  if (v.touchF > 0 && oldF.dot(nf) < 0.97 && into < 4) {
    corner(v, nf, oldF);
  }
  if (v.touchB > 0 && oldB.dot(nb) < 0.97 && into < 4) {
    corner(v, nb, oldB);
  }
  if (nf.lengthSq() && nb.lengthSq() && into < 4) {
    corner(v, nf, nb);
  }
  // between the edge and a post or a house
  if (!v.free && press.k > 0.7 && nf.x * press.x + nf.z * press.z + nb.x * press.x + nb.z * press.z < -0.2) {
    const l = Math.hypot(press.x, press.z);
    a2.set(press.x / l, 0, press.z / l);
    if (nf.lengthSq()) {
      corner(v, nf, a2);
    }
    if (nb.lengthSq()) {
      corner(v, nb, a2);
    }
    v.wallTurn *= Math.exp(-20 * dt);
  }
  // squeezed from both ends, as when a wall grows back around it
  const jam = nf.dot(nb) < -0.3;
  if (jam) {
    const k = Math.exp(-12 * dt);
    v.v.x *= k;
    v.v.z *= k;
  }
  if (into <= 0 && !jam) {
    return;
  }
  const strong = (jam && gas) || (tank ? Math.abs(gas) > 0.2 || speed > 2 : into > 12);
  if (strong && v.brakeT > 0 && v.smashT >= now) {
    // in the middle of breaking through
    const k = 1 - Math.exp(-9 * dt);
    stop(v, nf, k);
    stop(v, nb, k);
    return;
  }
  if (strong && v.smashT < now) {
    v.smashT = now + (tank ? 0.1 : 0.04);
    at(v, (b > f ? -1 : 1) * (K.len + K.rad + 0.5), 0, a1);
    a1.y += 1.7; // the hole has to fit the whole body
    say('smash', v, { p: arr(a1), yaw: tank ? 3 : 2.6, hp: (Math.random() * 4999) | 0 });
    if (broke) {
      // through the new hole in the same step
      v.p.x = x0;
      v.p.z = z0;
      shove(v, v.discs[0], x0 + fwd.x * K.len, y, z0 + fwd.z * K.len, K.h - 0.3, nf, dt);
      shove(v, v.discs[1], v.p.x - fwd.x * K.len, y, v.p.z - fwd.z * K.len, K.h - 0.3, nb, dt);
      v.touchF = v.touchB = 0;
      v.brakeT = 0.18;
      v.brake = tank ? 1.1 : 2;
      return;
    }
    v.smashT = now + 0.8; // solid, no use ramming it again at once
  }
  const bounce = !tank && into > 9 ? 1.12 : 1;
  stop(v, nf, bounce);
  stop(v, nb, bounce);
  if (v.v.x * nf.x + v.v.z * nf.z < -0.01) {
    v.v.x = v.v.z = 0;
  } // caught in a corner
  if (into > 7) {
    play('punch', v.p, clamp(into / 20, 0.3, 1), 0.7);
    v.leanV += rr(-2, 2);
    if (v.driver == G.me) {
      G.fx?.shake?.(clamp(into * 0.012, 0, 0.3));
    }
  }
}
const edgeX = () => (W.map?.bx ?? 36) - 1,
  edgeZ = () => (W.map?.bz ?? 36) - 1;

// ---------- boat ----------
const afloat = () => (W.map?.deep || W.map?.sea || 0.3) - 0.1;
const nudge = V();
// one end of the boat against everything that stands in the water. Gives how hard it ran into it
function hull(v, end, dt) {
  const r = v.K.rad,
    M = W.map,
    y = afloat() + 0.28,
    x = v.p.x + fwd.x * v.K.len * end,
    z = v.p.z + fwd.z * v.K.len * end;
  nudge.set(0, 0, 0);
  const push = (cx, cz, more) => {
    const dx = x + nudge.x - cx,
      dz = z + nudge.z - cz,
      l = Math.hypot(dx, dz),
      deep = r + more - l;
    if (deep <= 0) {
      return;
    }
    if (l < 1e-4) {
      nudge.x -= fwd.x * end * deep;
      nudge.z -= fwd.z * end * deep;
    } else {
      nudge.x += (dx / l) * deep;
      nudge.z += (dz / l) * deep;
    }
  };
  for (let i = Math.floor(x - r); i <= Math.floor(x + r); i++) {
    for (let k = Math.floor(z - r); k <= Math.floor(z + r); k++) {
      if (M && (Math.abs(i + 0.5) > M.bx || Math.abs(k + 0.5) > M.bz)) {
        continue;
      }
      if (W.solid(i + 0.5, y, k + 0.5) || W.solid(i + 0.5, y + 1, k + 0.5) || W.solid(i + 0.5, y + 2, k + 0.5)) {
        push(clamp(x + nudge.x, i, i + 1), clamp(z + nudge.z, k, k + 1), 0);
      }
    }
  }
  for (const q of M?.posts || []) {
    if (q.h > v.p.y && !(q.y > y + 2)) {
      push(q.x, q.z, q.r);
    }
  }
  const l = nudge.length();
  if (l < 1e-4) {
    return 0;
  }
  v.p.x += nudge.x;
  v.p.z += nudge.z;
  // pushed at one end it swings round
  v.yaw -= clamp((nudge.x * side.x + nudge.z * side.z) * end * 0.45, -2.5 * dt, 2.5 * dt);
  nudge.divideScalar(l);
  const into = -(v.v.x * nudge.x + v.v.z * nudge.z);
  stop(v, nudge, into > 7 ? 1.35 : 1);
  return Math.max(0, into);
}
function sail(v, p, o, dt) {
  const K = v.K;
  if (!isFinite(v.p.x + v.p.z + v.v.x + v.v.z + v.yaw)) {
    v.p.copy(v.home);
    v.v.set(0, 0, 0);
    v.yaw = v.homeYaw;
  }
  ahead(v.yaw, fwd);
  side.set(-fwd.z, 0, fwd.x);
  let run = v.v.x * fwd.x + v.v.z * fwd.z,
    slip = v.v.x * side.x + v.v.z * side.z;
  const boost = o.boost && !v.dry && (o.fwd > 0 || run > 6);
  v.boosting = !!boost;
  v.fuel = clamp(v.fuel + (boost ? -dt / 2.2 : dt / 3.5), 0, 1);
  if (!v.fuel) {
    v.dry = true;
  } else if (!o.boost || v.fuel > 0.3) {
    v.dry = false;
  }
  const gas = boost ? 1 : o.fwd;
  if (gas > 0) {
    const top = boost ? K.boost : K.top * gas;
    if (run < top) {
      run = Math.min(top, run + K.acc * (boost ? 1.8 : 1) * dt);
    } else {
      run = ease(run, top, 1.2, dt);
    }
  } else if (gas < 0) {
    run = Math.max(-K.back, run + gas * K.acc * (run > 0 ? 1.5 : 0.7) * dt);
  } else {
    run = ease(run, 0, p ? 0.7 : 1.6, dt);
  }
  v.steer = ease(v.steer, o.strafe, 7, dt);
  const sharp = o.drift && run > 6,
    turn = v.steer * K.turn * clamp(Math.abs(run) / 7, gas ? 0.35 : 0, 1) * (sharp ? 1.45 : 1) * (run < -0.5 ? -1 : 1);
  slip *= Math.exp(-(sharp ? K.drift : K.grip) * dt);
  v.v.set(fwd.x * run + side.x * slip, 0, fwd.z * run + side.z * slip);
  edge(v, dt);
  v.yaw += clamp(turnIn(v, Math.sign(gas), o.strafe, dt) - turn * dt, -4 * dt, 4 * dt);
  v.p.x = clamp(v.p.x + v.v.x * dt, -edgeX(), edgeX());
  v.p.z = clamp(v.p.z + v.v.z * dt, -edgeZ(), edgeZ());
  v.p.y = ease(v.p.y, afloat(), 10, dt);
  v.ground = true;
  ahead(v.yaw, fwd);
  side.set(-fwd.z, 0, fwd.x);
  const hit = Math.max(hull(v, 1, dt), hull(v, -1, dt));
  if (hit > 6 && v.bumpT < now) {
    v.bumpT = now + 0.25;
    play('punch', v.p, clamp(hit / 18, 0.4, 1), 0.7);
    v.leanV += rr(-3, 3);
    v.bounceV += 1.5;
    if (v.driver == G.me) {
      G.fx?.shake?.(clamp(hit * 0.012, 0, 0.3));
      G.input?.rumble?.(0.5, 100);
    }
  }
}
// nose up when it is fast, a hop now and then, spray and a white trail. The same for everybody
function rock(v, dt) {
  const sp = Math.hypot(v.v.x, v.v.z);
  ahead(v.yaw, fwd);
  const run = v.v.x * fwd.x + v.v.z * fwd.z;
  v.pitch = ease(v.pitch, clamp(run * 0.0075, -0.05, 0.24) + Math.sin(now * 1.5 + v.i) * 0.025, 4, dt);
  v.bounce += Math.sin(now * 1.9 + v.i * 2) * 0.035 * dt * 9;
  if (sp > 13 && (v.hopT = (v.hopT || 0) - dt) < 0) {
    v.hopT = rr(0.35, 0.8);
    v.bounceV += sp * 0.07;
  }
  if (sp < 4 || (v.smokeT -= dt) > 0 || G.cam.position.distanceToSquared(v.p) > 3600) {
    return;
  }
  v.smokeT = 0.045;
  const y = afloat() + 0.2,
    k = clamp(sp / 24, 0.3, 1.3);
  side.set(-fwd.z, 0, fwd.x);
  for (let s = -1; s < 2; s += 2) {
    at(v, 1.2 - rr(0, 1.4), s * 1.1, a1);
    G.fx?.puff?.({
      p: V(a1.x, y, a1.z),
      v: V(v.v.x * 0.35 + side.x * s * rr(2, 5) * k, rr(1.5, 3.6) * k, v.v.z * 0.35 + side.z * s * rr(2, 5) * k),
      drag: 2,
      s: rr(0.16, 0.34) * k,
      grow: 0.1,
      c: '#ffffff',
      c2: '#a9e6ff',
      op: 0.8,
      life: rr(0.25, 0.5),
    });
  }
  at(v, -2.6, rr(-0.5, 0.5), a1);
  G.fx?.puff?.({
    p: V(a1.x, y, a1.z),
    v: V(v.v.x * 0.1, rr(0.8, 2.4) * k, v.v.z * 0.1),
    drag: 3,
    s: rr(0.35, 0.6) * k,
    grow: 0.5,
    c: '#ffffff',
    c2: '#a9e6ff',
    op: 0.75,
    life: rr(0.5, 0.9),
  });
}

// ---------- helicopter ----------
function fly(v, p, o, dt) {
  const K = v.K;
  if (!p) {
    // nobody in it: sink down, turning
    const floor = W.float(v.p.x, v.p.z, v.p.y + 1);
    v.v.x *= Math.exp(-1.2 * dt);
    v.v.z *= Math.exp(-1.2 * dt);
    if (v.p.y > floor + 0.05) {
      v.v.y = ease(v.v.y, -7, 1.5, dt);
      v.yaw += 1.6 * dt;
      v.ground = false;
    } else {
      settle(v, floor, dt);
    }
  } else {
    ahead(p.yaw, fwd);
    side.set(-fwd.z, 0, fwd.x);
    const l = Math.max(1, Math.hypot(o.fwd, o.strafe)),
      f = (o.fwd / l) * K.top,
      s = (o.strafe / l) * K.top * 0.8;
    v.v.x = ease(v.v.x, fwd.x * f + side.x * s, K.acc, dt);
    v.v.z = ease(v.v.z, fwd.z * f + side.z * s, K.acc, dt);
    let up = o.up * K.rise;
    if (v.ground && !o.up) {
      up = o.fwd || o.strafe ? 4 : 0;
    }
    up = Math.min(up, (K.ceil - v.p.y) * 1.2); // a soft lid
    v.v.y = ease(v.v.y, up, 3.6, dt);
    v.yaw += turnTo(v.yaw, p.yaw) * (1 - Math.exp(-4.5 * dt));
  }
  edge(v, dt);
  v.p.addScaledVector(v.v, dt);
  const floor = W.float(v.p.x, v.p.z, v.p.y + 0.9);
  if (v.p.y <= floor && v.v.y <= 0.5) {
    settle(v, floor, dt);
  } else if (v.p.y > floor + 0.1) {
    v.ground = false;
  }
  const into = shove(v, v.discs[0], v.p.x, v.p.y + 0.5, v.p.z, K.h - 0.6, v.nf, dt),
    dy = v.discs[0].y - v.p.y - 0.5;
  if (dy < 0) {
    v.p.y = Math.max(v.p.y + Math.max(dy, -14 * dt), Math.min(floor, v.p.y));
    v.v.y = Math.min(0, v.v.y);
  }
  if (into <= 0) {
    return;
  }
  stop(v, v.nf, into > 9 ? 1.25 : 1);
  if (into > 9) {
    play('punch', v.p, 0.9, 0.8);
    v.leanV += rr(-4, 4);
    if (p) {
      hurt(v, into * 1.5, { by: p.id });
    }
    if (p?.id == G.me) {
      G.fx?.shake?.(0.3);
    }
  }
}
function settle(v, floor, dt) {
  if (!v.ground && v.v.y < -5) {
    v.bounceV -= 3;
    play('land', v.p, 0.8, 0.7);
    dust(v, 8);
  }
  if (v.p.y < floor) {
    v.p.y = Math.min(floor, v.p.y + (8 + Math.hypot(v.v.x, v.v.z) * 0.6) * dt);
  }
  v.v.y = Math.max(0, v.v.y);
  const k = Math.exp(-6 * dt);
  v.v.x *= k;
  v.v.z *= k;
  v.ground = true;
}

// ---------- legs ----------
// it turns with its pilot, steps sideways, jumps, walks up two blocks and through whatever is higher
function march(v, p, o, dt) {
  const K = v.K;
  if (p) {
    v.yaw += turnTo(v.yaw, p.yaw) * (1 - Math.exp(-7 * dt));
  }
  ahead(v.yaw, fwd);
  side.set(-fwd.z, 0, fwd.x);
  const l = Math.max(1, Math.hypot(o.fwd, o.strafe)),
    f = (o.fwd / l) * K.top,
    s = (o.strafe / l) * K.top * 0.8,
    grip = v.ground ? K.acc : 1.2;
  v.v.x = ease(v.v.x, fwd.x * f + side.x * s, grip, dt);
  v.v.z = ease(v.v.z, fwd.z * f + side.z * s, grip, dt);
  const was = v.boosting;
  v.boosting = false;
  // jets: jump, and hold it to keep going up
  if (v.ground) {
    v.fuel = Math.min(1, v.fuel + dt / 1.6);
  }
  if (v.ground && o.up > 0) {
    v.v.y = 17;
    v.ground = false;
  } else if (!v.ground && o.up > 0 && v.fuel > 0) {
    v.v.y = Math.min(v.v.y + 52 * dt, 14);
    v.fuel -= dt / 1.3;
    v.boosting = true;
  }
  // the same key dashes on the ground, and dives from the air
  v.dashCd = (v.dashCd || 0) - dt;
  if (o.drift && !v.ground && v.v.y > -44) {
    v.v.y = -44;
  } else if (o.drift && v.ground && v.dashCd <= 0) {
    v.dashCd = 2.6;
    v.dashT = 0.75;
    v.ramT = 0;
  }
  if (v.dashT > 0) {
    v.dashT -= dt;
    v.boosting = true;
    v.v.x = fwd.x * 38;
    v.v.z = fwd.z * 38;
    if (p && (v.ramT -= dt) <= 0) {
      v.ramT = 0.2;
      strike(v, p, 5.5, 0.1, 34, 90, 40);
    }
    if (p && v.dashT <= 0) {
      blast(
        v,
        p,
        a1
          .copy(v.p)
          .addScaledVector(fwd, 3)
          .setY(v.p.y + 2),
        5,
        30,
      );
    }
  }
  if (v.boosting && !was && p?.id == G.me) {
    G.input?.rumble?.(0.6, 160);
  }
  edge(v, dt);
  v.p.x += v.v.x * dt;
  v.p.z += v.v.z * dt;
  const top = v.p.y + 2.2;
  let floor = W.ground(v.p.x, v.p.z, top);
  for (const x of [-1, 1]) {
    for (const z of [-1, 1]) {
      floor = Math.max(floor, W.ground(v.p.x + x, v.p.z + z, top));
    }
  }
  if (v.ground && floor > v.p.y - 0.6 && v.v.y <= 0) {
    v.p.y += clamp(floor - v.p.y, -14 * dt, 12 * dt);
    v.v.y = 0;
  } else {
    v.ground = false;
    v.v.y = Math.max(v.v.y - 30 * (G.grav ?? 1) * dt, -40);
    v.p.y += v.v.y * dt;
    if (v.p.y <= floor && v.v.y <= 0) {
      const hard = -v.v.y;
      v.p.y = Math.max(v.p.y, floor - 0.6);
      v.ground = true;
      v.v.y = 0;
      v.bounceV -= Math.min(hard * 0.25, 4);
      if (hard > 9) {
        stomp(v, p, hard);
      }
    }
  }
  shove(v, v.discs[0], v.p.x, v.p.y + 2.3, v.p.z, K.h - 2.4, v.nf, dt);
  if (!v.nf.lengthSq()) {
    return;
  }
  if ((o.fwd || o.strafe) && v.smashT < now) {
    const dash = v.dashT > 0;
    v.smashT = now + (dash ? 0.1 : 0.25);
    broke = 0;
    say('smash', v, {
      p: arr(
        a1
          .copy(v.p)
          .addScaledVector(v.nf, -K.rad - 1)
          .setY(v.p.y + 3.8),
      ),
      yaw: 3,
      hp: (Math.random() * 4999) | 0,
    });
    if (broke) {
      v.brokeT = now + 0.3;
    }
  }
  if (!(v.dashT > 0 || v.brokeT > now)) {
    stop(v, v.nf, 1);
  }
}
// coming down hard: the harder, the bigger the hole
function stomp(v, p, hard) {
  say('smash', v, { p: arr(a1.copy(v.p).setY(v.p.y + 0.6)), yaw: 3, hp: (Math.random() * 4999) | 0 });
  if (!p) {
    return;
  }
  v.dashCd = Math.max(v.dashCd, 0.6);
  const k = clamp((hard - 9) / 30, 0, 1);
  strike(v, p, 6 + k * 5, -1, 40 + k * 40, 80 + k * 120, 20 + k * 26);
  blast(v, p, a1.copy(v.p).setY(v.p.y + 0.8), 3.5 + k * 3.5, 30);
  if (k > 0.45) {
    for (let i = 0; i < 5; i++) {
      blast(
        v,
        p,
        a1.set(v.p.x + Math.cos((i * TAU) / 5) * 6.5, v.p.y + 0.8, v.p.z + Math.sin((i * TAU) / 5) * 6.5),
        3,
        20,
      );
    }
  }
}
// every blast of it, seen by everybody. It does not hurt itself
function blast(v, p, at, r, dmg) {
  G.weapons?.explode?.(at, r, dmg, p.id, 'mech', { safe: true, spare: v, knock: 1.6 });
}
// the mech hits everything around it (front -1) or only what is before it
function strike(v, p, reach, front, dmg, iron, knock) {
  ahead(v.yaw, fwd);
  let landed = 0;
  const inFront = (x, z, far) => front < 0 || x * fwd.x + z * fwd.z > far * front;
  for (const t of G.targets()) {
    if (!t.alive || t === p || friend(t, p) || of(t.id) || t.safe > G.time) {
      continue;
    }
    const x = t.p.x - v.p.x,
      y = t.p.y - v.p.y,
      z = t.p.z - v.p.z,
      far = Math.hypot(x, z);
    if (far > reach || y < -3 || y > 6 || !inFront(x, z, far)) {
      continue;
    }
    G.rules?.hit?.(t, dmg, {
      by: p.id,
      w: 'mech',
      dir: V(x / (far || 1), knock > 40 ? 1.2 : 0.8, z / (far || 1)).normalize(),
      knock,
    });
    landed++;
    for (let i = 0; i < 6; i++) {
      G.fx?.cube?.({
        p: V(t.p.x, t.p.y + 1.6, t.p.z),
        v: V((x / (far || 1)) * rr(6, 16) + rr(-4, 4), rr(3, 12), (z / (far || 1)) * rr(6, 16) + rr(-4, 4)),
        s: rr(0.15, 0.4),
        c: i % 2 ? '#ffcb1f' : '#fff6e6',
        life: rr(0.5, 1),
        g: 22,
        b: 0.4,
        fl: v.p.y,
      });
    }
  }
  for (const u of list) {
    const x = u.p.x - v.p.x,
      z = u.p.z - v.p.z,
      far = Math.hypot(x, z);
    if (
      u !== v &&
      !u.dead &&
      !friend(P(u.driver), p) &&
      far < reach + u.r &&
      Math.abs(u.p.y - v.p.y) < 5 &&
      inFront(x, z, far)
    ) {
      hurt(u, iron, { by: p.id, w: 'mech' });
      landed++;
    }
  }
  return landed;
}
// left, right, left, and the fourth with both: that one sends everything flying
function punch(v, p) {
  const both = (v.combo = ((v.combo || 0) + 1) % 4) == 0;
  const landed = strike(v, p, both ? 9.5 : 8, 0.3, both ? 70 : 40, both ? 220 : 120, both ? 52 : 28);
  ahead(v.yaw, fwd);
  blast(
    v,
    p,
    a1
      .copy(v.p)
      .addScaledVector(fwd, both ? 5.5 : 4.8)
      .setY(v.p.y + 3.2 + clamp(p.pitch, -0.6, 0.8) * 4),
    both ? 6 : 3.4,
    both ? 30 : 16,
  );
  if (p.id != G.me) {
    return;
  }
  G.fx?.shake?.(both ? 0.6 : 0.25);
  G.fx?.punch?.(both ? 1 : 0.45);
  G.input?.rumble?.(both ? 1 : 0.6, both ? 200 : 90);
  if (landed) {
    G.hitstop?.(both ? 0.07 : 0.035);
    G.fx?.pop?.(
      both ? 'KABOOM' : ['Wham', 'Crunch', 'Bonk'][v.combo % 3],
      a1
        .copy(v.p)
        .addScaledVector(fwd, 5)
        .setY(v.p.y + 5),
      both ? 40 : 28,
      '#ffcb1f',
      true,
    );
  }
}
// what everybody sees when a fist arrives: a jet behind it, a shock in the air, the street flying up
function smack(v, i, big) {
  ahead(v.yaw, fwd);
  side.set(-fwd.z, 0, fwd.x);
  const s = i ? 1 : -1,
    x = v.p.x + fwd.x * 4.4 - side.x * s * 2,
    z = v.p.z + fwd.z * 4.4 - side.z * s * 2,
    y = v.p.y + 4.4;
  for (let k = 0; k < 5; k++) {
    G.fx?.puff?.({
      p: V(x - fwd.x * (1 + k * 0.45), y, z - fwd.z * (1 + k * 0.45)),
      v: V(-fwd.x * rr(6, 14), rr(-1, 1), -fwd.z * rr(6, 14)),
      s: rr(0.3, 0.7),
      heat: 1.9,
      c: '#ffb01f',
      c2: '#ff5a1f',
      life: rr(0.12, 0.24),
      drag: 2,
    });
  }
  for (let k = 0; k < 6; k++) {
    G.fx?.spark?.({
      p: V(x, y, z),
      v: V(fwd.x * rr(10, 24) + rr(-9, 9), rr(-9, 9), fwd.z * rr(10, 24) + rr(-9, 9)),
      c: '#fff6e6',
      s: rr(0.7, 1.4),
      line: 1.6,
      life: rr(0.1, 0.22),
    });
  }
  G.fx?.ring?.(V(x, y, z), big ? 4.5 : 2.2, 0.22, '#fff6e6', 0);
  for (let k = big ? 9 : 4; k--;) {
    G.fx?.cube?.({
      p: V(x + rr(-1, 1), v.p.y + 0.4, z + rr(-1, 1)),
      v: V(fwd.x * rr(4, 12) + rr(-4, 4), rr(7, 15), fwd.z * rr(4, 12) + rr(-4, 4)),
      s: rr(0.2, 0.45),
      c: k % 2 ? '#8a6a44' : '#9aa2b8',
      life: rr(0.7, 1.3),
      g: 24,
      b: 0.45,
      fl: v.p.y + 0.1,
    });
  }
  if (big) {
    G.fx?.ring?.(V(x, v.p.y + 0.2, z), 7, 0.35, '#ffb01f', 1);
    if (G.cam.position.distanceTo(v.p) < 25) {
      G.fx?.shake?.(0.2);
    }
  }
}
// a swarm: ten missiles up from the shoulders, then down on whoever is in front
function salvo(v, p, d, to) {
  v.salvo = { n: 10, t: 0, by: p.id, d: d.clone().normalize(), to };
  sound('mechdrop_swarm', v, p.id, p.id == G.me ? 0.9 : 1.3);
  if (p.id == G.me) {
    G.fx?.shake?.(0.3);
  }
}
function swarm(v, dt) {
  const s = v.salvo;
  if (!s || (s.t -= dt) > 0) {
    return;
  }
  const p = P(s.by);
  if (!p || v.dead || v.driver != s.by) {
    v.salvo = null;
    return;
  }
  s.t = 0.065;
  const i = --s.n,
    side2 = i % 2 ? 1 : -1;
  if (!i) {
    v.salvo = null;
  }
  const near = [];
  for (const t of G.targets()) {
    if (!t.alive || t === p || friend(t, p)) {
      continue;
    }
    a3.copy(t.p).sub(v.p);
    const far = a3.length();
    if (far < 70 && a3.dot(s.d) > far * 0.45) {
      near.push([far * (1.6 - a3.dot(s.d) / (far || 1)), t]);
    }
  }
  near.sort((a, b) => a[0] - b[0]);
  for (const u of list) {
    if (u !== v && !u.dead && u.driver && !friend(P(u.driver), p) && near.length < 5) {
      a3.copy(u.p).sub(v.p);
      if (a3.length() < 70 && a3.dot(s.d) > a3.length() * 0.6) {
        near.push([0, u]);
      }
    }
  }
  ahead(v.yaw, a3);
  const from = V(v.p.x - a3.z * 1.6 * side2, v.p.y + 6.2, v.p.z + a3.x * 1.6 * side2);
  const go = V(-a3.z * side2 * rr(3, 9) + a3.x * rr(2, 9), rr(17, 25), a3.x * side2 * rr(3, 9) + a3.z * rr(2, 9));
  // with nobody in front: around what is under the crosshair, and not further than they fly
  const x = s.to.x - v.p.x,
    z = s.to.z - v.p.z,
    k = Math.min(1, 45 / (Math.hypot(x, z) || 1)),
    at = V(v.p.x + x * k + rr(-3, 3), s.to.y, v.p.z + z * k + rr(-3, 3));
  // always on the floor or a roof, never a point in the air to circle round
  at.y = W.ground(at.x, at.z, k < 1 ? v.p.y + 12 : s.to.y + 1);
  shoot(v, from, go, s.by, near.length ? near[i % Math.min(near.length, 5)][1] : null, at);
  v.leanV += side2 * 0.8;
}

// ---------- never stuck ----------
function guard(v, dt) {
  if (!isFinite(v.p.x + v.p.y + v.p.z + v.v.x + v.v.y + v.v.z + v.yaw)) {
    v.p.copy(v.home);
    v.v.set(0, 0, 0);
    v.yaw = v.homeYaw;
  }
  v.p.x = clamp(v.p.x, -edgeX(), edgeX());
  v.p.z = clamp(v.p.z, -edgeZ(), edgeZ());
  if (v.p.y < -1) {
    v.p.y = Math.max(0, W.ground(v.p.x, v.p.z, 2));
    v.v.y = 0;
  }
  // covered by a wall that grew back or by rubble: move up until it fits
  if (v.kind != 'tank' && W.solid(v.p.x, v.p.y + (v.kind == 'mech' ? 2.4 : 1.2), v.p.z)) {
    broke = 0;
    if (v.driver && v.smashT < now) {
      v.smashT = now + 0.3;
      say('smash', v, { p: arr(a1.copy(v.p).setY(v.p.y + 1.7)), yaw: 2.6, hp: (Math.random() * 4999) | 0 });
    }
    if (!broke) {
      v.p.y += 9 * dt;
      v.v.y = Math.max(v.v.y, 0);
    }
  }
  for (const q of W.pads || []) {
    if (v.padT > now || v.kind == 'chopper') {
      break;
    }
    if (Math.hypot(v.p.x - q.p.x, v.p.z - q.p.z) > q.r + 0.8 || Math.abs(v.p.y - q.p.y) > 1.3) {
      continue;
    }
    v.padT = now + 0.6;
    v.ground = false;
    v.p.y += 0.2;
    v.v.y = (q.up || 20) * (v.kind == 'tank' ? 0.6 : 0.85);
    v.bounceV += 3;
    play('jump', v.p, 1, 0.6);
  }
  const o = v.driver ? control(P(v.driver)) : IDLE;
  if (v.stuckP.distanceToSquared(v.p) > 1.2 || !o.fwd || v.kind == 'chopper' || v.kind == 'mech') {
    if (!v.free) {
      v.tries = 0;
    }
    v.stuckP.copy(v.p);
    v.stuck = 0;
    return;
  }
  v.stuck += dt;
  if (v.stuck < 1.3 || v.free) {
    return;
  }
  v.stuck = 0.3;
  // back out while turning towards the most open side. When even that fails: hop
  let best = 0,
    far = -1;
  v.freeDir = Math.sign(o.fwd);
  a1.copy(v.p).setY(v.p.y + 1.5);
  for (const a of [0.8, -0.8, 1.2, -1.2, 1.8, -1.8, 2.6, -2.6]) {
    const w = W.ray(a1, ahead(v.yaw + a + (o.fwd < 0 ? PI : 0), a2), 14),
      t = (w ? w.t : 14) - Math.abs(a);
    if (t > far) {
      far = t;
      best = a;
    }
  }
  v.free = 0.7;
  v.freeTurn = clamp(best, -1.3, 1.3) / 0.7;
  ahead(v.yaw, fwd);
  say('smash', v, {
    p: arr(
      a1
        .copy(v.p)
        .addScaledVector(fwd, v.freeDir * 2.4)
        .setY(v.p.y + 1.6),
    ),
    yaw: 2.2,
    hp: (Math.random() * 4999) | 0,
  });
  if (++v.tries > 1) {
    v.v.y = 9;
    v.ground = false;
    v.p.y += 0.05;
  }
}
// vehicles push each other, parked ones push the people I move
function bump(dt) {
  for (const v of list) {
    if (v.dead) {
      continue;
    }
    if (simulates(v)) {
      for (const u of list) {
        if (u === v || u.dead || Math.abs(u.p.y - v.p.y) > 3) {
          continue;
        }
        const dx = v.p.x - u.p.x,
          dz = v.p.z - u.p.z,
          l = Math.hypot(dx, dz) || 0.01,
          gap = v.r + u.r - l;
        if (gap <= 0) {
          continue;
        }
        const other = u.kind == 'tank' ? 1 : 0.55,
          k = v.kind == 'tank' ? 0.25 : other,
          into = -((v.v.x - u.v.x) * dx + (v.v.z - u.v.z) * dz) / l;
        const move = Math.min(gap * (1 - Math.exp(-9 * dt)), 9 * dt) * k;
        v.p.x += (dx / l) * move;
        v.p.z += (dz / l) * move;
        // it gives way the more they overlap, which feels like rubber
        if (into > 0) {
          const q = into * k * Math.min(1, (gap * 22 + 3) * dt);
          v.v.x += (dx / l) * q;
          v.v.z += (dz / l) * q;
          if (into > 6 && v.bumpT < now) {
            v.bumpT = now + 0.3;
            play('punch', v.p, 0.9, 0.7);
            v.leanV += 2;
          }
        }
        W.fence?.(v); // pushed, but never off a road that has edges
      }
    }
    for (const t of G.players.values()) {
      if (!t.alive || !G.mine(t) || of(t.id)) {
        continue;
      }
      const y = t.p.y - v.p.y,
        R = v.r * 0.78 + t.r * (t.scale || 1);
      if (y < -2 || y > v.K.h - 0.6) {
        continue;
      }
      const dx = t.p.x - v.p.x,
        dz = t.p.z - v.p.z,
        l = Math.hypot(dx, dz) || 0.01;
      if (l >= R) {
        continue;
      }
      const k = (Math.min(1, dt * 14) * (R - l)) / l;
      if (W.solid(t.p.x + dx * k, t.p.y + 1, t.p.z + dz * k)) {
        continue;
      }
      t.p.x += dx * k;
      t.p.z += dz * k;
    }
  }
}
function squash(v, p) {
  const sp = Math.hypot(v.v.x, v.v.z),
    tank = v.kind == 'tank';
  const walking = v.kind == 'mech' ? 2 : 7,
    slowest = tank ? 3 : walking;
  if (v.kind == 'chopper' ? v.v.y > -6 && sp < 14 : sp < slowest) {
    return;
  }
  ahead(v.yaw, fwd);
  for (const t of G.targets()) {
    if (!t.alive || t === p || friend(t, p) || of(t.id) || t.safe > G.time || v.hits.get(t.id) > now) {
      continue;
    }
    a1.copy(t.p).sub(v.p);
    const f = a1.x * fwd.x + a1.z * fwd.z,
      s = a1.x * -fwd.z + a1.z * fwd.x,
      r = t.r * (t.scale || 1);
    if (
      Math.abs(f) > v.K.len + v.K.rad + r ||
      Math.abs(s) > v.K.rad + 0.3 + r ||
      a1.y > v.K.h - 0.8 ||
      a1.y < -(t.h || 2.9) * (t.scale || 1) + 0.3
    ) {
      continue;
    }
    if (a1.x * v.v.x + a1.z * v.v.z < -1) {
      continue;
    } // driving away from them
    v.hits.set(t.id, now + 0.7);
    a2.set(v.v.x / (sp || 1), 0.55, v.v.z / (sp || 1))
      .addScaledVector(side.set(-fwd.z, 0, fwd.x), Math.sign(s) * 0.35)
      .normalize();
    G.rules?.hit?.(t, Math.round(tank ? 70 : clamp(sp * 4.2, 30, 110)), {
      by: p.id,
      w: v.kind,
      dir: a2.clone(),
      knock: 9 + sp * 0.5,
    });
    play('splat', t.p, 0.8, 0.8);
    v.bounceV += 2.5;
    if (p.id == G.me) {
      G.fx?.pop?.('Squash', V(t.p.x, t.p.y + 3.2, t.p.z), 34, '#ffcb1f', true);
      G.hitstop(0.05);
      G.fx?.shake?.(0.2);
    }
  }
}

// ---------- guns ----------
const MG = { buggy: [0.1, 7], chopper: [0.062, 5.1], boat: [0.13, 10] },
  muzzle = V(),
  aim = V(),
  target = V();
// how far along a line a shot gets: to the body it meets, else to the wall, else all the way
const reachOf = (hit, wall, max: number) => hit?.t ?? wall?.t ?? max;
// where the driver is looking, from the camera for me and from the eyes for others
function look(v, p) {
  const c = Math.cos(p.pitch);
  aim.set(-Math.sin(p.yaw) * c, Math.sin(p.pitch), -Math.cos(p.yaw) * c);
  if (p.id == G.me && cam.on) {
    a1.copy(G.cam.position).addScaledVector(aim, cam.far);
  } else {
    a1.copy(v.p).setY(v.p.y + 2.5);
  }
  const w = W.ray(a1, aim, 140),
    h = body(a1, aim, w ? w.t : 140, p, v);
  target.copy(a1).addScaledVector(aim, reachOf(h, w, 140));
}
// nearest player or vehicle on a line
const found = { t: 0, pl: null, veh: null, head: false };
function body(o, d, max, p, v) {
  found.t = max;
  found.pl = found.veh = null;
  for (const t of G.targets()) {
    if (!t.alive || t === p || of(t.id)) {
      continue;
    }
    const s = t.scale || 1;
    for (let i = 0; i < 2; i++) {
      const r = (i ? 0.8 : 0.75) * s,
        y = t.p.y + (i ? 2.15 : 0.95) * s;
      const x = t.p.x - o.x,
        q = y - o.y,
        z = t.p.z - o.z,
        k = x * d.x + q * d.y + z * d.z;
      if (k < 0 || k > found.t + r) {
        continue;
      }
      const l = x * x + q * q + z * z - k * k;
      if (l > r * r) {
        continue;
      }
      const u = k - Math.sqrt(r * r - l);
      if (u < found.t) {
        found.t = Math.max(0, u);
        found.pl = t;
        found.head = !!i;
        found.veh = null;
      }
    }
  }
  for (const u of list) {
    if (u === v || u.dead) {
      continue;
    }
    const x = u.p.x - o.x,
      y = u.p.y + u.r * 0.7 - o.y,
      z = u.p.z - o.z,
      k = x * d.x + y * d.y + z * d.z;
    if (k < 0 || k > found.t + u.r) {
      continue;
    }
    const l = x * x + y * y + z * z - k * k;
    if (l > u.r * u.r) {
      continue;
    }
    const t = Math.max(0, k - Math.sqrt(u.r * u.r - l));
    if (t < found.t) {
      found.t = t;
      found.veh = u;
      found.pl = null;
    }
  }
  return found.pl || found.veh ? found : null;
}
function muzzleAt(v, n) {
  const K = v.K.size;
  if (v.kind == 'tank') {
    v.m.turret.updateWorldMatrix(true, false);
    return muzzle.set(0, 0.32, 4.1).applyMatrix4(v.m.turret.matrixWorld);
  }
  if (v.m.gun) {
    v.m.gun.updateWorldMatrix(true, false);
    return muzzle.set(0, 0.12, 2.7).applyMatrix4(v.m.gun.matrixWorld);
  }
  return muzzle
    .set((n % 2 ? 1 : -1) * 1.35 * K, 1.15 * K, 1.3 * K)
    .applyQuaternion(v.m.body.quaternion)
    .applyQuaternion(v.m.g.quaternion)
    .add(v.p);
}
function trigger(v, p, o, dt) {
  v.gunT -= dt;
  v.bombT -= dt;
  const mg = MG[v.kind];
  if (v.kind == 'mech') {
    if (!o.fire && v.gunT < -0.5) {
      v.combo = 0;
    }
    if (o.alt && v.bombT <= 0) {
      v.bombT = 5;
      v.armed = false;
      look(v, p);
      a1.set(clamp(target.x, -90, 90), clamp(target.y, -30, 160), clamp(target.z, -90, 90));
      say('gun', v, { id: p.id, p: arr(a1), v: arr(a2.copy(aim).multiplyScalar(40)) });
    }
    // a clunk when the next ten are in
    if (!v.armed && v.bombT <= 0) {
      v.armed = true;
      if (p.id == G.me) {
        play('loaded', v.p, 1.2, 0.6);
      }
    }
  }
  p.firing = !!((mg || v.kind == 'mech') && o.fire);
  if (v.kind == 'mech' && o.fire && v.gunT <= 0) {
    v.gunT = 0.42;
    punch(v, p);
  }
  if (mg && o.fire && v.gunT <= 0) {
    v.gunT = Math.max(v.gunT + mg[0], 0);
    bullet(v, p, mg[1]);
  }
  if (v.kind == 'tank' && o.fire && v.gunT <= 0) {
    v.gunT = 1.25;
    look(v, p);
    muzzleAt(v, 0);
    a2.copy(target).sub(muzzle);
    const far = a2.length(),
      sp = 62;
    a2.divideScalar(far || 1);
    if (a2.dot(aim) < 0.2) {
      a2.copy(aim);
    }
    a2.multiplyScalar(sp);
    a2.y += (Math.min(far / sp, 2.3) * SHELL_G * (G.grav ?? 1)) / 2; // aim a little high so it lands on the crosshair
    say('gun', v, { id: p.id, p: arr(muzzle), v: arr(a2) });
    v.v.addScaledVector(ahead(v.aimYaw, a3), -3.5);
  }
  if (v.kind == 'chopper' && o.alt && v.bombT <= 0) {
    v.bombT = 0.9;
    look(v, p);
    muzzle.set(v.p.x, v.p.y + 0.4, v.p.z);
    // lobbed so that it comes down on the crosshair
    const t = clamp(a2.copy(target).sub(muzzle).length() / 34, 0.45, 1.8);
    a2.divideScalar(t);
    a2.y += (SHELL_G * (G.grav ?? 1) * t) / 2;
    a2.clampLength(0, 90);
    say('gun', v, { id: p.id, p: arr(muzzle), v: arr(a2) });
  }
}
// one bullet of the mounted gun. real: I own the driver, so it hurts
function bullet(v, p, dmg, real = true) {
  look(v, p);
  muzzleAt(v, (v.shots = (v.shots | 0) + 1));
  a2.copy(target).sub(muzzle).normalize();
  if (a2.dot(aim) < 0.1) {
    a2.copy(aim);
  }
  a2.x += rr(-0.014, 0.014);
  a2.y += rr(-0.014, 0.014);
  a2.z += rr(-0.014, 0.014);
  a2.normalize();
  const w = W.ray(muzzle, a2, 130),
    h = body(muzzle, a2, w ? w.t : 130, p, v),
    end = muzzle.clone().addScaledVector(a2, reachOf(h, w, 130));
  G.fx?.tracer?.(muzzle.clone(), end, '#ffe45c', 0.06);
  G.fx?.muzzle?.(muzzle.clone(), a2.clone(), 1);
  sound('gun_' + v.kind, v, p.id);
  if (h?.pl) {
    if (real) {
      G.rules?.hit?.(h.pl, dmg * (h.head ? 1.5 : 1), { by: p.id, w: v.kind, head: h.head, dir: a2.clone(), knock: 1 });
    }
  } else if (h?.veh) {
    if (real) {
      hurt(h.veh, dmg * 1.3, { by: p.id, w: v.kind });
    }
  } else if (w) {
    W.chip?.(w, dmg * 1.5, real);
  }
}
const SHELL_G = 14,
  zero = V();
function shoot(v, p, d, by, at = null, spot = null) {
  let s = shells.find((q) => !q.on);
  if (!s) {
    if (shells.length > 39) {
      return;
    }
    s = { g: G.assets.mesh('warhead'), p: V(), v: V() };
    G.scene.add(s.g);
    shells.push(s);
  }
  const tank = v.kind == 'tank';
  Object.assign(s, { on: true, by, tank, at, spot, t: 0, from: v, real: G.mine(P(by)), puffT: 0 });
  s.p.copy(p);
  s.v.copy(d.clampLength(0, 90));
  s.g.visible = true;
  const small = spot ? 0.75 : 0.95;
  s.g.scale.setScalar(tank ? 1.1 : small);
  if (tank) {
    v.kick = 1;
    v.leanV += 1.5;
    sound('gun_tank', v, by, 1, 0.72);
    G.fx?.muzzle?.(p.clone(), d.clone().normalize(), 3);
    for (let i = 0; i < 6; i++) {
      G.fx?.puff?.({
        p: p.clone(),
        v: d
          .clone()
          .multiplyScalar(rr(0.03, 0.16))
          .add(a3.set(rr(-3, 3), rr(-2, 3), rr(-3, 3))),
        s: rr(0.4, 0.8),
        heat: i < 3 ? 1.5 : 0,
        life: rr(0.25, 0.5),
        drag: 5,
        c: '#fff6e8',
        c2: '#9a8f86',
      });
    }
    if (by == G.me) {
      G.fx?.shake?.(0.35);
      G.input?.rumble?.(0.9, 140);
    }
  } else if (!spot || !(shells.length & 1)) {
    sound('gun_rocket', v, by);
  }
  if (spot) {
    G.fx?.muzzle?.(p.clone(), d.clone().normalize(), 1.6);
  }
}
function flyShells(dt) {
  for (const s of shells) {
    if (!s.on) {
      continue;
    }
    s.t += dt;
    if (s.spot) {
      // up first, then round to the one it was sent for
      if (s.t > 0.32) {
        const on = s.at && (s.at.alive ?? !s.at.dead);
        // who is gone leaves the place where they stood
        if (on) {
          s.spot.set(s.at.p.x, W.ground(s.at.p.x, s.at.p.z, s.at.p.y + 1), s.at.p.z);
        }
        a2.copy(s.spot);
        if (on) {
          a2.y = s.at.p.y + 1.2;
        }
        a2.sub(s.p).normalize();
        // the longer it flies the sharper it turns, so that none goes round and round
        const fast = Math.min(52, s.v.length() + 60 * dt);
        a1.copy(s.v)
          .normalize()
          .lerp(a2, 1 - Math.exp(-(5 + s.t * s.t * 26) * dt))
          .normalize();
        s.v.copy(a1).multiplyScalar(fast);
      }
    } else {
      s.v.y -= SHELL_G * (G.grav ?? 1) * dt;
    }
    const len = s.v.length() * dt;
    a1.copy(s.v).normalize();
    const w = W.ray(s.p, a1, len + 0.3),
      h = body(s.p, a1, w ? w.t : len + 0.3, P(s.by), s.from);
    const toWall = w ? Math.max(0, w.t - 0.1) : len;
    s.p.addScaledVector(a1, h ? h.t : toWall);
    if (h || w || s.t > 5 || s.p.y < -2) {
      s.on = s.g.visible = false;
      if (s.real && P(s.by)) {
        boom(s, h);
      }
      continue;
    }
    s.g.position.copy(s.p);
    s.g.quaternion.setFromUnitVectors(Z, a1);
    if (s.spot) {
      G.fx?.puff?.({ p: s.p.clone(), v: zero.clone(), s: 0.32, heat: 1.8, c: '#ffb01f', c2: '#ff5a1f', life: 0.16 });
    }
    if ((s.puffT -= dt) < 0) {
      s.puffT = 0.03;
      G.fx?.smoke?.({ p: s.p.clone(), v: zero.clone(), s: 0.28, life: 0.5, c: '#fff6e8', c2: '#c9b199', op: 0.8 });
    }
  }
}
function boom(s, h) {
  if (s.spot) {
    return blast(s.from, P(s.by), s.p, 4, 38);
  }
  const r = s.tank ? 5 : 4.2,
    dmg = s.tank ? 90 : 80,
    w = s.tank ? 'tank' : 'chopper';
  if (G.weapons?.explode) {
    G.weapons.explode(s.p, r, dmg, s.by, w, { direct: h?.pl?.id });
    return;
  }
  for (const t of G.players.values()) {
    const d = a2
      .copy(t.p)
      .setY(t.p.y + 1.4)
      .sub(s.p)
      .length();
    if (t.alive && d < r) {
      G.rules?.hit?.(t, dmg * (1 - (d / r) * 0.6), {
        by: s.by,
        w,
        dir: a2
          .setY(a2.y + 1)
          .normalize()
          .clone(),
        knock: 13,
      });
    }
  }
  for (const v of list) {
    if (!v.dead && v.p.distanceTo(s.p) < r + v.r) {
      hurt(v, dmg, { by: s.by, w });
    }
  }
  G.send('boom', { p: arr(s.p), r, w, by: s.by, s: (Math.random() * 1e9) | 0 });
}

// ---------- looks ----------
function dust(v, n, wheels?) {
  for (let i = 0; i < n; i++) {
    const q = rr(0, TAU);
    ahead(v.yaw, a1);
    const back = wheels ? -1.7 : 0,
      out = wheels ? 0 : v.r * 0.8,
      wide = i % 2 ? 1.4 : -1.4,
      sx = wheels ? wide : 0;
    G.fx?.puff?.({
      p: V(
        v.p.x + a1.x * back - a1.z * sx + Math.cos(q) * out,
        v.p.y + 0.25,
        v.p.z + a1.z * back + a1.x * sx + Math.sin(q) * out,
      ),
      v: V(Math.cos(q) * 3, rr(0.6, 2), Math.sin(q) * 3),
      drag: 4,
      s: rr(0.35, 0.7),
      grow: 0.08,
      c: '#fff6e8',
      c2: '#c9b199',
      op: 0.75,
      life: rr(0.35, 0.6),
    });
  }
}
function pose(v, dt) {
  const m = v.m,
    K = v.K,
    sp = Math.hypot(v.v.x, v.v.z),
    chop = v.kind == 'chopper';
  ahead(v.yaw, fwd);
  side.set(-fwd.z, 0, fwd.x);
  // springy body
  for (let left = dt; left > 0; left -= 1 / 90) {
    const t = Math.min(left, 1 / 90);
    v.bounceV += (-190 * v.bounce - 15 * v.bounceV) * t;
    v.bounce += v.bounceV * t;
    v.leanV += (-130 * v.lean - 10 * v.leanV) * t;
    v.lean += v.leanV * t;
  }
  v.bounce = clamp(v.bounce, -0.5, 0.6);
  v.lean = clamp(v.lean, -0.5, 0.5);
  const ax = dt ? (v.v.x - v.vx) / dt : 0,
    az = dt ? (v.v.z - v.vz) / dt : 0,
    run = v.v.x * fwd.x + v.v.z * fwd.z;
  const push = clamp((ax * fwd.x + az * fwd.z) * 0.0035, -0.12, 0.12);
  let pitch, rollA;
  if (chop) {
    pitch = clamp(-run * 0.018, -0.38, 0.38);
    rollA = clamp((v.v.x * side.x + v.v.z * side.z) * 0.02 - v.turnV * 0.1, -0.45, 0.45);
    if (v.ground && sp < 1) {
      pitch = rollA = 0;
    }
  } else if (v.kind == 'mech') {
    pitch = push * 0.5;
    rollA = 0;
  } else {
    pitch = v.pitch + push;
    rollA =
      v.kind == 'boat'
        ? clamp(-v.turnV * run * 0.007, -0.36, 0.36) + Math.sin(now * 1.1 + v.i) * 0.03
        : clamp(v.turnV * run * (v.kind == 'tank' ? 0.002 : 0.0045), -0.2, 0.2); // a boat leans into the bend
  }
  v.tilt = ease(v.tilt, pitch, chop ? 5 : 16, dt);
  v.roll = ease(v.roll, rollA, chop ? 5 : 9, dt);
  v.kick = ease(v.kick, 0, 7, dt);
  m.g.position.copy(v.p);
  m.g.rotation.y = v.yaw + PI + v.twirl;
  // the model looks along +z, so positive x rotation points the nose down
  m.body.rotation.set(-v.tilt - (v.kind == 'tank' ? v.kick * 0.09 : 0), 0, v.roll + v.lean * 0.25);
  m.body.position.y = v.bounce + (chop && !v.ground ? Math.sin(now * 2.3) * 0.08 : 0);
  m.body.scale.set(K.size * (1 - v.bounce * 0.25), K.size * (1 + v.bounce * 0.4), K.size * (1 - v.bounce * 0.25));
  if (v.driver) {
    v.seatYaw = faced(v) ? v.yaw : undefined;
  }

  v.flash = Math.max(0, v.flash - dt * 8);
  const low = v.hp < v.maxHp * 0.25 ? 0.18 + 0.18 * Math.sin(now * 14) : 0;
  const u = m.mat.userData.u;
  u.uF.value = Math.max(v.flash * 0.8, low);
  u.uC.value.set(v.flash > low ? '#ffffff' : '#ff3a20');
  if (m.wheels) {
    v.spin += (run * dt) / 0.85;
    for (const w of m.wheels) {
      w.w.rotation.x = v.spin % TAU;
      w.hub.rotation.y = w.front ? -v.steer * 0.45 : 0;
      w.hub.position.y = w.y - v.bounce * 0.7;
    }
  }
  if (m.legs) {
    stride(v, dt, sp);
  } else if (dt && !W.drive && v.boosting && !v.wasBoost && (v.kind == 'buggy' || v.kind == 'boat')) {
    sound('jet', v, v.driver, v.driver == G.me ? 0.8 : 1.1);
    if (v.driver == G.me) {
      G.fx?.punch?.(0.5);
      G.input?.rumble?.(0.5, 120);
    }
  }
  v.wasBoost = v.boosting;
  if (m.motor) {
    m.motor.rotation.y = v.steer * 0.5;
  }
  if (m.gun) {
    m.gun.rotation.set(-v.aimPitch - v.tilt, turnTo(v.yaw, v.aimYaw), 0);
    const firing = !!P(v.driver)?.firing;
    v.roll0 = ease(v.roll0, firing ? 30 : 0, 6, dt);
    if (m.gun.spin) {
      m.gun.spin.rotation.z += v.roll0 * dt;
    }
  }
  if (m.turret) {
    const back = v.kick * 0.35,
      y = turnTo(v.yaw, v.aimYaw);
    m.turret.rotation.set(-clamp(v.aimPitch, -0.14, 0.32), y, 0);
    m.turret.position.set(-Math.sin(y) * back, 1.7, -0.2 - Math.cos(y) * back);
  }
  if (m.rotor) {
    const idle = v.ground ? 0 : 15;
    v.spin = ease(v.spin, v.driver ? 26 : idle, v.driver ? 2 : 0.8, dt);
    m.rotor.rotation.y += v.spin * dt;
    m.tail.rotation.x += v.spin * 1.3 * dt;
  }
  // smoke when it is hurt, fire when it is nearly gone
  const bad = 1 - v.hp / v.maxHp;
  if (dt && bad > 0.5 && (v.sootT = (v.sootT || 0) - dt) < 0) {
    v.sootT = lerp(0.22, 0.06, (bad - 0.5) * 2);
    a1.set(rr(-0.4, 0.4), 2 * K.size, chop ? -0.6 : rr(-0.5, 0.8))
      .applyQuaternion(m.g.quaternion)
      .add(v.p);
    G.fx?.smoke?.({
      p: a1.clone(),
      v: V(rr(-0.5, 0.5), rr(2, 4), rr(-0.5, 0.5)),
      s: rr(0.35, 0.7),
      life: rr(0.7, 1.2),
      drag: 1,
      c: bad > 0.75 ? '#6d6478' : '#b9aebc',
      c2: '#3a2d44',
      op: 0.85,
    });
    if (bad > 0.75) {
      G.fx?.puff?.({ p: a1.clone(), v: V(0, 3, 0), s: rr(0.3, 0.55), heat: 1.5, life: 0.3 });
    }
  }
}
// legs and fists of the mech, the same for everybody
function stride(v, dt, sp) {
  const m = v.m,
    amp = v.ground ? Math.min(1, sp / 6) : 0,
    was = v.walk || 0,
    walk = (v.walk = was + Math.min(sp, 14) * dt * 0.85);
  m.legs.forEach((o, i) => {
    const a = walk + i * PI;
    o.rotation.x = v.ground ? -Math.sin(a) * 0.55 * amp : -0.45;
    o.position.y = 2.7 + Math.max(0, Math.cos(a)) * 0.45 * amp;
  });
  m.body.position.y += Math.abs(Math.sin(walk)) * 0.25 * amp;
  // what is heard of a jump, a dash and a landing, worked out on every page
  if (dt) {
    const air = !v.ground,
      dash = v.boosting && v.ground && sp > 28;
    if (air) {
      v.fallV = Math.min(v.fallV || 0, v.v.y);
    } else {
      if (v.wasAir && v.fallV < -9) {
        sound('mechdrop_step', v, v.driver, v.driver == G.me ? 0.9 : 1.4, 0.7);
        dust(v, 14);
      }
      v.fallV = 0;
    }
    if (air && !v.wasAir && v.v.y > 8 && !(v.padT > now)) {
      play('jump', v.p, 1, 0.5);
    }
    if (dash && !v.wasDash) {
      sound('mechdrop_dash', v, v.driver, v.driver == G.me ? 0.8 : 1.2);
    }
    v.wasAir = air;
    v.wasDash = dash;
  }
  const roar = (v.roarT || 0) - now;
  if (amp > 0.4 && Math.floor(walk / PI) != Math.floor(was / PI)) {
    sound('mechdrop_step', v, v.driver, v.driver == G.me ? 0.5 : 0.8);
    dust(v, 3);
    const far = G.cam.position.distanceTo(v.p);
    if (far < 20) {
      G.fx?.shake?.(0.12 * (1 - far / 20));
    }
  }
  // one fist after the other, as long as the pilot holds the trigger
  const before = v.swing || 0;
  v.swing = P(v.driver)?.firing ? before + dt / 0.42 : 0;
  if (v.swing && (!before || Math.floor(before) != Math.floor(v.swing))) {
    sound('mechdrop_punch', v, v.driver, v.driver == G.me ? 0.8 : 1);
  }
  m.arms.forEach((o, i) => {
    const n = Math.floor(v.swing) % 4,
      t = v.swing % 1,
      mineNow = v.swing && (n == 3 || n % 2 == i);
    // straight out and longer than it should be, then back with a wobble
    const reach = t < 0.3 ? t / 0.3 : Math.max(0, 1 - (t - 0.3) / 0.6),
      out = mineNow ? reach : 0;
    // it has just got all the way out
    if (dt && mineNow && t >= 0.3 && (before % 1 < 0.3 || Math.floor(before) != Math.floor(v.swing))) {
      smack(v, i, n == 3);
    }
    o.rotation.x = mineNow ? -1.65 * Math.min(1, out * 1.6) : Math.sin(walk + i * PI) * 0.35 * amp;
    o.rotation.z = 0;
    o.scale.y = 1 + out * (n == 3 ? 1.1 : 0.85);
    if (mineNow && n != 3) {
      m.body.rotation.y += (i ? -1 : 1) * out * 0.45;
    }
    if (roar > 0) {
      o.rotation.x = -1.25 + Math.sin(now * 26 + i * PI) * 0.45;
      o.rotation.z = (i ? 1 : -1) * -0.75;
    } else if (!v.ground || v.dashT > 0) {
      o.rotation.x = mineNow ? o.rotation.x : 0.9;
      o.rotation.z = (i ? 1 : -1) * 0.5;
    }
  });
  if (v.dashT > 0 || (v.boosting && v.ground)) {
    m.body.rotation.x += 0.42;
  }
  // fire out of the back and the feet
  if (v.boosting && dt) {
    for (let i = 0; i < 4; i++) {
      const s = i % 2 ? 1 : -1,
        back = i < 2;
      a1.set(s * (back ? 0.9 : 0.95), back ? 4.4 : 0.5, back ? -1.7 : 0)
        .applyQuaternion(m.g.quaternion)
        .add(v.p);
      ahead(v.yaw, a2);
      G.fx?.puff?.({
        p: a1.clone(),
        v: V(-a2.x * (back ? 12 : 2) + rr(-2, 2), back ? rr(-5, -1) : rr(-16, -9), -a2.z * (back ? 12 : 2) + rr(-2, 2)),
        s: rr(0.5, 0.95),
        heat: 1.9,
        c: '#ffb01f',
        c2: '#ff5a1f',
        life: rr(0.18, 0.34),
        drag: 2,
      });
    }
  }
}
// the rider moves with the seat on every client
function ride(v) {
  const p = v.driver && P(v.driver);
  if (!p) {
    return;
  }
  const s = v.K.seat;
  a1.set(s[0], s[1] + v.bounce, s[2]);
  if (v.kind == 'tank') {
    a1.applyAxisAngle(a2.set(0, 1, 0), turnTo(v.yaw, v.aimYaw));
  } // stands in the hatch
  p.p.copy(a1.applyQuaternion(q1.setFromEuler(e1.set(-v.tilt, v.yaw + PI, 0)))).add(v.p);
  if (!G.mine(p)) {
    return;
  }
  p.v.copy(v.v);
  p.ground = p.jet = false;
  p.grab = null;
  p.move = 'ride';
  p.steer = v.steer;
}
// how high the engine sounds at this speed
function engineTone(v, sp: number) {
  if (v.kind == 'chopper') {
    return 1 + v.v.y * 0.012 + sp * 0.004;
  }
  return v.kind == 'tank' ? 0.8 + sp * 0.05 : 0.75 + sp * 0.032;
}
function noise(v, p, dt) {
  if (!p || (v.sndT -= dt) > 0) {
    remoteFire(v, p, dt);
    return;
  }
  const sp = v.v.length(),
    d = G.cam.position.distanceTo(v.p);
  v.sndT = Math.max(v.sndT + 0.1, 0.05);
  if (d < 55) {
    const pitch = engineTone(v, sp);
    sound('ride_' + v.kind, v, v.driver, v.driver == G.me ? 0.34 : 1.3, pitch + (v.boosting ? 0.3 : 0));
  }
  remoteFire(v, p, dt);
}
// guns of other people are drawn from their firing flag, no messages needed
function remoteFire(v, p, dt) {
  const mg = MG[v.kind];
  if (!p || !mg || G.mine(p) || !p.firing) {
    return;
  }
  if ((v.gunT -= dt) > 0) {
    return;
  }
  v.gunT = mg[0];
  bullet(v, p, 0, false);
}

// ---------- chase camera ----------
const cam = { on: false, d: 8, far: 9, h: 5, lift: 0, hold: 0, quiet: 0, fov: 0, p: V(), inT: 0 };
const RAD = PI / 180;
// in a block. The world calls everything outside the map solid too, but the camera may go there
const buried = (q) => Math.abs(q.x) < (W.map?.bx ?? 36) && Math.abs(q.z) < (W.map?.bz ?? 36) && W.solid(q.x, q.y, q.z);
function chase(v, p, raw) {
  const C = G.cam,
    I = G.input,
    K = v.K,
    M = calm.matches ? 0 : 1,
    sp = Math.hypot(v.v.x, v.v.z);
  if (!cam.on) {
    cam.on = true;
    cam.d = 3;
    cam.h = K.cam[1];
    cam.lift = cam.hold = cam.inT = 0;
    cam.p.copy(v.p);
    cam.quiet = 0;
    cam.fov = 0;
  }
  // the view swings back behind the buggy when the mouse rests
  const moved = Math.abs(I?.lookX || 0) + Math.abs(I?.lookY || 0) > 0.0005;
  cam.quiet = moved || (I?.fire && !W.drive) ? 0 : cam.quiet + raw;
  // on a race track the view swings back sooner and faster, and nothing of the road pushes it in
  const racing = !!W.drive;
  if (faced(v) && cam.quiet > (racing ? 0.25 : 0.6) && sp > 4) {
    const run = v.v.x * -Math.sin(v.yaw) + v.v.z * -Math.cos(v.yaw);
    if (run > 2) {
      p.yaw += turnTo(p.yaw, v.yaw) * (1 - Math.exp(-(racing ? 6 : 3.2) * raw));
      p.pitch = ease(p.pitch, -0.17, 1.5, raw);
    }
  }
  p.pitch = clamp(p.pitch, -1.25, v.kind == 'chopper' ? 0.6 : 0.75);
  // follow closely sideways, softly up and down so bumps do not shake the picture
  cam.p.x = v.p.x;
  cam.p.z = v.p.z;
  cam.p.y = Math.abs(cam.p.y - v.p.y) > 5 ? v.p.y : ease(cam.p.y, v.p.y, 10, raw);
  const c = Math.cos(p.pitch);
  aim.set(-Math.sin(p.yaw) * c, Math.sin(p.pitch), -Math.cos(p.yaw) * c);
  // everything that shortens the view does it quickly but never in one frame, and it comes back slowly
  const want = K.cam[0] + sp * 0.05,
    top = W.ray(a1.copy(v.p).setY(v.p.y + 1.8), a2.set(0, 1, 0), K.cam[1]);
  const high = top && top.kind != 'bound' ? Math.min(K.cam[1], 1.8 + Math.max(0, top.t - 0.4)) : K.cam[1];
  cam.h = ease(cam.h, high, high < cam.h ? 14 : 4, raw);
  camAt.copy(cam.p).setY(cam.p.y + cam.h);
  const hit = W.ray(camAt, a2.copy(aim).negate(), want + 0.5),
    far = hit && hit.kind != 'bound' ? Math.max(1.2, hit.t - 0.5) : want; // the map edge does not stop the camera
  cam.hold = far < want ? 0.25 : Math.max(0, cam.hold - raw);
  if (far < cam.d) {
    cam.d = Math.max(ease(cam.d, far, 20, raw), cam.d - 65 * raw);
  } else if (!cam.hold || far < want) {
    cam.d = ease(cam.d, far, 3.5, raw);
  }
  cam.far = cam.d + 0.5; // my aim starts in front of the vehicle, not behind it
  C.position.copy(camAt).addScaledVector(aim, -cam.d);
  // the eased view may cut through a block for a moment (its faces do not show from inside), but it never stays there
  cam.inT = buried(C.position) ? cam.inT + raw : 0;
  for (let n = 110 * raw; n > 0 && cam.inT > 0.04 && cam.d > 0.5 && buried(C.position); n -= 0.25) {
    const d = Math.min(n, 0.25);
    cam.d -= d;
    C.position.addScaledVector(aim, d);
  }
  // over the ground, and over the beach and the sea outside the edge
  const lx = C.position.x,
    lz = C.position.z,
    ly = C.position.y + 0.5,
    low = Math.max(W.float(lx, lz, ly), W.float(lx + v.v.x * 0.12, lz + v.v.z * 0.12, ly)) + 0.35,
    lift = Math.max(0, low - C.position.y);
  cam.lift = lift > cam.lift ? Math.max(ease(cam.lift, lift, 20, raw), lift - 0.24) : ease(cam.lift, lift, 6, raw);
  C.position.y += cam.lift;
  C.rotation.set(p.pitch, p.yaw, v.kind == 'chopper' ? -v.roll * 0.25 * M : 0, 'YXZ');
  cam.fov = ease(cam.fov, (clamp((sp - 12) / 24, 0, 1) * 12 + (v.boosting ? 6 : 0)) * M, 5, raw);
  const set = clamp(G.save.data.set.fov || 85, 50, 120);
  let f = (2 * Math.atan(Math.tan((set * RAD) / 2) * 0.75)) / RAD;
  if (C.aspect < 1) {
    f = Math.min(92, f / Math.sqrt(C.aspect));
  }
  f = Math.min(f + cam.fov, 110);
  if (Math.abs(f - C.fov) > 0.01) {
    C.fov = f;
    C.updateProjectionMatrix();
  }
  G.fx?.camera?.(C);
}
