// Hot potato: one monke has the bomb. Hit somebody, or slap them, and it is theirs. Who holds it when the time is up is out.
// The host says who holds it and when it blows, and every page has the whole state, so any of them can go on.
import * as THREE from 'three';
import { V, arr, PAL, tallOf, clamp } from '../core.js';
import { toon, inkMat } from '../toon.js';
import { paint } from '../rules.js';

const FIRST = 5, GAP = 2.2, BREAK = 5, NOBACK = 2, REACH = 3.2, FAST = 1.17, SURVIVE = 2, WIN = 10;
const BOMB = '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M30 14c1-7 7-9 11-5" fill="none" stroke="#1c1230" stroke-width="4" stroke-linecap="round"/><path d="M22 14l3-5 9 5-3 5" fill="#8d7f99" stroke="#1c1230" stroke-width="3" stroke-linejoin="round"/><circle cx="21" cy="29" r="15" fill="#3a2b59" stroke="#1c1230" stroke-width="4"/><path d="M12 27c1-5 4-8 9-9" fill="none" stroke="#fff6e6" stroke-width="3" stroke-linecap="round"/><path class="mo-po-spark" d="M41 2l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" fill="#ffcb1f" stroke="#1c1230" stroke-width="2" stroke-linejoin="round"/></svg>';

let X, G, S = null, el = null, shown = '', tick = 0, pulse = 0, kit = null;
const out = new Set(), wins = new Map(), flee = new Map(), A = V(), B = V();

const P = id => G.players.get(id);
const live = () => S.phase == 'live';
const inside = () => X.people().filter(p => !out.has(p.id));
const name = p => (p.id == G.me ? 'You' : p.name);
const whole = (n, most) => (Number.isInteger(n) ? clamp(n, 0, most) : 0);

// ---------- the bomb on the head and the mark over it ----------
// kept for the whole page, so the room's clearing away leaves them alone
function make() {
  if (kit) return kit;
  const at = (g, x, y, z, rz = 0) => g.rotateZ(rz).translate(x, y, z);
  const bomb = paint([
    [new THREE.SphereGeometry(.5, 18, 14), '#3a2b59'],
    [at(new THREE.SphereGeometry(.13, 10, 8).scale(1, 1.4, .5), -.22, .17, .39, .6), '#fff6e6'],
    [at(new THREE.CylinderGeometry(.19, .23, .12, 14), .17, .46, 0, -.36), '#8d7f99'],
    [at(new THREE.CylinderGeometry(.15, .15, .14, 14), .21, .56, 0, -.36), '#b9aec2'],
    [new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(.23, .6, 0), V(.3, .82, 0), V(.48, .86, 0), V(.56, .74, 0)]), 12, .045, 7), '#e3aa62'],
  ]);
  const shape = new THREE.Shape([[0, -.6], [.62, .08], [.26, .08], [.26, .6], [-.26, .6], [-.26, .08], [-.62, .08]].map(q => new THREE.Vector2(...q)));
  const arrow = paint([[new THREE.ExtrudeGeometry(shape, { depth: .2, bevelThickness: .08, bevelSize: .07, bevelSegments: 2 }).translate(0, 0, -.1), PAL.pink]]);
  const group = (parts, ink, over) => {
    const g = new THREE.Group(), body = new THREE.Mesh(parts.geo, over ? new THREE.MeshBasicMaterial({ color: PAL.pink }) : toon()), line = new THREE.Mesh(parts.ink, inkMat(ink));
    g.add(line, body);
    // the mark shows through walls
    if (over) for (const [m, n] of [[line, 10], [body, 11]]) { m.material.depthTest = false; m.material.transparent = true; m.renderOrder = n; }
    for (const m of [body, line]) m.userData.shared = true;
    return g;
  };
  const b = group(bomb, .05), spark = new THREE.Mesh(new THREE.OctahedronGeometry(.17), new THREE.MeshBasicMaterial({ color: PAL.yel }));
  spark.position.set(.57, .72, 0);
  spark.userData.shared = true;
  b.add(spark);
  return kit = { bomb: b, spark, mark: group(arrow, .06, true) };
}
function place(dt) {
  const K = kit, p = S.holder && P(S.holder), show = !!p && live() && p.alive;
  const own = show && p.id == G.me && !p.third;
  K.bomb.visible = show && !own;
  K.mark.visible = show && p.id != G.me;
  if (!show) return;
  pulse = Math.max(0, pulse - dt * 6);
  const y = p.p.y + tallOf(p.look) * p.scale, left = S.at - G.time;
  K.bomb.position.set(p.p.x, y + .25, p.p.z);
  K.bomb.scale.setScalar(p.scale * (1 + pulse * .28 + (left < 3 ? .15 : 0)));
  K.bomb.rotation.y = G.time * 1.3;
  K.spark.rotation.set(G.time * 9, G.time * 7, 0);
  K.spark.scale.setScalar(1 + pulse);
  K.mark.position.set(p.p.x, y + 1.9 + Math.sin(G.time * 7) * .18, p.p.z);
  K.mark.rotation.y = Math.atan2(G.cam.position.x - p.p.x, G.cam.position.z - p.p.z);
}

