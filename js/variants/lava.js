// Endless climb: the floor is rising lava, and a tower of discs, pads and ropes stands in it. Made from the seed, the same on
// every page. The discs are round posts of the map, so bodies and shots stop at them, and a broken one is gone for a while.
// Whoever touches the lava is out until the next round. The last one up, or the highest, takes the round.
import * as THREE from 'three';
import { G, V, arr, rng, clamp } from '../core.js';
import { Batch, mats } from '../world/build.js';

const ROUNDS = 3, CALM = 8, LONG = 120, PAUSE = 5, STEP = 2.2, RING = 6.6, DISC = 1.75, BACK = 14, LATE = 6;
const num = x => typeof x == 'number' && isFinite(x);
const fromHost = from => from === G.me || G.net?.hostId == null || from === G.net.hostId;

let X = null, S = null, tower = null, hooked = false, E = null;
const A = V(), B = V(), C = V();
const fresh = () => ({ round: 0, phase: 'wait', t0: 0, end: 0, out: new Set(), wins: new Map(), best: new Map() });

// how high the lava stands
const level = () => {
  if (!S?.round) return -1;
  const s = Math.max(0, (S.phase == 'end' ? S.end - PAUSE : G.time) - S.t0 - CALM);
  return -.6 + .32 * s + .0025 * s * s;
};

