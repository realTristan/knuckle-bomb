// Prop hide: half of the people are things of the map, the others hunt them. Time to hide first, with the hunters' eyes
// shut, then the hunt. Things of the same kinds stand all over (from the seed, the same on every page), and a hunter
// who shoots one pays with health. Sides swap every round.
import * as THREE from 'three';
import { G, V, clamp } from '../core.js';
import { KINDS } from '../world/props.js';
import { Many, material } from '../world/props.look.js';
import { Vinyl } from '../world/soft.js';
import { mats } from '../world/build.js';

const ROUNDS = 4, HIDE = 15, HUNT = 75, PAUSE = 5, CHANGES = 3, WHISTLE = 13, SEATS = 8, HARM = 7;
const ALWAYS = ['crate', 'barrel', 'cone', 'trash'], FROM_MAP = ['gas', 'hydrant', 'vend', 'pump', 'bell', 'ball', 'tire'];
const NAMES = { crate: 'Crate', barrel: 'Barrel', cone: 'Cone', trash: 'Bin', gas: 'Gas bottle', hydrant: 'Hydrant', vend: 'Machine', pump: 'Pump', bell: 'Bell', ball: 'Ball', tire: 'Tyres' };
const SIZE = k => (k == 'crate' ? { w: 1.2, h: 1.25 } : KINDS[k]);
const num = x => typeof x == 'number' && isFinite(x);
const fromHost = from => from === G.me || G.net?.hostId == null || from === G.net.hostId;

let X = null, S = null, world = null, hooked = false, E = null, blind = null, snapT = 0, wobbles = 0;
const EYE = V(), AIM = V(), used = new Set();
const A = V(), B = V(), C = V(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), R = new THREE.Quaternion(), UP = V(0, 1, 0), FWD = V(0, 0, 1), ONE = V(1, 1, 1);
const fresh = () => ({ round: 0, phase: 'wait', until: 0, hide: [], out: new Set(), forms: new Map(), wins: new Map(), hiderWon: false, anchor: new Map(), heard: new Map(), beat: new Map(), hurt: new Map(), shown: new Map() });

const hider = p => !!S && S.hide.includes(p.id);
const hunting = () => S?.phase == 'hunt';

