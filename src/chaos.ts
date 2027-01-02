import * as THREE from 'three';
import { V, arr, clamp, rng, PAL, WEAPONS, big } from './core.ts';
import { toon, inkMat } from './toon.ts';
import { paint, KING_HP } from './rules.ts';
import { LONG } from './options.ts';
import { thing } from './world/build.ts';

// Something silly every 45 seconds. The host picks the order from a seed and sends three events:
// chaos (warning), chaosgo (start), chaosend. Everything inside an event comes from its seed,
// so every client shows the same pianos. Each client hurts only the players it owns.

let G, C;
const WARN = 5,
  SLOTS = [45, 90, 135, 180, 225],
  NUKE_AT = 255;
const MAIN = ['minigun', 'piano', 'moon', 'king', 'lava', 'flip', 'duck'],
  EXTRA = ['banana', 'meteor', 'disco', 'ice', 'tiny', 'swap', 'hiccup', 'sneeze'];
const FLIP_UP = 7,
  FLIP_HIGH = 17;
const SNEEZES = [2.5, 6.5, 10.5];
const COLS = [PAL.pink, PAL.yel, PAL.cyan, PAL.purple, PAL.green, PAL.orange];
const NUKE_R = 24;

const num = (x, d = 0) => (typeof x === 'number' && isFinite(x) ? x : d);
const fromHost = (from) => from === G.me || G.net?.hostId == null || from === G.net.hostId;
const edge = (k, gap = 0) => (G.world?.bounds?.[k] || 33) - gap;
const topAt = (x, z) => (G.world?.ground ? G.world.ground(x, z, 200) : 0);
const ui = (t, sub?) => G.ui?.banner?.(t, sub);
const sound = (n, p?, pitch?) => G.audio?.play?.(n, p ? { p, pitch } : { own: 1, pitch });
// throw a monke up, off the ground at once or its own legs would cancel it
const hop = (p, v) => {
  p.v.y = Math.max(p.v.y, v);
  p.ground = false;
};
const each = (f) => {
  for (const p of G.players.values()) {
    if (G.mine(p) && p.alive && !p.dummy) {
      f(p);
    }
  }
};

// ---------- shared pools, built once ----------
const M4 = new THREE.Matrix4(),
  Q = new THREE.Quaternion(),
  E = new THREE.Euler(),
  S = V(),
  T = V(),
  COL = new THREE.Color();
let marks,
  rings,
  pianos = [],
  rocks = [],
  cubes,
  tiles,
  nanas,
  nanaInk,
  bomb,
  ring;

function put(mesh, i, x, y, z, s, rx = 0, ry = 0, rz = 0) {
  mesh.setMatrixAt(
    i,
    M4.compose(T.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz)), typeof s === 'number' ? S.setScalar(s) : s),
  );
}
function instanced(geo, mat, n) {
  const m = new THREE.InstancedMesh(geo, mat, n);
  m.frustumCulled = false;
  m.visible = false;
  m.count = n;
  G.scene.add(m);
  return m;
}
const flat = (o = {}) =>
  new THREE.MeshBasicMaterial({
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -4,
    ...o,
  });