// ---------- the tower ----------
// the clearest place near the middle
function clearest() {
  let best = [0, 0], top = 1e9;
  const b = G.world.bounds;
  for (let x = -14; x <= 14; x += 7) for (let z = -14; z <= 14; z += 7) {
    if (Math.abs(x) + RING + 3 > b.x || Math.abs(z) + RING + 3 > b.z) continue;
    let n = Math.hypot(x, z) * .6;
    for (let a = 0; a < 16; a++) for (let y = 1; y < 36; y += 3) if (G.world.solid(x + Math.cos(a * .393) * RING, y, z + Math.sin(a * .393) * RING)) n++;
    if (n < top) { top = n; best = [x, z]; }
  }
  return best;
}
function discMesh(r, c, spring) {
  const b = new Batch();
  b.cyl(c, r, r * .92, .34, 0, -.17, 0, .07, 18);
  b.cyl('#fff6e6', r * .82, r * .82, .06, 0, .01, 0, 0, 18);
  b.cyl('#3b2b66', r * .6, r * .3, .34, 0, -.5, 0, .05, 12);
  for (let i = 0; i < 6; i++) b.box('#ffcb1f', .22, .16, .22, Math.cos(i * 1.047) * r * .93, -.18, Math.sin(i * 1.047) * r * .93, .03, -i * 1.047);
  if (spring) { b.cyl('#2a2233', .85, .92, .16, 0, .1, 0, .04, 16); b.cyl('#4be1ff', .7, .7, .12, 0, .2, 0, .03, 16); }
  return b.mesh(mats.decor, true);
}
function build(seed, at) {
  drop();
  const f = rng(seed ^ 0x1a7a), map = G.world.map, [cx, cz] = at || clearest(), lid = (map.roof || 58) - 5;
  const levels = Math.max(5, Math.min(18, Math.floor((lid - STEP) / STEP))), a0 = f() * 6.28;
  tower = { cx, cz, discs: [], ropes: [], pads: [], top: 0, map };
  const COL = ['#ee2f78', '#ff8a1e', '#ffcb1f', '#35c46a', '#2f6df6', '#7c3df0'];
  const add = (x, z, y, r, spring) => {
    const d = { i: tower.discs.length, x, z, y, r, hp: 2, until: 0, post: { x, z, r, y: y - .55, h: y }, mesh: discMesh(r, COL[tower.discs.length % 6], spring), pad: null };
    d.mesh.position.set(x, y, z);
    X.layer.add(d.mesh);
    map.posts.push(d.post);
    if (spring) { d.pad = { p: V(x, y, z), r: .9, up: 17.5 * Math.sqrt(G.air) }; map.pads.push(d.pad); tower.pads.push(d.pad); }
    tower.discs.push(d);
    return d;
  };
  // two ways round, opposite each other
  const ways = [[], []];
  for (let i = 0; i < levels; i++) for (let w = 0; w < 2; w++) {
    const a = a0 + i * .86 + w * Math.PI, r = RING + (f() - .5) * .8;
    ways[w].push(add(cx + Math.cos(a) * r, cz + Math.sin(a) * r, STEP + i * STEP, DISC + (f() - .5) * .3, i % 6 == 3 + w));
  }
  tower.top = STEP + levels * STEP;
  add(cx, cz, tower.top, 4.4, false).hp = 1e9;
  // ropes from one way up to the other
  const b = new Batch();
  for (let j = 4; j < levels; j += 3) {
    const w = (j / 3 | 0) % 2, up = ways[w][j], low = ways[1 - w][j - 3];
    const x = (up.x + low.x) / 2, z = (up.z + low.z) / 2, y0 = low.y - .4, y1 = up.y + 1.6;
    tower.ropes.push({ x, z, y0, y1 });
    b.beam('#c9935a', .11, [x, y0, z], [x, y1 + 1.4, z], .04, 6);
    for (let y = y0 + .5; y < y1; y += 1.1) b.ball('#8d5a2e', .22, x, y, z, .035, .7, 8);
    b.beam('#3b2b66', .09, [x, y1 + 1.4, z], [up.x, y1 + 1.4, up.z], .03, 6);
    b.beam('#3b2b66', .11, [up.x, up.y, up.z], [up.x, y1 + 1.4, up.z], .03, 6);
  }
  tower.rig = b.mesh(mats.decor, true);
  // the flag on top
  const g = new Batch();
  g.cyl('#fff6e6', .1, .12, 4, cx, tower.top + 2, cz, .04, 8);
  g.box('#ee2f78', 1.6, .9, .1, cx + .85, tower.top + 3.5, cz, .05);
  g.ball('#ffcb1f', .22, cx, tower.top + 4.1, cz, .04);
  tower.flag = g.mesh(mats.decor, true);
  tower.lava = lavaMesh();
  X.layer.add(tower.rig, tower.flag, tower.lava);
}
function lavaMesh() {
  const cv = document.createElement('canvas'), c = cv.getContext('2d'), f = rng(7);
  cv.width = cv.height = 128;
  c.fillStyle = '#ff5a1f'; c.fillRect(0, 0, 128, 128);
  for (const [col, n, r] of [['#ff8a1e', 22, 15], ['#ffcb1f', 13, 8], ['#c81f3a', 14, 9]]) {
    c.fillStyle = col;
    for (let i = 0; i < n; i++) {
      const x = f() * 128, y = f() * 128, s = r * (.5 + f() * .7);
      for (const dx of [-128, 0, 128]) for (const dy of [-128, 0, 128]) { c.beginPath(); c.ellipse(x + dx, y + dy, s, s * .65, 0, 0, 6.3); c.fill(); }
    }
  }
  const t = new THREE.CanvasTexture(cv), b = G.world.bounds;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.repeat.set(b.x / 7, b.z / 7);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(b.x * 2 + 8, b.z * 2 + 8).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: t, side: THREE.DoubleSide }));
  m.position.y = -1;
  m.frustumCulled = false;
  return m;
}
function standing(d, on) {
  const L = tower.map.posts, i = L.indexOf(d.post);
  if (on && i < 0) L.push(d.post); else if (!on && i >= 0) L.splice(i, 1);
  if (d.pad) {
    const P = tower.map.pads, j = P.indexOf(d.pad);
    if (on && j < 0) P.push(d.pad); else if (!on && j >= 0) P.splice(j, 1);
  }
}
function drop() {
  if (!tower) return;
  for (const d of tower.discs) { standing(d, false); d.mesh.removeFromParent(); d.mesh.traverse(m => m.geometry?.dispose()); }
  for (const o of [tower.rig, tower.flag, tower.lava]) { o.removeFromParent(); o.traverse(m => m.geometry?.dispose()); }
  tower.lava.material.map.dispose();
  tower.lava.material.dispose();
  tower = null;
}
function breaks(d, until) {
  if (d.until) return;
  d.until = until;
  standing(d, false);
  d.mesh.visible = false;
  A.set(d.x, d.y - .2, d.z);
  X.sound('boom', A);
  for (let i = 14; i--;) G.fx?.cube?.({ p: A.clone().add(B.set((Math.random() - .5) * d.r * 2, 0, (Math.random() - .5) * d.r * 2)), v: V((Math.random() - .5) * 8, Math.random() * 6, (Math.random() - .5) * 8), s: .15 + Math.random() * .25, c: i % 2 ? '#fff6e6' : '#ee2f78', life: 1.2, g: 22 });
}
function mend() {
  for (const d of tower.discs) {
    d.until = 0; if (d.r < 4) d.hp = 2;
    d.mesh.visible = true; d.mesh.scale.setScalar(1);
    standing(d, true);
  }
}

