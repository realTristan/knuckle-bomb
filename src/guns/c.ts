// Pack c: things to launch, throw and swing. What every field means is in README.md
// Loaded by guns/index.ts into MORE. The triggers call fire() on every screen (mine = this page simulates the shooter),
// the view model and other players' hands use look, hold and move, the audio uses sound and sounds.
// Careful: damage, pushes and status only where mine is true; chance only from k.rng(seed), or screens disagree. State of a
// pack that outlives a shot has to be dropped in its clear() (new round, new match). A new weapon also needs its line in
// the .names.ts, its models and, for its numbers, an honest hit (the network guard refuses more).
import { kit as k } from './kit.ts';
import { bump, ease, ramp, hinge, grow } from './kit.ts';
import { bits, fog, pose, mix, inHand, others, land, feel, say, stars, back, streak, sweep } from './melee.ts';
const { sin, cos, abs, PI, min, max } = Math;
const PARTY = ['#ee2f78', '#ffcb1f', '#4be1ff', '#35c46a', '#a35cff'];

// a part that spins on its axle and grows, around one point
const spinUp = (o, a, s, x, y, z) => {
  s = max(s, 0.001);
  o.rotation.set(a, 0, 0);
  o.scale.setScalar(s);
  o.position.set(x, y, z).sub(k.V(x * s, y * s, z * s).applyEuler(o.rotation));
};

const FISH = [0, 0.02, 0, -0.9, 0.12, 0.22],
  SLAPS = [
    [
      [0, ...FISH],
      [0.06, 0.2, 0.07, 0.06, -0.75, -1.05, 0.6],
      [0.14, -0.45, 0.1, -0.18, -0.25, 1, -0.4],
      [0.25, -0.5, 0.02, -0.05, -0.3, 1.35, -0.6],
      [0.52, ...FISH],
    ],
    [
      [0, ...FISH],
      [0.06, -0.5, 0.07, 0.04, -0.6, 1.3, -0.6],
      [0.14, 0.1, 0.1, -0.18, -0.25, -0.7, 0.5],
      [0.25, 0.2, 0.02, -0.05, -0.3, -1.1, 0.6],
      [0.52, ...FISH],
    ],
    [
      [0, ...FISH],
      [0.1, -0.1, 0.28, 0.14, -2.05, 0.1, 0],
      [0.17, -0.3, 0.12, -0.28, -0.05, 0.2, 0],
      [0.32, -0.3, 0.02, -0.16, 0.25, 0.2, 0],
      [0.62, ...FISH],
    ],
  ];
let slapN = 0;
const PAN = [
  [0, 0, 0.04, 0, -1.05, 0.1, 0.15],
  [0.07, 0.08, 0.1, 0.1, -1.5, -0.4, 0.3],
  [0.14, -0.32, 0.12, -0.36, -0.7, 0.45, -0.1],
  [0.19, -0.34, 0.12, -0.3, -0.95, 0.4, 0],
  [0.34, -0.34, 0.1, -0.28, -0.95, 0.38, 0],
  [0.5, 0, 0.04, 0, -1.05, 0.1, 0.15],
];
const GAVEL = [
  [0, 0, 0.05, 0, -1, 0.22, 0.3],
  [0.19, -0.14, 0.32, 0.2, -2.3, 0.1, 0],
  [0.25, -0.14, 0.34, 0.22, -2.45, 0.1, 0],
  [0.34, -0.34, 0.06, -0.2, 0.3, 0.24, 0],
  [0.58, -0.34, 0.02, -0.16, 0.36, 0.24, 0.04],
  [0.66, -0.34, 0.05, -0.16, 0.22, 0.24, 0.02],
  [1.02, 0, 0.05, 0, -1, 0.22, 0.3],
];
const BAT = [0, 0.03, 0, -0.95, 0.2, 0.3],
  WOUND = [0.1, 0.1, 0.08, -1.3, -0.72, 0.7];
const HOMER = [
  [0, ...WOUND],
  [0.03, ...WOUND],
  [0.11, -0.5, 0.02, -0.3, -0.2, 1.25, -0.7],
  [0.24, -0.55, 0.06, -0.08, -0.55, 1.65, -1],
  [0.52, ...BAT],
];
const TOSS = [
  [0, 0, 0, 0, -0.08, 0.08, 0],
  [0.05, 0.05, 0.14, 0.12, -0.65, 0, 0],
  [0.13, -0.1, -0.06, -0.22, 0.28, 0.1, 0],
  [0.5, -0.06, 0, -0.12, 0, 0.1, 0],
  [0.62, -0.04, 0.1, 0.08, -0.5, 0.05, 0],
  [0.9, 0, -0.05, 0.04, 0.08, 0.08, 0],
  [1, 0, 0, 0, -0.08, 0.08, 0],
];

// ---------- what ends in the air
function bloom(p, d, near) {
  const s = abs(d.s | 0),
    c = PARTY[s % 5],
    c2 = PARTY[(s + 2) % 5],
    v = k.V();
  k.sound('fireworks_bloom', p);
  k.G.fx?.shake?.(0.3 * near);
  k.puff(p, { s: 1, c: '#ffffff', c2: c, life: 0.14, heat: 1.2 });
  for (let i = 0; i < 34; i++) {
    const y = 1 - (2 * (i + 0.5)) / 34,
      r = Math.sqrt(1 - y * y),
      a = i * 2.4,
      sp = i % 3 ? 15 : 8;
    k.spark(p, {
      v: v.set(cos(a) * r, y + 0.1, sin(a) * r).multiplyScalar(sp * k.rr(0.85, 1.1)),
      s: i % 3 ? 1.5 : 1,
      line: 1.1,
      c: i % 3 ? c : c2,
      life: k.rr(0.35, 0.6),
      g: 9,
    });
  }
  bits(p, 9, [c, c2, '#ffffff'], 0.1, 7, 8);
  fog(p, 5, '#ffffff', c, 0.5, 3);
  k.G.fx?.ring?.(p, d.r * 1.2, 0.28, c, 0);
}
function splosh(s) {
  const x = s.x || 0.15;
  k.sound('snowball_splat', s.p, { vol: 0.5 + 0.5 * x, pitch: 1.35 - 0.5 * x });
  bits(s.p, (5 + 9 * x) | 0, ['#ffffff', '#cfeaff'], 0.1 + 0.1 * x, 4 + 3 * x, 6);
  fog(s.p, (3 + 4 * x) | 0, '#ffffff', '#bfe4fa', 0.2 + 0.3 * x, 2);
  if (x > 0.5) {
    k.G.fx?.splat?.(s.p, '#f4fbff', 1 + 2 * x);
  }
}
function crack(s) {
  k.sound('coconut_crack', s.p);
  fog(s.p, 6, '#ffffff', '#e8dcc8', 0.35, 3);
  bits(s.p, 9, ['#7a4a26', '#ffffff', '#a06a3a'], 0.12, 5, 7);
  k.G.fx?.splat?.(s.p, '#fff6e6', 2);
  for (const i of [0, 1]) {
    k.add('coconut_half', s.by, false, s.p, k.V(i ? 1 : -1, 1, 0.3), s.seed + i);
  }
  k.drop(s);
}
function cluck(s) {
  k.sound('chicken_squeak', s.p, { pitch: 0.7 });
  bits(s.p, 6, ['#ffd83d', '#ffffff'], 0.1, 3, 5);
  fog(s.p, 4, '#fff7cf', '#ffc21f', 0.25, 2);
  k.drop(s);
}
// off to somebody else, in an arc that ends on them
function hop(s) {
  let best = null,
    far = 15;
  const c = k.V();
  for (const q of k.G.targets()) {
    if (
      !q.alive ||
      q.id === s.by ||
      q.id === s.last ||
      (s.got[q.id] || 0) > 1 ||
      k.friend(s.by, q) ||
      k.riding(q) ||
      k.G.powers?.hidden(q)
    ) {
      continue;
    }
    const l = k.centre(q, c).distanceTo(s.p);
    if (l < far) {
      far = l;
      best = q;
    }
  }
  if (!best) {
    return false;
  }
  const t = max(0.28, far / 21);
  k.centre(best, c).sub(s.p).divideScalar(t);
  s.v.copy(c);
  s.v.y += 8 * t;
  return true;
}

