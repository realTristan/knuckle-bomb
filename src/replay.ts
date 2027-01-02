// Play of the match. Every page keeps the last few seconds of what it saw, remembers the best moment, and shows it
// over the results: slow motion, a camera of its own, then the dance. Only looks, nothing is sent.
import { V, clamp, lerp, skinOf, tallOf, WEAPONS } from './core.ts';
import * as Ends from './skins/ends.ts';
import { danceKey } from './extras/list.ts';
import { showMonke } from './locker.ts';
import { paint } from './names.ts';

const HZ = 20,
  N = 220,
  MAX = 10,
  ZED = 48,
  F = 7,
  ZF = 6,
  EVENTS = 700;
const BEFORE = 1.8,
  AFTER = 0.9,
  LONGEST = 5.5,
  DANCE = 3.4,
  CHAIN = 4;
const ON = ['match', 'duel', 'zombie'],
  DANCES = ['flip', 'floss', 'groove', 'twist', 'disco'];
const TIME = new Float64Array(N),
  FR = new Float32Array(N * MAX * F),
  ID = new Array(N * MAX),
  W = new Array(N * MAX),
  MV = new Array(N * MAX),
  COUNT = new Uint8Array(N);
const ZFR = new Float32Array(N * ZED * ZF),
  ZREF = new Array(N * ZED),
  ZACT = new Array(N * ZED),
  ZCOUNT = new Uint8Array(N);
const events = [],
  runs = new Map(),
  VEH = new Array(N);
// modes it would show wrong or has nothing to show in: disguises and the boss are not recorded, a mission wants its retry
const NOT = ['adventure', 'props', 'boss'];
const focus = V(),
  want = V(),
  dir = V(),
  tmp = V();

let G,
  T = 0,
  next = 0,
  head = 0,
  filled = 0,
  best = null,
  pending = null,
  grabAt = 0;
let show = null,
  done = false,
  age = 0,
  box,
  E = {};

const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const recording = () => ON.includes(G.mode) && !NOT.includes(G.variants?.id) && !done && !show;

// ---------- recording ----------
function frame() {
  const f = head;
  head = (head + 1) % N;
  filled = Math.min(N, filled + 1);
  TIME[f] = T;
  let n = 0;
  for (const p of G.players.values()) {
    if (p.dummy || n >= MAX) {
      continue;
    }
    const i = f * MAX + n++,
      o = i * F;
    ID[i] = p.id;
    W[i] = p.w;
    MV[i] = p.move;
    FR[o] = p.p.x;
    FR[o + 1] = p.p.y;
    FR[o + 2] = p.p.z;
    FR[o + 3] = p.yaw;
    FR[o + 4] = p.pitch;
    FR[o + 5] = p.scale || 1;
    FR[o + 6] = (p.alive ? 1 : 0) | (G.vehicles?.of?.(p.id) ? 2 : 0) | (p.firing ? 4 : 0);
  }
  COUNT[f] = n;
  VEH[f] = (G.vehicles?.list || [])
    .filter((v) => !v.dead)
    .map((v) => ({ i: v.i, kind: v.kind, x: v.p.x, y: v.p.y, z: v.p.z, yaw: v.yaw, by: v.driver }));
  n = 0;
  if (G.mode == 'zombie') {
    for (const z of G.zombies.list) {
      if (n >= ZED) {
        break;
      }
      const i = f * ZED + n++,
        o = i * ZF;
      ZREF[i] = z;
      ZACT[i] = z.act;
      ZFR[o] = z.p.x;
      ZFR[o + 1] = z.p.y;
      ZFR[o + 2] = z.p.z;
      ZFR[o + 3] = z.yaw;
      ZFR[o + 4] = z.hp;
      ZFR[o + 5] = G.time - z.actT;
    }
  }
  ZCOUNT[f] = n;
}
function note(k, d) {
  if (!recording()) {
    return;
  }
  events.push({ t: T, k, d });
  if (events.length > EVENTS) {
    events.splice(0, 100);
  }
}
// one more splat by somebody. Splats close together are one moment
function score(hero, victim, points) {
  let m = runs.get(hero);
  if (m && T - m.t1 <= CHAIN) {
    m.score += points + 15;
    m.kills.push({ t: T, victim });
    m.t1 = T;
  } else {
    runs.set(hero, (m = { hero, t0: T, t1: T, score: points, kills: [{ t: T, victim }] }));
  }
  if (m.score > (best?.score || 0) && m.score >= (pending && pending !== m ? pending.score : 0)) {
    // the one waiting is taken now, its frames would be gone later
    if (pending && pending !== m) {
      capture();
    }
    pending = m;
    grabAt = T + AFTER + 0.2;
  }
}
function onDie(d) {
  note('die', d);
  if (!recording() || G.phase != 'play' || d.by == null || d.by === d.id) {
    return;
  }
  const k = G.players.get(d.by),
    v = G.players.get(d.id);
  if (!k || !v || v.dummy) {
    return;
  }
  const far = Math.hypot(k.p.x - v.p.x, k.p.y - v.p.y, k.p.z - v.p.z);
  let n = 10 + (d.head ? 4 : 0) + (far > 22 ? 8 + (far - 22) / 2 : 0);
  if (v.crown) {
    n += 12;
  }
  if (v.golden) {
    n += 10;
  }
  if (k.alive && k.hp < 30) {
    n += 10;
  }
  score(d.by, d.id, n);
}
function onZed(d) {
  note('zdie', d);
  if (!recording() || G.phase != 'play' || d.by == null) {
    return;
  }
  const k = G.players.get(d.by);
  if (!k) {
    return;
  }
  const far = d.p ? Math.hypot(k.p.x - d.p[0], k.p.z - d.p[2]) : 0;
  score(d.by, d.id, 3 + (d.k == 'chief' ? 30 : 0) + (far > 22 ? (far - 22) / 2 : 0) + (k.hp < 30 ? 4 : 0));
}

