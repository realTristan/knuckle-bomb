// Pack c: things to launch, throw and swing. What every field means is in README.md
import { kit as k } from './kit.js';
import { bump, ease, ramp, hinge, grow } from './kit.js';
const { sin, cos, abs, PI, min, max } = Math;
const PARTY = ['#ee2f78', '#ffcb1f', '#4be1ff', '#35c46a', '#a35cff'];

const bits = (at, n, cols, s = .1, sp = 4, up = 6) => k.burst(k.cube, at, n, sp, up, i => ({ c: cols[i % cols.length], s: k.rr(s * .6, s * 1.4), life: k.rr(.4, .8) }));
const fog = (at, n, c, c2, s = .25, sp = 2.5) => k.burst(k.smoke, at, n, sp, sp, () => ({ s: k.rr(s * .6, s * 1.3), c, c2, op: .6, drag: 2, life: k.rr(.35, .6) }));
// a part that spins on its axle and grows, around one point
const spinUp = (o, a, s, x, y, z) => { s = max(s, .001); o.rotation.set(a, 0, 0); o.scale.setScalar(s); o.position.set(x, y, z).sub(k.V(x * s, y * s, z * s).applyEuler(o.rotation)); };

// ---------- swings
// A move is a list of poses [seconds, x, y, z, rx, ry, rz] in the space of the first person view. Others see the same ones, mirrored into theirs
const pose = (rows, t) => {
  let i = 1; while (i < rows.length - 1 && t > rows[i][0]) i++;
  const a = rows[i - 1], b = rows[i], q = ramp(t, a[0], b[0]);
  return mix(a.slice(1), b.slice(1), q);
};
const mix = (a, b, q) => a.map((x, i) => x + (b[i] - x) * q);
// follows the pose a little late, so a new swing starts from wherever the last one was
const glide = (m, to, dt) => m.sw = m.sw ? mix(m.sw, to, 1 - Math.exp(-40 * dt)) : to;
const inHand = (v, to) => { const [x, y, z, rx, ry, rz] = glide(v, to, v.dt), o = v.o; o.x += x; o.y += y; o.z += z; o.rx += rx; o.ry += ry; o.rz += rz; };
// pick(out, fresh, gap) may choose between moves: fresh = a new swing has just started, gap = seconds since the one before
const others = pick => (t, out) => {
  const was = out.was ?? 9, fresh = t < was, [x, y, z, rx, ry, rz] = glide(out, pose(pick(out, fresh, was), t), fresh ? .016 : t - was);
  out.was = t; out.x = -x * 1.1; out.y = y; out.z = -z * (z > 0 ? .6 : 1.5); out.rx = rx; out.ry = ry; out.rz = rz;
};
// What a swing looks and sounds like when it lands. Every screen works it out for itself. f(where, who or null)
const land = (p, lag, reach, wide, f) => k.after(p, lag, p => {
  const o = k.eyeOf(p, k.V()), d = k.aimOf(p, k.V()), w = k.rayWorld(o, d, reach), wall = w.kind != 'none' && w.t, c = k.V();
  let who = null, near = reach;
  for (const q of k.G.players.values()) {
    if (!q.alive || q.id === p.id || k.riding(q)) continue;
    const l = k.centre(q, c).sub(o).length(), r = l - .6 * q.scale;
    if (r < near && c.dot(d) > l * (r < 1 ? .1 : wide) && !(wall && wall < r - .6)) { near = r; who = q; }
  }
  if (who) { k.centre(who, c).sub(o).setLength(max(near, .8)).add(o); f(c, who); return; }
  const car = k.hitCar(o, d, reach + .5, p.id);
  if (car) f(c.copy(o).addScaledVector(d, car.t), null);
  else if (wall) f(c.copy(w.p), null);
});
// the two it happens to feel it
const feel = (p, q, n) => { if (p.id === k.G.me || q?.id === k.G.me) { k.G.fx?.shake?.(n); k.G.fx?.punch?.(n); } };
const say = (p, name, at, o = {}) => k.sound(name, at, { own: p.id === k.G.me, ...o });
const stars = (at, n, cols, v = 9) => k.burst(k.spark, at, n, v, v * .8, i => ({ s: k.rr(.8, 1.4), line: .9, c: cols[i % cols.length], life: k.rr(.14, .3) }));
// flying things in front of a swing go back to where they came from
const back = (p, times, R, cone, boost, f) => {
  for (const t of times) k.after(p, t, p => {
    const o = k.eyeOf(p, k.V()), d = k.aimOf(p, k.V());
    k.pushShots(o, d, R, cone, p.id);
    for (const s of k.live) if (s.skip === null && s.by !== p.id && s.back !== p.id && s.p.distanceTo(o) < R + 1) { s.back = p.id; s.v.multiplyScalar(boost); f(s); }
  });
};
// the see-through streak behind a swing
function crescent() {
  const P = [], I = [], n = 20;
  for (let i = 0; i <= n; i++) {
    const u = i / n, a = (u - .5) * 2.3, w = .42 * u ** 1.4 * min(1, (1 - u) * 9 + .15);
    for (const r of [1, 1 - w]) P.push(sin(a) * r, 0, cos(a) * r);
    if (i < n) { const q = i * 2; I.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); }
  }
  const g = new k.THREE.BufferGeometry(); g.setAttribute('position', new k.THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); return g;
}
const streak = (c, R) => ({
  cap: 6, stays: 1,
  make(g) {
    g.m = ['#ffffff', c].map((q, i) => {
      const m = new k.THREE.Mesh(k.shared('crescent', crescent), new k.THREE.MeshBasicMaterial({ color: q, transparent: true, depthWrite: false, side: 2 }));
      m.scale.setScalar(R * (i ? 1 : .86)); m.position.y = i * .02; g.add(m); return m;
    });
  },
  start(s) { s.g.visible = false; },
  step(s) { const o = k.owner(s); if (!o?.alive || s.t > s.lag + .22) return k.drop(s); k.eyeOf(o, s.p).y -= .4 * o.scale; },
  draw(s) {
    const o = k.owner(s), q = (s.t - s.lag) / .22; if (!(s.g.visible = q > 0) || !o) return;
    s.g.lookAt(k.aimOf(o, k.V()).add(s.g.position)); s.g.rotateZ(s.tilt); s.g.rotateY((1.7 * ease(q * 1.3) - .8) * s.dir);
    s.g.scale.set(s.dir, 1, 1);
    s.g.m.forEach((m, i) => { m.material.opacity = (i ? .5 : .35) * (1 - q * q); });
  },
});
// dir 1 = from right to left, -1 = back again. Tilted far it goes up, or down
const sweep = (p, o, d, s, mine, lag, tilt, dir) => {
  k.add(p.w + '_arc', p.id, mine, o, d, s, { lag, tilt, dir });
  k.smoke(k.muzzle(p, k.V()), { s: .09, op: .3, life: .2 });
};

const FISH = [0, .02, 0, -.9, .12, .22], SLAPS = [
  [[0, ...FISH], [.06, .2, .07, .06, -.75, -1.05, .6], [.14, -.45, .1, -.18, -.25, 1, -.4], [.25, -.5, .02, -.05, -.3, 1.35, -.6], [.52, ...FISH]],
  [[0, ...FISH], [.06, -.5, .07, .04, -.6, 1.3, -.6], [.14, .1, .1, -.18, -.25, -.7, .5], [.25, .2, .02, -.05, -.3, -1.1, .6], [.52, ...FISH]],
  [[0, ...FISH], [.1, -.1, .28, .14, -2.05, .1, 0], [.17, -.3, .12, -.28, -.05, .2, 0], [.32, -.3, .02, -.16, .25, .2, 0], [.62, ...FISH]]];
let slapN = 0;
const PAN = [[0, 0, .04, 0, -1.05, .1, .15], [.07, .08, .1, .1, -1.5, -.4, .3], [.14, -.32, .12, -.36, -.7, .45, -.1], [.19, -.34, .12, -.3, -.95, .4, 0], [.34, -.34, .1, -.28, -.95, .38, 0], [.5, 0, .04, 0, -1.05, .1, .15]];
const GAVEL = [[0, 0, .05, 0, -1, .22, .3], [.19, -.14, .32, .2, -2.3, .1, 0], [.25, -.14, .34, .22, -2.45, .1, 0], [.34, -.34, .06, -.2, .3, .24, 0], [.58, -.34, .02, -.16, .36, .24, .04], [.66, -.34, .05, -.16, .22, .24, .02], [1.02, 0, .05, 0, -1, .22, .3]];
const BAT = [0, .03, 0, -.95, .2, .3], WOUND = [.1, .1, .08, -1.3, -.72, .7];
const HOMER = [[0, ...WOUND], [.03, ...WOUND], [.11, -.5, .02, -.3, -.2, 1.25, -.7], [.24, -.55, .06, -.08, -.55, 1.65, -1], [.52, ...BAT]];
const TOSS = [[0, 0, 0, 0, -.08, .08, 0], [.05, .05, .14, .12, -.65, 0, 0], [.13, -.1, -.06, -.22, .28, .1, 0], [.5, -.06, 0, -.12, 0, .1, 0], [.62, -.04, .1, .08, -.5, .05, 0], [.9, 0, -.05, .04, .08, .08, 0], [1, 0, 0, 0, -.08, .08, 0]];