// ---------- host ----------
const fuse = n => Math.min(16, 8 + n * 1.1);
function give(id, n, len, at = G.time + len) { X.send('pbomb', { a: id, i: n, v: [+at.toFixed(2), +len.toFixed(2)] }); }
const random = l => l[Math.random() * l.length | 0];
function may(q, h) {
  return q && q !== h && q.alive && !q.dummy && !out.has(q.id) && !(q.id == S.back && G.time < S.backT) && G.time - S.passT > .3;
}
// a slap: the trigger pulled right in front of somebody
function slap(h) {
  // bots only have to get there
  if (!h.alive || !h.firing && !h.bot) return;
  const reach = h.firing ? REACH : REACH - .8;
  for (const q of G.players.values()) {
    if (!may(q, h)) continue;
    const x = q.p.x - h.p.x, z = q.p.z - h.p.z, l = Math.hypot(x, z);
    if (l > reach || Math.abs(q.p.y - h.p.y) > 2.6 || l > 1 && (x * -Math.sin(h.yaw) + z * -Math.cos(h.yaw)) / l < .3) continue;
    return X.send('ppass', { a: h.id, b: q.id });
  }
}
function run() {
  if (!live()) {
    if (G.time < S.next) return;
    const l = inside();
    // between two bombs of one round, or a new round with everybody
    if (S.phase == 'gap' && l.length > 1) return give(random(l).id, S.round, fuse(l.length));
    const all = X.people();
    if (all.length > 1) give(random(all).id, S.round + 1, fuse(all.length));
    return;
  }
  const h = P(S.holder), l = inside();
  if (l.length < 2) return end(l);
  if (!h || out.has(h.id)) return give(random(l).id, S.round, S.len, Math.max(S.at, G.time + 5));
  if (G.time >= S.at) {
    X.send('pout', { a: h.id, i: Math.random() * 1e6 | 0 });
    const rest = l.filter(p => p !== h);
    for (const p of rest) X.add(p.id, SURVIVE, p.p, 'potato');
    if (rest.length < 2) end(rest);
    return;
  }
  slap(h);
}
function end(l) {
  const w = l[0];
  if (w) X.add(w.id, WIN, w.p, 'potato');
  X.send('pwin', w ? { a: w.id, i: (wins.get(w.id) || 0) + 1 } : {});
}

