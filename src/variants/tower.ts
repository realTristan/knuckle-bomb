// King of the tower: stand on the marked roof alone and it pays. The tower comes down under your feet floor by floor,
// then the next one is marked. Pads throw you up from the street. The host marks, blows and pays, every page works
// out who stands there.
import * as THREE from 'three';
import { V, arr, PAL, clamp } from '../core.ts';
import { toon, inkMat } from '../toon.ts';
import { paint } from '../rules.ts';
import { thing } from '../world/build.ts';
import { icon } from '../icons.ts';
import { makeMark } from './mark.ts';

const R = 3.8,
  GOAL = 120,
  FIRST = 3,
  CALM = 9,
  AGAIN = 7,
  WARN = 3.5,
  FLOORS = 3,
  LONGEST = 60;
const HOT = 5,
  BEHIND = 25,
  LAST = 60,
  FINALE = 3.4,
  PAD_R = 1.6;
const CROWN = icon('crown', '');
const RING = [
  [0, 0],
  [1.6, 0],
  [-1.6, 0],
  [0, 1.6],
  [0, -1.6],
  [2.9, 0],
  [-2.9, 0],
  [0, 2.9],
  [0, -2.9],
];

let X,
  G,
  T = null,
  el = null,
  shown = '',
  kit = null,
  look = 0,
  pay = 0,
  padT = 0;
const A = V(),
  heights = new Array(RING.length),
  later = [],
  flying = new Map(),
  pads = [];

// ---------- the zone ----------
// the floor under the mark. The third highest place, so one pillar left standing does not lift the zone out of reach
function topOf(x, y, z) {
  for (let i = 0; i < RING.length; i++) {
    heights[i] = G.world.ground(x + RING[i][0], z + RING[i][1], y + 0.6);
  }
  return heights.sort((a, b) => b - a)[2];
}
let sign = null;
const flatTo = (x, z) => Math.hypot(x - T.p.x, z - T.p.z);
const inZone = (v, r = 0) => flatTo(v.x, v.z) < R + r && v.y > T.top - 2.2 && v.y < T.top + 6;
const vehicle = (p) => G.vehicles?.of?.(p.id)?.kind == 'chopper';
const topScore = () => {
  let top = 0;
  for (const p of G.players.values()) {
    if (!p.dummy) {
      top = Math.max(top, p.score || 0);
    }
  }
  return top;
};
const winners = () => {
  const top = topScore();
  return X.people()
    .filter((p) => (p.score || 0) == top)
    .map((p) => p.id)
    .slice(0, 8);
};

// a hut or a chimney in the circle goes, so it is flat and the crown sits in the middle
function level() {
  G.world.keepFree((x, y, z) => y > T.p.y && y < T.p.y + 9 && flatTo(x, z) < R + 1 && G.world.solid(x, T.p.y - 0.5, z));
}

// ---------- pads ----------
// open ground around the tower, on up to four sides, to be thrown up from
function padsFor(at, top) {
  const W = G.world,
    B = W.bounds,
    out = [];
  for (const i of [0, 2, 4, 6, 1, 3, 5, 7]) {
    const a = (i * Math.PI) / 4;
    for (let d = R + 1.5; d < 20 && out.length < 4; d += 1) {
      const x = at.x + Math.cos(a) * d,
        z = at.z + Math.sin(a) * d;
      if (Math.abs(x) > B.x - 2 || Math.abs(z) > B.z - 2) {
        break;
      }
      const y = W.ground(x, z, Math.max(0, top - 3));
      if (W.ground(x, z, 90) > y + 0.3 || W.hazard?.(x, y, z) || (W.free && !W.free(A.set(x, y + 0.05, z)))) {
        continue;
      }
      if (out.some((q) => Math.hypot(q.x - x, q.z - z) < 5)) {
        continue;
      }
      out.push(V(x, y, z));
      break;
    }
  }
  return out;
}
function layPads() {
  pads.length = 0;
  // on flat ground nobody needs throwing
  if (T.n && !T.gone && T.top > 3) {
    pads.push(...padsFor(T.p, T.top));
  }
}
function launch(p) {
  flying.set(p.id, { t: G.time, y: T.top, over: false });
  p.fuel = 1;
  p.v.set(0, 0, 0);
  A.set(0, Math.min(30, Math.sqrt(50 * G.grav * (T.top - p.p.y + 3.5))), 0);
  if (p.id == G.me && G.player?.knock) {
    G.player.knock(A);
  } else {
    p.v.copy(A);
    p.ground = false;
  }
  G.fx?.ring?.(p.p.clone(), 2.6, 0.35, PAL.cyan, 1);
  X.sound('boing', p);
}
// up past the roof first, then in over it, so no wall is ever in the way
function fly(p, v, f) {
  const age = G.time - f.t;
  if (age > 3.5 || (age > 0.4 && p.ground)) {
    return flying.delete(p.id);
  }
  if (!f.over) {
    f.over = p.p.y > f.y + 1.5;
    if (!f.over) {
      v.y = Math.max(v.y, Math.min(30, Math.sqrt(50 * G.grav * (f.y + 3.5 - p.p.y))));
    }
    return;
  }
  const x = T.p.x - p.p.x,
    z = T.p.z - p.p.z,
    l = Math.hypot(x, z);
  if (l < 2) {
    return flying.delete(p.id);
  }
  const s = Math.min(22, l * 1.8) / l;
  v.x = x * s;
  v.z = z * s;
}