// ---------- the things ----------
function crates(n, mat) {
  const b = new Vinyl();
  b.cushion('#d9952f', 1.1, 1.1, 1.1, 0, .6, 0, { r: .08, puff: .02, seg: 4 });
  for (const y of [.08, 1.14]) b.cushion('#9a5f22', 1.22, .16, 1.22, 0, y, 0, { r: .05, puff: 0, seg: 3 });
  for (const x of [-.54, .54]) for (const z of [-.54, .54]) b.cushion('#9a5f22', .17, 1.1, .17, x, .61, z, { r: .05, puff: 0, seg: 3 });
  for (const s of [1, -1]) { b.tube('#ffb52e', .07, [-.45, .18, .57 * s], [.45, 1.04, .57 * s], .025, 6); b.tube('#ffb52e', .07, [.57 * s, .18, -.45], [.57 * s, 1.04, .45], .025, 6); }
  const o = b.mesh(mat), g = o.geometry, ink = o.children[0]?.geometry;
  const all = [new THREE.InstancedMesh(g, mat, n), ink && new THREE.InstancedMesh(ink, mats.ink, n)].filter(Boolean);
  const none = new THREE.Matrix4().makeScale(0, 0, 0);
  for (const t of all) { t.frustumCulled = false; t.instanceMatrix.setUsage(THREE.DynamicDrawUsage); X.layer.add(t); }
  const m = {
    set(i, x) { for (const t of all) { t.setMatrixAt(i, x); t.instanceMatrix.needsUpdate = true; } },
    hide(i) { m.set(i, none); },
    drop() { for (const t of all) { t.removeFromParent(); t.geometry.dispose(); t.dispose(); } },
  };
  for (let i = 0; i < n; i++) m.hide(i);
  return m;
}
// x, z, kind and turn follow from the seed alone, the height from what stands there now
function build() {
  drop();
  const f = X.rng(X.seed ^ 0x9a0b), W = G.world, b = W.bounds, starts = W.spawns;
  const kinds = [...new Set([...ALWAYS, ...(W.map.props || []).map(q => q.k).filter(k => FROM_MAP.includes(k))])];
  const list = [], n = clamp(Math.round(b.x * b.z * 4 / 100), 28, 64);
  for (let i = 0; i < n * 2 && list.length < n; i++) {
    const a = f(), c = f(), d = f(), e = f(), g = f();
    const s = starts[c * starts.length | 0], near = i % 2 == 0 && s;
    const x = clamp(near ? s.x + (d - .5) * 14 : (d * 2 - 1) * b.x, 2 - b.x, b.x - 2), z = clamp(near ? s.z + (e - .5) * 14 : (e * 2 - 1) * b.z, 2 - b.z, b.z - 2);
    if (list.some(q => Math.hypot(q.x - x, q.z - z) < 1.7)) continue;
    list.push({ k: kinds[a * kinds.length | 0], x, z, y: 0, y0: near ? s.y + 1.5 : c < .7 ? 3 : 14, yaw: g * 6.28, wob: 0, mesh: null, at: 0 });
  }
  const mat = material(), sets = new Map();
  for (const k of kinds) {
    const mine = list.filter(q => q.k == k), mesh = k == 'crate' ? crates(mine.length + SEATS, mat) : new Many(X.layer, k, '', mine.length + SEATS, mat);
    sets.set(k, { mesh, base: mine.length });
    mine.forEach((q, i) => { q.mesh = mesh; q.at = i; });
  }
  world = { kinds, list, sets, mat };
  snapT = 0;
}
function drop() {
  if (!world) return;
  for (const s of world.sets.values()) s.mesh.drop();
  world.mat.dispose();
  world = null;
}
function pose(x, y, z, yaw, tilt = 0) {
  Q.setFromAxisAngle(UP, yaw);
  if (tilt) Q.multiply(R.setFromAxisAngle(FWD, tilt));
  return M.compose(A.set(x, y, z), Q, ONE);
}
function settle(dt) {
  const all = (snapT -= dt) < 0;
  if (all) snapT = .6;
  for (const q of world.list) {
    if (!all && !q.wob) continue;
    if (all) q.y = G.world.ground(q.x, q.z, q.y0);
    q.wob = Math.max(0, q.wob - dt * 2.5);
    q.mesh.set(q.at, pose(q.x, q.y, q.z, q.yaw, Math.sin(q.wob * 18) * q.wob * .25));
  }
}
// every thing that is only a thing: ours and those of the map that still stand
function* things() {
  for (const q of world.list) yield q;
  for (const q of G.props?.list || []) {
    if (q.s || !SIZE(q.k)) continue;
    const at = q.o?.p || q;
    yield { k: q.k, x: at.x, y: at.y, z: at.z, real: true };
  }
}
// the nearest thing along a ray, { q, t }
function along(o, d, max, wide = 0, only = null) {
  let best = null, near = max;
  for (const q of things()) {
    const K = SIZE(q.k);
    B.set(q.x, q.y + K.h / 2, q.z).sub(o);
    const t = B.dot(d), r = Math.max(K.w, K.h) * .45 + wide;
    if (t < 0 || t > near || B.lengthSq() - t * t > r * r || only && !only(q)) continue;
    near = t; best = q;
  }
  return best && { q: best, t: near };
}

