// Pack j: the back scratcher, and five streak items with a big finish. What every field means is in README.md
import { kit as k } from './kit.js';
import { big } from '../core.js';
import { land, sky, shout } from './g.js';
import { pose, inHand, others, land as strikes, feel, say, stars, streak, sweep, bits } from './melee.js';
import { bump, hinge } from './kit.js';
const { sin, cos, hypot, min, max, floor: whole, atan2, PI } = Math;

// no bounds: the little stage of the locker, where everything is small
const small = () => !k.G.world?.bounds;
const edge = a => k.G.world?.bounds?.[a] || 12;
const inside = (v, a) => k.clamp(v, 1 - edge(a), edge(a) - 1);
const ground = (x, z, y = 200) => k.G.world?.ground?.(x, z, y) ?? 0;
const mesh = key => k.G.assets.mesh(key);
const near = d => k.clamp(1 - k.G.cam.position.distanceTo(d) / 60, 0, 1);
const alive = (s, q) => q.alive && q.id !== s.by;
const mineToMove = q => (k.G.mine(q) || q.zombie && k.G.isHost) && !k.G.vehicles?.of?.(q.id);
const cars = () => k.G.vehicles?.list || [];

// the place somebody points at, on the floor and on the map
function spot(p, o, d, far = 80) {
  const w = k.rayWorld(o, d, far), h = k.rayPlayers(o, d, w.t, p.id, .5), v = k.V().copy(o).addScaledVector(d, h ? h.t : w.t);
  if (!h && w.kind == 'block' && Math.abs(w.n.y) < .5) v.addScaledVector(w.n, 1);
  v.x = inside(v.x, 'x'); v.z = inside(v.z, 'z'); v.y = ground(v.x, v.z, v.y + .4);
  return small() ? v : land(v);
}
function cluster(s, at, n, ring, r, dmg, w) {
  for (let i = 0; i < n; i++) {
    const a = i / n * PI * 2, q = k.V(inside(at.x + cos(a) * ring, 'x'), at.y, inside(at.z + sin(a) * ring, 'z'));
    k.explode(q, r, dmg, s.by, w, { knock: 1.2 });
  }
}
const party = (p, y = 2) => k.G.fx?.confetti?.(k.V(p.x, p.y + y, p.z), 70);
const flat = d => { const l = hypot(d.x, d.z); return l > .01 ? k.V(d.x / l, 0, d.z / l) : k.V(0, 0, 1); };
const mark = (x, y, z, r, c = '#ff3b4a') => k.G.fx?.ring?.(k.V(x, y + .2, z), r, .5, c);
const hum = (p, v) => { const n = near(p); if (n > 0) k.G.fx?.hum?.(v * n); };
const shake = (p, v) => { const n = near(p); if (n > 0) k.G.fx?.shake?.(v * n); };

// ---------- shared shapes, made once
let shapes = null;
function kinds() {
  if (shapes) return shapes;
  const T = k.THREE, see = (c, op, add) => new T.MeshBasicMaterial({ color: c, transparent: true, opacity: op, depthWrite: false, side: T.DoubleSide, blending: add ? T.AdditiveBlending : T.NormalBlending });
  return shapes = {
    strip: new T.PlaneGeometry(1, 1).rotateX(-PI / 2).translate(0, 0, .5), tube: new T.CylinderGeometry(1, 1, 1, 16, 1, true).translate(0, .5, 0),
    cone: new T.ConeGeometry(1, 1, 16, 1, true).translate(0, -.5, 0).rotateX(-PI / 2),
    v: new T.Vector3(), w: new T.Vector3(), up: new T.Vector3(0, 1, 0), red: see('#ff3b4a', .34), pale: see('#7dffd9', .3), out: see('#ffd21f', .6), core: see('#fffbe0', .95), lamp: see('#caffee', .4, true),
  };
}
const flatStrip = m => { const o = new k.THREE.Mesh(kinds().strip, m); o.renderOrder = 2; return o; };
// a warning stripe on the floor from a to b, seen from the group at `at`
function stripe(o, at, a, b, w) {
  o.position.set(a.x - at.x, a.y - at.y + .12, a.z - at.z);
  o.rotation.y = atan2(b.x - a.x, b.z - a.z); o.scale.set(w, 1, max(.1, hypot(b.x - a.x, b.z - a.z)));
}

// ---------- the big blast of each, and the small ones on the way
function bangOf(big, little) {
  return (p, d, n) => {
    if (d.r > big) { k.G.fx?.explode?.(p, d.r); k.G.fx?.shake?.(.5 * n); k.G.fx?.ring?.(p, d.r * 2.6, .7, '#fff3c0'); } else little(p, d, n);
  };
}
const dustBang = (p, d, n) => {
  k.burst(k.smoke, p, 6, 7, 3, () => ({ s: k.rr(.5, 1.1), grow: .3, c: '#fff6e8', c2: '#b9a3ae', op: .75, life: k.rr(.5, .9), drag: 3 }));
  k.G.fx?.ring?.(p, d.r * 1.6, .3, '#fff6e8'); k.G.fx?.shake?.(.2 * n);
};

// ---------- where the orbital line starts and ends
const aimed = (p, far = 90) => spot(p, k.eyeOf(p, k.V()), k.aimOf(p, k.V()), far);
const heading = p => (atan2(-cos(p.yaw), -sin(p.yaw)) * 180 / PI + 360) % 360;
function beamAt(s, u, out) { return out.copy(s.p).lerp(s.b, k.clamp(u, 0, 1)); }

// the fist: me when I fire, a bot when somebody is near enough
function wantsSlam(q) {
  // with something to swing the fire button slams too
  const I = k.G.input, swings = k.G.weapons.defs[q.w]?.melee;
  if (q.id === k.G.me) return !!(I?.alt || swings && I?.fire) && k.G.canPlay();
  return !!q.bot && !!k.prey(q.p, q.id, 14);
}
// up with both fists, and down with everything
function slam(s, q) {
  s.wind = .42; s.drop = false;
  q.ground = false; q.v.y = 17;
  k.sound('giant_heave', q.p, { own: q.id === k.G.me });
  // the zoom button of a finger or a trackpad stays on: one press is one slam
  if (q.id === k.G.me) k.G.input?.unzoom?.();
}
function slamming(s, q, dt) {
  s.wind -= dt;
  if (!s.drop) { if (s.wind < 0) { s.drop = true; s.wind = .7; q.v.y = -42; } return; }
  if (!q.ground && s.wind > 0) { q.v.y = Math.min(q.v.y, -42); return; }
  s.wind = 0;
  const x = inside(q.p.x - sin(q.yaw) * 4, 'x'), z = inside(q.p.z - cos(q.yaw) * 4, 'z');
  k.explode(k.V(x, ground(x, z, q.p.y + 6) + 1, z), SLAM, 90, s.by, 'giant', { knock: 2.4, safe: true });
}
// what it does to the street: a flash, three waves of slabs running outwards, and dust
const SLAM = 8.5, STONE = ['#8d8799', '#6f6880', '#b3a9b8', '#54506a'];
function quake(p, d, n) {
  const fx = k.G.fx, y = ground(p.x, p.z, p.y + 2) + .1, me = k.G.self(), own = d.by === k.G.me;
  if (own) n = 1; // the camera stands far behind, it is still my fist
  k.sound('giant_slam', p, { own });
  fx?.shake?.(1.1 * n); fx?.punch?.(.9 * n);
  if (n > .6) { fx?.flash?.('#fff6e6', .18); k.G.hitstop?.(.07); k.G.input?.rumble?.(1, 320); }
  fx?.ring?.(k.V(p.x, y, p.z), 24, .75, '#fff3c0', true);
  for (let w = 0; w < 3; w++) {
    k.after(me || { id: k.G.me }, w * .11, () => {
      const R = 3 + w * 4.2, many = 11 + w * 5;
      fx?.ring?.(k.V(p.x, y + .05, p.z), R * 2.1, .4, w ? '#ffcb1f' : '#ffffff', true);
      for (let i = 0; i < many; i++) {
        const q = (i + k.rr(-.3, .3)) / many * 2 * PI, c = cos(q), t = sin(q), x = p.x + c * R, z = p.z + t * R, at = k.V(x, ground(x, z, p.y + 3) + .2, z);
        fx?.cube?.({ p: at, v: k.V(c * k.rr(2, 6), k.rr(11, 17) - w * 2.5, t * k.rr(2, 6)), s: k.rr(.45, 1.05) - w * .12, c: STONE[i % 4], life: k.rr(1.1, 1.7), g: 30 });
        if (i % 2) fx?.smoke?.({ p: at.clone(), v: k.V(c * 9, k.rr(1, 4), t * 9), s: k.rr(.9, 1.6), grow: .5, c: '#fff6e8', c2: '#b9a3ae', op: .7, life: k.rr(.6, 1), drag: 3 });
      }
    });
  }
}

