// Pack g: the loud ones. Three streak items and the nuke launcher. What every field means is in README.md
// Loaded by guns/index.ts into MORE. The triggers call fire() on every screen (mine = this page simulates the shooter),
// the view model and other players' hands use look, hold and move, the audio uses sound and sounds.
// Careful: damage, pushes and status only where mine is true; chance only from k.rng(seed), or screens disagree. State of a
// pack that outlives a shot has to be dropped in its clear() (new round, new match). A new weapon also needs its line in
// the .names.ts, its models and, for its numbers, an honest hit (the network guard refuses more).
import { kit as k } from './kit.ts';
const { sin, cos, sqrt, hypot, min, max, PI } = Math;

// the way it was thrown, flat on the ground
function ahead(s) {
  const l = hypot(s.d.x, s.d.z);
  s.ax = l > 0.01 ? s.d.x / l : 0;
  s.az = l > 0.01 ? s.d.z / l : 1;
}
// what falls stays on the map, however big it is
const inside = (v, a) => {
  const e = (k.G.world?.bounds?.[a] || 35) - 1;
  return k.clamp(v, -e, e);
};
const floor = (x, z, y) => k.G.world?.ground?.(x, z, y) ?? 0;
const deep = () => k.G.world?.map?.deep || 0;
// what comes from the sky starts under the lid of an indoor map, where it can be seen
export const sky = (y) => min(y, (k.G.world?.map?.roof ?? 1e9) - 1);
// The nearest place worth hitting: things lie on water, and nothing is thrown away on the void under a sky map
export function land(v) {
  const W = k.G.world;
  // the little stage of the locker has no edges and no hazards
  if (!W?.bounds) {
    v.y = floor(v.x, v.z, v.y + 0.4);
    return v;
  }
  const own = max(v.y, deep()) + 0.4;
  for (let r = 0; r <= 35; r += 2.5) {
    for (let i = 0; i < (r ? 12 : 1); i++) {
      const x = v.x + cos((i * PI) / 6) * r,
        z = v.z + sin((i * PI) / 6) * r;
      if (Math.abs(x) >= W.bounds.x || Math.abs(z) >= W.bounds.z) {
        continue;
      }
      // further out, anything up to a roof will do
      const h = r ? 60 : own,
        y = W.float?.(x, z, h) ?? floor(x, z, h);
      if (!W.hazard?.(x, y + 0.02, z)) {
        return v.set(x, y, z);
      }
    }
  }
  v.y = floor(v.x, v.z, own);
  return v;
}
// a word over a place, for everybody
export const shout = (text, p, colour = '#ffcb1f') =>
  k.G.fx?.pop?.(text, { x: p.x, y: p.y + 2.5, z: p.z }, 34, colour, true);
// a thrown marker: flies in an arc, slides off walls, and stays where it comes down
function thrown(s, speed, sound) {
  s.v.copy(s.d).multiplyScalar(speed);
  s.v.y += 5;
  s.life = 12;
  s.r = 0.25;
  ahead(s);
  k.sound(sound, s.p);
}
function landing(s, dt) {
  s.v.y -= 20 * k.G.grav * dt;
  const h = k.sweep(s, dt);
  s.g.rotation.x += dt * 9;
  if (h?.wall && h.wall.n.y < 0.5) {
    return k.bounce(s, h.wall.n, 0.3, 0.4);
  }
  if (!h && s.t < 1.8 && !(s.p.y < deep() - 0.35)) {
    return;
  }
  s.state = 1;
  s.t0 = s.t;
  land(s.p);
  s.v.set(0, 0, 0);
  s.g.rotation.set(0, 0, 0);
  s.tick = 0;
  shout('Incoming', s.p, '#ff5a4a');
}
// something that falls along a fixed line, the same on every page, and goes off at the end
function aim(s, from, to, secs) {
  s.from = from;
  s.to = to;
  s.secs = secs;
  s.v.copy(to).sub(from).divideScalar(secs);
  s.life = secs + 0.1;
}
function fall(s, ease = 1) {
  const u = min(1, s.t / s.secs);
  s.p.lerpVectors(s.from, s.to, u);
  s.p.y = s.from.y + (s.to.y - s.from.y) * u ** ease;
  return u >= 1;
}