// copy the moment out of the ring
function capture() {
  const m = pending;
  pending = null;
  if (!m || m.score <= (best?.score || 0)) {
    return;
  }
  const to = Math.min(m.t1 + AFTER, T),
    from = Math.max(m.t0 - BEFORE, to - LONGEST),
    frames = [],
    cast = new Map();
  for (let j = filled; j > 0; j--) {
    const f = (head - j + N) % N;
    if (TIME[f] < from || TIME[f] > to) {
      continue;
    }
    const at = f * MAX,
      n = COUNT[f],
      zat = f * ZED,
      zn = ZCOUNT[f];
    const o = {
      t: TIME[f],
      id: ID.slice(at, at + n),
      w: W.slice(at, at + n),
      mv: MV.slice(at, at + n),
      v: FR.slice(at * F, (at + n) * F),
      veh: VEH[f],
      z: ZREF.slice(zat, zat + zn),
      za: ZACT.slice(zat, zat + zn),
      zv: ZFR.slice(zat * ZF, (zat + zn) * ZF),
    };
    frames.push(o);
    for (const id of o.id) {
      const p = !cast.has(id) && G.players.get(id);
      if (p) {
        cast.set(id, { id, name: p.name, look: { ...p.look, skins: { ...p.look.skins } } });
      }
    }
  }
  if (frames.length < 10 || !cast.has(m.hero)) {
    return;
  }
  best = {
    score: m.score,
    hero: m.hero,
    kills: m.kills.slice(),
    frames,
    cast,
    events: events.filter((e) => e.t >= from && e.t <= to),
  };
}

