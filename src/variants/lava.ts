// Endless climb: a race up a tower of moving discs while the lava comes. Made from the seed and moved by the clock, so every
// page sees the same. The discs are round posts of the map, so bodies and shots stop at them; a blown one comes back, a sunk
// one is gone. Everybody has one spare life a round: the lava throws you back up once. First to the flag, or the last one
// left, takes the round.
import * as THREE from 'three';
import { G, V, arr, rng, clamp, rr } from '../core.ts';
import { Batch, mats } from '../world/build.ts';
import { levelNow } from '../rules.ts';
import { icon } from '../icons.ts';
import { makeMark } from './mark.ts';

const ROUNDS = 3,
  CALM = 4,
  LONG = 110,
  PAUSE = 4.5,
  STEP = 2.2,
  RING = 6.6,
  DISC = 1.85,
  BACK = 9,
  FUSE = 0.8,
  LATE = 6,
  FAR = 11;
const num = (x) => typeof x === 'number' && isFinite(x);
const fromHost = (from) => from === G.me || G.net?.hostId == null || from === G.net.hostId;

let X = null,
  S = null,
  tower = null,
  hooked = false,
  E = null,
  sign = null;
const FLAG_AT = new THREE.Vector3();
const A = V(),
  B = V();
const fresh = () => ({
  round: 0,
  phase: 'wait',
  t0: 0,
  end: 0,
  extra: 0,
  sendT: 0,
  final: false,
  near: false,
  fxT: 0,
  beepT: 0,
  out: new Set(),
  used: new Set(),
  back: new Map(),
  wins: new Map(),
  best: new Map(),
});

// how high the lava stands. extra: seconds the host has hurried it along
const level = () => {
  if (!S?.round) {
    return -1;
  }
  const s = Math.max(0, (S.phase == 'end' ? S.end - PAUSE : G.time) - S.t0 - CALM) + S.extra;
  return -0.6 + 0.5 * s + 0.003 * s * s;
};