// ---------- the host breaks them ----------
function wear(d, n) {
  if (d.until || (d.hp -= n) > 0) return;
  X.send('lbreak', { i: d.i, n: Math.round((G.time + BACK) * 10) });
}
const live = () => X && tower && X.host && G.phase == 'play' && S.phase == 'climb';
function onBoom(d) {
  if (!live() || !Array.isArray(d.p) || !(d.r > 0) || d.w == 'suck') return;
  A.fromArray(d.p);
  for (const q of tower.discs) {
    const flat = Math.max(0, Math.hypot(A.x - q.x, A.z - q.z) - q.r);
    if (Math.hypot(flat, A.y - q.y + .25) < Math.min(d.r, 8) * .65) wear(q, 1);
  }
}
function onShot(d) {
  if (!live() || !Array.isArray(d.o) || !Array.isArray(d.d) || typeof d.x == 'string') return;
  const D = G.weapons?.defs?.[d.w];
  if (!D || !D.melee && D.speed != Infinity) return;
  A.fromArray(d.o); B.fromArray(d.d).normalize();
  const reach = D.melee ? 5 : Math.min(D.range || 40, 90);
  let best = null, near = reach;
  for (const q of tower.discs) {
    if (q.until || Math.abs(B.y) < 1e-4) continue;
    const t = (q.y - .25 - A.y) / B.y;
    if (t > 0 && t < near && Math.hypot(A.x + B.x * t - q.x, A.z + B.z * t - q.z) < q.r) { near = t; best = q; }
  }
  if (best) wear(best, .15);
}

// ---------- rounds, the host ----------
const alive = () => X.people().filter(p => p.alive && !S.out.has(p.id));
function next() {
  X.send('lround', { i: S.round + 1, n: Math.round(G.time * 10) });
}
function finish(left) {
  let win = left.length == 1 ? left[0] : null;
  if (!win) {
    let top = -1e9;
    for (const p of X.people()) { const h = S.best.get(p.id) ?? -1; if (h > top) { top = h; win = p; } }
  }
  if (win) X.add(win.id, 25, arr(win.p));
  X.send('lend', { i: S.round, a: win?.id, n: Math.round((G.time + PAUSE) * 10) });
}
function run() {
  if (!S.round) return next();
  if (S.phase == 'end') { if (G.time >= S.end && S.round < ROUNDS) next(); return; }
  for (const p of X.people()) if (p.alive && !S.out.has(p.id)) S.best.set(p.id, Math.max(S.best.get(p.id) ?? 0, p.p.y));
  if (G.time - S.t0 < 3) return;
  const left = alive();
  if (left.length <= (X.people().length > 1 ? 1 : 0) || G.time - S.t0 > LONG || level() > tower.top + 4) finish(left);
}
function over(last) {
  if (!S) return last ? { win: [] } : null;
  if (!last && !(S.round >= ROUNDS && S.phase == 'end' && G.time >= S.end)) return null;
  let top = -1, win = [];
  for (const p of X.people()) {
    const n = (S.wins.get(p.id) || 0) * 1000 + (S.best.get(p.id) || 0);
    if (n > top) { top = n; win = [p.id]; } else if (n == top) win.push(p.id);
  }
  return { win };
}

