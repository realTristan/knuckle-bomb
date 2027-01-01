// King of the tower: stand on the marked one alone and it pays every second. It gets broken under your feet,
// and when it is down another one is marked. The host marks and pays, every page works out who stands there.
import * as THREE from 'three';
import { V, arr, PAL, clamp } from '../core.js';
import { toon, inkMat } from '../toon.js';
import { paint } from '../rules.js';

const R = 3.8, GOAL = 90, STAYS = 50, FIRST = 3, CALM = 7, BREAK = 3.2;
const CROWN = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 19L2 6l6 4.5L12 3l4 7.5L22 6l-1 13z" fill="#ffcb1f" stroke="#1c1230" stroke-width="2" stroke-linejoin="round"/></svg>';
const RING = [[0, 0], [1.6, 0], [-1.6, 0], [0, 1.6], [0, -1.6], [2.9, 0], [-2.9, 0], [0, 2.9], [0, -2.9]];

let X, G, T = null, el = null, shown = '', kit = null, pay = 0, crumble = 0, look = 0, half = false, near = false;
const A = V();

// the highest floor left around the mark
function topOf(x, y, z) {
  let top = 0;
  for (const [a, b] of RING) top = Math.max(top, G.world.ground(x + a, z + b, y + .6));
  return top;
}
const inZone = p => Math.hypot(p.p.x - T.p.x, p.p.z - T.p.z) < R + p.r * p.scale && p.p.y > T.top - 2.2 && p.p.y < T.top + 6;
const vehicle = p => G.vehicles?.of?.(p.id)?.kind == 'chopper';

// ---------- where the next one goes ----------
function sites() {
  const W = G.world, B = W.bounds, all = [];
  for (let x = 5 - B.x; x < B.x - 4; x += 2) for (let z = 5 - B.z; z < B.z - 4; z += 2) {
    const y = W.ground(x, z, 40);
    if (y >= 3.5 && y < 32 && Math.abs(W.ground(x + 1.2, z, y + .6) - y) < 1.1 && Math.abs(W.ground(x, z + 1.2, y + .6) - y) < 1.1) all.push(V(x, y, z));
  }
  all.sort((a, b) => b.y - a.y || a.x - b.x || a.z - b.z);
  const out = [];
  for (const q of all) if (out.length < 8 && out.every(o => Math.hypot(o.x - q.x, o.z - q.z) > 14)) out.push(q);
  return out;
}
function next() {
  const l = sites();
  let best = null;
  if (!T.n) best = X.tower();
  else {
    let top = -1e9;
    for (const q of l) {
      const far = Math.hypot(q.x - T.p.x, q.z - T.p.z);
      const s = Math.min(far, 30) + q.y + Math.random() * 12;
      if (far > 9 && s > top) { top = s; best = q; }
    }
  }
  // a flat map, or nothing left standing: any other good place
  if (!best) { const s = X.spot('high').filter(q => !T.n || Math.hypot(q.x - T.p.x, q.z - T.p.z) > 9); best = s[Math.random() * Math.min(4, s.length) | 0] || X.tower(); }
  X.send('tmark', { p: arr(best), n: T.n + 1, v: [+G.time.toFixed(2)] });
}
// a piece of it goes, never the ground it stands on
function chip() {
  if (T.top < 3) return;
  const a = Math.random() * 7, r = Math.random() * 3.4;
  A.set(T.p.x + Math.cos(a) * r, .6 + Math.random() * Math.max(0, T.top - 1.6), T.p.z + Math.sin(a) * r);
  G.send('boom', { p: arr(A), r: 1.9, w: null, by: null, s: Math.random() * 1e9 | 0 });
}

