// Pack a: kitchen and school things that shoot. What every field means is in README.md
// Loaded by guns/index.ts into MORE. The triggers call fire() on every screen (mine = this page simulates the shooter),
// the view model and other players' hands use look, hold and move, the audio uses sound and sounds.
// Careful: damage, pushes and status only where mine is true; chance only from k.rng(seed), or screens disagree. State of a
// pack that outlives a shot has to be dropped in its clear() (new round, new match). A new weapon also needs its line in
// the .names.ts, its models and, for its numbers, an honest hit (the network guard refuses more).
import { kit as k } from './kit.ts';
import { bump, ease, ramp, hinge, grow } from './kit.ts';
const { sin, cos, abs, PI, max } = Math;

// crumbs of colour where a bullet ended
const bits = (at, n, cols, s = 0.09) =>
  k.burst(k.cube, at, n, 3, 5, (i) => ({ c: cols[i % cols.length], s: k.rr(s * 0.6, s * 1.3), life: k.rr(0.3, 0.6) }));
// bullets that go where you point, give or take. o: dmg, head, far, spread, knock, c, w and what flies off where they end
const shots = (p, o, d, seed, mine, x, q) => {
  const f = k.rng(seed),
    dir = k.V();
  k.rounds(p, mine, x, () => {
    k.scatter(d, q.spread * (mine ? k.tight(p) : 1), f, dir);
    const at = k.bullet(p, o, dir, { ...q, mine });
    if (q.cols && Math.random() < (q.often ?? 1)) {
      bits(at, q.bits || 3, q.cols);
    }
  });
  if (mine) {
    k.spill(p, p.w, d, q.knock || 3);
  }
};