// ---------- the tower ----------
// the clearest place near the middle
function clearest() {
  let best = [0, 0],
    top = 1e9;
  const b = G.world.bounds;
  for (let x = -14; x <= 14; x += 7) {
    for (let z = -14; z <= 14; z += 7) {
      if (Math.abs(x) + RING + 3 > b.x || Math.abs(z) + RING + 3 > b.z) {
        continue;
      }
      let n = Math.hypot(x, z) * 0.6;
      for (let a = 0; a < 16; a++) {
        for (let y = 1; y < 36; y += 3) {
          if (G.world.solid(x + Math.cos(a * 0.393) * RING, y, z + Math.sin(a * 0.393) * RING)) {
            n++;
          }
        }
      }
      if (n < top) {
        top = n;
        best = [x, z];
      }
    }
  }
  return best;
}
function discMesh(r, c, spring) {
  const b = new Batch();
  b.cyl(c, r, r * 0.92, 0.34, 0, -0.17, 0, 0.07, 18);
  b.cyl('#fff6e6', r * 0.82, r * 0.82, 0.06, 0, 0.01, 0, 0, 18);
  b.cyl('#3b2b66', r * 0.6, r * 0.3, 0.34, 0, -0.5, 0, 0.05, 12);
  for (let i = 0; i < 6; i++) {
    b.box(
      '#ffcb1f',
      0.22,
      0.16,
      0.22,
      Math.cos(i * 1.047) * r * 0.93,
      -0.18,
      Math.sin(i * 1.047) * r * 0.93,
      0.03,
      -i * 1.047,
    );
  }
  if (spring) {
    b.thing('common_pad', 0, 0.03, 0, 0, 0.5);
  }
  return b.mesh(mats.decor, true);
}
// where a disc is at this moment. Sideways, in and out, or up and down: never far enough to get out of reach
function where(d, t, out) {
  const k = Math.sin(t * d.w + d.ph);
  const a = d.a + (d.kind == 0 ? k * 0.2 : 0);
  // the ones under the top only swing outwards, or heads would hit it
  const slide = d.high ? Math.abs(k) : k;
    const r = d.out + (d.kind == 1 ? slide : 0);
  const y = d.base + (d.kind == 2 ? k * 0.18 : 0);
  return out.set(tower.cx + Math.cos(a) * r, y, tower.cz + Math.sin(a) * r);
}
function build(seed, at?) {
  drop();
  const f = rng(seed ^ 0x1a7a),
    map = G.world.map,
    [cx, cz] = at || clearest(),
    lid = (map.roof || 58) - 5;
  const levels = Math.max(5, Math.min(18, Math.floor((lid - STEP) / STEP))),
    a0 = f() * 6.28;
  tower = { cx, cz, discs: [], ropes: [], top: STEP + levels * STEP, map };
  // the way up is kept free: a roof or a wall among the discs would make the climb a dead end
  G.world.keepFree?.((x, y, z) => y > 0.5 && y < lid + 5 && Math.hypot(x - cx, z - cz) < RING + DISC + 1.5);
  const COL = ['#ee2f78', '#ff8a1e', '#ffcb1f', '#35c46a', '#2f6df6', '#7c3df0'];
  const add = (o, size, spring) => {
    const d = { i: tower.discs.length, r: size, hp: 2, until: 0, fuse: 0, sunk: false, pad: null, ...o };
    const q = where(d, 0, V());
    Object.assign(d, {
      x: q.x,
      y: q.y,
      z: q.z,
      post: { x: q.x, z: q.z, r: size, y: q.y - 0.55, h: q.y },
      mesh: discMesh(size, COL[d.i % 6], spring),
    });
    d.mesh.position.copy(q);
    X.layer.add(d.mesh);
    map.posts.push(d.post);
    if (spring) {
      d.pad = { p: q.clone(), r: 0.9, up: 17.5 * Math.sqrt(G.air) };
      map.pads.push(d.pad);
    }
    tower.discs.push(d);
    return d;
  };
  // two ways round, opposite each other
  const ways = [[], []];
  for (let i = 0; i < levels; i++) {
    for (let w = 0; w < 2; w++) {
      const spring = i % 6 == 3 + w,
        o = {
          a: a0 + i * 0.86 + w * Math.PI,
          out: RING + (f() - 0.5) * 0.6,
          base: STEP + i * STEP,
          kind: spring ? 2 : (i + w) % 3,
          w: 0.8 + f() * 0.7,
          ph: f() * 6.28,
          high: i >= levels - 2,
        };
      ways[w].push(add(o, DISC + (f() - 0.5) * 0.3, spring));
    }
  }
  add({ a: 0, out: 0, base: tower.top, kind: 3, w: 0, ph: 0 }, 4.4, false).hp = 1e9;
  // ropes are the short cut: they hang still from balloons between the two ways
  const b = new Batch();
  for (let j = 4; j < levels; j += 3) {
    const w = ((j / 3) | 0) % 2,
      up = ways[w][j],
      low = ways[1 - w][j - 3];
    const x = (up.x + low.x) / 2,
      z = (up.z + low.z) / 2,
      y0 = low.base - 0.4,
      y1 = up.base + 1.6;
    tower.ropes.push({ x, z, y0, y1 });
    b.beam('#c9935a', 0.11, [x, y0, z], [x, y1 + 1.4, z], 0.04, 6);
    for (let y = y0 + 0.5; y < y1; y += 1.1) {
      b.ball('#8d5a2e', 0.22, x, y, z, 0.035, 0.7, 8);
    }
    b.thing('extra_balloon', x, y1 + 1.1, z, j * 2.4, 1.05, COL[j % 6]);
  }
  tower.rig = b.mesh(mats.decor, true);
  // the flag on top, what everybody is after
  const g = new Batch();
  g.cyl('#fff6e6', 0.12, 0.16, 5, cx, tower.top + 2.5, cz, 0.05, 8);
  g.thing('common_flag', cx, tower.top + 4.2, cz, 0, 1, '#ee2f78').thing('common_flagtop', cx, tower.top + 5, cz);
  g.cyl('#ffcb1f', 2, 2.2, 0.1, cx, tower.top + 0.04, cz, 0.03, 20);
  tower.flag = g.mesh(mats.decor, true);
  tower.lava = lavaMesh();
  X.layer.add(tower.rig, tower.flag, tower.lava);
}
function lavaMesh() {
  const cv = document.createElement('canvas'),
    c = cv.getContext('2d'),
    f = rng(7);
  cv.width = cv.height = 128;
  c.fillStyle = '#ff5a1f';
  c.fillRect(0, 0, 128, 128);
  const blobs: [colour: string, count: number, radius: number][] = [
    ['#ff8a1e', 22, 15],
    ['#ffcb1f', 13, 8],
    ['#c81f3a', 14, 9],
  ];
  for (const [col, n, r] of blobs) {
    c.fillStyle = col;
    for (let i = 0; i < n; i++) {
      const x = f() * 128,
        y = f() * 128,
        s = r * (0.5 + f() * 0.7);
      for (const dx of [-128, 0, 128]) {
        for (const dy of [-128, 0, 128]) {
          c.beginPath();
          c.ellipse(x + dx, y + dy, s, s * 0.65, 0, 0, 6.3);
          c.fill();
        }
      }
    }
  }
  const t = new THREE.CanvasTexture(cv),
    b = G.world.bounds;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.repeat.set(b.x / 7, b.z / 7);
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(b.x * 2 + 8, b.z * 2 + 8).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ map: t, side: THREE.DoubleSide }),
  );
  m.position.y = -1;
  m.frustumCulled = false;
  return m;
}
function standing(d, on) {
  const L = tower.map.posts,
    i = L.indexOf(d.post);
  if (on && i < 0) {
    L.push(d.post);
  } else if (!on && i >= 0) {
    L.splice(i, 1);
  }
  if (d.pad) {
    const P = tower.map.pads,
      j = P.indexOf(d.pad);
    if (on && j < 0) {
      P.push(d.pad);
    } else if (!on && j >= 0) {
      P.splice(j, 1);
    }
  }
}
function drop() {
  if (!tower) {
    return;
  }
  for (const d of tower.discs) {
    standing(d, false);
    d.mesh.removeFromParent();
    d.mesh.traverse((m) => m.geometry?.dispose());
  }
  for (const o of [tower.rig, tower.flag, tower.lava]) {
    o.removeFromParent();
    o.traverse((m) => m.geometry?.dispose());
  }
  tower.lava.material.map.dispose();
  tower.lava.material.dispose();
  tower = null;
}
function blowUp(d) {
  standing(d, false);
  d.mesh.visible = false;
  d.fuse = 0;
  A.set(d.x, d.y - 0.2, d.z);
  G.fx?.explode?.(A, 2.4);
  for (let i = 14; i--;) {
    G.fx?.cube?.({
      p: A.clone().add(B.set(rr(-d.r, d.r), 0, rr(-d.r, d.r))),
      v: V(rr(-8, 8), rr(1, 10), rr(-8, 8)),
      s: rr(0.15, 0.4),
      c: i % 2 ? '#fff6e6' : '#ee2f78',
      life: 1.2,
      g: 22,
    });
  }
}
function mend() {
  for (const d of tower.discs) {
    d.until = d.fuse = 0;
    d.sunk = false;
    if (d.r < 4) {
      d.hp = 2;
    }
    d.mesh.visible = true;
    d.mesh.scale.setScalar(1);
    standing(d, true);
  }
}
// everything moves, takes along who stands on it, and goes off when the lava gets it
function discs(dt, h) {
  for (const d of tower.discs) {
    const q = where(d, G.time, A),
      dx = q.x - d.x,
      dy = q.y - d.y,
      dz = q.z - d.z,
      gone = d.sunk || !!d.until;
    if (!gone) {
      for (const p of G.players.values()) {
        if (
          !p.alive ||
          !p.ground ||
          !G.mine(p) ||
          Math.abs(p.p.y - d.y) > 0.3 ||
          Math.hypot(p.p.x - d.x, p.p.z - d.z) > d.r + 0.35
        ) {
          continue;
        }
        p.p.x += dx;
        p.p.y += dy;
        p.p.z += dz;
      }
    }
    d.x = q.x;
    d.y = q.y;
    d.z = q.z;
    d.post.x = q.x;
    d.post.z = q.z;
    d.post.h = q.y;
    d.post.y = q.y - 0.55;
    d.pad?.p.copy(q);
    d.mesh.position.copy(q);
    if (d.sunk) {
      continue;
    }
    if (h > d.y + 0.15 && d.r < 4) {
      d.sunk = true;
      d.fuse = 0;
      // a late joiner does not get the whole tower at once
      if (!d.until && h - d.y < 1.5) {
        blowUp(d);
      } else {
        standing(d, false);
        d.mesh.visible = false;
      }
      continue;
    }
    if (d.until) {
      if (G.time >= d.until) {
        d.until = 0;
        d.hp = 2;
        standing(d, true);
        d.mesh.visible = true;
        d.mesh.scale.setScalar(0.05);
      }
    } else if (d.fuse) {
      // shaking: get off
      d.mesh.position.x += rr(-0.1, 0.1);
      d.mesh.position.z += rr(-0.1, 0.1);
      if (G.time >= d.fuse) {
        d.until = d.back;
        blowUp(d);
      }
    }
    if (d.mesh.scale.x < 1) {
      d.mesh.scale.setScalar(Math.min(1, d.mesh.scale.x + dt * 4));
    }
  }
}