// ---------- where the next one goes ----------
function sites() {
  const W = G.world,
    B = W.bounds,
    all = [];
  for (let x = 5 - B.x; x < B.x - 4; x += 2) {
    for (let z = 5 - B.z; z < B.z - 4; z += 2) {
      const y = W.ground(x, z, 40);
      if (
        y >= 3.5 &&
        y < 32 &&
        Math.abs(W.ground(x + 1.2, z, y + 0.6) - y) < 1.1 &&
        Math.abs(W.ground(x, z + 1.2, y + 0.6) - y) < 1.1
      ) {
        all.push(V(x, y, z));
      }
    }
  }
  all.sort((a, b) => b.y - a.y || a.x - b.x || a.z - b.z);
  const out = [];
  const small = [];
  for (const e of all) {
    if (out.length + small.length >= 10) {
      break;
    }
    if (![...out, ...small].every((o) => Math.hypot(o.x - e.x, o.z - e.z) > 14)) {
      continue;
    }
    const q = X.centre(e);
    // a post or a mast is no tower, unless there is nothing else, see next()
    if (out.every((o) => Math.hypot(o.x - q.x, o.z - q.z) > 10)) {
      (q.room == 1 || q.room == 2 ? small : out).push(q);
    }
  }
  return [...out, ...small];
}
function next() {
  let best = null,
    top = -1e9;
  for (const q of sites()) {
    const far = T.n ? flatTo(q.x, q.z) : 30 - Math.hypot(q.x, q.z);
    if (T.n && far < 10) {
      continue;
    }
    // several ways up count for more than height
    const s =
      Math.min(far, 30) +
      q.y * 0.5 +
      padsFor(q, q.y).length * 8 -
      (q.room == 1 || q.room == 2 ? 70 : 0) +
      Math.random() * 10;
    if (s > top) {
      top = s;
      best = q;
    }
  }
  // a flat map, or nothing left standing: any other good place on the ground
  if (!best) {
    const s = X.spot('mid').filter((q) => !T.n || flatTo(q.x, q.z) > 10);
    best = s[(Math.random() * Math.min(5, s.length)) | 0] || X.spot('mid')[0];
  }
  X.send('tmark', { p: arr(best), n: T.n + 1, v: [+G.time.toFixed(2)] });
}