// ---------- what ends in the air
function bloom(p, d, near) {
  const s = abs(d.s | 0), c = PARTY[s % 5], c2 = PARTY[(s + 2) % 5], v = k.V();
  k.sound('fireworks_bloom', p); k.G.fx?.shake?.(.3 * near);
  k.puff(p, { s: 1, c: '#ffffff', c2: c, life: .14, heat: 1.2 });
  for (let i = 0; i < 34; i++) {
    const y = 1 - 2 * (i + .5) / 34, r = Math.sqrt(1 - y * y), a = i * 2.4, sp = i % 3 ? 15 : 8;
    k.spark(p, { v: v.set(cos(a) * r, y + .1, sin(a) * r).multiplyScalar(sp * k.rr(.85, 1.1)), s: i % 3 ? 1.5 : 1, line: 1.1, c: i % 3 ? c : c2, life: k.rr(.35, .6), g: 9 });
  }
  bits(p, 9, [c, c2, '#ffffff'], .1, 7, 8); fog(p, 5, '#ffffff', c, .5, 3);
  k.G.fx?.ring?.(p, d.r * 1.2, .28, c, 0);
}
function splosh(s) {
  const x = s.x || .15;
  k.sound('snowball_splat', s.p, { vol: .5 + .5 * x, pitch: 1.35 - .5 * x });
  bits(s.p, 5 + 9 * x | 0, ['#ffffff', '#cfeaff'], .1 + .1 * x, 4 + 3 * x, 6); fog(s.p, 3 + 4 * x | 0, '#ffffff', '#bfe4fa', .2 + .3 * x, 2);
  if (x > .5) k.G.fx?.splat?.(s.p, '#f4fbff', 1 + 2 * x);
}
function crack(s) {
  k.sound('coconut_crack', s.p); fog(s.p, 6, '#ffffff', '#e8dcc8', .35, 3); bits(s.p, 9, ['#7a4a26', '#ffffff', '#a06a3a'], .12, 5, 7);
  k.G.fx?.splat?.(s.p, '#fff6e6', 2);
  for (const i of [0, 1]) k.add('coconut_half', s.by, false, s.p, k.V(i ? 1 : -1, 1, .3), s.seed + i);
  k.drop(s);
}
function cluck(s) {
  k.sound('chicken_squeak', s.p, { pitch: .7 }); bits(s.p, 6, ['#ffd83d', '#ffffff'], .1, 3, 5); fog(s.p, 4, '#fff7cf', '#ffc21f', .25, 2); k.drop(s);
}
// off to somebody else, in an arc that ends on them
function hop(s) {
  let best = null, far = 15;
  const c = k.V();
  for (const q of k.G.players.values()) {
    if (!q.alive || q.id === s.by || q.id === s.last || (s.got[q.id] || 0) > 1 || k.riding(q)) continue;
    const l = k.centre(q, c).distanceTo(s.p); if (l < far) { far = l; best = q; }
  }
  if (!best) return false;
  const t = max(.28, far / 21);
  k.centre(best, c).sub(s.p).divideScalar(t); s.v.copy(c); s.v.y += 8 * t; return true;
}