// ---------- playing ----------
function rig(actor) {
  const m = showMonke(actor.look);
  m.g.visible = false;
  G.scene.add(m.g);
  return {
    actor,
    m,
    w: null,
    gun: null,
    shot: 0,
    alive: false,
    dying: -1,
    popped: false,
    end: null,
    // what the guns read from a player. Its id is nobody's, so shots are only looks
    p: {
      id: '~' + actor.id,
      p: V(),
      v: V(),
      look: actor.look,
      yaw: 0,
      pitch: 0,
      w: null,
      side: 0,
      scale: 1,
      alive: true,
      move: 'ground',
      eye: 2.3,
      r: 0.62,
      h: 2.9,
      st: {},
    },
    state: {
      v: null,
      yaw: 0,
      pitch: 0,
      move: 'ground',
      fire: false,
      gun: null,
      scale: 1,
      steer: 0,
      fx: null,
      play: null,
    },
  };
}
function arm(r, w) {
  if (r.w === w) {
    return;
  }
  r.w = w;
  const a = r.m.anim;
  a.hold.clear();
  a.hold2.clear();
  r.gun = null;
  if (!w || !Object.hasOwn(WEAPONS, w)) {
    return;
  }
  const o = (r.gun = G.assets.gun(w, skinOf(r.actor.look, w)));
  o.traverse((q) => {
    if (q.isMesh) {
      q.castShadow = false;
    }
  });
  a.hold.add(o);
  if (o.second) {
    a.hold2.add(o.second);
    o.second.position.set(0, 0, 0);
    o.second.rotation.set(0, 0, 0);
  }
}
function start() {
  const clip = best,
    rigs = new Map();
  for (const [id, a] of clip.cast) {
    rigs.set(id, rig(a));
  }
  G.monkes.endShows?.(); // the live ones hold the places a show needs
  show = {
    clip,
    rigs,
    cars: new Map(),
    t: clip.frames[0].t,
    ev: 0,
    i: 0,
    dance: -1,
    clock: 0,
    yaw: 0,
    snap: true,
    cut: false,
    zeds: null,
    fakes: new Map(),
    at: performance.now(),
  };
  if (G.mode == 'zombie') {
    show.zeds = G.zombies.list.splice(0);
  }
  G.input?.unlock?.();
  pose(show.t, 0);
  const actor = clip.cast.get(clip.hero);
  E.name.className = '';
  E.name.removeAttribute('style');
  E.name.textContent = actor.name;
  paint(E.name, actor.look, '');
  box.hidden = false;
  document.body.classList.add('rp-on');
}
function stop() {
  if (!show) {
    return;
  }
  for (const r of show.rigs.values()) {
    endShow(r);
    r.m.drop();
  }
  Ends.begin();
  Ends.end();
  for (const c of show.cars.values()) {
    G.scene.remove(c.g);
    c.mat.dispose();
  }
  for (const v of G.vehicles?.list || []) {
    v.m.g.visible = !v.dead;
  }
  G.weapons?.clear?.();
  if (show.zeds) {
    G.zombies.list.length = 0;
    G.zombies.list.push(...show.zeds);
  }
  G.cam.near = 0.08;
  G.cam.updateProjectionMatrix();
  show = null;
  done = true;
  G.slow = 1;
  box.hidden = true;
  document.body.classList.remove('rp-on');
}
function endShow(r) {
  r.end?.stop();
  r.end = null;
}
// the skin of the gun that did it has its own way of sending them off, as live (monkes.js)
function sendOff(r, d) {
  const by = d.by !== d.id && show.clip.cast.get(d.by),
    skin = by && Object.hasOwn(WEAPONS, d.w) ? skinOf(by.look, d.w) : 0,
    u = r.m.rig?.mat.userData.u;
  if (!skin || !u || !G.monkes.fadeable || !r.alive) {
    return null;
  }
  if (!u.uA) {
    G.monkes.fadeable(r.m.rig.mat, u);
    r.m.rig.mat.needsUpdate = true;
  }
  r.m.g.position.copy(r.p.p);
  const dir = d.dir ? { x: d.dir[0], z: d.dir[2] } : null;
  return Ends.play({ g: r.m.g, body: r.m.rig, anim: r.m.anim, u }, skin, {
    p: r.p.p,
    yaw: r.p.yaw,
    sc: r.p.scale,
    top: tallOf(r.actor.look),
    dir,
    force: clamp((d.f || 0) / 14, 0.3, 1.6),
    colour: G.monkes.colourOf(r.actor),
  });
}
// the machines as they were, in place of the ones parked there now
function machines(a, b, k, dt) {
  for (const v of G.vehicles?.list || []) {
    v.m.g.visible = false;
  }
  for (const c of show.cars.values()) {
    c.g.visible = false;
  }
  for (const v of a.veh || []) {
    const key = v.i + v.kind,
      w = b.veh?.find((q) => q.i == v.i && q.kind == v.kind) || v;
    let c = show.cars.get(key);
    if (!c) {
      show.cars.set(key, (c = G.vehicles.ghost(v.kind)));
      G.scene.add(c.g);
    }
    const x = Math.hypot(w.x - v.x, w.z - v.z) > 8 ? 0 : k;
    c.g.position.set(lerp(v.x, w.x, x), lerp(v.y, w.y, x), lerp(v.z, w.z, x));
    c.g.rotation.y = v.yaw + wrap(w.yaw - v.yaw) * x + Math.PI;
    c.g.visible = true;
    if (c.rotor && v.by) {
      c.rotor.rotation.y += 30 * dt;
    }
  }
}
function fire(e) {
  const d = e.d,
    r = show.rigs.get(d.id);
  if (e.k == 'shot' && r) {
    const p = r.p;
    if (WEAPONS[d.w]?.two) {
      p.side = p.side ? 0 : 1;
    }
    p.w = d.w;
    r.m.anim.recoil(p.side);
    r.shot = 0.22;
    if (typeof d.x !== 'string') {
      try {
        G.weapons?.echo?.(p, d);
      } catch (err) {
        console.warn('replay', err);
      }
    }
  } else if (e.k == 'act' && r && r.dying < 0) {
    if (d.k == 'reload') {
      r.p.w = d.w;
      r.m.anim.reload(d.t);
    } else {
      G.audio?.play?.(d.w + '_charge', { p: r.p.p, vol: 0.8 });
    }
  } else if (e.k == 'hurt' && r) {
    r.m.anim.hit(0, 1, clamp((d.dmg || 0) / 26, 0.3, 1.6), d.head);
  } else if (e.k == 'die' && r && r.dying < 0) {
    r.dying = 0;
    r.dir = d.dir;
    r.end = sendOff(r, d);
    if (!r.end) {
      r.m.anim.die();
    }
    G.audio?.play?.('yell', { p: r.p.p });
  } else if (e.k == 'zdie' && Array.isArray(d.p)) {
    const by = show.clip.cast.get(d.by),
      skin = by && Object.hasOwn(WEAPONS, d.w) ? skinOf(by.look, d.w) : 0;
    if (skin) {
      Ends.light(skin, tmp.fromArray(d.p));
    }
  } else if (e.k == 'boom' && Array.isArray(d.p)) {
    tmp.fromArray(d.p);
    G.fx?.explode?.(tmp, Math.min(d.r, 12));
    G.audio?.play?.('boom', { p: tmp });
  }
}
// everybody as they were at time t
function pose(t, dt) {
  const F_ = show.clip.frames;
  while (show.i < F_.length - 2 && F_[show.i + 1].t <= t) {
    show.i++;
  }
  const a = F_[show.i],
    b = F_[show.i + 1] || a,
    k = b === a ? 0 : clamp((t - a.t) / (b.t - a.t || 1), 0, 1);
  machines(a, b, k, dt);
  Ends.begin();
  for (const [id, r] of show.rigs) {
    const i = a.id.indexOf(id),
      j = b.id.indexOf(id),
      p = r.p;
    if (i < 0) {
      r.m.g.visible = false;
      continue;
    }
    const o = i * F,
      q = j < 0 ? o : j * F,
      A = a.v,
      B = j < 0 ? a.v : b.v;
    const far = Math.hypot(B[q] - A[o], B[q + 2] - A[o + 2]) > 8,
      x = far ? 0 : k;
    tmp.set(lerp(A[o], B[q], x), lerp(A[o + 1], B[q + 1], x), lerp(A[o + 2], B[q + 2], x));
    if (dt > 0) {
      p.v.set((B[q] - A[o]) * HZ, (B[q + 1] - A[o + 1]) * HZ, (B[q + 2] - A[o + 2]) * HZ).multiplyScalar(far ? 0 : 1);
    }
    p.p.copy(tmp);
    p.yaw = A[o + 3] + wrap(B[q + 3] - A[o + 3]) * x;
    p.pitch = lerp(A[o + 4], B[q + 4], x);
    p.scale = A[o + 5];
    const flags = A[o + 6],
      alive = !!(flags & 1),
      ride = !!(flags & 2);
    if (alive && !r.alive && r.dying >= 0) {
      endShow(r);
      r.dying = -1;
      r.popped = false;
      r.m.anim.spawn();
    }
    r.alive = p.alive = alive;
    if (r.end) {
      // a show has the monke to itself, and not in slow motion all the way
      r.m.g.visible = true;
      if (r.end.step(Math.max(dt, 0.6 * (G.raw || 0)), 1)) {
        continue;
      }
      endShow(r);
      r.dying = 1;
    }
    arm(r, ride ? null : a.w[i]);
    const m = r.m,
      falling = r.dying >= 0;
    if (falling && !r.popped && (r.dying += dt) > 0.14) {
      r.popped = true;
      tmp.copy(p.p).y += 1.3 * p.scale;
      if (r.dir) {
        want.fromArray(r.dir);
      } else {
        want.set(0, 0, 0);
      }
      G.fx?.monkepop?.(tmp, G.monkes.colourOf(r.actor), want, 1);
      G.audio?.play?.('pop', { p: tmp });
    }
    const car = ride && a.veh?.find((v) => v.by === id);
    m.g.visible = !r.popped && (alive || falling) && !G.vehicles?.KINDS[car?.kind]?.hide;
    if (!m.g.visible) {
      continue;
    }
    m.g.position.copy(p.p);
    m.g.rotation.y = p.yaw + Math.PI;
    m.g.scale.setScalar(p.scale);
    r.shot -= dt;
    Object.assign(r.state, {
      v: p.v,
      yaw: p.yaw,
      pitch: p.pitch,
      move: ride ? 'ride' : a.mv[i] || 'ground',
      fire: !!(flags & 4) || r.shot > 0,
      gun: r.gun ? a.w[i] : null,
      scale: p.scale,
    });
    m.tick(dt, r.state);
    if (r.gun?.spin && r.state.fire) {
      r.gun.spin.rotation.z += 30 * dt;
    }
  }
  Ends.end();
  if (show.zeds) {
    zombies(a, b, k);
  }
}
function zombies(a, b, k) {
  const list = G.zombies.list;
  list.length = 0;
  for (let i = 0; i < a.z.length; i++) {
    const ref = a.z[i];
    let z = show.fakes.get(ref);
    if (!z) {
      show.fakes.set(ref, (z = Object.assign({}, ref, { p: ref.p.clone(), v: V(), st: {} })));
    }
    const j = b.z.indexOf(ref),
      o = i * ZF,
      q = j < 0 ? o : j * ZF,
      B = j < 0 ? a.zv : b.zv;
    z.p.set(lerp(a.zv[o], B[q], k), lerp(a.zv[o + 1], B[q + 1], k), lerp(a.zv[o + 2], B[q + 2], k));
    z.yaw = a.zv[o + 3] + wrap(B[q + 3] - a.zv[o + 3]) * k;
    z.hp = a.zv[o + 4];
    z.act = a.za[i];
    z.alive = z.act != 'dead';
    z.actT = G.time - a.zv[o + 5];
    z.hitT = -9;
    list.push(z);
  }
}
// where the camera would be. Something in the way: the other side with the most room, as a cut, never with its nose in a back
const TURNS = [0, 0.6, -0.6, 1.2, -1.2, 1.9, -1.9, 2.6, -2.6, Math.PI];
function room(at, yaw, dist, up) {
  dir.set(Math.sin(yaw) * dist, up, Math.cos(yaw) * dist);
  const far = dir.length(),
    hit = G.world.ray?.(at, dir.divideScalar(far), far + 0.4);
  return hit ? Math.max(0, hit.t - 0.4) / far : 1;
}
function place(at, yaw, dist, up) {
  if (show.snap) {
    show.turn = 0;
    show.high = 1;
  }
  let clear = room(at, yaw + show.turn, dist, up * show.high);
  if (clear < 0.65 && (show.snap || performance.now() - (show.cutAt || 0) > 900)) {
    let best = clear + 0.15,
      turn = null,
      high = 1;
    for (const h of [1, 3]) {
      for (const q of TURNS) {
        const c = room(at, yaw + q, dist, up * h);
        if (c > best + 0.05) {
          best = c;
          turn = q;
          high = h;
        }
      }
    }
    if (turn !== null) {
      show.turn = turn;
      show.high = high;
      show.snap = true;
      show.cutAt = performance.now();
      clear = best;
    }
  }
  dir.set(Math.sin(yaw + show.turn) * dist, up * show.high, Math.cos(yaw + show.turn) * dist);
  // no room anywhere: the wall is cut away
  const full = dir.length(),
    far = Math.max(full * 0.6, full * clear);
  want.copy(at).addScaledVector(dir.divideScalar(full), far);
  want.y = Math.max(0.5, want.y);
  show.near = far > full * clear + 0.01 ? far - full * clear + 0.4 : 0.08;
}
function lens(fov) {
  const c = G.cam,
    a = G.W / G.H,
    v = a < 1 ? fov * 1.3 : fov;
  if (c.view) {
    c.clearViewOffset();
  }
  // the stage of the results has a lens of its own
  if (Math.abs(c.fov - v) > 0.01 || Math.abs(c.aspect - a) > 0.001 || Math.abs(c.near - show.near) > 0.01) {
    c.fov = v;
    c.aspect = a;
    c.near = show.near;
    c.updateProjectionMatrix();
  }
}
// called by player.update in place of its own camera
function camera(raw) {
  if (!show) {
    return false;
  }
  const c = G.cam,
    hero = show.rigs.get(show.clip.hero),
    p = hero.p;
  show.clock += raw;
  if (show.dance < 0) {
    const kills = show.clip.kills,
      kill = kills.find((k) => k.t > show.t - 0.45) || kills.at(-1);
    const victim = show.rigs.get(kill.victim),
      near = kill.t - show.t;
    const zed = !victim && show.fakes.size ? [...show.fakes.values()].find((z) => z.id === kill.victim) : null;
    const at = victim ? victim.p.p : zed?.p;
    const far = at ? p.p.distanceTo(at) : 0,
      big = p.scale || 1,
      tall = victim?.p.scale || 1;
    // a long shot is seen from where it lands
    const cut = far > 18 && near < 0.5;
    if (cut != show.cut) {
      show.cut = cut;
      show.snap = true;
    }
    if (cut) {
      focus.copy(at).y += 1.5 * tall;
      place(focus, Math.atan2(p.p.x - at.x, p.p.z - at.z) + 2.3 - show.clock * 0.08, 6.5 * tall, 1.6 * tall);
    } else {
      focus.copy(p.p).y += 2 * big;
      if (at && far < 18) {
        focus.lerp(tmp.copy(at).setY(at.y + 1.6), near < 0.5 ? 0.45 : 0.2);
      }
      if (show.snap) {
        show.yaw = p.yaw + 0.75;
      }
      show.yaw += wrap(p.yaw + 0.75 - show.yaw) * (1 - Math.exp(-1.6 * raw)) + raw * 0.14;
      place(focus, show.yaw, 5.2 * big + Math.min(far, 18) * 0.25, 1.7 * big);
    }
  } else {
    const big = p.scale || 1;
    focus.copy(p.p).y += 1.9 * big;
    // round to the front of the dancer
    place(focus, p.yaw + Math.PI - 0.7 + show.dance * 0.35, (6.4 - show.dance * 0.45) * big, 0.9 * big);
  }
  if (show.snap) {
    c.position.copy(want);
    show.look ||= V();
    show.look.copy(focus);
    show.snap = false;
  }
  c.position.lerp(want, 1 - Math.exp(-5 * raw));
  show.look.lerp(focus, 1 - Math.exp(-9 * raw));
  c.up.set(0, 1, 0);
  c.lookAt(show.look);
  lens(show.dance < 0 ? 52 : 46);
  G.fx?.camera?.(c);
  return true;
}
// the dance they bought, else one by the score
function celebrate(r) {
  const own = danceKey(r.actor.look.dance);
  if (own) {
    Object.assign(r.state, { play: 'dance', dance: own });
  } else {
    r.m.anim.emote(DANCES[(show.clip.score | 0) % DANCES.length]);
  }
}
function play(raw, dt) {
  const clip = show.clip,
    end = clip.frames.at(-1).t;
  if (show.dance < 0) {
    const close = clip.kills.some((k) => show.t > k.t - 0.35 && show.t < k.t + 0.4);
    G.slow = close ? 0.22 : 0.65;
    show.t += raw * G.slow;
    while (show.ev < clip.events.length && clip.events[show.ev].t <= show.t) {
      fire(clip.events[show.ev++]);
    }
    pose(Math.min(show.t, end), raw * G.slow);
    if (show.t >= end) {
      show.dance = 0;
      show.snap = true;
      G.slow = 1;
      for (const [id, r] of show.rigs) {
        endShow(r);
        if (id !== clip.hero && !r.alive) {
          r.m.g.visible = false;
        }
      }
      Ends.begin();
      Ends.end();
      const r = show.rigs.get(clip.hero),
        p = r.p;
      r.m.anim.revive();
      arm(r, null);
      p.p.y = G.world.ground(p.p.x, p.p.z, p.p.y + 0.5);
      p.v.set(0, 0, 0);
      r.m.g.position.copy(p.p);
      r.m.g.visible = true;
      Object.assign(r.state, { v: p.v, move: 'ground', fire: false, gun: null, pitch: 0, play: null });
      celebrate(r);
      G.audio?.play?.('win', { own: true });
      G.fx?.confetti?.(tmp.copy(p.p).setY(p.p.y + 3), 40);
    }
  } else {
    const r = show.rigs.get(clip.hero);
    r.m.tick(raw, r.state);
    // an emote ends by itself, so ask again
    if (!r.state.play && !r.m.anim.emoting()) {
      celebrate(r);
    }
    if ((show.dance += raw) > DANCE) {
      stop();
    }
  }
}