// ---------- hiding a monke ----------
function disguise(p, on) {
  p.disguised = on;
  const m = G.monkes?.get?.(p.id);
  if (!m) return;
  if (on && m.g.parent) m.g.removeFromParent();
  else if (!on && !m.g.parent) G.scene.add(m.g);
}
function looks(dt) {
  let mine = false;
  used.clear();
  for (const p of G.players.values()) {
    const i = S.hide.indexOf(p.id), form = S.forms.get(p.id), on = i >= 0 && i < SEATS && !!form && p.alive && S.phase != 'wait';
    if (!on) { if (p.disguised) disguise(p, false); S.shown.delete(p.id); continue; }
    disguise(p, true);
    const set = world.sets.get(form.k);
    if (!set) continue;
    p.scale = clamp(SIZE(form.k).h / 2.5, .4, 1);
    let v = S.shown.get(p.id);
    if (!v) S.shown.set(p.id, v = p.p.clone());
    if (G.mine(p) || v.distanceToSquared(p.p) > 30) v.copy(p.p); else v.lerp(p.p, 1 - Math.exp(-dt * 20));
    const pace = Math.min(1, Math.hypot(p.v.x, p.v.z) / 8), hop = p.ground ? Math.abs(Math.sin(G.time * 11)) * pace * .14 : 0;
    set.mesh.set(set.base + i, pose(v.x, v.y + hop, v.z, (form.lock ?? p.yaw) + Math.PI, Math.sin(G.time * 11) * pace * .08));
    used.add(form.k + i);
    if (p.id === G.me) mine = true;
  }
  for (const [k, s] of world.sets) for (let i = 0; i < SEATS; i++) if (!used.has(k + i)) s.mesh.hide(s.base + i);
  G.thirdPerson = mine;
}
// from behind, so you see what you are
function pull(cam) {
  const me = G.self();
  if (!X || !me?.disguised || !me.alive) return;
  B.set(0, 0, 1).applyQuaternion(cam.quaternion);
  C.set(me.p.x, me.p.y + 2.2, me.p.z);
  const hit = G.world.ray(C, B, 6.4), far = hit ? Math.max(.4, hit.t - .4) : 6;
  cam.position.copy(C).addScaledVector(B, far);
  cam.position.y = Math.max(.5, cam.position.y);
}
function hook() {
  if (hooked) return;
  hooked = true;
  const hidden = G.powers?.hidden;
  if (hidden) G.powers.hidden = p => !!p?.disguised || hidden(p);
  const camera = G.fx?.camera;
  if (camera) G.fx.camera = cam => { pull(cam); camera.call(G.fx, cam); };
  G.on('shot', onShot);
  G.on('boom', onBoom);
}

// ---------- shooting the wrong thing ----------
function pay(p, q, n) {
  if (G.time - (S.hurt.get(p.id) ?? -9) < .4) return;
  S.hurt.set(p.id, G.time);
  if (!q.real) q.wob = 1;
  if (p.id === G.me) {
    G.fx?.pop?.('Only a ' + NAMES[q.k].toLowerCase(), V(q.x, q.y + SIZE(q.k).h + .6, q.z), 22, '#ff8a1e');
    X.sound('tap');
  }
  p.safe = 0;
  G.rules.hit(p, n, { by: p.id, w: 'spike' });
}
// a hider in the way takes the shot instead of the thing behind
const shields = (o, d, t) => S.hide.some(id => {
  const p = G.players.get(id);
  if (!p?.alive) return false;
  B.copy(p.p).y += 1.1 * p.scale;
  B.sub(o);
  const u = B.dot(d);
  return u > 0 && u < t + .6 && B.lengthSq() - u * u < .8;
});
const guilty = p => X && S && world && hunting() && G.phase == 'play' && p && G.mine(p) && p.alive && !hider(p);
function onShot(d) {
  const p = G.players.get(d.id);
  if (!guilty(p) || !Array.isArray(d.o) || !Array.isArray(d.d) || typeof d.x == 'string') return;
  const D = G.weapons?.defs?.[d.w];
  if (!D || !D.melee && D.speed != Infinity) return;
  const o = V().fromArray(d.o), dir = V().fromArray(d.d).normalize(), reach = D.melee ? 4.5 : Math.min(D.range || 40, 70);
  const found = along(o, dir, reach, D.melee ? .4 : 0);
  if (!found) return;
  const wall = G.world.ray(o, dir, found.t);
  if (wall && wall.t < found.t - .8 && !wall.post?.prop) return;
  if (!shields(o, dir, found.t)) pay(p, found.q, HARM);
}
function onBoom(d) {
  const p = G.players.get(d.by);
  if (!guilty(p) || !Array.isArray(d.p) || !(d.r > 0) || d.w == 'suck') return;
  const at = V().fromArray(d.p), r = Math.min(d.r, 10);
  if (S.hide.some(id => { const q = G.players.get(id); return q?.alive && at.distanceTo(q.p) < r + .5; })) return;
  for (const q of things()) if (Math.hypot(q.x - at.x, q.y + .6 - at.y, q.z - at.z) < r * .7) return pay(p, q, HARM * 2);
}