export default {
  // an assault rifle. The cob pops, the bucket on top empties
  rifle: {
    cd: 0.1,
    clip: 30,
    rel: 1.35,
    kick: 4,
    shake: 0.07,
    punch: 0.09,
    range: 48,
    hit: 17,
    shells: [1, '#fff3c4'],
    fire(p, o, d, s, mine, x) {
      shots(p, o, d, s, mine, x, {
        dmg: 11,
        head: 1.5,
        far: [32, 0.012],
        spread: 0.016,
        c: '#fff3c4',
        w: 0.8,
        cols: ['#fff3c4', '#ffce2e'],
      });
    },
    look: {
      s: 0.35,
      p: [0.48, -0.44, -0.78],
      m: [0.12, 1.55],
      fl: 1,
      // shake the bucket until it is full again
      load(t, v) {
        const b = bump(t);
        v.o.rz -= 0.5 * b;
        v.o.rx -= 0.22 * b;
        v.o.x -= 0.08 * b;
        v.o.y += abs(sin(t * PI * 9)) * 0.06 * bump(t, 0.25, 0.85);
        const g = bump(t, 0.1, 0.95);
        v.lh.x -= 0.1 * g;
        v.lh.y += 0.32 * g;
        v.lh.z += 0.06 * g;
      },
      inspect(v, q, e) {
        v.o.x -= 0.2 * e;
        v.o.y += 0.1 * e;
        v.o.ry += 1.1 * e;
        v.o.rx -= 0.2 * e;
        v.o.y += 0.05 * abs(sin(q * 22)) * e;
        v.lh.y -= 0.5 * e;
      },
    },
    hold: { p: [-0.34, 0.95, 0.26], s: 0.74, k: 0.6 },
    move(b, m) {
      const full = m.k >= 0 ? max(0.15, ramp(m.k, 0.3, 0.85)) : 1;
      grow(b.pop, full * (1 + 0.16 * bump(m.act, 0, 0.12)), 0, 0.86, -0.2);
      b.pop.position.y += 0.12 * bump(m.act, 0, 0.14) + (m.k >= 0 ? 0.1 * abs(sin(m.k * 40)) * bump(m.k, 0.3, 0.9) : 0);
    },
    // pop corn: a kernel bursts, the lid of the pot answers, no two alike
    sound({ take }) {
      take(
        'rifle',
        0.16,
        (p) => {
          const f = p.rr(0.75, 1.35);
          p.tone('sine', 330 * f, 1350 * f, 0.04, 1, { a: 0.0008, sw: 0.03 });
          p.noise('bandpass', 1500 * f, 2600, 0.03, 1, { q: 1.4, a: 0.0005 });
          p.struck('tin', 560 * f, 0.5, { d: 0.5 });
          p.drop(92, 0.6, 0.06, { from: 2 });
        },
        1,
        { takes: 6, wild: 0.08 },
      );
    },
    sounds: {
      // shaken in the tin, a few go off early
      reload({ take }) {
        take(
          'rifle_reload',
          0.9,
          (p) => {
            for (let i = 0; i < 6; i++) {
              p.noise('bandpass', 2600, 1900, 0.08, 0.9, { q: 0.9, a: 0.025, dl: i * 0.1, grain: 1600 });
            }
            for (const t of [0.12, 0.31, 0.5]) {
              p.struck('tin', 430, 0.7, { dl: t });
            }
            for (const t of [0.2, 0.44, 0.62, 0.66]) {
              p.tone('sine', p.rr(380, 600), 1500, 0.035, 0.9, { dl: t, sw: 0.03 });
            }
          },
          0.12,
        );
      },
      hit({ take }) {
        take(
          'rifle_hit',
          0.1,
          (p) => {
            p.tone('sine', 420, 1300, 0.04, 1);
            p.noise('bandpass', 2400, 1800, 0.03, 0.5, { grain: 5000 });
          },
          0.25,
        );
      },
    },
    limits: { lim: [0.06, 5], loud: 0.58, extra: 1.4 },
    duel: 0,
    bot: { long: 1 },
    puff: { c: '#fff3c4', d: '#ffce2e', v: 26, n: 2, s: 0.16, g: 14, heat: 0, life: 0.4, wide: 2 },
  },

  // three at once, one after the other
  burst: {
    cd: 0.36,
    burst: [3, 0.065],
    clip: 24,
    rel: 1.3,
    kick: 5,
    shake: 0.08,
    punch: 0.12,
    range: 60,
    hit: 20,
    zoom: { fov: 1.6, spread: 0.3, move: 0.75 },
    fire(p, o, d, s, mine, x) {
      shots(p, o, d, s, mine, x, {
        dmg: 13,
        head: 1.5,
        far: [45, 0.01],
        spread: 0.007,
        c: '#ffd75e',
        w: 0.8,
        cols: ['#f0c690', '#35294f'],
      });
    },
    look: {
      s: 0.35,
      p: [0.46, -0.45, -0.78],
      m: [0.2, 1.5],
      fl: 0.9,
      // a new note pad from below
      load(t, v) {
        v.o.rz += 0.45 * bump(t);
        v.o.rx -= 0.25 * bump(t);
        v.lh.y -= 0.75 * bump(t, 0.05, 0.6);
        v.o.y += 0.06 * bump(t, 0.55, 0.68);
      },
      inspect(v, q, e) {
        v.o.x -= 0.22 * e;
        v.o.y += 0.12 * e;
        v.o.ry += 0.9 * e;
        v.o.rz += q * PI * 2;
        v.lh.y -= 0.55 * e;
      },
    },
    hold: { p: [-0.34, 0.95, 0.22], s: 0.76, k: 0.7 },
    move(b, m) {
      // each pencil takes its turn, and after a reload they come back sharp
      if (m.act < (b.was ?? 9)) {
        b.n = ((b.n || 0) + 1) % 3;
      }
      b.was = m.act;
      ['a', 'b', 'c'].forEach((q, i) => {
        b[q].position.z =
          (i == b.n ? -0.34 * bump(m.act, -0.05, 0.22) : 0) -
          (m.k >= 0 ? 0.5 * (1 - ramp(m.k, 0.6 + i * 0.1, 0.7 + i * 0.1)) * ramp(m.k, 0, 0.15) : 0);
      });
    },
    // tick tack tock on a wood block, each higher than the last
    sound({ take, streak }) {
      const i = streak(0.16) % 3;
      take('burst' + i, 0.2, (p) => {
        const f = [1, 1.19, 1.5][i];
        p.struck('wood', 800 * f, 1, { d: 1.6, hard: 2 });
        p.struck('log', 400 * f, 0.5, { d: 0.6 });
        p.noise('bandpass', 5200, 1900, 0.035, 0.5, { q: 1.5, a: 0.0006 });
        p.drop(90, 0.5, 0.05, { from: 1 });
        p.room('box', 0.25);
      });
    },
    sounds: {
      // sharpened, then three go into the rack
      reload({ take }) {
        take(
          'burst_reload',
          0.8,
          (p) => {
            for (const t of [0, 0.11]) {
              p.noise('bandpass', 2600, 3800, 0.1, 0.8, { dl: t, a: 0.03, q: 1, grain: 2600 });
            }
            [0.3, 0.41, 0.52].forEach((t, i) => p.struck('wood', 640 * (1 + i * 0.2), 1, { dl: t, d: 1.4 }));
            p.part('click', 0.6, { dl: 0.6 });
          },
          0.088,
        );
      },
      hit({ take }) {
        take('burst_hit', 0.1, (p) => p.struck('wood', 1320, 1, { hard: 2 }), 0.13);
      },
    },
    limits: { lim: [0.045, 5], loud: 0.36, extra: 1.6 },
    duel: 0,
    bot: { long: 1 },
    puff: { c: '#ffe27a', d: '#35294f', v: 34, n: 1, s: 0.15, life: 0.25, cd: 0.11 },
  },

  // the faster you click, the faster it quacks
  pistol: {
    cd: 0.29,
    tap: 0.21,
    clip: 12,
    rel: 0.95,
    kick: 8,
    shake: 0.1,
    punch: 0.16,
    range: 36,
    hit: 32,
    stand: 'bubble',
    fire(p, o, d, s, mine, x) {
      shots(p, o, d, s, mine, x, {
        dmg: 20,
        head: 1.6,
        far: [24, 0.015],
        spread: 0.008,
        knock: 6,
        c: '#ffd21f',
        w: 0.9,
        cols: ['#ffd21f', '#ff8a1e'],
      });
      if (Math.random() < 0.5) {
        k.puff(k.muzzle(p, k.V()), {
          v: k.V(k.rr(-1, 1), 2, k.rr(-1, 1)),
          s: 0.12,
          c: '#fff3a0',
          c2: '#ffb90a',
          life: 0.4,
        });
      }
    },
    look: {
      s: 0.36,
      p: [0.38, -0.4, -0.82],
      m: [0.43, 1.15],
      fl: 1.1,
      load(t, v) {
        k.LOAD.flip(t);
        v.o.y += 0.1 * bump(t, 0.2, 0.7);
      },
      // a little dance
      inspect(v, q, e) {
        v.o.x -= 0.16 * e;
        v.o.y += 0.14 * e;
        v.o.ry += (0.9 + sin(q * 30) * 0.3) * e;
        v.o.rz += sin(q * 30 + 1) * 0.25 * e;
        v.lh.y -= 0.6 * e;
      },
    },
    hold: { p: [-0.22, 1.02, 0.5], s: 0.72, k: 1.3 },
    move(b, m) {
      const back = bump(m.act, -0.03, 0.17),
        flap = m.k >= 0 ? abs(sin(m.k * 26)) * bump(m.k) : max(0, sin(m.inspect * 60));
      b.slide.position.z = -0.16 * back;
      b.slide.scale.y = 1 - 0.1 * back;
      hinge(b.jaw, 'x', 0.55 * bump(m.act, -0.02, 0.24) + 0.4 * flap, 0, 0.42, 0.66);
      b.jaw.position.z += b.slide.position.z;
    },
    // QUACK
    sound({ take }) {
      take(
        'pistol',
        0.32,
        (p) => {
          const f = p.rr(0.92, 1.1);
          p.crack(0.5, 2200);
          p.say('nean', [290 * f, 430 * f, 360 * f, 215 * f], 0.2, 1.2, { rough: 0.55, breath: 0.12, size: 1.1 });
          p.struck('plastic', 520, 0.6);
          p.drop(84, 0.6, 0.08);
          p.room('box', 0.3);
        },
        1,
        { takes: 5 },
      );
    },
    sounds: {
      // squeezed twice, then a small quack
      reload({ take }) {
        take(
          'pistol_reload',
          0.8,
          (p) => {
            p.tone('sine', 900, 1700, 0.09, 0.6, { vib: [40, 90], stay: 0.3 });
            p.tone('sine', 1700, 950, 0.1, 0.6, { dl: 0.13, vib: [40, 90], stay: 0.3 });
            p.part('slide', 0.9, { dl: 0.28, size: 0.7 });
            p.say('nen', [520, 600, 420], 0.11, 0.9, { dl: 0.44, rough: 0.5, size: 1.4 });
          },
          0.067,
        );
      },
      hit({ take }) {
        take('pistol_hit', 0.12, (p) => p.say('ne', [620, 420], 0.07, 1, { rough: 0.5, size: 1.3 }), 0.094);
      },
      ko({ take }) {
        take(
          'pistol_ko',
          0.5,
          (p) => p.say('neaen', [460, 380, 300, 150], 0.38, 1, { rough: 0.6, breath: 0.2 }),
          0.14,
          { dl: 0.06 },
        );
      },
    },
    limits: { loud: 0.31, extra: 3.8 },
    duel: 1,
    puff: { c: '#ffe98a', d: '#ffb90a', v: 20, n: 3, s: 0.18, life: 0.35 },
  },

  // salt on the right, pepper on the left
  duals: {
    cd: 0.125,
    clip: 24,
    rel: 1.35,
    kick: 6,
    shake: 0.06,
    punch: 0.1,
    range: 26,
    hit: 21,
    stand: 'bubble',
    fire(p, o, d, s, mine, x) {
      shots(p, o, d, s, mine, x, {
        dmg: 14,
        head: 1.45,
        far: [16, 0.03],
        spread: 0.024,
        knock: 3,
        c: p.side ? '#8b7fb0' : '#ffffff',
        cols: p.side ? ['#35294f', '#6b5a90'] : ['#ffffff', '#dfe8ff'],
      });
    },
    look: {
      s: 0.32,
      p: [0.46, -0.4, -0.84],
      m: [0.1, 1.05],
      fl: 0.9,
      // shake well before use
      load(t, v) {
        const b = bump(t);
        v.o.rx -= (1.15 + 0.35 * sin(t * PI * 10)) * b;
        v.o.y += (0.1 + 0.09 * sin(t * PI * 10)) * b;
        v.o.x -= 0.12 * b;
      },
      draw(v, d) {
        v.o.y -= d * 0.5;
        v.o.rx -= d * 2.6;
        v.o.x += d * 0.2;
      },
      // knock them together
      inspect(v, q, e) {
        const c = abs(sin(q * 19));
        v.o.x -= (0.17 + 0.1 * c) * e;
        v.o.y += 0.16 * e;
        v.o.rx -= 0.8 * e;
        v.o.ry += 0.5 * e;
      },
    },
    hold: { p: [-0.36, 0.98, 0.5], s: 0.62, k: 0.8 },
    move(b, m) {
      b.cap.position.z = 0.09 * bump(m.act, -0.02, 0.1) - 0.05 * bump(m.act, 0.08, 0.2);
      hinge(b.cap, 'z', 1.1 * ramp(m.act, 0, 0.12), 0, 0.1);
      b.cap.position.z += 0.09 * bump(m.act, -0.02, 0.1);
    },
    // shaken left and right: fine bright salt, then coarse pepper
    sound({ take, streak }) {
      const i = streak(0.6) % 2;
      take(
        'duals' + i,
        0.15,
        (p) => {
          p.noise(i ? 'bandpass' : 'highpass', i ? 3100 : 7200, i ? 2300 : 6200, 0.05, 1.2, {
            a: 0.006,
            grain: i ? 2600 : 0,
          });
          p.noise(i ? 'bandpass' : 'highpass', i ? 2700 : 6600, i ? 2000 : 5600, 0.05, 0.8, {
            dl: 0.055,
            a: 0.012,
            grain: i ? 2000 : 0,
          });
          p.struck('china', i ? 1250 : 1900, 0.9, { d: 0.9 });
          p.drop(125, 0.3, 0.04, { from: 1 });
        },
        1,
        { takes: 4, wild: 0.05 },
      );
    },
    sounds: {
      // the caps come off, filled up, and a tap on the table each
      reload({ take }) {
        take(
          'duals_reload',
          1,
          (p) => {
            p.struck('china', 1500, 0.7);
            p.struck('china', 1900, 0.7, { dl: 0.07 });
            p.noise('highpass', 5200, 6600, 0.4, 0.7, { dl: 0.15, a: 0.08, stay: 0.4, grain: 7000 });
            for (const [t, f] of [
              [0.6, 1200],
              [0.7, 1600],
            ]) {
              p.struck('china', f, 1, { dl: t });
              p.struck('wood', 300, 0.8, { dl: t });
            }
          },
          0.11,
        );
      },
      hit({ take }) {
        take('duals_hit', 0.1, (p) => p.noise('highpass', 5600, 4800, 0.07, 1, { grain: 4000 }), 0.68);
      },
    },
    limits: { lim: [0.07, 5], loud: 0.34, extra: 2.3 },
    duel: 1,
    puff: { c: '#ffffff', d: '#6b5a90', v: 24, n: 4, s: 0.09, g: 8, life: 0.4, wide: 3 },
  },

  // one grumpy ball at a time. It bounces
  handcannon: {
    cd: 0.58,
    clip: 5,
    rel: 1.5,
    kick: 22,
    shake: 0.3,
    punch: 0.6,
    range: 42,
    speed: 74,
    hit: 76,
    push: 24,
    stand: 'rpg',
    fire(p, o, d, s, mine) {
      k.toss('handcannon', p, o, k.scatter(d, 0.006 * (mine ? k.tight(p) : 1), k.rng(s), k.V()), s, mine);
      const at = k.muzzle(p, k.V());
      k.burst(k.smoke, at, 5, 1.6, 2, () => ({
        s: k.rr(0.14, 0.26),
        c: '#fff6e8',
        c2: '#9a90ae',
        op: 0.7,
        life: 0.5,
        v: d
          .clone()
          .multiplyScalar(k.rr(2, 6))
          .add(k.V(k.rr(-1, 1), k.rr(0, 2), k.rr(-1, 1))),
      }));
      if (mine) {
        k.kickBack(p, d, p.ground ? 4 : 8);
      }
    },
    shots: {
      handcannon: {
        look: ['handcannon.ball', 'ball8', 0.8],
        cap: 14,
        push: 1,
        start(s) {
          s.v.copy(s.d).multiplyScalar(74);
          s.life = 2.2;
          s.r = 0.2;
        },
        step(s, dt) {
          s.v.y -= 13 * k.G.grav * dt;
          const h = k.sweep(s, dt);
          k.face(s, s.v);
          if (s.n) {
            s.g.rotateX(s.t * 14);
          }
          if ((s.tick -= dt) < 0) {
            s.tick = 0.03;
            k.smoke(s.g.position, { s: 0.12, c: '#d9d2e6', c2: '#8f8296', op: 0.5, life: 0.3 });
          }
          if (h?.pl || h?.veh) {
            k.strike(s, h, s.n ? 34 : 45, 24, 1.69);
            thud(s, 1);
            return k.drop(s);
          }
          if (h?.wall) {
            if (s.mine && h.wall.raw && h.wall.kind == 'block') {
              k.G.world?.chip?.(h.wall.raw, 40, true);
            }
            thud(s, 0.6);
            if (++s.n > 3) {
              return k.drop(s);
            }
            k.bounce(s, h.wall.n, 0.62, 0.72);
          }
          if (s.t > s.life || (s.n && s.v.lengthSq() < 30)) {
            k.puff(s.p, { s: 0.3 });
            k.drop(s);
          }
        },
      },
    },
    look: {
      s: 0.36,
      p: [0.44, -0.42, -0.86],
      m: [0.2, 1.25],
      fl: 2.2,
      // nose up, drop one in, light the fuse
      load(t, v) {
        const b = ease(t / 0.18) * (1 - ease((t - 0.72) / 0.2));
        v.o.rx -= 1.05 * b;
        v.o.y -= 0.1 * b;
        v.o.x -= 0.1 * b;
        v.lh.y += (0.75 * bump(t, 0.2, 0.75) - 0.2 * bump(t, 0.55, 0.75)) * b;
        v.lh.z += 0.2 * b;
        v.o.y -= 0.07 * bump(t, 0.5, 0.6);
        v.lh.y += 0.55 * bump(t, 0.78, 1);
        v.lh.z += 0.35 * bump(t, 0.78, 1);
      },
      inspect(v, q, e) {
        v.o.x -= 0.2 * e;
        v.o.y += 0.12 * e;
        v.o.ry += 1.3 * e;
        v.o.rx -= 0.15 * sin(q * 12) * e;
        v.lh.y -= 0.55 * e;
      },
    },
    hold: { p: [-0.34, 0.96, 0.34], s: 0.78, k: 2.4 },
    move(b, m) {
      b.roll = (b.roll || 0) + m.dt * (22 * Math.exp(-m.act * 3) * +(m.act < 2) + 3 * +(m.inspect > 0));
      hinge(b.wheels, 'x', -b.roll, 0, -0.08, 0.1);
      grow(b.fuse, m.k >= 0 ? ramp(m.k, 0.85, 1) : ramp(m.act, 0.15, 0.4) * (1 + 0.12 * sin(m.t * 31)), 0, 0.5, -0.3);
    },
    // a whole ship in one hand: the gun, its iron and the bay
    sound({ take, tail, dip }) {
      take('handcannon', 1.3, (p) => {
        p.blast(2200, 0.22, 1.1, { dirt: 6 });
        p.drop(43, 1.2, 0.34, { dirt: 7 });
        p.struck('steel', 390, 1, { d: 0.9 });
      });
      tail(0.25);
      dip(0.4, 0.35);
    },
    sounds: {
      clonk({ take }) {
        take(
          'handcannon_clonk',
          0.5,
          (p) => {
            p.struck('steel', 330, 1, { d: 0.4 });
            p.struck('stone', 260, 1);
            p.drop(75, 0.6, 0.1);
          },
          0.34,
          { wild: 0.1 },
        );
      },
      // it rolls down the barrel, a match, the fuse
      reload({ take }) {
        take(
          'handcannon_reload',
          1.5,
          (p) => {
            p.struck('steel', 210, 0.6, { rub: 0.3, d: 0.4, dl: 0.1 });
            for (const [i, t] of [0.14, 0.28, 0.39, 0.47].entries()) {
              p.struck('steel', 250 + i * 25, 0.5, { dl: t, d: 0.2 });
            }
            p.struck('log', 95, 1.3, { dl: 0.55 });
            p.noise('bandpass', 2600, 4200, 0.1, 0.7, { dl: 0.84, a: 0.01, grain: 6000 });
            p.noise('highpass', 5200, 4600, 0.45, 0.5, { dl: 0.95, a: 0.03, stay: 0.5, grain: 2500 });
          },
          0.21,
        );
      },
      hit({ take }) {
        take('handcannon_hit', 0.4, (p) => p.struck('steel', 300, 1, { d: 0.3 }), 0.18);
      },
    },
    limits: { loud: 0.89, reach: 20, extra: 4.2, feel: 'heavy' },
    duel: 1,
    bot: { arc: [13, 0], long: 1 },
    puff: { c: '#fff3c0', d: '#8f8296', v: 20, n: 6, s: 0.32, heat: 1.4, life: 0.5, wide: 2 },
  },

  // a sewing machine in a hurry
  smg: {
    cd: 0.07,
    clip: 38,
    rel: 1.15,
    kick: 2.6,
    shake: 0.045,
    punch: 0.05,
    range: 24,
    hit: 12,
    fire(p, o, d, s, mine, x) {
      shots(p, o, d, s, mine, x, {
        dmg: 8,
        head: 1.4,
        far: [13, 0.035],
        spread: 0.02,
        knock: 2,
        c: '#ff8fc0',
        w: 0.6,
        cols: ['#ee2f78', '#4be1ff', '#ffcb1f'],
        bits: 2,
        often: 0.6,
      });
    },
    look: {
      s: 0.35,
      p: [0.46, -0.5, -0.76],
      m: [0.42, 1.66],
      fl: 0.7,
      // crank the wheel
      load(t, v) {
        const b = bump(t),
          q = t * PI * 7;
        v.o.rz -= 0.2 * b;
        v.o.ry += 0.3 * b;
        v.lh.x += 0.02 * b;
        v.lh.y += (0.34 + 0.1 * cos(q)) * b;
        v.lh.z += (0.36 + 0.1 * sin(q)) * b;
        v.o.y += 0.012 * sin(q * 2) * b;
      },
      inspect(v, q, e) {
        v.o.x -= 0.22 * e;
        v.o.y += 0.06 * e;
        v.o.ry += (0.9 + 0.2 * sin(q * 9)) * e;
        v.o.rz += 0.1 * sin(q * 14) * e;
        v.lh.y -= 0.5 * e;
      },
    },
    hold: { p: [-0.34, 0.9, 0.28], s: 0.7, k: 0.35 },
    move(b, m) {
      let picked;
      if (m.fire) {
        picked = 30;
      } else if (m.k >= 0) {
        picked = 22 * bump(m.k);
      } else if (m.inspect) {
        picked = 7;
      } else {
        picked = 0;
      }
      b.v = (b.v || 0) + (picked - (b.v || 0)) * Math.min(1, m.dt * 9);
      b.q = (b.q || 0) + b.v * m.dt;
      hinge(b.wheel, 'x', b.q, 0, 0.56, -0.42);
      hinge(b.spool, 'y', b.q * 0.6, 0, 0, -0.02);
      b.needle.position.z = m.fire ? -0.2 * bump(m.act, -0.02, 0.07) : -0.09 * (1 - cos(b.q)) * +(b.v > 1);
    },
    // needle down, needle up, and a treadle that never rests
    sound({ take }) {
      take(
        'smg',
        0.1,
        (p) => {
          p.struck('steel', 1750, 1, { d: 0.05, hard: 3 });
          p.noise('bandpass', 4300, 3600, 0.014, 1.3, { q: 2, a: 0.0005 });
          p.struck('wood', 620, 0.8, { dl: 0.034 });
          p.noise('bandpass', 2600, 2000, 0.014, 0.8, { q: 2, dl: 0.034, a: 0.0005 });
          p.drop(115, 0.35, 0.04, { from: 1 });
        },
        1,
        { takes: 5 },
      );
    },
    sounds: {
      // thread pulled through, the wheel turned by hand, foot down
      reload({ take }) {
        take(
          'smg_reload',
          0.9,
          (p) => {
            p.noise('bandpass', 2600, 4200, 0.16, 0.4, { a: 0.05, q: 3 });
            for (let i = 0; i < 10; i++) {
              p.struck(i % 2 ? 'wood' : 'steel', i % 2 ? 640 : 1750, 0.7, {
                dl: 0.18 + i * 0.05 * 0.97 ** i,
                d: i % 2 ? 1 : 0.05,
              });
            }
            p.part('clack', 1, { dl: 0.68 });
          },
          0.12,
        );
      },
      hit({ take }) {
        take(
          'smg_hit',
          0.06,
          (p) => {
            p.struck('steel', 2400, 1, { d: 0.04, hard: 3 });
            p.noise('bandpass', 3700, 3000, 0.016, 0.8, { q: 2 });
          },
          0.46,
        );
      },
    },
    limits: { lim: [0.05, 5], loud: 0.35, extra: 9.3, feel: 'blade' },
    duel: 2,
    puff: { c: '#ff8fc0', d: '#4be1ff', v: 32, n: 1, s: 0.1, life: 0.22 },
  },

  // full speed, no lid
  smgs: {
    cd: 0.052,
    clip: 64,
    rel: 1.6,
    kick: 2.3,
    shake: 0.05,
    punch: 0.05,
    range: 16,
    hit: 8.4,
    spin: 0.35,
    stand: 'bubble',
    fire(p, o, d, s, mine, x) {
      shots(p, o, d, s, mine, x, {
        dmg: 6,
        head: 1.3,
        far: [9, 0.045],
        spread: 0.042,
        knock: 2,
        c: '#ffd0e4',
        w: 0.6,
        cols: ['#ffd0e4', '#ff8fb4', '#fff6e6'],
        bits: 2,
        often: 0.5,
      });
    },
    look: {
      s: 0.31,
      p: [0.48, -0.42, -0.84],
      m: [0.06, 1.5],
      fl: 0.6,
      // back into the bowl
      load(t, v) {
        v.o.rx += 1.05 * bump(t, 0, 0.75);
        v.o.y -= 0.2 * bump(t, 0, 0.75);
        v.o.x += 0.05 * sin(t * 44) * bump(t, 0.1, 0.65);
        v.o.y += 0.02 * sin(t * 50) * bump(t, 0.1, 0.65);
        v.o.rx -= 0.5 * bump(t, 0.7, 1);
      },
      draw(v, d) {
        v.o.y -= d * 0.6;
        v.o.rx += d * 1.3;
        v.o.ry += d * 0.8;
      },
      inspect(v, q, e) {
        v.o.x -= 0.12 * e;
        v.o.y += 0.14 * e;
        v.o.ry += 0.75 * e;
        v.o.rx -= 0.35 * e;
        v.o.rz += 0.12 * sin(q * 20) * e;
      },
      // they pull at the wrists
      pose(v) {
        if (v.fire) {
          v.o.x += sin(v.t * 71) * 0.005;
          v.o.rz += sin(v.t * 53) * 0.018;
        }
      },
    },
    hold: { p: [-0.38, 0.94, 0.46], s: 0.64, k: 0.25 },
    move(b, m) {
      let picked2;
      if (m.fire) {
        picked2 = 36;
      } else if (m.k >= 0) {
        picked2 = 26 * bump(m.k, 0, 0.8);
      } else if (m.inspect) {
        picked2 = 12;
      } else {
        picked2 = 0;
      }
      b.v = (b.v || 0) + (picked2 - (b.v || 0)) * Math.min(1, m.dt * 7);
      b.q = (b.q || 0) + b.v * m.dt;
      hinge(b.a, 'z', b.q, 0.12, 0.06);
      hinge(b.b, 'z', -b.q, -0.12, 0.06);
    },
    // the mixer on full, and dough that slaps the bowl
    sound({ take, whirr }) {
      whirr({
        f: 740,
        v: 0.24,
        parts: [
          ['triangle', 1, 1],
          ['triangle', 1.51, 0.8],
          ['sine', 3.02, 0.3],
        ],
        lp: 2400,
        hold: 0.13,
        down: 0.8,
        up: 0.14,
      });
      take(
        'smgs',
        0.12,
        (p) => {
          p.noise('lowpass', 1300, 330, 0.06, 1, { q: 7 });
          p.struck('flesh', 210, 1, { d: 0.7 });
          if (p.rr(0, 1) < 0.5) {
            p.struck('steel', 1150, 0.35, { d: 0.1, dl: 0.02 });
          }
        },
        0.8,
        { takes: 6, wild: 0.1 },
      );
    },
    sounds: {
      // round and round the steel bowl
      reload({ take }) {
        take(
          'smgs_reload',
          1,
          (p) => {
            for (let i = 0; i < 9; i++) {
              p.struck('steel', p.rr(1050, 1250), 0.5, { dl: i * 0.075, d: 0.18 });
            }
            p.struck('steel', 620, 0.6, { rub: 0.6, d: 0.2 });
            p.tone('sawtooth', 160, 330, 0.4, 0.4, { dl: 0.5, lp: 2400, a: 0.1, stay: 0.4, vib: [11, 20] });
          },
          0.13,
        );
      },
      hit({ take }) {
        take('smgs_hit', 0.1, (p) => p.noise('lowpass', 1300, 350, 0.07, 1, { q: 8 }), 0.13);
      },
    },
    limits: { lim: [0.045, 5], loud: 0.17, extra: 13, feel: 'wet' },
    duel: 2,
    puff: { c: '#ffe3ef', d: '#ff8fb4', v: 20, n: 2, s: 0.13, g: 8, life: 0.35, wide: 2 },
  },
};
function thud(s, v) {
  k.sound('handcannon_clonk', s.p, { vol: v });
  k.burst(k.spark, s.p, 6, 8, 7, () => ({ s: 0.9, c: '#ffcb1f' }));
  k.puff(s.p, { s: 0.32, c: '#fff6e6', c2: '#c9b199', life: 0.22 });
}