function build() {
  box = document.createElement('div');
  box.id = 'rp-box';
  box.hidden = true;
  box.innerHTML =
    '<i class="rp-top"></i><i class="rp-low"></i><div class="rp-card"><small>Play of the match</small><b></b></div><button class="btn white rp-skip" data-snd="press">Skip</button>';
  document.body.append(box);
  E = { name: box.querySelector('.rp-card b') };
  box.querySelector('.rp-skip').addEventListener('click', stop);
}

export function init(g) {
  G = g;
  G.replay = {
    get on() {
      return !!show;
    },
    // rules.js holds the results back while there is something to see
    busy: () => (!!show && performance.now() - show.at < 20000) || (G.phase == 'results' && !done && !!best && age > 1),
    camera,
    stop,
    // a gamepad button, with the same short wait as the keys
    skip: () => {
      if (show && performance.now() - show.at > 600) {
        G.audio?.ui?.('back');
        stop();
      }
    },
    // the stand in a shot belongs to, see js/weapons/shots.js
    owner: (id) => (show && typeof id === 'string' && id[0] == '~' ? show.rigs.get(id.slice(1))?.p : undefined),
  };
  build();
  addEventListener(
    'keydown',
    (e) => {
      if (!show || !['Escape', 'Space', 'Enter', 'NumpadEnter'].includes(e.code)) {
        return;
      }
      e.preventDefault();
      e.stopImmediatePropagation();
      if (!e.repeat && performance.now() - show.at > 600) {
        G.audio?.ui?.('back');
        stop();
      }
    },
    true,
  );
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      stop();
      if (G.phase == 'results') {
        done = true;
      }
    }
  });
  G.on('die', onDie);
  G.on('zdie', onZed);
  for (const k of ['shot', 'hurt', 'boom', 'act']) {
    G.on(k, (d) => note(k, d));
  }
}
export function reset() {
  stop();
  T = next = head = filled = age = 0;
  best = pending = null;
  done = false;
  events.length = 0;
  runs.clear();
  ZREF.fill(undefined);
}
export function update(g, dt) {
  if (!ON.includes(G.mode)) {
    return;
  }
  if (show) {
    const vm = G.cam.getObjectByName('viewmodel');
    if (vm) {
      vm.visible = false;
    }
    // never hold up the next match
    if (performance.now() - show.at > 20000) {
      return stop();
    }
    return play(G.raw || 0, dt);
  }
  if (done) {
    return;
  }
  T += dt;
  if (T >= next) {
    next = T + 1 / HZ;
    frame();
  }
  const over = G.phase == 'results';
  age = over ? age + (G.raw || 0) : 0;
  if (pending && (T >= grabAt || age > 0.9)) {
    capture();
  }
  if (over && age > 1.1) {
    if (best && !document.hidden && !G.screen) {
      try {
        start();
      } catch (e) {
        console.warn('replay', e);
        stop();
        done = true;
      }
    } else {
      done = true;
    }
  }
}