export default {
  // three rockets, one after the other, over the fence
  fireworks: {
    cd: 1.15,
    burst: [3, 0.17],
    clip: 9,
    rel: 1.6,
    kick: 13,
    shake: 0.16,
    punch: 0.3,
    range: 40,
    speed: 38,
    hit: 31,
    boom: 3.1,
    stand: 'rpg',
    fire(p, o, d, s, mine) {
      k.toss('fireworks', p, o, k.scatter(d, 0.02 * (mine ? k.tight(p) : 1), k.rng(s), k.V()), s, mine);
      fog(k.muzzle(p, k.V()), 4, '#fff6e8', '#9a90ae', 0.2, 2);
    },
    shots: {
      fireworks: {
        look: ['fireworks.rocket', 'bomb', 0.8],
        cap: 18,
        push: 1,
        size: 0.45,
        start(s) {
          s.v.copy(s.d).multiplyScalar(38);
          s.life = 1.15 + 0.15 * s.f();
          s.r = 0.2;
          s.c = PARTY[(s.f() * 5) | 0];
        },
        step(s, dt) {
          const h = k.sweep(s, dt);
          k.face(s, s.v);
          s.g.rotateZ(s.t * 16);
          if ((s.tick -= dt) < 0) {
            s.tick = 0.032;
            const v = k.V().copy(s.v).multiplyScalar(-0.16);
            k.spark(s.g.position, {
              v: v.add(k.V(k.rr(-2, 2), k.rr(-2, 2), k.rr(-2, 2))),
              s: 0.9,
              c: s.n++ % 2 ? s.c : '#fff3a0',
              life: 0.25,
              g: 5,
            });
            k.smoke(s.g.position, { s: 0.13, c: '#ffffff', c2: s.c, op: 0.4, life: 0.4 });
          }
          if (h || s.t > s.life) {
            k.boom(s, 3.1, 31, { direct: h?.pl?.id, knock: 0.55 });
          }
        },
        // they wobble, the path stays straight
        draw(s) {
          const q = min(1, s.t * 5) * 0.2,
            a = s.t * 21 + (s.seed % 7);
          s.g.position.x += cos(a) * q;
          s.g.position.y += sin(a) * q;
        },
        shot(s) {
          k.boom(s, 3.1, 31);
        },
      },
    },
    bang: bloom,
    look: {
      s: 0.33,
      p: [0.48, -0.45, -0.84],
      m: [0.2, 1.2],
      fl: 1.8,
      // post the next three
      load(t, v) {
        const b = bump(t, 0, 0.95);
        v.o.rx -= 0.75 * b;
        v.o.rz += 0.3 * b;
        v.o.x -= 0.1 * b;
        v.lh.y += (0.5 - 0.5 * abs(sin(t * PI * 3))) * b;
        v.lh.z -= 0.3 * bump(t, 0.1, 0.8);
        v.lh.x -= 0.1 * b;
        v.o.y -= 0.05 * abs(sin(t * PI * 3)) * b;
      },
      inspect(v, q, e) {
        v.o.x -= 0.2 * e;
        v.o.y += 0.1 * e;
        v.o.ry += (0.9 + 0.3 * sin(q * 9)) * e;
        v.o.rx -= 0.15 * e;
        v.lh.y -= 0.5 * e;
      },
    },
    hold: { p: [-0.42, 1.02, 0.2], s: 0.74, k: 1.5 },
    move(b, m) {
      const back_ = bump(m.act, -0.03, 0.2);
      hinge(
        b.door,
        'x',
        0.35 * sin(m.act * 26) * Math.exp(-m.act * 6) -
          (m.k >= 0 ? 1.7 * ramp(m.k, 0.78, 0.86) * (1 - ramp(m.k, 0.93, 1)) : 0),
        0,
        -0.19,
        0.84,
      );
      // the flag is up while there is post
      hinge(
        b.flag,
        'x',
        -1.45 * (m.k >= 0 ? 1 - ramp(m.k, 0, 0.15) + ramp(m.k, 0.8, 1) : 1) +
          0.25 * sin(m.act * 30) * Math.exp(-m.act * 7),
        0,
        0.12,
        0.05,
      );
      b.rockets.position.z = m.k >= 0 ? -0.95 * (1 - ramp(m.k, 0.25, 0.75)) * ramp(m.k, 0, 0.06) : -0.3 * back_;
    },
    // thoonk, and it whistles away. Each of the three higher than the last
    sound({ take, streak, dip }) {
      take(
        'fireworks',
        0.62,
        (p) => {
          p.struck('log', 155, 1.1, { d: 0.8, hard: 2 });
          p.blast(2200, 0.1, 0.9);
          p.room('tube', 0.6);
          p.tone('sine', 1050, 3300, 0.44, 0.2, { dl: 0.05, a: 0.04, stay: 0.4, vib: [34, 130] });
          p.noise('bandpass', 2600, 6500, 0.46, 0.35, { dl: 0.05, a: 0.05, q: 1.2, grain: 4000 });
        },
        1,
        { rate: [1, 1.19, 1.5][streak(0.3) % 3], wild: 0.01 },
      );
      dip(0.5, 0.3);
    },
    sounds: {
      // three paper tubes go in, and a match
      reload({ take }) {
        take(
          'fireworks_reload',
          1.5,
          (p) => {
            [0, 0.2, 0.4].forEach((t, i) => {
              p.noise('bandpass', 2400, 1400, 0.07, 0.35, { dl: t, grain: 4000, a: 0.03 });
              p.struck('log', 230 * p.semi(i * 2), 1, { dl: t + 0.07, d: 0.7 });
            });
            p.noise('bandpass', 2300, 4200, 0.14, 0.8, { dl: 0.78, a: 0.03, grain: 5000 });
            p.noise('highpass', 3600, 5200, 0.5, 0.4, { dl: 0.9, a: 0.02, grain: 2500 });
          },
          0.39,
        );
      },
      hit({ take }) {
        take('fireworks_hit', 0.3, (p) => p.noise('highpass', 4200, 5200, 0.26, 1, { grain: 160, stay: 0.5 }), 0.51);
      },
      bloom({ take, tail, dip }) {
        take(
          'fireworks_bloom',
          1.3,
          (p) => {
            p.crack(1, 2600);
            p.blast(5200, 0.6, 1, { dirt: 4 });
            p.drop(46, 0.9, 0.5);
            p.room('hall', 0.3);
            p.noise('highpass', 4200, 5600, 0.8, 0.5, { dl: 0.16, a: 0.1, grain: 110, stay: 0.5 });
            p.noise('bandpass', 5200, 2600, 0.9, 0.16, { dl: 0.1, a: 0.1, grain: 7000 });
          },
          1.3,
        );
        tail(0.3);
        dip(0.35, 0.4);
      },
    },
    limits: { lim: [0.08, 5], prio: 1.3, reach: 22, loud: 0.42, extra: 2.4 },
    duel: 1,
    bot: { long: 1, min: 4 },
    puff: { c: '#ffcb1f', d: '#ee2f78', v: 24, n: 7, s: 0.24, heat: 0.6, life: 0.5, wide: 4, cd: 0.3 },
  },

  // hold to roll a bigger one
  snowball: {
    cd: 0.22,
    charge: { full: 0.75, keep: 0.5 },
    clip: 10,
    rel: 1.2,
    kick: 11,
    shake: 0.12,
    punch: 0.25,
    range: 30,
    speed: 42,
    hit: 48,
    fire(p, o, d, s, mine, x) {
      const q = k.toss('snowball', p, o, d, s, mine);
      q.x = x = k.clamp(+x || 0.15, 0.15, 1);
      q.r = 0.14 + 0.28 * x;
      q.v.copy(d).multiplyScalar(34 + 14 * x);
      q.v.y += 1.6;
      fog(k.muzzle(p, k.V()), (2 + 4 * x) | 0, '#ffffff', '#bfe4fa', 0.14 + 0.14 * x, 1.6);
    },
    shots: {
      snowball: {
        look: ['snowball.ball', 'scoop', 1],
        cap: 30,
        push: 1,
        start(s) {
          s.v.copy(s.d).multiplyScalar(40);
          s.life = 2.6;
          s.x = 0.15;
        },
        step(s, dt) {
          s.v.y -= 14 * k.G.grav * dt;
          const h = k.sweep(s, dt);
          s.g.rotation.set(s.t * 9, s.t * 4, 0);
          if ((s.tick -= dt) < 0) {
            s.tick = 0.045;
            k.smoke(s.g.position, { s: 0.1 + 0.14 * s.x, c: '#ffffff', c2: '#bfe4fa', op: 0.5, life: 0.35 });
          }
          if (h?.pl || h?.veh) {
            k.strike(s, h, 18 + 30 * s.x, 3 + 19 * s.x);
          }
          if (h || s.t > s.life) {
            splosh(s);
            k.drop(s);
          }
        },
        draw(s) {
          s.g.scale.setScalar(0.6 + 1.5 * s.x);
        },
      },
    },
    onHit(p, d) {
      k.slow(p, d.dmg > 35 ? 1.5 : 0.6);
    },
    look: {
      s: 0.32,
      p: [0.47, -0.5, -0.84],
      m: [0.12, 1.15],
      fl: 0,
      // scoop, scoop, hat back on
      load(t, v) {
        const b = bump(t);
        v.o.rx -= 0.35 * b;
        v.o.y += 0.05 * b;
        v.o.rz += 0.3 * sin(t * PI * 4) * b;
        v.lh.y += (0.55 + 0.12 * sin(t * PI * 8)) * bump(t, 0.1, 0.9);
        v.lh.z -= 0.05 * b;
      },
      inspect(v, q, e) {
        v.o.x -= 0.24 * e;
        v.o.y += 0.12 * e;
        v.o.ry += (2.1 + 0.3 * sin(q * 10)) * e;
        v.lh.y -= 0.55 * e;
      },
      pose(v) {
        const c = v.charge;
        if (c > 0) {
          v.o.z += 0.1 * c;
          v.o.x += sin(v.t * 61) * 0.006 * c;
          v.o.y += sin(v.t * 53) * 0.006 * c;
          v.o.rx -= 0.08 * c;
        }
      },
    },
    hold: { p: [-0.36, 0.94, 0.28], s: 0.72, k: 1.1 },
    move(b, m) {
      const jump = bump(m.act, 0, 0.3),
        off = m.k >= 0 ? bump(m.k, 0.05, 0.95) : 0;
      let picked;
      if (m.charge > 0) {
        picked = 0.6 + 0.75 * m.charge;
      } else if (m.k >= 0) {
        picked = ramp(m.k, 0.8, 1) * 0.7;
      } else {
        picked = ramp(m.act, 0.06, 0.2) * 0.7;
      }
      grow(b.ball, picked, 0, 0.12, 1);
      b.ball.position.z += 0.22 * (m.charge || 0);
      b.ball.rotation.z = 0;
      hinge(b.hat, 'x', -0.5 * jump - 1.1 * off + 0.05 * sin(m.t * 40) * (m.charge || 0), 0, 0.7, -0.1);
      b.hat.position.y += 0.22 * jump + 0.12 * off;
    },
    // fump, krrsh: no note in it at all, only packed snow
    sound({ take }) {
      take(
        'snowball',
        0.24,
        (p) => {
          p.struck('flesh', 190, 0.7);
          p.noise('lowpass', 1500, 300, 0.05, 1, { a: 0.001 });
          p.noise('bandpass', 2900, 1300, 0.13, 2.2, { dl: 0.02, a: 0.01, q: 0.8, grain: 1800 });
          p.noise('bandpass', 880, 560, 0.09, 1.6, { dl: 0.025, a: 0.02, q: 6 });
        },
        1,
        { takes: 4 },
      );
    },
    sounds: {
      // hands packing it tighter and tighter
      charge({ take }) {
        take(
          'snowball_charge',
          0.8,
          (p) => {
            for (let i = 0; i < 6; i++) {
              p.noise('bandpass', 1500 + i * 240, 900 + i * 200, 0.08, 0.6 + i * 0.08, {
                dl: i * 0.12,
                q: 1.6,
                a: 0.025,
                grain: 2200,
              });
              p.noise('bandpass', 700 + i * 110, 820 + i * 130, 0.07, 0.5, { dl: i * 0.12, a: 0.03, q: 9 });
            }
          },
          0.097,
        );
      },
      // scoop, scoop, pat pat
      reload({ take }) {
        take(
          'snowball_reload',
          1.1,
          (p) => {
            for (const t of [0, 0.3]) {
              p.noise('bandpass', 1100, 2300, 0.2, 0.9, { dl: t, a: 0.09, q: 0.9, grain: 1300 });
            }
            for (const t of [0.64, 0.8]) {
              p.struck('flesh', 210, 0.8, { dl: t });
              p.noise('bandpass', 1500, 900, 0.05, 0.9, { dl: t, grain: 1500 });
            }
          },
          0.32,
        );
      },
      hit({ take }) {
        take('snowball_hit', 0.2, (p) => p.noise('bandpass', 3000, 2000, 0.16, 1, { grain: 2500 }), 0.18);
      },
      // it bursts, and the crumbs come down
      splat({ take }) {
        take(
          'snowball_splat',
          0.6,
          (p) => {
            p.noise('lowpass', 3200, 500, 0.06, 1.2, { a: 0.0008 });
            p.struck('flesh', 150, 0.7, { d: 1.6 });
            p.noise('bandpass', 2000, 800, 0.18, 2.4, { q: 0.8, grain: 1200 });
            p.noise('highpass', 2600, 3600, 0.42, 0.5, { dl: 0.1, a: 0.04, grain: 260 });
          },
          0.58,
        );
      },
    },
    limits: { loud: 0.52, lim: [0.07, 5], extra: 2.1 },
    duel: 1,
    bot: { arc: [14, 1.6], long: 1 },
    puff: { c: '#ffffff', d: '#bfe4fa', v: 20, n: 4, s: 0.26, g: 12, life: 0.5, wide: 2, star: 0, cd: 0.35 },
  },

  // rolls on through everybody, like skittles
  coconut: {
    cd: 1,
    clip: 4,
    rel: 1.5,
    kick: 24,
    shake: 0.34,
    punch: 0.7,
    range: 34,
    speed: 30,
    hit: 52,
    stand: 'rpg',
    fire(p, o, d, s, mine) {
      k.toss('coconut', p, o, d, s, mine);
      const at = k.muzzle(p, k.V());
      fog(at, 7, '#fff6e8', '#b9d08a', 0.3, 2.5);
      bits(at, 4, ['#35a854', '#7fd45a'], 0.12, 3, 4);
      if (mine) {
        k.kickBack(p, d, p.ground ? 5 : 9);
      }
    },
    shots: {
      coconut: {
        look: ['coconut.ball', 'ball8', 1.05],
        cap: 12,
        push: 1,
        start(s) {
          s.v.copy(s.d).multiplyScalar(30);
          s.v.y += 2.5;
          s.life = 2.8;
          s.r = 0.36;
          s.turn = 0;
        },
        step(s, dt) {
          s.v.y -= 20 * k.G.grav * dt;
          const fall = -s.v.y,
            h = k.sweep(s, dt),
            sp = Math.hypot(s.v.x, s.v.z);
          s.turn += (sp * dt) / 0.38;
          s.g.rotation.set(0, Math.atan2(s.v.x, s.v.z), 0);
          s.g.rotateX(s.turn);
          if (h?.pl) {
            k.strike(s, h, 52, 24);
            s.hit.push(h.pl.id);
            s.v.multiplyScalar(0.9);
            k.sound('coconut_bonk', s.p, { pitch: 1 + 0.18 * min(s.hit.length - 1, 5) });
            stars(s.p, 8, ['#ffcb1f', '#ffffff'], 9);
            k.puff(s.p, { s: 0.5, heat: 1.3, life: 0.14 });
          } else if (h?.veh) {
            k.strike(s, h, 60, 10);
            return crack(s);
          } else if (h?.wall) {
            if (h.wall.n.y > 0.5) {
              if (fall > 4) {
                k.sound('coconut_bonk', s.p, { vol: 0.5, pitch: 0.7 });
                fog(s.p, 4, '#fff6e8', '#c9b199', 0.22, 2);
              }
              k.bounce(s, h.wall.n, fall > 4 ? 0.4 : 0, 0.998);
            } else {
              if (s.mine && h.wall.raw && h.wall.kind == 'block') {
                k.G.world?.chip?.(h.wall.raw, 60, true);
              }
              if (++s.n > 1 || sp < 12) {
                return crack(s);
              }
              k.bounce(s, h.wall.n, 0.6, 0.85);
              k.sound('coconut_bonk', s.p, { vol: 0.7, pitch: 0.8 });
              stars(s.p, 5, ['#ffcb1f'], 7);
            }
          }
          if (s.t > s.life || (s.t > 0.5 && sp < 5)) {
            crack(s);
          }
        },
      },
      coconut_half: {
        look: ['coconut.half', 'slice', 0.95],
        cap: 8,
        stays: 1,
        start(s) {
          s.v.set(s.d.x * (3 + 3 * s.f()), 5 + 3 * s.f(), (s.f() - 0.5) * 8);
          s.life = 1.3;
          s.r = 0.2;
        },
        step(s, dt) {
          s.v.y -= 22 * k.G.grav * dt;
          const h = k.sweep(s, dt, { noPl: true });
          if (h?.wall) {
            k.bounce(s, h.wall.n, 0.45, 0.8);
          }
          s.g.rotation.set(s.t * 7 * s.d.x, 0, s.t * 5);
          s.g.scale.setScalar(min(1, (s.life - s.t) * 4));
          if (s.t > s.life - 0.02) {
            k.drop(s);
          }
        },
      },
    },
    look: {
      s: 0.33,
      p: [0.48, -0.5, -0.86],
      m: [0.14, 1.25],
      fl: 2.2,
      // pick the next one
      load(t, v) {
        const b = bump(t, 0, 0.95);
        v.o.rx -= 0.3 * b;
        v.o.rz += 0.25 * b;
        v.o.y -= 0.07 * b + 0.06 * bump(t, 0.62, 0.74);
        v.lh.y += 0.75 * bump(t, 0.12, 0.72);
        v.lh.z -= 0.22 * bump(t, 0.1, 0.8);
        v.lh.x += 0.05 * b;
      },
      inspect(v, q, e) {
        v.o.x -= 0.22 * e;
        v.o.y += 0.1 * e;
        v.o.ry += (1.9 + 0.25 * sin(q * 8)) * e;
        v.o.rx += 0.1 * e;
        v.lh.y -= 0.5 * e;
      },
    },
    hold: { p: [-0.4, 0.96, 0.2], s: 0.76, k: 2.3 },
    move(b, m) {
      // the one on top drops in, the next one rolls up
      const q = m.k >= 0 ? ramp(m.k, 0.6, 0.75) : 1 - bump(m.act, 0.05, 0.75);
      grow(b.nut, 0.4 + 0.6 * q, 0, 0.6, 0.06);
      b.nut.position.y -= 0.3 * (1 - q);
      hinge(b.brolly, 'z', 0.3 * sin(m.act * 19) * Math.exp(-m.act * 4) + 0.03 * sin(m.t * 2), 0.13, 0.55, -0.02);
    },
    // clop, clip clop: two half shells, and somewhere there is a horse
    sound({ take, tail, dip }) {
      take(
        'coconut',
        0.55,
        (p) => {
          p.tone('sine', 380, 150, 0.05, 0.7);
          for (const [t, f, v] of [
            [0, 540, 1.3],
            [0.16, 805, 0.75],
            [0.25, 650, 0.9],
          ]) {
            p.struck('log', f, v, { dl: t, d: 0.9 });
            p.struck('wood', f * 1.9, v * 0.4, { dl: t });
          }
          p.room('box', 0.4);
        },
        1,
      );
      tail(0.2);
      dip(0.4, 0.3);
    },
    sounds: {
      // the nets are full, and they roll into place
      reload({ take }) {
        take(
          'coconut_reload',
          1.3,
          (p) => {
            p.struck('log', 260, 0.5, { rub: 0.5, d: 0.5 });
            p.drops('log', 470, 7, 1, { dl: 0.12, gap: 0.2, d: 0.7 });
            p.struck('log', 330, 1.1, { dl: 1, d: 0.9 });
            p.struck('log', 520, 0.7, { dl: 1.08 });
          },
          0.23,
        );
      },
      bonk({ take }) {
        take(
          'coconut_bonk',
          0.4,
          (p) => {
            p.struck('log', 560, 1.3, { d: 1.2, hard: 1.6 });
            p.struck('wood', 1180, 0.5);
            p.struck('log', 840, 0.5, { dl: 0.07 });
            p.struck('flesh', 120, 0.5);
            p.room('box', 0.5);
          },
          0.48,
        );
      },
      // in two: the halves rock on the floor, the milk runs out
      crack({ take, dip }) {
        take(
          'coconut_crack',
          1,
          (p) => {
            p.crack(1.4, 2200);
            p.noise('bandpass', 1500, 600, 0.07, 1.3, { grain: 2500 });
            p.struck('log', 300, 1.2);
            p.drop(56, 0.9, 0.25);
            p.room('box', 0.3);
            p.noise('lowpass', 2400, 500, 0.3, 0.5, { dl: 0.05, q: 3 });
            p.drops('log', 620, 8, 0.7, { dl: 0.26, gap: 0.13, d: 0.6 });
          },
          1.3,
        );
        dip(0.5, 0.3);
      },
    },
    limits: { loud: 0.74, reach: 20, extra: 1.8 },
    duel: 1,
    bot: { arc: [20, 2.5], feet: 1 },
    puff: { c: '#fff6e8', d: '#9fc24a', v: 17, n: 7, s: 0.32, life: 0.5, wide: 3 },
  },

  // squeaks from one monke to the next
  chicken: {
    cd: 0.62,
    clip: 5,
    rel: 1.45,
    kick: 13,
    shake: 0.16,
    punch: 0.3,
    range: 30,
    speed: 30,
    hit: 26,
    total: 90,
    stand: 'shotgun',
    fire(p, o, d, s, mine) {
      k.toss('chicken', p, o, d, s, mine);
      const at = k.muzzle(p, k.V());
      bits(at, 5, ['#e9b84c', '#f5d27a', '#ffffff'], 0.08, 3, 4);
      fog(at, 3, '#fff7e0', '#d9b77a', 0.2, 2);
    },
    shots: {
      chicken: {
        look: ['chicken.bird', 'bee', 0.85],
        cap: 16,
        push: 1,
        size: 0.5,
        start(s) {
          s.v.copy(s.d).multiplyScalar(31);
          s.v.y += 2;
          s.life = 3.6;
          s.r = 0.28;
          s.got = {};
          s.last = null;
          s.hit.push(s.by);
        },
        step(s, dt) {
          // sent back by somebody: now it may hit the one who shot it
          if (s.skip === null && s.hit[0] === s.by) {
            s.hit.shift();
          }
          s.v.y -= 16 * k.G.grav * dt;
          const h = k.sweep(s, dt);
          k.face(s, s.v);
          s.g.rotateZ(sin(s.t * 17) * 0.7);
          s.g.rotateX(sin(s.t * 23) * 0.25);
          const squash = bump(s.t - (s.boing ?? -9), 0, 0.22);
          s.g.scale.set(1 + 0.5 * squash, 1 + 0.5 * squash, 1 - 0.45 * squash);
          if ((s.tick -= dt) < 0) {
            s.tick = 0.09;
            if (Math.random() < 0.5) {
              bits(s.g.position, 1, ['#ffffff', '#ffe98a'], 0.07, 1, 1);
            }
          }
          if (h?.pl || h?.veh) {
            k.strike(s, h, 26, 9);
            s.boing = s.t;
            k.sound('chicken_squeak', s.p, { pitch: 1 + 0.08 * s.n });
            stars(s.p, 6, ['#ffd83d', '#ffffff'], 8);
            if (h.veh || ++s.n > 6) {
              return cluck(s);
            }
            s.skip = s.last = h.pl.id;
            s.at = s.t;
            if ((s.got[s.last] = (s.got[s.last] || 0) + 1) > 1) {
              s.hit.push(s.last);
            }
            if (!hop(s)) {
              s.v.multiplyScalar(-0.15);
              s.v.y = 8;
            }
          } else if (h?.wall) {
            if (++s.n > 6) {
              return cluck(s);
            }
            s.boing = s.t;
            k.sound('chicken_squeak', s.p, { vol: 0.7, pitch: 1.1 + 0.08 * s.n });
            if (!(s.t - s.at < 0.4)) {
              s.skip = s.hit.includes(s.by) ? s.by : '';
              s.last = null;
            }
            k.bounce(s, h.wall.n, 0.75, 0.9);
            s.p.addScaledVector(h.wall.n, 0.1);
            if (!hop(s) && h.wall.n.y > 0.5) {
              s.v.y = max(s.v.y, 6);
            }
          }
          if (s.t > s.life) {
            cluck(s);
          }
        },
        shot(s) {
          cluck(s);
        },
      },
    },
    look: {
      s: 0.31,
      p: [0.48, -0.5, -0.84],
      m: [0.14, 1.3],
      fl: 0,
      // shake the barn until one looks out
      load(t, v) {
        const b = bump(t);
        v.o.rz += (0.35 + 0.18 * sin(t * PI * 12)) * b;
        v.o.y += (0.04 + 0.03 * sin(t * PI * 12)) * b;
        v.o.rx -= 0.3 * b;
        v.lh.y += 0.2 * bump(t, 0.2, 0.7);
        v.lh.x -= 0.18 * abs(sin(t * PI * 6)) * b;
      },
      inspect(v, q, e) {
        v.o.x -= 0.22 * e;
        v.o.y += 0.1 * e;
        v.o.ry += (1.2 + 0.2 * sin(q * 24)) * e;
        v.o.rx -= 0.1 * e;
        v.lh.y -= 0.5 * e;
      },
    },
    hold: { p: [-0.38, 0.94, 0.24], s: 0.7, k: 1.4 },
    move(b, m) {
      const q = m.k >= 0 ? ramp(m.k, 0.7, 0.9) : ramp(m.act, 0.22, 0.5),
        look = 0.09 * max(0, sin(m.t * 2.1)) + 0.2 * bump(m.inspect);
      hinge(b.bird, 'z', 0.25 * sin(m.t * 3.3) * q, 0, 0.14, 0);
      b.bird.position.z = -0.75 * (1 - q) + look * q;
      b.q = (b.q || 0) + m.dt * (1 + 26 * Math.exp(-m.act * 2.2) * +(m.act < 3) + (m.k >= 0 ? 14 * bump(m.k) : 0));
      hinge(b.vane, 'y', b.q, 0, 0, -0.3);
    },
    // bok, baGAAAWK: rubber, and all its air goes out through the beak
    sound({ take }) {
      take(
        'chicken',
        0.6,
        (p) => {
          p.crack(1.2, 1800);
          p.blast(1500, 0.07, 1.3);
          p.struck('rubber', 150, 1.2, { d: 0.5 });
          p.say('oa', [520, 760], 0.065, 0.9, { size: 1.5, rough: 0.2 });
          p.say('aaeeu', [820, 1380, 1290, 1050, 560], 0.4, 0.8, { dl: 0.14, size: 1.45, rough: 0.45, breath: 0.15 });
        },
        1,
        { wild: 0.06 },
      );
    },
    sounds: {
      // it breathes in again, twice, and is offended
      reload({ take }) {
        take(
          'chicken_reload',
          1.3,
          (p) => {
            for (const t of [0, 0.42]) {
              p.say('ui', [620, 900], 0.3, 0.5, { dl: t, size: 1.5, breath: 1.2 });
              p.struck('rubber', 190, 0.5, { dl: t, rub: 0.2 });
            }
            p.say('oa', [560, 840, 600], 0.12, 1, { dl: 0.95, size: 1.45, rough: 0.4 });
            p.struck('flesh', 200, 0.5, { dl: 0.95 });
          },
          0.085,
        );
      },
      hit({ say }) {
        say('oe', [900, 700], 0.07, 0.075, { size: 1.5, rough: 0.3 });
      },
      squeak({ take }) {
        take(
          'chicken_squeak',
          0.3,
          (p) => {
            p.struck('rubber', 170, 0.6);
            p.say('iy', [1000, 1750, 1650], 0.09, 1, { size: 1.7 });
            p.say('ue', [1500, 760], 0.12, 0.8, { dl: 0.1, size: 1.6, breath: 0.4 });
          },
          0.14,
          { wild: 0.06 },
        );
      },
    },
    limits: { lim: [0.09, 5], loud: 0.31, extra: 3.9, feel: 'blunt' },
    duel: 1,
    bot: { arc: [16, 2] },
    puff: { c: '#ffd83d', d: '#ffffff', v: 20, n: 5, s: 0.18, g: 8, life: 0.6, wide: 3, star: 0 },
  },

  // cuts through people, rolls along floors, stays spinning in walls
  pizza: {
    cd: 0.34,
    clip: 8,
    rel: 1.3,
    kick: 8,
    shake: 0.09,
    punch: 0.16,
    range: 36,
    speed: 46,
    hit: 38,
    total: 90,
    fire(p, o, d, s, mine) {
      k.toss('pizza', p, o, k.scatter(d, 0.008 * (mine ? k.tight(p) : 1), k.rng(s), k.V()), s, mine);
      stars(k.muzzle(p, k.V()), 4, ['#ffe27a', '#ffffff'], 6);
    },
    shots: {
      pizza: {
        look: ['pizza.wheel', 'slice', 0.78],
        cap: 18,
        push: 1,
        start(s) {
          s.v.copy(s.d).multiplyScalar(46);
          s.life = 1.8;
          s.r = 0.26;
          s.turn = 0;
          s.cut = [];
        },
        step(s, dt) {
          s.turn += dt * (s.state ? 22 : 34);
          if (s.state && s.v.lengthSq() < 1) {
            s.g.rotation.set(0, s.yaw, 0);
            s.g.rotateX(s.turn);
            s.g.scale.setScalar(min(1, (s.life - s.t) * 5));
            if ((s.tick -= dt) < 0) {
              s.tick = 0.07;
              stars(s.p, 1, ['#ffcb1f'], 6);
              if (s.n++ % 5 == 0) {
                k.sound('pizza_saw', s.p, { vol: 0.35 });
              }
            }
            for (const q of k.G.targets()) {
              if (!q.alive || q.id === s.by || s.cut.includes(q.id) || k.gap(s.p, q) > 0.5) {
                continue;
              }
              s.cut.push(q.id);
              stars(s.p, 5, ['#ffcb1f', '#e5471f'], 7);
              if (s.mine) {
                k.hurt(q, 14, s.by, 'pizza', k.centre(q, k.V()).sub(s.p).setY(0.5).normalize(), { knock: 8 });
              }
            }
            if (s.t > s.life) {
              bits(s.p, 6, ['#ffcf3a', '#d4321f', '#d98a35'], 0.1, 3, 4);
              k.drop(s);
            }
            return;
          }
          s.state = 0;
          s.v.y -= 5 * k.G.grav * dt;
          const h = k.sweep(s, dt);
          s.yaw = Math.atan2(s.v.x, s.v.z);
          k.face(s, s.v);
          s.g.rotateX(s.turn);
          if ((s.tick -= dt) < 0) {
            s.tick = 0.05;
            bits(s.g.position, 1, ['#ffcf3a', '#ffe98a'], 0.06, 0.6, 0.6);
          }
          if (h?.pl || h?.veh) {
            k.strike(s, h, 27, 6, 1.4);
            k.sound('pizza_cut', s.p);
            bits(s.p, 5, ['#ffcf3a', '#e5471f', '#3fa845'], 0.1, 4, 5);
            if (h.veh || s.hit.push(h.pl.id) > 3) {
              return k.drop(s);
            }
          } else if (h?.wall) {
            if (h.wall.n.y > 0.5 && s.n < 9) {
              s.n++;
              k.bounce(s, h.wall.n, 0.3, 0.96);
              s.v.y = max(s.v.y, 0.6);
              stars(s.p, 3, ['#ffcb1f'], 6);
              if (s.n == 1) {
                k.sound('pizza_cut', s.p, { vol: 0.4, pitch: 1.4 });
              }
            } else {
              if (s.mine && h.wall.raw && h.wall.kind == 'block') {
                k.G.world?.chip?.(h.wall.raw, 27, true);
              }
              s.state = 1;
              s.v.set(0, 0, 0);
              s.life = s.t + 2.2;
              s.tick = s.n = 0;
              k.sound('pizza_saw', s.p);
              stars(s.p, 7, ['#ffcb1f', '#ffffff'], 9);
            }
          }
          if (s.t > s.life) {
            bits(s.p, 4, ['#ffcf3a', '#d98a35'], 0.1, 3, 3);
            k.drop(s);
          }
        },
      },
    },
    look: {
      s: 0.34,
      p: [0.47, -0.46, -0.8],
      m: [0.17, 1.45],
      fl: 0,
      // next one out of the box
      load(t, v) {
        const b = bump(t, 0, 0.95);
        v.o.rz -= 0.35 * b;
        v.o.ry += 0.25 * b;
        v.o.rx -= 0.2 * b;
        v.lh.y += 0.5 * bump(t, 0.08, 0.55);
        v.lh.z += 0.5 * bump(t, 0.4, 0.85) - 0.15 * bump(t, 0.05, 0.4);
        v.lh.y += 0.22 * bump(t, 0.45, 0.85);
      },
      inspect(v, q, e) {
        v.o.x -= 0.24 * e;
        v.o.y += 0.12 * e;
        v.o.ry += (1.15 + 0.2 * sin(q * 8)) * e;
        v.o.rz -= 0.2 * e;
        v.lh.y -= 0.5 * e;
      },
    },
    hold: { p: [-0.34, 0.95, 0.24], s: 0.74, k: 0.9 },
    move(b, m) {
      let picked2;
      if (m.fire) {
        picked2 = 30;
      } else if (m.inspect) {
        picked2 = 9;
      } else {
        picked2 = 2;
      }
      b.v = (b.v || 0) + (picked2 - (b.v || 0)) * min(1, m.dt * 6);
      b.q = ((b.q || 0) + b.v * m.dt) % (PI * 2);
      let picked3;
      if (m.k >= 0) {
        picked3 = ramp(m.k, 0.6, 0.8);
      } else if (m.act < 0.06) {
        picked3 = 0;
      } else {
        picked3 = ramp(m.act, 0.08, 0.24);
      }
      spinUp(b.wheel, b.q, picked3, 0, 0.17, 1.14);
    },
    // shwing ing ing ing: a cutter that spins
    sound({ take }) {
      take(
        'pizza',
        0.42,
        (p) => {
          p.tone('sine', 420, 190, 0.05, 1.1);
          p.noise('highpass', 7000, 4200, 0.03, 1.5);
          p.air(4300, 0.1, 0.6, { edge: 1, at: 0.3 });
          for (const [f, v] of [
            [2090, 0.5],
            [3270, 0.5],
            [4910, 0.3],
          ]) {
            p.tone('sine', f, f * 0.97, 0.34, v, { dl: 0.01, stay: 0.2, flut: [21, 0.92] });
          }
          p.noise('bandpass', 5200, 3800, 0.3, 0.5, { q: 3, flut: [21, 1] });
        },
        1,
      );
    },
    sounds: {
      // the dough goes up, comes down, and the wheel gets a spin
      reload({ take }) {
        take(
          'pizza_reload',
          1.2,
          (p) => {
            for (const [t, f] of [
              [0, 190],
              [0.3, 150],
              [0.58, 190],
            ]) {
              p.struck('flesh', f, 1, { dl: t, d: 1.3 });
              p.noise('bandpass', 1300, 500, 0.05, 0.8, { dl: t });
            }
            p.struck('steel', 1900, 0.6, { dl: 0.82, d: 0.4 });
            p.ticks(7, 0.035, 3600, 0.7, { dl: 0.82 });
          },
          0.15,
        );
      },
      hit({ struck }) {
        struck('steel', 2300, 0.18, { d: 0.12 });
      },
      cut({ take }) {
        take(
          'pizza_cut',
          0.35,
          (p) => {
            p.noise('highpass', 6200, 2400, 0.05, 1);
            p.struck('steel', 1750, 0.8, { d: 0.25, hard: 2 });
            p.noise('lowpass', 1500, 400, 0.13, 0.9, { dl: 0.03, q: 5 });
            p.struck('flesh', 190, 0.7, { dl: 0.02 });
          },
          0.25,
        );
      },
      // it eats into the wall
      saw({ take }) {
        take(
          'pizza_saw',
          0.36,
          (p) => {
            p.tone('sawtooth', 124, 108, 0.32, 0.7, { a: 0.02, stay: 0.5, fm: [2.7, 0.8, 0.8] });
            p.noise('bandpass', 3800, 3000, 0.32, 1, { a: 0.02, stay: 0.5, grain: 3500, flut: [41, 0.7] });
            p.struck('steel', 2400, 0.3, { rub: 0.28, d: 0.1 });
          },
          0.17,
        );
      },
    },
    limits: { loud: 0.28, lim: [0.07, 5], extra: 3.6, feel: 'blade' },
    duel: 1,
    bot: { arc: [5, 0], long: 1 },
    puff: { c: '#ffcf3a', d: '#e5471f', v: 30, n: 3, s: 0.17, g: 6, life: 0.35, wide: 2 },
  },

  // left, right and one from above
  fish: {
    cd: 0.27,
    kick: 2.5,
    shake: 0,
    punch: 0,
    range: 3.7,
    reach: 12,
    hit: 30,
    melee: 1,
    stand: 'glove',
    fire(p, o, d, s, mine) {
      const q = k.state(p),
        t = k.G.time,
        n = (q.slap = t >= q.slapT && t - q.slapT < 0.75 ? (q.slap + 1) % 3 : 0),
        lag = n == 2 ? 0.16 : 0.1;
      q.slapT = t;
      if (p.id === k.G.me) {
        slapN = n;
      }
      sweep(p, o, d, s, mine, lag - 0.07, [0.35, -0.35, 1.15][n], n ? -1 : 1);
      k.swing(p, mine, {
        dmg: n == 2 ? 30 : 18,
        knock: n == 2 ? 24 : 5,
        up: n == 2 ? 0.55 : 0.2,
        reach: 3.5,
        wide: 0.5,
        lag,
      });
      land(p, lag, 3.5, 0.5, (at, who) => {
        say(p, 'fish_slap', at, { pitch: [1, 1.12, 0.78][n] });
        feel(p, who, n == 2 ? 0.34 : 0.14);
        k.burst(k.puff, at, n == 2 ? 11 : 5, 5, 6, (i) => ({
          s: k.rr(0.08, 0.2),
          c: i % 2 ? '#8feaff' : '#ffffff',
          c2: '#4bb8ff',
          g: 16,
          life: 0.45,
        }));
        bits(at, n == 2 ? 6 : 2, ['#29b6c9', '#7fe3c8'], 0.07, 4, 5);
        if (n == 2) {
          k.G.fx?.splat?.(at, '#8feaff', 2.2);
          k.G.fx?.ring?.(at, 2, 0.22, '#8feaff', 0);
        }
      });
    },
    shots: { fish_arc: streak('#8feaff', 2.3) },
    look: {
      s: 0.36,
      p: [0.46, -0.42, -0.84],
      m: [0.1, 1.9],
      fl: 0,
      one: 1,
      pose(v) {
        inHand(v, pose(SLAPS[slapN], v.act));
      },
      draw(v, d) {
        v.o.y -= d * 0.6;
        v.o.rx += d * 0.8;
        v.o.rz += d * 1.4;
      },
      // it looks at you, you look at it
      inspect(v, q, e) {
        v.o.x -= 0.22 * e;
        v.o.y += 0.05 * e;
        v.o.ry += (1.3 + 0.25 * sin(q * 9)) * e;
        v.o.rx += 0.75 * e;
        v.o.rz += 0.1 * sin(q * 46) * bump(q, 0.4, 0.8);
      },
    },
    hold: {
      p: [-0.38, 0.96, 0.3],
      s: 0.78,
      k: 0.1,
      one: 1,
      act: others((o, fresh, gap) => {
        if (fresh) {
          o.n = gap < 0.75 ? ((o.n || 0) + 1) % 3 : 0;
        }
        return SLAPS[o.n || 0];
      }),
    },
    move(b, m) {
      const w = Math.exp(-m.act * 5),
        flap = 0.1 * sin(m.t * 5) + 0.8 * sin(m.t * 46) * (w + bump(m.inspect, 0.4, 0.8));
      hinge(b.jaw, 'x', 0.07 + 0.07 * sin(m.t * 3) + 0.55 * w * abs(sin(m.act * 24)), 0, -0.05, 1.4);
      hinge(b.finl, 'z', flap, 0.22, -0.06, 0.96);
      hinge(b.finr, 'z', -flap, -0.22, -0.06, 0.96);
    },
    // fwop op op: wet, heavy and not at all straight
    sound({ take }) {
      take(
        'fish',
        0.3,
        (p) => {
          p.air(480, 0.24, 0.6, { at: 0.4 });
          [
            [0, 225],
            [0.075, 180],
            [0.16, 145],
          ].forEach(([t, f], i) => {
            p.struck('flesh', f, 1, { dl: t, d: 0.9 });
            p.noise('lowpass', 2800 - i * 400, 600, 0.045, 1.6, { dl: t, q: 7 });
          });
        },
        1,
        { takes: 4, wild: 0.06 },
      );
    },
    sounds: {
      slap({ take }) {
        take(
          'fish_slap',
          0.5,
          (p) => {
            p.noise('highpass', 1900, 900, 0.025, 1.5, { a: 0.0005 });
            p.noise('lowpass', 4200, 300, 0.15, 1.5, { q: 1.5 });
            p.struck('flesh', 165, 1.2, { d: 1.5, hard: 2 });
            p.struck('skin', 230, 0.6, { d: 0.4 });
            for (let i = 0; i < 6; i++) {
              p.tone('sine', p.rr(500, 900), p.rr(1100, 2000), 0.035, 0.25, { dl: p.rr(0.07, 0.32), stay: 0.3 });
            }
          },
          0.58,
          { takes: 4, wild: 0.06 },
        );
      },
    },
    limits: { loud: 0.46, lim: [0.08, 4], extra: 1.2, feel: 'wet' },
    duel: 2,
    puff: { c: '#8feaff', d: '#4bb8ff', v: 9, n: 5, s: 0.18, g: 16, life: 0.5, wide: 5, star: 0 },
  },

  // the floor is not ready for this
  hammer: {
    cd: 1.15,
    kick: 4,
    shake: 0.05,
    punch: 0,
    range: 5,
    reach: 14,
    hit: 62,
    boom: 4,
    melee: 1,
    stand: 'plunger',
    fire(p, o, d, s, mine) {
      sweep(p, o, d, s, mine, 0.24, 1.2, -1);
      k.after(p, 0.34, (p) => gavel(p, mine));
    },
    shots: { hammer_arc: streak('#ffcb1f', 2.7) },
    bang(p, d, near) {
      const at = p.clone();
      k.sound('hammer_slam', p);
      k.G.fx?.shake?.(0.75 * near);
      k.G.fx?.punch?.(0.6 * near);
      at.y += 0.05;
      k.G.fx?.ring?.(at, d.r * 1.15, 0.34, '#fff3c0', 1);
      k.G.fx?.ring?.(at, d.r * 0.65, 0.24, '#ffcb1f', 1);
      k.G.fx?.splat?.(p, '#4a3f58', 2.4);
      for (let i = 0; i < 18; i++) {
        const a = (i / 18) * PI * 2;
        k.smoke(at, {
          v: k.V(cos(a) * 11, k.rr(0.5, 2.4), sin(a) * 11),
          drag: 4,
          s: k.rr(0.25, 0.5),
          c: '#fff6e8',
          c2: '#c9b199',
          op: 0.65,
          life: k.rr(0.4, 0.7),
        });
      }
      bits(at, 12, ['#8f8296', '#c9b199', '#ffcb1f'], 0.17, 6, 11);
      k.puff(at, { s: 0.8, heat: 1.4, life: 0.14 });
    },
    look: {
      s: 0.33,
      p: [0.42, -0.46, -0.88],
      m: [0.1, 1.8],
      fl: 0,
      pose(v) {
        inHand(v, pose(GAVEL, v.act));
        if (v.act > 0.34 && v.act < 0.6) {
          v.o.y += sin(v.act * 90) * 0.012 * (1 - ramp(v.act, 0.34, 0.6));
        }
      },
      draw(v, d) {
        v.o.y -= d * 0.8;
        v.o.rx += d * 1.5;
      },
      // silence!
      inspect(v, q, e) {
        const t = bump(q, 0.3, 0.42) + bump(q, 0.46, 0.58) + bump(q, 0.62, 0.74);
        v.o.x -= 0.2 * e;
        v.o.rx += 0.3 * e + 0.45 * t;
        v.o.ry += 0.35 * e;
        v.o.y -= 0.05 * t;
      },
    },
    hold: { p: [-0.3, 0.98, 0.34], s: 0.8, k: 0.1, act: others(() => GAVEL) },
    move(b, m) {
      const a = m.act;
      hinge(
        b.wig,
        'x',
        -0.28 * bump(a, 0.26, 0.38) + 0.5 * bump(a, 0.35, 0.62) - 0.14 * bump(a, 0.6, 0.85),
        0,
        0.3,
        1.5,
      );
      b.wig.position.y += 0.2 * bump(a, 0.35, 0.6);
    },
    // hup, hnnnngh: somebody can hardly lift it
    sound({ take }) {
      take(
        'hammer',
        0.66,
        (p) => {
          p.struck('log', 190, 0.8);
          p.say('a', [130, 100], 0.07, 0.9, { rough: 0.5, breath: 1.2, size: 0.8 });
          p.say('nyiia', [112, 128, 176, 214, 120], 0.42, 1.3, { dl: 0.19, rough: 0.6, breath: 0.3, size: 0.9 });
          p.air(300, 0.45, 0.4, { dl: 0.1, at: 0.8 });
        },
        1,
      );
    },
    sounds: {
      // bam. Order, order
      slam({ take, tail, dip }) {
        take(
          'hammer_slam',
          1.2,
          (p) => {
            p.crack(1.2, 1600);
            p.struck('log', 118, 1.5, { d: 1.6, hard: 2 });
            p.struck('wood', 330, 1.1, { d: 2 });
            p.drop(37, 1, 0.6, { dirt: 6 });
            p.blast(2400, 0.35, 0.8, { dirt: 4 });
            p.drops('stone', 480, 6, 0.4, { dl: 0.1, gap: 0.06 });
            for (const t of [0.36, 0.54]) {
              p.struck('log', 290, 0.9, { dl: t, hard: 2 });
              p.struck('wood', 640, 0.6, { dl: t });
            }
            p.room('hall', 0.25);
          },
          1.3,
        );
        tail(0.5);
        dip(0.25, 0.6);
      },
      whiff({ take }) {
        take(
          'hammer_whiff',
          0.4,
          (p) => {
            p.struck('log', 235, 1.3, { hard: 2, d: 1.5 });
            p.struck('wood', 560, 1);
            p.noise('lowpass', 2400, 500, 0.05, 0.7);
            p.room('box', 0.3);
          },
          0.77,
        );
      },
    },
    limits: { loud: 0.44, prio: 1.5, reach: 20, extra: 2.2, feel: 'heavy' },
    duel: 2,
    puff: { c: '#fff6e8', d: '#c9b199', v: 10, n: 9, s: 0.3, life: 0.5, wide: 6, cd: 0.9 },
  },

  // holds still in front of you for a moment: whatever comes, goes back
  pan: {
    cd: 0.5,
    kick: 3,
    shake: 0,
    punch: 0,
    range: 3.6,
    reach: 12,
    hit: 38,
    melee: 1,
    stand: 'glove',
    fire(p, o, d, s, mine) {
      sweep(p, o, d, s, mine, 0.05, -0.5, 1);
      k.swing(p, mine, { dmg: 38, knock: 17, up: 0.35, reach: 3.4, wide: 0.5, lag: 0.12 });
      land(p, 0.12, 3.4, 0.5, (at, who) => {
        say(p, 'pan_bong', at, { pitch: who ? 1 : 1.25 });
        feel(p, who, 0.3);
        stars(at, 9, ['#ffffff', '#c3cbe0', '#ffcb1f'], 11);
        k.G.fx?.ring?.(at, 1.7, 0.24, '#ffffff', 0);
        k.G.fx?.ring?.(at, 2.6, 0.36, '#c3cbe0', 0);
        bits(at, 3, ['#ffffff', '#ffb31f'], 0.09, 3, 6);
      });
      back(p, [0, 0.05, 0.1, 0.15, 0.2, 0.25, 0.3, 0.35], 4.2, 0.3, 1.35, (s) => {
        say(p, 'pan_bong', s.p, { pitch: 1.5 });
        feel(p, null, 0.25);
        k.G.fx?.ring?.(s.p, 1.8, 0.25, '#ffcb1f', 0);
        stars(s.p, 8, ['#ffcb1f', '#ffffff'], 11);
      });
    },
    shots: { pan_arc: streak('#c3cbe0', 2) },
    look: {
      s: 0.37,
      p: [0.46, -0.42, -0.84],
      m: [0, 1.3],
      fl: 0,
      one: 1,
      pose(v) {
        inHand(v, pose(PAN, v.act));
      },
      draw(v, d) {
        v.o.y -= d * 0.55;
        v.o.rx += d * 1.2;
        v.o.rz -= d * 1.2;
      },
      // flip it
      inspect(v, q, e) {
        v.o.x -= 0.2 * e;
        v.o.rx += (0.85 - 0.5 * bump(q, 0.35, 0.5)) * e;
        v.o.y += 0.12 * bump(q, 0.34, 0.5);
        v.o.ry += 0.25 * e;
      },
    },
    hold: { p: [-0.36, 0.98, 0.32], s: 0.8, k: 0.1, one: 1, act: others(() => PAN) },
    move(b, m) {
      const up = bump(m.act, 0.12, 0.62) * 0.5 + bump(m.inspect, 0.4, 0.78) * 1.1,
        a = m.act < 0.7 ? ramp(m.act, 0.14, 0.6) : ramp(m.inspect, 0.42, 0.76);
      hinge(b.egg, 'x', a * PI * 2, 0, 0.03, 1.26);
      b.egg.position.y += up + 0.008 * sin(m.t * 9);
    },
    // wow wow wow: a big flat thing that bends in the air
    sound({ take }) {
      take(
        'pan',
        0.36,
        (p) => {
          p.air(1100, 0.27, 0.6, { at: 0.55 });
          for (const [f, v] of [
            [349, 0.6],
            [698, 0.45],
            [1130, 0.25],
          ]) {
            p.tone('sine', f, f * 1.15, 0.3, v, { a: 0.03, stay: 0.5, flut: [13, 0.97] });
          }
          p.struck('tin', 1400, 0.15, { d: 0.5 });
        },
        1,
      );
    },
    sounds: {
      bong({ take, dip }) {
        take(
          'pan_bong',
          1.1,
          (p) => {
            p.crack(1, 3200);
            p.struck('tin', 262, 1.2, { d: 3.5, hard: 1.5 });
            p.struck('tin', 571, 0.8, { d: 3 });
            p.struck('bell', 393, 0.9, { d: 0.35 });
            p.drop(74, 0.6, 0.13);
            p.struck('flesh', 130, 0.6);
            p.tone('sine', 264, 262, 0.8, 0.35, { flut: [7, 0.6] });
          },
          0.44,
          { rv: 0.25 },
        );
        dip(0.55, 0.3);
      },
    },
    limits: { loud: 0.31, lim: [0.09, 4], extra: 1.5 },
    duel: 2,
    puff: { c: '#ffffff', d: '#c3cbe0', v: 8, n: 4, s: 0.2, life: 0.3, wide: 5 },
  },

  // wind up and let go. Full swings send people and rockets out of the park
  bat: {
    cd: 0.36,
    charge: { full: 0.5, keep: 0.3 },
    kick: 4,
    shake: 0,
    punch: 0,
    range: 4,
    reach: 13,
    hit: 62,
    push: 44,
    melee: 1,
    stand: 'plunger',
    fire(p, o, d, s, mine, x) {
      x = k.clamp(+x || 0.15, 0.15, 1);
      sweep(p, o, d, s, mine, 0.03, 0.22, 1);
      k.swing(p, mine, { dmg: 20 + 42 * x, knock: 12 + 32 * x, up: 0.35 + 0.3 * x, reach: 3.9, wide: 0.45, lag: 0.1 });
      land(p, 0.1, 3.9, 0.45, (at, who) => {
        say(p, who && x > 0.9 ? 'bat_homer' : 'bat_crack', at, { pitch: 1.2 - 0.25 * x });
        feel(p, who, 0.15 + 0.4 * x);
        stars(at, (6 + 8 * x) | 0, ['#ffcb1f', '#ffffff', '#ff8a1e'], 9 + 7 * x);
        k.puff(at, { s: 0.4 + 0.5 * x, heat: 1.5, life: 0.13 });
        if (x > 0.9) {
          k.G.fx?.ring?.(at, 3, 0.3, '#ffcb1f', 0);
          fog(at, 5, '#fff6e8', '#c9b199', 0.3, 4);
        }
      });
      back(p, [0.05, 0.09, 0.13], 5, 0.35, 1.3 + 0.7 * x, (s) => {
        say(p, 'bat_homer', s.p);
        feel(p, null, 0.4);
        k.G.fx?.ring?.(s.p, 2.6, 0.3, '#ffcb1f', 0);
        stars(s.p, 12, ['#ffcb1f', '#ffffff'], 14);
      });
    },
    shots: { bat_arc: streak('#a98bff', 2.6) },
    look: {
      s: 0.35,
      p: [0.43, -0.44, -0.86],
      m: [0, 2],
      fl: 0,
      pose(v) {
        if (!(v.charge > 0)) {
          return inHand(v, pose(HOMER, v.act));
        }
        const c = ease(v.charge * 1.7);
        inHand(v, mix(BAT, WOUND, c));
        v.o.x += sin(v.t * 57) * 0.007 * v.charge;
        v.o.rz += sin(v.t * 19) * 0.05 * c;
      },
      draw(v, d) {
        v.o.y -= d * 0.6;
        v.o.rx -= d * 0.6;
        v.o.rz += d * 2.2;
      },
      // a twirl
      inspect(v, q, e) {
        v.o.x -= 0.2 * e;
        v.o.rx += 0.35 * e;
        v.o.rz += PI * 4 * ease(k.clamp((q - 0.2) / 0.6, 0, 1));
        v.o.y += 0.05 * e;
      },
    },
    hold: { p: [-0.3, 1, 0.32], s: 0.8, k: 0.1, act: others(() => HOMER) },
    move(b, m) {
      const w = Math.exp(-m.act * 3.2) * +(m.act < 2),
        q = 0.15 + 0.1 * sin(m.t * 2.2) + (0.95 * w + 0.5 * bump(m.inspect)) * sin(m.t * 34) + 0.7 * (m.charge || 0);
      hinge(b.wingl, 'z', q, 0.15, 0, 0);
      hinge(b.wingr, 'z', -q, -0.15, 0, 0);
    },
    // fwip, and something in it says eek
    sound({ take }) {
      take(
        'bat',
        0.26,
        (p) => {
          p.air(1350, 0.14, 1, { at: 0.7, q: 2 });
          for (const [t, f] of [
            [0.09, 5200],
            [0.15, 6100],
          ]) {
            p.tone('sine', f, f * 0.76, 0.045, 0.7, { dl: t, stay: 0.3, fm: [0.5, 0.12] });
          }
        },
        1,
        { takes: 4 },
      );
    },
    sounds: {
      // hands twist on the grip
      charge({ take }) {
        take(
          'bat_charge',
          0.6,
          (p) => {
            for (const [t, f] of [
              [0, 150],
              [0.2, 190],
              [0.38, 240],
            ]) {
              p.struck('rubber', f, 0.8, { dl: t, rub: 0.12, d: 0.4 });
            }
            p.air(500, 0.55, 0.5, { at: 0.95 });
            p.tone('sine', 5600, 4700, 0.04, 0.1, { dl: 0.3, fm: [0.5, 0.12] });
          },
          0.074,
        );
      },
      crack({ take }) {
        take(
          'bat_crack',
          0.7,
          (p) => {
            p.crack(1.3, 2600);
            p.struck('wood', 820, 1.4, { d: 2.4, hard: 2 });
            p.struck('log', 360, 0.8, { d: 0.8 });
            p.struck('flesh', 110, 0.5);
            p.room('hall', 0.16);
          },
          0.38,
        );
      },
      // out of the park, and everybody saw it
      homer({ take, tail, dip }) {
        take(
          'bat_homer',
          1.3,
          (p) => {
            p.crack(1.5, 2200);
            p.struck('wood', 760, 1.5, { d: 2.6, hard: 2 });
            p.struck('log', 300, 1.1);
            p.drop(60, 0.9, 0.25);
            p.room('hall', 0.2);
            for (const f of [196, 233, 294, 370]) {
              p.say('oaao', [f * 0.9, f * 1.15, f], 0.85, 0.16, {
                dl: 0.2 + p.rr(0, 0.08),
                breath: 0.9,
                size: p.rr(0.9, 1.15),
              });
            }
          },
          1.3,
        );
        tail(0.5);
        dip(0.35, 0.5);
      },
    },
    limits: { loud: 0.3, lim: [0.08, 4], prio: 1.2, extra: 2.1 },
    duel: 2,
    puff: { c: '#a98bff', d: '#ffcb1f', v: 12, n: 5, s: 0.22, life: 0.35, wide: 5, cd: 0.5 },
  },

  // out on its string, hangs there and bites, and pulls people along on the way home
  yoyo: {
    cd: 1.05,
    kick: 3,
    shake: 0.03,
    punch: 0.05,
    range: 9.5,
    speed: 40,
    reach: 20,
    hit: 24,
    total: 118,
    stand: 'glove',
    fire(p, o, d, s, mine) {
      k.add('yoyo', p.id, mine, o, d, s);
      k.smoke(k.muzzle(p, k.V()), { s: 0.1, op: 0.35, life: 0.2 });
    },
    shots: {
      yoyo: {
        cap: 10,
        stays: 1,
        make(g) {
          const m = k.G.assets.mesh('yoyo.disc'),
            r = new k.THREE.Group();
          m.castShadow = false;
          g.m = new k.THREE.Group();
          g.m.add(m);
          g.add(g.m);
          const strands: [string, number][] = [
            ['#1c1230', 0.045],
            ['#fff6e6', 0.022],
          ];
          for (const [c, w] of strands) {
            r.add(
              new k.THREE.Mesh(
                k.shared('string' + w, () =>
                  new k.THREE.CylinderGeometry(w, w, 1, 6).rotateX(PI / 2).translate(0, 0, 0.5),
                ),
                w > 0.03 ? k.EDGE : k.basic(c),
              ),
            );
          }
          g.rope = g.extra = r;
        },
        start(s) {
          s.got = {};
          s.turn = 0;
        },
        step(s, dt) {
          const o = k.owner(s),
            t = s.t;
          if (!o?.alive || t > 0.92) {
            return k.drop(s);
          }
          const eye = k.eyeOf(o, k.V()),
            d = k.aimOf(o, k.V()),
            w = k.rayWorld(eye, d, 9.4),
            reach = w.kind == 'none' ? 9 : min(9, max(0.7, w.t - 0.4)),
            who = k.rayPlayers(eye, d, reach, s.by, 0.3),
            from = s.p.clone();
          // it stops at whoever is in the way
          const far = who ? max(0.7, who.t) : reach;
          let out;
          if (t < 0.2) {
            out = sin(((t / 0.2) * PI) / 2);
          } else if (t < 0.66) {
            out = 1;
          } else {
            out = 1 - ease((t - 0.66) / 0.26);
          }
          const to = k
            .V()
            .copy(eye)
            .addScaledVector(d, min(9 * out, far));
          to.y -= 0.25 * (1 - out);
          if (t > 0.2 && t < 0.66) {
            to.y += 0.18 * sin(t * 30);
          }
          if (!who && reach < 9 * out && !s.n++) {
            stars(to, 6, ['#ffcb1f', '#ffffff'], 8);
            k.sound('yoyo_tok', to, { vol: 0.7, pitch: 0.8 });
          }
          let picked4;
          if (t < 0.2) {
            picked4 = 60;
          } else if (t < 0.66) {
            picked4 = 11;
          } else {
            picked4 = 26;
          }
          s.p.lerp(to, min(1, dt * picked4));
          s.turn += dt * (t < 0.66 ? 42 : -42);
          if (t > 0.2 && t < 0.66 && (s.tick -= dt) < 0) {
            s.tick = 0.05;
            stars(s.p, 1, [s.n % 2 ? '#a98bff' : '#ffcb1f'], 6);
          }
          // once on the way out, a few bites while it hangs, once on the way back
          let part;
          if (t < 0.2) {
            part = 0;
          } else if (t < 0.66) {
            part = 1 + min(3, ((t - 0.2) / 0.115) | 0);
          } else {
            part = 9;
          }
          const step = from.distanceTo(s.p),
            n = Math.ceil(step / 0.5) || 1,
            at = k.V();
          for (const q of k.G.targets()) {
            if (!q.alive || q.id === s.by || s.got[q.id] === part || k.riding(q)) {
              continue;
            }
            let hit = false;
            for (let i = 1; i <= n && !hit; i++) {
              hit = k.gap(at.copy(from).lerp(s.p, i / n), q) < 0.5;
            }
            if (!hit) {
              continue;
            }
            s.got[q.id] = part;
            stars(at, part && part < 9 ? 3 : 7, ['#ffcb1f', '#a98bff', '#ffffff'], 9);
            k.sound('yoyo_tok', at, { vol: part && part < 9 ? 0.6 : 1, pitch: 1 + 0.1 * min(part, 5) });
            if (s.mine) {
              let picked5;
              if (part) {
                if (part < 9) {
                  picked5 = 9;
                } else {
                  picked5 = 16;
                }
              } else {
                picked5 = 24;
              }
              let knock;
              if (part) {
                if (part < 9) {
                  knock = 1.5;
                } else {
                  knock = 15;
                }
              } else {
                knock = 7;
              }
              k.hurt(q, picked5, s.by, 'yoyo', part < 9 ? k.V(d.x, max(d.y, 0.15), d.z) : k.V(-d.x, 0.35, -d.z), {
                knock,
              });
            }
          }
          const c = s.got.car !== part && k.hitCar(from, d, step + 0.3, s.by);
          if (c) {
            s.got.car = part;
            stars(s.p, 5, ['#ffcb1f'], 9);
            k.sound('yoyo_tok', s.p);
            if (s.mine) {
              k.hurtVehicle(c.v, part ? 9 : 24, s.by, 'yoyo');
            }
          }
        },
        draw(s) {
          const o = k.owner(s);
          if (!o) {
            return;
          }
          k.rope(s);
          s.g.rotation.set(0, o.yaw + PI, 0);
          s.g.rotateX(s.turn);
          s.g.scale.setScalar(min(1.15, 0.7 + s.t * 5));
        },
      },
    },
    look: {
      s: 0.35,
      p: [0.45, -0.42, -0.82],
      m: [0.3, 0.78],
      fl: 0,
      one: 1,
      pose(v) {
        inHand(v, pose(TOSS, v.act));
        if (v.act > 0.14 && v.act < 0.62) {
          v.o.x += sin(v.t * 70) * 0.006;
          v.o.y += sin(v.t * 61) * 0.006;
        }
      },
      inspect(v, q, e) {
        v.o.x -= 0.2 * e;
        v.o.y += 0.16 * e;
        v.o.ry += 0.9 * e;
        v.o.rx -= 0.1 * e + 0.15 * abs(sin(q * PI * 4)) * e;
      },
    },
    hold: { p: [-0.34, 0.98, 0.42], s: 0.74, k: 0.5, one: 1, act: others(() => TOSS) },
    move(b, m) {
      const t = m.act;
      let v;
      if (t < 0.2) {
        v = -44;
      } else if (t < 0.66) {
        v = 3;
      } else if (t < 0.95) {
        v = 38;
      } else if (m.inspect) {
        v = 10 * sin(m.inspect * PI * 8);
      } else {
        v = 0;
      }
      b.q = (b.q || 0) + v * m.dt;
      hinge(b.crank, 'x', b.q, 0, 0.14, -0.02);
      spinUp(b.disc, b.q, t < 0.9 ? 0 : ramp(t, 0.88, 1.02), 0, 0.1, 1.02);
      // down and up again while you look at it
      b.disc.position.y -= m.inspect ? 0.75 * abs(sin(m.inspect * PI * 4)) : 0.03 * (1 + sin(m.t * 3));
    },
    // zzzip down, hummm, zip up, tock
    sound({ take }) {
      take(
        'yoyo',
        1.1,
        (p) => {
          p.pluck(147, 0.3, 0.7, { soft: 0.3 });
          p.struck('plastic', 420, 0.6);
          p.tone('sawtooth', 170, 720, 0.17, 0.4, { a: 0.01, stay: 0.6, lp: 2600 });
          p.noise('bandpass', 1500, 4800, 0.17, 0.9, { a: 0.02, stay: 0.6, q: 2.5, grain: 6000 });
          p.tone('triangle', 392, 370, 0.46, 0.5, { dl: 0.19, a: 0.03, stay: 0.7, flut: [23, 0.8] });
          p.tone('triangle', 588, 555, 0.46, 0.25, { dl: 0.19, a: 0.03, stay: 0.7, flut: [23, 0.8] });
          p.tone('sawtooth', 240, 1150, 0.22, 0.4, { dl: 0.68, a: 0.02, stay: 0.7, lp: 3000 });
          p.noise('bandpass', 1800, 6000, 0.22, 0.9, { dl: 0.68, a: 0.04, stay: 0.7, q: 2.5, grain: 6000 });
          p.struck('plastic', 270, 1.3, { dl: 0.92, d: 1.5 });
          p.struck('flesh', 240, 1, { dl: 0.92 });
        },
        1,
      );
    },
    sounds: {
      tok({ take }) {
        take(
          'yoyo_tok',
          0.3,
          (p) => {
            p.struck('plastic', 1150, 1.3, { d: 2.5, hard: 2 });
            p.pluck(220, 0.22, 0.9, { soft: 0.2, bend: 0.3 });
            p.struck('flesh', 170, 0.5);
          },
          0.45,
        );
      },
    },
    limits: { loud: 0.33, lim: [0.1, 4], extra: 3.9 },
    duel: 1,
    puff: { c: '#ffcb1f', d: '#a98bff', v: 24, n: 3, s: 0.17, life: 0.3, wide: 2, cd: 0.6 },
  },

  // left asks, right insists
  gloves: {
    cd: 0.2,
    kick: 1.5,
    shake: 0,
    punch: 0,
    range: 3.6,
    reach: 12,
    hit: 20,
    melee: 1,
    stand: 'glove',
    fire(p, o, d, s, mine) {
      const left = !!p.side;
      k.add('gloves_arc', p.id, mine, o, d, s, { lag: 0, tilt: left ? -0.25 : 0.25, dir: left ? -1 : 1 });
      k.smoke(k.muzzle(p, k.V()), { s: 0.1, op: 0.3, life: 0.18 });
      if (mine && Math.hypot(p.v.x, p.v.z) < 13) {
        // step into it when somebody is there
        const q = k.prey(o, p.id, 7, d),
          l = q && q.p.distanceTo(p.p);
        if (q && l > 1.7) {
          k.shove(p, k.V(d.x, 0, d.z).setLength(min(5.3, l * 1.6)));
        }
      }
      k.swing(p, mine, {
        dmg: left ? 14 : 20,
        knock: left ? 3 : 13,
        up: left ? 0.1 : 0.4,
        reach: 3.2,
        wide: 0.5,
        lag: 0.07,
      });
      land(p, 0.07, 3.2, 0.5, (at, who) => {
        say(p, left ? 'gloves_jab' : 'gloves_cross', at);
        feel(p, who, left ? 0.1 : 0.24);
        stars(at, left ? 4 : 8, left ? ['#4be1ff', '#ffffff'] : ['#ff5a6a', '#ffcb1f'], left ? 7 : 10);
        k.puff(at, { s: left ? 0.28 : 0.45, c: '#ffffff', c2: left ? '#4be1ff' : '#ffb01f', life: 0.14 });
        if (!left) {
          k.G.fx?.ring?.(at, 1.6, 0.2, '#ffcb1f', 0);
        }
      });
    },
    shots: { gloves_arc: streak('#ffb0b8', 1.5) },
    look: {
      s: 0.33,
      p: [0.38, -0.38, -0.78],
      m: [0.05, 0.95],
      fl: 0,
      // guard up, never quite still
      pose(v) {
        v.o.rx -= 0.3;
        v.o.ry += 0.22;
        v.o.y += 0.014 * sin(v.t * 7);
        v.o.x += 0.01 * sin(v.t * 3.5);
      },
      draw(v, d) {
        v.o.y -= d * 0.6;
        v.o.z += d * 0.2;
        v.o.rx -= d * 0.8;
      },
      // bump them together
      inspect(v, q, e) {
        const c = bump(q, 0.25, 0.4) + bump(q, 0.42, 0.57) + bump(q, 0.6, 0.8);
        v.o.ry += 0.75 * e;
        v.o.y += 0.1 * e;
        v.o.x -= 0.11 * c;
        v.o.rx -= 0.1 * e;
      },
    },
    hold: {
      p: [-0.34, 1.02, 0.52],
      s: 0.62,
      k: 0.2,
      act(t, out) {
        out.rx = -0.15;
      },
    },
    move(b, m) {
      const q = ramp(m.act, 0.02, 0.075) - ramp(m.act, 0.11, 0.32),
        w = bump(m.act, -0.03, 0.05),
        g = b.sleeve.parent;
      if (m.first) {
        // the whole hand goes, one at a time
        const h = g.parent,
          s = h.position.x < 0 ? -1 : 1;
        h.position.x -= s * (0.3 * q - 0.07 * w);
        h.position.y += 0.17 * q - 0.04 * w;
        h.position.z -= 0.52 * q - 0.12 * w;
        h.rotation.x += 0.3 * q;
        h.rotation.y -= s * 0.14 * q;
        h.rotation.z -= s * 1 * q;
        h.scale.multiplyScalar(1 + 0.4 * q);
        h.updateMatrix();
        return;
      }
      // from afar a long stripy arm tells the story
      const z = 1 + (1.15 * q) / 0.16;
      g.position.z = 1.15 * q - 0.15 * w;
      g.scale.setScalar(1 + 0.3 * q);
      b.sleeve.scale.z = z;
      b.sleeve.position.z = -0.04 * (1 - z);
    },
    // tss, hup: a boxer breathes out with every punch
    sound({ take, streak }) {
      if (streak(0.5) % 2) {
        take(
          'gloves_hup',
          0.16,
          (p) => {
            p.noise('bandpass', 1500, 1100, 0.03, 0.6);
            p.say('ao', [230, 165], 0.085, 1, { breath: 1.6, rough: 0.3 });
            p.air(900, 0.12, 0.5);
          },
          1,
          { takes: 4 },
        );
      } else {
        take(
          'gloves_tss',
          0.16,
          (p) => {
            p.noise('highpass', 6400, 4800, 0.09, 1, { a: 0.004, stay: 0.3 });
            p.noise('bandpass', 3200, 2400, 0.05, 0.9, { a: 0.002 });
            p.air(1400, 0.11, 0.5);
          },
          1,
          { takes: 4 },
        );
      }
    },
    sounds: {
      // leather: a small flat one, and the one he waited for
      jab({ take }) {
        take(
          'gloves_jab',
          0.2,
          (p) => {
            p.noise('bandpass', 2400, 1000, 0.025, 1.2, { a: 0.0005 });
            p.struck('flesh', 290, 1, { hard: 2 });
            p.struck('skin', 240, 0.7, { d: 0.25 });
          },
          1.3,
          { takes: 4 },
        );
      },
      cross({ take, dip }) {
        take(
          'gloves_cross',
          0.6,
          (p) => {
            p.crack(1.5, 1400);
            p.noise('bandpass', 1500, 420, 0.1, 2.4, { a: 0.0008, q: 0.7 });
            p.struck('flesh', 175, 1.3, { d: 2, hard: 2 });
            p.struck('skin', 92, 0.5, { d: 0.5 });
            p.room('box', 0.45);
            p.struck('bell', 1320, 0.22, { dl: 0.05, d: 0.2 });
          },
          0.85,
        );
        dip(0.6, 0.2);
      },
    },
    limits: { loud: 0.28, lim: [0.06, 5], extra: 1.9 },
    duel: 2,
    puff: { c: '#ffffff', d: '#ffb01f', v: 12, n: 3, s: 0.22, life: 0.22, wide: 4, cd: 0.2 },
  },
};
// The gavel comes down. Near the floor everybody around the spot is thrown up, high above it only the head counts
function gavel(p, mine) {
  const G = k.G,
    at = k
      .V(-sin(p.yaw), 0, -cos(p.yaw))
      .multiplyScalar(2.3 * p.scale)
      .add(p.p);
  const w = k.rayWorld(k.eyeOf(p, k.V()), k.V(-sin(p.yaw), 0, -cos(p.yaw)), 2.8);
  if (w.kind != 'none') {
    at.lerp(p.p, k.clamp((2.9 - w.t) / 2.3, 0, 1));
  }
  at.y = G.world?.ground?.(at.x, at.z, p.p.y + 1.2) ?? 0;
  if (p.p.y - at.y > 2.4) {
    k.swing(p, mine, { dmg: 62, knock: 20, up: -0.6, reach: 4, wide: 0.4 });
    land(p, 0, 4, 0.4, (q, who) => {
      say(p, 'hammer_whiff', q);
      feel(p, who, 0.4);
      stars(q, 9, ['#ffcb1f', '#ffffff'], 11);
    });
    return;
  }
  if (!mine) {
    return;
  }
  at.y += 0.15;
  k.explode(at, 4, 0, p.id, 'hammer');
  const c = k.V(),
    top = k.V().copy(at);
  top.y += 0.8;
  for (const q of G.targets()) {
    if (!q.alive || q.id === p.id) {
      continue;
    }
    const l = Math.hypot(q.p.x - at.x, q.p.z - at.z),
      y = q.p.y - at.y,
      r = max(0, l - 0.6 * q.scale);
    if (r > 4 || y < -1.5 || y > (l < 1.7 ? 3 : 1.3)) {
      continue;
    }
    k.centre(q, c).sub(top);
    const far = c.length();
    if (k.rayWorld(top, c.divideScalar(far || 1), far).t < far - 1.2) {
      continue;
    }
    const f = 1 - ramp(r, 0.9, 4);
    c.set(q.p.x - p.p.x, 0, q.p.z - p.p.z).normalize().y = 1.5;
    k.hurt(q, 28 + 34 * f, p.id, 'hammer', c.normalize(), { knock: 17 + 12 * f });
  }
  for (const v of G.vehicles?.list || []) {
    if (v.p && !v.dead && v.p.distanceTo(at) < 4 + (v.r || 1.4)) {
      k.hurtVehicle(v, 62, p.id, 'hammer');
    }
  }
}