// ---------- the host breaks them ----------
function wear(d, n) {
  if (d.until || d.sunk || d.fuse || (d.hp -= n) > 0) {
    return;
  }
  X.send('lbreak', { i: d.i, n: Math.round((G.time + BACK) * 10) });
}
const live = () => X && tower && X.host && G.phase == 'play' && S.phase == 'climb';
function onBoom(d) {
  if (!live() || !Array.isArray(d.p) || !(d.r > 0) || d.w == 'suck') {
    return;
  }
  A.fromArray(d.p);
  for (const q of tower.discs) {
    const flat = Math.max(0, Math.hypot(A.x - q.x, A.z - q.z) - q.r);
    if (Math.hypot(flat, A.y - q.y + 0.25) < Math.min(d.r, 8) * 0.65) {
      wear(q, 1);
    }
  }
}
function onShot(d) {
  if (!live() || !Array.isArray(d.o) || !Array.isArray(d.d) || typeof d.x === 'string') {
    return;
  }
  const D = G.weapons?.defs?.[d.w];
  if (!D || (!D.melee && D.speed != Infinity)) {
    return;
  }
  A.fromArray(d.o);
  B.fromArray(d.d).normalize();
  const reach = D.melee ? 5 : Math.min(D.range || 40, 90);
  let best = null,
    near = reach;
  for (const q of tower.discs) {
    if (q.until || q.sunk || Math.abs(B.y) < 1e-4) {
      continue;
    }
    const t = (q.y - 0.25 - A.y) / B.y;
    if (t > 0 && t < near && Math.hypot(A.x + B.x * t - q.x, A.z + B.z * t - q.z) < q.r) {
      near = t;
      best = q;
    }
  }
  if (best) {
    wear(best, 0.15);
  }
}