// ---------- rounds, the host ----------
function sides(round) {
  const ids = X.people().map(p => p.id).sort(), f = X.rng(X.seed ^ 0x51de);
  for (let i = ids.length - 1; i > 0; i--) { const j = f() * (i + 1) | 0; [ids[i], ids[j]] = [ids[j], ids[i]]; }
  const half = Math.max(1, Math.floor(ids.length / 2));
  return (round % 2 ? ids.slice(0, half) : ids.slice(half, half * 2)).slice(0, SEATS);
}
function phase(k, secs, n = 0) {
  X.send('pphase', { i: S.round, k, n: Math.round((G.time + secs) * 10), v: [n] });
}
function run() {
  if (!S.round || S.phase == 'end' && G.time >= S.until && S.round < ROUNDS) {
    if (G.time > .6) X.send('pround', { i: S.round + 1, n: Math.round((G.time + HIDE) * 10), l: sides(S.round + 1) });
    return;
  }
  if (S.phase == 'hide') { if (G.time >= S.until) phase('hunt', HUNT); return; }
  if (S.phase != 'hunt') return;
  const all = X.people(), hidden = all.filter(p => hider(p) && !S.out.has(p.id)), hunters = all.filter(p => !hider(p));
  const dead = hunters.length && hunters.every(p => S.out.has(p.id));
  let won = null;
  if (!hidden.length) won = 0; else if (G.time >= S.until || dead) won = 1;
  if (won === null) return;
  if (won) for (const p of hidden) X.add(p.id, 25, [+p.p.x.toFixed(2), +p.p.y.toFixed(2), +p.p.z.toFixed(2)]);
  else for (const p of hunters) X.add(p.id, 15);
  phase('end', PAUSE, won);
}
function over(late) {
  if (!S) return late ? { win: [] } : null;
  if (!late && !(S.round >= ROUNDS && S.phase == 'end' && G.time >= S.until)) return null;
  let top = -1, win = [];
  for (const p of X.people()) {
    const n = S.wins.get(p.id) || 0;
    if (n > top) { top = n; win = [p.id]; } else if (n == top) win.push(p.id);
  }
  return { win };
}