// each bounce goes after whoever is nearest
function hop(s) {
  const prey = k.prey(s.p, s.by, 24);
  s.v.y = 11;
  if (!prey) {
    s.v.x *= 0.8;
    s.v.z *= 0.8;
    return;
  }
  s.v.x = k.clamp((prey.p.x - s.p.x) * 0.9, -14, 14);
  s.v.z = k.clamp((prey.p.z - s.p.z) * 0.9, -14, 14);
}
function bomb(s, to, seed) {
  to.y += 0.3;
  const from = k.V(to.x - s.ax * 6, sky(to.y + 20), to.z - s.az * 6);
  aim(k.add('airstrike_bomb', s.by, s.mine, from, k.V(s.ax, 0, s.az), seed), from, to, 0.5);
}

export default {
  // a smoke flare, then a banana drops the shopping
  airstrike: {
    cd: 0.9,
    kick: 6,
    shake: 0.08,
    punch: 0.2,
    range: 45,
    speed: 24,
    hit: 110,
    total: 330,
    boom: 4,
    power: true,
    fire(p, o, d, seed, mine) {
      k.toss('airstrike', p, o, d, seed, mine);
    },
    shots: {
      airstrike: {
        look: ['airstrike', 'jamjar', 0.6],
        cap: 6,
        stays: true,
        start(s) {
          thrown(s, 24, 'airstrike_flare');
          k.G.assets.want('airstrike.plane');
          k.G.assets.want('airstrike.bomb');
        },
        step(s, dt) {
          if (!s.state) {
            return landing(s, dt);
          }
          const q = s.t - s.t0;
          if ((s.tick -= dt) < 0) {
            s.tick = 0.07;
            k.smoke(s.p, {
              v: k.V(k.rr(-0.5, 0.5), k.rr(3, 5), k.rr(-0.5, 0.5)),
              s: 0.3,
              grow: 0.4,
              c: '#ff5a4a',
              c2: '#a81f2a',
              op: 0.65,
              life: 1.3,
            });
          }
          // the plane is over the flare a second after it landed
          if (!s.n && q > 0.05) {
            s.n = 1;
            const d = k.V(s.ax, 0, s.az),
              o = s.p.clone().addScaledVector(d, -28);
            o.y = sky(o.y + 21);
            k.add('airstrike_plane', s.by, s.mine, o, d, s.seed);
            k.sound('airstrike_roar', s.p);
          }
          while (s.n && s.n <= 9 && q > 0.8 + (s.n - 1) * 0.13) {
            const i = s.n++ - 1,
              mark = k.V(inside(s.p.x + s.ax * i * 4.5, 'x'), s.p.y + 18, inside(s.p.z + s.az * i * 4.5, 'z'));
            // a bomb that would just miss somebody steers onto them
            const prey = k.prey(mark, s.by, 7);
            if (prey) {
              mark.set(prey.p.x, prey.p.y + 1, prey.p.z);
            }
            bomb(s, land(mark), s.seed + i);
          }
          // and a fat cluster where the line ends
          if (s.n == 10 && q > 2.25) {
            s.n++;
            const end = land(k.V(inside(s.p.x + s.ax * 36, 'x'), s.p.y + 18, inside(s.p.z + s.az * 36, 'z')));
            for (let i = 0; i < 3; i++) {
              bomb(s, land(k.V(end.x + cos(i * 2.1) * 3, end.y, end.z + sin(i * 2.1) * 3)), s.seed + 20 + i);
            }
          }
          if (q > 3) {
            k.drop(s);
          }
        },
        draw(s) {
          if (s.state) {
            s.g.position.y += 0.25;
          }
        },
      },
      airstrike_plane: {
        look: ['airstrike.plane', 'slice', 1.4],
        cap: 6,
        stays: true,
        start(s) {
          s.v.copy(s.d).multiplyScalar(32);
          s.life = 2.6;
        },
        step(s, dt) {
          s.p.addScaledVector(s.v, dt);
          k.face(s, s.v);
          s.g.rotateZ(sin(s.t * 5) * 0.16);
          if ((s.tick -= dt) < 0) {
            s.tick = 0.05;
            k.smoke(s.p.clone().addScaledVector(s.d, -4), {
              s: 0.5,
              grow: 0.3,
              c: '#fff',
              c2: '#d8d2e6',
              op: 0.45,
              life: 0.8,
            });
          }
          if (s.t > s.life) {
            k.drop(s);
          }
        },
      },
      airstrike_bomb: {
        look: ['airstrike.bomb', 'bomb', 1.2],
        cap: 20,
        stays: true,
        start(s) {
          s.life = 1;
        },
        step(s) {
          if (!s.to || !fall(s, 2)) {
            return;
          }
          if (s.mine) {
            k.explode(s.p, 4, 110, s.by, 'airstrike', { knock: 1.2 });
          }
          k.drop(s, true);
        },
        draw(s) {
          k.face(s, s.v);
        },
      },
    },
    look: { s: 0.3, p: [0.44, -0.42, -1.05], m: [0, 0.8], fl: 0, held: 1 },
    hold: { toss: 1 },
    // a fizzing flare out of the hand
    sound({ take }) {
      take(
        'airstrike',
        0.6,
        (p) => {
          p.air(700, 0.18, 0.8, { at: 0.7 });
          p.part('clack', 0.8);
          p.noise('highpass', 2600, 5200, 0.45, 0.6, { dl: 0.1, a: 0.05, grain: 3500 });
        },
        0.5,
      );
    },
    sounds: {
      flare({ take }) {
        take(
          'airstrike_flare',
          0.7,
          (p) => {
            p.noise('bandpass', 3200, 2400, 0.55, 1, { a: 0.1, stay: 0.6, grain: 2500, q: 1.4 });
            p.tone('sine', 900, 1500, 0.2, 0.2);
          },
          0.2,
        );
      },
      // two engines coming in low
      roar({ take, dip }) {
        take(
          'airstrike_roar',
          2.6,
          (p) => {
            for (const f of [62, 93]) {
              p.tone('sawtooth', f * 1.5, f * 0.75, 2.4, 0.6, { a: 0.9, stay: 0.5, lp: 900, vib: [31, 9] });
            }
            p.noise('bandpass', 300, 1500, 1.2, 0.7, { a: 0.8, q: 1 });
            p.noise('bandpass', 1500, 200, 1.1, 0.6, { dl: 1.2, q: 1 });
            p.tone('square', 1900, 700, 0.9, 0.14, { dl: 1.1, a: 0.1, lp: 2800 });
          },
          0.5,
          { takes: 1 },
        );
        dip(0.4, 1.6);
      },
      boom({ take }) {
        take(
          'airstrike_boom',
          0.8,
          (p) => {
            p.drop(52, 1, 0.35, { dirt: 5 });
            p.struck('tin', 160, 0.8, { d: 1.6 });
            p.drops('stone', 700, 5, 0.4, { dl: 0.1, gap: 0.08 });
          },
          0.3,
        );
      },
      hit({ take }) {
        take('airstrike_hit', 0.2, (p) => p.struck('tin', 520, 1), 0.2);
      },
    },
    limits: { loud: 0.8, feel: 'heavy' },
    bot: { arc: [20, 5], min: 12 },
  },

  // burning rocks for five seconds, then the big one
  meteor: {
    cd: 0.9,
    kick: 7,
    shake: 0.1,
    punch: 0.25,
    range: 45,
    speed: 24,
    hit: 150,
    total: 400,
    boom: 7,
    power: true,
    fire(p, o, d, seed, mine) {
      k.toss('meteor', p, o, d, seed, mine);
    },
    shots: {
      meteor: {
        look: ['meteor', 'rock', 0.6],
        cap: 6,
        stays: true,
        start(s) {
          thrown(s, 24, 'meteor_call');
          k.G.assets.want('meteor.rock');
        },
        step(s, dt) {
          if (!s.state) {
            return landing(s, dt);
          }
          const q = s.t - s.t0;
          if ((s.tick -= dt) < 0) {
            s.tick = 0.8;
            k.G.fx?.ring?.(k.V(s.p.x, s.p.y + 0.15, s.p.z), 14, 0.7, '#ff7a1f');
          }
          // thirteen small ones, seeded, every other one after somebody. Then the big one
          while (s.n < 14 && q > (s.n < 13 ? 0.05 + s.n * 0.33 : 4.6)) {
            const big = s.n++ == 13,
              a = s.f() * 2 * PI,
              r = big ? 0 : 14 * sqrt(s.f()),
              way = s.f() * 2 * PI;
            const at = k.V(inside(s.p.x + cos(a) * r, 'x'), s.p.y + 18, inside(s.p.z + sin(a) * r, 'z'));
            const prey = (big || s.n % 2) && k.prey(s.p, s.by, 18);
            if (prey) {
              at.set(inside(prey.p.x, 'x'), prey.p.y + 1, inside(prey.p.z, 'z'));
            }
            const to = land(at);
            to.y += 0.3;
            const lean = big ? 6 : 10,
              from = k.V(to.x + cos(way) * lean, sky(to.y + (big ? 42 : 30)), to.z + sin(way) * lean);
            const m = k.add('meteor_rock', s.by, s.mine, from, k.V(0, -1, 0), s.seed + s.n, { big });
            aim(m, from, to, big ? 1.3 : 0.65);
            if (big) {
              shout('Big one', to, '#ff7a1f');
            }
            k.sound(big ? 'meteor_giant' : 'meteor_fall', to);
          }
          if (s.n >= 14) {
            k.drop(s);
          }
        },
        draw(s) {
          if (s.state) {
            s.g.position.y += 0.3;
          }
        },
      },
      meteor_rock: {
        look: ['meteor.rock', 'rock', 1],
        cap: 20,
        stays: true,
        start(s) {
          s.life = 2;
        },
        step(s, dt) {
          if (!s.to) {
            return;
          }
          const done = fall(s);
          if ((s.tick -= dt) < 0) {
            s.tick = 0.03;
            const w = s.big ? 2.4 : 1;
            k.puff(s.p, { s: 0.45 * w, heat: 1.7, c: '#ff8a2a', c2: '#7a1f10', life: 0.28 });
            k.smoke(s.p, { s: 0.35 * w, grow: 0.2, c: '#8d7a86', c2: '#3a2d44', op: 0.5, life: 0.7 });
          }
          if (!done) {
            return;
          }
          if (s.mine) {
            k.explode(s.p, s.big ? 7 : 3, s.big ? 150 : 70, s.by, 'meteor', { knock: s.big ? 1.7 : 0.9 });
          }
          k.drop(s, true);
        },
        draw(s) {
          s.g.scale.setScalar(s.big ? 2.6 : 0.9);
          s.g.rotation.set(s.t * 7, s.seed % 6, s.t * 4);
        },
      },
    },
    look: { s: 0.3, p: [0.44, -0.42, -1.05], m: [0, 0.8], fl: 0, held: 1 },
    hold: { toss: 1 },
    // a stone that hums to the sky
    sound({ take }) {
      take(
        'meteor',
        0.8,
        (p) => {
          p.air(500, 0.2, 0.8, { at: 0.7 });
          p.struck('stone', 240, 1);
          p.tone('triangle', 220, 880, 0.5, 0.5, { dl: 0.08, vib: [13, 30], a: 0.1 });
        },
        0.65,
      );
    },
    sounds: {
      call({ take }) {
        take(
          'meteor_call',
          1.4,
          (p) => {
            [0, 6, 12, 18].forEach((n, i) => p.struck('bell', 330 * p.semi(n), 0.8, { dl: 0.4 + i * 0.14, d: 0.8 }));
            p.room('hall', 0.4);
          },
          0.25,
        );
      },
      fall({ take }) {
        take(
          'meteor_fall',
          0.8,
          (p) => {
            p.noise('bandpass', 2600, 240, 0.72, 1, { a: 0.45, q: 1.6, grain: 1800 });
            p.tone('sine', 760, 130, 0.7, 0.35, { a: 0.35 });
          },
          0.2,
          { wild: 0.12 },
        );
      },
      giant({ take, dip }) {
        take(
          'meteor_giant',
          1.5,
          (p) => {
            p.noise('lowpass', 2800, 130, 1.3, 1, { a: 0.9, grain: 900 });
            p.tone('sawtooth', 190, 38, 1.3, 0.6, { a: 0.7, lp: 700, vib: [17, 14] });
          },
          0.5,
        );
        dip(0.3, 1.4);
      },
      boom({ take }) {
        take(
          'meteor_boom',
          0.9,
          (p) => {
            p.struck('stone', 95, 1.2, { d: 2 });
            p.noise('highpass', 3000, 1800, 0.5, 0.4, { grain: 1200 });
            p.drops('stone', 320, 7, 0.7, { dl: 0.08, gap: 0.1 });
          },
          0.3,
        );
      },
      hit({ take }) {
        take('meteor_hit', 0.2, (p) => p.struck('stone', 300, 1), 0.25);
      },
    },
    limits: { loud: 0.4, feel: 'heavy' },
    bot: { arc: [20, 5], min: 18 },
  },

  // bounce, boom. Bounce, BOOM. Bounce
  bigboy: {
    cd: 0.9,
    kick: 10,
    shake: 0.12,
    punch: 0.3,
    range: 30,
    speed: 19,
    hit: 140,
    total: 350,
    boom: 8,
    power: true,
    fire(p, o, d, seed, mine) {
      k.toss('bigboy', p, o, d, seed, mine);
    },
    shots: {
      bigboy: {
        look: ['bigboy', 'bomb', 1.15],
        cap: 6,
        stays: true,
        start(s) {
          s.v.copy(s.d).multiplyScalar(19);
          s.v.y += 5;
          s.life = 9;
          s.r = 0.6;
          s.fuse = 0;
        },
        step(s, dt) {
          s.v.y -= 20 * k.G.grav * dt;
          s.fuse += dt;
          const h = k.sweep(s, dt);
          // it skips off water like off a floor
          const wet = s.p.y < deep() - 0.35;
          if (wet) {
            s.p.y = deep() - 0.35;
          }
          if (!h && !wet && s.fuse < 1.6) {
            return;
          }
          const i = s.n++;
          if (s.mine) {
            k.explode(k.V(s.p.x, s.p.y + 0.3, s.p.z), 4 + i * 2, [90, 110, 140][i], s.by, 'bigboy', {
              knock: 1 + i * 0.35,
              direct: h?.pl?.id,
            });
          }
          shout(['Boing', 'Boom', 'KABOOM'][i], s.p, ['#ffcb1f', '#ff8a1e', '#ff3b4a'][i]);
          if (i == 2) {
            k.G.fx?.confetti?.(s.p, 50);
            return k.drop(s, true);
          }
          if (h?.pl) {
            s.hit.push(h.pl.id);
          }
          if (h?.wall && h.wall.n.y < 0.5) {
            k.bounce(s, h.wall.n, 0.8, 0.9);
            s.v.y = max(s.v.y, 10);
          } else {
            hop(s);
          }
          s.fuse = 0;
          k.sound('bigboy_bounce', s.p, { pitch: 1 - i * 0.2 });
        },
        // fatter every time
        draw(s) {
          s.g.rotation.set(s.t * 5, s.seed % 6, 0);
          s.g.scale.setScalar(1 + s.n * 0.25 + 0.06 * sin(s.t * 24));
        },
      },
    },
    look: { s: 0.34, p: [0.46, -0.42, -1.1], m: [0, 1], fl: 0, held: 1 },
    hold: { toss: 1 },
    // oof, that one is heavy
    sound({ take }) {
      take(
        'bigboy',
        0.7,
        (p) => {
          p.air(300, 0.25, 1, { at: 0.6 });
          p.say('uo', [140, 90], 0.3, 0.6, { size: 0.8 });
          p.noise('highpass', 4000, 6000, 0.4, 0.35, { dl: 0.15, grain: 2500 });
        },
        0.5,
      );
    },
    sounds: {
      bounce({ take }) {
        take(
          'bigboy_bounce',
          0.6,
          (p) => {
            p.spring(130, 0.45, 0.8);
            p.struck('rubber', 70, 1.2, { d: 2 });
            p.tone('sine', 120, 340, 0.25, 0.6, { dl: 0.06 });
          },
          0.6,
          { takes: 1, wild: 0 },
        );
      },
      boom({ take }) {
        take(
          'bigboy_boom',
          1.1,
          (p) => {
            p.drop(40, 1, 0.5, { dirt: 3 });
            p.struck('bell', 110, 0.8, { d: 1.5, hard: 1.5 });
            p.struck('skin', 55, 1, { d: 2 });
          },
          0.35,
        );
      },
      hit({ take }) {
        take('bigboy_hit', 0.25, (p) => p.struck('rubber', 150, 1), 0.3);
      },
    },
    limits: { loud: 0.8, feel: 'heavy' },
    bot: { arc: [20, 5], min: 12 },
  },

  // the last thing on the road: a nuke of your own, a small one
  nukelauncher: {
    cd: 1,
    clip: 1,
    rel: 5,
    kick: 28,
    shake: 0.55,
    punch: 1,
    range: 55,
    speed: 26,
    hit: 150,
    boom: 7,
    fast: true,
    crate: false,
    fire(p, o, d, seed, mine) {
      k.toss('nukelauncher', p, o, d, seed, mine);
      if (mine) {
        k.kickBack(p, d, 10);
      }
    },
    // the big mushroom, at its size
    bang(p, d) {
      k.G.fx?.explode?.(p, d.r, { nuke: 1 });
    },
    shots: {
      nukelauncher: {
        look: ['nukelauncher.bomb', 'bomb', 1],
        cap: 8,
        push: 1,
        start(s) {
          s.v.copy(s.d).multiplyScalar(26);
          s.v.y += 4;
          s.life = 7;
          s.r = 0.55;
          s.beep = 0.1;
        },
        step(s, dt) {
          s.v.y -= 11 * k.G.grav * dt;
          const h = k.sweep(s, dt);
          k.face(s, s.v);
          s.g.rotateZ(s.t * 3);
          if ((s.tick -= dt) < 0) {
            s.tick = 0.05;
            k.smoke(s.p, { s: k.rr(0.18, 0.3), grow: 0.15, c: '#fff', c2: '#b9a3ae', op: 0.5, life: 0.8 });
          }
          if ((s.beep -= dt) < 0) {
            s.beep = max(0.07, 0.42 - s.t * 0.2);
            k.sound('nukelauncher_beep', s.p, { pitch: 1 + min(0.8, s.t * 0.4) });
          }
          if (h || s.t > s.life || s.p.y < deep() - 0.35) {
            k.boom(s, 7, 150, { direct: h?.pl?.id, knock: 1.5 });
          }
        },
      },
    },
    look: { s: 0.33, p: [0.52, -0.46, -0.85], m: [0.2, 2.2], fl: 3, load: 'feed' },
    // a very deep thunk and a winding siren
    sound({ take, tail, dip }) {
      take(
        'nukelauncher',
        1.2,
        (p) => {
          p.blast(900, 0.25, 1, { dirt: 4 });
          p.drop(44, 1.1, 0.35, { dirt: 4 });
          p.struck('steel', 140, 1, { d: 1.8 });
          p.tone('triangle', 300, 900, 0.6, 0.4, { dl: 0.15, a: 0.1, stay: 0.6, vib: [8, 40] });
          p.room('tube', 0.7);
        },
        1,
      );
      tail(0.3);
      dip(0.45, 0.6);
    },
    sounds: {
      beep({ take }) {
        take('nukelauncher_beep', 0.15, (p) => p.tone('square', 1350, 1350, 0.07, 0.6, { stay: 0.8, lp: 3500 }), 0.25, {
          takes: 1,
          wild: 0,
        });
      },
      reload({ take }) {
        take(
          'nukelauncher_reload',
          1.6,
          (p) => {
            p.part('hinge', 0.8, { size: 1.8 });
            p.struck('steel', 200, 0.8, { dl: 0.4, rub: 0.4 });
            p.struck('tin', 130, 1, { dl: 0.95, d: 1.4 });
            p.part('clack', 1.2, { dl: 1.25, size: 2 });
            p.room('tube', 0.4);
          },
          0.3,
        );
      },
      boom({ take }) {
        take(
          'nukelauncher_boom',
          1.8,
          (p) => {
            p.tone('sawtooth', 340, 50, 1.3, 0.7, { lp: 900, vib: [9, 22] });
            p.drop(34, 1, 1.3, { dirt: 5 });
            p.room('hall', 0.35);
          },
          1,
          { takes: 1 },
        );
      },
      hit({ take }) {
        take('nukelauncher_hit', 0.25, (p) => p.struck('steel', 260, 1), 0.25);
      },
    },
    limits: { loud: 0.45, feel: 'heavy' },
    bot: { arc: [11, 4], min: 18 },
  },
};