// ---------- rounds, the host ----------
// rounds won, mine and the best of the others: what decides the race
function tallyText() {
  let best = 0;
  for (const [id, n] of S.wins) {
    if (id != G.me && G.players.has(id)) {
      best = Math.max(best, n);
    }
  }
  const mine = S.wins.get(G.me) || 0;
  return mine || best ? 'Wins: you ' + mine + ', best ' + best : '';
}
// still in it: alive, or about to come back with the spare
const inIt = () => X.people().filter((p) => !S.out.has(p.id) && (p.alive || G.time < (S.back.get(p.id) || 0)));
const atFlag = (p) => p.alive && p.p.y > tower.top - 0.4 && Math.hypot(p.p.x - tower.cx, p.p.z - tower.cz) < 2.2;
function next() {
  X.send('lround', { i: S.round + 1, n: Math.round(G.time * 10) });
}
function finish(left) {
  let win = left.find(atFlag) || (left.length == 1 ? left[0] : null);
  if (!win) {
    let top = -1e9;
    for (const p of X.people()) {
      const h = S.best.get(p.id) ?? -1;
      if (h > top) {
        top = h;
        win = p;
      }
    }
  }
  if (win) {
    X.add(win.id, 25, arr(win.p));
  }
  X.send('lend', { i: S.round, a: win?.id, n: Math.round((G.time + PAUSE) * 10) });
}
// the lava keeps close: faster when everybody is far ahead, on the last stretch, and with only bots left to watch
function hurry(dt, left) {
  if (G.time - S.t0 < CALM + 6 || !left.length) {
    return;
  }
  const low = Math.min(...left.map((p) => p.p.y)),
    bots = left.every((p) => p.bot) && X.people().some((p) => !p.bot);
  let k = 0;
  if (low - level() > FAR) {
    k = 1;
  }
  if (S.final) {
    k += 0.4;
  }
  if (bots) {
    k = 3;
  }
  if (!k) {
    return;
  }
  S.extra += k * dt;
  if ((S.sendT -= dt) > 0) {
    return;
  }
  S.sendT = 0.5;
  X.send('lhurry', { n: Math.round(S.extra * 10) });
}
function run(dt) {
  if (!S.round) {
    return next();
  }
  if (S.phase == 'end') {
    if (G.time >= S.end && S.round < ROUNDS) {
      next();
    }
    return;
  }
  for (const p of X.people()) {
    if (p.alive && !S.out.has(p.id)) {
      S.best.set(p.id, Math.max(S.best.get(p.id) ?? 0, p.p.y));
    }
  }
  if (G.time - S.t0 < 2) {
    return;
  }
  const left = inIt();
  hurry(dt, left);
  if (!S.final && left.some((p) => p.p.y > tower.top - STEP * 4)) {
    X.send('lfinal', {});
  }
  if (
    left.some(atFlag) ||
    left.length <= (X.people().length > 1 ? 1 : 0) ||
    G.time - S.t0 > LONG ||
    level() > tower.top + 1
  ) {
    finish(left);
  }
}
function over(last) {
  if (!S) {
    return last ? { win: [] } : null;
  }
  if (!last && !(S.round >= ROUNDS && S.phase == 'end' && G.time >= S.end)) {
    return null;
  }
  let top = -1,
    win = [];
  for (const p of X.people()) {
    const n = (S.wins.get(p.id) || 0) * 1000 + (S.best.get(p.id) || 0);
    if (n > top) {
      top = n;
      win = [p.id];
    } else if (n == top) {
      win.push(p.id);
    }
  }
  return { win };
}