// ---------- everybody ----------
function update(dt) {
  if (!S || !tower) return;
  const h = level(), t = performance.now() / 1000;
  tower.lava.position.y = Math.max(-1, h + Math.sin(t * 2.2) * .06);
  tower.lava.visible = h > -.4;
  tower.lava.material.map.offset.set(t * .015 % 1, Math.sin(t * .3) * .08);
  for (const d of tower.discs) {
    if (!d.until) continue;
    if (G.time >= d.until) { d.until = 0; d.hp = 2; standing(d, true); d.mesh.visible = true; d.mesh.scale.setScalar(.05); }
  }
  for (const d of tower.discs) if (d.mesh.scale.x < 1) d.mesh.scale.setScalar(Math.min(1, d.mesh.scale.x + dt * 4));
  if (dt <= 0 || G.phase != 'play') return;
  if (S.phase == 'climb') {
    if (h > 0 && Math.random() < dt * 14) {
      const b = G.world.bounds;
      G.fx?.puff?.({ p: V((Math.random() * 2 - 1) * b.x, h + .1, (Math.random() * 2 - 1) * b.z), v: V(0, 2, 0), s: .3, grow: .2, c: '#ffcb1f', c2: '#ff5a1f', heat: 1.3, life: .6 });
    }
    // touching it: whoever owns the player says so
    for (const p of G.players.values()) {
      if (!p.alive || p.dummy || !G.mine(p) || p.p.y >= h - .15) continue;
      p.safe = 0;
      G.fx?.confetti?.(p.p, 8);
      X.sound('splash', p.p);
      G.rules.hit(p, 999, { w: 'fall' });
    }
  }
  if (X.host) run();
}

// ---------- climbing ----------
const plans = new Map();
// a bot jumps from disc to disc by itself, the ways to walk know nothing of them
function aim(p) {
  let o = plans.get(p.id);
  if (!o) plans.set(p.id, o = { go: V(), at: null, fire: undefined, run: true, d: null, think: 0 });
  if (G.time < o.think && o.d && !o.d.until && o.think - G.time < 1) return o;
  o.think = G.time + .35;
  const y = p.p.y;
  let best = null, top = 1e9;
  for (const d of tower.discs) {
    if (d.until) continue;
    const up = d.y - y;
    if (up < .6 || up > 3.4) continue;
    const far = Math.hypot(d.x - p.p.x, d.z - p.p.z), s = far - up + (d === o.d ? -2 : 0);
    if (s < top) { top = s; best = d; }
  }
  if (!best && y < tower.top - .5) for (const d of tower.discs) {
    if (d.until || d.y > Math.max(y + 3.4, STEP)) continue;
    const s = Math.hypot(d.x - p.p.x, d.z - p.p.z) - d.y;
    if (s < top) { top = s; best = d; }
  }
  o.d = best || tower.discs[tower.discs.length - 1];
  o.go.set(o.d.x, o.d.y, o.d.z);
  return o;
}
function bot(b) {
  if (!tower || S.phase != 'climb') return null;
  const o = aim(b);
  o.at = null;
  for (const q of X.people()) if (q !== b && q.alive && q.p.distanceToSquared(b.p) < 196 && Math.abs(q.p.y - b.p.y) < 5) { o.at = q; break; }
  o.fire = !!o.at && G.time % 2.5 < .7;
  // waiting on the top is not being stuck
  const m = b.p.y > tower.top - .6 && G.bots.brain?.(b.id);
  if (m) m.idle = G.time + .5;
  return o;
}
function hop(p, v) {
  const o = aim(p), d = o.d, dx = d.x - p.p.x, dz = d.z - p.p.z, l = Math.hypot(dx, dz) || 1, up = d.y - p.p.y, g = 25 * G.grav;
  if (p.ground) {
    if (up < .4 && l < d.r) return;
    // under it: step out first, or the head hits it
    const under = up > 1 && l < d.r + .6;
    const s = under ? -8 : 9;
    v.x = dx / l * s; v.z = dz / l * s;
    if (!under && up <= 3.4 && l < d.r + 5.5) {
      v.y = Math.sqrt(2 * g * (Math.max(up, 0) + 1.3));
      const t = v.y / g + Math.sqrt(2 * 1.3 / g), k = Math.min(11, l / t);
      v.x = dx / l * k; v.z = dz / l * k;
    }
  } else if (p.p.y > d.y - 1.2 || l > d.r + .9) {
    const k = Math.min(10, l * 2.6);
    v.x = dx / l * k; v.z = dz / l * k;
  }
  // falling short: the jets
  if (!p.ground && up > .2 && v.y < 2 && l < 5 && p.fuel > .05) { v.y = Math.min(9, v.y + 2.5); p.fuel = Math.max(0, p.fuel - .012); }
}
function move(p, v, dt) {
  if (!tower || !p.alive) return;
  for (const r of tower.ropes) {
    const dx = r.x - p.p.x, dz = r.z - p.p.z;
    if (dx * dx + dz * dz > 1.5 || p.p.y < r.y0 - 2.4 || p.p.y > r.y1) continue;
    const I = G.input, me = p.id === G.me;
    if (me && I?.slide) continue;
    if (p.bot || I?.fwd > 0 || I?.jump) { v.y = 7.5; v.x *= .85; v.z *= .85; } else v.y = Math.max(v.y, -1.5);
    return;
  }
  if (p.bot && !p.dummy && S.phase == 'climb') hop(p, v);
}