// ---------- everybody ----------
// what a hider looks at: a thing close by of another kind
function wanted(p) {
  const form = S.forms.get(p.id);
  if (!form) return null;
  AIM.set(0, 0, -1).applyQuaternion(G.cam.quaternion);
  const found = along(EYE.copy(G.cam.position), AIM, 16, .25, q => q.k != form.k && world.sets.has(q.k) && Math.hypot(q.x - p.p.x, q.z - p.p.z) < 9);
  return found?.q.k || null;
}
const lockNow = p => {
  const f = S.forms.get(p.id);
  if (f) X.ask('pfix', { a: p.id, i: f.lock == null ? 1 : 0, n: Math.round((p.yaw % 6.2832 + 6.2832) % 6.2832 * 100) });
};
function become(p) {
  const k = wanted(p);
  if (k && S.forms.get(p.id).left > 0) X.ask('pbe', { a: p.id, k });
}
function whistles() {
  const start = S.until - HUNT;
  S.hide.forEach((id, i) => {
    const p = G.players.get(id), n = Math.floor((G.time - start - 4 - i * 1.7) / WHISTLE);
    if (n < 0 || S.beat.get(id) === n) return;
    S.beat.set(id, n);
    if (!p?.alive) return;
    S.heard.set(id, G.time);
    X.sound('whistle', p.p);
  });
}
function update(dt) {
  if (!S || !world) return;
  settle(dt);
  looks(dt);
  const me = G.self(), I = G.input;
  if (hunting()) whistles();
  if (me?.alive && hider(me) && S.phase != 'end' && S.phase != 'wait' && G.canPlay() && I) {
    if (I.reloadHit) lockNow(me);
    if (I.useHit) become(me);
  }
  if (X.host) run();
}
function cover(on, secs) {
  if (on && !blind) {
    blind = document.createElement('div');
    blind.className = 'm3-blind';
    blind.innerHTML = '<svg viewBox="0 0 120 60" aria-hidden="true"><g fill="none" stroke="#fff6e6" stroke-width="7" stroke-linecap="round"><path d="M10 24q18 20 38 0M72 24q18 20 38 0"/><path d="M16 35l-6 9M29 39v11M42 35l6 9M78 35l-6 9M91 39v11M104 35l6 9"/></g></svg><b></b><span>They are hiding</span>';
    document.getElementById('hud')?.prepend(blind);
  }
  if (blind) {
    blind.hidden = !on;
    if (on) { const n = String(secs), b = blind.querySelector('b'); if (b.textContent != n) { b.textContent = n; X.sound('countdown'); } }
  }
}
function hud(root) {
  const box = document.createElement('div');
  box.className = 'm3-props';
  box.innerHTML = '<div class="m3-pill"><span class="m3-role"></span><b></b><i></i></div><div class="m3-btns"><button type="button" class="btn ink m3-lock" data-snd="press"><span></span><kbd>R</kbd></button><button type="button" class="btn yel m3-copy" data-snd="equip"><span></span><kbd>E</kbd></button></div><small></small>';
  root.append(box);
  const q = s => box.querySelector(s);
  E = { box, lockK: q('.m3-lock kbd'), copyK: q('.m3-copy kbd'), role: q('.m3-role'), time: q('b'), left: q('i'), btns: q('.m3-btns'), lock: q('.m3-lock span'), copy: q('.m3-copy'), text: q('.m3-copy span'), soon: q('small') };
  q('.m3-lock').onclick = () => { const me = G.self(); if (me?.alive && S && hider(me)) lockNow(me); };
  E.copy.onclick = () => { const me = G.self(); if (me?.alive && S && world && hider(me)) become(me); };
}
const set = (e, v) => { if (e._t !== v) { e._t = v; e.textContent = v; } };
const show = (e, v) => { if (e.hidden == v) e.hidden = !v; };
function draw() {
  if (!E || !S || !world) return;
  const me = G.self(), mine = !!me && hider(me), t = Math.max(0, Math.ceil(S.until - G.time)), form = me && S.forms.get(me.id);
  cover(!!me && !mine && S.phase == 'hide' && G.phase == 'play', t);
  set(E.role, mine ? 'Hide' : 'Hunt');
  set(E.time, S.phase == 'wait' ? '' : String(t));
  set(E.left, S.round ? S.hide.filter(id => !S.out.has(id) && G.players.has(id)).length + ' hidden' : '');
  const playing = mine && !!me.alive && (S.phase == 'hide' || S.phase == 'hunt');
  show(E.btns, playing);
  show(E.soon, playing && S.phase == 'hunt');
  if (!playing || !form) return;
  const k = form.left > 0 ? wanted(me) : null, i = S.hide.indexOf(me.id), since = G.time - (S.until - HUNT) - 4 - i * 1.7;
  set(E.lock, form.lock == null ? 'Lock' : 'Turn');
  set(E.lockK, G.input?.keyOf?.('reload') || 'R');
  set(E.copyK, G.input?.keyOf?.('use') || 'E');
  set(E.text, (k ? NAMES[k] : 'Copy') + ' ' + form.left);
  E.copy.classList.toggle('m3-off', !k);
  set(E.soon, S.phase == 'hunt' ? 'Whistle in ' + Math.ceil(since < 0 ? -since : WHISTLE - since % WHISTLE) : '');
}