// ---------- everybody ----------
// the one spare: the lava throws you back up to a disc well above it
function bounce(p, h) {
  S.used.add(p.id);
  p.lavaSafe = G.time + 1.2;
  let d = null,
    top = 1e9;
  for (const q of tower.discs) {
    if (q.until || q.sunk || q.fuse || q.y < h + 4) {
      continue;
    }
    const far = Math.hypot(q.x - p.p.x, q.z - p.p.z);
    // one right overhead would only stop the head
    const s = (q.y - h) * 2 + far + (far < q.r + 1.5 ? 20 : 0);
    if (s < top) {
      top = s;
      d = q;
    }
  }
  d ||= tower.discs[tower.discs.length - 1];
  const g = 25 * G.grav,
    vy = Math.sqrt(2 * g * (Math.max(d.y - p.p.y, 0) + 3)),
    t = vy / g + Math.sqrt(6 / g);
  p.p.y = Math.max(p.p.y, h + 0.2);
  p.v.set((d.x - p.p.x) / t, vy, (d.z - p.p.z) / t);
  p.ground = false;
  p.fuel = 1;
  X.ask('lsave', { a: p.id });
}
// touching it: whoever owns the player says so
function burn(h) {
  for (const p of G.players.values()) {
    if (!p.alive || p.dummy || !G.mine(p) || p.p.y >= h - 0.15 || G.time < (p.lavaSafe || 0)) {
      continue;
    }
    if (!S.used.has(p.id)) {
      bounce(p, h);
      continue;
    }
    p.safe = 0;
    G.fx?.confetti?.(p.p, 8);
    X.sound('splash', p.p);
    G.rules.hit(p, 999, { w: 'fall' });
  }
}
// bubbles, and every so often something goes off under a climber
function fireworks(dt, h) {
  const bd = G.world.bounds;
  if (Math.random() < dt * 14) {
    G.fx?.puff?.({
      p: V(rr(-bd.x, bd.x), h + 0.1, rr(-bd.z, bd.z)),
      v: V(0, 2, 0),
      s: 0.3,
      grow: 0.2,
      c: '#ffcb1f',
      c2: '#ff5a1f',
      heat: 1.3,
      life: 0.6,
    });
  }
  if ((S.fxT -= dt) > 0) {
    return;
  }
  S.fxT = S.final ? rr(0.25, 0.6) : rr(0.9, 2);
  const a = rr(0, 6.28),
    r = rr(1, RING + 5),
    at = V(tower.cx + Math.cos(a) * r, h + 0.3, tower.cz + Math.sin(a) * r);
  G.fx?.explode?.(at, rr(1.5, 3.2), { c: '#ff8a1e', c2: '#c81f3a' });
  for (let i = 8; i--;) {
    G.fx?.cube?.({
      p: at.clone(),
      v: V(rr(-5, 5), rr(10, 20), rr(-5, 5)),
      s: rr(0.2, 0.5),
      c: i % 2 ? '#ffcb1f' : '#ff5a1f',
      life: 1.4,
      g: 22,
    });
  }
}
// how close it was, said once I am clear of it again
function close(dt, h) {
  const me = G.self();
  if (!me?.alive || h < 0.5) {
    S.near = false;
    return;
  }
  const gap = me.p.y - h;
  if (gap < 3 && (S.beepT -= dt) <= 0) {
    S.beepT = 0.25 + Math.max(0, gap) * 0.18;
    X.sound('tap');
  }
  if (gap < 1.6) {
    S.near = true;
  } else if (S.near && gap > 4) {
    S.near = false;
    me.fuel = 1;
    G.fx?.pop?.(
      'Close one!',
      V(me.p.x - Math.sin(me.yaw) * 5, me.p.y + 3, me.p.z - Math.cos(me.yaw) * 5),
      34,
      '#ffcb1f',
      1,
    );
    X.sound('crown');
  }
}
function update(dt) {
  if (!S || !tower) {
    return;
  }
  G.vehicles?.clear?.(1e9);
  const h = level(),
    t = performance.now() / 1000;
  tower.lava.position.y = Math.max(-1, h + Math.sin(t * 2.2) * 0.06);
  tower.lava.visible = h > -0.4;
  tower.lava.material.map.offset.set((t * 0.015) % 1, Math.sin(t * 0.3) * 0.08);
  discs(dt, h);
  if (dt <= 0 || G.phase != 'play') {
    return;
  }
  if (S.phase == 'climb') {
    if (h > 0) {
      fireworks(dt, h);
      burn(h);
    }
    close(dt, h);
  }
  if (X.host) {
    run(dt);
  }
}

