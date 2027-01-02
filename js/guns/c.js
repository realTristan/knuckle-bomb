// Pack c: things to launch, throw and swing. What every field means is in README.md
import { kit as k } from './kit.js';
import { bump, ease, ramp, hinge, grow } from './kit.js';
import { bits, fog, pose, mix, glide, inHand, others, land, feel, say, stars, back, streak, sweep } from './melee.js';
const { sin, cos, abs, PI, min, max } = Math;
const PARTY = ['#ee2f78', '#ffcb1f', '#4be1ff', '#35c46a', '#a35cff'];

// a part that spins on its axle and grows, around one point
const spinUp = (o, a, s, x, y, z) => { s = max(s, .001); o.rotation.set(a, 0, 0); o.scale.setScalar(s); o.position.set(x, y, z).sub(k.V(x * s, y * s, z * s).applyEuler(o.rotation)); };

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
  for (const q of k.G.targets()) {
    if (!q.alive || q.id === s.by || q.id === s.last || (s.got[q.id] || 0) > 1 || k.friend(s.by, q) || k.riding(q) || k.G.powers?.hidden(q)) continue;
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
    // thoonk, and it whistles away. Each of the three higher than the last
    sound({ take, streak, dip }) {
      take('fireworks', .62, p => {
        p.struck('log', 155, 1.1, { d: .8, hard: 2 }); p.blast(2200, .1, .9); p.room('tube', .6);
        p.tone('sine', 1050, 3300, .44, .2, { dl: .05, a: .04, stay: .4, vib: [34, 130] }); p.noise('bandpass', 2600, 6500, .46, .35, { dl: .05, a: .05, q: 1.2, grain: 4000 });
      }, 1, { rate: [1, 1.19, 1.5][streak(.3) % 3], wild: .01 });
      dip(.5, .3);
    },
    sounds: {
      // three paper tubes go in, and a match
      reload({ take }) {
        take('fireworks_reload', 1.5, p => {
          [0, .2, .4].forEach((t, i) => { p.noise('bandpass', 2400, 1400, .07, .35, { dl: t, grain: 4000, a: .03 }); p.struck('log', 230 * p.semi(i * 2), 1, { dl: t + .07, d: .7 }); });
          p.noise('bandpass', 2300, 4200, .14, .8, { dl: .78, a: .03, grain: 5000 }); p.noise('highpass', 3600, 5200, .5, .4, { dl: .9, a: .02, grain: 2500 });
        }, .39);
      },
      hit({ take }) { take('fireworks_hit', .3, p => p.noise('highpass', 4200, 5200, .26, 1, { grain: 160, stay: .5 }), .51); },
      bloom({ take, tail, dip }) {
        take('fireworks_bloom', 1.3, p => {
          p.crack(1, 2600); p.blast(5200, .6, 1, { dirt: 4 }); p.drop(46, .9, .5); p.room('hall', .3);
          p.noise('highpass', 4200, 5600, .8, .5, { dl: .16, a: .1, grain: 110, stay: .5 }); p.noise('bandpass', 5200, 2600, .9, .16, { dl: .1, a: .1, grain: 7000 });
        }, 1.3);
        tail(.3); dip(.35, .4);
      },
    },
    limits: { lim: [.08, 5], prio: 1.3, reach: 22, loud: .42, extra: 2.4 },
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
    // fump, krrsh: no note in it at all, only packed snow
    sound({ take }) {
      take('snowball', .24, p => {
        p.struck('flesh', 190, .7); p.noise('lowpass', 1500, 300, .05, 1, { a: .001 });
        p.noise('bandpass', 2900, 1300, .13, 2.2, { dl: .02, a: .01, q: .8, grain: 1800 }); p.noise('bandpass', 880, 560, .09, 1.6, { dl: .025, a: .02, q: 6 });
      }, 1, { takes: 4 });
    },
    sounds: {
      // hands packing it tighter and tighter
      charge({ take }) {
        take('snowball_charge', .8, p => { for (let i = 0; i < 6; i++) { p.noise('bandpass', 1500 + i * 240, 900 + i * 200, .08, .6 + i * .08, { dl: i * .12, q: 1.6, a: .025, grain: 2200 }); p.noise('bandpass', 700 + i * 110, 820 + i * 130, .07, .5, { dl: i * .12, a: .03, q: 9 }); } }, .097);
      },
      // scoop, scoop, pat pat
      reload({ take }) {
        take('snowball_reload', 1.1, p => {
          for (const t of [0, .3]) p.noise('bandpass', 1100, 2300, .2, .9, { dl: t, a: .09, q: .9, grain: 1300 });
          for (const t of [.64, .8]) { p.struck('flesh', 210, .8, { dl: t }); p.noise('bandpass', 1500, 900, .05, .9, { dl: t, grain: 1500 }); }
        }, .32);
      },
      hit({ take }) { take('snowball_hit', .2, p => p.noise('bandpass', 3000, 2000, .16, 1, { grain: 2500 }), .18); },
      // it bursts, and the crumbs come down
      splat({ take }) {
        take('snowball_splat', .6, p => {
          p.noise('lowpass', 3200, 500, .06, 1.2, { a: .0008 }); p.struck('flesh', 150, .7, { d: 1.6 }); p.noise('bandpass', 2000, 800, .18, 2.4, { q: .8, grain: 1200 });
          p.noise('highpass', 2600, 3600, .42, .5, { dl: .1, a: .04, grain: 260 });
        }, .58);
      },
    },
    limits: { loud: .52, lim: [.07, 5], extra: 2.1 },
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
    // clop, clip clop: two half shells, and somewhere there is a horse
    sound({ take, tail, dip }) {
      take('coconut', .55, p => {
        p.tone('sine', 380, 150, .05, .7);
        for (const [t, f, v] of [[0, 540, 1.3], [.16, 805, .75], [.25, 650, .9]]) { p.struck('log', f, v, { dl: t, d: .9 }); p.struck('wood', f * 1.9, v * .4, { dl: t }); }
        p.room('box', .4);
      }, 1);
      tail(.2); dip(.4, .3);
    },
    sounds: {
      // the nets are full, and they roll into place
      reload({ take }) {
        take('coconut_reload', 1.3, p => { p.struck('log', 260, .5, { rub: .5, d: .5 }); p.drops('log', 470, 7, 1, { dl: .12, gap: .2, d: .7 }); p.struck('log', 330, 1.1, { dl: 1, d: .9 }); p.struck('log', 520, .7, { dl: 1.08 }); }, .23);
      },
      bonk({ take }) { take('coconut_bonk', .4, p => { p.struck('log', 560, 1.3, { d: 1.2, hard: 1.6 }); p.struck('wood', 1180, .5); p.struck('log', 840, .5, { dl: .07 }); p.struck('flesh', 120, .5); p.room('box', .5); }, .48); },
      // in two: the halves rock on the floor, the milk runs out
      crack({ take, dip }) {
        take('coconut_crack', 1, p => {
          p.crack(1.4, 2200); p.noise('bandpass', 1500, 600, .07, 1.3, { grain: 2500 }); p.struck('log', 300, 1.2); p.drop(56, .9, .25); p.room('box', .3);
          p.noise('lowpass', 2400, 500, .3, .5, { dl: .05, q: 3 }); p.drops('log', 620, 8, .7, { dl: .26, gap: .13, d: .6 });
        }, 1.3);
        dip(.5, .3);
      },
    },
    limits: { loud: .74, reach: 20, extra: 1.8 },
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
    // bok, baGAAAWK: rubber, and all its air goes out through the beak
    sound({ take }) {
      take('chicken', .6, p => {
        p.crack(1.2, 1800); p.blast(1500, .07, 1.3); p.struck('rubber', 150, 1.2, { d: .5 }); p.say('oa', [520, 760], .065, .9, { size: 1.5, rough: .2 });
        p.say('aaeeu', [820, 1380, 1290, 1050, 560], .4, .8, { dl: .14, size: 1.45, rough: .45, breath: .15 });
      }, 1, { wild: .06 });
    },
    sounds: {
      // it breathes in again, twice, and is offended
      reload({ take }) {
        take('chicken_reload', 1.3, p => { for (const t of [0, .42]) { p.say('ui', [620, 900], .3, .5, { dl: t, size: 1.5, breath: 1.2 }); p.struck('rubber', 190, .5, { dl: t, rub: .2 }); } p.say('oa', [560, 840, 600], .12, 1, { dl: .95, size: 1.45, rough: .4 }); p.struck('flesh', 200, .5, { dl: .95 }); }, .085);
      },
      hit({ say }) { say('oe', [900, 700], .07, .075, { size: 1.5, rough: .3 }); },
      squeak({ take }) { take('chicken_squeak', .3, p => { p.struck('rubber', 170, .6); p.say('iy', [1000, 1750, 1650], .09, 1, { size: 1.7 }); p.say('ue', [1500, 760], .12, .8, { dl: .1, size: 1.6, breath: .4 }); }, .14, { wild: .06 }); },
    },
    limits: { lim: [.09, 5], loud: .31, extra: 3.9, feel: 'blunt' },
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
            for (const q of k.G.targets()) {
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
    // shwing ing ing ing: a cutter that spins
    sound({ take }) {
      take('pizza', .42, p => {
        p.tone('sine', 420, 190, .05, 1.1); p.noise('highpass', 7000, 4200, .03, 1.5); p.air(4300, .1, .6, { edge: 1, at: .3 });
        for (const [f, v] of [[2090, .5], [3270, .5], [4910, .3]]) p.tone('sine', f, f * .97, .34, v, { dl: .01, stay: .2, flut: [21, .92] });
        p.noise('bandpass', 5200, 3800, .3, .5, { q: 3, flut: [21, 1] });
      }, 1);
    },
    sounds: {
      // the dough goes up, comes down, and the wheel gets a spin
      reload({ take }) {
        take('pizza_reload', 1.2, p => { for (const [t, f] of [[0, 190], [.3, 150], [.58, 190]]) { p.struck('flesh', f, 1, { dl: t, d: 1.3 }); p.noise('bandpass', 1300, 500, .05, .8, { dl: t }); } p.struck('steel', 1900, .6, { dl: .82, d: .4 }); p.ticks(7, .035, 3600, .7, { dl: .82 }); }, .15);
      },
      hit({ struck }) { struck('steel', 2300, .18, { d: .12 }); },
      cut({ take }) { take('pizza_cut', .35, p => { p.noise('highpass', 6200, 2400, .05, 1); p.struck('steel', 1750, .8, { d: .25, hard: 2 }); p.noise('lowpass', 1500, 400, .13, .9, { dl: .03, q: 5 }); p.struck('flesh', 190, .7, { dl: .02 }); }, .25); },
      // it eats into the wall
      saw({ take }) { take('pizza_saw', .36, p => { p.tone('sawtooth', 124, 108, .32, .7, { a: .02, stay: .5, fm: [2.7, .8, .8] }); p.noise('bandpass', 3800, 3000, .32, 1, { a: .02, stay: .5, grain: 3500, flut: [41, .7] }); p.struck('steel', 2400, .3, { rub: .28, d: .1 }); }, .17); },
    },
    limits: { loud: .28, lim: [.07, 5], extra: 3.6, feel: 'blade' },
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
    // fwop op op: wet, heavy and not at all straight
    sound({ take }) {
      take('fish', .3, p => { p.air(480, .24, .6, { at: .4 }); [[0, 225], [.075, 180], [.16, 145]].forEach(([t, f], i) => { p.struck('flesh', f, 1, { dl: t, d: .9 }); p.noise('lowpass', 2800 - i * 400, 600, .045, 1.6, { dl: t, q: 7 }); }); }, 1, { takes: 4, wild: .06 });
    },
    sounds: {
      slap({ take }) {
        take('fish_slap', .5, p => {
          p.noise('highpass', 1900, 900, .025, 1.5, { a: .0005 }); p.noise('lowpass', 4200, 300, .15, 1.5, { q: 1.5 }); p.struck('flesh', 165, 1.2, { d: 1.5, hard: 2 }); p.struck('skin', 230, .6, { d: .4 });
          for (let i = 0; i < 6; i++) p.tone('sine', p.rr(500, 900), p.rr(1100, 2000), .035, .25, { dl: p.rr(.07, .32), stay: .3 });
        }, .58, { takes: 4, wild: .06 });
      },
    },
    limits: { loud: .46, lim: [.08, 4], extra: 1.2, feel: 'wet' },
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
    // hup, hnnnngh: somebody can hardly lift it
    sound({ take }) {
      take('hammer', .66, p => { p.struck('log', 190, .8); p.say('a', [130, 100], .07, .9, { rough: .5, breath: 1.2, size: .8 }); p.say('nyiia', [112, 128, 176, 214, 120], .42, 1.3, { dl: .19, rough: .6, breath: .3, size: .9 }); p.air(300, .45, .4, { dl: .1, at: .8 }); }, 1);
    },
    sounds: {
      // bam. Order, order
      slam({ take, tail, dip }) {
        take('hammer_slam', 1.2, p => {
          p.crack(1.2, 1600); p.struck('log', 118, 1.5, { d: 1.6, hard: 2 }); p.struck('wood', 330, 1.1, { d: 2 }); p.drop(37, 1, .6, { dirt: 6 }); p.blast(2400, .35, .8, { dirt: 4 }); p.drops('stone', 480, 6, .4, { dl: .1, gap: .06 });
          for (const t of [.36, .54]) { p.struck('log', 290, .9, { dl: t, hard: 2 }); p.struck('wood', 640, .6, { dl: t }); }
          p.room('hall', .25);
        }, 1.3);
        tail(.5); dip(.25, .6);
      },
      whiff({ take }) { take('hammer_whiff', .4, p => { p.struck('log', 235, 1.3, { hard: 2, d: 1.5 }); p.struck('wood', 560, 1); p.noise('lowpass', 2400, 500, .05, .7); p.room('box', .3); }, .77); },
    },
    limits: { loud: .44, prio: 1.5, reach: 20, extra: 2.2, feel: 'heavy' },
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
    // wow wow wow: a big flat thing that bends in the air
    sound({ take }) {
      take('pan', .36, p => { p.air(1100, .27, .6, { at: .55 }); for (const [f, v] of [[349, .6], [698, .45], [1130, .25]]) p.tone('sine', f, f * 1.15, .3, v, { a: .03, stay: .5, flut: [13, .97] }); p.struck('tin', 1400, .15, { d: .5 }); }, 1);
    },
    sounds: {
      bong({ take, dip }) {
        take('pan_bong', 1.1, p => {
          p.crack(1, 3200); p.struck('tin', 262, 1.2, { d: 3.5, hard: 1.5 }); p.struck('tin', 571, .8, { d: 3 }); p.struck('bell', 393, .9, { d: .35 }); p.drop(74, .6, .13); p.struck('flesh', 130, .6);
          p.tone('sine', 264, 262, .8, .35, { flut: [7, .6] });
        }, .44, { rv: .25 });
        dip(.55, .3);
      },
    },
    limits: { loud: .31, lim: [.09, 4], extra: 1.5 },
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
    // fwip, and something in it says eek
    sound({ take }) {
      take('bat', .26, p => { p.air(1350, .14, 1, { at: .7, q: 2 }); for (const [t, f] of [[.09, 5200], [.15, 6100]]) p.tone('sine', f, f * .76, .045, .7, { dl: t, stay: .3, fm: [.5, .12] }); }, 1, { takes: 4 });
    },
    sounds: {
      // hands twist on the grip
      charge({ take }) { take('bat_charge', .6, p => { for (const [t, f] of [[0, 150], [.2, 190], [.38, 240]]) p.struck('rubber', f, .8, { dl: t, rub: .12, d: .4 }); p.air(500, .55, .5, { at: .95 }); p.tone('sine', 5600, 4700, .04, .1, { dl: .3, fm: [.5, .12] }); }, .074); },
      crack({ take }) { take('bat_crack', .7, p => { p.crack(1.3, 2600); p.struck('wood', 820, 1.4, { d: 2.4, hard: 2 }); p.struck('log', 360, .8, { d: .8 }); p.struck('flesh', 110, .5); p.room('hall', .16); }, .38); },
      // out of the park, and everybody saw it
      homer({ take, tail, dip }) {
        take('bat_homer', 1.3, p => {
          p.crack(1.5, 2200); p.struck('wood', 760, 1.5, { d: 2.6, hard: 2 }); p.struck('log', 300, 1.1); p.drop(60, .9, .25); p.room('hall', .2);
          for (const f of [196, 233, 294, 370]) p.say('oaao', [f * .9, f * 1.15, f], .85, .16, { dl: .2 + p.rr(0, .08), breath: .9, size: p.rr(.9, 1.15) });
        }, 1.3);
        tail(.5); dip(.35, .5);
      },
    },
    limits: { loud: .3, lim: [.08, 4], prio: 1.2, extra: 2.1 },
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
          for (const q of k.G.targets()) {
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
    // zzzip down, hummm, zip up, tock
    sound({ take }) {
      take('yoyo', 1.1, p => {
        p.pluck(147, .3, .7, { soft: .3 }); p.struck('plastic', 420, .6); p.tone('sawtooth', 170, 720, .17, .4, { a: .01, stay: .6, lp: 2600 }); p.noise('bandpass', 1500, 4800, .17, .9, { a: .02, stay: .6, q: 2.5, grain: 6000 });
        p.tone('triangle', 392, 370, .46, .5, { dl: .19, a: .03, stay: .7, flut: [23, .8] }); p.tone('triangle', 588, 555, .46, .25, { dl: .19, a: .03, stay: .7, flut: [23, .8] });
        p.tone('sawtooth', 240, 1150, .22, .4, { dl: .68, a: .02, stay: .7, lp: 3000 }); p.noise('bandpass', 1800, 6000, .22, .9, { dl: .68, a: .04, stay: .7, q: 2.5, grain: 6000 });
        p.struck('plastic', 270, 1.3, { dl: .92, d: 1.5 }); p.struck('flesh', 240, 1, { dl: .92 });
      }, 1);
    },
    sounds: { tok({ take }) { take('yoyo_tok', .3, p => { p.struck('plastic', 1150, 1.3, { d: 2.5, hard: 2 }); p.pluck(220, .22, .9, { soft: .2, bend: .3 }); p.struck('flesh', 170, .5); }, .45); } },
    limits: { loud: .33, lim: [.1, 4], extra: 3.9 },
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
    // tss, hup: a boxer breathes out with every punch
    sound({ take, streak }) {
      if (streak(.5) % 2) take('gloves_hup', .16, p => { p.noise('bandpass', 1500, 1100, .03, .6); p.say('ao', [230, 165], .085, 1, { breath: 1.6, rough: .3 }); p.air(900, .12, .5); }, 1, { takes: 4 });
      else take('gloves_tss', .16, p => { p.noise('highpass', 6400, 4800, .09, 1, { a: .004, stay: .3 }); p.noise('bandpass', 3200, 2400, .05, .9, { a: .002 }); p.air(1400, .11, .5); }, 1, { takes: 4 });
    },
    sounds: {
      // leather: a small flat one, and the one he waited for
      jab({ take }) { take('gloves_jab', .2, p => { p.noise('bandpass', 2400, 1000, .025, 1.2, { a: .0005 }); p.struck('flesh', 290, 1, { hard: 2 }); p.struck('skin', 240, .7, { d: .25 }); }, 1.3, { takes: 4 }); },
      cross({ take, dip }) { take('gloves_cross', .6, p => { p.crack(1.5, 1400); p.noise('bandpass', 1500, 420, .1, 2.4, { a: .0008, q: .7 }); p.struck('flesh', 175, 1.3, { d: 2, hard: 2 }); p.struck('skin', 92, .5, { d: .5 }); p.room('box', .45); p.struck('bell', 1320, .22, { dl: .05, d: .2 }); }, .85); dip(.6, .2); },
    },
    limits: { loud: .28, lim: [.06, 5], extra: 1.9 },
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
  for (const q of G.targets()) {
    if (!q.alive || q.id === p.id) continue;
    const l = Math.hypot(q.p.x - at.x, q.p.z - at.z), y = q.p.y - at.y, r = max(0, l - .6 * q.scale);
    if (r > 4 || y < -1.5 || y > (l < 1.7 ? 3 : 1.3)) continue;
    k.centre(q, c).sub(top); const far = c.length(); if (k.rayWorld(top, c.divideScalar(far || 1), far).t < far - 1.2) continue;
    const f = 1 - ramp(r, .9, 4); c.set(q.p.x - p.p.x, 0, q.p.z - p.p.z).normalize().y = 1.5;
    k.hurt(q, 28 + 34 * f, p.id, 'hammer', c.normalize(), { knock: 17 + 12 * f });
  }
  for (const v of G.vehicles?.list || []) if (v.p && !v.dead && v.p.distanceTo(at) < 4 + (v.r || 1.4)) k.hurtVehicle(v, 62, p.id, 'hammer');
}
