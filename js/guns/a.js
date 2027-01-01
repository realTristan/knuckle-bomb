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
    // pop corn: a kernel bursts, the lid of the pot answers, no two alike
    sound({ take }) {
      take('rifle', .16, p => { const f = p.rr(.75, 1.35); p.tone('sine', 330 * f, 1350 * f, .04, 1, { a: .0008, sw: .03 }); p.noise('bandpass', 1500 * f, 2600, .03, 1, { q: 1.4, a: .0005 }); p.struck('tin', 560 * f, .5, { d: .5 }); p.drop(92, .6, .06, { from: 2 }); }, 1, { takes: 6, wild: .08 });
    },
    sounds: {
      // shaken in the tin, a few go off early
      reload({ take }) { take('rifle_reload', .9, p => { for (let i = 0; i < 6; i++) p.noise('bandpass', 2600, 1900, .08, .9, { q: .9, a: .025, dl: i * .1, grain: 1600 }); for (const t of [.12, .31, .5]) p.struck('tin', 430, .7, { dl: t }); for (const t of [.2, .44, .62, .66]) p.tone('sine', p.rr(380, 600), 1500, .035, .9, { dl: t, sw: .03 }); }, .12); },
      hit({ take }) { take('rifle_hit', .1, p => { p.tone('sine', 420, 1300, .04, 1); p.noise('bandpass', 2400, 1800, .03, .5, { grain: 5000 }); }, .25); },
    },
    limits: { lim: [.06, 5], loud: .58, extra: 1.4 },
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
    sound({ take, streak }) {
      const i = streak(.16) % 3;
      take('burst' + i, .2, p => { const f = [1, 1.19, 1.5][i]; p.struck('wood', 800 * f, 1, { d: 1.6, hard: 2 }); p.struck('log', 400 * f, .5, { d: .6 }); p.noise('bandpass', 5200, 1900, .035, .5, { q: 1.5, a: .0006 }); p.drop(90, .5, .05, { from: 1 }); p.room('box', .25); });
    },
    sounds: {
      // sharpened, then three go into the rack
      reload({ take }) { take('burst_reload', .8, p => { for (const t of [0, .11]) p.noise('bandpass', 2600, 3800, .1, .8, { dl: t, a: .03, q: 1, grain: 2600 }); [.3, .41, .52].forEach((t, i) => p.struck('wood', 640 * (1 + i * .2), 1, { dl: t, d: 1.4 })); p.part('click', .6, { dl: .6 }); }, .088); },
      hit({ take }) { take('burst_hit', .1, p => p.struck('wood', 1320, 1, { hard: 2 }), .13); },
    },
    limits: { lim: [.045, 5], loud: .36, extra: 1.6 },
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
    sound({ take }) {
      take('pistol', .32, p => { const f = p.rr(.92, 1.1); p.crack(.5, 2200); p.say('nean', [290 * f, 430 * f, 360 * f, 215 * f], .2, 1.2, { rough: .55, breath: .12, size: 1.1 }); p.struck('plastic', 520, .6); p.drop(84, .6, .08); p.room('box', .3); }, 1, { takes: 5 });
    },
    sounds: {
      // squeezed twice, then a small quack
      reload({ take }) { take('pistol_reload', .8, p => { p.tone('sine', 900, 1700, .09, .6, { vib: [40, 90], stay: .3 }); p.tone('sine', 1700, 950, .1, .6, { dl: .13, vib: [40, 90], stay: .3 }); p.part('slide', .9, { dl: .28, size: .7 }); p.say('nen', [520, 600, 420], .11, .9, { dl: .44, rough: .5, size: 1.4 }); }, .067); },
      hit({ take }) { take('pistol_hit', .12, p => p.say('ne', [620, 420], .07, 1, { rough: .5, size: 1.3 }), .094); },
      ko({ take }) { take('pistol_ko', .5, p => p.say('neaen', [460, 380, 300, 150], .38, 1, { rough: .6, breath: .2 }), .14, { dl: .06 }); },
    },
    limits: { loud: .31, extra: 3.8 },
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
    sound({ take, streak }) {
      const i = streak(.6) % 2;
      take('duals' + i, .15, p => { p.noise(i ? 'bandpass' : 'highpass', i ? 3100 : 7200, i ? 2300 : 6200, .05, 1.2, { a: .006, grain: i ? 2600 : 0 }); p.noise(i ? 'bandpass' : 'highpass', i ? 2700 : 6600, i ? 2000 : 5600, .05, .8, { dl: .055, a: .012, grain: i ? 2000 : 0 }); p.struck('china', i ? 1250 : 1900, .9, { d: .9 }); p.drop(125, .3, .04, { from: 1 }); }, 1, { takes: 4, wild: .05 });
    },
    sounds: {
      // the caps come off, filled up, and a tap on the table each
      reload({ take }) { take('duals_reload', 1, p => { p.struck('china', 1500, .7); p.struck('china', 1900, .7, { dl: .07 }); p.noise('highpass', 5200, 6600, .4, .7, { dl: .15, a: .08, stay: .4, grain: 7000 }); for (const [t, f] of [[.6, 1200], [.7, 1600]]) { p.struck('china', f, 1, { dl: t }); p.struck('wood', 300, .8, { dl: t }); } }, .11); },
      hit({ take }) { take('duals_hit', .1, p => p.noise('highpass', 5600, 4800, .07, 1, { grain: 4000 }), .68); },
    },
    limits: { lim: [.07, 5], loud: .34, extra: 2.3 },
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
    sound({ take, tail, dip }) {
      take('handcannon', 1.3, p => { p.blast(2200, .22, 1.1, { dirt: 6 }); p.drop(43, 1.2, .34, { dirt: 7 }); p.struck('steel', 390, 1, { d: .9 }); });
      tail(.25); dip(.4, .35);
    },
    sounds: {
      clonk({ take }) { take('handcannon_clonk', .5, p => { p.struck('steel', 330, 1, { d: .4 }); p.struck('stone', 260, 1); p.drop(75, .6, .1); }, .34, { wild: .1 }); },
      // it rolls down the barrel, a match, the fuse
      reload({ take }) { take('handcannon_reload', 1.5, p => { p.struck('steel', 210, .6, { rub: .3, d: .4, dl: .1 }); for (const [i, t] of [.14, .28, .39, .47].entries()) p.struck('steel', 250 + i * 25, .5, { dl: t, d: .2 }); p.struck('log', 95, 1.3, { dl: .55 }); p.noise('bandpass', 2600, 4200, .1, .7, { dl: .84, a: .01, grain: 6000 }); p.noise('highpass', 5200, 4600, .45, .5, { dl: .95, a: .03, stay: .5, grain: 2500 }); }, .21); },
      hit({ take }) { take('handcannon_hit', .4, p => p.struck('steel', 300, 1, { d: .3 }), .18); },
    },
    limits: { loud: .89, reach: 20, extra: 4.2, feel: 'heavy' },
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
    sound({ take }) {
      take('smg', .1, p => { p.struck('steel', 1750, 1, { d: .05, hard: 3 }); p.noise('bandpass', 4300, 3600, .014, 1.3, { q: 2, a: .0005 }); p.struck('wood', 620, .8, { dl: .034 }); p.noise('bandpass', 2600, 2000, .014, .8, { q: 2, dl: .034, a: .0005 }); p.drop(115, .35, .04, { from: 1 }); }, 1, { takes: 5 });
    },
    sounds: {
      // thread pulled through, the wheel turned by hand, foot down
      reload({ take }) { take('smg_reload', .9, p => { p.noise('bandpass', 2600, 4200, .16, .4, { a: .05, q: 3 }); for (let i = 0; i < 10; i++) p.struck(i % 2 ? 'wood' : 'steel', i % 2 ? 640 : 1750, .7, { dl: .18 + i * .05 * .97 ** i, d: i % 2 ? 1 : .05 }); p.part('clack', 1, { dl: .68 }); }, .12); },
      hit({ take }) { take('smg_hit', .06, p => { p.struck('steel', 2400, 1, { d: .04, hard: 3 }); p.noise('bandpass', 3700, 3000, .016, .8, { q: 2 }); }, .46); },
    },
    limits: { lim: [.05, 5], loud: .35, extra: 9.3, feel: 'blade' },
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
    sound({ take, whirr }) {
      whirr({ f: 740, v: .24, parts: [['triangle', 1, 1], ['triangle', 1.51, .8], ['sine', 3.02, .3]], lp: 2400, hold: .13, down: .8, up: .14 });
      take('smgs', .12, p => { p.noise('lowpass', 1300, 330, .06, 1, { q: 7 }); p.struck('flesh', 210, 1, { d: .7 }); if (p.rr(0, 1) < .5) p.struck('steel', 1150, .35, { d: .1, dl: .02 }); }, .8, { takes: 6, wild: .1 });
    },
    sounds: {
      // round and round the steel bowl
      reload({ take }) { take('smgs_reload', 1, p => { for (let i = 0; i < 9; i++) p.struck('steel', p.rr(1050, 1250), .5, { dl: i * .075, d: .18 }); p.struck('steel', 620, .6, { rub: .6, d: .2 }); p.tone('sawtooth', 160, 330, .4, .4, { dl: .5, lp: 2400, a: .1, stay: .4, vib: [11, 20] }); }, .13); },
      hit({ take }) { take('smgs_hit', .1, p => p.noise('lowpass', 1300, 350, .07, 1, { q: 8 }), .13); },
    },
    limits: { lim: [.045, 5], loud: .17, extra: 13, feel: 'wet' },
    duel: 2, puff: { c: '#ffe3ef', d: '#ff8fb4', v: 20, n: 2, s: .13, g: 8, life: .35, wide: 2 },
  },
};
function thud(s, v) {
  k.sound('handcannon_clonk', s.p, { vol: v });
  k.burst(k.spark, s.p, 6, 8, 7, () => ({ s: .9, c: '#ffcb1f' }));
  k.puff(s.p, { s: .32, c: '#fff6e6', c2: '#c9b199', life: .22 });
}