// ---------- what is drawn ----------
// kept for the whole page, so the room's clearing away leaves them alone
function make() {
  if (kit) return kit;
  const flat = (geo, color, op = 1) => {
    const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color, transparent: op < 1, opacity: op, depthWrite: op >= 1, side: THREE.DoubleSide }));
    m.userData.shared = true;
    return m;
  };
  const group = new THREE.Group(), floor = new THREE.Group();
  const ring = flat(new THREE.TorusGeometry(R, .2, 10, 48).rotateX(Math.PI / 2), PAL.yel);
  const edge = new THREE.Mesh(new THREE.TorusGeometry(R, .3, 10, 48).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: PAL.ink, side: THREE.BackSide }));
  edge.userData.shared = true;
  const disc = flat(new THREE.CircleGeometry(R, 40).rotateX(-Math.PI / 2), PAL.yel, .2), wave = flat(new THREE.TorusGeometry(R, .08, 6, 48).rotateX(Math.PI / 2), PAL.yel, .6);
  floor.add(ring, edge, disc, wave);
  const beam = flat(new THREE.CylinderGeometry(.9, .9, 44, 16, 1, true).translate(0, 26, 0), PAL.yel, .22);
  const parts = [[new THREE.CylinderGeometry(.85, .72, .45, 20), PAL.yel], [new THREE.TorusGeometry(.76, .11, 8, 24).rotateX(Math.PI / 2).translate(0, -.22, 0), PAL.orange]];
  for (let i = 0; i < 5; i++) {
    const a = i / 5 * Math.PI * 2, x = Math.cos(a) * .7, z = Math.sin(a) * .7;
    parts.push([new THREE.ConeGeometry(.25, .7, 10).translate(x, .52, z), PAL.yel], [new THREE.SphereGeometry(.14, 10, 8).translate(x, .92, z), PAL.pink], [new THREE.SphereGeometry(.1, 8, 6).translate(x * 1.2, 0, z * 1.2), PAL.cyan]);
  }
  const c = paint(parts), crown = new THREE.Group();
  for (const m of [new THREE.Mesh(c.geo, toon()), new THREE.Mesh(c.ink, inkMat(.07))]) { m.userData.shared = true; crown.add(m); }
  group.add(floor, beam, crown);
  return kit = { group, floor, wave, crown, tint: [ring.material, disc.material, wave.material, beam.material] };
}
function paintZone() {
  const K = kit, on = T.n > 0;
  K.group.visible = on;
  if (!on) return;
  K.group.position.set(T.p.x, 0, T.p.z);
  K.floor.position.y = T.top + .12;
  const w = G.time * .8 % 1;
  K.wave.scale.setScalar(.25 + w * .75);
  K.wave.position.y = w * 1.4;
  K.crown.position.y = T.top + 6.5 + Math.sin(G.time * 2.4) * .35;
  K.crown.rotation.y = G.time * 1.2;
  const c = T.state == 2 ? (G.time * 6 % 1 < .5 ? PAL.pink : PAL.cream) : T.state == 1 ? (T.holder == G.me ? PAL.green : PAL.pink) : PAL.yel;
  if (K.color != c) { K.color = c; for (const m of K.tint) m.color.set(c); }
}

// who stands there
function watch() {
  let n = 0, one = null;
  for (const p of G.players.values()) if (p.alive && !p.dummy && !vehicle(p) && inZone(p)) { n++; one = p; }
  const state = Math.min(n, 2), holder = n == 1 ? one.id : null;
  if (state == T.state && holder == T.holder) return;
  if (holder && holder != T.last) {
    T.last = holder;
    A.copy(one.p).y += 3.6;
    G.fx?.ring?.(A, 2.4, .4, holder == G.me ? PAL.green : PAL.pink, 1);
    G.fx?.pop?.('King', A, 34, PAL.yel, true);
    X.sound('crown', one);
  } else if (state == 2 && T.state != 2 && G.time > T.cried) {
    T.cried = G.time + 4;
    X.sound('countdown', T.p);
  }
  T.state = state; T.holder = holder;
}