// ---------- the screen ----------
function hud(root) {
  const box = document.createElement('div');
  box.className = 'm3-pill m3-lava';
  box.innerHTML = '<span></span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M13 2c1 5 7 7 7 13a8 7 0 0 1-16 0c0-3 2-5 3-7 0 2 1 3 2 3 2-2 1-6 4-9Z" fill="#ff5a1f" stroke="#1c1230" stroke-width="1.8"/></svg><b></b>';
  root.append(box);
  E = { box, round: box.firstChild, gap: box.lastChild };
}
const set = (e, v) => { if (e._t !== v) { e._t = v; e.textContent = v; } };
function draw() {
  if (!E || !S) return;
  const me = G.self(), h = level(), wait = Math.ceil(S.t0 + CALM - G.time);
  set(E.round, `${Math.max(1, S.round)}/${ROUNDS}`);
  set(E.gap, S.phase == 'climb' && wait > 0 ? String(wait) : me?.alive ? Math.max(0, Math.round(me.p.y - h)) + ' m' : alive().length + ' left');
  E.box.classList.toggle('m3-hot', !!me?.alive && S.phase == 'climb' && wait <= 0 && me.p.y - h < 4);
}

export default {
  plain: false,
  delay: 1.5,
  start(x) {
    X = x; S = fresh();
    plans.clear();
    build(X.seed);
    if (!hooked) { hooked = true; G.on('boom', onBoom); G.on('shot', onShot); }
  },
  stop() {
    drop();
    E?.box.remove();
    E = X = S = null;
    plans.clear();
  },
  update,
  onDie(d) {
    if (!S?.round || S.phase != 'climb') return;
    S.out.add(d.id);
    const by = d.by != null && d.by !== d.id && G.players.get(d.by);
    if (by && X.host) X.add(by.id, 10, d.p);
  },
  // shoving is the point, hurting less so
  allow(to, by, d) {
    if (by && by !== to && by.id !== to.id) d.dmg *= .3;
    return true;
  },
  respawn(p) {
    if (!tower) return;
    if (S.out.has(p.id) || S.phase == 'end' || S.phase == 'climb' && level() > LATE) return false;
    // on the ground round the foot, or on the first discs once the lava is there
    const f = Math.random() * 6.28, b = G.world.bounds;
    if (level() < -.2) for (let i = 0; i < 24; i++) {
      const a = f + i * .7, r = RING + 3 + i % 4, x = clamp(tower.cx + Math.cos(a) * r, 1 - b.x, b.x - 1), z = clamp(tower.cz + Math.sin(a) * r, 1 - b.z, b.z - 1);
      const at = V(x, G.world.ground(x, z, 2) + .02, z);
      if (G.world.free(at)) return { p: at, yaw: Math.atan2(x - tower.cx, z - tower.cz) };
    }
    const safe = tower.discs.filter(d => !d.until && d.y > level() + 1).sort((a, c) => a.y - c.y)[Math.random() * 3 | 0] || tower.discs[tower.discs.length - 1];
    return { p: V(safe.x, safe.y + .05, safe.z), yaw: Math.atan2(safe.x - tower.cx, safe.z - tower.cz) };
  },
  move,
  over,
  bot,
  hud,
  draw,
  snapshot() {
    if (!S) return null;
    return {
      at: [tower.cx, tower.cz], r: S.round, ph: S.phase, t0: S.t0, end: S.end, out: [...S.out], wins: [...S.wins], best: [...S.best].map(([k, v]) => [k, +v.toFixed(1)]),
      gone: tower.discs.filter(d => d.until).map(d => [d.i, d.until]),
    };
  },
  restore(s) {
    if (!S || !s) return;
    if (Array.isArray(s.at) && num(s.at[0]) && num(s.at[1]) && (s.at[0] != tower.cx || s.at[1] != tower.cz)) build(X.seed, [s.at[0], s.at[1]]);
    S.round = clamp(s.r | 0, 0, ROUNDS);
    S.phase = ['wait', 'climb', 'end'].includes(s.ph) ? s.ph : 'wait';
    S.t0 = num(s.t0) ? s.t0 : G.time;
    S.end = num(s.end) ? s.end : 0;
    const pairs = l => (Array.isArray(l) ? l.filter(e => Array.isArray(e) && typeof e[0] == 'string' && num(e[1])) : []);
    S.out = new Set((Array.isArray(s.out) ? s.out : []).filter(k => typeof k == 'string'));
    S.wins = new Map(pairs(s.wins));
    S.best = new Map(pairs(s.best));
    mend();
    for (const e of Array.isArray(s.gone) ? s.gone : []) if (Array.isArray(e) && tower.discs[e[0]] && num(e[1])) breaks(tower.discs[e[0]], e[1]);
  },
  on: {
    lround(d, from) {
      if (!S || !fromHost(from) || !(d.i >= 1 && d.i <= ROUNDS)) return;
      Object.assign(S, { round: d.i, phase: 'climb', t0: (d.n || 0) / 10 });
      S.out.clear();
      S.best.clear();
      plans.clear();
      mend();
      X.say('Climb', 'Round ' + d.i);
      X.sound('countdown');
      for (const p of G.players.values()) if (G.mine(p) && !p.dummy) G.rules.respawn(p);
    },
    lbreak(d, from) {
      const q = tower?.discs[d.i];
      if (q && q.r < 4 && fromHost(from)) breaks(q, (d.n || 0) / 10);
    },
    lend(d, from) {
      if (!S || !fromHost(from) || d.i != S.round || S.phase != 'climb') return;
      S.phase = 'end';
      S.end = (d.n || 0) / 10;
      const w = G.players.get(d.a);
      if (w) {
        S.wins.set(w.id, (S.wins.get(w.id) || 0) + 1);
        X.say(w.id === G.me ? 'You win the round' : w.name + ' wins', '');
        G.fx?.confetti?.(A.copy(w.p).setY(w.p.y + 3), 40);
      } else X.say('Nobody made it', '');
      X.sound(w?.id === G.me ? 'win' : 'crown');
    },
  },
};