// the way a tornado goes: after whoever is nearest at each turn, and over solid ground
function wander(s) {
  const way = [s.p.clone()];
  let a = atan2(s.d.z, s.d.x);
  for (let i = 0; i < 8; i++) {
    const from = way[i], prey = !small() && k.prey(from, s.by, 60), turn = s.f() - .5;
    a = prey && i % 3 != 2 ? atan2(prey.p.z - from.z, prey.p.x - from.x) + turn * 1.4 : a + turn * 3.4;
    const to = k.V(inside(from.x + cos(a) * 9, 'x'), from.y, inside(from.z + sin(a) * 9, 'z'));
    way.push(small() || !k.G.world.hazard?.(to.x, ground(to.x, to.z, 40) + .02, to.z) ? to : from.clone());
  }
  return way;
}

const TRAIN = { warn: 1.4, speed: 36, cars: 3, gap: 5.6 };
const Y = () => k.V(0, 1, 0);

// ---------- the back scratcher ----------
// Three torn strips next to each other, hooked at the ends: what claws leave behind. Also used by the monsters of Horror
export function rakeGeo(THREE, wide = .07) {
  const P = [], I = [], n = 14;
  for (let c = -1; c < 2; c++) {
    const at = P.length / 3;
    for (let i = 0; i <= n; i++) {
      const u = i / n, x = c * .3 + .3 * Math.sin(u * Math.PI) - .15, y = .75 - 1.5 * u - c * .09, w = wide * (c ? .75 : 1) * Math.sin(Math.PI * Math.min(.98, Math.max(.02, u))) ** .6;
      P.push(x - w, y, 0, x + w, y, 0);
      if (i < n) { const q = at + i * 2; I.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); }
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); return g;
}
const rakeMake = c => g => {
  g.m = [c, '#ffffff'].map((col, i) => {
    const m = new k.THREE.Mesh(k.shared(i ? 'rake_thin' : 'rake_wide', () => rakeGeo(k.THREE, i ? .035 : .095)), new k.THREE.MeshBasicMaterial({ color: col, transparent: true, depthWrite: false, depthTest: !i, side: 2 }));
    m.position.z = i * .01; m.renderOrder = 7 + i; g.add(m); return m;
  });
};
// faces whoever looks, tilted the way the swing went, torn open fast and fading
const rakeDraw = (s, q, size) => {
  if (!(s.g.visible = q >= 0 && q < 1)) return;
  s.g.quaternion.copy(k.G.cam.quaternion); s.g.rotateZ(s.tilt);
  const open = Math.min(1, q * 4); s.g.scale.set(size * (1 + q * .15), size * (.25 + .75 * open), size);
  s.g.m.forEach((m, i) => { m.material.opacity = (i ? 1 : .8) * (1 - q * q); });
};
const PINK = ['#ff3d8f', '#ffffff', '#ffcb1f'];
// [seconds, x, y, z, rx, ry, rz] for one hand, seen from the right one: back, out, and across
const RAKE = [[0, 0, 0, 0, 0, 0, 0], [.04, .14, .16, .12, -.65, -.6, .5], [.1, -.22, -.1, -.34, .5, .5, .7], [.16, -.3, -.2, -.22, .75, .75, .9], [.38, 0, 0, 0, 0, 0, 0]];
// both hands at once: up high, then down through whoever is there
const POUNCE = [[0, 0, 0, 0, 0, 0, 0], [.1, .14, .3, .14, -1.1, -.4, .5], [.18, -.14, -.06, -.5, .35, .35, .5], [.28, -.2, -.28, -.35, .9, .55, .7], [.6, 0, 0, 0, 0, 0, 0]];
const UPRIGHT = [[0, 0, 0, 0, 0, 0, 0], [.04, 0, .25, 0, -1.3, 0, 0], [.1, 0, -.15, .35, .5, .3, .3], [.4, 0, 0, 0, 0, 0, 0]];
const OVER = [[0, 0, 0, 0, 0, 0, 0], [.1, 0, .6, -.1, -1.9, .1, 0], [.2, 0, -.2, .45, .8, .3, .2], [.3, 0, -.25, .4, .9, .35, .25], [.6, 0, 0, 0, 0, 0, 0]];
let leapt = -9;