export default {
  on: {
    tmark(d) {
      if (!Array.isArray(d.p) || d.p.length != 3 || !d.p.every(Number.isFinite) || !Number.isInteger(d.n)) return;
      const first = !T.n, fell = !first && T.top < T.p.y - 3;
      T.p.fromArray(d.p);
      Object.assign(T, { n: d.n, top: T.p.y, born: clamp(Number(d.v?.[0]) || G.time, G.time - STAYS, G.time + 1), state: 0, holder: null, last: null });
      X.say(fell ? 'Tower down' : first ? 'Take the tower' : 'New tower', fell ? 'New one up' : '');
      G.audio?.play?.(first ? 'siren' : 'chaos', { own: 1 });
      A.copy(T.p).y += 1;
      G.fx?.confetti?.(A, 60);
      G.fx?.ring?.(A, R * 2, .6, PAL.yel, 1);
    },
  },

  start(x) {
    X = x; G = x.G;
    T = { n: 0, p: V(), top: 0, born: 0, state: 0, holder: null, last: null, cried: 0 };
    pay = crumble = look = 0; shown = ''; half = near = false;
    const K = make();
    K.group.visible = false;
    X.layer.add(K.group);
  },
  stop() { T = null; el = null; },

  update(dt) {
    if (!T.n) {
      if (X.host && G.time > FIRST) next();
      return;
    }
    if ((look -= dt) <= 0) { look = .2; T.top = topOf(T.p.x, T.p.y, T.p.z); }
    watch();
    let lead = null;
    for (const p of G.players.values()) if (!p.dummy && (!lead || p.score > lead.score)) lead = p;
    // the two moments everybody should hear about
    if (lead && !half && lead.score >= GOAL / 2) { half = true; X.say('Halfway', lead.id == G.me ? 'You lead' : lead.name); }
    if (lead && !near && lead.score >= GOAL - 15) { near = true; X.say('Almost king', lead.id == G.me ? 'You' : lead.name); G.audio?.play?.('siren', { own: 1 }); }
    if (!X.host) return;
    const age = G.time - T.born;
    if (age > STAYS || age > 2 && T.p.y > 3 && (T.top < 2 || T.top < T.p.y - Math.max(4, T.p.y * .55))) return next();
    if (age > CALM && (crumble -= dt) <= 0) { crumble = BREAK; chip(); }
    const h = T.state == 1 && G.players.get(T.holder);
    if (!h) { pay = 0; return; }
    if ((pay += dt) >= 1) { pay -= 1; X.add(h.id, 1, h.p, 'tower'); }
  },

  over(late) {
    let top = 0;
    for (const p of G.players.values()) if (!p.dummy) top = Math.max(top, p.score || 0);
    return late || top >= GOAL ? { win: X.people().filter(p => (p.score || 0) == top).map(p => p.id) } : null;
  },

  // up there, each to their own corner, and at whoever else wants it
  bot(p) {
    if (!T?.n) return null;
    let foe = null, best = 1e9;
    for (const q of G.players.values()) {
      if (q === p || !q.alive || q.dummy) continue;
      // one who stands on it counts as much nearer than they are
      const d = p.p.distanceTo(q.p) - (inZone(q) ? 20 : 0);
      if (d < best) { best = d; foe = q; }
    }
    let h = 0;
    for (const c of p.id) h = h * 31 + c.charCodeAt(0) | 0;
    // never standing still for long
    const a = Math.abs(h) % 628 / 100 + Math.floor(G.time / 1.4 + Math.abs(h) % 7) * 2.4, there = inZone(p);
    const go = V(T.p.x + Math.cos(a) * 1.8, T.top, T.p.z + Math.sin(a) * 1.8);
    return { go, at: foe && (best < 0 || p.p.distanceTo(foe.p) < (there ? 22 : 10)) ? foe : undefined, run: true };
  },

  hud(root) {
    root.innerHTML = `<div class="mo-tw"><div class="mo-tw-head">${CROWN}<b class="mo-tw-who"></b><span></span></div>
<div class="mo-tw-bar"><i class="lead"></i><i class="me"></i></div></div>`;
    el = { box: root.firstChild, who: root.querySelector('.mo-tw-who'), n: root.querySelector('.mo-tw-head span'), lead: root.querySelector('i.lead'), me: root.querySelector('i.me') };
    shown = '';
  },
  draw() {
    if (!T) return;
    paintZone();
    if (!el) return;
    const me = G.self(), mine = me?.score || 0, h = T.holder && G.players.get(T.holder);
    let top = 0;
    for (const p of G.players.values()) if (!p.dummy) top = Math.max(top, p.score || 0);
    const left = Math.ceil(T.born + STAYS - G.time);
    const who = !T.n ? 'Get ready' : T.state == 2 ? 'Contested' : h ? (h.id == G.me ? 'You hold it' : h.name + ' holds it') : left <= 5 ? 'Moving' : 'Free';
    const cls = 'mo-tw' + (T.state == 2 ? ' fight' : h ? (h.id == G.me ? ' mine' : ' theirs') : '');
    const sig = cls + who + mine + ' ' + top;
    if (sig == shown) return;
    shown = sig;
    el.box.className = cls;
    el.who.textContent = who;
    el.n.textContent = mine + ' of ' + GOAL;
    el.me.style.width = Math.min(100, mine / GOAL * 100) + '%';
    el.lead.style.width = Math.min(100, top / GOAL * 100) + '%';
  },

  snapshot: () => T && { p: arr(T.p), n: T.n, born: T.born },
  restore(s) {
    if (!T || !s || !Array.isArray(s.p) || s.p.length != 3 || !s.p.every(Number.isFinite) || !Number.isInteger(s.n) || s.n < 1) return;
    T.p.fromArray(s.p);
    Object.assign(T, { n: s.n, top: T.p.y, born: clamp(Number(s.born) || G.time, G.time - STAYS, G.time + 1) });
  },
};