// ---------- bots ----------
const minds = new Map();
function mind(b) {
  let o = minds.get(b.id);
  if (!o) minds.set(b.id, o = { go: V(), at: null, fire: false, run: true, round: 0, spot: null, next: 0, saw: null, sawT: -9, still: 0, swapped: false, sus: new Map(), check: null });
  if (o.round != S.round) Object.assign(o, { round: S.round, spot: null, next: 0, saw: null, sawT: -9, still: 0, sus: new Map(), check: null });
  return o;
}
const clear = (a, b) => {
  C.set(b.p.x - a.p.x, b.p.y + b.scale - a.p.y - 2.3 * a.scale, b.p.z - a.p.z);
  const d = C.length() || 1;
  return !G.world.ray(V(a.p.x, a.p.y + 2.3 * a.scale, a.p.z), C.divideScalar(d), d - .8);
};
function hideBot(b, o) {
  let near = null, far = 9;
  for (const p of X.people()) if (!hider(p) && p.alive) { const d = p.p.distanceTo(b.p); if (d < far) { far = d; near = p; } }
  // found out: off to another place
  const chased = hunting() && near && (G.time - (b.hurtT ?? -9) < 3 || far < 4 && G.time > o.still);
  if (!o.spot || chased) {
    let best = null, top = -1e9;
    for (let i = 0; i < 8; i++) {
      const q = world.list[Math.random() * world.list.length | 0];
      const s = Math.random() * 8 - Math.hypot(q.x - b.p.x, q.z - b.p.z) * .2 + (near ? Math.hypot(q.x - near.p.x, q.z - near.p.z) * .5 : 0);
      if (s > top) { top = s; best = q; }
    }
    o.spot = best; o.still = G.time + 6; o.swapped = false;
    o.next = G.time + (hunting() ? 7 : HIDE);
  }
  const q = o.spot, dx = q.x + 1.5, dz = q.z + .4, there = Math.hypot(b.p.x - dx, b.p.z - dz) < 2.2 || G.time > o.next && !chased;
  if (there) {
    o.go.copy(b.p); o.run = false;
    const f = S.forms.get(b.id);
    // look like the neighbour and hold still
    if (X.host && f) {
      if (!o.swapped && f.left > 0 && f.k != q.k && Math.hypot(q.x - b.p.x, q.z - b.p.z) < 6) { o.swapped = true; X.ask('pbe', { a: b.id, k: q.k }); }
      if (f.lock == null) X.ask('pfix', { a: b.id, i: 1, n: Math.round(q.yaw * 100) % 628 });
    }
  } else { o.go.set(dx, G.world.ground(dx, dz, q.y + 1.5), dz); o.run = true; }
  o.at = null; o.fire = false;
  if (!o.run) still(b);
  return o;
}
// or js/bots.js takes standing still for being stuck
const still = b => { const m = G.bots.brain?.(b.id); if (m) m.idle = G.time + .5; };
// A hunter knows nothing it could not see. A thing that moves in front of it gets more and more suspicious, one that
// stands still never does. Whistles only tell roughly where. The rest is guessing: it walks up to a thing and hits it,
// and a wrong guess costs it health like anybody's.
const LOOK = .4, SIGHT = 26, WIDE = .35, LOSE = 2.5, GUESS = { easy: .35, medium: .55, hard: .8 }, KEEN = { easy: .5, medium: 1, hard: 1.5 };
const ahead = (b, p) => (-Math.sin(b.yaw) * (p.x - b.p.x) - Math.cos(b.yaw) * (p.z - b.p.z)) / (Math.hypot(p.x - b.p.x, p.z - b.p.z) || 1);
const skill = k => k[G.net?.level || G.save.data.set.bots] || k.medium;
function watch(b, o) {
  for (const p of X.people()) {
    if (!hider(p) || !p.alive) continue;
    const d = p.p.distanceTo(b.p), pace = Math.hypot(p.v.x, p.v.z), was = o.sus.get(p.id) || 0;
    const moves = pace > .8 && d < SIGHT && (d < 3 || ahead(b, p.p) > WIDE) && clear(b, p);
    const now = moves ? was + LOOK * skill(KEEN) * Math.min(1, pace / 5) * (1.1 - d / SIGHT) : Math.max(0, was - LOOK * .2);
    o.sus.set(p.id, now);
    if (now >= 1) { o.sus.set(p.id, 0); o.saw = p; o.sawT = G.time; return; }
  }
}
// something close by to try: a real thing or a hider, all the same to it
function pick(b) {
  const l = [];
  for (const q of things()) { const d = Math.hypot(q.x - b.p.x, q.z - b.p.z); if (d < 11 && Math.abs(q.y - b.p.y) < 4) l.push(q); }
  for (const p of X.people()) if (hider(p) && p.alive && Math.hypot(p.p.x - b.p.x, p.p.z - b.p.z) < 11 && Math.abs(p.p.y - b.p.y) < 4) l.push(p);
  return l[Math.random() * l.length | 0] || null;
}
function strike(b, o) {
  const q = o.check, at = q.p || q;
  o.check = null;
  if (q.p) {
    if (!q.alive || Math.hypot(at.x - b.p.x, at.z - b.p.z) > 4.5) return;
    o.saw = q; o.sawT = G.time;
    G.rules.hit(q, 12, { by: b.id, w: 'spike' });
  } else if (X.host) pay(b, q, HARM);
  G.fx?.pop && X.sound("tap", b.p);
}
function huntBot(b, o) {
  if (S.phase != 'hunt') { o.go.copy(b.p); o.at = null; o.fire = false; o.run = false; still(b); return o; }
  if (G.time > o.still) { o.still = G.time + LOOK; if (!o.saw) watch(b, o); }
  if (o.saw?.alive && hider(o.saw) && G.time - o.sawT < LOSE) {
    const p = o.saw;
    o.at = p; o.fire = clear(b, p); o.run = true; o.check = null;
    o.go.copy(p.p);
    // out of sight and standing among other things: lost
    if (o.fire) o.sawT = G.time;
    return o;
  }
  if (o.saw) { o.saw = null; o.next = 0; }
  o.at = null; o.fire = false; o.run = true;
  if (o.check) {
    const at = o.check.p || o.check;
    o.go.copy(at);
    if (Math.hypot(at.x - b.p.x, at.z - b.p.z) < 3.2) strike(b, o);
    else if (G.time > o.next) o.check = null;
    return o;
  }
  // round the things, and towards where a whistle came from, roughly
  if (G.time > o.next || Math.hypot(o.go.x - b.p.x, o.go.z - b.p.z) < 2.5) {
    o.next = G.time + 7;
    if (b.hp > 35 && Math.random() < skill(GUESS) && (o.check = pick(b))) return o;
    let call = null, last = G.time - 6;
    for (const p of X.people()) { const t = S.heard.get(p.id) ?? -99; if (hider(p) && p.alive && t > last && p.p.distanceTo(b.p) < 35) { last = t; call = p; } }
    const q = call || world.list[Math.random() * world.list.length | 0], c = q.p || q, turn = Math.random() * 6.28, off = call ? 5 + Math.random() * 7 : 2;
    o.go.set(c.x + Math.sin(turn) * off, c.y, c.z + Math.cos(turn) * off);
  }
  return o;
}
function bot(b) {
  if (!S || !world || S.phase == 'wait' || S.phase == 'end') return null;
  return hider(b) ? hideBot(b, mind(b)) : huntBot(b, mind(b));
}