// landing marker: a filled disc, and two white rings
function bands(list) {
  const pos = [];
  for (const [a, b, y] of list) {
    for (let i = 0; i < 40; i++) {
      const p = (i / 40) * Math.PI * 2,
        q = ((i + 1) / 40) * Math.PI * 2;
      const at = (r, t) => pos.push(Math.cos(t) * r, y, Math.sin(t) * r);
      at(a, p);
      at(b, q);
      at(b, p);
      at(a, p);
      at(a, q);
      at(b, q);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  return g;
}
function buildMeshes() {
  marks = instanced(bands([[0, 0.95, 0]]), flat({ opacity: 0.55, side: THREE.DoubleSide }), 24);
  rings = instanced(
    bands([
      [0.55, 0.62, 0.02],
      [0.93, 1, 0.02],
    ]),
    flat({ opacity: 0.9, side: THREE.DoubleSide }),
    24,
  );
  rings.instanceMatrix = marks.instanceMatrix;
  for (let i = 0; i < 24; i++) {
    marks.setColorAt(i, COL.set('#fff'));
  }
  // the shapes may still be on their way here, they fill up in place
  if (G.assets?.geo.piano) {
    for (let i = 0; i < 8; i++) {
      pianos.push(hide(G.assets.mesh('piano')));
    }
  }
  const ico = new THREE.IcosahedronGeometry(1.25, 1),
    a = ico.attributes.position,
    r = rng(9),
    seen = new Map();
  for (let i = 0; i < a.count; i++) {
    const k = [a.getX(i), a.getY(i), a.getZ(i)].map((x) => x.toFixed(2)).join();
    if (!seen.has(k)) {
      seen.set(k, 0.82 + r() * 0.34);
    }
    const s = seen.get(k);
    a.setXYZ(i, a.getX(i) * s, a.getY(i) * s, a.getZ(i) * s);
  }
  ico.computeVertexNormals();
  const rock = paint([[ico, '#6b4a5e']]),
    rockMat = toon(),
    rockInk = inkMat(0.08);
  for (let i = 0; i < 6; i++) {
    const m = new THREE.Mesh(rock.geo, rockMat);
    m.castShadow = true;
    m.add(new THREE.Mesh(rock.ink, rockInk));
    rocks.push(hide(m));
  }
  const cube = paint([[new THREE.BoxGeometry(1, 1, 1), '#ffffff']]).geo;
  cubes = instanced(cube, toon(), 90);
  const rc = rng(4),
    pal = [PAL.pink, PAL.orange, PAL.purple, PAL.cream, PAL.yel];
  for (let i = 0; i < 90; i++) {
    cubes.setColorAt(i, COL.set(pal[(rc() * pal.length) | 0]));
  }
  cubes.castShadow = true;
  tiles = instanced(new THREE.PlaneGeometry(5.6, 5.6).rotateX(-Math.PI / 2), flat({ opacity: 0.6 }), 144);
  for (let i = 0; i < 144; i++) {
    tiles.setColorAt(i, COL.set('#fff'));
  }
  if (G.assets?.geo.banana) {
    nanas = instanced(G.assets.geo.banana, toon(), 30);
    nanaInk = instanced(G.assets.ink.banana, inkMat(0.03), 30);
  }
  // the banana bomb, nose down
  const fat = new THREE.SphereGeometry(1, 20, 14).scale(1, 1.45, 1),
    parts: any[][] = [[fat, PAL.yel]];
  parts.push([new THREE.CylinderGeometry(1, 1, 0.34, 20), PAL.ink, 0, 0.12, 0]);
  parts.push([new THREE.CylinderGeometry(0.62, 0.5, 0.8, 14), PAL.pink, 0, 1.6, 0]);
  parts.push([new THREE.ConeGeometry(0.3, 0.4, 10).rotateX(Math.PI), PAL.ink, 0, -1.5, 0]);
  for (let i = 0; i < 4; i++) {
    parts.push([
      new THREE.BoxGeometry(0.9, 1, 0.16).translate(0.75, 0, 0).rotateY((i * Math.PI) / 2),
      PAL.pink,
      0,
      1.9,
      0,
    ]);
  }
  const shell = paint(parts);
  bomb = new THREE.Mesh(shell.geo, toon());
  bomb.add(new THREE.Mesh(shell.ink, inkMat(0.05)));
  bomb.scale.setScalar(3);
  G.scene.add(hide(bomb));
  ring = hide(
    new THREE.Mesh(
      new THREE.RingGeometry(0.965, 1, 72).rotateX(-Math.PI / 2),
      flat({ color: PAL.pink, opacity: 0.85, side: THREE.DoubleSide }),
    ),
  );
}
function hide(m) {
  m.visible = false;
  G.scene.add(m);
  return m;
}

// ---------- things that fall from the sky ----------
// Each item: t when it lands, x z where. A marker grows on the ground first, so you can step away.
const FALL = 1.5,
  MARK = 2.1;
function planFall(a, n, from, to, far?) {
  const r = rng(a.s),
    hx = edge('x', 3),
    hz = edge('z', 3);
  a.items = [];
  for (let i = 0; i < n; i++) {
    a.items.push({
      t: from + ((to - from) * i) / (n - 1),
      x: (r() * 2 - 1) * hx,
      z: (r() * 2 - 1) * hz,
      rx: r() * 6,
      ry: r() * 6,
      dx: far ? (r() - 0.5) * 30 : 0,
      seed: (r() * 1e9) | 0,
    });
  }
}
function tickFall(a, pool, o) {
  let m = 0,
    n = 0;
  for (const it of a.items) {
    const left = it.t - a.t;
    if (it.done || left > MARK) {
      continue;
    }
    if (left <= 0) {
      it.done = true;
      // joined late: this one landed before we came
      if (left < -0.6) {
        continue;
      }
      land(it, o);
      continue;
    }
    it.y = topAt(it.x, it.z);
    if (m < marks.count) {
      const k = clamp(1 - (left - 0.4) / (MARK - 0.4), 0.15, 1);
      put(marks, m, it.x, it.y + 0.08, it.z, o.r * k);
      marks.setColorAt(m++, COL.set(o.mark));
    }
    if (left > FALL || !pool[n]) {
      continue;
    }
    const p = pool[n++],
      k = left / FALL;
    p.visible = true;
    p.scale.setScalar(o.size);
    p.position.set(it.x + it.dx * k, it.y + 1 + k * 46, it.z + it.dx * 0.6 * k);
    p.rotation.set(it.rx + a.t * 2.2, it.ry, a.t * 1.4);
    o.trail?.(p.position, T.set(-it.dx, -46, -it.dx * 0.6).divideScalar(FALL));
  }
  for (let i = m; i < marks.count; i++) {
    put(marks, i, 0, -99, 0, 0.001);
  }
  for (; n < pool.length; n++) {
    pool[n].visible = false;
  }
  marks.visible = rings.visible = m > 0;
  marks.instanceMatrix.needsUpdate = marks.instanceColor.needsUpdate = true;
}
function land(it, o) {
  const p = V(it.x, topAt(it.x, it.z) + 0.6, it.z);
  G.local('boom', { p: arr(p), r: o.blast, w: o.w, by: null, s: it.seed });
  hurtNear(p, o.r, o.dmg, o.w);
  hurtCars((v) => o.dmg * (1 - Math.max(0, v.p.distanceTo(p) - v.r) / o.r));
}
// the host knocks dents in vehicles
function hurtCars(f) {
  if (G.isHost) {
    for (const v of [...(G.vehicles?.list || [])]) {
      if (!v.dead) {
        G.vehicles.hurt(v, f(v), {});
      }
    }
  }
}
function hurtNear(p, r, dmg, w) {
  each((q) => {
    const c = V(q.p.x, q.p.y + q.h * q.scale * 0.5, q.p.z),
      l = Math.max(0, c.distanceTo(p) - q.r * q.scale);
    if (l > r) {
      return;
    }
    const dir = c.sub(p);
    dir.y = Math.max(dir.y, 0.8);
    G.rules?.hit(q, dmg * (1 - (0.6 * l) / r), { w, dir: dir.normalize(), knock: 14 });
  });
}
function endFall(pool) {
  marks.visible = rings.visible = false;
  for (const p of pool) {
    p.visible = false;
  }
}

// ---------- the giant duck ----------
// Its way follows from the seed: in from one side, three things to sit on, out on the other.
const STRIDE = 3.4,
  SIT = 2.2,
  DUCK_SIZE = 1.25;
let duck = null;
function buildDuck() {
  const group = new THREE.Group(),
    top = new THREE.Group(),
    body = thing('extra_duck');
  body.position.y = 1.15;
  body.scale.setScalar(5.8);
  top.add(body);
  const feet = [-1.15, 1.15].map((x) => {
    const f = new THREE.Group(),
      q = thing('extra_duck_foot');
    q.position.z = -0.1;
    q.scale.setScalar(5.8);
    f.add(q);
    f.position.x = x;
    return f;
  });
  group.add(top, ...feet);
  group.scale.setScalar(DUCK_SIZE);
  duck = { group: hide(group), top, feet };
}
function planDuck(a) {
  const r = rng(a.s),
    hx = edge('x', 5),
    hz = edge('z', 5),
    side = r() < 0.5 ? 1 : -1;
  a.path = [{ x: -side * hx, z: (r() * 2 - 1) * hz }];
  // of a few places, the one that stands highest: something to sit on
  for (let i = 0; i < 3; i++) {
    let best = null,
      high = -1e9;
    for (let n = 0; n < 7; n++) {
      const x = (r() * 2 - 1) * hx,
        z = (r() * 2 - 1) * hz,
        y = topAt(x, z);
      if (Number.isFinite(y) && y > high) {
        high = y;
        best = { x, z };
      }
    }
    a.path.push(best || { x: 0, z: 0 });
  }
  a.path.push({ x: side * hx, z: (r() * 2 - 1) * hz });
  a.sat = [];
  // joined late: what it sat on before we came is done with
  for (let i = 0; i < 3; i++) {
    if (a.t > (i + 1) * STRIDE + i * SIT + 0.5) {
      a.sat[i] = true;
    }
  }
  a.y = null;
  a.step = 0;
}
function quack(p, pitch = 0.55) {
  sound('duck_quack', p, pitch);
}
function squash(a, i, p) {
  a.sat[i] = true;
  G.local('boom', { p: arr(p), r: 4.5, w: 'duck', by: null, s: a.s + i });
  hurtNear(p, 5.5, 80, 'duck');
  hurtCars((v) => 200 * (1 - Math.max(0, v.p.distanceTo(p) - v.r) / 5.5));
  G.fx?.shake?.(0.45);
  quack(p);
}
function walkDuck(a, dt) {
  const leg = STRIDE + SIT,
    i = Math.min(3, (a.t / leg) | 0),
    t = a.t - i * leg,
    walk = t < STRIDE || i == 3;
  const from = a.path[i],
    to = a.path[i + 1],
    k = walk ? clamp(t / STRIDE, 0, 1) : 1,
    x = from.x + (to.x - from.x) * k,
    z = from.z + (to.z - from.z) * k;
  let ground = topAt(x, z);
  if (!Number.isFinite(ground)) {
    ground = 0;
  }
  a.y = a.y == null ? ground : a.y + (ground - a.y) * Math.min(1, dt * 7);
  const { group, top, feet } = duck,
    step = a.t * 8,
    sit = walk ? 0 : Math.min(1, (t - STRIDE) / 0.3, (leg - t) / 0.3);
  group.visible = true;
  group.position.set(x, a.y, z);
  group.rotation.y = Math.atan2(to.x - from.x, to.z - from.z);
  group.scale.setScalar(DUCK_SIZE * Math.max(0.01, Math.min(1, a.t / 0.6, (EV.duck.dur - a.t) / 0.6)));
  top.position.y = walk ? Math.abs(Math.sin(step)) * 0.45 : -1.25 * sit;
  top.rotation.z = walk ? Math.sin(step) * 0.11 : 0;
  top.scale.set(1 + 0.14 * sit, 1 - 0.14 * sit + (walk ? 0 : Math.sin(a.t * 14) * 0.02), 1 + 0.1 * sit);
  feet.forEach((f, n) => {
    f.position.y = walk ? Math.max(0, Math.sin(step + n * Math.PI)) * 0.9 : 0;
    f.position.z = walk ? Math.cos(step + n * Math.PI) * 0.7 : sit * 1.2;
  });
  if (walk) {
    const n = (step / Math.PI) | 0;
    if (n != a.step) {
      a.step = n;
      sound('giant_step', group.position, 0.7);
      if (G.cam.position.distanceToSquared(group.position) < 500) {
        G.fx?.shake?.(0.1);
      }
    }
    return;
  }
  // down it goes
  if (t - STRIDE > 0.2 && !a.sat[i]) {
    squash(a, i, V(x, ground + 0.6, z));
  }
}

// ---------- the events ----------
// go: start, tick: every frame, end: put everything back. end must be safe to call at any time.
const EV = {
  minigun: {
    n: 'Minigun minute',
    sub: 'Endless ammo',
    dur: 15,
    tick() {
      for (const p of G.players.values()) {
        if (!G.mine(p) || p.dummy) {
          continue;
        }
        // put in their hands once, as one more to choose from. Who wants another weapon may switch
        if (p.keepW) {
          continue;
        }
        p.keepW = { w: p.w, ammo: p.ammo?.minigun, extra: !p.load.includes('minigun') };
        if (p.keepW.extra) {
          p.load = [...p.load, 'minigun'];
        }
        setWeapon(p, 'minigun');
      }
    },
    end() {
      for (const p of G.players.values()) {
        if (!p.keepW) {
          continue;
        }
        const k = p.keepW;
        p.keepW = null;
        if (k.ammo === undefined) {
          delete p.ammo.minigun;
        } else {
          p.ammo.minigun = k.ammo;
        }
        if (k.extra) {
          p.load = p.load.filter((w) => w != 'minigun');
        }
        if (p.w == 'minigun') {
          setWeapon(p, WEAPONS[k.w]?.power && p.power != k.w ? p.load[0] : k.w);
        }
      }
    },
  },
  piano: {
    n: 'Piano rain',
    sub: 'Watch the shadows',
    dur: 13,
    go(a) {
      planFall(a, 34, MARK, 12);
    },
    tick(a) {
      tickFall(a, pianos, { w: 'piano', r: 4.2, blast: 3, dmg: 110, mark: '#3a2a55', size: 1.7 });
    },
    end() {
      endFall(pianos);
    },
  },
  moon: {
    n: 'Moon gravity',
    sub: 'Jump',
    dur: 15,
    go(a) {
      const r = rng(a.s),
        hx = edge('x'),
        hz = edge('z');
      a.cubes = Array.from({ length: cubes.count }, () => ({
        x: (r() * 2 - 1) * hx,
        z: (r() * 2 - 1) * hz,
        y: r() * 9,
        v: 0.5 + r() * 1.3,
        s: 0.35 + r() * 0.75,
        q: r() * 6,
        w: (r() - 0.5) * 2,
      }));
      cubes.visible = true;
      G.world?.mood?.('moon');
    },
    tick(a) {
      G.grav = 0.3 * G.air;
      const k = clamp(Math.min(a.t / 1.2, (this.dur - a.t) / 1.2), 0.001, 1);
      a.cubes.forEach((c, i) =>
        put(cubes, i, c.x, c.y + c.v * a.t + 0.5, c.z, c.s * k, c.q + c.w * a.t, c.q, c.w * a.t),
      );
      cubes.instanceMatrix.needsUpdate = true;
    },
    end() {
      G.grav = G.air;
      cubes.visible = false;
      G.world?.mood?.('day');
    },
  },
  king: {
    n: 'King Knuckle',
    sub: 'Last place gets big',
    dur: 20,
    go(a) {
      const p = G.players.get(a.id);
      if (!p) {
        return;
      }
      p.king = true;
      if (G.mine(p)) {
        G.vehicles?.exit?.(p);
      } // too big for a seat
      p.maxHp = KING_HP;
      if (p.alive && !a.late) {
        p.hp = KING_HP;
      }
      if (p.id == G.me) {
        ui('You are King Knuckle', 'Stomp them');
      } else {
        ui(p.name + ' is King Knuckle', 'Take them down');
      }
      sound('crown');
      a.walk = 0;
      a.last = p.p.clone();
    },
    tick(a) {
      const p = G.players.get(a.id);
      if (p?.alive && a.last) {
        stomp(a, p);
      }
      // taken down, or still standing at the end: ten bananas either way
      if (G.isHost && !a.paid && p && (p.alive ? a.t >= this.dur : a.was && a.by != null && a.by !== a.id)) {
        a.paid = true;
        G.rules?.addScore(p.alive ? p.id : a.by, 10, 'king', p.p);
      }
      if (p?.alive) {
        a.was = true;
      } else if (a.was && !a.fell) {
        a.fell = true;
        ui('King is down', a.by === G.me && a.id !== G.me ? 'You did it' : '');
        G.fx?.confetti?.(V(p.p.x, p.p.y + 3, p.p.z), 40);
        sound('crown');
      }
      // a splatted or missing king ends the event
      if (G.isHost && !a.over && a.t > 0.2 && (!p || (!p.alive && a.was))) {
        a.over = true;
        return true;
      }
    },
    end(a) {
      const king = G.players.get(a.id);
      if (king?.alive && a.t >= this.dur - 0.3) {
        ui(a.id === G.me ? 'You held on' : king.name + ' held on', 'King Knuckle');
      }
      for (const p of G.players.values()) {
        if (!p.king) {
          continue;
        }
        p.king = false;
        p.maxHp = 100;
        p.hp = Math.min(p.hp, 100);
      }
    },
  },
  lava: {
    n: 'Floor is lava',
    sub: 'Get off the street',
    dur: 20,
    // the world glows by itself when it hears the warning
    go() {
      G.world?.setFloor?.('lava');
    },
    tick(a, dt) {
      each((p) => {
        if (p.p.y > 0.5 || G.vehicles?.of?.(p.id)) {
          p.burnWait = Math.max(0, (p.burnWait || 0) - dt);
          return;
        }
        if ((p.burnWait = (p.burnWait || 0) - dt) > 0) {
          return;
        }
        p.burnWait = 0.55;
        if (G.time < p.safe) {
          return;
        }
        G.rules?.hit(p, 15, { w: 'lava' });
        if (!p.alive) {
          return;
        }
        // ouch: hop, with enough in the jetpack to get somewhere
        hop(p, 12);
        p.fuel = Math.max(p.fuel, 0.6);
        sound('flame_hit', p.p);
        G.fx?.puff?.({ p: p.p.clone(), s: 0.8 });
      });
    },
    end() {
      G.world?.setFloor?.(null);
      for (const p of G.players.values()) {
        p.burnWait = 0;
      }
    },
  },
  nuke: {
    n: 'The nuke',
    sub: 'Get far or behind a wall',
    dur: 7,
    warn(a) {
      a.beep = 99;
      G.world?.mood?.('nuke');
    },
    warnTick(a, left) {
      showRing(NUKE_R, a.t);
      const n = Math.ceil(left);
      if (n >= a.beep || n < 1) {
        return;
      }
      a.beep = n;
      ui('Nuke in ' + n, 'Get far or behind a wall');
      sound('countdown');
    },
    go(a) {
      const top = topAt(0, 0);
      a.p = V(0, Math.max(9, top + 3), 0);
      G.world?.mood?.('nuke');
      if (a.t < 1) {
        sound('whistle');
        ui('Take cover');
      }
    },
    tick(a, dt) {
      if (a.done) {
        return;
      }
      const left = 2.6 - a.t;
      if (left > 0) {
        showRing(NUKE_R, a.t);
        bomb.visible = true;
        bomb.position.set(0, a.p.y + left * 30, 0);
        bomb.rotation.y = a.t * 3;
        return;
      }
      a.done = true;
      bomb.visible = ring.visible = false;
      // joined late: the broken city comes with the world state
      if (left < -1) {
        return;
      }
      const open = [],
        cars = new Set();
      each((p) => {
        if (inOpen(p, a.p)) {
          open.push(p);
        }
      });
      for (const v of G.vehicles?.list || []) {
        if (inOpen({ p: v.p, h: 3, scale: 1 }, a.p)) {
          cars.add(v);
        }
      }
      G.world?.flatten?.(a.s);
      // from the street up, not from the roof of the tower, so everybody sees the cloud
      G.fx?.explode?.(V(0, 1, 0), 26, { nuke: 1 });
      G.fx?.ring?.(V(0, 0.3, 0), NUKE_R, 0.8, PAL.cream, true);
      G.slowmo(0.25, 1.2);
      for (const p of open) {
        const dir = V(p.p.x, 4, p.p.z).normalize();
        G.rules?.hit(p, 999, { w: 'nuke', dir, knock: 30 });
      }
      hurtCars((v) => (cars.has(v) ? 320 : 0));
    },
    end() {
      bomb.visible = ring.visible = false;
      G.world?.mood?.('day');
    },
  },
  banana: {
    n: 'Banana rain',
    sub: 'Grab them',
    dur: 20,
    go(a) {
      const r = rng(a.s),
        hx = edge('x', 3),
        hz = edge('z', 3);
      a.items = Array.from({ length: 30 }, (_, i) => {
        // not over the void or on the rails, where nobody can fetch it
        let x,
          z,
          n = 0;
        do {
          x = (r() * 2 - 1) * hx;
          z = (r() * 2 - 1) * hz;
        } while (++n < 12 && G.world?.hazard?.(x, topAt(x, z), z));
        return { t: 1 + i * 0.36, x, z, q: r() * 6 };
      });
      a.taken ||= [];
      if (nanas) {
        nanas.visible = nanaInk.visible = true;
      }
    },
    tick(a) {
      const taken = a.taken;
      for (let i = 0; i < a.items.length; i++) {
        const b = a.items[i],
          age = a.t - b.t;
        if (age < 0 || taken[i]) {
          if (nanas) {
            put(nanas, i, 0, -99, 0, 0.001);
            put(nanaInk, i, 0, -99, 0, 0.001);
          }
          continue;
        }
        const y = topAt(b.x, b.z) + 1 + Math.max(0, 1.6 - age) * 24;
        const k = Math.min(1, (this.dur - a.t) / 0.6);
        if (nanas) {
          put(nanas, i, b.x, y, b.z, 0.85 * Math.max(0.001, k), 0, b.q + a.t * 2.5, 0);
          nanaInk.setMatrixAt(i, M4);
        }
        if (!G.isHost) {
          continue;
        }
        for (const p of G.players.values()) {
          if (!p.alive || p.dummy || Math.hypot(p.p.x - b.x, p.p.z - b.z) > 1 + p.r * p.scale) {
            continue;
          }
          if (y < p.p.y - 1 || y > p.p.y + p.h * p.scale + 0.8) {
            continue;
          }
          taken[i] = true;
          if (G.mode == 'match') {
            G.rules?.addScore(p.id, 1, 'banana', V(b.x, y, b.z));
          } else {
            G.fx?.banana?.(V(b.x, y, b.z), 1, p.id);
            sound('coin');
          }
          break;
        }
      }
      if (nanas) {
        nanas.instanceMatrix.needsUpdate = nanaInk.instanceMatrix.needsUpdate = true;
      }
    },
    end() {
      if (nanas) {
        nanas.visible = nanaInk.visible = false;
      }
    },
  },
  meteor: {
    n: 'Meteor shower',
    sub: 'Keep moving',
    dur: 13,
    go(a) {
      planFall(a, 26, MARK, 12, true);
    },
    tick(a) {
      const trail = (p, v) => G.fx?.trail?.('meteor', p, v);
      tickFall(a, rocks, { w: 'meteor', r: 5.5, blast: 4.5, dmg: 120, mark: PAL.pink, size: 1, trail });
    },
    end() {
      endFall(rocks);
    },
  },
  disco: {
    n: 'Disco fever',
    sub: 'Hop to the beat',
    dur: 15,
    go(a) {
      a.beat = 0;
      a.last = 2;
      const w = Math.max(6, (Math.max(edge('x'), edge('z')) * 2 + 4) / 12);
      for (let i = 0; i < 144; i++) {
        put(tiles, i, ((i % 12) - 5.5) * w, 0.07, (((i / 12) | 0) - 5.5) * w, w / 6);
      }
      tiles.instanceMatrix.needsUpdate = true;
      tiles.visible = true;
      sound('disco');
    },
    tick(a) {
      // a new beat starts when the music wraps around
      const now = G.audio?.beat ?? (a.t / 0.5) % 1,
        fresh = now < a.last;
      a.last = now;
      if (G.audio) {
        G.audio.disco = 0.3;
      } // the band plays disco while this runs
      if (!fresh) {
        return;
      }
      const b = ++a.beat,
        r = rng(a.s + b);
      for (let i = 0; i < 144; i++) {
        tiles.setColorAt(i, COL.set(COLS[(r() * COLS.length) | 0]));
      }
      tiles.instanceColor.needsUpdate = true;
      if (b % 2) {
        each((p) => {
          if (p.ground && !G.vehicles?.of?.(p.id)) {
            hop(p, 5);
          }
        });
      }
    },
    end() {
      tiles.visible = false;
    },
  },
  ice: {
    n: 'Ice rink',
    sub: 'No brakes',
    dur: 18,
    go() {
      G.world?.ice?.(true);
      sound('ice');
    },
    end() {
      G.world?.ice?.(false);
    },
  },
  flip: {
    n: 'Gravity flip',
    sub: 'Up you go',
    dur: 11,
    go(a) {
      const r = rng(a.s),
        hx = edge('x'),
        hz = edge('z');
      a.cubes = Array.from({ length: cubes.count }, () => ({
        x: (r() * 2 - 1) * hx,
        z: (r() * 2 - 1) * hz,
        v: 3 + r() * 5,
        s: 0.3 + r() * 0.6,
        q: r() * 6,
      }));
      cubes.visible = true;
      G.world?.mood?.('moon');
      if (!a.late) {
        each((p) => {
          if (!G.vehicles?.of?.(p.id)) {
            hop(p, 9);
          }
        });
      }
      sound('jet', null, 0.5);
    },
    tick(a, dt) {
      const up = a.t < FLIP_UP;
      G.grav = (up ? 0.02 : 0.4) * G.air;
      each((p) => {
        if (G.vehicles?.of?.(p.id)) {
          return;
        }
        // down again, never fast enough to matter
        if (!up) {
          p.v.y = Math.max(p.v.y, -13);
          return;
        }
        if (p.ground) {
          hop(p, 6);
        }
        const want = clamp((FLIP_HIGH + Math.sin(a.t * 2 + p.r * 9) - p.p.y) * 2.2, -5, 12);
        p.v.y += (want - p.v.y) * Math.min(1, dt * 5);
      });
      if (!up && !a.down) {
        a.down = true;
        sound('fling', null, 0.6);
        ui('And down');
      }
      const k = clamp(Math.min(a.t, this.dur - a.t), 0.001, 1);
      a.cubes.forEach((c, i) =>
        put(
          cubes,
          i,
          c.x,
          0.5 + (up ? c.v * a.t : Math.max(0, c.v * FLIP_UP - (a.t - FLIP_UP) * c.v * 3)),
          c.z,
          c.s * k,
          c.q + a.t * 2,
          c.q,
          a.t,
        ),
      );
      cubes.instanceMatrix.needsUpdate = true;
    },
    end() {
      G.grav = G.air;
      cubes.visible = false;
      G.world?.mood?.('day');
    },
  },
  swap: {
    n: 'Weapon swap',
    sub: 'Not yours',
    dur: 18,
    go(a) {
      const l = [...G.players.values()].filter((p) => p.alive && !p.dummy).sort((a, b) => (a.id < b.id ? -1 : 1));
      if (l.length < 2) {
        return;
      }
      // everybody gets what somebody else was holding, the same number of places along for all
      const off = 1 + (Math.abs(Math.floor(a.s)) % (l.length - 1));
      const held = l.map((p) => (WEAPONS[p.w] && !WEAPONS[p.w].power ? p.w : p.load[0]));
      l.forEach((p, i) => {
        const k = held[(i + off) % l.length];
        if (!G.mine(p) || !k || !p.load.length) {
          return;
        }
        p.swapW = { w: p.w, load: p.load };
        G.assets?.want?.(k);
        p.load = [k];
        setWeapon(p, k);
        G.fx?.puff?.({ p: V(p.p.x, p.p.y + 2, p.p.z), s: 1, grow: 0.2, c: PAL.cyan, c2: PAL.purple });
      });
      sound('swap');
      sound('boomerang');
    },
    end() {
      for (const p of G.players.values()) {
        const k = p.swapW;
        if (!k) {
          continue;
        }
        p.swapW = null;
        p.load = k.load;
        setWeapon(p, k.load.includes(k.w) || p.power == k.w ? k.w : k.load[0]);
      }
    },
  },
  duck: {
    n: 'Giant duck',
    sub: 'It sits where it likes',
    dur: 20.5,
    warn() {
      if (!duck) {
        buildDuck();
      }
      quack(null, 0.45);
    },
    go(a) {
      if (!duck) {
        buildDuck();
      }
      planDuck(a);
      quack(null, 0.5);
    },
    tick(a, dt) {
      walkDuck(a, dt);
    },
    end() {
      if (duck) {
        duck.group.visible = false;
      }
    },
  },
  hiccup: {
    n: 'Hiccups',
    sub: 'Everybody has them',
    dur: 15,
    go(a) {
      a.beats = new Map();
      sound('pop', null, 1.6);
    },
    // each has their own beat from the seed, so every page hears the same
    tick(a) {
      for (const p of G.players.values()) {
        if (!p.alive || p.dummy) {
          continue;
        }
        let n = 0;
        for (const c of p.id) {
          n = (n * 31 + c.charCodeAt(0)) | 0;
        }
        const r = rng(a.s + n),
          gap = 1.2 + r() * 1.1,
          beat = ((a.t + r() * gap) / gap) | 0,
          was = a.beats.get(p.id);
        a.beats.set(p.id, beat);
        if (was === undefined || was === beat) {
          continue;
        }
        sound('pop', p.p, 1.7);
        if (p.id != G.me) {
          G.fx?.pop?.('Hic!', V(p.p.x, p.p.y + 4, p.p.z), 24, PAL.cyan);
        }
        if (!G.mine(p) || G.vehicles?.of?.(p.id)) {
          continue;
        }
        const way = Math.random() * Math.PI * 2;
        shove(p, V(Math.sin(way) * 7, 8, Math.cos(way) * 7));
        if (p.id == G.me) {
          G.fx?.shake?.(0.2);
        }
      }
    },
  },
  sneeze: {
    n: 'Big sneeze',
    sub: 'Hold on to something',
    dur: 13,
    go(a) {
      a.n = SNEEZES.filter((t) => t < a.t).length;
      a.told = a.n;
    },
    tick(a) {
      const at = SNEEZES[a.n];
      if (at === undefined) {
        return;
      }
      const way = rng(a.s + a.n)() * Math.PI * 2,
        dx = Math.sin(way),
        dz = Math.cos(way);
      if (a.told == a.n && a.t > at - 1.4) {
        a.told++;
        ui('Ah... ah...');
        sound('swell', null, 0.8);
      }
      if (a.t < at) {
        return;
      }
      a.n++;
      ui('CHOO');
      sound('boom', null, 1.7);
      sound('splash', null, 0.7);
      G.fx?.shake?.(0.6);
      for (let i = 0; i < 24; i++) {
        const x = (Math.random() * 2 - 1) * edge('x'),
          z = (Math.random() * 2 - 1) * edge('z'),
          y = topAt(x, z);
        G.fx?.puff?.({
          p: V(x, (Number.isFinite(y) ? y : 0) + 1 + Math.random() * 5, z),
          v: V(dx * 22, 2, dz * 22),
          s: 0.6 + Math.random(),
          grow: 0.6,
          c: '#eaffb0',
          c2: '#9fd04a',
        });
      }
      each((p) => {
        if (!G.vehicles?.of?.(p.id)) {
          shove(p, V(dx * 24, 10, dz * 24));
        }
      });
    },
  },
  // the size itself is set in rules, from G.chaos.active
  tiny: { n: 'Tiny monkes', sub: 'Small but angry', dur: 15 },
};
// every step of the King shakes the street and flattens who stands close. His own page does the harm
function stomp(a, p) {
  const moved = Math.hypot(p.p.x - a.last.x, p.p.z - a.last.z);
  a.last.copy(p.p);
  a.walk += Math.min(moved, 2);
  if (a.walk < 3.6 || !p.ground) {
    return;
  }
  a.walk = 0;
  sound('land', p.id === G.me ? null : p.p, 0.55);
  G.fx?.ring?.(V(p.p.x, p.p.y + 0.15, p.p.z), 4.5, 0.3, PAL.yel, true);
  const far = G.cam.position.distanceTo(p.p);
  if (far < 22) {
    G.fx?.shake?.(0.22 * (1 - far / 22));
  }
  if (!G.mine(p)) {
    return;
  }
  for (const q of G.targets?.() || []) {
    const dx = q.p.x - p.p.x,
      dz = q.p.z - p.p.z;
    if (q === p || !q.alive || Math.hypot(dx, dz) > 4.5 || Math.abs(q.p.y - p.p.y) > 3) {
      continue;
    }
    G.rules?.hit(q, 20, { by: p, w: 'slam', dir: V(dx, 0, dz).normalize().setY(0.9).normalize(), knock: 16 });
  }
}
// throws one of my own players, off the ground at once
function shove(p, v) {
  if (big(p)) {
    v = v.clone().multiplyScalar(0.25);
  }
  if (p.id == G.me && G.player?.knock) {
    G.player.knock(v);
  } else {
    p.v.add(v);
    p.ground = false;
  }
}
function setWeapon(p, k) {
  if (p.id == G.me && G.weapons?.select) {
    G.weapons.select(k);
  }
  p.w = k;
}
function showRing(r, t) {
  ring.visible = true;
  ring.position.set(0, 0.12, 0);
  ring.scale.setScalar(r * (1 - 0.03 * Math.abs(Math.sin(t * 5))));
}
// inside the ring with no building between you and the blast. The tower in the middle is no cover, it goes first
function inOpen(p, at) {
  if (Math.hypot(p.p.x, p.p.z) > NUKE_R) {
    return false;
  }
  const o = V(p.p.x, p.p.y + p.h * p.scale * 0.7, p.p.z),
    d = at.clone().sub(o),
    l = d.length();
  const h = G.world?.ray?.(o, d.normalize(), l);
  return !h || h.kind != 'block' || Math.hypot(o.x + d.x * h.t, o.z + d.z * h.t) < 8;
}

// ---------- order and timing ----------
function shuffle(a, r) {
  for (let i = a.length - 1; i > 0; i--) {
    const j = (r() * (i + 1)) | 0;
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
const fits = (k) => !G.world?.map?.without?.includes(k);
function plan(seed) {
  C.seed = seed;
  const r = rng(seed);
  const order = shuffle(
    [...shuffle(MAIN.filter(fits), r).slice(0, 3), ...shuffle(EXTRA.filter(fits), r).slice(0, 2)],
    r,
  );
  // a short match has them closer together, so the nuke still comes
  const fit = Math.min(1, LONG[G.goal] / LONG[150] || 1);
  C.order = order.map((k, i) => ({ k, n: EV[k].n, at: SLOTS[i] * fit }));
  C.order.push({ k: 'nuke', n: EV.nuke.n, at: fit < 1 ? LONG[G.goal] - 30 : NUKE_AT });
  // a long match has them twice
  if (G.goal > 150) {
    C.order.push(...C.order.map((o) => ({ ...o, at: o.at + 300 })));
  }
  C.slot = 0;
  C.told = false;
  C.next = C.order[0];
}
function stop() {
  const a = C.active,
    w = C.warn;
  C.active = C.warn = null;
  for (const e of [a, w]) {
    if (!e) {
      continue;
    }
    try {
      EV[e.k].end?.(e);
    } catch (err) {
      console.error('chaos end ' + e.k, err);
    }
  }
}
function advance(at) {
  while (C.slot < C.order.length && C.order[C.slot].at <= at + 0.01) {
    C.slot++;
  }
  C.next = C.order[C.slot] || null;
}
function lastPlace() {
  const l = G.rules?.ranks() || [],
    up = l.filter((p) => p.alive);
  return (up.length ? up : l).pop()?.id ?? null;
}
const playing = () => !['menu', 'duel', 'horror', 'zombie', 'den'].includes(G.mode) && G.phase == 'play';

function onWarn(d, from) {
  if (!fromHost(from) || !playing()) {
    return;
  }
  // "plan" only brings the seed, so every HUD knows what is next
  if (d.k != 'plan' && !Object.hasOwn(EV, d.k)) {
    return;
  }
  if (G.mode == 'match' && G.net?.opts.wild !== false && num(d.s) != C.seed) {
    plan(num(d.s));
    advance(G.time - 1);
  }
  if (d.k == 'plan') {
    return;
  }
  stop();
  const e = EV[d.k];
  C.warn = { k: d.k, n: e.n, at: num(d.at, G.time + WARN), s: num(d.s), t: 0 };
  e.warn?.(C.warn);
  sound('siren');
  if (d.k != 'nuke') {
    ui(e.n, e.sub);
  }
}
function onGo(d, from) {
  if (!Object.hasOwn(EV, d.k) || !fromHost(from) || !playing()) {
    return;
  }
  const keep = C.warn?.k == d.k;
  if (!keep || C.active) {
    stop();
  }
  C.warn = null;
  begin({ k: d.k, s: num(d.s), id: d.id ?? null, t: 0 });
  if (G.mode == 'match') {
    advance(G.time + 0.5);
  }
  sound('chaos');
}
function begin(a) {
  const e = EV[a.k];
  C.active = Object.assign(a, { n: e.n, end: G.time + e.dur - a.t });
  e.go?.(a);
}
function onEnd(d, from) {
  if (fromHost(from) && C.active?.k == d.k) {
    stop();
  }
}
// host: one banana of the rain, fetched for somebody
function grab(i, id) {
  const a = C.active;
  if (!G.isHost || a?.k != 'banana' || !a.items?.[i] || a.taken[i]) {
    return;
  }
  const b = a.items[i],
    at = V(b.x, topAt(b.x, b.z) + 1, b.z);
  a.taken[i] = true;
  if (G.mode == 'match') {
    G.rules?.addScore(id, 1, 'banana', at);
  } else {
    G.fx?.banana?.(at, 1, id);
    sound('coin');
  }
}
// practice: try any event now, with a short warning
function start(k) {
  if (!G.isHost || !playing() || !Object.hasOwn(EV, k)) {
    return;
  }
  G.send('chaos', { k, at: G.time + 3, s: G.mode == 'match' ? C.seed : (Math.random() * 1e9) | 0 });
}
function snapshot() {
  const a = C.active,
    w = C.warn;
  return {
    seed: C.seed,
    slot: C.slot,
    warn: w && { k: w.k, s: w.s, left: w.at - G.time },
    active: a && { k: a.k, s: a.s, t: a.t, id: a.id, taken: a.taken?.map((x) => !!x) },
  };
}
function restore(s) {
  if (!s || typeof s !== 'object' || G.isHost) {
    return;
  }
  stop();
  if (G.mode == 'match' && G.net?.opts.wild !== false) {
    plan(num(s.seed));
    C.slot = clamp(num(s.slot) | 0, 0, C.order.length);
    C.next = C.order[C.slot] || null;
  }
  if (!playing()) {
    return;
  }
  if (s.warn && Object.hasOwn(EV, s.warn.k)) {
    C.warn = { k: s.warn.k, n: EV[s.warn.k].n, s: num(s.warn.s), at: G.time + clamp(num(s.warn.left), 0, WARN), t: 0 };
    EV[s.warn.k].warn?.(C.warn);
  }
  const a = s.active;
  if (a && Object.hasOwn(EV, a.k)) {
    const taken = Array.isArray(a.taken) ? a.taken.slice(0, 30) : undefined;
    begin({ k: a.k, s: num(a.s), id: a.id ?? null, t: Math.max(0, num(a.t)), taken, late: true });
  }
}

// ---------- module ----------
export function init(g) {
  G = g;
  G.grav = G.air;
  C = G.chaos = {
    next: null,
    active: null,
    warn: null,
    pause: false,
    order: [],
    slot: 0,
    seed: 0,
    list: Object.keys(EV).map((k) => ({ k, n: EV[k].n })),
    start,
    stop,
    snapshot,
    restore,
    grab,
  };
  buildMeshes();
  G.on('chaos', onWarn);
  G.on('chaosgo', onGo);
  G.on('chaosend', onEnd);
  // the host gives a point for a banana, and its place tells everyone which one is gone
  G.on('score', (d) => {
    const a = C.active;
    if (a?.k != 'banana' || d.why != 'banana' || !Array.isArray(d.p)) {
      return;
    }
    const i = a.items.findIndex((b) => Math.abs(b.x - d.p[0]) < 0.02 && Math.abs(b.z - d.p[2]) < 0.02);
    if (i >= 0) {
      a.taken[i] = true;
    }
    const at = V(d.p[0], d.p[1], d.p[2]);
    G.fx?.banana?.(at, 1, d.id);
    sound('coin', d.id == G.me ? null : at);
  });
  G.on('over', () => {
    if (G.mode == 'match') {
      stop();
    }
  });
  // who took the King down
  G.on('die', (d) => {
    if (C.active?.k == 'king' && d.id == C.active.id) {
      C.active.by = d.by;
    }
  });
}
export function reset(g, mode) {
  stop();
  G.grav = G.air;
  C.pause = false;
  C.next = null;
  C.order = [];
  if (mode == 'match' && G.net?.opts.wild !== false) {
    plan(G.isHost ? (Math.random() * 1e9) | 0 : 0);
  }
}
export function update(g, dt) {
  if (!playing()) {
    if (C.active || C.warn) {
      stop();
    }
    return;
  }
  const w = C.warn,
    a = C.active;
  if (w) {
    w.t += dt;
    EV[w.k].warnTick?.(w, w.at - G.time);
    if (G.isHost && G.time >= w.at) {
      G.send('chaosgo', { k: w.k, s: w.s + Math.floor(w.at), id: w.k == 'king' ? lastPlace() : null });
    }
    // the host vanished and nobody took over in time
    else if (G.time > w.at + 4) {
      stop();
    }
    return;
  }
  if (a) {
    a.t += dt;
    const dur = EV[a.k].dur,
      done = EV[a.k].tick?.(a, dt);
    if (C.active !== a) {
      return;
    }
    if (G.isHost ? done || a.t >= dur : a.t > dur + 3) {
      if (G.isHost) {
        G.send('chaosend', { k: a.k });
      } else {
        stop();
      }
    }
    return;
  }
  if (!G.isHost || G.mode != 'match' || C.pause || !C.next) {
    return;
  }
  const wait = C.next.at - G.time;
  // tell the others early, their HUD shows what is next
  if (G.online && !C.told && G.time > 2 && wait > WARN + 3) {
    C.told = true;
    G.send('chaos', { k: 'plan', at: C.next.at, s: C.seed });
  }
  if (wait > WARN) {
    return;
  }
  G.send('chaos', { k: C.next.k, at: Math.max(C.next.at, G.time + 3), s: C.seed });
}