// ---------- bangs ----------
function boom(x, y, z, r, seed, wait) {
  later.push({ at: G.time + wait, p: [x, Math.max(0, y), z], r, s: seed });
}
function runLater() {
  for (let i = later.length; i--;) {
    const q = later[i];
    if (G.time < q.at) {
      continue;
    }
    later.splice(i, 1);
    G.local('boom', { p: q.p, r: q.r, w: null, by: null, s: q.s });
  }
}
// whoever stands on it flies. It throws and stings, it never splats
function fling(wide) {
  for (const p of G.players.values()) {
    if (!p.alive || p.dummy || !G.mine(p) || !inZone(p.p, wide)) {
      continue;
    }
    const x = p.p.x - T.p.x,
      z = p.p.z - T.p.z,
      l = Math.hypot(x, z) || 1;
    flying.delete(p.id);
    if (p.hp > 25) {
      G.rules.hit(p, 20, { w: 'tower' });
    }
    A.set((x / l) * 11, 15, (z / l) * 11);
    if (p.id == G.me && G.player?.knock) {
      G.player.knock(A);
    } else {
      p.v.add(A);
      p.ground = false;
    }
  }
}
// one floor: the middle and four sides. All of it: the same again, all the way down
function blow(all, seed) {
  const { x, z } = T.p,
    levels = all ? 3 : 1;
  for (let l = 0; l < levels; l++) {
    const y = T.top - 0.8 - l * 5;
    if (l && y < 0) {
      break;
    }
    boom(x, y, z, all ? 6 : 4.5, seed + l * 10, l * 0.22);
    for (let i = 0; i < 4; i++) {
      boom(
        x + Math.cos((i * Math.PI) / 2 + 0.5) * 3.8,
        y,
        z + Math.sin((i * Math.PI) / 2 + 0.5) * 3.8,
        all ? 5 : 4,
        seed + l * 10 + i + 1,
        l * 0.22 + 0.06 * (i + 1),
      );
    }
  }
  A.set(x, T.top + 0.5, z);
  G.fx?.ring?.(A, R * 3, 0.6, PAL.orange, 1);
  G.fx?.shake?.(0.5);
  G.audio?.play?.('bigboom', { p: A });
  fling(all ? 5 : 2.5);
}
// the end of the game takes everything with it
function finale(seed) {
  const r = X.rng(seed),
    B = G.world.bounds;
  G.world.flatten?.(seed);
  for (let i = 0; i < 18; i++) {
    boom((r() * 2 - 1) * B.x * 0.6, r() * 9, (r() * 2 - 1) * B.z * 0.6, 4 + r() * 2, seed + i, 0.15 + i * 0.14);
  }
  if (T.n) {
    blow(true, seed + 99);
  }
  G.fx?.flash?.(PAL.cream, 0.5);
  G.fx?.shake?.(0.8);
  G.audio?.play?.('chaos', { own: 1 });
}