// what a new round gives every hider, the same on every page
function deal() {
  const f = X.rng(X.seed ^ Math.imul(S.round, 7919));
  S.forms = new Map(S.hide.map(id => [id, { k: world.kinds[f() * world.kinds.length | 0], left: CHANGES, lock: null }]));
}
const owns = (d, from) => G.players.get(d.a)?.owner === from;

export default {
  plain: false,
  asks: ['pbe', 'pfix'],
  start(x) {
    X = x; S = fresh();
    minds.clear();
    build();
    hook();
  },
  stop() {
    for (const p of G.players.values()) if (p.disguised) { disguise(p, false); p.scale = 1; }
    G.thirdPerson = false;
    drop();
    blind?.remove();
    E?.box.remove();
    E = blind = X = S = null;
    minds.clear();
  },
  update,
  onDie(d) {
    if (!S?.round || S.phase == 'end') return;
    S.out.add(d.id);
    const p = G.players.get(d.id), by = d.by != null && d.by !== d.id && G.players.get(d.by);
    if (p && hider(p)) {
      disguise(p, false);
      G.fx?.confetti?.(V().copy(p.p).setY(p.p.y + 1), 26);
      X.sound('pop', p.p);
      if (by) {
        if (by.id === G.me) X.say('Found one', p.name);
        else if (p.id === G.me) X.say('Found you', '');
        if (X.host) X.add(by.id, 10, d.p);
      }
    }
  },
  // nothing hurts while they hide, and only hunters hurt, only hiders
  allow(to, by) { return hunting() && hider(to) && !hider(by); },
  weapon(p) {
    if (S && (S.phase == 'hide' || hider(p) && S.phase != 'wait')) return '';
    return p.w ? null : p.load[0];
  },
  respawn(p) {
    if (S && S.phase != 'wait' && S.out.has(p.id)) return false;
  },
  delay: 1,
  // the hunters wait where they are
  move(p, v) {
    if (!S || S.phase != 'hide' || hider(p) || !p.alive) return;
    let a = S.anchor.get(p.id);
    if (!a || Math.hypot(a.x - p.p.x, a.z - p.p.z) > 4) S.anchor.set(p.id, a = p.p.clone());
    p.p.x = a.x; p.p.z = a.z;
    v.x = v.z = 0;
    v.y = Math.min(v.y, 0);
  },
  over,
  bot,
  hud,
  draw,
  snapshot() {
    if (!S) return null;
    return { r: S.round, ph: S.phase, until: S.until, hide: S.hide, out: [...S.out], forms: [...S.forms].map(([id, f]) => [id, f.k, f.left, f.lock]), wins: [...S.wins] };
  },
  restore(s) {
    if (!S || !world || !s) return;
    const ids = l => (Array.isArray(l) ? l.filter(k => typeof k == 'string') : []);
    S.round = clamp(s.r | 0, 0, ROUNDS);
    S.phase = ['wait', 'hide', 'hunt', 'end'].includes(s.ph) ? s.ph : 'wait';
    S.until = num(s.until) ? s.until : G.time;
    S.hide = ids(s.hide).slice(0, SEATS);
    S.out = new Set(ids(s.out));
    S.forms = new Map();
    for (const e of Array.isArray(s.forms) ? s.forms : []) {
      if (Array.isArray(e) && typeof e[0] == 'string' && world.sets.has(e[1])) S.forms.set(e[0], { k: e[1], left: clamp(e[2] | 0, 0, CHANGES), lock: num(e[3]) ? e[3] : null });
    }
    S.wins = new Map((Array.isArray(s.wins) ? s.wins : []).filter(e => Array.isArray(e) && typeof e[0] == 'string' && num(e[1])));
  },
  on: {
    pround(d, from) {
      if (!S || !world || !fromHost(from) || !(d.i >= 1 && d.i <= ROUNDS) || !Array.isArray(d.l)) return;
      Object.assign(S, { round: d.i, phase: 'hide', until: (d.n || 0) / 10, hide: d.l.slice(0, SEATS) });
      S.out.clear(); S.anchor.clear(); S.beat.clear(); S.heard.clear(); S.hurt.clear();
      deal();
      const me = G.self();
      if (me) X.say(hider(me) ? 'Hide' : 'Hunt', 'Round ' + d.i);
      for (const p of G.players.values()) if (G.mine(p) && !p.dummy) G.rules.respawn(p);
    },
    pphase(d, from) {
      if (!S || !fromHost(from) || d.i != S.round || d.k != 'hunt' && d.k != 'end' || d.k == S.phase) return;
      S.phase = d.k;
      S.until = (d.n || 0) / 10;
      const me = G.self();
      if (d.k == 'hunt') {
        X.say(me && hider(me) ? 'Hold still' : 'Find them', '');
        X.sound('siren');
        return;
      }
      S.hiderWon = d.v?.[0] === 1;
      for (const p of X.people()) if (hider(p) == S.hiderWon && !(S.hiderWon && S.out.has(p.id))) S.wins.set(p.id, (S.wins.get(p.id) || 0) + 1);
      X.say(S.hiderWon ? 'Hiders win' : 'Hunters win', '');
      X.sound(me && hider(me) == S.hiderWon ? 'win' : 'crown');
    },
    // a hider asks
    pbe(d, from) {
      if (!X.host || !S || !world || !owns(d, from) || !world.sets.has(d.k)) return;
      const p = G.players.get(d.a), f = S.forms.get(d.a);
      if (!p.alive || !f || f.left <= 0 || f.k == d.k || S.phase != 'hide' && S.phase != 'hunt') return;
      for (const q of things()) if (q.k == d.k && Math.hypot(q.x - p.p.x, q.z - p.p.z) < 11) return X.send('pform', { a: p.id, k: d.k, n: f.left - 1 });
    },
    pfix(d, from) {
      if (X.host && S && owns(d, from) && S.forms.has(d.a)) X.send('plock', { a: d.a, i: d.i ? 1 : 0, n: clamp(d.n | 0, 0, 628) });
    },
    pform(d, from) {
      const f = S?.forms.get(d.a), p = G.players.get(d.a);
      if (!f || !p || !world?.sets.has(d.k) || !fromHost(from)) return;
      f.k = d.k; f.left = clamp(d.n | 0, 0, CHANGES);
      for (let i = 7; i--;) G.fx?.puff?.({ p: V(p.p.x + Math.random() - .5, p.p.y + Math.random() * 1.6, p.p.z + Math.random() - .5), s: .3, grow: .1, c: '#ffffff', c2: '#c9b199', life: .35 });
      X.sound('pop', p.p);
    },
    plock(d, from) {
      const f = S?.forms.get(d.a), p = G.players.get(d.a);
      if (!f || !p || !fromHost(from)) return;
      f.lock = d.i ? (d.n || 0) / 100 : null;
      if (d.a === G.me) X.sound('tap');
    },
  },
};