export default {
  // three rockets, one after the other, over the fence
  fireworks: {
    cd: 1.15, burst: [3, .17], clip: 9, rel: 1.6, kick: 13, shake: .16, punch: .3, range: 40, speed: 38, hit: 31, boom: 3.1, stand: 'rpg',
    fire(p, o, d, s, mine) {
      k.toss('fireworks', p, o, k.scatter(d, .02 * (mine ? k.tight(p) : 1), k.rng(s), k.V()), s, mine);
      fog(k.muzzle(p, k.V()), 4, '#fff6e8', '#9a90ae', .2, 2);
    },
    shots: {
      fireworks: {
        look: ['fireworks.rocket', 'bomb', .8], cap: 18, push: 1, size: .45,
        start(s) { s.v.copy(s.d).multiplyScalar(38); s.life = 1.15 + .15 * s.f(); s.r = .2; s.c = PARTY[s.f() * 5 | 0]; },
        step(s, dt) {
          const h = k.sweep(s, dt); k.face(s, s.v); s.g.rotateZ(s.t * 16);
          if ((s.tick -= dt) < 0) {
            s.tick = .032;
            const v = k.V().copy(s.v).multiplyScalar(-.16);
            k.spark(s.g.position, { v: v.add(k.V(k.rr(-2, 2), k.rr(-2, 2), k.rr(-2, 2))), s: .9, c: s.n++ % 2 ? s.c : '#fff3a0', life: .25, g: 5 });
            k.smoke(s.g.position, { s: .13, c: '#ffffff', c2: s.c, op: .4, life: .4 });
          }
          if (h || s.t > s.life) k.boom(s, 3.1, 31, { direct: h?.pl?.id, knock: .55 });
        },
        // they wobble, the path stays straight
        draw(s) { const q = min(1, s.t * 5) * .2, a = s.t * 21 + s.seed % 7; s.g.position.x += cos(a) * q; s.g.position.y += sin(a) * q; },
        shot(s) { k.boom(s, 3.1, 31); },
      },
    },
    bang: bloom,
    look: {
      s: .33, p: [.48, -.45, -.84], m: [.2, 1.2], fl: 1.8,
      // post the next three
      load(t, v) { const b = bump(t, 0, .95); v.o.rx -= .75 * b; v.o.rz += .3 * b; v.o.x -= .1 * b; v.lh.y += (.5 - .5 * abs(sin(t * PI * 3))) * b; v.lh.z -= .3 * bump(t, .1, .8); v.lh.x -= .1 * b; v.o.y -= .05 * abs(sin(t * PI * 3)) * b; },
      inspect(v, q, e) { v.o.x -= .2 * e; v.o.y += .1 * e; v.o.ry += (.9 + .3 * sin(q * 9)) * e; v.o.rx -= .15 * e; v.lh.y -= .5 * e; },
    },
    hold: { p: [-.42, 1.02, .2], s: .74, k: 1.5 },
    move(b, m) {
      const back_ = bump(m.act, -.03, .2);
      hinge(b.door, 'x', .35 * sin(m.act * 26) * Math.exp(-m.act * 6) - (m.k >= 0 ? 1.7 * ramp(m.k, .78, .86) * (1 - ramp(m.k, .93, 1)) : 0), 0, -.19, .84);
      // the flag is up while there is post
      hinge(b.flag, 'x', -1.45 * (m.k >= 0 ? 1 - ramp(m.k, 0, .15) + ramp(m.k, .8, 1) : 1) + .25 * sin(m.act * 30) * Math.exp(-m.act * 7), 0, .12, .05);
      b.rockets.position.z = m.k >= 0 ? -.95 * (1 - ramp(m.k, .25, .75)) * ramp(m.k, 0, .06) : -.3 * back_;
    },
    sound({ tone, noise, dip, rr }) {
      const f = rr(.9, 1.15);
      noise('highpass', 5200, 3000, .03, .5); noise('lowpass', 900, 130, .2, .9, { q: 1.5 }); tone('sine', 165, 46, .2, 1);
      tone('sine', 900 * f, 3100 * f, .42, .2, { dl: .03, vib: [38, 90], rv: .5 }); noise('bandpass', 2600, 6200, .4, .22, { dl: .03, q: 1.4 }); dip(.5, .3);
    },
    sounds: {
      bloom({ tone, noise, dip, rr }) {
        noise('highpass', 3000, 700, .05, .8); tone('sine', 125, 34, .5, 1.1); noise('lowpass', 1900, 110, .55, .85, { rv: .9 });
        for (let i = 0; i < 9; i++) noise('highpass', rr(4200, 7000), 5000, .018, rr(.15, .4), { dl: .16 + i * .05 + rr(0, .04) });
        tone('triangle', 1400, 500, .35, .1, { dl: .06, rv: .7 }); dip(.35, .4);
      },
    },
    limits: { lim: [.08, 5], prio: 1.3, reach: 22, extra: 1 },
    duel: 1, bot: { long: 1, min: 4 }, puff: { c: '#ffcb1f', d: '#ee2f78', v: 24, n: 7, s: .24, heat: .6, life: .5, wide: 4, cd: .3 },
  },

  // hold to roll a bigger one
  snowball: {
    cd: .22, charge: { full: .75, keep: .5 }, clip: 10, rel: 1.2, kick: 11, shake: .12, punch: .25, range: 30, speed: 42, hit: 48,
    fire(p, o, d, s, mine, x) {
      const q = k.toss('snowball', p, o, d, s, mine);
      q.x = x = k.clamp(+x || .15, .15, 1); q.r = .14 + .28 * x; q.v.copy(d).multiplyScalar(34 + 14 * x); q.v.y += 1.6;
      fog(k.muzzle(p, k.V()), 2 + 4 * x | 0, '#ffffff', '#bfe4fa', .14 + .14 * x, 1.6);
    },
    shots: {
      snowball: {
        look: ['snowball.ball', 'scoop', 1], cap: 30, push: 1,
        start(s) { s.v.copy(s.d).multiplyScalar(40); s.life = 2.6; s.x = .15; },
        step(s, dt) {
          s.v.y -= 14 * k.G.grav * dt;
          const h = k.sweep(s, dt); s.g.rotation.set(s.t * 9, s.t * 4, 0);
          if ((s.tick -= dt) < 0) { s.tick = .045; k.smoke(s.g.position, { s: .1 + .14 * s.x, c: '#ffffff', c2: '#bfe4fa', op: .5, life: .35 }); }
          if (h?.pl || h?.veh) k.strike(s, h, 18 + 30 * s.x, 3 + 19 * s.x);
          if (h || s.t > s.life) { splosh(s); k.drop(s); }
        },
        draw(s) { s.g.scale.setScalar(.6 + 1.5 * s.x); },
      },
    },
    onHit(p, d) { k.slow(p, d.dmg > 35 ? 1.5 : .6); },
    look: {
      s: .32, p: [.47, -.5, -.84], m: [.12, 1.15], fl: 0,
      // scoop, scoop, hat back on
      load(t, v) { const b = bump(t); v.o.rx -= .35 * b; v.o.y += .05 * b; v.o.rz += .3 * sin(t * PI * 4) * b; v.lh.y += (.55 + .12 * sin(t * PI * 8)) * bump(t, .1, .9); v.lh.z -= .05 * b; },
      inspect(v, q, e) { v.o.x -= .24 * e; v.o.y += .12 * e; v.o.ry += (2.1 + .3 * sin(q * 10)) * e; v.lh.y -= .55 * e; },
      pose(v) { const c = v.charge; if (c > 0) { v.o.z += .1 * c; v.o.x += sin(v.t * 61) * .006 * c; v.o.y += sin(v.t * 53) * .006 * c; v.o.rx -= .08 * c; } },
    },
    hold: { p: [-.36, .94, .28], s: .72, k: 1.1 },
    move(b, m) {
      const jump = bump(m.act, 0, .3), off = m.k >= 0 ? bump(m.k, .05, .95) : 0;
      grow(b.ball, m.charge > 0 ? .6 + .75 * m.charge : m.k >= 0 ? ramp(m.k, .8, 1) * .7 : ramp(m.act, .06, .2) * .7, 0, .12, 1);
      b.ball.position.z += .22 * (m.charge || 0); b.ball.rotation.z = 0;
      hinge(b.hat, 'x', -.5 * jump - 1.1 * off + .05 * sin(m.t * 40) * (m.charge || 0), 0, .7, -.1); b.hat.position.y += .22 * jump + .12 * off;
    },
    sound({ tone, noise, rr }) {
      const f = rr(.94, 1.08);
      noise('bandpass', 1500, 500, .025, .7, { q: 1 }); tone('sine', 300 * f, 62, .17, 1); noise('lowpass', 760, 190, .2, .9, { q: 2, rv: .3 });
      tone('sine', 480 * f, 820 * f, .07, .25, { dl: .03 });
    },
    sounds: {
      // hands packing it tighter and tighter
      charge({ noise, tone }) { for (let i = 0; i < 6; i++) { noise('bandpass', 1500 + i * 260, 900 + i * 200, .07, .34, { dl: i * .12, q: 3, a: .012 }); tone('triangle', 210 + i * 45, 260 + i * 50, .06, .12, { dl: i * .12 }); } },
      splat({ noise, tone, rr }) { noise('bandpass', 2600, 1000, .035, .6, { q: 1 }); noise('lowpass', 1300, 200, .2, .95, { q: 1.4 }); tone('sine', 150, 52, .14, .8); for (let i = 0; i < 3; i++) noise('bandpass', rr(1800, 3200), 1400, .03, .25, { dl: .07 + i * .05, q: 3 }); },
    },
    limits: { loud: 1.15, lim: [.07, 5], extra: 1 },
    duel: 1, bot: { arc: [14, 1.6], long: 1 }, puff: { c: '#ffffff', d: '#bfe4fa', v: 20, n: 4, s: .26, g: 12, life: .5, wide: 2, star: 0, cd: .35 },
  },

  // rolls on through everybody, like skittles
  coconut: {
    cd: 1, clip: 4, rel: 1.5, kick: 24, shake: .34, punch: .7, range: 34, speed: 30, hit: 52, stand: 'rpg',
    fire(p, o, d, s, mine) {
      k.toss('coconut', p, o, d, s, mine);
      const at = k.muzzle(p, k.V());
      fog(at, 7, '#fff6e8', '#b9d08a', .3, 2.5); bits(at, 4, ['#35a854', '#7fd45a'], .12, 3, 4);
      if (mine) k.kickBack(p, d, p.ground ? 5 : 9);
    },
    shots: {
      coconut: {
        look: ['coconut.ball', 'ball8', 1.05], cap: 12, push: 1,
        start(s) { s.v.copy(s.d).multiplyScalar(30); s.v.y += 2.5; s.life = 2.8; s.r = .36; s.turn = 0; },
        step(s, dt) {
          s.v.y -= 20 * k.G.grav * dt;
          const fall = -s.v.y, h = k.sweep(s, dt), sp = Math.hypot(s.v.x, s.v.z);
          s.turn += sp * dt / .38; s.g.rotation.set(0, Math.atan2(s.v.x, s.v.z), 0); s.g.rotateX(s.turn);
          if (h?.pl) {
            k.strike(s, h, 52, 24); s.hit.push(h.pl.id); s.v.multiplyScalar(.9);
            k.sound('coconut_bonk', s.p, { pitch: 1 + .18 * min(s.hit.length - 1, 5) }); stars(s.p, 8, ['#ffcb1f', '#ffffff'], 9);
            k.puff(s.p, { s: .5, heat: 1.3, life: .14 });
          } else if (h?.veh) { k.strike(s, h, 60, 10); return crack(s); }
          else if (h?.wall) {
            if (h.wall.n.y > .5) {
              if (fall > 4) { k.sound('coconut_bonk', s.p, { vol: .5, pitch: .7 }); fog(s.p, 4, '#fff6e8', '#c9b199', .22, 2); }
              k.bounce(s, h.wall.n, fall > 4 ? .4 : 0, .998);
            } else {
              if (s.mine && h.wall.raw && h.wall.kind == 'block') k.G.world?.chip?.(h.wall.raw, 60, true);
              if (++s.n > 1 || sp < 12) return crack(s);
              k.bounce(s, h.wall.n, .6, .85); k.sound('coconut_bonk', s.p, { vol: .7, pitch: .8 }); stars(s.p, 5, ['#ffcb1f'], 7);
            }
          }
          if (s.t > s.life || s.t > .5 && sp < 5) crack(s);
        },
      },
      coconut_half: {
        look: ['coconut.half', 'slice', .95], cap: 8, stays: 1,
        start(s) { s.v.set(s.d.x * (3 + 3 * s.f()), 5 + 3 * s.f(), (s.f() - .5) * 8); s.life = 1.3; s.r = .2; },
        step(s, dt) {
          s.v.y -= 22 * k.G.grav * dt; const h = k.sweep(s, dt, { noPl: true }); if (h?.wall) k.bounce(s, h.wall.n, .45, .8);
          s.g.rotation.set(s.t * 7 * s.d.x, 0, s.t * 5); s.g.scale.setScalar(min(1, (s.life - s.t) * 4)); if (s.t > s.life - .02) k.drop(s);
        },
      },
    },
    look: {
      s: .33, p: [.48, -.5, -.86], m: [.14, 1.25], fl: 2.2,
      // pick the next one
      load(t, v) { const b = bump(t, 0, .95); v.o.rx -= .3 * b; v.o.rz += .25 * b; v.o.y -= .07 * b + .06 * bump(t, .62, .74); v.lh.y += .75 * bump(t, .12, .72); v.lh.z -= .22 * bump(t, .1, .8); v.lh.x += .05 * b; },
      inspect(v, q, e) { v.o.x -= .22 * e; v.o.y += .1 * e; v.o.ry += (1.9 + .25 * sin(q * 8)) * e; v.o.rx += .1 * e; v.lh.y -= .5 * e; },
    },
    hold: { p: [-.4, .96, .2], s: .76, k: 2.3 },
    move(b, m) {
      // the one on top drops in, the next one rolls up
      const q = m.k >= 0 ? ramp(m.k, .6, .75) : 1 - bump(m.act, .05, .75);
      grow(b.nut, .4 + .6 * q, 0, .6, .06); b.nut.position.y -= .3 * (1 - q);
      hinge(b.brolly, 'z', .3 * sin(m.act * 19) * Math.exp(-m.act * 4) + .03 * sin(m.t * 2), .13, .55, -.02);
    },
    sound({ tone, noise, dip, rr }) {
      const f = rr(.95, 1.06);
      noise('bandpass', 1900, 700, .025, .9, { q: 1.2 }); tone('triangle', 430 * f, 395 * f, .16, .8); tone('sine', 655 * f, 600 * f, .1, .35);
      tone('sine', 120, 40, .42, 1.2); noise('lowpass', 1100, 120, .3, .8, { rv: .6, q: 2 }); dip(.4, .35);
    },
    sounds: {
      bonk({ tone, noise }) { noise('bandpass', 2200, 900, .02, .7, { q: 1.5 }); tone('triangle', 720, 640, .1, .7); tone('sine', 990, 930, .07, .35, { dl: .035 }); tone('sine', 140, 55, .14, .9); },
      crack({ tone, noise, rr }) { noise('highpass', 2600, 1400, .04, .8); noise('bandpass', 1200, 500, .1, .7, { dl: .03, q: 1.5 }); tone('triangle', 520, 210, .09, .5); tone('sine', 120, 48, .2, .8); noise('lowpass', 1500, 400, .22, .5, { dl: .06, q: 4 }); for (let i = 0; i < 3; i++) tone('triangle', rr(480, 640), 420, .05, .2, { dl: .18 + i * .11 }); },
    },
    limits: { loud: 1.35, reach: 20, extra: 1 },
    duel: 1, bot: { arc: [20, 2.5], feet: 1 }, puff: { c: '#fff6e8', d: '#9fc24a', v: 17, n: 7, s: .32, life: .5, wide: 3 },
  },

  // squeaks from one monke to the next
  chicken: {
    cd: .62, clip: 5, rel: 1.45, kick: 13, shake: .16, punch: .3, range: 30, speed: 30, hit: 26, total: 90, stand: 'shotgun',
    fire(p, o, d, s, mine) {
      k.toss('chicken', p, o, d, s, mine);
      const at = k.muzzle(p, k.V()); bits(at, 5, ['#e9b84c', '#f5d27a', '#ffffff'], .08, 3, 4); fog(at, 3, '#fff7e0', '#d9b77a', .2, 2);
    },
    shots: {
      chicken: {
        look: ['chicken.bird', 'bee', .85], cap: 16, push: 1, size: .5,
        start(s) { s.v.copy(s.d).multiplyScalar(31); s.v.y += 2; s.life = 3.6; s.r = .28; s.got = {}; s.last = null; s.hit.push(s.by); },
        step(s, dt) {
          // sent back by somebody: now it may hit the one who shot it
          if (s.skip === null && s.hit[0] === s.by) s.hit.shift();
          s.v.y -= 16 * k.G.grav * dt;
          const h = k.sweep(s, dt); k.face(s, s.v); s.g.rotateZ(sin(s.t * 17) * .7); s.g.rotateX(sin(s.t * 23) * .25);
          const squash = bump(s.t - (s.boing ?? -9), 0, .22); s.g.scale.set(1 + .5 * squash, 1 + .5 * squash, 1 - .45 * squash);
          if ((s.tick -= dt) < 0) { s.tick = .09; if (Math.random() < .5) bits(s.g.position, 1, ['#ffffff', '#ffe98a'], .07, 1, 1); }
          if (h?.pl || h?.veh) {
            k.strike(s, h, 26, 9); s.boing = s.t; k.sound('chicken_squeak', s.p, { pitch: 1 + .08 * s.n }); stars(s.p, 6, ['#ffd83d', '#ffffff'], 8);
            if (h.veh || ++s.n > 6) return cluck(s);
            s.skip = s.last = h.pl.id; s.at = s.t; if ((s.got[s.last] = (s.got[s.last] || 0) + 1) > 1) s.hit.push(s.last);
            if (!hop(s)) { s.v.multiplyScalar(-.15); s.v.y = 8; }
          } else if (h?.wall) {
            if (++s.n > 6) return cluck(s);
            s.boing = s.t; k.sound('chicken_squeak', s.p, { vol: .7, pitch: 1.1 + .08 * s.n });
            if (!(s.t - s.at < .4)) { s.skip = s.hit.includes(s.by) ? s.by : ''; s.last = null; } k.bounce(s, h.wall.n, .75, .9); s.p.addScaledVector(h.wall.n, .1);
            if (!hop(s) && h.wall.n.y > .5) s.v.y = max(s.v.y, 6);
          }
          if (s.t > s.life) cluck(s);
        },
        shot(s) { cluck(s); },
      },
    },
    look: {
      s: .31, p: [.48, -.5, -.84], m: [.14, 1.3], fl: 0,
      // shake the barn until one looks out
      load(t, v) { const b = bump(t); v.o.rz += (.35 + .18 * sin(t * PI * 12)) * b; v.o.y += (.04 + .03 * sin(t * PI * 12)) * b; v.o.rx -= .3 * b; v.lh.y += .2 * bump(t, .2, .7); v.lh.x -= .18 * abs(sin(t * PI * 6)) * b; },
      inspect(v, q, e) { v.o.x -= .22 * e; v.o.y += .1 * e; v.o.ry += (1.2 + .2 * sin(q * 24)) * e; v.o.rx -= .1 * e; v.lh.y -= .5 * e; },
    },
    hold: { p: [-.38, .94, .24], s: .7, k: 1.4 },
    move(b, m) {
      const q = m.k >= 0 ? ramp(m.k, .7, .9) : ramp(m.act, .22, .5), look = .09 * max(0, sin(m.t * 2.1)) + .2 * bump(m.inspect);
      hinge(b.bird, 'z', .25 * sin(m.t * 3.3) * q, 0, .14, 0); b.bird.position.z = -.75 * (1 - q) + look * q;
      b.q = (b.q || 0) + m.dt * (1 + 26 * Math.exp(-m.act * 2.2) * (m.act < 3) + (m.k >= 0 ? 14 * bump(m.k) : 0));
      hinge(b.vane, 'y', b.q, 0, 0, -.3);
    },
    sound({ tone, noise, throat, rr }) {
      const f = rr(.92, 1.1);
      noise('bandpass', 1100, 400, .04, .8, { q: 1 }); tone('sine', 210, 58, .16, 1); noise('lowpass', 800, 200, .12, .6);
      throat(620 * f, 1.9, .55, .34, .8); tone('square', 1250 * f, 1900 * f, .1, .1, { dl: .05, lp: 3200, vib: [30, 160] });
    },
    sounds: { squeak({ tone, noise, rr }) { const f = rr(.95, 1.05); tone('square', 980 * f, 1720 * f, .07, .2, { lp: 3600 }); tone('square', 1720 * f, 860 * f, .1, .17, { dl: .075, lp: 3000 }); noise('bandpass', 2400, 1700, .05, .25, { q: 3 }); tone('sine', 150, 60, .09, .7); } },
    limits: { lim: [.09, 5], extra: 1.2 },
    duel: 1, bot: { arc: [16, 2] }, puff: { c: '#ffd83d', d: '#ffffff', v: 20, n: 5, s: .18, g: 8, life: .6, wide: 3, star: 0 },
  },

  // cuts through people, rolls along floors, stays spinning in walls
  pizza: {
    cd: .34, clip: 8, rel: 1.3, kick: 8, shake: .09, punch: .16, range: 36, speed: 46, hit: 38, total: 90,
    fire(p, o, d, s, mine) {
      k.toss('pizza', p, o, k.scatter(d, .008 * (mine ? k.tight(p) : 1), k.rng(s), k.V()), s, mine);
      stars(k.muzzle(p, k.V()), 4, ['#ffe27a', '#ffffff'], 6);
    },
    shots: {
      pizza: {
        look: ['pizza.wheel', 'slice', .78], cap: 18, push: 1,
        start(s) { s.v.copy(s.d).multiplyScalar(46); s.life = 1.8; s.r = .26; s.turn = 0; s.cut = []; },
        step(s, dt) {
          s.turn += dt * (s.state ? 22 : 34);
          if (s.state && s.v.lengthSq() < 1) {
            s.g.rotation.set(0, s.yaw, 0); s.g.rotateX(s.turn); s.g.scale.setScalar(min(1, (s.life - s.t) * 5));
            if ((s.tick -= dt) < 0) { s.tick = .07; stars(s.p, 1, ['#ffcb1f'], 6); if (s.n++ % 5 == 0) k.sound('pizza_saw', s.p, { vol: .35 }); }
            for (const q of k.G.players.values()) {
              if (!q.alive || q.id === s.by || s.cut.includes(q.id) || k.gap(s.p, q) > .5) continue;
              s.cut.push(q.id); stars(s.p, 5, ['#ffcb1f', '#e5471f'], 7);
              if (s.mine) k.hurt(q, 14, s.by, 'pizza', k.centre(q, k.V()).sub(s.p).setY(.5).normalize(), { knock: 8 });
            }
            if (s.t > s.life) { bits(s.p, 6, ['#ffcf3a', '#d4321f', '#d98a35'], .1, 3, 4); k.drop(s); }
            return;
          }
          s.state = 0; s.v.y -= 5 * k.G.grav * dt;
          const h = k.sweep(s, dt); s.yaw = Math.atan2(s.v.x, s.v.z); k.face(s, s.v); s.g.rotateX(s.turn);
          if ((s.tick -= dt) < 0) { s.tick = .05; bits(s.g.position, 1, ['#ffcf3a', '#ffe98a'], .06, .6, .6); }
          if (h?.pl || h?.veh) {
            k.strike(s, h, 27, 6, 1.4); k.sound('pizza_cut', s.p); bits(s.p, 5, ['#ffcf3a', '#e5471f', '#3fa845'], .1, 4, 5);
            if (h.veh || s.hit.push(h.pl.id) > 3) return k.drop(s);
          } else if (h?.wall) {
            if (h.wall.n.y > .5 && s.n < 9) { s.n++; k.bounce(s, h.wall.n, .3, .96); s.v.y = max(s.v.y, .6); stars(s.p, 3, ['#ffcb1f'], 6); if (s.n == 1) k.sound('pizza_cut', s.p, { vol: .4, pitch: 1.4 }); }
            else {
              if (s.mine && h.wall.raw && h.wall.kind == 'block') k.G.world?.chip?.(h.wall.raw, 27, true);
              s.state = 1; s.v.set(0, 0, 0); s.life = s.t + 2.2; s.tick = s.n = 0; k.sound('pizza_saw', s.p); stars(s.p, 7, ['#ffcb1f', '#ffffff'], 9);
            }
          }
          if (s.t > s.life) { bits(s.p, 4, ['#ffcf3a', '#d98a35'], .1, 3, 3); k.drop(s); }
        },
      },
    },
    look: {
      s: .34, p: [.47, -.46, -.8], m: [.17, 1.45], fl: 0,
      // next one out of the box
      load(t, v) { const b = bump(t, 0, .95); v.o.rz -= .35 * b; v.o.ry += .25 * b; v.o.rx -= .2 * b; v.lh.y += .5 * bump(t, .08, .55); v.lh.z += .5 * bump(t, .4, .85) - .15 * bump(t, .05, .4); v.lh.y += .22 * bump(t, .45, .85); },
      inspect(v, q, e) { v.o.x -= .24 * e; v.o.y += .12 * e; v.o.ry += (1.15 + .2 * sin(q * 8)) * e; v.o.rz -= .2 * e; v.lh.y -= .5 * e; },
    },
    hold: { p: [-.34, .95, .24], s: .74, k: .9 },
    move(b, m) {
      b.v = (b.v || 0) + ((m.fire ? 30 : m.inspect ? 9 : 2) - (b.v || 0)) * min(1, m.dt * 6); b.q = ((b.q || 0) + b.v * m.dt) % (PI * 2);
      spinUp(b.wheel, b.q, m.k >= 0 ? ramp(m.k, .6, .8) : m.act < .06 ? 0 : ramp(m.act, .08, .24), 0, .17, 1.14);
    },
    sound({ tone, noise, rr }) {
      const f = rr(.95, 1.07);
      noise('highpass', 7000, 4200, .03, .6); noise('bandpass', 2600 * f, 6800, .16, .5, { q: 3, a: .01 });
      tone('triangle', 2130 * f, 2090 * f, .24, .16, { rv: .4 }); tone('triangle', 3270 * f, 3210 * f, .16, .1); tone('sine', 175, 58, .12, .95); tone('sawtooth', 150, 90, .07, .25, { lp: 900 });
    },
    sounds: {
      cut({ tone, noise }) { noise('bandpass', 4200, 1500, .05, .7, { q: 1.6 }); noise('lowpass', 900, 250, .13, .7, { q: 3 }); tone('triangle', 1760, 1700, .12, .14); tone('sine', 130, 55, .1, .7); },
      saw({ tone, noise }) { tone('sawtooth', 112, 96, .3, .3, { lp: 1500, vib: [43, 26] }); noise('bandpass', 3600, 2900, .28, .3, { q: 4 }); tone('sine', 84, 70, .2, .4); },
    },
    limits: { loud: 1.7, lim: [.07, 5], extra: 0.6 },
    duel: 1, bot: { arc: [5, 0], long: 1 }, puff: { c: '#ffcf3a', d: '#e5471f', v: 30, n: 3, s: .17, g: 6, life: .35, wide: 2 },
  },

  // left, right and one from above
  fish: {
    cd: .27, kick: 2.5, shake: 0, punch: 0, range: 3.7, reach: 12, hit: 30, melee: 1, stand: 'glove',
    fire(p, o, d, s, mine) {
      const q = k.state(p), t = k.G.time, n = q.slap = t >= q.slapT && t - q.slapT < .75 ? (q.slap + 1) % 3 : 0, lag = n == 2 ? .16 : .1;
      q.slapT = t; if (p.id === k.G.me) slapN = n;
      sweep(p, o, d, s, mine, lag - .07, [.35, -.35, 1.15][n], n ? -1 : 1);
      k.swing(p, mine, { dmg: n == 2 ? 30 : 18, knock: n == 2 ? 24 : 5, up: n == 2 ? .55 : .2, reach: 3.5, wide: .5, lag });
      land(p, lag, 3.5, .5, (at, who) => {
        say(p, 'fish_slap', at, { pitch: [1, 1.12, .78][n] }); feel(p, who, n == 2 ? .34 : .14);
        k.burst(k.puff, at, n == 2 ? 11 : 5, 5, 6, i => ({ s: k.rr(.08, .2), c: i % 2 ? '#8feaff' : '#ffffff', c2: '#4bb8ff', g: 16, life: .45 }));
        bits(at, n == 2 ? 6 : 2, ['#29b6c9', '#7fe3c8'], .07, 4, 5); if (n == 2) { k.G.fx?.splat?.(at, '#8feaff', 2.2); k.G.fx?.ring?.(at, 2, .22, '#8feaff', 0); }
      });
    },
    shots: { fish_arc: streak('#8feaff', 2.3) },
    look: {
      s: .36, p: [.46, -.42, -.84], m: [.1, 1.9], fl: 0, one: 1,
      pose(v) { inHand(v, pose(SLAPS[slapN], v.act)); },
      draw(v, d) { v.o.y -= d * .6; v.o.rx += d * .8; v.o.rz += d * 1.4; },
      // it looks at you, you look at it
      inspect(v, q, e) { v.o.x -= .22 * e; v.o.y += .05 * e; v.o.ry += (1.3 + .25 * sin(q * 9)) * e; v.o.rx += .75 * e; v.o.rz += .1 * sin(q * 46) * bump(q, .4, .8); },
    },
    hold: { p: [-.38, .96, .3], s: .78, k: .1, one: 1, act: others((o, fresh, gap) => { if (fresh) o.n = gap < .75 ? ((o.n || 0) + 1) % 3 : 0; return SLAPS[o.n || 0]; }) },
    move(b, m) {
      const w = Math.exp(-m.act * 5), flap = .1 * sin(m.t * 5) + .8 * sin(m.t * 46) * (w + bump(m.inspect, .4, .8));
      hinge(b.jaw, 'x', .07 + .07 * sin(m.t * 3) + .55 * w * abs(sin(m.act * 24)), 0, -.05, 1.4);
      hinge(b.finl, 'z', flap, .22, -.06, .96); hinge(b.finr, 'z', -flap, -.22, -.06, .96);
    },
    sound({ tone, noise, rr }) {
      const f = rr(.9, 1.12);
      noise('bandpass', 480 * f, 2100, .12, .7, { q: 1.5, a: .03 }); noise('lowpass', 420, 900, .1, .4, { a: .02, q: 4 });
      for (let i = 0; i < 3; i++) noise('bandpass', 950 + i * 200, 600, .025, .3, { dl: .02 + i * .034, q: 4 });
      tone('sine', 95, 150, .1, .5, { a: .02 });
    },
    sounds: {
      slap({ tone, noise, rr }) {
        noise('highpass', 2200, 900, .022, 1); noise('bandpass', 1250, 420, .09, .95, { q: .9 }); noise('lowpass', 700, 180, .16, .8, { q: 5, dl: .012 }); tone('sine', 165, 58, .13, 1);
        for (let i = 0; i < 3; i++) tone('sine', rr(380, 700), rr(700, 1200), .04, .16, { dl: .06 + i * .035 });
      },
    },
    limits: { loud: 2, lim: [.08, 4], extra: 0.35 },
    duel: 2, puff: { c: '#8feaff', d: '#4bb8ff', v: 9, n: 5, s: .18, g: 16, life: .5, wide: 5, star: 0 },
  },

  // the floor is not ready for this
  hammer: {
    cd: 1.15, kick: 4, shake: .05, punch: 0, range: 5, reach: 14, hit: 62, boom: 4, melee: 1, stand: 'plunger',
    fire(p, o, d, s, mine) {
      sweep(p, o, d, s, mine, .24, 1.2, -1);
      k.after(p, .34, p => gavel(p, mine));
    },
    shots: { hammer_arc: streak('#ffcb1f', 2.7) },
    bang(p, d, near) {
      const at = p.clone(); k.sound('hammer_slam', p); k.G.fx?.shake?.(.75 * near); k.G.fx?.punch?.(.6 * near);
      at.y += .05; k.G.fx?.ring?.(at, d.r * 1.15, .34, '#fff3c0', 1); k.G.fx?.ring?.(at, d.r * .65, .24, '#ffcb1f', 1); k.G.fx?.splat?.(p, '#4a3f58', 2.4);
      for (let i = 0; i < 18; i++) { const a = i / 18 * PI * 2; k.smoke(at, { v: k.V(cos(a) * 11, k.rr(.5, 2.4), sin(a) * 11), drag: 4, s: k.rr(.25, .5), c: '#fff6e8', c2: '#c9b199', op: .65, life: k.rr(.4, .7) }); }
      bits(at, 12, ['#8f8296', '#c9b199', '#ffcb1f'], .17, 6, 11); k.puff(at, { s: .8, heat: 1.4, life: .14 });
    },
    look: {
      s: .33, p: [.42, -.46, -.88], m: [.1, 1.8], fl: 0,
      pose(v) { inHand(v, pose(GAVEL, v.act)); if (v.act > .34 && v.act < .6) { v.o.y += sin(v.act * 90) * .012 * (1 - ramp(v.act, .34, .6)); } },
      draw(v, d) { v.o.y -= d * .8; v.o.rx += d * 1.5; },
      // silence!
      inspect(v, q, e) { const t = bump(q, .3, .42) + bump(q, .46, .58) + bump(q, .62, .74); v.o.x -= .2 * e; v.o.rx += .3 * e + .45 * t; v.o.ry += .35 * e; v.o.y -= .05 * t; },
    },
    hold: { p: [-.3, .98, .34], s: .8, k: .1, act: others(() => GAVEL) },
    move(b, m) { const a = m.act; hinge(b.wig, 'x', -.28 * bump(a, .26, .38) + .5 * bump(a, .35, .62) - .14 * bump(a, .6, .85), 0, .3, 1.5); b.wig.position.y += .2 * bump(a, .35, .6); },
    sound({ tone, noise }) {
      noise('bandpass', 130, 720, .34, 1, { a: .2, q: 1.6 }); noise('lowpass', 300, 900, .3, .5, { a: .22 }); tone('sine', 58, 124, .32, .8, { a: .2 }); tone('triangle', 88, 190, .3, .25, { a: .22 });
    },
    sounds: {
      // order, order
      slam({ tone, noise, dip }) {
        noise('highpass', 1800, 600, .025, 1); tone('triangle', 345, 290, .12, 1); tone('sine', 560, 500, .07, .5); tone('sine', 96, 27, .75, 1.35); noise('lowpass', 1500, 70, .6, 1, { rv: .8 });
        tone('triangle', 340, 300, .08, .4, { dl: .2, rv: .6 }); noise('bandpass', 900, 500, .03, .35, { dl: .2, q: 2 });
        for (let i = 0; i < 4; i++) noise('bandpass', 700 + i * 160, 350, .05, .25, { dl: .26 + i * .07, q: 2 }); dip(.25, .6);
      },
      whiff({ tone, noise }) { noise('bandpass', 1500, 500, .04, .7, { q: 1 }); tone('triangle', 330, 250, .1, .7); tone('sine', 110, 50, .2, .9); },
    },
    limits: { loud: 1.6, prio: 1.5, reach: 20, extra: 0.6 },
    duel: 2, puff: { c: '#fff6e8', d: '#c9b199', v: 10, n: 9, s: .3, life: .5, wide: 6, cd: .9 },
  },

  // holds still in front of you for a moment: whatever comes, goes back
  pan: {
    cd: .5, kick: 3, shake: 0, punch: 0, range: 3.6, reach: 12, hit: 38, melee: 1, stand: 'glove',
    fire(p, o, d, s, mine) {
      sweep(p, o, d, s, mine, .05, -.5, 1);
      k.swing(p, mine, { dmg: 38, knock: 17, up: .35, reach: 3.4, wide: .5, lag: .12 });
      land(p, .12, 3.4, .5, (at, who) => {
        say(p, 'pan_bong', at, { pitch: who ? 1 : 1.25 }); feel(p, who, .3); stars(at, 9, ['#ffffff', '#c3cbe0', '#ffcb1f'], 11);
        k.G.fx?.ring?.(at, 1.7, .24, '#ffffff', 0); k.G.fx?.ring?.(at, 2.6, .36, '#c3cbe0', 0); bits(at, 3, ['#ffffff', '#ffb31f'], .09, 3, 6);
      });
      back(p, [0, .05, .1, .15, .2, .25, .3, .35], 4.2, .3, 1.35, s => {
        say(p, 'pan_bong', s.p, { pitch: 1.5 }); feel(p, null, .25); k.G.fx?.ring?.(s.p, 1.8, .25, '#ffcb1f', 0); stars(s.p, 8, ['#ffcb1f', '#ffffff'], 11);
      });
    },
    shots: { pan_arc: streak('#c3cbe0', 2) },
    look: {
      s: .37, p: [.46, -.42, -.84], m: [0, 1.3], fl: 0, one: 1,
      pose(v) { inHand(v, pose(PAN, v.act)); },
      draw(v, d) { v.o.y -= d * .55; v.o.rx += d * 1.2; v.o.rz -= d * 1.2; },
      // flip it
      inspect(v, q, e) { v.o.x -= .2 * e; v.o.rx += (.85 - .5 * bump(q, .35, .5)) * e; v.o.y += .12 * bump(q, .34, .5); v.o.ry += .25 * e; },
    },
    hold: { p: [-.36, .98, .32], s: .8, k: .1, one: 1, act: others(() => PAN) },
    move(b, m) {
      const up = bump(m.act, .12, .62) * .5 + bump(m.inspect, .4, .78) * 1.1, a = m.act < .7 ? ramp(m.act, .14, .6) : ramp(m.inspect, .42, .76);
      hinge(b.egg, 'x', a * PI * 2, 0, .03, 1.26); b.egg.position.y += up + .008 * sin(m.t * 9);
    },
    sound({ tone, noise, rr }) {
      const f = rr(.96, 1.05);
      noise('bandpass', 700, 1700, .13, .75, { q: 1.2, a: .05 }); noise('highpass', 6800, 5600, .2, .1); tone('triangle', 404 * f, 470 * f, .16, .16, { a: .05, vib: [19, 9] }); tone('sine', 84, 140, .13, .5, { a: .04 });
    },
    sounds: {
      bong({ tone, noise, dip, rr }) {
        const f = rr(.97, 1.03);
        noise('highpass', 3600, 1800, .02, 1); tone('sine', 120, 52, .16, 1.1); dip(.55, .3);
        [[318, .9, .5], [577, .75, .4], [861, .6, .3], [1332, .42, .2], [1979, .3, .12]].forEach(([q, d, v], i) => tone(i ? 'sine' : 'triangle', q * f * 1.02, q * f, d, v, { rv: .5, vib: [7, q * .004] }));
      },
    },
    limits: { loud: 1.7, lim: [.09, 4], extra: 0.35 },
    duel: 2, puff: { c: '#ffffff', d: '#c3cbe0', v: 8, n: 4, s: .2, life: .3, wide: 5 },
  },

  // wind up and let go. Full swings send people and rockets out of the park
  bat: {
    cd: .36, charge: { full: .5, keep: .3 }, kick: 4, shake: 0, punch: 0, range: 4, reach: 13, hit: 62, push: 44, melee: 1, stand: 'plunger',
    fire(p, o, d, s, mine, x) {
      x = k.clamp(+x || .15, .15, 1);
      sweep(p, o, d, s, mine, .03, .22, 1);
      k.swing(p, mine, { dmg: 20 + 42 * x, knock: 12 + 32 * x, up: .35 + .3 * x, reach: 3.9, wide: .45, lag: .1 });
      land(p, .1, 3.9, .45, (at, who) => {
        say(p, who && x > .9 ? 'bat_homer' : 'bat_crack', at, { pitch: 1.2 - .25 * x }); feel(p, who, .15 + .4 * x); stars(at, 6 + 8 * x | 0, ['#ffcb1f', '#ffffff', '#ff8a1e'], 9 + 7 * x);
        k.puff(at, { s: .4 + .5 * x, heat: 1.5, life: .13 }); if (x > .9) { k.G.fx?.ring?.(at, 3, .3, '#ffcb1f', 0); fog(at, 5, '#fff6e8', '#c9b199', .3, 4); }
      });
      back(p, [.05, .09, .13], 5, .35, 1.3 + .7 * x, s => { say(p, 'bat_homer', s.p); feel(p, null, .4); k.G.fx?.ring?.(s.p, 2.6, .3, '#ffcb1f', 0); stars(s.p, 12, ['#ffcb1f', '#ffffff'], 14); });
    },
    shots: { bat_arc: streak('#a98bff', 2.6) },
    look: {
      s: .35, p: [.43, -.44, -.86], m: [0, 2], fl: 0,
      pose(v) {
        if (!(v.charge > 0)) return inHand(v, pose(HOMER, v.act));
        const c = ease(v.charge * 1.7); inHand(v, mix(BAT, WOUND, c)); v.o.x += sin(v.t * 57) * .007 * v.charge; v.o.rz += sin(v.t * 19) * .05 * c;
      },
      draw(v, d) { v.o.y -= d * .6; v.o.rx -= d * .6; v.o.rz += d * 2.2; },
      // a twirl
      inspect(v, q, e) { v.o.x -= .2 * e; v.o.rx += .35 * e; v.o.rz += PI * 4 * ease(k.clamp((q - .2) / .6, 0, 1)); v.o.y += .05 * e; },
    },
    hold: { p: [-.3, 1, .32], s: .8, k: .1, act: others(() => HOMER) },
    move(b, m) {
      const w = Math.exp(-m.act * 3.2) * (m.act < 2), q = (.15 + .1 * sin(m.t * 2.2)) + (.95 * w + .5 * bump(m.inspect)) * sin(m.t * 34) + .7 * (m.charge || 0);
      hinge(b.wingl, 'z', q, .15, 0, 0); hinge(b.wingr, 'z', -q, -.15, 0, 0);
    },
    sound({ tone, noise, rr }) {
      const f = rr(.95, 1.06);
      noise('bandpass', 900, 3600, .11, .9, { q: 2.2, a: .035 }); tone('sine', 105, 175, .11, .7, { a: .03 });
      for (let i = 0; i < 3; i++) tone('sine', 4300 * f, 3500 * f, .025, .13, { dl: .03 + i * .045 });
    },
    sounds: {
      charge({ tone, noise }) { noise('bandpass', 1300, 700, .09, .25, { q: 5, a: .03 }); tone('triangle', 130, 250, .5, .16, { a: .2 }); for (let i = 0; i < 4; i++) noise('lowpass', 480, 260, .05, .5, { dl: .05 + i * .12 }); },
      crack({ tone, noise }) { noise('bandpass', 2400, 1300, .022, 1.1, { q: .8 }); tone('triangle', 1080, 690, .075, .85); tone('sine', 1620, 1180, .04, .35); tone('sine', 145, 48, .18, 1.1); noise('lowpass', 2000, 300, .14, .4, { rv: .9 }); },
      homer({ tone, noise, dip }) {
        noise('highpass', 2000, 900, .03, 1.1); tone('triangle', 1180, 640, .1, 1); tone('sine', 1750, 1100, .05, .45); tone('sine', 130, 36, .4, 1.25); noise('lowpass', 2400, 200, .35, .7, { rv: 1.2 });
        tone('sine', 700, 2300, .55, .17, { dl: .07, rv: .6 }); dip(.35, .4);
      },
    },
    limits: { loud: 1.8, lim: [.08, 4], prio: 1.2, extra: 0.45 },
    duel: 2, puff: { c: '#a98bff', d: '#ffcb1f', v: 12, n: 5, s: .22, life: .35, wide: 5, cd: .5 },
  },

  // out on its string, hangs there and bites, and pulls people along on the way home
  yoyo: {
    cd: 1.05, kick: 3, shake: .03, punch: .05, range: 9.5, speed: 40, reach: 20, hit: 24, total: 118, stand: 'glove',
    fire(p, o, d, s, mine) { k.add('yoyo', p.id, mine, o, d, s); k.smoke(k.muzzle(p, k.V()), { s: .1, op: .35, life: .2 }); },
    shots: {
      yoyo: {
        cap: 10, stays: 1,
        make(g) {
          const m = k.G.assets.mesh('yoyo.disc'), r = new k.THREE.Group(); m.castShadow = false; g.m = new k.THREE.Group(); g.m.add(m); g.add(g.m);
          for (const [c, w] of [['#1c1230', .045], ['#fff6e6', .022]]) r.add(new k.THREE.Mesh(k.shared('string' + w, () => new k.THREE.CylinderGeometry(w, w, 1, 6).rotateX(PI / 2).translate(0, 0, .5)), w > .03 ? k.EDGE : k.basic(c)));
          g.rope = g.extra = r;
        },
        start(s) { s.got = {}; s.turn = 0; },
        step(s, dt) {
          const o = k.owner(s), t = s.t; if (!o?.alive || t > .92) return k.drop(s);
          const eye = k.eyeOf(o, k.V()), d = k.aimOf(o, k.V()), w = k.rayWorld(eye, d, 9.4), reach = w.kind == 'none' ? 9 : min(9, max(.7, w.t - .4)), who = k.rayPlayers(eye, d, reach, s.by, .3), from = s.p.clone();
          // it stops at whoever is in the way
          const far = who ? max(.7, who.t) : reach, out = t < .2 ? sin(t / .2 * PI / 2) : t < .66 ? 1 : 1 - ease((t - .66) / .26), to = k.V().copy(eye).addScaledVector(d, min(9 * out, far));
          to.y -= .25 * (1 - out); if (t > .2 && t < .66) to.y += .18 * sin(t * 30);
          if (!who && reach < 9 * out && !s.n++) { stars(to, 6, ['#ffcb1f', '#ffffff'], 8); k.sound('yoyo_tok', to, { vol: .7, pitch: .8 }); }
          s.p.lerp(to, min(1, dt * (t < .2 ? 60 : t < .66 ? 11 : 26))); s.turn += dt * (t < .66 ? 42 : -42);
          if (t > .2 && t < .66 && (s.tick -= dt) < 0) { s.tick = .05; stars(s.p, 1, [s.n % 2 ? '#a98bff' : '#ffcb1f'], 6); }
          // once on the way out, a few bites while it hangs, once on the way back
          const part = t < .2 ? 0 : t < .66 ? 1 + min(3, (t - .2) / .115 | 0) : 9, step = from.distanceTo(s.p), n = Math.ceil(step / .5) || 1, at = k.V();
          for (const q of k.G.players.values()) {
            if (!q.alive || q.id === s.by || s.got[q.id] === part || k.riding(q)) continue;
            let hit = false; for (let i = 1; i <= n && !hit; i++) hit = k.gap(at.copy(from).lerp(s.p, i / n), q) < .5;
            if (!hit) continue;
            s.got[q.id] = part; stars(at, part && part < 9 ? 3 : 7, ['#ffcb1f', '#a98bff', '#ffffff'], 9); k.sound('yoyo_tok', at, { vol: part && part < 9 ? .6 : 1, pitch: 1 + .1 * min(part, 5) });
            if (s.mine) k.hurt(q, part ? part < 9 ? 9 : 16 : 24, s.by, 'yoyo', part < 9 ? k.V(d.x, max(d.y, .15), d.z) : k.V(-d.x, .35, -d.z), { knock: part ? part < 9 ? 1.5 : 15 : 7 });
          }
          const c = s.got.car !== part && k.hitCar(from, d, step + .3, s.by);
          if (c) { s.got.car = part; stars(s.p, 5, ['#ffcb1f'], 9); k.sound('yoyo_tok', s.p); if (s.mine) k.hurtVehicle(c.v, part ? 9 : 24, s.by, 'yoyo'); }
        },
        draw(s) { const o = k.owner(s); if (!o) return; k.rope(s); s.g.rotation.set(0, o.yaw + PI, 0); s.g.rotateX(s.turn); s.g.scale.setScalar(min(1.15, .7 + s.t * 5)); },
      },
    },
    look: {
      s: .35, p: [.45, -.42, -.82], m: [.3, .78], fl: 0, one: 1,
      pose(v) { inHand(v, pose(TOSS, v.act)); if (v.act > .14 && v.act < .62) { v.o.x += sin(v.t * 70) * .006; v.o.y += sin(v.t * 61) * .006; } },
      inspect(v, q, e) { v.o.x -= .2 * e; v.o.y += .16 * e; v.o.ry += .9 * e; v.o.rx -= .1 * e + .15 * abs(sin(q * PI * 4)) * e; },
    },
    hold: { p: [-.34, .98, .42], s: .74, k: .5, one: 1, act: others(() => TOSS) },
    move(b, m) {
      const t = m.act, v = t < .2 ? -44 : t < .66 ? 3 : t < .95 ? 38 : m.inspect ? 10 * sin(m.inspect * PI * 8) : 0;
      b.q = (b.q || 0) + v * m.dt; hinge(b.crank, 'x', b.q, 0, .14, -.02);
      spinUp(b.disc, b.q, t < .9 ? 0 : ramp(t, .88, 1.02), 0, .1, 1.02);
      // down and up again while you look at it
      b.disc.position.y -= m.inspect ? .75 * abs(sin(m.inspect * PI * 4)) : .03 * (1 + sin(m.t * 3));
    },
    sound({ tone, noise, rr }) {
      const f = rr(.95, 1.06);
      noise('bandpass', 2000, 900, .02, .7, { q: 1 }); tone('sine', 150, 60, .12, .9); tone('sawtooth', 130 * f, 540 * f, .2, .26, { lp: 1900 }); noise('bandpass', 1400, 4200, .2, .4, { q: 4 });
      tone('sawtooth', 300 * f, 282 * f, .44, .13, { dl: .2, lp: 1300, vib: [23, 30] }); tone('sine', 88, 82, .42, .28, { dl: .2, vib: [23, 6] }); tone('sawtooth', 300 * f, 900 * f, .24, .2, { dl: .66, lp: 2400 }); noise('bandpass', 1800, 800, .03, .6, { dl: .92, q: 2 }); tone('sine', 210, 110, .07, .5, { dl: .92 });
    },
    sounds: { tok({ tone, noise, rr }) { const f = rr(.95, 1.06); noise('highpass', 2600, 1500, .016, .7); tone('triangle', 840 * f, 560 * f, .06, .6); tone('sine', 300 * f, 520 * f, .1, .35, { dl: .02, vib: [28, 50] }); tone('sine', 125, 55, .09, .8); } },
    limits: { loud: 1.9, lim: [.1, 4], extra: 0.7 },
    duel: 1, puff: { c: '#ffcb1f', d: '#a98bff', v: 24, n: 3, s: .17, life: .3, wide: 2, cd: .6 },
  },

  // left asks, right insists
  gloves: {
    cd: .2, kick: 1.5, shake: 0, punch: 0, range: 3.6, reach: 12, hit: 20, melee: 1, stand: 'glove',
    fire(p, o, d, s, mine) {
      const left = !!p.side;
      k.add('gloves_arc', p.id, mine, o, d, s, { lag: 0, tilt: left ? -.25 : .25, dir: left ? -1 : 1 });
      k.smoke(k.muzzle(p, k.V()), { s: .1, op: .3, life: .18 });
      if (mine && Math.hypot(p.v.x, p.v.z) < 13) {
        // step into it when somebody is there
        const q = k.prey(o, p.id, 7, d), l = q && q.p.distanceTo(p.p);
        if (q && l > 1.7) k.shove(p, k.V(d.x, 0, d.z).setLength(min(5.3, l * 1.6)));
      }
      k.swing(p, mine, { dmg: left ? 14 : 20, knock: left ? 3 : 13, up: left ? .1 : .4, reach: 3.2, wide: .5, lag: .07 });
      land(p, .07, 3.2, .5, (at, who) => {
        say(p, left ? 'gloves_jab' : 'gloves_cross', at); feel(p, who, left ? .1 : .24); stars(at, left ? 4 : 8, left ? ['#4be1ff', '#ffffff'] : ['#ff5a6a', '#ffcb1f'], left ? 7 : 10);
        k.puff(at, { s: left ? .28 : .45, c: '#ffffff', c2: left ? '#4be1ff' : '#ffb01f', life: .14 }); if (!left) k.G.fx?.ring?.(at, 1.6, .2, '#ffcb1f', 0);
      });
    },
    shots: { gloves_arc: streak('#ffb0b8', 1.5) },
    look: {
      s: .33, p: [.38, -.38, -.78], m: [.05, .95], fl: 0,
      // guard up, never quite still
      pose(v) { v.o.rx -= .3; v.o.ry += .22; v.o.y += .014 * sin(v.t * 7); v.o.x += .01 * sin(v.t * 3.5); },
      draw(v, d) { v.o.y -= d * .6; v.o.z += d * .2; v.o.rx -= d * .8; },
      // bump them together
      inspect(v, q, e) { const c = bump(q, .25, .4) + bump(q, .42, .57) + bump(q, .6, .8); v.o.ry += .75 * e; v.o.y += .1 * e; v.o.x -= .11 * c; v.o.rx -= .1 * e; },
    },
    hold: { p: [-.34, 1.02, .52], s: .62, k: .2, act(t, out) { out.rx = -.15; } },
    move(b, m) {
      const q = ramp(m.act, .02, .075) - ramp(m.act, .11, .32), w = bump(m.act, -.03, .05), g = b.sleeve.parent;
      if (m.first) {
        // the whole hand goes, one at a time
        const h = g.parent, s = h.position.x < 0 ? -1 : 1;
        h.position.x -= s * (.3 * q - .07 * w); h.position.y += .17 * q - .04 * w; h.position.z -= .52 * q - .12 * w;
        h.rotation.x += .3 * q; h.rotation.y -= s * .14 * q; h.rotation.z -= s * 1 * q; h.scale.multiplyScalar(1 + .4 * q); h.updateMatrix(); return;
      }
      // from afar a long stripy arm tells the story
      const z = 1 + 1.15 * q / .16;
      g.position.z = 1.15 * q - .15 * w; g.scale.setScalar(1 + .3 * q); b.sleeve.scale.z = z; b.sleeve.position.z = -.04 * (1 - z);
    },
    sound({ tone, noise, rr }) {
      const f = rr(.9, 1.15);
      noise('bandpass', 1100 * f, 2600, .055, .6, { q: 2, a: .015 }); tone('sine', 120, 210, .05, .5, { a: .012 }); tone('triangle', 620 * f, 880 * f, .035, .1, { a: .01 });
    },
    sounds: {
      jab({ tone, noise }) { noise('bandpass', 1900, 800, .025, .9, { q: .8 }); noise('lowpass', 900, 300, .06, .7); tone('sine', 185, 75, .09, .9); },
      cross({ tone, noise, dip }) { noise('bandpass', 1300, 500, .03, 1, { q: .7 }); noise('lowpass', 620, 130, .15, 1); tone('sine', 128, 38, .24, 1.25); tone('triangle', 260, 120, .06, .5); noise('bandpass', 2600, 1700, .06, .2, { dl: .05, q: 5 }); dip(.6, .2); },
    },
    limits: { loud: 2, lim: [.06, 5], extra: 0.35 },
    duel: 2, puff: { c: '#ffffff', d: '#ffb01f', v: 12, n: 3, s: .22, life: .22, wide: 4, cd: .2 },
  },
};
// The gavel comes down. Near the floor everybody around the spot is thrown up, high above it only the head counts
function gavel(p, mine) {
  const G = k.G, d = k.aimOf(p, k.V()), at = k.V(-sin(p.yaw), 0, -cos(p.yaw)).multiplyScalar(2.3 * p.scale).add(p.p);
  const w = k.rayWorld(k.eyeOf(p, k.V()), k.V(-sin(p.yaw), 0, -cos(p.yaw)), 2.8); if (w.kind != 'none') at.lerp(p.p, k.clamp((2.9 - w.t) / 2.3, 0, 1));
  at.y = G.world?.ground?.(at.x, at.z, p.p.y + 1.2) ?? 0;
  if (p.p.y - at.y > 2.4) {
    k.swing(p, mine, { dmg: 62, knock: 20, up: -.6, reach: 4, wide: .4 });
    land(p, 0, 4, .4, (q, who) => { say(p, 'hammer_whiff', q); feel(p, who, .4); stars(q, 9, ['#ffcb1f', '#ffffff'], 11); });
    return;
  }
  if (!mine) return;
  at.y += .15; k.explode(at, 4, 0, p.id, 'hammer');
  const c = k.V(), top = k.V().copy(at); top.y += .8;
  for (const q of G.players.values()) {
    if (!q.alive || q.id === p.id) continue;
    const l = Math.hypot(q.p.x - at.x, q.p.z - at.z), y = q.p.y - at.y, r = max(0, l - .6 * q.scale);
    if (r > 4 || y < -1.5 || y > (l < 1.7 ? 3 : 1.3)) continue;
    k.centre(q, c).sub(top); const far = c.length(); if (k.rayWorld(top, c.divideScalar(far || 1), far).t < far - 1.2) continue;
    const f = 1 - ramp(r, .9, 4); c.set(q.p.x - p.p.x, 0, q.p.z - p.p.z).normalize().y = 1.5;
    k.hurt(q, 28 + 34 * f, p.id, 'hammer', c.normalize(), { knock: 17 + 12 * f });
  }
  for (const v of G.vehicles?.list || []) if (v.p && !v.dead && v.p.distanceTo(at) < 4 + (v.r || 1.4)) k.hurtVehicle(v, 62, p.id, 'hammer');
}