// ---------- climbing ----------
const plans = new Map();
// how long a bot looks before it leaps, by difficulty
const SLOW = { easy: 2.2, medium: 1, hard: 0.6 };
// a bot jumps from disc to disc by itself, the ways to walk know nothing of them. nerve: how long it looks before it leaps
function aim(p) {
  let o = plans.get(p.id);
  if (!o) {
    plans.set(
      p.id,
      (o = {
        go: V(),
        at: null,
        fire: undefined,
        run: true,
        d: null,
        think: 0,
        nerve: rr(0.1, 0.7),
        wait: 0,
        air: true,
      }),
    );
  }
  const gone = o.d && (o.d.until || o.d.sunk || o.d.fuse);
  if (G.time < o.think && o.d && !gone && o.think - G.time < 1) {
    o.go.set(o.d.x, o.d.y, o.d.z);
    return o;
  }
  o.think = G.time + 0.35;
  const y = p.p.y;
  let best = null,
    top = 1e9;
  for (const d of tower.discs) {
    if (d.until || d.sunk || d.fuse) {
      continue;
    }
    const up = d.y - y;
    if (up < 0.6 || up > 3.4) {
      continue;
    }
    const far = Math.hypot(d.x - p.p.x, d.z - p.p.z),
      s = far - up + (d === o.d ? -2 : 0);
    if (s < top) {
      top = s;
      best = d;
    }
  }
  if (!best && y < tower.top - 0.5) {
    // nothing just above: the lowest one that is left
    for (const d of tower.discs) {
      if (d.until || d.sunk || d.y < y - 1) {
        continue;
      }
      const s = Math.hypot(d.x - p.p.x, d.z - p.p.z) + (d.y - y) * 3;
      if (s < top) {
        top = s;
        best = d;
      }
    }
  }
  o.d = best || tower.discs[tower.discs.length - 1];
  o.go.set(o.d.x, o.d.y, o.d.z);
  return o;
}
function bot(b) {
  if (!tower || S.phase != 'climb') {
    return null;
  }
  const o = aim(b);
  o.at = null;
  for (const q of X.people()) {
    if (q !== b && q.alive && q.p.distanceToSquared(b.p) < 196 && Math.abs(q.p.y - b.p.y) < 5) {
      o.at = q;
      break;
    }
  }
  o.fire = !!o.at && G.time % 2.5 < 0.7;
  // standing and looking is not being stuck
  const m = G.time < o.wait && G.bots.brain?.(b.id);
  if (m) {
    m.idle = G.time + 0.3;
  }
  return o;
}
function hop(p, v) {
  const o = aim(p),
    d = o.d,
    dx = d.x - p.p.x,
    dz = d.z - p.p.z,
    l = Math.hypot(dx, dz) || 1,
    up = d.y - p.p.y,
    g = 25 * G.grav;
  if (p.ground) {
    if (up < 0.4 && l < d.r) {
      return;
    }
    // just landed: a look before the next leap, shorter when the lava is near
    if (o.air) {
      o.air = false;
      o.wait = G.time + (p.p.y - level() < 3 ? 0.05 : o.nerve * rr(0.5, 1.6) * SLOW[levelNow()]);
    }
    if (G.time < o.wait) {
      v.x *= 0.8;
      v.z *= 0.8;
      return;
    }
    // under it: step out first, or the head hits it
    const under = up > 1 && l < d.r + 0.6;
    const s = under ? -8 : 9;
    v.x = (dx / l) * s;
    v.z = (dz / l) * s;
    if (!under && up <= 3.4 && l < d.r + 5.5) {
      v.y = Math.sqrt(2 * g * (Math.max(up, 0) + 1.3));
      // on Easy some leaps fall short
      const t = v.y / g + Math.sqrt((2 * 1.3) / g),
        k = Math.min(11, l / t) * (levelNow() == 'easy' ? rr(0.85, 1) : 1);
      v.x = (dx / l) * k;
      v.z = (dz / l) * k;
    }
  } else {
    o.air = true;
    if (p.p.y > d.y - 1.2 || l > d.r + 0.9) {
      const k = Math.min(10, l * 2.6);
      v.x = (dx / l) * k;
      v.z = (dz / l) * k;
    }
  }
  // falling short: the jets
  if (!p.ground && up > 0.2 && v.y < 2 && l < 5 && p.fuel > 0.05) {
    v.y = Math.min(9, v.y + 2.5);
    p.fuel = Math.max(0, p.fuel - 0.012);
  }
}
function move(p, v, _dt) {
  if (!tower || !p.alive) {
    return;
  }
  for (const r of tower.ropes) {
    const dx = r.x - p.p.x,
      dz = r.z - p.p.z;
    if (dx * dx + dz * dz > 1.5 || p.p.y < r.y0 - 2.4 || p.p.y > r.y1 || r.y1 < level()) {
      continue;
    }
    const I = G.input,
      me = p.id === G.me;
    if (me && I?.slide) {
      continue;
    }
    if (p.bot || I?.fwd > 0 || I?.jump) {
      v.y = 7.5;
      v.x *= 0.85;
      v.z *= 0.85;
    } else {
      v.y = Math.max(v.y, -1.5);
    }
    return;
  }
  // thrown by the lava: let it fly
  if (p.bot && !p.dummy && S.phase == 'climb' && G.time >= (p.lavaSafe || 0)) {
    hop(p, v);
  }
}

// ---------- the screen ----------
const FLAME = icon('flame', '', '#ff5a1f');
const HEART = icon('heart', '', '#ff4d7e');
const FLAG =
  '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 22V3" stroke="#1c1230" stroke-width="3" stroke-linecap="round"/><path d="M6 3h14l-4 5 4 5H6Z" fill="#ffcb1f" stroke="#1c1230" stroke-width="2" stroke-linejoin="round"/></svg>';
