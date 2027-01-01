// Pack a: kitchen and school things that shoot. What every field means is in README.md
import { kit as k } from './kit.js';
import { bump, ease, ramp, hinge, grow } from './kit.js';
const { sin, cos, abs, PI, max } = Math;

// crumbs of colour where a bullet ended
const bits = (at, n, cols, s = .09) => k.burst(k.cube, at, n, 3, 5, i => ({ c: cols[i % cols.length], s: k.rr(s * .6, s * 1.3), life: k.rr(.3, .6) }));
// bullets that go where you point, give or take. o: dmg, head, far, spread, knock, c, w and what flies off where they end
const shots = (p, o, d, seed, mine, x, q) => {
  const f = k.rng(seed), dir = k.V();
  k.rounds(p, mine, x, () => {
    k.scatter(d, q.spread * (mine ? k.tight(p) : 1), f, dir);
    const at = k.bullet(p, o, dir, { ...q, mine });
    if (q.cols && Math.random() < (q.often ?? 1)) bits(at, q.bits || 3, q.cols);
  });
  if (mine) k.spill(p, p.w, d, q.knock || 3);
};

export default {
  // an assault rifle. The cob pops, the bucket on top empties
  rifle: {
    cd: .1, clip: 30, rel: 1.35, kick: 4, shake: .07, punch: .09, range: 48, hit: 17, shells: [1, '#fff3c4'],
    fire(p, o, d, s, mine, x) { shots(p, o, d, s, mine, x, { dmg: 11, head: 1.5, far: [32, .012], spread: .016, c: '#fff3c4', w: .8, cols: ['#fff3c4', '#ffce2e'] }); },
    look: {
      s: .35, p: [.48, -.44, -.78], m: [.12, 1.55], fl: 1,
      // shake the bucket until it is full again
      load(t, v) { const b = bump(t); v.o.rz -= .5 * b; v.o.rx -= .22 * b; v.o.x -= .08 * b; v.o.y += abs(sin(t * PI * 9)) * .06 * bump(t, .25, .85); const g = bump(t, .1, .95); v.lh.x -= .1 * g; v.lh.y += .32 * g; v.lh.z += .06 * g; },
      inspect(v, q, e) { v.o.x -= .2 * e; v.o.y += .1 * e; v.o.ry += 1.1 * e; v.o.rx -= .2 * e; v.o.y += .05 * abs(sin(q * 22)) * e; v.lh.y -= .5 * e; },
    },
    hold: { p: [-.34, .95, .26], s: .74, k: .6 },
    move(b, m) {
      const full = m.k >= 0 ? max(.15, ramp(m.k, .3, .85)) : 1;
      grow(b.pop, full * (1 + .16 * bump(m.act, 0, .12)), 0, .86, -.2);
      b.pop.position.y += .12 * bump(m.act, 0, .14) + (m.k >= 0 ? .1 * abs(sin(m.k * 40)) * bump(m.k, .3, .9) : 0);
    },
    // pop corn, no two kernels alike
    sound({ tone, noise, thump, rr }) {
      const f = rr(.78, 1.3);
      tone('sine', 360 * f, 1250 * f, .05, .95, { a: .001 }); noise('bandpass', 1900 * f, 1500, .025, 1, { q: 4, a: .0006 }); thump(82, .85, .07);
      tone('triangle', 2450 * rr(.9, 1.1), 2300, .05, .12, { dl: .03, own: 1 });
    },
    sounds: {
      // shaken in the tin
      reload({ noise, bell, rr }) { for (let i = 0; i < 7; i++) noise('bandpass', rr(3000, 4600), 2600, .05, .5, { q: 1.5, a: .012, dl: i * .09 }); for (const t of [.1, .36, .6]) bell(430, [1, 1.9], .05, .4, { dl: t }); },
      hit({ tone }) { tone('sine', 420, 1100, .04, .4); },
    },
    limits: { lim: [.06, 5], loud: .75, extra: 1 },
    duel: 0, bot: { long: 1 }, puff: { c: '#fff3c4', d: '#ffce2e', v: 26, n: 2, s: .16, g: 14, heat: 0, life: .4, wide: 2 },
  },

  // three at once, one after the other
  burst: {
    cd: .36, burst: [3, .065], clip: 24, rel: 1.3, kick: 5, shake: .08, punch: .12, range: 60, hit: 20, zoom: { fov: 1.6, spread: .3, move: .75 },
    fire(p, o, d, s, mine, x) { shots(p, o, d, s, mine, x, { dmg: 13, head: 1.5, far: [45, .01], spread: .007, c: '#ffd75e', w: .8, cols: ['#f0c690', '#35294f'] }); },
    look: {
      s: .35, p: [.46, -.45, -.78], m: [.2, 1.5], fl: .9,
      // a new note pad from below
      load(t, v) { v.o.rz += .45 * bump(t); v.o.rx -= .25 * bump(t); v.lh.y -= .75 * bump(t, .05, .6); v.o.y += .06 * bump(t, .55, .68); },
      inspect(v, q, e) { v.o.x -= .22 * e; v.o.y += .12 * e; v.o.ry += .9 * e; v.o.rz += q * PI * 2; v.lh.y -= .55 * e; },
    },
    hold: { p: [-.34, .95, .22], s: .76, k: .7 },
    move(b, m) {
      // each pencil takes its turn, and after a reload they come back sharp
      if (m.act < (b.was ?? 9)) b.n = ((b.n || 0) + 1) % 3;
      b.was = m.act;
      ['a', 'b', 'c'].forEach((q, i) => {
        b[q].position.z = (i == b.n ? -.34 * bump(m.act, -.05, .22) : 0) - (m.k >= 0 ? .5 * (1 - ramp(m.k, .6 + i * .1, .7 + i * .1)) * ramp(m.k, 0, .15) : 0);
      });
    },
    // tick tack tock on a wood block, each higher than the last
    sound({ noise, bell, thump, streak }) {
      const f = [1, 1.19, 1.5][streak(.16) % 3];
      bell(880 * f, [1, 1.52, 2.74], .06, .85); noise('bandpass', 5200, 1900, .05, .8, { q: 2.5, a: .0006 }); thump(97, 1.4, .06);
    },
    sounds: {
      reload({ noise, bell }) { noise('highpass', 2600, 5200, .16, .5, { a: .06 }); for (const [i, t] of [.3, .4, .5].entries()) bell(700 * (1 + i * .2), [1, 1.52], .05, .6, { dl: t }); },
      hit({ bell }) { bell(1320, [1, 1.52], .04, .35); },
    },
    limits: { lim: [.045, 5], loud: .45, extra: 1.3 },
    duel: 0, bot: { long: 1 }, puff: { c: '#ffe27a', d: '#35294f', v: 34, n: 1, s: .15, life: .25, cd: .11 },
  },

  // the faster you click, the faster it quacks
  pistol: {
    cd: .29, tap: .21, clip: 12, rel: .95, kick: 8, shake: .1, punch: .16, range: 36, hit: 32, stand: 'bubble',
    fire(p, o, d, s, mine, x) {
      shots(p, o, d, s, mine, x, { dmg: 20, head: 1.6, far: [24, .015], spread: .008, knock: 6, c: '#ffd21f', w: .9, cols: ['#ffd21f', '#ff8a1e'] });
      if (Math.random() < .5) k.puff(k.muzzle(p, k.V()), { v: k.V(k.rr(-1, 1), 2, k.rr(-1, 1)), s: .12, c: '#fff3a0', c2: '#ffb90a', life: .4 });
    },
    look: {
      s: .36, p: [.38, -.4, -.82], m: [.43, 1.15], fl: 1.1,
      load(t, v) { k.LOAD.flip(t); v.o.y += .1 * bump(t, .2, .7); },
      // a little dance
      inspect(v, q, e) { v.o.x -= .16 * e; v.o.y += .14 * e; v.o.ry += (.9 + sin(q * 30) * .3) * e; v.o.rz += sin(q * 30 + 1) * .25 * e; v.lh.y -= .6 * e; },
    },
    hold: { p: [-.22, 1.02, .5], s: .72, k: 1.3 },
    move(b, m) {
      const back = bump(m.act, -.03, .17), flap = m.k >= 0 ? abs(sin(m.k * 26)) * bump(m.k) : max(0, sin(m.inspect * 60));
      b.slide.position.z = -.16 * back; b.slide.scale.y = 1 - .1 * back;
      hinge(b.jaw, 'x', .55 * bump(m.act, -.02, .24) + .4 * flap, 0, .42, .66);
      b.jaw.position.z += b.slide.position.z;
    },
    // QUACK
    sound({ noise, tone, throat, crack, thump, rr }) {
      const f = rr(.92, 1.1);
      throat(330 * f, 1.5, .62, .17, 2.4); tone('sawtooth', 470 * f, 270 * f, .13, .3, { dl: .02, lp: 1900, vib: [52, 60] });
      crack(.5, 2200); thump(86, 1.7, .09); noise('bandpass', 1150, 800, .05, .6, { q: 3 });
    },
    sounds: {
      // squeezed twice, then a small quack
      reload({ tone, throat, noise }) { tone('sine', 900, 1500, .07, .3, { vib: [40, 90] }); tone('sine', 1500, 1000, .08, .3, { dl: .12, vib: [40, 90] }); noise('bandpass', 1500, 900, .04, .6, { dl: .3, q: 2 }); tone('sawtooth', 560, 380, .1, .35, { dl: .36, lp: 1900, vib: [52, 60] }); },
      hit({ tone }) { tone('sawtooth', 620, 420, .05, .25, { lp: 2200 }); },
    },
    limits: { loud: .5, extra: 2.5 },
    duel: 1, puff: { c: '#ffe98a', d: '#ffb90a', v: 20, n: 3, s: .18, life: .35 },
  },

  // salt on the right, pepper on the left
  duals: {
    cd: .125, clip: 24, rel: 1.35, kick: 6, shake: .06, punch: .1, range: 26, hit: 21, stand: 'bubble',
    fire(p, o, d, s, mine, x) { shots(p, o, d, s, mine, x, { dmg: 14, head: 1.45, far: [16, .03], spread: .024, knock: 3, c: p.side ? '#8b7fb0' : '#ffffff', cols: p.side ? ['#35294f', '#6b5a90'] : ['#ffffff', '#dfe8ff'] }); },
    look: {
      s: .32, p: [.46, -.4, -.84], m: [.1, 1.05], fl: .9,
      // shake well before use
      load(t, v) { const b = bump(t); v.o.rx -= (1.15 + .35 * sin(t * PI * 10)) * b; v.o.y += (.1 + .09 * sin(t * PI * 10)) * b; v.o.x -= .12 * b; },
      draw(v, d) { v.o.y -= d * .5; v.o.rx -= d * 2.6; v.o.x += d * .2; },
      // knock them together
      inspect(v, q, e) { const c = abs(sin(q * 19)); v.o.x -= (.17 + .1 * c) * e; v.o.y += .16 * e; v.o.rx -= .8 * e; v.o.ry += .5 * e; },
    },
    hold: { p: [-.36, .98, .5], s: .62, k: .8 },
    move(b, m) { b.cap.position.z = .09 * bump(m.act, -.02, .1) - .05 * bump(m.act, .08, .2); hinge(b.cap, 'z', 1.1 * ramp(m.act, 0, .12), 0, .1); b.cap.position.z += .09 * bump(m.act, -.02, .1); },
    // shaken left and right: fine bright salt, then coarse pepper
    sound({ noise, bell, thump, streak }) {
      const p = streak(.6) % 2;
      noise(p ? 'bandpass' : 'highpass', p ? 4300 : 6800, p ? 3400 : 5600, .045, 1.1, { a: .004, q: 1.2 }); noise(p ? 'bandpass' : 'highpass', p ? 3900 : 6400, p ? 3000 : 5200, .06, .7, { dl: .05, a: .01, q: 1.2 });
      bell(p ? 2050 : 2750, [1, 1.58], .06, .5); thump(122, 1.3, .05);
    },
    sounds: {
      reload({ noise, bell }) { for (let i = 0; i < 9; i++) noise('highpass', i % 2 ? 4200 : 6200, 5000, .045, .6, { a: .012, dl: i * .075 }); bell(2400, [1, 1.58], .08, .4, { dl: .72 }); },
      hit({ noise }) { noise('highpass', 6000, 5000, .05, .4); },
    },
    limits: { lim: [.07, 5], loud: .5, extra: 1.5 },
    duel: 1, puff: { c: '#ffffff', d: '#6b5a90', v: 24, n: 4, s: .09, g: 8, life: .4, wide: 3 },
  },

  // one grumpy ball at a time. It bounces
  handcannon: {
    cd: .58, clip: 5, rel: 1.5, kick: 22, shake: .3, punch: .6, range: 42, speed: 74, hit: 76, push: 24, stand: 'rpg',
    fire(p, o, d, s, mine) {
      k.toss('handcannon', p, o, k.scatter(d, .006 * (mine ? k.tight(p) : 1), k.rng(s), k.V()), s, mine);
      const at = k.muzzle(p, k.V());
      k.burst(k.smoke, at, 5, 1.6, 2, () => ({ s: k.rr(.14, .26), c: '#fff6e8', c2: '#9a90ae', op: .7, life: .5, v: d.clone().multiplyScalar(k.rr(2, 6)).add(k.V(k.rr(-1, 1), k.rr(0, 2), k.rr(-1, 1))) }));
      if (mine) k.kickBack(p, d, p.ground ? 4 : 8);
    },
    shots: {
      handcannon: {
        look: ['handcannon.ball', 'ball8', .8], cap: 14, push: 1,
        start(s) { s.v.copy(s.d).multiplyScalar(74); s.life = 2.2; s.r = .2; },
        step(s, dt) {
          s.v.y -= 13 * k.G.grav * dt;
          const h = k.sweep(s, dt);
          k.face(s, s.v); if (s.n) s.g.rotateX(s.t * 14);
          if ((s.tick -= dt) < 0) { s.tick = .03; k.smoke(s.g.position, { s: .12, c: '#d9d2e6', c2: '#8f8296', op: .5, life: .3 }); }
          if (h?.pl || h?.veh) { k.strike(s, h, s.n ? 34 : 45, 24, 1.69); thud(s, 1); return k.drop(s); }
          if (h?.wall) {
            if (s.mine && h.wall.raw && h.wall.kind == 'block') k.G.world?.chip?.(h.wall.raw, 40, true);
            thud(s, .6);
            if (++s.n > 3) return k.drop(s);
            k.bounce(s, h.wall.n, .62, .72);
          }
          if (s.t > s.life || s.n && s.v.lengthSq() < 30) { k.puff(s.p, { s: .3 }); k.drop(s); }
        },
      },
    },
    look: {
      s: .36, p: [.44, -.42, -.86], m: [.2, 1.25], fl: 2.2,
      // nose up, drop one in, light the fuse
      load(t, v) { const b = ease(t / .18) * (1 - ease((t - .72) / .2)); v.o.rx -= 1.05 * b; v.o.y -= .1 * b; v.o.x -= .1 * b; v.lh.y += (.75 * bump(t, .2, .75) - .2 * bump(t, .55, .75)) * b; v.lh.z += .2 * b; v.o.y -= .07 * bump(t, .5, .6); v.lh.y += .55 * bump(t, .78, 1); v.lh.z += .35 * bump(t, .78, 1); },
      inspect(v, q, e) { v.o.x -= .2 * e; v.o.y += .12 * e; v.o.ry += 1.3 * e; v.o.rx -= .15 * sin(q * 12) * e; v.lh.y -= .55 * e; },
    },
    hold: { p: [-.34, .96, .34], s: .78, k: 2.4 },
    move(b, m) {
      b.roll = (b.roll || 0) + m.dt * (22 * Math.exp(-m.act * 3) * (m.act < 2) + 3 * (m.inspect > 0));
      hinge(b.wheels, 'x', -b.roll, 0, -.08, .1);
      grow(b.fuse, m.k >= 0 ? ramp(m.k, .85, 1) : ramp(m.act, .15, .4) * (1 + .12 * sin(m.t * 31)), 0, .5, -.3);
    },
    // a whole ship in one hand: the gun, its iron and the bay
    sound({ noise, crack, thump, bell, tail, dip }) {
      crack(.7, 1500); thump(47, 1.5, .55, { stay: .15 }); noise('lowpass', 900, 80, .5, 1, { rv: .4 });
      bell(318, [1, 2.31, 3.87], .6, .75, { stay: .15 }); tail(.7); dip(.4, .35);
    },
    sounds: {
      clonk({ noise, bell, thump, rr }) { bell(330 * rr(.9, 1.1), [1, 2.31, 3.87], .2, .6); thump(75, .9, .1); noise('bandpass', 1500, 600, .04, .6); },
      // it rolls down the barrel, a match, the fuse
      reload({ noise, bell, thump }) { for (const [i, t] of [.25, .37, .46, .53].entries()) bell(250 + i * 25, [1, 2.31], .07, .5, { dl: t }); thump(62, .9, .14, { dl: .6 }); noise('highpass', 2500, 5200, .12, .5, { dl: .85, a: .02 }); noise('highpass', 5200, 5600, .45, .25, { dl: .98, a: .05 }); },
      hit({ thump }) { thump(58, .9, .14); },
    },
    limits: { loud: .95, reach: 20, extra: 4 },
    duel: 1, bot: { arc: [13, 0], long: 1 }, puff: { c: '#fff3c0', d: '#8f8296', v: 20, n: 6, s: .32, heat: 1.4, life: .5, wide: 2 },
  },

  // a sewing machine in a hurry
  smg: {
    cd: .07, clip: 38, rel: 1.15, kick: 2.6, shake: .045, punch: .05, range: 24, hit: 12,
    fire(p, o, d, s, mine, x) { shots(p, o, d, s, mine, x, { dmg: 8, head: 1.4, far: [13, .035], spread: .02, knock: 2, c: '#ff8fc0', w: .6, cols: ['#ee2f78', '#4be1ff', '#ffcb1f'], bits: 2, often: .6 }); },
    look: {
      s: .35, p: [.46, -.5, -.76], m: [.42, 1.66], fl: .7,
      // crank the wheel
      load(t, v) { const b = bump(t), q = t * PI * 7; v.o.rz -= .2 * b; v.o.ry += .3 * b; v.lh.x += .02 * b; v.lh.y += (.34 + .1 * cos(q)) * b; v.lh.z += (.36 + .1 * sin(q)) * b; v.o.y += .012 * sin(q * 2) * b; },
      inspect(v, q, e) { v.o.x -= .22 * e; v.o.y += .06 * e; v.o.ry += (.9 + .2 * sin(q * 9)) * e; v.o.rz += .1 * sin(q * 14) * e; v.lh.y -= .5 * e; },
    },
    hold: { p: [-.34, .9, .28], s: .7, k: .35 },
    move(b, m) {
      b.v = (b.v || 0) + ((m.fire ? 30 : m.k >= 0 ? 22 * bump(m.k) : m.inspect ? 7 : 0) - (b.v || 0)) * Math.min(1, m.dt * 9);
      b.q = (b.q || 0) + b.v * m.dt;
      hinge(b.wheel, 'x', b.q, 0, .56, -.42); hinge(b.spool, 'y', b.q * .6, 0, 0, -.02);
      b.needle.position.z = m.fire ? -.2 * bump(m.act, -.02, .07) : -.09 * (1 - cos(b.q)) * (b.v > 1);
    },
    // needle down, needle up, and a treadle that never rests
    sound({ noise, tone, thump, whirr, rr }) {
      const f = rr(.95, 1.06);
      whirr({ f: 47, v: .14, parts: [['square', 1, 1], ['triangle', 9.1, .6]], lp: 900, hold: .16, down: .35 });
      noise('bandpass', 3900 * f, 3300, .018, 1.6, { q: 5, a: .0006 }); noise('bandpass', 1900 * f, 1500, .02, 1.3, { q: 5, dl: .034 });
      tone('square', 1240 * f, 1130, .022, .26, { a: .001 }); thump(112, 1.2, .04);
    },
    sounds: {
      reload({ ticks, tone }) { ticks(14, .045, 2300, .5, { q: 6 }); tone('square', 47, 70, .6, .16, { lp: 700 }); },
      hit({ noise }) { noise('bandpass', 3700, 3000, .016, .5, { q: 5 }); },
    },
    limits: { lim: [.05, 5], loud: .3, extra: 11 },
    duel: 2, puff: { c: '#ff8fc0', d: '#4be1ff', v: 32, n: 1, s: .1, life: .22 },
  },

  // full speed, no lid
  smgs: {
    cd: .052, clip: 64, rel: 1.6, kick: 2.3, shake: .05, punch: .05, range: 16, hit: 8.4, spin: .35, stand: 'bubble',
    fire(p, o, d, s, mine, x) { shots(p, o, d, s, mine, x, { dmg: 6, head: 1.3, far: [9, .045], spread: .042, knock: 2, c: '#ffd0e4', w: .6, cols: ['#ffd0e4', '#ff8fb4', '#fff6e6'], bits: 2, often: .5 }); },
    look: {
      s: .31, p: [.48, -.42, -.84], m: [.06, 1.5], fl: .6,
      // back into the bowl
      load(t, v) { v.o.rx += 1.05 * bump(t, 0, .75); v.o.y -= .2 * bump(t, 0, .75); v.o.x += (.05 * sin(t * 44)) * bump(t, .1, .65); v.o.y += .02 * sin(t * 50) * bump(t, .1, .65); v.o.rx -= .5 * bump(t, .7, 1); },
      draw(v, d) { v.o.y -= d * .6; v.o.rx += d * 1.3; v.o.ry += d * .8; },
      inspect(v, q, e) { v.o.x -= .12 * e; v.o.y += .14 * e; v.o.ry += .75 * e; v.o.rx -= .35 * e; v.o.rz += .12 * sin(q * 20) * e; },
      // they pull at the wrists
      pose(v) { if (v.fire) { v.o.x += sin(v.t * 71) * .005; v.o.rz += sin(v.t * 53) * .018; } },
    },
    hold: { p: [-.38, .94, .46], s: .64, k: .25 },
    move(b, m) {
      b.v = (b.v || 0) + ((m.fire ? 36 : m.k >= 0 ? 26 * bump(m.k, 0, .8) : m.inspect ? 12 : 0) - (b.v || 0)) * Math.min(1, m.dt * 7);
      b.q = (b.q || 0) + b.v * m.dt;
      hinge(b.a, 'z', b.q, .12, .06); hinge(b.b, 'z', -b.q, -.12, .06);
    },
    // the mixer on full, and dough that slaps the bowl
    sound({ noise, tone, whirr, thump, rr }) {
      const f = rr(.94, 1.08);
      whirr({ f: 294, v: .26, parts: [['sawtooth', 1, 1], ['sawtooth', 1.51, .7], ['sine', 7.02, .2]], lp: 3000, hold: .13, down: .8, up: .14 });
      noise('lowpass', 1000 * f, 330, .045, .5, { q: 13 }); tone('sine', 330 * f, 120, .05, .6); thump(118, 1.2, .04);
    },
    sounds: {
      // round and round the steel bowl
      reload({ tone, bell, rr }) { tone('sawtooth', 200, 330, .7, .2, { lp: 2400, a: .1, vib: [9, 22] }); for (let i = 0; i < 8; i++) bell(rr(1150, 1350), [1, 2.2], .05, .28, { dl: .08 + i * .08 }); },
      hit({ noise }) { noise('lowpass', 1200, 350, .05, .4, { q: 12 }); },
    },
    limits: { lim: [.045, 5], loud: .25, extra: 13 },
    duel: 2, puff: { c: '#ffe3ef', d: '#ff8fb4', v: 20, n: 2, s: .13, g: 8, life: .35, wide: 2 },
  },
};
function thud(s, v) {
  k.sound('handcannon_clonk', s.p, { vol: v });
  k.burst(k.spark, s.p, 6, 8, 7, () => ({ s: .9, c: '#ffcb1f' }));
  k.puff(s.p, { s: .32, c: '#fff6e6', c2: '#c9b199', life: .22 });
}