export default {
  // left, right, left, and the fourth one is a pounce with both
  claws: {
    cd: .2, kick: 1.8, shake: 0, punch: 0, range: 3.5, reach: 12, hit: 28, melee: 1, stand: 'glove',
    fire(p, o, d, s, mine) {
      const q = k.state(p), t = k.G.time, n = q.rake = t >= q.rakeT && t - q.rakeT < .75 ? (q.rake + 1) % 4 : 0; q.rakeT = t;
      const left = !!p.side, leap = n == 3, own = p.id === k.G.me, tilt = left ? .6 : -.6, lag = leap ? .18 : .05, reach = leap ? 3.9 : 3.2, wide = leap ? .3 : .5;
      if (leap) {
        if (own) leapt = t;
        if (mine) {
          q.cool = .45;
          if (Math.hypot(p.v.x, p.v.z) < 15) k.shove(p, k.V(d.x, 0, d.z).setLength(p.ground ? 11 : 6).setY(p.ground ? 4.5 : 1));
        }
        k.sound('claws_leap', p.p, { own });
      }
      for (const way of leap ? [1, -1] : [left ? -1 : 1]) {
        sweep(p, o, d, s, mine, lag - .04, way * -.75, way);
        k.add('claws_air', p.id, mine, o, d, s, { lag, tilt: way * -.6, size: leap ? 1.15 : .75 });
      }
      k.swing(p, mine, { dmg: leap ? 28 : 15, knock: leap ? 14 : 2, up: leap ? .4 : .05, reach, wide, lag });
      strikes(p, lag, reach, wide, (at, who) => {
        say(p, who ? 'claws_flesh' : 'claws_wall', at, { pitch: leap ? .82 : left ? .92 : 1.08 }); feel(p, who, leap ? .4 : .1);
        for (const way of leap ? [1, -1] : [1]) k.add('claws_cut', p.id, mine, at, d, s, { tilt: leap ? way * .75 : tilt, size: leap ? 1.5 : .9 });
        stars(at, leap ? 14 : 5, PINK, leap ? 15 : 8);
        if (who) k.puff(at, { s: leap ? .45 : .22, c2: '#ff3d8f', life: .13 });
        else bits(at, leap ? 8 : 3, ['#c3cbe0', '#fff6e6', '#ffcb1f'], .08, 4, 5);
        if (leap) k.G.fx?.ring?.(at, 2.2, .25, '#ff3d8f', 0);
      });
    },
    shots: {
      claws_arc: streak('#ff6aa8', 2),
      claws_air: {
        cap: 10, stays: 1, make: rakeMake('#ff3d8f'),
        start(s) { s.g.visible = false; s.life = s.lag + .2; },
        step(s) { const o = k.owner(s); if (!o?.alive || s.t > s.life) return k.drop(s); k.eyeOf(o, s.p).addScaledVector(k.aimOf(o, k.V()), 2.4); s.p.y -= .15; },
        draw(s) { rakeDraw(s, (s.t - s.lag) / .2, s.size * (s.by === k.G.me ? .8 : 1)); },
      },
      claws_cut: {
        cap: 12, stays: 1, make: rakeMake('#d5124f'),
        start(s) { s.life = .34; s.g.visible = false; },
        step(s) { if (s.t > s.life) k.drop(s); },
        draw(s) { rakeDraw(s, s.t / s.life, s.size); },
      },
    },
    look: {
      s: .36, p: [.42, -.4, -.76], m: [.1, 1.3], fl: 0,
      // turned in a little, flexing now and then
      pose(v) {
        v.o.rx -= .1; v.o.ry += .16; v.o.rz += .1; v.o.y += .012 * sin(v.t * 5); v.o.z += .02 * sin(v.t * 2.2);
        const q = k.G.time - leapt; if (q >= 0 && q < .6) inHand(v, pose(POUNCE, q));
      },
      draw(v, d) { v.o.y -= d * .45; v.o.ry -= d * 1.3; v.o.x -= d * .15; },
      // sharpen them on each other
      inspect(v, q, e) { const w = sin(q * PI * 8) * e; v.o.x -= .24 * e; v.o.y += .16 * e; v.o.ry += .6 * e; v.o.rz += .25 * w; v.o.rx -= .25 * e + .12 * w; if (w > .6 && v.whet < .6) k.sound('claws_whet', null, { own: 1, vol: .5 }); v.whet = w; },
    },
    hold: {
      p: [-.4, 1.06, .52], s: .72, k: .2,
      // others see the same count: the fourth swing goes over the head
      act: others((o, fresh, was) => { if (fresh) o.n = was < .75 ? ((o.n || 0) + 1) % 4 : 0; return o.n == 3 ? OVER : UPRIGHT; }),
    },
    move(b, m) {
      const g = b.bell.parent, [x, y, z, rx, ry, rz] = pose(RAKE, m.act);
      if (m.first) {
        const h = g.parent, s = h.position.x < 0 ? -1 : 1;
        h.position.x += s * x; h.position.y += y; h.position.z += z; h.rotation.x += rx; h.rotation.y += s * ry; h.rotation.z += s * rz; h.updateMatrix();
      } else {
        const s = g.body ? 1 : -1; g.rotation.set(rx, s * ry * 1.2, s * rz); g.position.set(s * -x, y, -z * 1.6);
      }
      const w = Math.exp(-m.act * 3); hinge(b.bell, 'x', .14 * sin(m.t * 3.3) + .9 * w * sin(m.act * 17), 0, -.25, -.44); b.bell.rotation.z = .1 * sin(m.t * 2.4) + .5 * w * sin(m.act * 13);
    },
    // three blades whetting past each other, and the little bell
    sound({ take, streak }) { take('claws', .26, p => { for (let i = 0; i < 3; i++) { p.struck('steel', 2300 + i * 430, .6, { dl: i * .018, rub: .06, d: .25 }); p.air(1900 + i * 500, .1, .7, { dl: i * .018, at: .6, edge: .8 }); } p.struck('brass', 2950, .22, { dl: .08, d: .35 }); }, .8, { rate: streak(.75) % 2 ? .86 : 1.08, takes: 4 }); },
    sounds: {
      // an angry cat the size of a fridge
      leap({ take }) { take('claws leap', .6, p => { p.say('iau', [520, 920, 380], .42, 1, { rough: .7, breath: .4, size: 1.1 }); p.air(900, .4, .8, { at: .6, edge: .4 }); p.struck('brass', 2600, .3, { dl: .05, d: .5 }); }, 1, { takes: 3, wild: .07 }); },
      // three tears in a row
      flesh({ take }) { take('claws flesh', .35, p => { for (let i = 0; i < 3; i++) p.noise('bandpass', 2600 - i * 500, 700, .09, 1 - i * .15, { dl: i * .035, grain: 1800, q: 1.2 }); p.struck('flesh', 200, 1); p.struck('steel', 1900, .3, { d: .2 }); }, 1, { takes: 4, wild: .06 }, .6); },
      // down a blackboard, briefly
      wall({ take }) { take('claws wall', .45, p => { for (const [f, t] of [[1850, 0], [2420, .025], [3010, .05]]) p.tone('sawtooth', f, f * .72, .24, .4, { dl: t, flut: [47, .8], lp: 5200 }); p.struck('stone', 380, .8); p.drops('stone', 900, 4, .4, { dl: .1, gap: .05 }); }, .6, { takes: 3, wild: .07 }); },
      whet({ take }) { take('claws whet', .35, p => { p.struck('steel', 2600, 1, { rub: .14, d: .3 }); p.noise('highpass', 4800, 7600, .14, .4, { a: .08 }); }, .8, { takes: 4, wild: .08 }); },
    },
    limits: { loud: .4, lim: [.06, 5], extra: 1.2, feel: 'blade' },
    duel: 2, puff: { c: '#ffffff', d: '#ff3d8f', v: 13, n: 4, s: .18, life: .22, wide: 4, cd: .2 },
  },
  // hold, sweep the view, let go: a satellite shaped like you know what carves along that line
  orbital: {
    cd: .9, kick: 5, shake: .06, punch: .2, range: 80, hit: 120, total: 520, boom: 7, power: true, charge: { full: 2.2, keep: .5 },
    // where the line starts: where I looked when I pressed
    aimStart(p, s) { s.lineA = aimed(p); s.lineT = 0; },
    // the line in one number: whole part the way it runs, hundredths its length. Below zero: only tapped
    aimX(p, s) {
      const a = s.lineA, b = aimed(p), far = a ? hypot(b.x - a.x, b.z - a.z) : 0;
      if (far < 5) return -(whole(heading(p)) + 1);
      return +(whole((atan2(b.z - a.z, b.x - a.x) * 180 / PI + 360) % 360) + min(60, Math.round(far)) / 100).toFixed(2);
    },
    aimTrace(p, s, dt) {
      if (!s.lineA || (s.lineT -= dt) > 0) return;
      s.lineT = .1;
      const a = s.lineA, b = aimed(p);
      for (let i = 0; i <= 6; i++) { const x = a.x + (b.x - a.x) * i / 6, z = a.z + (b.z - a.z) * i / 6; mark(x, ground(x, z, max(a.y, b.y) + 1), z, i % 6 ? .7 : 1.8, '#ffd21f'); }
    },
    fire(p, o, d, seed, mine, x) {
      const b = spot(p, o, d, 90), tap = !(x >= 0), a = k.V();
      const deg = (tap ? -(x || -1) - 1 : whole(x)) * PI / 180, len = small() ? 5 : tap ? 24 : k.clamp(Math.round((x % 1) * 100), 5, 60);
      const dx = cos(deg), dz = sin(deg), back = tap || small() ? len / 2 : len;
      a.set(inside(b.x - dx * back, 'x'), 0, inside(b.z - dz * back, 'z'));
      if (tap || small()) b.set(inside(b.x + dx * len / 2, 'x'), b.y, inside(b.z + dz * len / 2, 'z'));
      a.y = ground(a.x, a.z, b.y + 1);
      k.add('orbital', p.id, mine, a, k.V(dx, 0, dz), seed, { b });
    },
    shots: {
      orbital: {
        cap: 4, stays: true,
        make(g) {
          const S = kinds(), sat = g.sat = mesh('orbital.sat'), beam = g.beam = new k.THREE.Group();
          for (const [m, w] of [[S.out, 1], [S.core, .45]]) { const t = new k.THREE.Mesh(S.tube, m); t.scale.set(w, 1, w); t.renderOrder = 3; beam.add(t); }
          g.add(sat, beam, g.line = flatStrip(S.red));
        },
        start(s) {
          if (!s.b) return k.drop(s, true);
          s.len = hypot(s.b.x - s.p.x, s.b.z - s.p.z); s.warn = small() ? .4 : 1.3; s.secs = k.clamp(s.len / 14, 1.2, 3.6); s.life = s.warn + s.secs + .9;
          s.at = s.p.clone(); s.gy = ground(s.p.x, s.p.z);
          s.high = small() ? 3 : sky(max(ground(s.p.x, s.p.z), ground(s.b.x, s.b.z)) + 26);
          s.g.sat.scale.setScalar(small() ? .22 : 1.4);
          k.G.assets.want('orbital.sat'); k.sound('orbital_sat', s.b);
          shout('Orbital', s.b, '#ffd21f');
        },
        step(s, dt) {
          const u = (s.t - s.warn) / s.secs;
          if (u < 0) {
            if ((s.tick -= dt) < 0) { s.tick = .32; for (let i = 0; i <= 5; i++) { beamAt(s, i / 5, s.at); mark(s.at.x, ground(s.at.x, s.at.z), s.at.z, 1.6); } }
            return;
          }
          if (!s.state) { s.state = 1; s.tick = 0; k.sound('orbital_beam', s.b); }
          beamAt(s, u, s.at); s.gy += (ground(s.at.x, s.at.z) - s.gy) * min(1, dt * 14); s.at.y = s.gy;
          if (u < 1) {
            if ((s.tick -= dt) < 0) {
              s.tick = .04;
              k.spark(s.at, { v: k.V(k.rr(-14, 14), k.rr(4, 16), k.rr(-14, 14)), s: k.rr(1, 2), line: 1.4, c: k.rr(0, 1) < .5 ? '#fff' : '#ffd21f', life: .35 });
              k.smoke(s.at, { v: k.V(k.rr(-2, 2), k.rr(2, 5), k.rr(-2, 2)), s: .6, grow: .4, c: '#7a6a86', c2: '#3a2d44', op: .6, life: .9 });
              hum(s.at, .32);
            }
            // carve: at the roof and again in the street below it
            while (s.mine && s.n * 3.6 <= u * s.len && s.n * 3.6 <= s.len) {
              const q = beamAt(s, s.n++ * 3.6 / (s.len || 1), k.V()), top = ground(q.x, q.z);
              q.y = top + .5; k.explode(q, 3.2, 120, s.by, 'orbital', { knock: 1.1 });
              if (top > 4) k.explode(k.V(q.x, 1.6, q.z), 3.2, 120, s.by, 'orbital', { knock: 1.1 });
            }
          } else if (s.state == 1) {
            s.state = 2;
            if (s.mine) { const q = s.b.clone(); q.y = ground(q.x, q.z) + 1; k.explode(q, 7, 150, s.by, 'orbital', { knock: 1.6 }); }
            party(s.b);
          }
          if (s.state == 2 && s.t > s.warn + s.secs + .3) {
            s.state = 3;
            if (s.mine) cluster(s, k.V(s.b.x, ground(s.b.x, s.b.z) + 1, s.b.z), 5, 7, 4, 70, 'orbital');
          }
          if (s.t > s.life) k.drop(s, true);
        },
        draw(s) {
          const g = s.g, u = (s.t - s.warn) / s.secs, sat = g.sat, inn = min(1, s.t * 1.6), out = max(0, s.t - s.warn - s.secs) * 24;
          const cx = (s.p.x + s.b.x) / 2, cz = (s.p.z + s.b.z) / 2;
          sat.position.set(cx - s.p.x + sin(s.t * 1.3) * .8, s.high - s.p.y + (1 - inn) ** 2 * (small() ? 2 : 30) + out, cz - s.p.z);
          sat.rotation.set(sin(s.t * 2) * .08, s.t * .7, sin(s.t * 1.6) * .1);
          stripe(g.line, s.p, s.p, s.b, 2.6 + .5 * sin(s.t * 18));
          g.line.visible = u < 0;
          g.beam.visible = u >= 0 && s.t < s.warn + s.secs + .45;
          if (!g.beam.visible) return;
          const from = g.beam.position.copy(sat.position); from.y -= small() ? .35 : 2.2;
          const S = kinds(), to = S.v.subVectors(s.at, s.p).sub(from), len = to.length();
          g.beam.quaternion.setFromUnitVectors(S.up, to.divideScalar(len || 1));
          const w = (small() ? .25 : 1.4) * min(1, u * 12) * (u > 1 ? max(.02, 1 - (s.t - s.warn - s.secs) / .45) * 1.8 : 1 + .16 * sin(s.t * 55));
          g.beam.scale.set(w, len, w);
        },
      },
    },
    bang: bangOf(5, (p, d, n) => { k.G.fx?.explode?.(p, d.r * .75, { quiet: 1 }); k.G.fx?.shake?.(.15 * n); }),
    look: { s: .34, p: [.44, -.42, -1.05], m: [0, .8], fl: 0, held: 1 }, hold: { toss: 1 },
    // two beeps and it has you
    sound({ take }) { take('orbital', .6, p => { p.part('click', 1); p.tone('square', 1760, 1760, .08, .4, { dl: .04, lp: 5000, stay: .8 }); p.tone('square', 2350, 2350, .16, .45, { dl: .16, lp: 5000, stay: .8 }); }, .45, { takes: 1 }); },
    sounds: {
      charge({ take }) { take('orbital_charge', 2.4, p => { p.tone('sawtooth', 190, 760, 2.2, .35, { a: .3, stay: .8, lp: 2200, vib: [19, 14] }); [0, 1, 2, 3, 4, 5, 6, 7].forEach(i => p.tone('sine', 1500 + i * 120, 1500 + i * 120, .06, .4, { dl: i * .26 })); }, .3, { takes: 1 }); },
      sat({ take }) { take('orbital_sat', 1.6, p => { p.notes('triangle', 220, [0, 7, 12, 19, 24], .14, .5, .5, { vib: [9, 8] }); p.noise('bandpass', 400, 4200, 1.3, .5, { a: 1, q: 2 }); p.room('hall', .4); }, .5, { takes: 1 }); },
      beam({ take, dip }) {
        take('orbital_beam', 3.4, p => {
          for (const f of [55, 110.6, 221]) p.tone('sawtooth', f, f * 1.25, 3.2, .55, { a: .06, stay: .85, lp: 1800, vib: [27, f * .04], fm: [1.41, f, f] });
          p.noise('highpass', 2600, 5200, 3.1, .45, { stay: .85, grain: 5000 }); p.noise('lowpass', 900, 200, 3.2, .8, { stay: .8, grain: 700 }); p.crack(1.5, 4200);
        }, .85, { takes: 1 });
        dip(.25, 3);
      },
      boom({ take }) { take('orbital_boom', .6, p => { p.drop(46, 1, .25, { dirt: 5 }); p.noise('highpass', 3600, 1400, .4, .5, { grain: 1500 }); }, .22); },
      hit({ take }) { take('orbital_hit', .2, p => p.tone('sawtooth', 900, 120, .15, .8, { fm: [2.7, 400, 20] }), .25); },
    },
    limits: { loud: .7, feel: 'zap' },
    bot: { arc: [0, 0], min: 14 },
  },

  // four storeys of monke
  giant: {
    cd: .9, kick: 8, shake: .2, punch: .4, range: 30, hit: 110, total: 600, boom: 9, power: true,
    fire(p, o, d, seed, mine) { k.add('giant', p.id, mine, p.p.clone(), flat(d), seed); },
    shots: {
      giant: {
        cap: 8, stays: true,
        make() {},
        start(s) {
          const q = k.G.players.get(s.by);
          k.sound('giant_grow', s.p, { own: s.by === k.G.me }); s.life = 14.5; s.walk = s.wind = 0; s.last = s.p.clone(); s.boomT = .35;
          k.G.fx?.ring?.(k.V(s.p.x, s.p.y + .2, s.p.z), 10, .6, '#ffd21f');
          if (!q || small()) { s.life = .7; return; }
          const back = k.state(q).prev, held = q.load.includes(back) ? back : q.load[0];   // what comes back to the hand
          q.giantT = k.G.time + s.life + .3; q.giantS = s; q.maxHp = 500; q.hp = 500; s.slam = .6;
          shout('Giant', s.p);
          if (q.id === k.G.me) k.G.ui?.toast?.(k.G.weapons.defs[held]?.melee ? 'Fire to slam' : k.G.input?.touch ? 'Shoot, or tap Slam' : 'Shoot. Zoom to slam', '#ffcb1f');
        },
        step(s, dt) {
          const q = k.G.players.get(s.by);
          if (small()) {
            if ((s.tick -= dt) < 0) { s.tick = .08; k.G.fx?.ring?.(k.V(s.p.x, s.p.y + s.t * 5, s.p.z), 2 + s.t * 2, .3, '#ffd21f'); }
            return void (s.t > s.life && k.drop(s, true));
          }
          // going down in Zombies ends it, nobody stomps lying flat
          if (!q?.alive || q.giantS !== s || k.G.zombies?.isDown(q)) return k.drop(s, true);
          s.p.copy(q.p);
          const moved = hypot(s.p.x - s.last.x, s.p.z - s.last.z);
          s.walk += min(moved, 3); s.last.copy(s.p);
          if (s.walk > 4.2 && q.ground !== false) {
            s.walk = 0; k.sound('giant_step', s.p, { own: s.by === k.G.me, vol: s.by === k.G.me ? .7 : 1 }); shake(s.p, .35);
            dustBang(k.V(s.p.x, s.p.y + .3, s.p.z), { r: 4 }, 0);
          }
          if (s.mine) {
            const grown = s.t > .5;
            if (grown && (s.tick -= dt) < 0) {
              s.tick = .35;
              for (const t of k.G.targets()) {
                if (!alive(s, t) || hypot(t.p.x - s.p.x, t.p.z - s.p.z) > 4.6 || t.p.y > s.p.y + 5 || t.p.y < s.p.y - 3) continue;
                k.hurt(t, 34, s.by, 'giant', k.V(t.p.x - s.p.x, 0, t.p.z - s.p.z).normalize().setY(.9).normalize(), { knock: 26 });
              }
              for (const v of cars()) if (!v.dead && hypot(v.p.x - s.p.x, v.p.z - s.p.z) < 4 + v.r && Math.abs(v.p.y - s.p.y) < 6) k.hurtVehicle(v, 90, s.by, 'giant');
            }
            if (s.wind > 0) slamming(s, q, dt);
            else if (grown && (s.slam -= dt) < 0 && wantsSlam(q)) { s.slam = .8; slam(s, q); }
            // whatever is in the way of that body comes down
            if (grown && (s.boomT -= dt) < 0) {
              s.boomT = .12;
              let found = null;
              for (let i = 0; i < 16 && !found; i++) {
                const a = i * PI / 8, x = s.p.x + cos(a) * 2.9, z = s.p.z + sin(a) * 2.9;
                if (Math.abs(x) >= edge('x') || Math.abs(z) >= edge('z')) continue;
                for (const h of [2.2, 5.5, 9, 11.5]) if (k.G.world.solid(x, s.p.y + h, z)) { found = { x: s.p.x + cos(a) * 2.2, z: s.p.z + sin(a) * 2.2 }; break; }
              }
              if (found) {
                s.boomT = .5;
                k.explode(k.V(found.x, s.p.y + 4.3, found.z), 4.2, 0, s.by, 'giant');
                k.explode(k.V(found.x, s.p.y + 9.4, found.z), 4.2, 0, s.by, 'giant');
              }
            }
          }
          if (s.t > s.life) {
            if (s.mine) k.explode(k.V(s.p.x, s.p.y + .6, s.p.z), 9, 110, s.by, 'giant', { knock: 2, safe: true });
            k.drop(s, true);
          }
        },
        end(s) {
          const q = k.G.players.get(s.by);
          if (!q || q.giantS !== s) return;
          q.giantS = null; q.giantT = 0; q.maxHp = q.king ? q.maxHp : 100; q.hp = min(q.hp, q.maxHp);
          if (q.alive) { k.sound('giant_shrink', q.p, { own: q.id === k.G.me }); k.burst(k.smoke, k.V(q.p.x, q.p.y + 4, q.p.z), 18, 9, 6, () => ({ s: k.rr(.8, 1.6), grow: .4, c: '#fff6e8', c2: '#ffd21f', op: .8, life: k.rr(.4, .9), drag: 4 })); }
        },
      },
    },
    bang: (p, d, n) => (d.r == SLAM ? quake : bangOf(7, dustBang))(p, d, n),
    look: { s: .32, p: [.45, -.42, -1.05], m: [0, .9], fl: 0, held: 1 }, hold: { toss: 1 },
    // a gulp
    sound({ take }) { take('giant', .7, p => { p.say('ou', [420, 190], .3, .9, { size: 1.1 }); p.tone('sine', 520, 140, .18, .7, { dl: .24 }); p.struck('glass', 520, .5); }, .5); },
    sounds: {
      grow({ take, dip }) {
        take('giant_grow', 2.2, p => { p.say('uoa', [90, 200, 70], 1.6, 1, { size: 1.9, rough: .6, dl: .35 }); p.tone('sawtooth', 50, 420, 1, .4, { a: .8, lp: 900, vib: [11, 20] }); p.drop(38, 1, .8, { dl: .35, dirt: 5 }); p.room('hall', .3); }, .9, { takes: 1 });
        dip(.35, 1.8);
      },
      heave({ take }) { take('giant_heave', .6, p => { p.say('ao', [110, 260], .45, 1, { size: 1.8, rough: .7 }); p.noise('bandpass', 300, 1100, .4, .5, { a: .2 }); }, .6); },
      slam({ take, dip }) {
        take('giant_slam', 1.9, p => {
          p.drop(30, 1.4, .9, { dirt: 6 }); p.struck('stone', 52, 1.5, { d: 2 }); p.crack(1.4, 2600); p.noise('lowpass', 1500, 70, 1.4, 1, { grain: 700 });
          p.drops('stone', 340, 16, .8, { dl: .12, gap: .07 }); p.room('hall', .25);
        }, 1);
        dip(.35, .9);
      },
      step({ take }) { take('giant_step', .8, p => { p.drop(34, 1, .35, { dirt: 4 }); p.struck('skin', 48, 1.2, { d: 1.6 }); p.drops('stone', 500, 4, .3, { dl: .08, gap: .07 }); }, .7); },
      shrink({ take }) { take('giant_shrink', 1, p => { p.say('ia', [200, 760], .6, .9, { size: .9 }); p.spring(260, .6, .6, { gap: .04 }); }, .5, { takes: 1 }); },
      boom({ take }) { take('giant_boom', 1, p => { p.struck('stone', 80, 1.2, { d: 2 }); p.drops('stone', 380, 8, .6, { dl: .05, gap: .07 }); p.drop(42, .8, .3, { dirt: 4 }); }, .4); },
      hit({ take }) { take('giant_hit', .25, p => p.struck('skin', 70, 1.2), .3); },
    },
    limits: { loud: .75, feel: 'heavy' },
    bot: { arc: [0, 0], min: 0 },
  },

  // it does not stop for anything, but it does blow the horn first
  ghosttrain: {
    cd: .9, kick: 6, shake: .1, punch: .25, range: 80, hit: 170, total: 340, boom: 8, power: true,
    fire(p, o, d, seed, mine) {
      const b = spot(p, o, d), f = flat(d), far = 6;
      // from the edge of the map to the other edge, through the place pointed at
      let t0 = -999, t1 = 999;
      for (const a of ['x', 'z']) if (Math.abs(f[a]) > 1e-4) {
        const u = (-edge(a) - far - b[a]) / f[a], w = (edge(a) + far - b[a]) / f[a];
        t0 = max(t0, min(u, w)); t1 = min(t1, max(u, w));
      }
      if (small()) { t0 = -5; t1 = 5; }
      // low through a town. On the sky maps as high as what was pointed at, or it would run under the islands
      const y = min(b.y, k.G.world?.hazard?.(0, -1, 0) === 'void' ? 20 : 6);
      k.add('ghosttrain', p.id, mine, k.V(b.x + f.x * t0, y, b.z + f.z * t0), f, seed, { len: min(260, max(4, t1 - t0)) });
    },
    shots: {
      ghosttrain: {
        cap: 3, stays: true,
        make(g) {
          const S = kinds(), list = g.cars = [mesh('ghosttrain.loco')];
          for (let i = 0; i < TRAIN.cars; i++) list.push(mesh('ghosttrain.car'));
          g.lamp = new k.THREE.Mesh(S.cone, S.lamp); g.lamp.renderOrder = 3;
          g.add(...list, g.lamp, g.line = flatStrip(S.pale));
        },
        start(s) {
          s.len ||= 60; s.warn = small() ? .6 : TRAIN.warn; s.speed = small() ? 9 : TRAIN.speed;
          s.end = s.p.clone().addScaledVector(s.d, s.len);
          s.life = s.warn + (s.len + TRAIN.cars * TRAIN.gap) / s.speed + .2;
          for (const c of s.g.cars) c.scale.setScalar(small() ? .3 : 1);
          k.G.assets.want('ghosttrain.loco'); k.G.assets.want('ghosttrain.car');
          // the horn comes from where you are standing nearest to the track
          const c = k.G.cam.position, along = k.clamp((c.x - s.p.x) * s.d.x + (c.z - s.p.z) * s.d.z, 0, s.len);
          k.sound('ghosttrain_horn', s.p.clone().addScaledVector(s.d, along));
          shout('Train', s.p.clone().addScaledVector(s.d, along), '#7dffd9');
        },
        step(s, dt) {
          const u = (s.t - s.warn) * s.speed, y = s.p.y;
          if (u < 0) {
            if ((s.tick -= dt) < 0) { s.tick = .34; for (let a = 4; a < s.len; a += 9) mark(s.p.x + s.d.x * a, ground(s.p.x + s.d.x * a, s.p.z + s.d.z * a, y + 3), s.p.z + s.d.z * a, 2.2); }
            return;
          }
          if (!s.state) { s.state = 1; s.tick = 0; k.sound('ghosttrain_chug', k.V(s.p.x, y, s.p.z)); }
          const head = kinds().w.set(s.p.x + s.d.x * min(u, s.len), y, s.p.z + s.d.z * min(u, s.len));
          if (u < s.len) {
            if ((s.tick -= dt) < 0) {
              s.tick = .05;
              k.smoke(k.V(head.x - s.d.x * .6, y + 5.4, head.z - s.d.z * .6), { v: k.V(k.rr(-1, 1), k.rr(3, 6), k.rr(-1, 1)), s: .7, grow: .5, c: '#eafff8', c2: '#5fb8a4', op: .7, life: 1.2 });
              for (const side of [-1, 1]) k.spark(k.V(head.x + s.d.z * side * 1.4, y + .2, head.z - s.d.x * side * 1.4), { v: k.V(-s.d.x * 9 + s.d.z * side * 5, k.rr(2, 7), -s.d.z * 9 - s.d.x * side * 5), c: '#9fffe4', life: .3 });
              hum(head, .38);
            }
            if (s.p.distanceToSquared(head) > (s.chugs || 0)) { s.chugs = (hypot(head.x - s.p.x, head.z - s.p.z) + 16) ** 2; k.sound('ghosttrain_chug', head.clone()); }
          }
          if (!s.mine) return void (s.t > s.life && k.drop(s, true));
          const tail = u - TRAIN.cars * TRAIN.gap - 3, hits = (x, z, h, more) => {
            const along = (x - s.p.x) * s.d.x + (z - s.p.z) * s.d.z, side = Math.abs((x - s.p.x) * s.d.z - (z - s.p.z) * s.d.x);
            return along > tail && along < min(u, s.len) + 2.5 && side < 2.7 + more && h > y - 3.5 && h < y + 6;
          };
          for (const q of k.G.targets()) {
            if (!alive(s, q) || s.hit.includes(q.id) || !hits(q.p.x, q.p.z, q.p.y, 0)) continue;
            s.hit.push(q.id);
            k.hurt(q, 170, s.by, 'ghosttrain', k.V(s.d.x, .8, s.d.z).normalize(), { knock: 34 });
          }
          for (const v of cars()) if (!v.dead && !s.hit.includes(v) && hits(v.p.x, v.p.z, v.p.y, v.r)) { s.hit.push(v); k.hurtVehicle(v, 400, s.by, 'ghosttrain'); }
          // a hole wherever it has been
          while (s.n * 5.2 < min(u, s.len)) {
            const a = s.n++ * 5.2 + 2, q = k.V(s.p.x + s.d.x * a, y + 2.6, s.p.z + s.d.z * a);
            if (Math.abs(q.x) < edge('x') + 2 && Math.abs(q.z) < edge('z') + 2) k.explode(q, 4, 0, s.by, 'ghosttrain');
          }
          // off the rails at the far end
          if (s.state == 1 && u >= s.len - 4) {
            s.state = 2;
            const q = k.V(inside(s.end.x, 'x'), y + 2, inside(s.end.z, 'z'));
            k.explode(q, 8.5, 150, s.by, 'ghosttrain', { knock: 1.6 });
            cluster(s, q, 4, 5, 4.5, 60, 'ghosttrain');
          }
          if (u >= s.len - 4 && !s.cheered) { s.cheered = true; party(s.end, 3); }
          if (s.t > s.life) k.drop(s, true);
        },
        draw(s) {
          const g = s.g, u = (s.t - s.warn) * s.speed, yaw = atan2(s.d.x, s.d.z), sc = small() ? .3 : 1;
          g.cars.forEach((c, i) => {
            const a = u - i * TRAIN.gap * sc;
            c.visible = u >= 0 && a > -1 && a < s.len + 1;
            c.position.set(s.d.x * a, sin(s.t * 14 + i * 1.7) * .14 * sc + .1, s.d.z * a);
            c.rotation.set(0, yaw, sin(s.t * 11 + i * 2) * .035);
          });
          // the light comes on before the train does
          g.lamp.visible = u < s.len && (u >= 0 || s.t % .3 < .2);
          const a = max(0, u) + 2.8 * sc;
          g.lamp.position.set(s.d.x * a, 2.4 * sc, s.d.z * a); g.lamp.rotation.y = yaw;
          g.lamp.scale.set(2.6 * sc, 2.2 * sc, (u < 0 ? 16 : 10) * sc);
          stripe(g.line, s.p, s.p, s.end, (4.6 + .6 * sin(s.t * 16)) * sc);
          g.line.visible = u < 0;
        },
      },
    },
    bang: bangOf(5, dustBang),
    look: { s: .34, p: [.45, -.42, -1.05], m: [0, .9], fl: 0, held: 1 }, hold: { toss: 1 },
    // the conductor's whistle
    sound({ take }) { take('ghosttrain', .7, p => { for (const f of [2300, 2480]) p.tone('square', f, f * 1.02, .34, .3, { a: .02, stay: .7, lp: 6000, vib: [36, 110] }); p.struck('bell', 880, .6, { dl: .3 }); }, .4); },
    sounds: {
      // three long ones, a whole chord of them
      horn({ take, dip }) {
        take('ghosttrain_horn', 3, p => {
          for (const [at, secs] of [[0, .5], [.65, .5], [1.3, 1.5]]) for (const f of [233, 277, 349, 466]) p.tone('sawtooth', f * .96, f, secs, .32, { dl: at, a: .07, stay: .75, lp: 2600, vib: [6, f * .012] });
          p.noise('bandpass', 1900, 1500, 2.8, .3, { a: .1, stay: .6, q: 2 }); p.room('hall', .45);
        }, 1, { takes: 1, wild: 0 });
        dip(.25, 2.4);
      },
      chug({ take }) { take('ghosttrain_chug', 1.1, p => { for (let i = 0; i < 6; i++) { p.noise('lowpass', 1500, 300, .13, i % 2 ? .6 : 1, { dl: i * .14, grain: 2500 }); p.struck('steel', i % 2 ? 190 : 150, .7, { dl: i * .14, d: .6 }); } p.say('u', [180, 260, 150], 1, .35, { size: 1.5, breath: .8 }); }, .8, { takes: 2 }); },
      boom({ take }) { take('ghosttrain_boom', .8, p => { p.struck('steel', 110, 1, { d: 1.6 }); p.drop(45, .9, .3, { dirt: 4 }); p.drops('tin', 320, 5, .5, { dl: .06, gap: .08 }); }, .35); },
      hit({ take }) { take('ghosttrain_hit', .3, p => { p.struck('steel', 240, 1); p.struck('flesh', 100, 1); }, .3); },
    },
    limits: { loud: .85, feel: 'heavy' },
    bot: { arc: [0, 0], min: 12 },
  },

  // it goes where it likes
  tornado: {
    cd: .9, kick: 5, shake: .08, punch: .2, range: 70, hit: 60, total: 420, boom: 8, power: true,
    fire(p, o, d, seed, mine) { k.add('tornado', p.id, mine, spot(p, o, d, 70), flat(d), seed); },
    shots: {
      tornado: {
        cap: 4, stays: true,
        make(g) {
          g.rings = Array.from({ length: 10 }, () => mesh('tornado.ring'));
          g.bits = Array.from({ length: 14 }, () => mesh('tornado.bit'));
          g.add(...g.rings, ...g.bits);
        },
        start(s) {
          s.life = small() ? 3 : 10; s.caught = new Map(); s.roarT = 0; s.boomT = 1;
          s.way = wander(s);
          shout('Tornado', s.p, '#e9dcf2');
          k.G.assets.want('tornado.ring'); k.G.assets.want('tornado.bit');
          mark(s.p.x, s.p.y, s.p.z, 9);
        },
        step(s, dt) {
          const q = k.clamp((s.t - .6) / 1.4, 0, 7.99), i = whole(q), a = s.way[i], b = s.way[i + 1], f = small() ? 0 : q - i;
          s.p.x = small() ? s.p.x : a.x + (b.x - a.x) * f; s.p.z = small() ? s.p.z : a.z + (b.z - a.z) * f;
          // it climbs what is a step up, and stays level over a gap between islands
          const under = ground(s.p.x, s.p.z, max(2.5, s.p.y + 1.5));
          if (under > .5 || !k.G.world?.hazard?.(s.p.x, .02, s.p.z)) s.p.y += (under - s.p.y) * min(1, dt * 6);
          if ((s.roarT -= dt) < 0) { s.roarT = .95; k.sound('tornado_roar', s.p); }
          if ((s.tick -= dt) < 0) {
            s.tick = .05;
            const w = k.rr(0, 6.28), r = k.rr(2, 7), big = small() ? .25 : 1;
            k.smoke(k.V(s.p.x + cos(w) * r * big, s.p.y + .3, s.p.z + sin(w) * r * big), { v: k.V(-sin(w) * 12 * big, k.rr(2, 6) * big, cos(w) * 12 * big), s: .6 * big, grow: .3, c: '#e9dcf2', c2: '#8c7aa6', op: .55, life: .7 });
            if (k.rr(0, 1) < .5) k.cube(k.V(s.p.x + cos(w) * 3 * big, s.p.y + 1, s.p.z + sin(w) * 3 * big), { v: k.V(-sin(w) * 15 * big, k.rr(9, 18) * big, cos(w) * 15 * big), s: k.rr(.15, .4) * big, c: k.pick(['#c96a3a', '#d8d2e6', '#8a6a4a', '#f2b134']), life: 1.6, g: 12 });
            hum(s.p, .26);
          }
          const R = 9, ending = s.t > s.life;
          // whoever I move goes up and round, and out again a moment later
          for (const t of k.G.targets()) {
            if (!alive(s, t) || k.friend(s.by, t) || !mineToMove(t) || big(t) || t.safe > k.G.time) continue;
            const dx = t.p.x - s.p.x, dz = t.p.z - s.p.z, l = hypot(dx, dz) || .1;
            let c = s.caught.get(t.id);
            if (!c) { if (l > R || t.p.y > s.p.y + 12) continue; s.caught.set(t.id, c = { t: s.t, out: false }); }
            if (c.out) { if (s.t - c.t > 5) s.caught.delete(t.id); continue; }
            if (s.t - c.t > 2.3 || ending) {
              c.out = true;
              t.v.set((dx / l - dz / l * .6) * 20, 15, (dz / l + dx / l * .6) * 20); t.ground = false;
              continue;
            }
            const ease = min(1, dt * 9), pull = (3 - l) * 3, high = s.p.y + 4 + (s.t - c.t) * 2.5;
            t.v.x += (-dz / l * 13 + dx / l * pull - t.v.x) * ease;
            t.v.z += (dx / l * 13 + dz / l * pull - t.v.z) * ease;
            t.v.y = k.clamp((high - t.p.y) * 4, -6, 9); t.ground = false;
          }
          for (const v of cars()) {
            if (v.dead || !k.G.vehicles.simulates(v) || v.driver && v.driver !== s.by && k.friend(s.by, k.G.players.get(v.driver) || {})) continue;
            const dx = v.p.x - s.p.x, dz = v.p.z - s.p.z, l = hypot(dx, dz) || .1;
            if (l > R || v.p.y > s.p.y + 9) continue;
            const ease = min(1, dt * 4);
            v.v.x += (-dz / l * 14 - dx / l * 4 - v.v.x) * ease;
            v.v.z += (dx / l * 14 - dz / l * 4 - v.v.z) * ease;
            v.v.y = v.p.y < s.p.y + 6 ? 7 : 0; v.ground = false;
            if (v.p.y < ground(v.p.x, v.p.z, v.p.y + 1) + .3) v.p.y += .35;
          }
          if (s.mine) {
            if ((s.zap = (s.zap ?? .6) - dt) < 0) {
              s.zap = .6;
              for (const t of k.G.targets()) if (alive(s, t) && hypot(t.p.x - s.p.x, t.p.z - s.p.z) < 6 && t.p.y < s.p.y + 14) k.hurt(t, 16, s.by, 'tornado', Y());
              for (const v of cars()) if (!v.dead && hypot(v.p.x - s.p.x, v.p.z - s.p.z) < 6) k.hurtVehicle(v, 25, s.by, 'tornado');
            }
            // it rips pieces off what it passes
            if ((s.boomT -= dt) < 0) {
              s.boomT = .3;
              const w = k.rr(0, 6.28), at = k.V(s.p.x + cos(w) * 2.5, s.p.y + (s.n++ % 2 ? 4.5 : 1.8), s.p.z + sin(w) * 2.5);
              if (k.G.world.solid(at.x, at.y, at.z) || k.G.world.solid(s.p.x, at.y, s.p.z)) k.explode(at, 2.6, 0, s.by, 'tornado');
            }
            if (ending) k.explode(k.V(s.p.x, s.p.y + 2, s.p.z), 8, 70, s.by, 'tornado', { knock: 2.2 });
          }
          if (ending) {
            const big = small() ? .25 : 1;
            k.burst(k.cube, k.V(s.p.x, s.p.y + 6 * big, s.p.z), 40, 20 * big, 16 * big, () => ({ s: k.rr(.2, .6) * big, c: k.pick(['#c96a3a', '#d8d2e6', '#8a6a4a', '#f2b134']), life: k.rr(1, 2) }));
            k.sound('tornado_burst', s.p);
            k.drop(s, true);
          }
        },
        draw(s) {
          const size = (small() ? .2 : 1) * min(1, .15 + s.t * .8) * min(1, .4 + max(0, s.life - s.t));
          s.g.rings.forEach((o, i) => {
            const h = i / 9, r = (.7 + h * h * 4.4 + h * .8) * size;
            o.position.set(sin(s.t * 3 + i * .8) * h * 1.3 * size, (.4 + i * 1.35) * size, cos(s.t * 2.4 + i * .9) * h * 1.3 * size);
            o.rotation.set(sin(s.t * 5 + i) * .09, s.t * (13 - i * .7) + i * 1.9, cos(s.t * 4 + i) * .09);
            o.scale.set(r, r * (.75 - h * .35) + .25 * size, r);
          });
          s.g.bits.forEach((o, i) => {
            const h = (i * .37 + s.t * .22) % 1, r = (1.6 + h * h * 5.5) * size, w = s.t * (7 - h * 3) + i * 2.4;
            o.position.set(cos(w) * r, h * 13 * size, sin(w) * r);
            o.rotation.set(w * 1.7, w, i + s.t * 6);
            o.scale.setScalar((.6 + (i % 3) * .3) * size);
          });
        },
      },
    },
    bang: bangOf(5, dustBang),
    look: { s: .34, p: [.45, -.42, -1.05], m: [0, .9], fl: 0, held: 1 }, hold: { toss: 1 },
    // the lid comes off
    sound({ take }) { take('tornado', .8, p => { p.part('click', 1.2); p.struck('glass', 760, .7); p.noise('bandpass', 500, 3200, .6, 1, { a: .35, q: 3 }); p.tone('sine', 200, 900, .5, .3, { a: .3, vib: [14, 60] }); }, .55); },
    sounds: {
      roar({ take }) { take('tornado_roar', 1.4, p => { p.noise('bandpass', 260, 520, 1.3, 1, { a: .4, stay: .4, q: 1.5 }); p.noise('lowpass', 700, 400, 1.3, .8, { a: .3, stay: .5, grain: 600 }); p.tone('triangle', 620, 840, 1.2, .18, { a: .5, vib: [3.5, 90] }); }, .65, { takes: 2, wild: .08 }); },
      burst({ take, dip }) { take('tornado_burst', 1.4, p => { p.noise('bandpass', 2600, 200, 1.1, 1, { q: 1 }); p.drop(40, 1, .5, { dirt: 5 }); p.spring(110, .8, .6, { gap: .06 }); p.drops('log', 340, 8, .6, { dl: .2, gap: .09 }); }, .8, { takes: 1 }); dip(.4, 1); },
      boom({ take }) { take('tornado_boom', .5, p => { p.drops('log', 420, 4, .7, { gap: .05 }); p.noise('bandpass', 1200, 500, .25, .6); }, .25); },
      hit({ take }) { take('tornado_hit', .2, p => p.struck('log', 260, 1), .22); },
    },
    limits: { loud: .65, feel: 'blunt' },
    bot: { arc: [0, 0], min: 12 },
  },

  // it drops from the sky and waits for anybody at all
  mechdrop: {
    cd: .9, kick: 5, shake: .08, punch: .2, range: 45, hit: 100, total: 160, boom: 5, power: true,
    // a bot has no use for one over there: it calls its own down at its feet
    fire(p, o, d, seed, mine) { const f = flat(d); k.add('mechdrop', p.id, mine, p.bot ? spot(p, o, k.V(f.x * 3.5, -2.4, f.z * 3.5).normalize(), 45) : spot(p, o, d, 45), f, seed); },
    shots: {
      mechdrop: {
        cap: 4, stays: true,
        make(g) {
          const pod = g.pod = new k.THREE.Group();
          pod.add(mesh('mechdrop.body'));
          for (const side of [-1, 1]) {
            const leg = mesh('mechdrop.leg'), arm = mesh('mechdrop.arm');
            leg.position.set(side * .95, 2.7, 0); arm.position.set(side * 2.05, 4.75, 0); arm.scale.x = side;
            pod.add(leg, arm);
          }
          g.add(pod);
        },
        start(s) {
          s.life = small() ? 2.4 : 4.4; s.g.pod.scale.setScalar(small() ? .3 : 1);
          for (const n of ['body', 'leg', 'arm']) k.G.assets.want('mechdrop.' + n);
          k.sound('mechdrop_fall', s.p);
        },
        step(s, dt) {
          if ((s.tick -= dt) < 0) { s.tick = .3; mark(s.p.x, s.p.y, s.p.z, small() ? 1.4 : 5); }
          const u = s.t / (small() ? .9 : 1.6);
          if (u < 1 && !small()) k.puff(k.V(s.p.x, s.p.y + (1 - u * u) * 42 + 5, s.p.z), { s: k.rr(.8, 1.5), heat: 1.6, c: '#ffb01f', c2: '#ff5a1f', life: .3 });
          if (u >= 1 && !s.state) {
            s.state = 1; k.sound('mechdrop_land', s.p); shake(s.p, .7);
            dustBang(k.V(s.p.x, s.p.y + .3, s.p.z), { r: small() ? 2 : 7 }, 0);
            if (s.mine) k.explode(k.V(s.p.x, s.p.y + 1.6, s.p.z), 5, 100, s.by, 'mechdrop', { knock: 1.5, safe: true });
            // only the host makes vehicles
            if (k.G.isHost) k.G.vehicles?.spawn?.('mech', s.p.clone(), atan2(-s.d.x, -s.d.z), s.by);
            if (s.by === k.G.me) shout('Your mech', s.p);
          }
          // whoever called it is pulled in, asked again until the machine has arrived
          const q = k.G.players.get(s.by), inside = q && k.G.vehicles?.of?.(q.id);
          if (inside && s.state == 1) s.state = 2;
          if (s.mine && s.state == 1 && s.t > 1.9 && q?.alive && (s.ask = (s.ask ?? 0) - dt) < 0) { s.ask = .4; k.G.vehicles?.enter?.(q, true); }
          if (s.t <= s.life) return;
          if (s.state == 1 && q?.alive && q.id === k.G.me && !small()) {
            const I = k.G.input;
            k.G.ui?.toast?.(I?.touch ? 'Your mech is waiting' : 'Your mech is waiting, press ' + (I?.pad ? 'X' : I?.keyOf?.('use') || 'E'), '#ffcb1f');
          }
          k.drop(s, true);
        },
        draw(s) {
          const u = min(1, s.t / (small() ? .9 : 1.6));
          s.g.pod.visible = u < 1 || small();
          s.g.pod.position.y = (1 - u * u) * (small() ? 5 : 42);
          s.g.pod.rotation.y = atan2(s.d.x, s.d.z);
        },
      },
    },
    bang: (p, d, n) => { k.G.fx?.explode?.(p, d.r, { quiet: 1 }); k.G.fx?.shake?.(.4 * n); },
    look: { s: .34, p: [.45, -.42, -1.05], m: [0, .9], fl: 0, held: 1 }, hold: { toss: 1 },
    // a radio: kshh, beep boop
    sound({ take }) { take('mechdrop', .7, p => { p.noise('bandpass', 1800, 2400, .18, .6, { stay: .7, grain: 4000 }); p.notes('square', 660, [0, 7, 12], .09, .09, .35, { dl: .2, lp: 3000 }); }, .4, { takes: 1 }); },
    sounds: {
      fall({ take }) { take('mechdrop_fall', 1.7, p => { p.tone('sine', 1700, 220, 1.55, .6, { a: 1 }); p.noise('bandpass', 2400, 300, 1.6, 1, { a: 1.2, q: 1.4 }); p.tone('sawtooth', 130, 90, 1.5, .25, { a: .8, lp: 600 }); }, .6, { takes: 1 }); },
      land({ take, dip }) { take('mechdrop_land', 1.8, p => { p.drop(32, 1, .6, { dirt: 5 }); p.struck('steel', 90, 1.2, { d: 2.2, hard: 2 }); p.struck('tin', 170, .8, { dl: .09, d: 1.4 }); p.noise('highpass', 3200, 5000, .9, .4, { dl: .25, a: .05 }); p.tone('square', 140, 520, .5, .25, { dl: .55, lp: 1800, vib: [22, 16] }); p.room('hall', .25); }, 1, { takes: 1 }); dip(.35, 1); },
      step({ take }) { take('mechdrop_step', .6, p => { p.drop(48, .9, .18, { dirt: 3 }); p.struck('steel', 150, .8, { d: .7 }); p.noise('highpass', 2600, 4200, .2, .35, { dl: .07, a: .03 }); }, .45, { wild: .1 }); },
      punch({ take }) { take('mechdrop_punch', .7, p => { p.air(320, .2, 1, { at: .8 }); p.struck('steel', 210, 1.1, { dl: .14, d: 1.1 }); p.drop(55, 1, .2, { dl: .14, dirt: 4 }); p.noise('highpass', 3000, 5200, .25, .3, { dl: .26 }); }, .65); },
      // somebody climbs in: the horn of a ship and a throat full of gravel
      roar({ take, dip }) { take('mechdrop_roar', 1.5, p => { p.tone('sawtooth', 92, 58, 1.2, 1, { a: .06, stay: .5, lp: 900, vib: [24, 14] }); p.tone('square', 138, 70, 1.15, .55, { a: .08, stay: .4, lp: 1400, vib: [31, 18] }); p.noise('bandpass', 620, 260, 1.1, .9, { a: .08, stay: .5, q: 1.2, grain: 900 }); p.struck('steel', 120, .8, { dl: .1, d: 1.6 }); p.struck('steel', 120, .8, { dl: .35, d: 1.6 }); p.struck('steel', 128, .9, { dl: .6, d: 1.6 }); p.room('hall', .3); }, 1, { takes: 1 }); dip(.3, .8); },
      dash({ take }) { take('mechdrop_dash', 1.1, p => { p.blast(3600, .5, 1, { dirt: 4 }); p.noise('bandpass', 380, 2200, .8, 1, { a: .05, stay: .5, q: .8 }); p.tone('sawtooth', 70, 190, .75, .5, { a: .05, lp: 1100 }); }, .85); },
      swarm({ take }) { take('mechdrop_swarm', .9, p => { for (let i = 0; i < 10; i++) p.noise('bandpass', 900 + i * 90, 3800, .16, .7, { dl: .05 + i * .065, a: .02, q: 1.6 }); p.struck('tin', 320, .8, { d: .5 }); p.notes('square', 880, [0, 12], .06, .05, .3, { lp: 3600 }); }, .8, { takes: 1 }); },
      boom({ take }) { take('mechdrop_boom', .8, p => { p.struck('stone', 100, 1, { d: 1.6 }); p.drops('stone', 420, 6, .5, { dl: .05, gap: .07 }); }, .25); },
      hit({ take }) { take('mechdrop_hit', .25, p => p.struck('steel', 300, 1), .25); },
    },
    limits: { loud: .75, feel: 'heavy' },
    bot: { arc: [0, 0], min: 0 },
  },
};