function hud(root) {
  const box = document.createElement('div');
  box.className = 'm3-climb';
  box.innerHTML = `<div class="m3-pill m3-lava"><span></span>${FLAME}<b></b><i class="m3-spare" role="img" aria-label="Spare life">${HEART}</i><em hidden></em></div><div class="m3-race"><i></i><u></u><s></s>${FLAG}</div>`;
  root.append(box);
  const q = (n) => box.querySelector(n);
  E = {
    box,
    pill: q('.m3-pill'),
    round: q('.m3-pill span'),
    gap: q('b'),
    spare: q('.m3-spare'),
    wins: q('em'),
    lava: q('.m3-race i'),
    rival: q('.m3-race u'),
    me: q('.m3-race s'),
  };
}
const set = (e, v) => {
  if (e._t !== v) {
    e._t = v;
    e.textContent = v;
  }
};
const put = (e, prop, y) => {
  const v = Math.round(clamp(y / tower.top, 0, 1) * 100) + '%';
  if (e._v !== v) {
    e._v = v;
    e.style[prop] = v;
  }
};
function draw() {
  if (!E || !S || !tower) {
    return;
  }
  // the flag, also when it is behind or overhead
  sign ||= makeMark(FLAG, '#ffcb1f');
  const own = G.self();
  if (S.phase == 'climb' && own?.alive && !atFlag(own)) {
    sign.at(FLAG_AT.set(tower.cx, tower.top, tower.cz), 5);
  } else {
    sign.off();
  }
  const me = G.self(),
    h = level(),
    wait = Math.ceil(S.t0 + CALM - G.time);
  set(E.round, `${Math.max(1, S.round)}/${ROUNDS}`);
  const tally = S.phase == 'climb' ? '' : tallyText();
  set(E.wins, tally);
  if (E.wins.hidden == !!tally) {
    E.wins.hidden = !tally;
  }
  let gap = me?.alive ? Math.max(0, Math.round(me.p.y - h)) + ' m' : inIt().length + ' left';
  if (S.phase == 'climb' && wait > 0) {
    gap = String(wait);
  }
  set(
    E.gap,
    gap,
  );
  E.pill.classList.toggle('m3-hot', !!me?.alive && S.phase == 'climb' && wait <= 0 && me.p.y - h < 4);
  const spent = S.used.has(G.me);
  if (E.spare._gone !== spent) {
    E.spare._gone = spent;
    E.spare.classList.toggle('m3-gone', spent);
    E.spare.setAttribute('aria-label', spent ? 'Spare life used' : 'Spare life');
  }
  let best = 0;
  for (const p of X.people()) {
    if (p !== me && p.alive) {
      best = Math.max(best, p.p.y);
    }
  }
  put(E.lava, 'width', h);
  put(E.rival, 'left', best);
  put(E.me, 'left', me?.alive ? me.p.y : 0);
}