// ---------- what is drawn ----------
const solid = (geo, color, op = 1) => {
  const m = new THREE.Mesh(
    geo,
    new THREE.MeshBasicMaterial({
      color,
      transparent: op < 1,
      opacity: op,
      depthWrite: op >= 1,
      side: THREE.DoubleSide,
    }),
  );
  m.userData.shared = true;
  return m;
};
let crownParts = null;
// the big gold crown. Kept for the whole page, so the room's clearing away leaves it alone
export function crownMesh() {
  if (!crownParts) {
    const parts: [THREE.BufferGeometry, string][] = [
      [new THREE.CylinderGeometry(0.85, 0.72, 0.45, 20), PAL.yel],
      [new THREE.TorusGeometry(0.76, 0.11, 8, 24).rotateX(Math.PI / 2).translate(0, -0.22, 0), PAL.orange],
    ];
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2,
        x = Math.cos(a) * 0.7,
        z = Math.sin(a) * 0.7;
      parts.push(
        [new THREE.ConeGeometry(0.25, 0.7, 10).translate(x, 0.52, z), PAL.yel],
        [new THREE.SphereGeometry(0.14, 10, 8).translate(x, 0.92, z), PAL.pink],
        [new THREE.SphereGeometry(0.1, 8, 6).translate(x * 1.2, 0, z * 1.2), PAL.cyan],
      );
    }
    const c = paint(parts);
    crownParts = [
      [c.geo, toon()],
      [c.ink, inkMat(0.07)],
    ];
  }
  const crown = new THREE.Group();
  for (const [geo, mat] of crownParts) {
    const m = new THREE.Mesh(geo, mat);
    m.userData.shared = true;
    crown.add(m);
  }
  return crown;
}
function make() {
  if (kit) {
    return kit;
  }
  const group = new THREE.Group(),
    floor = new THREE.Group();
  const ring = solid(new THREE.TorusGeometry(R, 0.2, 10, 48).rotateX(Math.PI / 2), PAL.yel);
  const edge = new THREE.Mesh(
    new THREE.TorusGeometry(R, 0.3, 10, 48).rotateX(Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: PAL.ink, side: THREE.BackSide }),
  );
  edge.userData.shared = true;
  const disc = solid(new THREE.CircleGeometry(R, 40).rotateX(-Math.PI / 2), PAL.yel, 0.2),
    wave = solid(new THREE.TorusGeometry(R, 0.08, 6, 48).rotateX(Math.PI / 2), PAL.yel, 0.6);
  floor.add(ring, edge, disc, wave);
  const beam = solid(new THREE.CylinderGeometry(0.9, 0.9, 44, 16, 1, true).translate(0, 30, 0), PAL.yel, 0.22);
  const crown = crownMesh();
  group.add(floor, beam);
  const arrow = new THREE.ConeGeometry(0.55, 0.9, 12);
  const jumps = [0, 1, 2, 3].map(() => {
    const g = new THREE.Group(),
      up = solid(arrow, PAL.cyan);
    const base = thing('common_pad');
    base.scale.setScalar(PAD_R / 1.85);
    g.add(base, up);
    return { g, up };
  });
  return (kit = {
    group,
    floor,
    wave,
    crown,
    jumps,
    color: 0,
    tint: [ring.material, disc.material, wave.material, beam.material],
  });
}
// the crown flashes while the floor is about to drop or it is fought over, else it shows who has it
function crownColour(danger) {
  const blink = (G.time * 6) % 1 < 0.5;
  if (danger) {
    return blink ? PAL.pink : PAL.orange;
  }
  if (T.state == 2) {
    return blink ? PAL.pink : PAL.cream;
  }
  if (T.state == 1) {
    return T.holder == G.me ? PAL.green : PAL.pink;
  }
  return PAL.yel;
}
// what the box on top says about the crown: the worst news first
function holderText(h, left) {
  if (T.final) {
    return 'Boom';
  }
  if (!T.n) {
    return 'Get ready';
  }
  if (T.gone) {
    return 'Tower down';
  }
  if (left) {
    return (T.kind == 'all' ? 'Blows in ' : 'Floor drops ') + left;
  }
  if (T.state == 2) {
    return 'Contested';
  }
  if (!h) {
    return 'Grab it';
  }
  return h.id == G.me ? 'You hold it' : h.name + ' holds it';
}
function paintZone() {
  const K = kit,
    on = T.n > 0 && !T.gone && !T.final;
  K.group.visible = K.crown.visible = on;
  for (let i = 0; i < K.jumps.length; i++) {
    const q = on && pads[i],
      J = K.jumps[i];
    J.g.visible = !!q;
    if (!q) {
      continue;
    }
    J.g.position.copy(q);
    J.up.position.y = 1.2 + ((G.time * 2 + i * 0.25) % 1) * 1.4;
  }
  if (!on) {
    return;
  }
  K.group.position.set(T.p.x, 0, T.p.z);
  K.floor.position.y = T.top + 0.12;
  const danger = T.boom > 0,
    w = (G.time * (danger ? 2.5 : 0.8)) % 1;
  K.wave.scale.setScalar(0.25 + w * 0.75);
  K.wave.position.y = w * 1.4;
  // the crown rides on the one who holds it
  const h = T.holder && G.players.get(T.holder);
  if (h) {
    K.crown.position.set(h.p.x, h.p.y + 4.3 * h.scale, h.p.z);
  } else {
    K.crown.position.set(T.p.x, T.top + 6.5 + Math.sin(G.time * 2.4) * 0.35, T.p.z);
  }
  K.crown.scale.setScalar(h ? 0.6 : 1);
  K.crown.rotation.y = G.time * 1.2;
  const c = crownColour(danger);
  if (K.color != c) {
    K.color = c;
    for (const m of K.tint) {
      m.color.set(c);
    }
  }
}

// ---------- who stands there ----------
function watch() {
  let n = 0,
    one = null;
  for (const p of G.players.values()) {
    if (p.alive && !p.dummy && !vehicle(p) && inZone(p.p, p.r * p.scale)) {
      n++;
      one = p;
    }
  }
  const state = Math.min(n, 2),
    holder = n == 1 ? one.id : null;
  if (state == T.state && holder == T.holder) {
    return;
  }
  if (holder) {
    T.since = G.time;
    T.hot = false;
  }
  // a scrap over the same place does not crown the same one again and again
  if (holder && holder != T.last) {
    T.last = holder;
    A.copy(one.p).y += 3.6;
    G.fx?.ring?.(A, 2.4, 0.4, holder == G.me ? PAL.green : PAL.pink, 1);
    G.fx?.pop?.('King', A, 34, PAL.yel, true);
    X.sound('crown', one);
  } else if (state == 2 && T.state != 2 && G.time > T.cried) {
    T.cried = G.time + 4;
    X.sound('countdown', T.p);
  }
  T.state = state;
  T.holder = holder;
}
// holding on gets loud: a beat every second, and a shout after a few
function cheer(h) {
  const held = Math.floor(G.time - T.since);
  if (held == T.beat) {
    return;
  }
  T.beat = held;
  if (held < 1) {
    return;
  }
  A.copy(h.p).y += 0.3;
  G.fx?.ring?.(A, 2 + Math.min(held, 8) * 0.3, 0.35, PAL.yel, 1);
  X.sound('coin', h);
  if (held < HOT || T.hot) {
    return;
  }
  T.hot = true;
  X.say(h.id == G.me ? 'On fire' : h.name + ' is on fire', h.id == G.me ? 'Double pay' : 'Knock them off');
  G.audio?.play?.('siren', { own: 1 });
}
function rate(h) {
  const n = 1 + Number(G.time - T.since >= HOT) + Number(topScore() - h.score >= BEHIND);
  return G.endsAt - G.time < LAST ? n * 2 : n;
}