export default {
  on: {
    pbomb(d) {
      const at = d.v?.[0], len = d.v?.[1];
      if (!P(d.a) || !Number.isFinite(at) || !Number.isFinite(len)) return;
      const fresh = d.i !== S.round || S.phase != 'live', round = whole(d.i, 999);
      // a new round: the ones who were out come back by themselves, see respawn
      if (round != S.round) out.clear();
      Object.assign(S, { phase: 'live', holder: d.a, round, at: clamp(at, G.time - 1, G.time + 30), len: clamp(len, 1, 30), back: null, passT: G.time });
      tick = 0;
      if (!fresh) return;
      const p = P(d.a);
      X.say(p.id == G.me ? 'You have it' : 'Hot potato', p.id == G.me ? 'Pass it on' : p.name + ' has it');
      X.sound('siren');
    },
    ppass(d) {
      const p = P(d.b), q = P(d.a);
      if (!p || !live()) return;
      Object.assign(S, { holder: p.id, back: d.a, backT: G.time + NOBACK, passT: G.time });
      pulse = 1; tick = 0;
      A.copy(p.p).y += 2.2;
      G.fx?.ring?.(A, 2.6, .35, PAL.orange, 0);
      G.fx?.pop?.('Tag', A, 36, PAL.orange, true);
      X.sound('boing', p);
      if (p.id == G.me) { X.say('You have it'); G.audio?.play?.('low', { own: 1 }); G.fx?.shake?.(.4); }
      else if (q?.id == G.me) { G.audio?.play?.('coin', { own: 1 }); G.fx?.pop?.('Passed', A, 28, PAL.cyan); }
    },
    pout(d) {
      const p = P(d.a);
      if (!p) return;
      out.add(p.id);
      Object.assign(S, { phase: 'gap', holder: null, next: G.time + GAP });
      A.copy(p.p).y += 1.5;
      G.fx?.explode?.(A, 5.5);
      G.fx?.confetti?.(A, 40);
      G.fx?.pop?.('Boom', A, 52, PAL.orange, true);
      G.fx?.shake?.(clamp(1 - G.cam.position.distanceTo(A) / 40, .15, .8));
      G.audio?.play?.('bigboom', { p: A });
      G.world?.blast?.(A, 2.6, whole(d.i, 1e6));
      X.say(name(p) + (p.id == G.me ? ' are out' : ' is out'));
      if (G.mine(p) && p.alive) G.send('die', { id: p.id, by: null, w: 'bomb', head: false, p: arr(p.p), dir: [0, 1, 0], f: 40 });
    },
    pwin(d) {
      const p = d.a && P(d.a);
      Object.assign(S, { phase: 'wait', holder: null, next: G.time + BREAK });
      out.clear();
      if (!p) return;
      wins.set(p.id, whole(d.i, 999));
      A.copy(p.p).y += 3;
      G.fx?.confetti?.(A, 90);
      X.say(name(p) + (p.id == G.me ? ' win the round' : ' wins the round'));
      X.sound('crown');
    },
  },

  start(x) {
    X = x; G = x.G;
    out.clear(); wins.clear(); flee.clear();
    S = { phase: 'wait', holder: null, round: 0, at: 0, len: 15, next: G.time + FIRST, back: null, backT: 0, passT: 0 };
    shown = ''; tick = pulse = 0;
    const K = make();
    K.bomb.visible = K.mark.visible = false;
    X.layer.add(K.bomb, K.mark);
  },
  stop() { out.clear(); wins.clear(); flee.clear(); S = null; el = null; },

  update(dt) {
    if (X.host) run();
    // faster and higher the less there is left
    const p = live() && S.holder && P(S.holder);
    if (!p || (tick -= dt) > 0) return;
    const k = clamp((S.at - G.time) / S.len, 0, 1);
    tick = .11 + k * .85;
    pulse = 1;
    G.audio?.play?.('mine', p.id == G.me ? { own: 1, pitch: 1.7 - k * .7 } : { p: p.p, pitch: 1.7 - k * .7, vol: 1.3 });
  },
  // hits do no harm here, they only push. Falling off the map is still falling
  allow(to, by, d) {
    if (by && d.w != 'fall') d.dmg = .1;
    return true;
  },
  onHurt(d) {
    if (!X.host || !live() || d.by != S.holder || d.by == d.id) return;
    const h = P(d.by), q = P(d.id);
    if (h && may(q, h)) X.send('ppass', { a: h.id, b: q.id });
  },
  respawn: p => (out.has(p.id) ? false : undefined),
  // the one with the bomb is a bit quicker, see run() in js/powerups.js
  pace: p => (S && live() && S.holder == p.id ? FAST : 1),

  over(late) {
    if (!late) return null;
    const l = X.people(), worth = p => (wins.get(p.id) || 0) * 1e4 + (p.score || 0);
    const top = Math.max(0, ...l.map(worth));
    return { win: l.filter(p => worth(p) == top).map(p => p.id) };
  },

  bot(p) {
    if (!S || !live() || out.has(p.id)) return null;
    if (p.id == S.holder) {
      let best = null, near = 1e9;
      for (const q of G.players.values()) {
        if (q === p || !q.alive || q.dummy || out.has(q.id) || q.id == S.back && G.time < S.backT) continue;
        const d = p.p.distanceTo(q.p);
        if (d < near) { near = d; best = q; }
      }
      return best && { go: best.p, at: best, run: true };
    }
    const h = P(S.holder);
    if (!h) return null;
    const d = p.p.distanceTo(h.p);
    if (d > 24) return null;
    let f = flee.get(p.id);
    if (!f) flee.set(p.id, f = { go: V(), t: -9 });
    if (G.time > f.t || f.t > G.time + 2) {
      f.t = G.time + .8;
      const W = G.world, bx = W.bounds.x - 3, bz = W.bounds.z - 3, away = Math.atan2(p.p.z - h.p.z, p.p.x - h.p.x);
      // straight away from it, or off to one side where the map ends
      for (const turn of [0, .8, -.8, 1.6, -1.6, 2.4, -2.4]) {
        const x = p.p.x + Math.cos(away + turn) * 12, z = p.p.z + Math.sin(away + turn) * 12;
        B.set(clamp(x, -bx, bx), 0, clamp(z, -bz, bz));
        if (B.x == x && B.z == z) break;
      }
      f.go.set(B.x, W.ground(B.x, B.z, p.p.y + 6), B.z);
    }
    return { go: f.go, at: d < 16 ? h : undefined, run: true };
  },

  hud(root) {
    root.innerHTML = `<div class="mo-po"><div class="mo-po-clock">${BOMB}<b></b></div><b class="mo-po-who"></b></div>`;
    el = { box: root.firstChild, time: root.querySelector('.mo-po-clock b'), who: root.querySelector('.mo-po-who') };
    shown = '';
  },
  draw(dt = 0) {
    if (!S) return;
    place(dt);
    if (!el) return;
    const on = live(), p = on && P(S.holder), s = Math.max(0, Math.ceil((on ? S.at : S.next) - G.time));
    const who = p ? (p.id == G.me ? 'You have it' : p.name + ' has it') : out.has(G.me) ? 'You are out' : 'Next bomb';
    const cls = 'mo-po' + (!on ? ' idle' : p?.id == G.me ? ' mine' : '') + (on && s <= 5 ? ' hot' : '');
    const sig = cls + s + who;
    if (sig == shown) return;
    shown = sig;
    el.box.className = cls;
    el.time.textContent = s;
    el.who.textContent = who;
  },

  snapshot: () => S && { ...S, out: [...out], wins: Object.fromEntries(wins) },
  restore(s) {
    if (!S || !s || typeof s != 'object') return;
    const n = (x, lo, hi, d = lo) => (Number.isFinite(x) ? clamp(x, lo, hi) : d);
    Object.assign(S, {
      phase: ['wait', 'gap', 'live'].includes(s.phase) ? s.phase : 'wait', holder: typeof s.holder == 'string' ? s.holder : null, round: whole(s.round, 999),
      at: n(s.at, G.time - 1, G.time + 30), len: n(s.len, 1, 30, 15), next: n(s.next, 0, G.time + 10, G.time), back: typeof s.back == 'string' ? s.back : null, backT: n(s.backT, 0, G.time + NOBACK), passT: G.time,
    });
    out.clear(); wins.clear();
    if (Array.isArray(s.out)) for (const id of s.out.slice(0, 16)) if (typeof id == 'string') out.add(id);
    for (const [id, w] of Object.entries(s.wins || {}).slice(0, 16)) wins.set(id, whole(w, 999));
  },
};