export default {
  sculpts: ['extra'],
  plain: false,
  delay: 1.5,
  asks: ['lsave'],
  start(x) {
    X = x;
    S = fresh();
    plans.clear();
    // no rides: a helicopter would win the race in seconds
    G.vehicles?.clear?.(1e9);
    build(X.seed);
    if (!hooked) {
      hooked = true;
      G.on('boom', onBoom);
      G.on('shot', onShot);
    }
  },
  stop() {
    drop();
    E?.box.remove();
    E = X = S = null;
    sign?.remove();
    sign = null;
    plans.clear();
    for (const p of G.players.values()) {
      delete p.lavaSafe;
    }
  },
  update,
  // the first time somebody is knocked out of a round costs the spare, the second time the round
  onDie(d) {
    if (!S?.round || S.phase != 'climb') {
      return;
    }
    const by = d.by != null && d.by !== d.id && G.players.get(d.by);
    if (by && X.host) {
      X.add(by.id, 10, d.p);
    }
    if (S.used.has(d.id)) {
      S.out.add(d.id);
      if (d.id === G.me) {
        X.say('Out', S.round < ROUNDS ? 'Next round soon' : '');
      }
    } else {
      S.used.add(d.id);
      S.back.set(d.id, G.time + 3);
    }
  },
  // shoving is the point, hurting less so
  allow(to, by, d) {
    if (by && by !== to && by.id !== to.id) {
      d.dmg *= 0.3;
    }
    return true;
  },
  deadText(p) {
    if (!tower || !S) {
      return '';
    }
    if (S.out.has(p.id)) {
      return S.round < ROUNDS ? 'Out until next round' : 'Out';
    }
    const sitsOut = S.phase == 'end' || (S.phase == 'climb' && level() > LATE && !S.used.has(p.id));
    if (!sitsOut) {
      return '';
    }
    return S.round < ROUNDS ? 'Next round soon' : 'Out';
  },
  respawn(p) {
    if (!tower) {
      return;
    }
    const h = level();
    if (S.out.has(p.id) || S.phase == 'end' || (S.phase == 'climb' && h > LATE && !S.used.has(p.id))) {
      return false;
    }
    // on the ground round the foot, or on the lowest safe discs once the lava is there
    const f = Math.random() * 6.28,
      b = G.world.bounds;
    if (h < -0.2) {
      for (let i = 0; i < 24; i++) {
        const a = f + i * 0.7,
          r = RING + 3 + (i % 4),
          x = clamp(tower.cx + Math.cos(a) * r, 1 - b.x, b.x - 1),
          z = clamp(tower.cz + Math.sin(a) * r, 1 - b.z, b.z - 1);
        const at = V(x, G.world.ground(x, z, 2) + 0.02, z);
        if (G.world.free(at)) {
          return { p: at, yaw: Math.atan2(x - tower.cx, z - tower.cz) };
        }
      }
    }
    const up = tower.discs.filter((d) => !d.until && !d.sunk && !d.fuse && d.y > h + 4).sort((a, c) => a.y - c.y);
    const safe = up[(Math.random() * Math.min(3, up.length)) | 0] || tower.discs[tower.discs.length - 1];
    return { p: V(safe.x, safe.y + 0.05, safe.z), yaw: Math.atan2(safe.x - tower.cx, safe.z - tower.cz) };
  },
  move,
  over,
  tally: (id) => S?.wins.get(id) || 0,
  bot,
  hud,
  draw,
  snapshot() {
    if (!S) {
      return null;
    }
    return {
      at: [tower.cx, tower.cz],
      r: S.round,
      ph: S.phase,
      t0: S.t0,
      end: S.end,
      x: S.extra,
      f: S.final,
      out: [...S.out],
      used: [...S.used],
      wins: [...S.wins],
      best: [...S.best].map(([k, v]) => [k, +v.toFixed(1)]),
      gone: tower.discs.filter((d) => d.until || d.fuse).map((d) => [d.i, d.until || d.back]),
    };
  },
  restore(s) {
    if (!S || !s) {
      return;
    }
    if (Array.isArray(s.at) && num(s.at[0]) && num(s.at[1]) && (s.at[0] != tower.cx || s.at[1] != tower.cz)) {
      build(X.seed, [s.at[0], s.at[1]]);
    }
    S.round = clamp(s.r | 0, 0, ROUNDS);
    S.phase = ['wait', 'climb', 'end'].includes(s.ph) ? s.ph : 'wait';
    S.t0 = num(s.t0) ? s.t0 : G.time;
    S.end = num(s.end) ? s.end : 0;
    S.extra = num(s.x) ? clamp(s.x, 0, 600) : 0;
    S.final = s.f === true;
    const pairs = (l) =>
      Array.isArray(l) ? l.filter((e) => Array.isArray(e) && typeof e[0] === 'string' && num(e[1])) : [];
    const ids = (l) => new Set((Array.isArray(l) ? l : []).filter((k) => typeof k === 'string'));
    S.out = ids(s.out);
    S.used = ids(s.used);
    S.wins = new Map(pairs(s.wins));
    S.best = new Map(pairs(s.best));
    mend();
    for (const e of Array.isArray(s.gone) ? s.gone : []) {
      const d = Array.isArray(e) && tower.discs[e[0]];
      if (!d || !num(e[1]) || e[1] <= G.time) {
        continue;
      }
      d.until = e[1];
      d.mesh.visible = false;
      standing(d, false);
    }
  },
  on: {
    lround(d, from) {
      if (!S || !fromHost(from) || !(d.i >= 1 && d.i <= ROUNDS)) {
        return;
      }
      Object.assign(S, { round: d.i, phase: 'climb', t0: (d.n || 0) / 10, extra: 0, final: false, near: false });
      S.out.clear();
      S.used.clear();
      S.back.clear();
      S.best.clear();
      plans.clear();
      mend();
      X.say(d.i == ROUNDS ? 'Last round' : 'Race to the flag', 'The lava is coming');
      X.sound('countdown');
      for (const p of G.players.values()) {
        if (G.mine(p) && !p.dummy) {
          p.lavaSafe = 0;
          G.rules.respawn(p);
        }
      }
    },
    lhurry(d, from) {
      if (S && fromHost(from) && !X.host) {
        S.extra = (d.n || 0) / 10;
      }
    },
    lfinal(d, from) {
      if (!S || !fromHost(from) || S.phase != 'climb') {
        return;
      }
      S.final = true;
      X.say('Final stretch', 'Grab the flag');
      X.sound('siren');
    },
    lsave(d, from) {
      const p = G.players.get(d.a);
      if (X?.host && p?.owner === from && S.phase == 'climb') {
        X.send('lsaved', { a: p.id });
      }
    },
    lsaved(d, from) {
      const p = G.players.get(d.a);
      if (!S || !p || !fromHost(from)) {
        return;
      }
      S.used.add(p.id);
      A.copy(p.p);
      G.fx?.explode?.(A, 2.6, { c: '#ffcb1f', c2: '#ff5a1f' });
      G.fx?.ring?.(A, 5, 0.5, '#ffcb1f', 0);
      X.sound('fling', p);
      if (p.id === G.me) {
        G.fx?.shake?.(0.5);
        X.say('Saved', 'No more spares');
      }
    },
    lbreak(d, from) {
      const q = tower?.discs[d.i];
      if (!q || q.r >= 4 || q.sunk || q.until || !fromHost(from)) {
        return;
      }
      q.fuse = G.time + FUSE;
      q.back = (d.n || 0) / 10;
      X.sound('tap', A.set(q.x, q.y, q.z));
    },
    lend(d, from) {
      if (!S || !fromHost(from) || d.i != S.round || S.phase != 'climb') {
        return;
      }
      S.phase = 'end';
      S.end = (d.n || 0) / 10;
      const w = G.players.get(d.a);
      if (w) {
        S.wins.set(w.id, (S.wins.get(w.id) || 0) + 1);
        X.say(w.id === G.me ? 'You win the round' : w.name + ' wins', tallyText());
        for (let i = 0; i < 4; i++) {
          A.set(w.p.x + rr(-5, 5), w.p.y + rr(3, 7), w.p.z + rr(-5, 5));
          G.fx?.explode?.(A, rr(2, 3), { c: ['#ee2f78', '#ffcb1f', '#4be1ff', '#35c46a'][i], c2: '#7c3df0' });
          G.fx?.confetti?.(A, 30);
        }
      } else {
        X.say('Nobody made it', '');
      }
      X.sound(w?.id === G.me ? 'win' : 'crown');
    },
  },
};