// ---------- the host's clock ----------
function run(dt) {
  if (G.time > G.endsAt - FINALE || topScore() >= GOAL) {
    return X.send('tend', { l: winners(), v: [(Math.random() * 1e6) | 0] });
  }
  if (T.gone) {
    if (G.time >= T.when) {
      next();
    }
    return;
  }
  const fell = T.p.y > 3 && T.top < 2;
  if (fell || G.time - T.born > LONGEST || G.world.hazard?.(T.p.x, T.top, T.p.z)) {
    return next();
  }
  if (T.boom) {
    if (G.time >= T.boom) {
      X.send('tblow', { n: T.n, k: T.kind, v: [(Math.random() * 1e6) | 0] });
    }
  } else if (G.time >= T.when) {
    const all = T.floors >= FLOORS || (T.p.y > 5 && T.top < 5);
    X.send('twarn', { n: T.n, k: all ? 'all' : 'floor', v: [+(G.time + WARN).toFixed(2)] });
  }
  const h = T.state == 1 && G.players.get(T.holder);
  if (!h) {
    pay = 0;
    return;
  }
  if ((pay += dt) >= 1) {
    pay -= 1;
    X.add(h.id, rate(h), h.p, 'tower');
  }
}

export default {
  on: {
    tmark(d) {
      if (!T || !Array.isArray(d.p) || d.p.length != 3 || !d.p.every(Number.isFinite) || !Number.isInteger(d.n)) {
        return;
      }
      const first = !T.n;
      T.p.fromArray(d.p);
      const born = clamp(Number(d.v?.[0]) || G.time, G.time - LONGEST, G.time + 1);
      Object.assign(T, {
        n: d.n,
        top: T.p.y,
        born,
        when: born + CALM,
        boom: 0,
        floors: 0,
        gone: false,
        state: 0,
        holder: null,
        last: null,
      });
      level();
      layPads();
      padT = 2;
      X.say(first ? 'Take the tower' : 'New tower', !first ? 'Follow the beam' : 'Stand on top alone to score');
      G.audio?.play?.(first ? 'siren' : 'levelup', { own: 1 });
      A.copy(T.p).y += 1;
      G.fx?.confetti?.(A, 60);
      G.fx?.ring?.(A, R * 2, 0.6, PAL.yel, 1);
    },
    twarn(d) {
      if (!T || d.n != T.n || !Number.isFinite(d.v?.[0])) {
        return;
      }
      T.boom = clamp(d.v[0], G.time, G.time + WARN + 1);
      T.kind = d.k == 'all' ? 'all' : 'floor';
      T.count = 0;
      X.say(T.kind == 'all' ? 'Tower blows' : 'Floor drops', 'Hang on');
      G.audio?.play?.('siren', { own: 1 });
    },
    tblow(d) {
      if (!T || d.n != T.n || T.gone) {
        return;
      }
      const all = d.k == 'all';
      blow(all, d.v?.[0] | 0);
      T.boom = 0;
      T.floors++;
      T.when = G.time + (all ? 1.6 : AGAIN);
      if (all) {
        T.gone = true;
        T.state = 0;
        T.holder = null;
        pads.length = 0;
        X.say('Tower down');
      }
    },
    tend(d) {
      if (!T || T.final) {
        return;
      }
      T.final = G.time;
      T.win = (d.l || []).filter((id) => G.players.has(id));
      T.state = 0;
      finale(d.v?.[0] | 0);
      const w = G.players.get(T.win.includes(G.me) ? G.me : T.win[0]);
      const king = w && (w.id == G.me ? 'You are king' : w.name + ' is king');
    X.say(king || 'Time', 'Bring it all down');
      if (w) {
        A.copy(w.p).y += 3;
        G.fx?.confetti?.(A, 90);
      }
    },
  },

  start(x) {
    X = x;
    G = x.G;
    T = {
      n: 0,
      p: V(),
      top: 0,
      born: 0,
      when: 0,
      boom: 0,
      kind: 'floor',
      count: 0,
      floors: 0,
      gone: false,
      state: 0,
      holder: null,
      last: null,
      since: 0,
      beat: 0,
      hot: false,
      cried: 0,
      final: 0,
      win: [],
      double: false,
      near: false,
    };
    pay = look = padT = 0;
    shown = '';
    later.length = pads.length = 0;
    flying.clear();
    const K = make();
    K.group.visible = K.crown.visible = false;
    for (const j of K.jumps) {
      j.g.visible = false;
      X.layer.add(j.g);
    }
    X.layer.add(K.group, K.crown);
  },
  stop() {
    T = null;
    el = null;
    shown = '';
    later.length = pads.length = 0;
    flying.clear();
    sign?.remove();
    sign = null;
  },

  update(dt) {
    runLater();
    if (T.final) {
      return;
    }
    if (!T.n) {
      if (X.host && G.time > FIRST) {
        next();
      }
      return;
    }
    if ((look -= dt) <= 0) {
      look = 0.2;
      T.top = topOf(T.p.x, T.p.y, T.p.z);
    }
    // rubble moves the ways up
    if ((padT -= dt) <= 0) {
      padT = 1.5;
      layPads();
    }
    if (!T.gone) {
      watch();
    }
    const me = G.self();
    if (me?.alive && !T.gone && vehicle(me) && inZone(me.p) && G.time > (T.told || 0)) {
      T.told = G.time + 12;
      G.ui?.toast?.('Get out to hold it', PAL.yel);
    }
    const h = T.state == 1 && G.players.get(T.holder);
    if (h) {
      cheer(h);
    }
    if (T.boom) {
      const left = Math.ceil(T.boom - G.time);
      if (left != T.count && left > 0) {
        T.count = left;
        G.audio?.play?.('countdown', { p: T.p });
        A.copy(T.p).y = T.top + 0.2;
        G.fx?.ring?.(A, R * 1.4, 0.5, PAL.pink, 1);
      }
    }
    if (!T.double && G.endsAt - G.time < LAST) {
      T.double = true;
      X.say('Last minute', 'Double points');
      G.audio?.play?.('siren', { own: 1 });
    }
    if (!T.near && topScore() >= GOAL - 20) {
      T.near = true;
      X.say('Almost king');
      G.audio?.play?.('siren', { own: 1 });
    }
    if (X.host) {
      run(dt);
    }
  },

  move(p, v) {
    if (!T?.n || T.gone || T.final || G.vehicles?.of?.(p.id)) {
      return;
    }
    const f = flying.get(p.id);
    if (f) {
      return fly(p, v, f);
    }
    for (const q of pads) {
      if (Math.abs(p.p.y - q.y) < 0.8 && (p.p.x - q.x) ** 2 + (p.p.z - q.z) ** 2 < PAD_R * PAD_R) {
        return launch(p);
      }
    }
  },

  // knocking somebody off pays, so there is always a way to score, also while it is contested
  onDie(d) {
    if (!T?.n || T.gone || T.final || !Array.isArray(d.p) || !d.by || d.by == d.id || !inZone(A.fromArray(d.p), 1)) {
      return;
    }
    const by = G.players.get(d.by);
    if (!by) {
      return;
    }
    const king = d.id == T.holder,
      n = king ? 5 : 3;
    if (by.id == G.me) {
      A.y += 4;
      G.fx?.pop?.((king ? 'Dethroned +' : 'Knocked off +') + n, A, 30, PAL.yel, true);
      X.sound('coin');
    }
    if (X.host) {
      X.add(by.id, n, d.p, 'tower');
    }
  },

  over(late) {
    if (T?.final) {
      return G.time > T.final + FINALE - 0.4 ? { win: T.win } : null;
    }
    return late ? { win: winners() } : null;
  },

  // up there, each to their own corner, and at whoever else wants it
  bot(p) {
    if (!T?.n || T.gone) {
      return null;
    }
    let foe = null,
      best = 1e9;
    for (const q of G.players.values()) {
      if (q === p || !q.alive || q.dummy) {
        continue;
      }
      // one who stands on it counts as much nearer than they are
      const d = p.p.distanceTo(q.p) - (inZone(q.p) ? 20 : 0);
      if (d < best) {
        best = d;
        foe = q;
      }
    }
    let h = 0;
    for (const c of p.id) {
      h = (h * 31 + c.charCodeAt(0)) | 0;
    }
    h = Math.abs(h);
    const there = inZone(p.p),
      at = foe && (best < 0 || p.p.distanceTo(foe.p) < (there ? 22 : 10)) ? foe : undefined;
    // half of them take a pad when they are down in the street, the others climb
    let go = null;
    if (h % 2 == 0 && p.p.y < T.top - 2.5 && !flying.has(p.id)) {
      let near = 30;
      for (const q of pads) {
        const d = p.p.distanceTo(q);
        if (d < near) {
          near = d;
          go = q;
        }
      }
    }
    // never standing still for long
    const a = (h % 628) / 100 + Math.floor(G.time / 1.4 + (h % 7)) * 2.4;
    go ||= V(T.p.x + Math.cos(a) * 1.8, T.top, T.p.z + Math.sin(a) * 1.8);
    return { go, at, run: true };
  },

  hud(root) {
    root.innerHTML = `<div class="mo-tw"><div class="mo-tw-head">${CROWN}<b class="mo-tw-who"></b><span></span></div>
<div class="mo-tw-bar"><i class="lead"></i><i class="me"></i></div></div>`;
    el = {
      box: root.firstChild,
      who: root.querySelector('.mo-tw-who'),
      n: root.querySelector('.mo-tw-head span'),
      lead: root.querySelector('i.lead'),
      me: root.querySelector('i.me'),
    };
    shown = '';
  },
  draw() {
    if (!T) {
      return;
    }
    paintZone();
    // the way to the tower, until I stand on it
    const me = G.self();
    sign ||= makeMark(CROWN, '#ffcb1f');
    if (T.n && !T.gone && !T.final && me && !inZone(me.p)) {
      sign.at(A.set(T.p.x, T.top, T.p.z));
    } else {
      sign.off();
    }
    if (!el) {
      return;
    }
    const mine = G.self()?.score || 0,
      h = T.holder && G.players.get(T.holder),
      top = topScore();
    const left = T.boom ? Math.max(1, Math.ceil(T.boom - G.time)) : 0;
    const who = holderText(h, left);
    let tone = '';
    if (left || T.state == 2) {
      tone = ' fight';
    } else if (h) {
      tone = h.id == G.me ? ' mine' : ' theirs';
    }
    const cls = 'mo-tw' + tone;
    const sig = cls + who + mine + ' ' + top;
    if (sig == shown) {
      return;
    }
    shown = sig;
    el.box.className = cls;
    el.who.textContent = who;
    el.n.textContent = mine + ' of ' + GOAL;
    el.me.style.width = Math.min(100, (mine / GOAL) * 100) + '%';
    el.lead.style.width = Math.min(100, (top / GOAL) * 100) + '%';
  },

  snapshot: () =>
    T && {
      p: arr(T.p),
      n: T.n,
      born: T.born,
      when: T.when,
      boom: T.boom,
      kind: T.kind,
      floors: T.floors,
      gone: T.gone,
      final: T.final,
      win: T.win,
    },
  restore(s) {
    if (
      !T ||
      !s ||
      !Array.isArray(s.p) ||
      s.p.length != 3 ||
      !s.p.every(Number.isFinite) ||
      !Number.isInteger(s.n) ||
      s.n < 1
    ) {
      return;
    }
    const t = (x) => clamp(Number(x) || 0, 0, G.time + LONGEST);
    T.p.fromArray(s.p);
    Object.assign(T, {
      n: s.n,
      top: T.p.y,
      born: t(s.born),
      when: t(s.when),
      boom: t(s.boom),
      kind: s.kind == 'all' ? 'all' : 'floor',
      floors: s.floors | 0,
      gone: !!s.gone,
      final: t(s.final),
      win: Array.isArray(s.win) ? s.win.map(String) : [],
    });
    if (!T.gone && !T.floors) {
      level();
    }
    padT = look = 0;
  },
};
