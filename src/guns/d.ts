// Pack d, the gadgets: things that pull, lift, shrink, wait and nag. What every field means is in README.md
// Whoever a thing touches is moved by the client that simulates them, harm only comes from the owner's client.
// Loaded by guns/index.ts into MORE. The triggers call fire() on every screen (mine = this page simulates the shooter),
// the view model and other players' hands use look, hold and move, the audio uses sound and sounds.
// Careful: damage, pushes and status only where mine is true; chance only from k.rng(seed), or screens disagree. State of a
// pack that outlives a shot has to be dropped in its clear() (new round, new match). A new weapon also needs its line in
// the .names.ts, its models and, for its numbers, an honest hit (the network guard refuses more).
import { kit as k } from './kit.ts';
import { big } from '../core.ts';
import { bump, ease, ramp, hinge, grow } from './kit.ts';
const { sin, cos, abs, PI, max, min, hypot, atan2, exp } = Math;
const G = k.G,
  t1 = k.V(),
  t2 = k.V(),
  t3 = k.V(),
  UP = k.V(0, 1, 0),
  DOWN = k.V(0, -1, 0);

// ---- shared by the things that stand around
// somebody it may touch. Whoever just came back is left alone, so nothing can block a spawn
const fair = (q) => q.alive && !(q.safe > G.time) && !k.riding(q);
const crowd = (f) => {
  for (const q of G.targets()) {
    if (fair(q)) {
      f(q);
    }
  }
};
// do I push it about: my own players, and zombies where they are run
const moves = (q) => G.mine(q) || (q.zombie && G.isHost);
const flat = (q, s) => hypot(q.p.x - s.p.x, q.p.z - s.p.z);
const floor = (p, up = 0.4) => G.world?.ground?.(p.x, p.z, p.y + up) ?? 0;
const solid = (x, y, z) => !!G.world?.solid?.(x, y, z);
// a second one of this kind more than n: the oldest goes
function only(s, n) {
  const l = k.live.filter((q) => q.type == s.type && q.by == s.by);
  for (let i = 0; i < l.length - n; i++) {
    fizz(l[i]);
  }
}
const fizz = (s) => {
  k.puff(s.p, { s: 0.5, c: '#fff6e8', c2: '#c9b199', life: 0.3 });
  k.drop(s);
};
// it was used up or shot: the others lose their copy too. The same message as for shooting something down
function vanish(s, w) {
  const o = k.owner(s);
  if (s.mine && o) {
    G.send('shot', { id: s.by, w, o: k.arr(k.eyeOf(o, t3)), d: [0, 0, 1], s: s.seed, x: s.by });
  }
  k.drop(s);
}
// falls when the floor under it goes away
function rest(s, dt) {
  const y = floor(s.p);
  if (s.p.y > y + 0.02) {
    s.v.y -= 25 * k.G.grav * dt;
    s.p.y = max(y, s.p.y + s.v.y * dt);
  } else {
    s.p.y = y;
    s.v.y = 0;
  }
}
const fling = (q, x, y, z) => {
  q.v.y = max(q.v.y, 0);
  q.ground = false;
  if (q.zombie) {
    q.v.add(t3.set(x, y, z));
  } else {
    k.shove(q, t3.set(x, y, z));
  }
};
const dust = (p, n = 6, c = '#fff6e8', c2 = '#c9b199') =>
  k.burst(k.smoke, p, n, 3, 2, () => ({ s: k.rr(0.16, 0.3), c, c2, life: k.rr(0.25, 0.45) }));
const bits = (p, n, cols, s = 0.12, up = 7) =>
  k.burst(k.cube, p, n, 5, up, (i) => ({ c: cols[i % cols.length], s: k.rr(s * 0.6, s * 1.4), life: k.rr(0.4, 0.9) }));

// ---- looks
function part(g, key, size = 1, x = 0, y = 0, z = 0) {
  const m = G.assets.mesh(key);
  m.castShadow = m.receiveShadow = false;
  m.scale.setScalar(size);
  m.position.set(x * size, y * size, z * size);
  g.add(m);
  return m;
}
const mats: Record<string, any> = {};
const glass = (c, opacity) =>
  (mats[c + opacity] ||= new k.THREE.MeshBasicMaterial({
    color: c,
    transparent: true,
    opacity,
    depthWrite: false,
    side: k.THREE.DoubleSide,
  }));
const mesh = (g, geo, mat) => {
  const m = new k.THREE.Mesh(geo, mat);
  g.add(m);
  return m;
};
// a strip between the gun and what flew off, see k.rope
function strip(g, c, w) {
  const r = new k.THREE.Group(),
    box = k.shared('strip', () => new k.THREE.BoxGeometry(1, 1, 1).translate(0, 0, 0.5));
  mesh(r, box, k.EDGE).scale.set(w + 0.05, w * 0.6 + 0.05, 1);
  mesh(r, box, k.basic(c)).scale.set(w, w * 0.6, 1);
  g.rope = g.extra = r;
}
// other players' guns have no inspect
const show = (m) => m.inspect || 0;
const spinUp = (b, m, to, rate = 7) => {
  b.v = (b.v || 0) + (to - (b.v || 0)) * min(1, m.dt * rate);
  return (b.q = (b.q || 0) + b.v * m.dt);
};

export default {
  // ---- hold to hang on and swing, let go to fly. It bites
  tape: {
    cd: 0.58,
    kick: 8,
    shake: 0.08,
    punch: 0.2,
    range: 30,
    speed: 85,
    hit: 40,
    push: 26,
    stand: 'plunger',
    fire(p, o, d, s, mine) {
      k.toss('tape', p, o, d, s, mine);
    },
    shots: {
      tape: {
        make(g) {
          part(g, 'tape.head', 0.7);
          strip(g, '#ffe27a', 0.13);
        },
        cap: 10,
        start(s) {
          s.v.copy(s.d).multiplyScalar(85);
          s.life = 0.46;
          s.r = 0.2;
        },
        step(s, dt) {
          const o = k.owner(s);
          if (!o?.alive || k.riding(o)) {
            return k.drop(s);
          }
          if (!s.state) {
            const h = k.sweep(s, dt);
            k.face(s, s.v);
            if (h?.pl) {
              // got one: the two of you meet in the middle
              s.state = 2;
              s.target = h.pl.id;
              k.centre(h.pl, t1);
              k.eyeOf(o, t2).sub(t1);
              const l = t2.length();
              t2.divideScalar(l || 1);
              t2.y += 0.25;
              t2.normalize();
              if (s.mine) {
                k.hurt(h.pl, 34, s.by, 'tape', t2, { knock: k.clamp(l * 1.1, 6, 20) });
                k.shove(
                  o,
                  t1
                    .copy(s.d)
                    .multiplyScalar(k.clamp(l * 0.6, 0, 9))
                    .setY(3),
                );
              }
              k.sound('tape_bite', s.p);
              k.burst(k.spark, s.p, 6, 7, 6, () => ({ c: '#8ee03a' }));
            } else if (h?.veh) {
              k.strike(s, h, 34, 0);
              s.state = 1;
              s.len = 99;
            } else if (h?.wall) {
              s.state = 1;
              s.len = 99;
              k.sound('tape_bite', s.p, { pitch: 0.8 });
              dust(s.p, 5);
            } else if (s.t > s.life) {
              k.drop(s);
            }
            return;
          }
          s.n += dt;
          if (s.state == 2) {
            const q = G.target(s.target);
            if (!q?.alive || s.n > 0.3) {
              return k.drop(s);
            }
            k.centre(q, s.p);
            return;
          }
          t2.copy(s.p).sub(k.eyeOf(o, t1));
          const l = t2.length();
          t2.divideScalar(l || 1);
          const held = s.mine ? k.state(o).want > G.time - 0.03 : o.firing;
          if (s.n > 2.6 || (s.n > 0.25 && !held) || l < 2) {
            if (s.mine && l < 5) {
              o.v.y = max(o.v.y, 9);
            }
            return k.drop(s);
          }
          if ((s.tick -= dt) < 0) {
            s.tick = 0.1;
            k.sound('tape_reel', o.p, { own: s.by === G.me, vol: 0.5, pitch: 0.9 + s.n * 0.25 });
          }
          if (!s.mine) {
            return;
          }
          // a rope that only gets shorter, so it swings
          s.len = min(s.len, l) - 9 * dt;
          const v = o.v,
            to = v.dot(t2);
          v.addScaledVector(t2, 40 * dt);
          if (l > s.len && to < 13) {
            v.addScaledVector(t2, (13 - to) * min(1, dt * 12));
          }
          if (v.length() > 32) {
            v.setLength(32);
          }
          o.ground = false;
          k.state(o).cool = max(k.state(o).cool, 0.25);
          if (v.length() > 11) {
            crowd((q) => {
              if (q === o || s.hit.includes(q.id) || k.gap(k.centre(o, t1), q) > 0.9 * o.scale) {
                return;
              }
              s.hit.push(q.id);
              k.hurt(q, 40, s.by, 'tape', t3.copy(v).normalize().addScaledVector(UP, 0.4).normalize(), { knock: 24 });
              k.sound('tape_bite', t1, { pitch: 0.6 });
            });
          }
        },
        draw(s) {
          if (s.state) {
            k.face(s, t1.copy(s.p).sub(k.owner(s)?.p || s.p));
          }
          k.rope(s);
        },
      },
    },
    look: {
      s: 0.36,
      p: [0.46, -0.42, -0.82],
      m: [-0.05, 0.75],
      fl: 0,
      pose(v) {
        const out = v.fire && v.act > 0.12 && v.act < 2.8 ? 1 : 0;
        v.o.z -= 0.14 * bump(v.act, 0, 0.2) + 0.07 * out;
        v.o.rz += out * sin(v.t * 47) * 0.03;
        v.o.y += out * (0.03 + 0.01 * sin(v.t * 61));
      },
      // pulls a bit out and lets it snap back
      inspect(v, q, e) {
        v.o.x -= 0.2 * e;
        v.o.y += 0.1 * e;
        v.o.ry += (1.15 + 0.1 * sin(q * 15)) * e;
        v.lh.z += 0.5 * bump(q, 0.3, 0.62) * e;
        v.o.z += 0.1 * bump(q, 0.6, 0.68);
        v.o.rz += 0.25 * bump(q, 0.6, 0.75);
      },
    },
    hold: { p: [-0.34, 0.95, 0.26], s: 0.74, k: 1 },
    move(b, m) {
      const out = m.act < 0.14 || (m.fire && m.act < 2.8);
      const back = out ? 0 : ramp(m.act, 0.14, 0.34) * (1 + 0.25 * bump(m.act, 0.3, 0.5));
      grow(b.head, out ? 0.001 : back, 0, -0.1, 0.56);
      b.head.position.z += 0.28 * bump(show(m), 0.3, 0.62);
      b.head.rotation.z = sin(m.t * 3) * 0.12;
      b.head.rotation.y = sin(m.t * 1.7) * 0.1;
      let picked;
      if (out) {
        picked = 34;
      } else if (m.act < 0.5) {
        picked = -50;
      } else if (show(m)) {
        picked = 9;
      } else {
        picked = 0;
      }
      hinge(b.crank, 'x', spinUp(b, m, picked), 0, 0.18, -0.08);
    },
    // zzzip, clack: a strip of steel runs out faster and faster and bites
    sound({ take }) {
      take(
        'tape',
        0.5,
        (p) => {
          p.part('click', 1);
          let t = 0.012;
          for (let i = 0; i < 17; i++) {
            p.struck('tin', 1250 * 1.045 ** i, 0.5 + i * 0.03, { dl: t, d: 0.22, hard: 2 });
            t += 0.019 * 0.94 ** i;
          }
          p.noise('bandpass', 1600, 6400, 0.2, 0.8, { a: 0.05, stay: 0.5, q: 2 });
          p.part('clack', 1.5, { dl: 0.235 });
          p.struck('tin', 300, 0.9, { dl: 0.235, d: 1.1 });
          for (const f of [205, 411, 640]) {
            p.tone('triangle', f, f * 0.9, 0.2, 0.3, { dl: 0.24, flut: [38, 0.9] });
          }
        },
        1,
      );
    },
    sounds: {
      hit({ struck }) {
        struck('tin', 1400, 0.14);
      },
      bite({ take }) {
        take(
          'tape_bite',
          0.35,
          (p) => {
            p.part('clack', 1.2);
            p.struck('steel', 980, 0.8, { d: 0.18, hard: 2 });
            p.struck('tin', 430, 1, { dl: 0.05 });
            p.pluck(175, 0.2, 0.6, { soft: 0.1, dl: 0.05 });
          },
          0.29,
        );
      },
      reel({ take }) {
        take(
          'tape_reel',
          0.14,
          (p) => {
            for (let i = 0; i < 4; i++) {
              p.struck('tin', 1900, 1, { dl: i * 0.026, d: 0.15, hard: 2 });
            }
            p.noise('bandpass', 2600, 2900, 0.1, 0.5, { a: 0.02, q: 3 });
          },
          0.17,
          { takes: 4 },
        );
      },
    },
    limits: { loud: 0.43, extra: 2.3 },
    duel: 1,
    puff: { c: '#ffe27a', d: '#8ee03a', v: 30, n: 2, s: 0.16, life: 0.3, star: 0 },
  },

  // ---- should have read the label
  hotwash: {
    cd: 0.36,
    clip: 9,
    rel: 1.35,
    kick: 8,
    shake: 0.09,
    punch: 0.16,
    range: 28,
    speed: 46,
    hit: 30,
    stand: 'toaster',
    fire(p, o, d, s, mine) {
      k.toss('hotwash', p, o, k.scatter(d, 0.006 * (mine ? k.tight(p) : 1), k.rng(s), t1), s, mine);
      k.burst(k.smoke, k.muzzle(p, t2), 3, 1.2, 2, () => ({
        s: k.rr(0.14, 0.24),
        c: '#f4feff',
        c2: '#a9dff2',
        life: 0.4,
      }));
    },
    shots: {
      hotwash: {
        look: ['hotwash.suds', 'scoop', 0.8],
        cap: 24,
        push: 1,
        size: 0.5,
        start(s) {
          s.v.copy(s.d).multiplyScalar(46);
          s.life = 1.1;
          s.r = 0.34;
        },
        step(s, dt) {
          const h = k.sweep(s, dt);
          k.face(s, s.v);
          s.g.rotateZ(s.t * 11 + (s.seed % 6));
          s.g.scale.setScalar((0.5 + min(0.5, s.t * 3)) * (1 + 0.08 * sin(s.t * 40)));
          if ((s.tick -= dt) < 0) {
            s.tick = 0.05;
            k.smoke(s.g.position, {
              s: k.rr(0.12, 0.2),
              c: '#f4feff',
              c2: '#a9dff2',
              op: 0.5,
              life: 0.4,
              v: t1.set(0, 1.5, 0),
            });
          }
          // small ones fly, and it stings more
          if (h?.pl || h?.veh) {
            const tiny = h.pl && k.on(h.pl, 'shrink');
            k.strike(s, h, tiny ? 30 : 20, tiny ? 17 : 5);
          }
          if (h || s.t > s.life) {
            pop(s);
          }
        },
        shot: pop,
      },
    },
    onHit(p, d, by) {
      if (d.by !== d.to) {
        k.status(p, 'shrink', 4, by);
      }
    },
    look: {
      s: 0.34,
      p: [0.48, -0.43, -0.84],
      m: [0.1, 0.9],
      fl: 0,
      // a good shake, then the spin cycle
      load(t, v) {
        const b = bump(t),
          q = bump(t, 0.35, 1);
        v.o.rx -= 0.35 * b;
        v.o.y += 0.05 * b + sin(t * 95) * 0.014 * q;
        v.o.x += sin(t * 83) * 0.012 * q;
        v.o.rz += sin(t * 71) * 0.05 * q;
        v.lh.y += 0.5 * bump(t, 0.05, 0.4);
        v.lh.x += 0.1 * bump(t, 0.05, 0.4);
      },
      inspect(v, q, e) {
        v.o.x -= 0.2 * e;
        v.o.y += 0.1 * e;
        v.o.ry += (1.9 + 0.25 * sin(q * 8)) * e;
        v.o.rx -= 0.15 * e;
        v.lh.y -= 0.5 * e;
      },
      pose(v) {
        const w = bump(v.act, 0, 0.3);
        v.o.rz += sin(v.act * 60) * 0.05 * w;
      },
    },
    hold: { p: [-0.36, 0.96, 0.3], s: 0.7, k: 1 },
    move(b, m) {
      let picked2;
      if (m.k > 0.3) {
        picked2 = 40;
      } else if (m.act < 0.4) {
        picked2 = 16;
      } else {
        picked2 = 2.4;
      }
      hinge(b.drum, 'z', spinUp(b, m, picked2, 4), 0, 0.1);
    },
    // slosh, swash, sss: once around in the drum
    sound({ take }) {
      take(
        'hotwash',
        0.5,
        (p) => {
          p.struck('tin', 145, 0.9, { d: 1.6 });
          p.noise('lowpass', 500, 1900, 0.09, 1.2, { a: 0.03, q: 4 });
          p.noise('lowpass', 3000, 480, 0.15, 1.6, { dl: 0.15, a: 0.025, q: 3 });
          p.struck('tin', 190, 0.5, { dl: 0.16 });
          for (let i = 0; i < 4; i++) {
            p.tone('sine', p.rr(380, 640), p.rr(900, 1400), 0.035, 0.35, { dl: p.rr(0.03, 0.24), stay: 0.3 });
          }
          p.noise('highpass', 6200, 8200, 0.24, 1, { dl: 0.17, a: 0.04 });
        },
        1,
        { wild: 0.05 },
      );
    },
    sounds: {
      // the door, water in, the knob, go
      reload({ take }) {
        take(
          'hotwash_reload',
          1.3,
          (p) => {
            p.struck('tin', 210, 1, { d: 1.2 });
            p.noise('bandpass', 500, 1500, 0.6, 0.5, { dl: 0.12, a: 0.1, stay: 0.6, q: 2 });
            for (let i = 0; i < 8; i++) {
              p.tone('sine', 220 + i * 45, 420 + i * 80, 0.05, 0.5, { dl: 0.12 + i * 0.075, stay: 0.3 });
            }
            p.ticks(5, 0.05, 2300, 0.7, { dl: 0.8 });
            p.struck('tin', 160, 1.2, { dl: 1.08, d: 1.4 });
            p.part('clack', 0.6, { dl: 1.08, size: 1.6 });
          },
          0.3,
        );
      },
      hit({ take }) {
        take(
          'hotwash_hit',
          0.25,
          (p) => {
            for (const t of [0, 0.04, 0.07]) {
              p.tone('sine', 900 + t * 9000, 2200 + t * 9000, 0.03, 1, { dl: t, stay: 0.3 });
            }
          },
          0.069,
        );
      },
      pop({ take }) {
        take(
          'hotwash_pop',
          0.3,
          (p) => {
            p.crack(0.8, 4200);
            p.tone('sine', 950, 1900, 0.03, 0.9, { stay: 0.3 });
            p.noise('bandpass', 2600, 5200, 0.14, 0.4, { dl: 0.02 });
            for (let i = 0; i < 4; i++) {
              p.tone('sine', p.rr(1200, 1900), p.rr(2200, 3000), 0.025, 0.3, { dl: 0.05 + i * 0.03, stay: 0.3 });
            }
          },
          0.16,
          { wild: 0.08 },
        );
      },
    },
    limits: { loud: 0.41, extra: 2.4 },
    duel: 1,
    puff: { c: '#effcff', d: '#7fdcff', v: 12, n: 4, s: 0.26, life: 0.6, wide: 2, star: 0 },
  },

  // ---- going up. And then down
  lift: {
    cd: 0.85,
    clip: 3,
    rel: 1.6,
    kick: 13,
    shake: 0.14,
    punch: 0.3,
    range: 28,
    speed: 36,
    hit: 50,
    push: 30,
    stand: 'toaster',
    fire(p, o, d, s, mine) {
      k.toss('lift', p, o, d, s, mine);
      dust(k.muzzle(p, t2), 3, '#fff3a0', '#f0b429');
    },
    shots: {
      lift: {
        look: ['lift.bell', 'scoop', 0.95],
        cap: 12,
        push: 1,
        start(s) {
          s.v.copy(s.d).multiplyScalar(36);
          s.v.y += 1.5;
          s.life = 2;
          s.r = 0.24;
        },
        step(s, dt) {
          s.v.y -= 13 * k.G.grav * dt;
          const h = k.sweep(s, dt);
          s.g.rotation.set(s.t * 8, s.t * 5, 0);
          if (!h && s.t < s.life) {
            return;
          }
          if (h?.pl) {
            s.p.copy(h.pl.p).y += 0.5;
          } else if (h?.wall) {
            s.p.addScaledVector(h.wall.n, 0.5);
          }
          s.p.y = floor(s.p);
          k.add('lift_shaft', s.by, s.mine, s.p, UP, s.seed);
          k.drop(s);
        },
      },
      lift_shaft: {
        make(g) {
          const T = k.THREE;
          g.tube = mesh(
            g,
            k.shared('tube', () => new T.CylinderGeometry(1, 1, 1, 32, 1, true).translate(0, 0.5, 0)),
            glass('#ffe98a', 0.2),
          );
          mesh(
            g,
            k.shared('tubeEnd', () => new T.RingGeometry(2.72, 3, 40).rotateX(-PI / 2).translate(0, 0.05, 0)),
            k.basic('#f0b429'),
          );
          mesh(
            g,
            k.shared('tubeFloor', () => new T.CircleGeometry(2.72, 40).rotateX(-PI / 2).translate(0, 0.04, 0)),
            glass('#ff5a2e', 0.35),
          );
          const arrow = k.shared(
            'arrow',
            () =>
              new T.ShapeGeometry(
                new T.Shape(
                  [
                    [-0.5, -0.35],
                    [0, -0.05],
                    [0.5, -0.35],
                    [0.5, 0.05],
                    [0, 0.35],
                    [-0.5, 0.05],
                  ].map((a) => new T.Vector2(...a)),
                ),
              ),
          );
          g.up = [];
          for (let i = 0; i < 12; i++) {
            const m = mesh(g, arrow, glass(i % 2 ? '#35c46a' : '#ffffff', 0.8));
            m.rotation.y = (i * PI) / 2;
            g.up.push(m);
          }
        },
        cap: 10,
        stays: 1,
        start(s) {
          s.life = 1.4;
          s.g.scale.setScalar(G.world?.put ? 1 : 0.3); // small on the locker's stage, or it covers the menu
          s.top = 7.5;
          s.drop = 1;
          only(s, 3);
          const w = G.world?.ray?.(t1.copy(s.p).setY(s.p.y + 0.6), UP, 11);
          if (w && w.kind == 'block') {
            s.top = k.clamp(w.t - 3, 1, 7.5);
          }
          k.sound('lift_ding', s.p);
          G.fx?.ring?.(t1.copy(s.p).setY(s.p.y + 0.15), 3.6, 0.35, '#ffe98a', 1);
        },
        step(s, dt) {
          const down = s.t > s.drop;
          crowd((q) => {
            const dy = q.p.y - s.p.y,
              own = q.id === s.by;
            if (flat(q, s) > 3 || dy < -1 || dy > s.top + 3) {
              return;
            }
            if (!down && moves(q) && !big(q) && !k.friend(s.by, q)) {
              q.ground = false;
              q.v.y += (k.clamp((s.top - dy) * 4, 0, 11) - q.v.y) * min(1, dt * 10);
            }
            // ground floor. The one who called it just hops on
            if (down && !s.state && s.mine && !own) {
              k.hurt(q, 50, s.by, 'lift', DOWN, { knock: 30 });
            }
          });
          if (down && !s.state) {
            s.state = 1;
            k.sound('lift_drop', s.p);
            t1.copy(s.p).y += 0.15;
            G.fx?.ring?.(t1, 4.4, 0.35, '#ff5a2e', 1);
            k.burst(k.smoke, t1, 9, 7, 1.5, () => ({
              s: k.rr(0.25, 0.45),
              drag: 4,
              c: '#fff6e8',
              c2: '#c9b199',
              life: 0.45,
            }));
            G.fx?.shake?.(0.35 * k.clamp(1 - G.cam.position.distanceTo(s.p) / 22, 0, 1));
          }
          if (s.t > s.life) {
            k.drop(s);
          }
        },
        draw(s) {
          const g = s.g,
            a = min(1, s.t * 7) * (1 - ramp(s.t, 1.15, 1.4)),
            H = s.top + 3;
          g.tube.scale.set(3 * a || 0.01, H, 3 * a || 0.01);
          g.up.forEach((m, i) => {
            const w = ((s.state ? -(s.t - s.drop) * 4 : s.t * 1.1) + (i >> 2) / 3 + 9) % 1,
              r = m.rotation.y;
            m.position.set(sin(r) * 2.95 * a, 0.5 + w * (H - 1), cos(r) * 2.95 * a);
            m.scale.set(1, s.state ? -1.5 : 1, 1).multiplyScalar(sin(w * PI) * a || 0.01);
          });
        },
      },
    },
    look: {
      s: 0.32,
      p: [0.5, -0.42, -0.88],
      m: [0.1, 0.85],
      fl: 0,
      // wait for the lift, press the button a few times
      load(t, v) {
        const b = bump(t);
        v.o.ry += 0.55 * b;
        v.o.x -= 0.1 * b;
        v.o.rz += 0.1 * b;
        v.lh.x += 0.16 * b;
        v.lh.y += (0.2 + 0.05 * abs(sin(t * 28))) * b;
        v.lh.z -= 0.16 * b;
      },
      inspect(v, q, e) {
        v.o.x -= 0.2 * e;
        v.o.y += (0.1 + 0.05 * sin(q * 13)) * e;
        v.o.ry += (2.5 + 0.2 * sin(q * 9)) * e;
        v.lh.y -= 0.5 * e;
      },
      pose(v) {
        v.o.y += 0.05 * bump(v.act, 0.03, 0.3);
      },
    },
    hold: { p: [-0.36, 0.98, 0.32], s: 0.68, k: 1.7 },
    move(b, m) {
      const open =
        m.k >= 0
          ? bump(m.k, 0.7, 1)
          : max(1 - ramp(m.act, 0.3, 0.6), bump(show(m), 0.3, 0.8)) * ramp(m.act, -0.05, 0.04);
      b.a.position.x = -0.16 * open;
      b.b.position.x = 0.16 * open;
      let picked3;
      if (m.k >= 0) {
        picked3 = 1.3 - 2.6 * ease(m.k);
      } else if (m.act < 0.8) {
        picked3 = -1.3 + 0.6 * sin(m.act * 20) * exp(-m.act * 5);
      } else {
        picked3 = -1.3 + 0.05 * sin(m.t * 3);
      }
      hinge(b.arrow, 'z', picked3, 0, 0.67);
      let picked4;
      if (m.k >= 0) {
        picked4 = 13;
      } else if (m.act < 0.5) {
        picked4 = -22;
      } else if (show(m)) {
        picked4 = 6;
      } else {
        picked4 = 0;
      }
      hinge(b.wheel, 'x', spinUp(b, m, picked4), 0, 0.98, 0.36);
    },
    // bing, bonnng. Doors
    sound({ take, dip }) {
      take(
        'lift',
        1.15,
        (p) => {
          p.part('clack', 1.3, { size: 0.9 });
          p.struck('bell', 1175, 1, { d: 0.26 });
          p.tone('sine', 1175, 1175, 0.22, 0.5);
          p.struck('bell', 932, 1, { dl: 0.22, d: 0.42 });
          p.tone('sine', 932, 932, 0.6, 0.6, { dl: 0.22 });
          p.drop(60, 0.5, 0.2, { dirt: 1 });
          p.noise('bandpass', 520, 300, 0.3, 0.7, { dl: 0.04, a: 0.1, q: 1.5 });
          p.struck('tin', 130, 0.35, { dl: 0.4, d: 0.8 });
        },
        1,
        { rv: 0.2, wild: 0.006 },
      );
      dip(0.6, 0.25);
    },
    sounds: {
      // three buttons, it hums, it stops
      reload({ take }) {
        take(
          'lift_reload',
          1.5,
          (p) => {
            [0, 0.15, 0.3].forEach((t, i) => {
              p.part('click', 0.8, { dl: t });
              p.tone('sine', 660 * p.semi(i * 2), 660 * p.semi(i * 2), 0.07, 0.5, { dl: t, stay: 0.5 });
            });
            p.tone('sawtooth', 62, 110, 0.8, 0.5, { dl: 0.45, a: 0.15, stay: 0.6, lp: 700, fm: [2, 0.6, 0.6] });
            p.struck('tin', 125, 1.2, { dl: 1.3, d: 1.4 });
            p.struck('log', 90, 0.8, { dl: 1.3 });
          },
          0.3,
        );
      },
      hit({ struck }) {
        struck('bell', 1976, 0.11, { d: 0.1 });
      },
      // the music, as much of it as anybody gets to hear
      ding({ take }) {
        take(
          'lift_ding',
          1.5,
          (p) => {
            p.struck('bell', 1047, 0.7, { d: 0.3 });
            p.noise('bandpass', 420, 700, 0.5, 0.3, { a: 0.1, q: 2 });
            [0, 4, 7, 11, 14, 11, 7].forEach((n, i) => {
              const f = 523 * p.semi(n);
              p.tone('sine', f, f, 0.3, 0.5, { dl: 0.12 + i * 0.13, flut: [6, 0.5] });
              p.struck('wood', f * 2, 0.25, { dl: 0.12 + i * 0.13 });
            });
            for (let i = 0; i < 6; i++) {
              p.noise('highpass', 7000, 6500, 0.03, 0.16, { dl: 0.12 + i * 0.13 });
            }
            p.pluck(87, 0.5, 0.5, { soft: 0.8, dl: 0.12 });
            p.pluck(131, 0.4, 0.45, { soft: 0.8, dl: 0.51 });
          },
          0.17,
          { takes: 1, wild: 0 },
        );
      },
      // the cable gives up
      drop({ take, tail, dip }) {
        take(
          'lift_drop',
          1.4,
          (p) => {
            p.pluck(190, 0.25, 0.6, { soft: 0, bend: 0.5 });
            p.air(1500, 0.2, 0.5, { at: 0.85 });
            p.crack(1.2, 1800, { dl: 0.17 });
            p.struck('tin', 118, 1.5, { dl: 0.17, d: 4, hard: 2 });
            p.struck('log', 76, 1, { dl: 0.17 });
            p.drop(36, 1, 0.5, { dl: 0.17, dirt: 6 });
            p.blast(3000, 0.4, 0.9, { dl: 0.17, dirt: 4 });
            p.drops('tin', 620, 6, 0.4, { dl: 0.32, gap: 0.1, d: 0.6 });
            p.room('hall', 0.2);
          },
          1.3,
        );
        tail(0.5);
        dip(0.4, 0.4);
      },
    },
    limits: { loud: 0.32, reach: 17, extra: 2.5, prio: 1.3, feel: 'heavy' },
    bot: { arc: [13, 1.5], feet: 1 },
    puff: { c: '#fff3a0', d: '#f0b429', v: 15, n: 4, s: 0.24, g: 6, life: 0.5 },
  },

  // ---- come here. Now go away
  magnet: {
    cd: 0.12,
    clip: 36,
    rel: 1.3,
    kick: 1.4,
    shake: 0.03,
    punch: 0.02,
    range: 15,
    hit: 34,
    push: 28,
    reach: 19,
    stand: 'boombox',
    fire(p, o, d, s, mine) {
      const at = k.muzzle(p, k.V()),
        reach = k.rayWorld(o, d, 15).t,
        side = t1.crossVectors(d, UP).normalize();
      // field lines: bent sparks that fall into the mouth
      for (let i = 0; i < 4; i++) {
        const l = k.rr(4, max(5, reach)),
          w = (i % 2 ? 1 : -1) * k.rr(0.4, 1) * l * 0.16;
        t2.copy(o).addScaledVector(d, l).addScaledVector(side, w).y += k.rr(-0.5, 0.6);
        k.spark(t2, {
          v: t3
            .copy(at)
            .sub(t2)
            .multiplyScalar(4)
            .addScaledVector(side, w * 2),
          c: i % 2 ? '#4be1ff' : '#ff6a5c',
          s: 0.9,
          line: 1.5,
          life: 0.22,
          g: 0,
        });
      }
      const ring = t2.copy(at).addScaledVector(d, 1.5 + ((s >>> 3) % 5));
      if (s & 1) {
        G.fx?.ring?.(ring, 0.7 + ring.distanceTo(at) * 0.2, 0.16, '#dfe6f5', 0);
      }
      if (!mine) {
        return;
      }
      const st = k.state(p);
      crowd((q) => {
        if (q === p) {
          return;
        }
        k.centre(q, t1).sub(o);
        const l = t1.length(),
          t = t1.dot(d);
        if (l > 15.5 || t < 0 || Math.sqrt(max(0, l * l - t * t)) > 0.9 + l * 0.15 + 0.5 * q.scale) {
          return;
        }
        t1.divideScalar(l || 1);
        if (k.rayWorld(o, t1, l).t < l - 1) {
          return;
        }
        if (l < 3.6 && !(st.snap > G.time)) {
          st.snap = G.time + 0.72;
          k.sound('magnet_clang', p.p, { own: p.id === G.me });
          k.burst(k.spark, t2.copy(o).addScaledVector(t1, l - 0.6), 12, 10, 8, () => ({ s: 1.2, line: 1 }));
          t1.y = max(t1.y, 0) + 0.35;
          return k.hurt(q, 34, p.id, 'magnet', t1.normalize(), { knock: 25 });
        }
        if (l < 4 && st.snap > G.time + 0.5) {
          return;
        } // on its way out
        t1.negate();
        t1.y += 0.12;
        k.hurt(q, 4.5, p.id, 'magnet', t1.normalize(), { knock: k.clamp(1.5 + l * 0.35, 2, 5.2) });
      });
      // a car is heavier than you are
      const c = k.hitCar(o, d, reach, p.id);
      if (c) {
        k.hurtVehicle(c.v, 6, p.id, 'magnet');
        k.shove(p, t1.copy(d).multiplyScalar(4.6));
      }
    },
    look: {
      s: 0.33,
      p: [0.48, -0.44, -0.8],
      m: [0.2, 1.1],
      fl: 0,
      // chatter the teeth until the junk comes off
      load(t, v) {
        const b = bump(t);
        v.o.rx += 0.45 * b;
        v.o.rz -= 0.25 * b;
        v.o.y += sin(t * 62) * 0.03 * bump(t, 0.15, 0.85);
        v.lh.y += 0.42 * bump(t, 0.1, 0.9);
        v.lh.x += 0.05 * b;
      },
      inspect(v, q, e) {
        v.o.x -= 0.2 * e;
        v.o.y += 0.1 * e;
        v.o.ry += (2.2 + 0.3 * sin(q * 10)) * e;
        v.o.rz += 0.15 * sin(q * 18) * e;
        v.lh.y -= 0.5 * e;
      },
      pose(v) {
        if (v.fire && v.k < 0) {
          v.o.z -= 0.06;
          v.o.x += sin(v.t * 83) * 0.006;
          v.o.y += sin(v.t * 67) * 0.006;
        }
      },
    },
    hold: { p: [-0.34, 0.96, 0.3], s: 0.7, k: 0.3 },
    move(b, m) {
      const talk = m.k >= 0 ? 0.28 * abs(sin(m.k * 34)) * bump(m.k) : max(0, sin(show(m) * 50)) * 0.25;
      b.v = (b.v || 0) + ((m.fire && m.k < 0 ? -0.22 + 0.05 * sin(m.t * 50) : 0) - (b.v || 0)) * min(1, m.dt * 12);
      hinge(b.jaw, 'x', b.v + talk + 0.02 * sin(m.t * 2), 0, 0.2, -0.2);
    },
    // vmmmm, tik: a hum that throbs, and every paper clip in the street
    sound({ take, whirr }) {
      whirr({
        f: 311,
        v: 0.34,
        parts: [
          ['triangle', 1, 1],
          ['triangle', 1.027, 1],
          ['sine', 2.01, 0.4],
          ['sine', 2.05, 0.4],
          ['sawtooth', 0.5, 0.2],
        ],
        lp: 2400,
        hold: 0.2,
        down: 0.35,
        up: 0.05,
      });
      take(
        'magnet',
        0.16,
        (p) => {
          p.struck('steel', p.rr(2300, 3600), 1, { dl: p.rr(0, 0.05), d: 0.05, hard: 2 });
          p.struck('steel', p.rr(1900, 2800), 0.6, { dl: p.rr(0.05, 0.09), d: 0.05 });
        },
        0.55,
        { takes: 6, wild: 0.08 },
      );
    },
    sounds: {
      reload({ take }) {
        take(
          'magnet_reload',
          1.2,
          (p) => {
            p.tone('sawtooth', 70, 420, 0.8, 0.35, { a: 0.1, stay: 0.6, lp: 1600, vib: [25, 12] });
            p.tone('sine', 400, 3200, 0.8, 0.12, { a: 0.2, stay: 0.6 });
            p.drops('steel', 2500, 9, 0.7, { dl: 0.1, gap: 0.14, d: 0.06 });
            p.part('clack', 1.3, { dl: 0.95, size: 1.8 });
          },
          0.22,
        );
      },
      hit({ tone }) {
        tone('triangle', 311, 620, 0.07, 0.7, { lp: 1400 });
      },
      // everything arrives at once
      clang({ take, tail, dip }) {
        take(
          'magnet_clang',
          1.2,
          (p) => {
            p.crack(1, 2600);
            p.struck('tin', 142, 1.2, { d: 5, hard: 2 });
            p.struck('steel', 690, 0.7, { d: 0.25 });
            p.drop(52, 0.7, 0.2);
            p.drops('steel', 2500, 10, 0.9, { dl: 0.07, gap: 0.1, d: 0.08 });
            p.room('tin', 0.15);
          },
          0.7,
        );
        tail(0.3);
        dip(0.6, 0.25);
      },
    },
    limits: { loud: 0.42, lim: [0.07, 4], extra: 1.3, feel: 'zap' },
    duel: 2,
    puff: { c: '#ff6a5c', d: '#4be1ff', v: 16, n: 1, s: 0.15, life: 0.35, wide: 2.5, star: 0 },
  },

  // ---- down one, out of the other
  flush: {
    cd: 0.62,
    clip: 6,
    rel: 1.6,
    kick: 10,
    shake: 0.12,
    punch: 0.25,
    range: 26,
    hit: 42,
    push: 15,
    stand: 'bubble',
    fire(p, o, d, s, mine) {
      const w = k.rayWorld(o, d, 30),
        h = k.rayPlayers(o, d, w.t, p.id, 0.15),
        c = k.hitCar(o, d, h ? h.t : w.t, p.id);
      let atBy;
      if (c) {
        atBy = c.t;
      } else if (h) {
        atBy = h.t;
      } else {
        atBy = w.t;
      }
      const at = k.V().copy(o).addScaledVector(d, atBy);
      const m = k.muzzle(p, k.V()),
        l = at.distanceTo(m);
      // a jet of water
      for (let i = 0, n = min(14, 4 + l * 0.5); i < n; i++) {
        k.cube(t1.copy(m).lerp(at, i / n), {
          v: t2.copy(d).multiplyScalar(k.rr(3, 12)).setY(k.rr(0, 3)),
          s: k.rr(0.1, 0.24),
          c: i % 3 ? '#7fe4ff' : '#ffffff',
          life: k.rr(0.25, 0.5),
          g: 16,
        });
      }
      G.fx?.tracer?.(m, at, '#7fe4ff', 1.3);
      splash(at);
      if (!h && !c && w.kind != 'none') {
        door(p, w, s, mine);
      }
      if (!mine) {
        return;
      }
      if (c) {
        k.hurtVehicle(c.v, 42, p.id, 'flush');
      }
      crowd((q) => {
        const g = q === h?.pl ? 0 : k.gap(at, q);
        if (q === p || g > 2.2) {
          return;
        }
        k.centre(q, t1).sub(at).normalize();
        t1.addScaledVector(d, 0.7).y += 0.5;
        k.hurt(q, 42 * (1 - (g / 2.2) * 0.6), p.id, 'flush', t1.normalize(), { knock: 13 });
      });
    },
    shots: {
      flush: {
        make(g) {
          g.doors = [part(g, 'flush.a', 1.05), part(g, 'flush.b', 1.05)];
          g.water = part(g, 'flush.water', 1.05);
        },
        cap: 16,
        stays: 1,
        size: 0.95,
        start(s) {
          only(s, 2);
          s.life = 16;
          const other = twin(s);
          s.n = other ? 1 - other.n : 0;
          if (other) {
            k.sound('flush_open', s.p);
          }
          s.g.doors.forEach((m, i) => {
            m.visible = i == s.n;
          });
        },
        step(s, dt) {
          if (s.t > s.life) {
            splash(s.p, 4);
            return k.drop(s);
          }
          if ((s.tick -= dt) < 0) {
            s.tick = 0.4;
            // the wall it hangs on is gone
            if (!solid(s.p.x - s.d.x * 0.3, s.p.y - s.d.y * 0.3, s.p.z - s.d.z * 0.3)) {
              splash(s.p, 4);
              return k.drop(s);
            }
            if (twin(s)) {
              k.smoke(t1.copy(s.p).addScaledVector(s.d, 0.3), {
                v: t2.copy(s.d).multiplyScalar(1.2),
                s: 0.18,
                c: '#dff7ff',
                c2: '#8fdcf5',
                op: 0.5,
                life: 0.6,
              });
            }
          }
          const to = twin(s);
          if (!to || s.t < 0.4 || to.t < 0.4) {
            return;
          }
          crowd((q) => {
            if (inside(q, s)) {
              travel(q, s, to);
            }
          });
        },
        draw(s) {
          const open = twin(s) ? 1 : 0,
            g = s.g,
            a = min(1, s.t * 6);
          s.g.quaternion.setFromUnitVectors(t1.set(0, 0, 1), s.d);
          g.scale.setScalar(
            a * (1 + 0.3 * bump(s.t, 0.1, 0.35)) * (s.t > s.life - 1 ? 1 + 0.05 * sin(s.t * 40) : 1) || 0.01,
          );
          g.water.rotation.z = -s.t * (open ? 5 : 0.6);
          g.water.scale.setScalar(open ? 1.05 : 0.8);
        },
        shot(s) {
          splash(s.p, 6);
          k.sound('flush_clog', s.p);
          vanish(s, 'flush');
        },
      },
    },
    look: {
      s: 0.34,
      p: [0.48, -0.44, -0.82],
      m: [0.16, 1.05],
      fl: 0,
      // pull the chain, wait for the tank
      load(t, v) {
        const b = bump(t);
        v.o.rz -= 0.2 * b;
        v.o.rx -= 0.12 * b;
        v.o.y += sin(t * 70) * 0.01 * bump(t, 0.35, 0.9);
        v.lh.x -= 0.06 * b;
        v.lh.y += (0.25 - 0.3 * bump(t, 0.2, 0.4)) * bump(t, 0, 0.6);
        v.lh.z += 0.24 * bump(t, 0, 0.6);
      },
      inspect(v, q, e) {
        v.o.x -= 0.2 * e;
        v.o.y += 0.08 * e;
        v.o.ry += (1.1 + 0.3 * sin(q * 7)) * e;
        v.o.rx += 0.25 * e;
        v.lh.y -= 0.5 * e;
      },
    },
    hold: { p: [-0.34, 0.95, 0.3], s: 0.7, k: 1.4 },
    move(b, m) {
      // the lid flaps like a mouth and lies back otherwise
      const shut = m.k >= 0 ? bump(m.k, 0.1, 0.95) : max(0, sin(show(m) * 40)) * 0.7;
      hinge(
        b.lid,
        'x',
        -1.25 + 0.5 * sin(m.act * 26) * exp(-m.act * 6) * +(m.act < 1) + shut * 1.25 * 0.5,
        0,
        0.62,
        1.02,
      );
      let picked5;
      if (m.act < 0.5) {
        picked5 = -24;
      } else if (m.k >= 0) {
        picked5 = -14;
      } else {
        picked5 = -3;
      }
      hinge(b.water, 'z', spinUp(b, m, picked5, 5), 0, 0.16);
      hinge(
        b.chain,
        'x',
        0.5 * sin(m.act * 11) * exp(-m.act * 3) * +(m.act < 2) + 0.06 * sin(m.t * 2),
        -0.48,
        0.62,
        -0.44,
      );
      b.chain.position.y -= 0.12 * bump(m.k, 0.2, 0.4);
      hinge(b.roll, 'x', b.q * 0.15, 0.47, 0.42, 0.06);
    },
    // clonk, gulp, gulp, gulp
    sound({ take, dip }) {
      take(
        'flush',
        0.6,
        (p) => {
          p.struck('china', 360, 1.3, { d: 3, hard: 1.5 });
          p.struck('china', 610, 0.6, { d: 2 });
          p.struck('log', 170, 0.4);
          p.room('box', 0.25);
          [
            [0.12, 560],
            [0.26, 440],
            [0.41, 330],
          ].forEach(([t, f]) => {
            p.tone('sine', f * 0.9, f * 0.42, 0.05, 0.8, { dl: t, stay: 0.4 });
            p.tone('sine', f * 0.45, f * 1.15, 0.055, 1, { dl: t + 0.045, stay: 0.4 });
            p.noise('lowpass', f * 3, f, 0.07, 0.7, { dl: t, q: 7 });
          });
        },
        1,
      );
      dip(0.6, 0.3);
    },
    sounds: {
      // the tank fills up, the lid goes back on
      reload({ take }) {
        take(
          'flush_reload',
          1.5,
          (p) => {
            p.noise('highpass', 2600, 4200, 1, 0.35, { a: 0.1, stay: 0.7 });
            p.noise('bandpass', 420, 1500, 1, 1, { a: 0.1, stay: 0.7, q: 6 });
            p.tone('sine', 1900, 2300, 0.1, 0.2, { dl: 1, vib: [40, 200] });
            p.struck('china', 330, 1.3, { dl: 1.2, d: 2.4 });
            p.struck('china', 410, 0.7, { dl: 1.29, d: 1.6 });
          },
          0.16,
        );
      },
      hit({ take }) {
        take(
          'flush_hit',
          0.2,
          (p) => {
            p.tone('sine', 260, 760, 0.06, 1, { stay: 0.3 });
            p.noise('lowpass', 1900, 500, 0.07, 0.6, { q: 6 });
          },
          0.21,
        );
      },
      open({ take }) {
        take(
          'flush_open',
          0.9,
          (p) => {
            p.struck('china', 440, 0.8, { d: 2 });
            p.noise('bandpass', 380, 1500, 0.7, 1.5, { a: 0.25, stay: 0.4, q: 2.5, flut: [7, 0.7] });
            p.noise('bandpass', 1100, 3600, 0.7, 0.6, { a: 0.3, stay: 0.4, q: 4, flut: [14, 0.8] });
            p.tone('sine', 90, 210, 0.6, 0.5, { a: 0.2, flut: [7, 0.6] });
          },
          0.3,
        );
      },
      // in here, out there
      travel({ take, dip }) {
        take(
          'flush_travel',
          0.8,
          (p) => {
            p.noise('bandpass', 260, 3400, 0.24, 2, { a: 0.05, stay: 0.5, q: 2.5 });
            p.tone('sine', 130, 1050, 0.2, 0.8, { stay: 0.6, vib: [26, 60] });
            p.struck('skin', 330, 1, { dl: 0.25, d: 0.3 });
            p.noise('lowpass', 3400, 350, 0.35, 1.4, { dl: 0.26, q: 1.5 });
            for (let i = 0; i < 5; i++) {
              p.tone('sine', p.rr(400, 800), p.rr(1000, 1700), 0.04, 0.3, { dl: p.rr(0.3, 0.6), stay: 0.3 });
            }
            p.room('tube', 0.3);
          },
          0.3,
        );
        dip(0.6, 0.3);
      },
      // blocked. It burps
      clog({ take }) {
        take(
          'flush_clog',
          0.6,
          (p) => {
            for (const [t, f] of [
              [0, 260],
              [0.1, 210],
            ]) {
              p.tone('sine', f * 0.7, f * 1.3, 0.07, 0.9, { dl: t, stay: 0.4 });
            }
            p.say('oaou', [105, 92, 70], 0.32, 1, { dl: 0.18, rough: 0.8, breath: 0.2, size: 0.8 });
          },
          0.43,
        );
      },
    },
    limits: { loud: 0.42, extra: 3.6, feel: 'wet' },
    duel: 1,
    puff: { c: '#ffffff', d: '#4bc8f5', v: 22, n: 5, s: 0.2, g: 14, life: 0.55, wide: 2, star: 0 },
  },

  // ---- good morning. What it does not hit it lands beside, and then it is a trampoline
  bed: {
    cd: 0.8,
    clip: 3,
    rel: 1.8,
    kick: 17,
    shake: 0.22,
    punch: 0.45,
    range: 26,
    speed: 31,
    hit: 40,
    total: 70,
    push: 30,
    stand: 'rpg',
    fire(p, o, d, s, mine) {
      k.toss('bed', p, o, d, s, mine);
      dust(k.muzzle(p, t2), 5, '#ffffff', '#dfe8ff');
      if (mine) {
        k.kickBack(p, d, p.ground ? 3 : 7);
      }
    },
    shots: {
      bed: {
        make(g) {
          g.m = part(g, 'bed.mat', 1.3);
        },
        cap: 18,
        stays: 1,
        size: 1,
        up: 0.4,
        push: 1,
        start(s) {
          s.v.copy(s.d).multiplyScalar(31);
          s.v.y += 3;
          s.life = 5;
          s.r = 0.45;
          s.yaw = atan2(s.d.x, s.d.z);
          s.next = new Map();
          s.sq = -9;
        },
        step(s, dt) {
          if (!s.state) {
            s.v.y -= 17 * k.G.grav * dt;
            const h = k.sweep(s, dt);
            s.g.rotation.set(s.t * 7, s.yaw, 0, 'YXZ');
            if (h?.pl || h?.veh) {
              t1.copy(s.v).normalize().y += 0.35;
              k.sound('bed_boing', s.p, { pitch: 1.2 });
              if (s.mine) {
                if (h.pl) {
                  k.hurt(h.pl, 40, s.by, 'bed', t1.normalize(), { knock: 27 });
                } else {
                  k.hurtVehicle(h.veh, 40, s.by, 'bed');
                }
              }
              feathers(s.p);
              s.hit.push(h.veh || h.pl.id);
              s.skip = h.pl?.id;
              s.v.set(-s.v.x * 0.12, 5, -s.v.z * 0.12);
            } else if (h?.wall) {
              if (h.wall.n.y > 0.5) {
                s.state = 1;
                s.t = 0;
                s.life = 12;
                s.v.set(0, 0, 0);
                s.p.y = floor(s.p);
                s.sq = G.time;
                only(s, 3);
                k.sound('bed_boing', s.p, { vol: 0.7 });
                dust(s.p, 6);
              } else {
                k.bounce(s, h.wall.n, 0.25, 0.5);
              }
            } else if (s.t > s.life) {
              fizz(s);
            }
            return;
          }
          rest(s, dt);
          if (s.t > s.life) {
            feathers(s.p);
            return k.drop(s);
          }
          crowd((q) => {
            const dy = q.p.y - s.p.y,
              ready = !(s.next.get(q.id) > G.time);
            if (!ready || flat(q, s) > 1.25 + q.r * q.scale * 0.5 || dy < -0.3 || dy > 0.75 || q.v.y > 4) {
              return;
            }
            s.next.set(q.id, G.time + 0.45);
            s.sq = G.time;
            k.sound('bed_boing', s.p, { own: q.id === G.me });
            feathers(s.p, 3);
            if (s.mine && q.id !== s.by && s.n < 3) {
              s.n++;
              k.hurt(q, 10, s.by, 'bed', UP, { knock: 1 });
            }
            if (moves(q)) {
              q.fuel = 1;
              fling(q, 0, 19.5, 0);
            }
          });
        },
        draw(s) {
          if (!s.state) {
            s.g.m.scale.setScalar(1.3);
            return;
          }
          const a = G.time - s.sq,
            w = a < 1 ? sin(a * 26) * exp(-a * 6) * 0.45 : 0,
            k1 = s.t > s.life - 1.2 ? 1 + 0.05 * sin(s.t * 40) : 1;
          s.g.rotation.set(0, s.yaw, 0);
          s.g.position.y += 0.2;
          s.g.m.scale.set(1.3 * k1 * (1 + w * 0.3), 1.3 * (1 - w), 1.3 * k1 * (1 + w * 0.3));
        },
        shot(s) {
          feathers(s.p, 12);
          k.sound('bed_boing', s.p, { pitch: 1.6, vol: 0.7 });
          vanish(s, 'bed');
        },
      },
    },
    look: {
      s: 0.33,
      p: [0.48, -0.46, -0.86],
      m: [0.25, 1.1],
      fl: 0,
      // make the bed
      load(t, v) {
        const b = bump(t);
        v.o.rx -= 0.3 * b;
        v.o.rz += 0.12 * b;
        v.o.y -= 0.06 * b - 0.05 * bump(t, 0.7, 0.82);
        v.lh.y += 0.42 * bump(t, 0.1, 0.95);
        v.lh.x += (0.05 + 0.1 * sin(t * 26)) * b;
        v.lh.z += 0.1 * b;
      },
      inspect(v, q, e) {
        v.o.x -= 0.2 * e;
        v.o.y += 0.1 * e;
        v.o.ry += (1.0 + 0.2 * sin(q * 7)) * e;
        v.o.rx += 0.4 * e;
        v.lh.y -= 0.5 * e;
      },
    },
    hold: { p: [-0.36, 0.94, 0.3], s: 0.7, k: 2.2 },
    move(b, m) {
      let gone;
      if (m.k >= 0) {
        gone = ramp(m.k, 0.45, 0.7);
      } else if (m.act < 0.09) {
        gone = 1;
      } else {
        gone = ramp(m.act, 0.3, 0.55);
      }
      grow(b.mat, m.act < 0.09 && m.k < 0 ? 1 : gone, 0, 0.2, 0.2);
      b.mat.position.z += m.act < 0.09 && m.k < 0 ? m.act * 12 : 0;
      b.mat.position.y += 0.15 * bump(gone, 0.5, 1);
      const out = m.act < 0.6 ? 1 + 1.9 * exp(-m.act * 9) * abs(cos(m.act * 24)) : 1;
      b.coil.scale.z = out;
      b.coil.position.z = 0.66 * (out - 1);
      const ring = (m.act < 0.5 ? 1 - m.act * 2 : 0) + (show(m) ? 0.6 : 0);
      hinge(b.clock, 'z', sin(m.t * 90) * 0.13 * ring, -0.53, 0.13);
      b.clock.position.y += 0.025 * abs(sin(m.t * 70)) * ring;
    },
    // flumpf, eek a eek: a pillow, and two old springs under it
    sound({ take, dip }) {
      take(
        'bed',
        0.62,
        (p) => {
          p.noise('lowpass', 1800, 260, 0.17, 2, { a: 0.003 });
          p.struck('flesh', 95, 1, { d: 2 });
          p.struck('log', 170, 0.6);
          for (const [t, a, b] of [
            [0.09, 560, 890],
            [0.21, 930, 620],
            [0.36, 640, 1010],
          ]) {
            for (const [k, v] of [
              [1, 0.75],
              [2.63, 0.5],
              [4.2, 0.2],
            ]) {
              p.tone('triangle', a * k, b * k, 0.1, v, { dl: t, a: 0.02, stay: 0.5, flut: [71, 0.8] });
            }
          }
          p.spring(160, 0.3, 0.25, { dl: 0.06 });
        },
        1,
      );
      dip(0.5, 0.3);
    },
    sounds: {
      // shaken up, and somebody is not awake yet
      reload({ take }) {
        take(
          'bed_reload',
          1.6,
          (p) => {
            for (const t of [0, 0.24]) {
              p.struck('flesh', 100, 1.2, { dl: t, d: 2 });
              p.noise('lowpass', 1300, 250, 0.12, 1, { dl: t });
            }
            p.say('aaoum', [165, 235, 190, 120, 95], 0.85, 0.6, { dl: 0.5, breath: 0.6 });
            p.spring(190, 0.2, 0.3, { dl: 1.35 });
            p.part('hinge', 0.5, { dl: 1.3, size: 1.5 });
          },
          0.14,
        );
      },
      hit({ take }) {
        take(
          'bed_hit',
          0.25,
          (p) => {
            p.noise('lowpass', 1000, 200, 0.14, 1);
            p.struck('flesh', 110, 0.8);
          },
          0.38,
        );
      },
      boing({ take }) {
        take(
          'bed_boing',
          0.85,
          (p) => {
            p.struck('flesh', 105, 1.1, { d: 1.6 });
            p.noise('lowpass', 900, 250, 0.08, 0.8);
            p.spring(128, 0.55, 0.8, { gap: 0.075 });
            p.tone('triangle', 620, 1020, 0.1, 0.2, { dl: 0.1, a: 0.02, flut: [71, 0.8] });
          },
          0.53,
        );
      },
    },
    limits: { loud: 0.25, extra: 5.2, reach: 16, feel: 'blunt' },
    duel: 1,
    bot: { arc: [17, 3], min: 3 },
    puff: { c: '#ffffff', d: '#dfe8ff', v: 18, n: 5, s: 0.26, g: 5, life: 0.6, wide: 2.5 },
  },

  // ---- sticks to shoes
  gum: {
    cd: 0.28,
    clip: 12,
    rel: 1.4,
    kick: 6,
    shake: 0.07,
    punch: 0.12,
    range: 24,
    speed: 37,
    hit: 21,
    total: 45,
    stand: 'bubble',
    fire(p, o, d, s, mine) {
      k.toss('gum', p, o, k.scatter(d, 0.012 * (mine ? k.tight(p) : 1), k.rng(s), t1), s, mine);
      k.smoke(t2.copy(k.muzzle(p, t2)).setY(t2.y + 0.3), {
        v: t1.set(k.rr(-0.5, 0.5), 2.5, k.rr(-0.5, 0.5)),
        s: 0.24,
        c: '#ffffff',
        c2: '#d9d2e6',
        op: 0.6,
        life: 0.5,
      });
    },
    shots: {
      gum: {
        look: ['gum.glob', 'scoop', 0.9],
        cap: 30,
        push: 1,
        start(s) {
          s.v.copy(s.d).multiplyScalar(37);
          s.v.y += 1.6;
          s.life = 2;
          s.r = 0.24;
        },
        step(s, dt) {
          s.v.y -= 15 * k.G.grav * dt;
          const h = k.sweep(s, dt);
          k.face(s, s.v);
          s.g.scale.set(1 + 0.12 * sin(s.t * 38), 1 - 0.12 * sin(s.t * 38), 1.15);
          if (h?.pl || h?.veh) {
            k.strike(s, h, 21, 3);
          }
          if (!h && s.t < s.life) {
            return;
          }
          k.sound('gum_splat', s.p);
          bits(s.p, 5, ['#ff6fb5', '#ffc2e2'], 0.13, 4);
          if (h?.wall?.n.y > 0.6) {
            k.add('gum_mess', s.by, s.mine, s.p.setY(floor(s.p)), UP, s.seed);
          }
          k.drop(s);
        },
      },
      gum_mess: {
        look: ['gum.mess', 'scoop', 1.15],
        cap: 24,
        stays: 1,
        start(s) {
          only(s, 5);
          s.life = 6;
          s.yaw = s.f() * 6;
          s.next = new Map();
        },
        step(s, dt) {
          rest(s, dt);
          crowd((q) => {
            if (q.id === s.by || k.friend(s.by, q) || flat(q, s) > 1.35 || abs(q.p.y - s.p.y) > 0.5) {
              return;
            }
            // heavy legs, but a jump always gets you out
            if (moves(q) && q.ground) {
              const f = exp(-22 * dt);
              q.v.x *= f;
              q.v.z *= f;
            }
            const b = s.next.get(q.id) || { n: 0, t: G.time + 0.25 };
            s.next.set(q.id, b);
            if (G.time < b.t || b.n > 5) {
              return;
            }
            b.n++;
            b.t = G.time + 0.5;
            k.sound('gum_splat', s.p, { vol: 0.5, pitch: 1.4 });
            if (s.mine) {
              k.hurt(q, 4, s.by, 'gum', UP, {});
            }
          });
          if (s.t > s.life) {
            k.drop(s);
          }
        },
        draw(s) {
          const a = min(1, s.t * 8) * min(1, (s.life - s.t) * 3);
          s.g.rotation.y = s.yaw;
          s.g.scale.set(a || 0.01, a * (1 + 0.5 * bump(s.t, 0, 0.3)) || 0.01, a || 0.01);
        },
      },
    },
    onHit(p) {
      k.slow(p, 0.9);
    },
    look: {
      s: 0.33,
      p: [0.48, -0.43, -0.84],
      m: [0.12, 1.2],
      fl: 0,
      // whistle stop: shake the jar, pull the cord
      load(t, v) {
        const b = bump(t);
        v.o.rz -= (0.25 + 0.2 * sin(t * 44)) * bump(t, 0, 0.7);
        v.o.y += 0.04 * abs(sin(t * 40)) * bump(t, 0, 0.7);
        v.o.rx -= 0.2 * b;
        v.lh.y += 0.5 * bump(t, 0.55, 0.95);
        v.lh.z -= 0.2 * bump(t, 0.55, 0.95);
        v.o.y -= 0.05 * bump(t, 0.75, 0.88);
      },
      inspect(v, q, e) {
        v.o.x -= 0.2 * e;
        v.o.y += (0.08 + 0.012 * sin(q * 70)) * e;
        v.o.ry += (1.35 + 0.2 * sin(q * 6)) * e;
        v.lh.y -= 0.5 * e;
      },
      pose(v) {
        v.o.y += 0.008 * sin(v.t * 32) * +(v.act < 0.5);
      },
    },
    hold: { p: [-0.34, 0.97, 0.26], s: 0.7, k: 0.9 },
    move(b, m) {
      let qBy;
      if (m.act < 0.35) {
        qBy = 24;
      } else if (m.k >= 0) {
        qBy = -10;
      } else if (show(m)) {
        qBy = 12;
      } else {
        qBy = 0;
      }
      const q = spinUp(b, m, qBy, 5);
      hinge(b.a, 'x', q, 0, -0.2, -0.34);
      hinge(b.b, 'x', q, 0, -0.2, 0.14);
      hinge(b.c, 'x', q, 0, -0.2, 0.6);
      b.rod.position.set(0, 0.1 * cos(q) - 0.1, 0.1 * sin(q));
    },
    // p, tchoo: spat out
    sound({ take }) {
      take(
        'gum',
        0.24,
        (p) => {
          p.struck('flesh', 330, 0.8, { hard: 2 });
          p.tone('sine', 190, 620, 0.025, 0.8, { stay: 0.4 });
          p.noise('bandpass', 4600, 2200, 0.085, 2, { dl: 0.018, a: 0.006, q: 0.9 });
          p.say('yu', [360, 225], 0.1, 0.55, { dl: 0.05, breath: 0.9 });
          p.noise('lowpass', 1900, 500, 0.05, 0.5, { dl: 0.13, q: 9 });
        },
        1,
        { takes: 4, wild: 0.07 },
      );
    },
    sounds: {
      // nyam, nyam, nyam, and a bubble that goes pop
      reload({ take }) {
        take(
          'gum_reload',
          1.3,
          (p) => {
            for (const [t, f] of [
              [0, 190],
              [0.22, 165],
              [0.44, 200],
            ]) {
              p.say('mam', [f, f * 0.85], 0.15, 0.9, { dl: t, breath: 0.3 });
              p.noise('lowpass', 900, 2400, 0.05, 0.9, { dl: t + 0.1, q: 9 });
            }
            p.tone('sine', 260, 460, 0.3, 0.4, { dl: 0.7, a: 0.08, stay: 0.7 });
            p.crack(1, 2200, { dl: 1.03 });
            p.struck('skin', 420, 1, { dl: 1.03, d: 0.2 });
          },
          0.11,
        );
      },
      hit({ take }) {
        take('gum_hit', 0.15, (p) => p.noise('lowpass', 700, 2600, 0.07, 1, { q: 9 }), 0.15);
      },
      // it sticks, and lets go a little
      splat({ take }) {
        take(
          'gum_splat',
          0.3,
          (p) => {
            p.struck('flesh', 200, 0.9);
            p.noise('lowpass', 1700, 300, 0.08, 1.1, { q: 5 });
            for (const t of [0.1, 0.135, 0.16]) {
              p.noise('bandpass', 1100, 2600, 0.018, 0.7, { dl: t, q: 5 });
            }
            p.tone('sine', 190, 520, 0.05, 0.5, { dl: 0.17 });
          },
          0.52,
          { wild: 0.08 },
        );
      },
    },
    limits: { loud: 0.42, extra: 2.4 },
    bot: { arc: [15, 1.6] },
    puff: { c: '#ff9ccb', d: '#ffffff', v: 20, n: 3, s: 0.2, g: 9, life: 0.5, star: 0 },
  },

  // ---- lets a small storm out of the box
  dryer: {
    cd: 0.75,
    clip: 3,
    rel: 1.8,
    kick: 12,
    shake: 0.16,
    punch: 0.3,
    range: 20,
    speed: 11,
    hit: 13,
    total: 78,
    push: 24,
    stand: 'flame',
    fire(p, o, d, s, mine) {
      const at = k.muzzle(p, k.V());
      k.add('dryer', p.id, mine, k.V(p.p.x, p.p.y + 0.2, p.p.z), d, s)
        .off.copy(at)
        .sub(p.p)
        .setY(0);
      for (let i = 0; i < 6; i++) {
        k.smoke(at, {
          v: t1
            .copy(d)
            .multiplyScalar(k.rr(5, 13))
            .add(t2.set(k.rr(-2, 2), k.rr(-1, 2), k.rr(-2, 2))),
          s: k.rr(0.14, 0.28),
          c: '#e8f7fb',
          c2: '#9fc8d6',
          op: 0.5,
          life: 0.4,
          drag: 3,
        });
      }
      if (mine) {
        k.kickBack(p, d, p.ground ? 2 : 9);
      }
    },
    shots: {
      dryer: {
        make(g) {
          const ring = k.shared('twist', () => new k.THREE.TorusGeometry(1, 0.24, 6, 22).rotateX(PI / 2));
          g.rings = [];
          g.junk = [];
          for (let i = 0; i < 8; i++) {
            g.rings.push(mesh(g, ring, glass(i % 2 ? '#ffffff' : '#9fd6e6', i % 2 ? 0.3 : 0.42)));
          }
          const roll = k.shared('roll', () => new k.THREE.CylinderGeometry(0.11, 0.11, 0.34, 10)),
            card = k.shared('card', () => new k.THREE.BoxGeometry(0.4, 0.1, 0.05));
          ['#ee2f78', '#ffcb1f', '#ff8a1e', '#4be1ff', '#ee2f78'].forEach((c, i) =>
            g.junk.push(mesh(g, i % 2 ? card : roll, k.basic(c))),
          );
        },
        cap: 12,
        stays: 1,
        start(s) {
          s.life = 3.2;
          s.v.set(s.d.x, 0, s.d.z);
          if (s.v.lengthSq() < 0.01) {
            s.v.set(1, 0, 0);
          }
          s.v.normalize();
          s.in = new Map();
          only(s, 3);
          s.p.addScaledVector(s.v, 1.2);
          if (
            k.rayWorld(
              t1
                .copy(s.p)
                .addScaledVector(s.v, -1.2)
                .setY(s.p.y + 1),
              s.v,
              1.6,
            ).t < 1.6
          ) {
            s.p.addScaledVector(s.v, -1.2);
          }
        },
        step(s, dt) {
          let busy = false;
          const R = 2.1;
          crowd((q) => {
            const own = q.id === s.by,
              dy = q.p.y - s.p.y,
              dx = q.p.x - s.p.x,
              dz = q.p.z - s.p.z,
              r = hypot(dx, dz) || 0.01;
            if (k.friend(s.by, q) || (own && s.t < 0.6) || r > R + q.r * q.scale || dy < -1.5 || dy > 4.6) {
              return;
            }
            const b = s.in.get(q.id) || { t: 0, n: 0, at: G.time + 0.08 };
            s.in.set(q.id, b);
            b.t += dt;
            if (b.t > (own ? 0.7 : 1.6) || b.n > 4) {
              return;
            }
            busy ||= !own;
            const x = -dz / r,
              z = dx / r;
            if (moves(q) && !big(q)) {
              const f = 1 - exp(-9 * dt),
                pull = r > 0.9 ? 6 : 0;
              q.ground = false;
              q.v.x += (x * 8 - (dx / r) * pull + s.v.x * 3 - q.v.x) * f;
              q.v.z += (z * 8 - (dz / r) * pull + s.v.z * 3 - q.v.z) * f;
              q.v.y += ((own ? 14 : k.clamp((2.4 - dy) * 5, -5, 9)) - q.v.y) * f;
            }
            if (!s.mine || own || G.time < b.at) {
              return;
            }
            b.at = G.time + 0.28;
            b.n++;
            const last = b.n > 4;
            k.hurt(q, 13, s.by, 'dryer', last ? t1.set(x, 0.8, z).normalize() : UP, { knock: last ? 22 : 0 });
          });
          const sp = busy ? 2.2 : 10.5,
            w = G.world?.ray?.(t1.copy(s.p).setY(s.p.y + 1.1), t2.set(s.v.x, 0, s.v.z).normalize(), sp * dt + 0.7);
          if (w && abs(w.n.y) < 0.5) {
            const into = s.v.x * w.n.x + s.v.z * w.n.z;
            s.v.x -= 2 * into * w.n.x;
            s.v.z -= 2 * into * w.n.z;
          } else {
            s.p.addScaledVector(s.v, sp * dt);
          }
          s.p.y += (floor(s.p, 1.2) - s.p.y) * min(1, dt * 9);
          for (const v of G.vehicles?.list || []) {
            if (
              s.mine &&
              !v.dead &&
              v.hp > 0 &&
              v.driver !== s.by &&
              hypot(v.p.x - s.p.x, v.p.z - s.p.z) < 2.6 &&
              abs(v.p.y - s.p.y) < 3 &&
              !(s.car > G.time)
            ) {
              s.car = G.time + 0.28;
              k.hurtVehicle(v, 13, s.by, 'dryer');
            }
          }
          if ((s.tick -= dt) < 0) {
            s.tick = 0.07;
            const a = k.rr(0, 6.28);
            t1.set(s.p.x + cos(a) * 0.9, s.p.y + 0.15, s.p.z + sin(a) * 0.9);
            k.smoke(t1, {
              v: t2.set(-sin(a) * 5, k.rr(2, 5), cos(a) * 5),
              s: k.rr(0.15, 0.3),
              c: '#fff6e8',
              c2: '#c9b199',
              op: 0.5,
              life: 0.5,
            });
            if (++s.n % 6 == 1) {
              k.sound('dryer_howl', s.p, { pitch: 0.9 + 0.12 * sin(s.t * 5) });
            }
          }
          if (s.t > s.life) {
            dust(s.p, 8);
            k.drop(s);
          }
        },
        draw(s) {
          const a = ease(min(1, s.t * 3.2)) * (1 - ramp(s.t, s.life - 0.4, s.life)) || 0.01;
          s.g.rings.forEach((m, i) => {
            const q = s.t * 9 - i * 0.55,
              r = (0.28 + i * 0.23) * a;
            m.position.set(cos(q) * 0.05 * (i + 1), 0.2 + i * 0.52 * a, sin(q) * 0.05 * (i + 1));
            m.scale.set(r, a, r * 0.9);
            m.rotation.set(0.12 * sin(q), q * 2, 0.12 * cos(q));
          });
          s.g.junk.forEach((m, i) => {
            const q = s.t * (7 - i * 0.5) + i * 1.3,
              h = 0.7 + i * 0.7;
            m.position.set(cos(q) * (0.6 + i * 0.3) * a, h * a + 0.2 * sin(s.t * 5 + i), sin(q) * (0.6 + i * 0.3) * a);
            m.rotation.set(q * 2, q, i);
          });
        },
      },
    },
    look: {
      s: 0.34,
      p: [0.46, -0.42, -0.82],
      m: [0.2, 1.15],
      fl: 0,
      // blow on your own hand, comb it, ready
      load(t, v) {
        const b = bump(t);
        v.o.ry += 0.7 * b;
        v.o.rz -= 0.2 * b;
        v.o.x -= 0.08 * b;
        v.lh.x += 0.15 * b;
        v.lh.y += (0.45 + 0.12 * sin(t * 24)) * b;
        v.lh.z += (0.2 + 0.14 * cos(t * 24)) * b;
      },
      inspect(v, q, e) {
        v.o.x -= 0.2 * e;
        v.o.y += 0.14 * e;
        v.o.ry += (2.6 + 0.3 * sin(q * 9)) * e;
        v.o.rx -= 0.25 * e;
        v.lh.y -= 0.5 * e;
      },
      pose(v) {
        const a = exp(-v.act * 4) * +(v.act < 2);
        v.o.x += sin(v.t * 77) * 0.012 * a;
        v.o.rz += sin(v.t * 63) * 0.04 * a;
      },
    },
    hold: { p: [-0.34, 0.97, 0.32], s: 0.7, k: 1.5 },
    move(b, m) {
      let picked6;
      if (m.act < 0.7) {
        picked6 = 60;
      } else if (m.k >= 0) {
        picked6 = 30 * bump(m.k);
      } else if (show(m)) {
        picked6 = 20;
      } else {
        picked6 = 3;
      }
      hinge(b.fan, 'z', spinUp(b, m, picked6, 5), 0, 0.22, -0.47);
      const w = exp(-m.act * 3) * +(m.act < 2);
      hinge(b.hair, 'x', 0.12 * sin(m.t * 2.3) + w * (0.35 + 0.2 * sin(m.t * 38)) + 0.3 * +(b.v > 15), 0, 0.38, 0.5);
      b.hair.scale.y = 1 + 0.3 * w;
    },
    // click, and a little motor that thinks it is a jet
    sound({ take, dip }) {
      take(
        'dryer',
        0.95,
        (p) => {
          p.part('click', 2, { size: 1.6 });
          p.struck('plastic', 320, 2);
          p.tone('sawtooth', 190, 880, 0.72, 0.45, { a: 0.05, sw: 0.5, stay: 0.6, lp: 4200, flut: [57, 0.4] });
          p.tone('sine', 760, 3520, 0.72, 0.4, { a: 0.1, sw: 0.5, stay: 0.6, vib: [57, 40] });
          p.noise('bandpass', 1400, 4600, 0.75, 0.4, { a: 0.2, stay: 0.5, q: 0.9 });
        },
        1,
      );
      dip(0.5, 0.5);
    },
    sounds: {
      // one, two, three: the knob, and a bit more air each time
      reload({ take }) {
        take(
          'dryer_reload',
          1.6,
          (p) => {
            [0, 0.45, 0.9].forEach((t, i) => {
              p.part('click', 1.2, { dl: t, size: 1.6 });
              p.struck('plastic', 360, 1, { dl: t });
              p.noise('bandpass', 700 + i * 600, 900 + i * 700, 0.36, 0.5 + i * 0.2, {
                dl: t + 0.03,
                a: 0.06,
                stay: 0.5,
              });
              p.tone('sawtooth', 130 + i * 90, 150 + i * 110, 0.36, 0.2, {
                dl: t + 0.03,
                a: 0.06,
                stay: 0.5,
                lp: 1500,
              });
            });
          },
          0.084,
        );
      },
      hit({ air }) {
        air(1500, 0.14, 0.075, { at: 0.2 });
      },
      howl({ take }) {
        take(
          'dryer_howl',
          0.55,
          (p) => {
            p.noise('bandpass', 520, 900, 0.48, 1.2, { a: 0.18, q: 4 });
            p.noise('bandpass', 1300, 1900, 0.48, 0.5, { a: 0.18, q: 9 });
            p.noise('lowpass', 260, 200, 0.45, 0.9, { a: 0.15, flut: [9, 0.8] });
          },
          0.12,
        );
      },
    },
    limits: { loud: 0.2, extra: 6.5, reach: 16, feel: 'shot' },
    bot: { feet: 1 },
    puff: { c: '#e8f7fb', d: '#9fc8d6', v: 24, n: 5, s: 0.28, life: 0.6, wide: 4, star: 0 },
  },

  // ---- they only want to help
  parents: {
    cd: 0.7,
    clip: 3,
    rel: 3,
    kick: 6,
    shake: 0.06,
    punch: 0.1,
    range: 18,
    hit: 8,
    total: 112,
    stand: 'boombox',
    fire(p, o, d, s, mine) {
      k.toss('parents', p, o, d, s, mine);
      dust(k.muzzle(p, t2), 4, '#ffffff', '#cfe3ef');
    },
    shots: {
      parents: {
        make(g) {
          const h = new k.THREE.Group();
          g.add(h);
          g.h = h;
          g.kinds = [part(h, 'parents.mum', 0.95), part(h, 'parents.dad', 0.95)];
          g.rotor = part(h, 'parents.rotor', 0.95);
        },
        cap: 18,
        stays: 1,
        size: 0.5,
        start(s) {
          s.v.copy(s.d).multiplyScalar(15);
          s.v.y += 4;
          s.life = 9.5;
          s.aim = null;
          s.yaw = atan2(s.d.x, s.d.z);
          s.next = 0.6;
          only(s, 3);
          const used = k.live.filter((q) => q !== s && q.type == s.type && q.by == s.by).map((q) => q.slot);
          s.slot = [0, 1, 2].find((i) => !used.includes(i)) ?? 0;
          s.g.kinds.forEach((m, i) => {
            m.visible = i == s.slot % 2;
          });
        },
        step(s, dt) {
          const o = k.owner(s);
          if (!o?.alive) {
            return gone(s);
          }
          // put the remote away and they soon go home
          if (o.w != 'parents') {
            s.life = min(s.life, s.t + 3.5);
          }
          if (s.t > s.life) {
            return gone(s);
          }
          const a = s.slot * 2.094 + s.t * 0.9,
            h = (3.5 + 0.2 * sin(s.t * 2.6 + s.slot)) * o.scale;
          t1.set(o.p.x + cos(a) * 1.9, o.p.y + h, o.p.z + sin(a) * 1.9);
          if (solid(t1.x, t1.y, t1.z) || solid(t1.x, t1.y - 0.5, t1.z)) {
            t1.set(o.p.x, o.p.y + 2.4 * o.scale, o.p.z);
          }
          t2.copy(t1).sub(s.p).multiplyScalar(5);
          if (t2.length() > 30) {
            t2.setLength(30);
          }
          s.v.lerp(t2, min(1, dt * (s.t < 0.3 ? 2 : 7)));
          s.p.addScaledVector(s.v, dt);
          if ((s.tick -= dt) < 0) {
            s.tick = 0.2;
            k.aimOf(o, t3);
            let q = k.prey(s.p, s.by, 19, t3);
            if (q && !sees(s, q)) {
              q = null;
            }
            if (!q) {
              q = k.prey(s.p, s.by, 17);
              if (q && !sees(s, q)) {
                q = null;
              }
            }
            s.aim = q?.id;
          }
          const q = G.target(s.aim),
            look = q?.alive ? atan2(q.p.x - s.p.x, q.p.z - s.p.z) : atan2(s.v.x, s.v.z);
          s.yaw += atan2(sin(look - s.yaw), cos(look - s.yaw)) * min(1, dt * 7);
          if ((s.next -= dt) > 0 || !q?.alive || !fair(q) || s.n > 15) {
            return;
          }
          s.next = 0.58;
          s.n++;
          s.bob = G.time;
          k.centre(q, t1);
          t1.y += 0.3;
          k.sound('parents_nag', s.p, { pitch: s.slot % 2 ? 0.62 : 1 });
          G.fx?.tracer?.(s.p, t1, s.slot % 2 ? '#4be1ff' : '#ff7ac0', 0.9);
          k.puff(t1, { s: 0.26, heat: 1, life: 0.14 });
          if (s.mine && sees(s, q)) {
            k.hurt(q, 7, s.by, 'parents', t2.copy(t1).sub(s.p).normalize(), { knock: 2 });
          }
        },
        draw(s) {
          const g = s.g,
            a = G.time - (s.bob ?? -9);
          g.h.rotation.set(
            k.clamp(hypot(s.v.x, s.v.z) * 0.03, 0, 0.4) + 0.5 * bump(a, 0, 0.25),
            0,
            0.06 * sin(s.t * 4),
          );
          g.rotation.set(0, s.yaw, 0);
          g.rotor.rotation.y = s.t * 31;
          g.scale.setScalar(min(1, 0.4 + s.t * 3) * (s.t > s.life - 1 ? 1 + 0.06 * sin(s.t * 40) : 1));
        },
        shot(s) {
          bits(s.p, 9, ['#ff7ac0', '#3b82f6', '#ffcb1f']);
          gone(s, true);
        },
      },
    },
    look: {
      s: 0.32,
      p: [0.46, -0.45, -0.84],
      m: [0.5, 0.85],
      fl: 0,
      // two thumbs, three calls home
      load(t, v) {
        const b = bump(t);
        v.o.x -= 0.22 * b;
        v.o.rx -= 0.35 * b;
        v.o.y += 0.04 * b;
        v.lh.x += (0.08 + 0.03 * sin(t * 40)) * b;
        v.lh.y += 0.16 * b;
        v.lh.z += 0.28 * b;
        v.o.rz += 0.05 * sin(t * 30) * b;
      },
      inspect(v, q, e) {
        v.o.x -= 0.2 * e;
        v.o.y += 0.08 * e;
        v.o.ry += (1.9 + 0.3 * sin(q * 8)) * e;
        v.o.rx += 0.1 * e;
        v.lh.y -= 0.5 * e;
      },
    },
    hold: { p: [-0.34, 0.96, 0.3], s: 0.74, k: 0.8 },
    move(b, m) {
      let back;
      if (m.k >= 0) {
        back = ramp(m.k, 0.7, 0.95);
      } else if (m.act < 0.04) {
        back = 1;
      } else {
        back = ramp(m.act, 0.42, 0.62);
      }
      const y = 0.12 * max(0, show(m) ? sin(show(m) * 20) : 0) + 0.4 * (1 - back);
      grow(b.heli, back, 0, 0.25, 0.72);
      grow(b.rotor, back, 0, 0.25, 0.72);
      b.heli.position.y += y;
      let qBy2;
      if (m.act < 0.7 || m.k > 0.6) {
        qBy2 = 40;
      } else if (show(m)) {
        qBy2 = 30;
      } else {
        qBy2 = 4;
      }
      const q = spinUp(b, m, qBy2);
      b.rotor.rotation.y = q;
      const x = 0,
        z = 0.72 - 0.04 * 0.86;
      b.rotor.position.set(
        x - sin(q) * z * b.rotor.scale.z,
        b.rotor.position.y + y,
        z * back + 0.72 * (1 - back) - cos(q) * z * b.rotor.scale.z,
      );
      hinge(b.stick, 'x', 0.28 * sin(m.t * 9) * (m.act < 1 || m.k >= 0 ? 1 : 0.15), 0, 0.22, -0.34);
    },
    // wah WAH wah: nobody has ever understood a word of it, and there are rotors
    sound({ take }) {
      take(
        'parents',
        0.75,
        (p) => {
          p.part('clack', 1.6, { size: 0.8 });
          p.noise('lowpass', 1100, 700, 0.6, 0.5, { a: 0.01, stay: 0.5, flut: [26, 1] });
          p.noise('bandpass', 2300, 1500, 0.5, 0.3, { stay: 0.5, flut: [26, 1] });
          for (const [t, f, d] of [
            [0.04, 262, 0.12],
            [0.23, 349, 0.17],
            [0.47, 233, 0.25],
          ]) {
            p.say('uaau', [f * 0.96, f, f, f * 0.94], d, 1.2, { dl: t, breath: 0.02, size: 0.85 });
          }
        },
        1,
      );
    },
    sounds: {
      // they are phoning
      reload({ take }) {
        take(
          'parents_reload',
          2.2,
          (p) => {
            for (const [t, a, b] of [
              [0, 697, 1209],
              [0.17, 852, 1336],
              [0.34, 770, 1477],
              [0.51, 941, 1336],
            ]) {
              p.tone('sine', a, a, 0.1, 0.5, { dl: t, stay: 0.8 });
              p.tone('sine', b, b, 0.1, 0.5, { dl: t, stay: 0.8 });
            }
            for (const t of [0.95, 1.25]) {
              p.tone('sine', 440, 440, 0.22, 0.6, { dl: t, stay: 0.9, flut: [20, 1] });
              p.tone('sine', 480, 480, 0.22, 0.5, { dl: t, stay: 0.9, flut: [20, 1] });
            }
            p.say('uau', [262, 220], 0.2, 0.9, { dl: 1.75, breath: 0.02, size: 0.85 });
          },
          0.076,
          { takes: 1 },
        );
      },
      hit({ say }) {
        say('ua', [330, 262], 0.08, 0.13, { size: 0.85 });
      },
      nag({ take, pick }) {
        const [n, w, l] = pick([
          ['a', 'uau', [300, 340, 260]],
          ['b', 'uaua', [280, 260, 330, 300]],
          ['c', 'oau', [340, 300, 230]],
        ]);
        take(
          'parents_nag' + n,
          0.2,
          (p) => {
            p.say(w, l, 0.17, 1, { breath: 0.02, size: 0.85 });
            p.part('click', 0.5);
          },
          0.17,
          { takes: 2, wild: 0.1 },
        );
      },
    },
    limits: { loud: 0.29, extra: 3.4 },
    bot: { homing: 1 },
    puff: { c: '#ffffff', d: '#cfe3ef', v: 9, n: 5, s: 0.24, life: 0.6, wide: 3, star: 0 },
  },

  // ---- put it somewhere with a view
  cuckoo: {
    cd: 0.9,
    clip: 2,
    rel: 2.8,
    kick: 6,
    shake: 0.05,
    punch: 0.1,
    range: 18,
    speed: 19,
    hit: 18,
    total: 150,
    push: 9,
    stand: 'jam',
    fire(p, o, d, s, mine) {
      k.toss('cuckoo', p, o, d, s, mine);
    },
    shots: {
      cuckoo: {
        make(g) {
          const h = new k.THREE.Group();
          h.scale.setScalar(1.15);
          g.add(h);
          part(h, 'cuckoo', 1, 0, 0.56, -0.5);
          g.tick = part(h, 'cuckoo_tick', 1, 0, 0.56, -0.5);
          g.bird = part(h, 'cuckoo_bird', 1, 0, 0.56, -0.5);
          g.h = h;
        },
        cap: 14,
        stays: 1,
        size: 0.75,
        up: 0.7,
        push: 1,
        start(s) {
          s.v.copy(s.d).multiplyScalar(19);
          s.v.y += 4;
          s.life = 5;
          s.r = 0.4;
          s.yaw = atan2(s.d.x, s.d.z);
          s.n = 0;
          s.bob = -9;
          s.aim = null;
        },
        step(s, dt) {
          if (!s.state) {
            s.v.y -= 19 * k.G.grav * dt;
            const h = k.sweep(s, dt);
            s.g.rotation.set(s.t * 8, s.yaw, 0, 'YXZ');
            if (h?.pl || h?.veh) {
              k.strike(s, h, 18, 8);
              k.sound('cuckoo_land', s.p);
              s.hit.push(h.veh || h.pl.id);
              s.v.set(-s.v.x * 0.1, 3, -s.v.z * 0.1);
            } else if (h?.wall) {
              if (h.wall.n.y > 0.5) {
                s.state = 1;
                s.t = 0;
                s.life = 11;
                s.next = 0.6;
                s.v.set(0, 0, 0);
                s.p.y = floor(s.p);
                only(s, 2);
                k.sound('cuckoo_land', s.p);
                dust(s.p, 5);
              } else {
                k.bounce(s, h.wall.n, 0.3, 0.6);
              }
            } else if (s.t > s.life) {
              fizz(s);
            }
            return;
          }
          rest(s, dt);
          if (s.t > s.life || s.n > 12) {
            bits(s.p, 8, ['#a8602f', '#7a3f22', '#f0b429']);
            return fizz(s);
          }
          const eye = t3.copy(s.p).setY(s.p.y + 1.15);
          if ((s.tick -= dt) < 0) {
            s.tick = 0.2;
            const q = k.prey(eye, s.by, 17);
            s.aim = q && seen(eye, q) ? q.id : null;
          }
          const q = G.target(s.aim);
          s.next -= dt;
          if (!q?.alive || !fair(q)) {
            s.yaw += dt * 0.8 * sin(s.t * 2);
            return;
          }
          const a = atan2(q.p.x - s.p.x, q.p.z - s.p.z) - s.yaw,
            off = atan2(sin(a), cos(a));
          s.yaw += k.clamp(off, -4 * dt, 4 * dt);
          if (s.next > 0 || abs(off) > 0.3) {
            return;
          }
          s.next = 0.5;
          s.n++;
          s.bob = G.time;
          t1.set(s.p.x + sin(s.yaw) * 0.7, s.p.y + 1.15, s.p.z + cos(s.yaw) * 0.7);
          k.centre(q, t2);
          // a runner is hard to hit for a bird
          const miss = s.f() < 0.45 && hypot(q.v.x, q.v.z) > 9;
          if (miss) {
            t2.addScaledVector(q.v, -0.12);
          }
          k.sound('cuckoo_call', s.p);
          G.fx?.tracer?.(t1, t2, '#ffcb1f', 1);
          k.burst(k.spark, t1, 3, 3, 3, () => ({ c: '#ffcb1f', life: 0.14 }));
          if (!miss) {
            k.puff(t2, { s: 0.28, heat: 1.2, life: 0.14 });
          }
          if (s.mine && !miss && seen(eye, q)) {
            k.hurt(q, 10, s.by, 'cuckoo', t2, { knock: 3 });
          }
        },
        draw(s) {
          const a = G.time - s.bob,
            g = s.g;
          g.bird.position.z = -0.5 + 0.3 * bump(a, -0.03, 0.3);
          g.tick.rotation.z = 0.35 * sin(s.t * 7);
          g.tick.position.set(-sin(g.tick.rotation.z) * 0.1, 0.56 + 0.1 * (1 - cos(g.tick.rotation.z)) - 0.0, -0.5);
          if (!s.state) {
            g.h.position.y = -0.6;
            return;
          }
          const k1 = 0.9 + 0.1 * min(1, s.t * 5);
          g.h.position.y = 0.05 * abs(sin(a * 25)) * +(a < 0.25);
          g.rotation.set(0, s.yaw, 0.05 * sin(s.t * 7) + (s.t > s.life - 1.2 ? 0.1 * sin(s.t * 45) : 0));
          g.h.scale.set(1.15, 1.15 * (k1 + 0.14 * sin(s.t * 20) * exp(-s.t * 5)), 1.15);
        },
        shot(s) {
          t1.copy(s.p).y += 0.6;
          bits(t1, 14, ['#a8602f', '#7a3f22', '#f0b429', '#3aa7f0']);
          k.sound('cuckoo_land', s.p, { pitch: 1.5 });
          k.sound('cuckoo_call', s.p, { pitch: 0.7 });
          vanish(s, 'cuckoo');
        },
      },
    },
    look: {
      s: 0.36,
      p: [0.44, -0.36, -1],
      m: [0.1, 0.7],
      held: 1,
      turn: 2.75,
      inspect(v, q, e) {
        v.o.x -= 0.18 * e;
        v.o.y += 0.12 * e;
        v.o.ry += (0.5 + 0.5 * sin(q * 7)) * e;
        v.o.rz += 0.12 * sin(q * 24) * e;
      },
    },
    hold: { p: [-0.36, 1, 0.3], s: 0.72, k: 0.8, toss: 1 },
    move(b, m) {
      const out = max(bump(show(m), 0.3, 0.45), bump(show(m), 0.5, 0.65));
      b.bird.position.z = 0.3 * out;
      hinge(b.tick, 'z', 0.35 * sin(m.t * 6), 0, -0.1);
    },
    // tock, tick, tock, and the tall clock strikes
    sound({ take }) {
      take(
        'cuckoo',
        1.25,
        (p) => {
          p.struck('log', 205, 1.3, { d: 1.3, hard: 2 });
          p.struck('wood', 760, 1);
          p.struck('wood', 1500, 0.8, { dl: 0.13 });
          p.struck('wood', 1080, 0.9, { dl: 0.26 });
          p.struck('log', 330, 0.5, { dl: 0.26 });
          p.room('box', 0.4);
          p.struck('bell', 220, 0.9, { dl: 0.03, d: 0.32 });
          p.struck('brass', 659, 0.25, { dl: 0.03, d: 0.5 });
        },
        1,
      );
    },
    sounds: {
      // wound up with the big key
      reload({ take }) {
        take(
          'cuckoo_reload',
          2.1,
          (p) => {
            for (let j = 0; j < 4; j++) {
              for (let i = 0; i < 5; i++) {
                p.struck('wood', 900 + j * 130, 0.7 + i * 0.06, { dl: j * 0.42 + i * 0.042, d: 0.6, hard: 2 });
              }
            }
            p.part('click', 1, { dl: 1.7, size: 1.4 });
            p.struck('bell', 440, 0.35, { dl: 1.72, d: 0.2 });
          },
          0.13,
        );
      },
      hit({ struck }) {
        struck('wood', 1100, 0.13);
      },
      call({ take }) {
        take(
          'cuckoo_call',
          0.55,
          (p) => {
            p.struck('log', 420, 0.7, { hard: 2 });
            p.part('click', 0.6);
            for (const [t, f, d] of [
              [0.02, 831, 0.1],
              [0.17, 659, 0.16],
            ]) {
              p.tone('sine', f, f * 0.985, d, 1, { dl: t, a: 0.012, stay: 0.6 });
              p.tone('sine', f * 2, f * 1.97, d, 0.14, { dl: t, a: 0.012, stay: 0.6 });
              p.noise('bandpass', f, f, d, 0.9, { dl: t, a: 0.008, stay: 0.6, q: 6 });
            }
            p.room('box', 0.3);
          },
          0.12,
        );
      },
      land({ take }) {
        take(
          'cuckoo_land',
          0.7,
          (p) => {
            p.struck('log', 150, 1.3, { hard: 2 });
            p.struck('log', 240, 0.8, { dl: 0.08 });
            p.spring(240, 0.2, 0.4, { dl: 0.09 });
            p.drops('wood', 900, 4, 0.5, { dl: 0.1 });
            p.struck('bell', 440, 0.2, { dl: 0.02, d: 0.2 });
          },
          0.48,
        );
      },
    },
    limits: { loud: 0.62, extra: 1.6 },
    bot: { arc: [19, 4], min: 3 },
    puff: { c: '#ffcb1f', d: '#a8602f', v: 11, n: 4, s: 0.2, g: 8, life: 0.5, star: 0 },
  },

  // ---- has an appointment with your foot
  peel: {
    cd: 0.46,
    clip: 4,
    rel: 1.6,
    kick: 5,
    shake: 0.05,
    punch: 0.1,
    range: 20,
    speed: 25,
    hit: 36,
    push: 22,
    stand: 'jam',
    fire(p, o, d, s, mine) {
      k.toss('peel', p, o, d, s, mine);
    },
    shots: {
      peel: {
        make(g) {
          const h = new k.THREE.Group();
          g.add(h);
          g.h = h;
          part(h, 'peel', 0.85, 0, 0.44, -0.5);
        },
        cap: 24,
        stays: 1,
        size: 0.45,
        up: 0.4,
        push: 1,
        start(s) {
          s.v.copy(s.d).multiplyScalar(25);
          s.v.y += 3.6;
          s.life = 4;
          s.r = 0.28;
          s.yaw = atan2(s.d.x, s.d.z);
        },
        step(s, dt) {
          if (!s.state) {
            s.v.y -= 18 * k.G.grav * dt;
            const h = k.sweep(s, dt);
            s.g.rotation.set(s.t * 5, s.yaw + s.t * 13, 0, 'YXZ');
            if (h?.pl || h?.veh) {
              k.strike(s, h, 34, 9);
              return slip(s);
            }
            if (h?.wall) {
              if (h.wall.n.y > 0.5) {
                s.state = 1;
                s.t = 0;
                s.life = 13;
                s.v.set(0, 0, 0);
                s.p.y = floor(s.p);
                only(s, 4);
                k.sound('peel_land', s.p);
              } else {
                k.bounce(s, h.wall.n, 0.2, 0.5);
              }
            } else if (s.t > s.life) {
              fizz(s);
            }
            return;
          }
          rest(s, dt);
          if (s.t > s.life) {
            return fizz(s);
          }
          if (s.t < 0.3) {
            return;
          }
          for (const v of G.vehicles?.list || []) {
            if (
              !v.dead &&
              v.driver !== s.by &&
              v.v.lengthSq() > 16 &&
              hypot(v.p.x - s.p.x, v.p.z - s.p.z) < (v.r || 1.4) + 0.3 &&
              abs(v.p.y - s.p.y) < 1
            ) {
              if (s.mine) {
                k.hurtVehicle(v, 45, s.by, 'peel');
              }
              return slip(s);
            }
          }
          for (const q of G.targets()) {
            const was = slipped.get(q.id) - G.time;
            if (
              !fair(q) ||
              q.id === s.by ||
              k.friend(s.by, q) ||
              (was > 0 && was < 1.1) ||
              flat(q, s) > 0.55 + q.r * q.scale ||
              abs(q.p.y - s.p.y) > 0.6
            ) {
              continue;
            }
            slipped.set(q.id, G.time + 1);
            if (s.mine) {
              t1.copy(q.v).setY(0);
              if (t1.lengthSq() < 4) {
                t1.set(sin(s.yaw), 0, cos(s.yaw));
              }
              t1.normalize().y = 0.75;
              k.hurt(q, 36, s.by, 'peel', t1.normalize(), { knock: 19 });
            }
            return slip(s);
          }
        },
        draw(s) {
          if (!s.state) {
            s.g.h.position.y = -0.35;
            s.g.h.scale.setScalar(1);
            return;
          }
          // waves at whoever comes by
          const w = sin(s.t * 18) * exp(-s.t * 4) * 0.4 + 0.03 * sin(s.t * 3.5),
            e = s.t > s.life - 1 ? 0.05 * sin(s.t * 40) : 0;
          s.g.h.position.y = 0;
          s.g.rotation.set(0, s.yaw, 0.07 * sin(s.t * 1.8));
          s.g.h.scale.set(1 + w * 0.5 + e, 1 - w, 1 + w * 0.5 + e);
        },
        shot(s) {
          k.sound('peel_slip', s.p, { pitch: 1.3, vol: 0.7 });
          bits(s.p, 9, ['#ffcf1f', '#fff3c4', '#35294f']);
          vanish(s, 'peel');
        },
      },
    },
    // feet in the air for a blink
    onHit(p) {
      p.stun = max(p.stun || 0, 0.28);
    },
    look: {
      s: 0.38,
      p: [0.42, -0.36, -0.98],
      m: [0.2, 0.6],
      held: 1,
      turn: 2.6,
      // tips its hat
      inspect(v, q, e) {
        v.o.x -= 0.18 * e;
        v.o.y += 0.12 * e;
        v.o.ry += 0.35 * e;
        v.o.rx += 0.5 * (bump(q, 0.2, 0.45) + bump(q, 0.55, 0.8)) * e;
        v.o.rz += 0.1 * sin(q * 9) * e;
      },
      pose(v) {
        v.o.rz += 0.03 * sin(v.t * 2.2);
      },
    },
    hold: { p: [-0.36, 1, 0.34], s: 0.66, k: 0.8, toss: 1 },
    // shloop, weeep: a slide whistle that goes up. The way down comes later
    sound({ take }) {
      take(
        'peel',
        0.36,
        (p) => {
          p.crack(0.8, 1600);
          p.tone('sine', 520, 210, 0.06, 1.1);
          p.noise('lowpass', 2100, 420, 0.07, 2, { q: 6 });
          p.tone('sine', 430, 2250, 0.25, 0.6, { dl: 0.05, a: 0.02, stay: 0.7, vib: [9, 26] });
          p.noise('bandpass', 860, 4500, 0.25, 0.9, { dl: 0.05, a: 0.02, stay: 0.7, q: 5 });
        },
        1,
        { wild: 0.05 },
      );
    },
    sounds: {
      // three strips come off
      reload({ take }) {
        take(
          'peel_reload',
          1.3,
          (p) => {
            [0, 0.32, 0.64].forEach((t, i) => {
              p.noise('bandpass', 900 + i * 300, 2600 + i * 500, 0.22, 1, { dl: t, a: 0.08, q: 1.4, grain: 1800 });
              p.noise('lowpass', 1800, 500, 0.06, 0.8, { dl: t + 0.22, q: 7 });
            });
            p.struck('flesh', 200, 1, { dl: 1.05 });
          },
          0.18,
        );
      },
      hit({ take }) {
        take('peel_hit', 0.2, (p) => p.noise('lowpass', 2400, 400, 0.09, 1, { q: 8 }), 0.13);
      },
      land({ take }) {
        take(
          'peel_land',
          0.3,
          (p) => {
            for (const [t, v] of [
              [0, 1],
              [0.09, 0.6],
              [0.15, 0.35],
            ]) {
              p.struck('flesh', 230, v, { dl: t });
              p.noise('lowpass', 1600, 400, 0.05, v, { dl: t, q: 8 });
            }
          },
          0.34,
        );
      },
      // the same whistle down, and the floor
      slip({ take, dip }) {
        take(
          'peel_slip',
          1,
          (p) => {
            p.noise('lowpass', 900, 2600, 0.07, 0.5, { q: 9 });
            p.tone('sine', 2300, 290, 0.38, 0.32, { dl: 0.03, stay: 0.8, vib: [10, 40] });
            p.noise('bandpass', 4600, 600, 0.38, 0.4, { dl: 0.03, stay: 0.8, q: 5 });
            p.struck('skin', 64, 1.2, { dl: 0.43, d: 1.2 });
            p.struck('flesh', 110, 1.2, { dl: 0.43, d: 1.5 });
            p.struck('log', 210, 0.7, { dl: 0.44 });
            p.drops('wood', 620, 4, 0.3, { dl: 0.55, gap: 0.07 });
          },
          0.42,
        );
        dip(0.7, 0.3);
      },
    },
    limits: { loud: 0.18, extra: 5.6, feel: 'blunt' },
    bot: { arc: [18, 3.6] },
    puff: { c: '#ffe27a', d: '#fff3c4', v: 14, n: 3, s: 0.2, g: 10, life: 0.45, star: 0 },
  },
};

function pop(s) {
  k.sound('hotwash_pop', s.p);
  G.fx?.bubblepop?.(s.p, 0.6);
  k.burst(k.smoke, s.p, 5, 3, 3, () => ({ s: k.rr(0.16, 0.3), c: '#f4feff', c2: '#a9dff2', life: 0.5 }));
  k.drop(s);
}
// one peel at a time, however many lie in a heap
const slipped = new Map();
function slip(s) {
  k.sound('peel_slip', s.p);
  dust(s.p, 4);
  k.burst(k.spark, s.p, 6, 6, 6, () => ({ c: '#ffcf1f' }));
  vanish(s, 'peel');
}
function gone(s, shot?) {
  k.sound('parents_nag', s.p, { pitch: 0.5, vol: 0.7 });
  k.puff(s.p, { s: 0.45, c: '#ffffff', c2: '#cfe3ef', life: 0.25 });
  if (shot) {
    vanish(s, 'parents');
  } else {
    k.drop(s);
  }
}
const feathers = (p, n = 7) =>
  k.burst(k.cube, p, n, 4, 6, () => ({ c: '#ffffff', s: k.rr(0.08, 0.16), life: k.rr(0.8, 1.5), g: 5, drag: 2.5 }));
const sees = (s, q) => seen(s.p, q);
// nothing between this place and somebody
function seen(p, q) {
  k.centre(q, t2).sub(p);
  const l = t2.length();
  return k.rayWorld(p, t2.divideScalar(l || 1), l).t > l - 0.8;
}

// ---- the two doors
function splash(p, n = 8) {
  k.burst(k.cube, p, n, 5, 6, (i) => ({ c: i % 3 ? '#7fe4ff' : '#ffffff', s: k.rr(0.1, 0.26), life: k.rr(0.35, 0.7) }));
  k.burst(k.smoke, p, 3, 2, 2, () => ({ s: k.rr(0.2, 0.34), c: '#eafaff', c2: '#8fdcf5', life: 0.4 }));
  G.fx?.ring?.(p, 1.8, 0.25, '#7fe4ff', 0);
}
const twin = (s) => k.live.find((q) => q !== s && q.type == 'flush' && q.by == s.by);
// room for a whole monke standing here, the walls and the edge of the map count as full
function roomy(x, y, z, s = 1) {
  for (const h of [0.3, 1.5, 2.7]) {
    for (const [a, b] of [
      [0, 0],
      [0.55, 0],
      [-0.55, 0],
      [0, 0.55],
      [0, -0.55],
    ]) {
      if (solid(x + a * s, y + h * s, z + b * s)) {
        return false;
      }
    }
  }
  return true;
}
// where somebody of size z comes out
function exit(s, z, out) {
  if (s.d.y > 0.5) {
    return out.copy(s.p).setY(s.p.y + 0.2);
  }
  out.copy(s.p).addScaledVector(s.d, 1 + 0.5 * z);
  out.y = max(floor(out, 0.3), s.p.y - 1.25 * z);
  return out;
}
function door(p, w, seed, mine) {
  const at = k.V().copy(w.p),
    n = k.V(),
    up = w.n.y;
  if (up > 0.6) {
    n.set(0, 1, 0);
    at.y = floor(at) + 0.06;
  } else if (abs(up) < 0.3) {
    n.set(w.n.x, 0, w.n.z).normalize();
    at.addScaledVector(n, 0.08);
    at.y = max(at.y, floor(t1.copy(at).addScaledVector(n, 0.8), 0.3) + 1.3);
  }
  // ceilings, edges, holes and corners are no place for it
  const back =
    up > 0.6 || [-0.5, 0, 0.5].every((a) => solid(at.x - n.x * 0.3 - n.z * a, at.y + a, at.z - n.z * 0.3 + n.x * a));
  const e = exit({ p: at, d: n }, 1, t2);
  if (!n.lengthSq() || !back || !roomy(e.x, e.y, e.z)) {
    return k.sound('flush_clog', at);
  }
  k.add('flush', p.id, mine, at, n, seed);
}
function inside(q, s) {
  k.centre(q, t1).sub(s.p);
  const z = q.scale;
  if (s.d.y > 0.5) {
    return hypot(t1.x, t1.z) < 0.8 && abs(q.p.y - s.p.y) < 0.5 && q.v.y < 1;
  }
  const t = t1.dot(s.d);
  return (
    t > -0.3 && t < 0.75 + 0.45 * z && t1.addScaledVector(s.d, -t).length() < 1.15 && (q.v.dot(s.d) < -0.5 || t < 0.2)
  );
}
// who went through lately, so nobody goes round and round. The clock may have started again since
const lately = new Map();
function travel(q, s, to) {
  const was = lately.get(q.id) - G.time;
  if (was > 0 && was < 1.2) {
    return;
  }
  const out = exit(to, q.scale, k.V());
  lately.set(q.id, G.time + 1.1);
  if (!roomy(out.x, out.y, out.z, q.scale)) {
    return k.sound('flush_clog', s.p);
  }
  splash(s.p, 6);
  splash(to.p, 9);
  k.sound('flush_travel', out, { own: q.id === G.me });
  if (!moves(q)) {
    return;
  }
  const sp = k.clamp(q.v.length(), 9, 20),
    n = to.d,
    turn = n.y > 0.5 ? q.yaw : atan2(-n.x, -n.z),
    fuel = q.fuel;
  if (q.id === G.me && G.player?.teleport) {
    G.player.teleport(out, turn);
    q.fuel = fuel;
  } else {
    q.p.copy(out);
    q.yaw = turn;
  }
  q.ground = false;
  q.v.copy(n).multiplyScalar(n.y > 0.5 ? max(13, sp * 0.9) : sp);
  if (n.y < 0.5) {
    q.v.y = 4;
  }
  // a little to the side, or somebody who does nothing would drop right back in
  else {
    q.v.x = -sin(turn) * 6;
    q.v.z = -cos(turn) * 6;
  }
}
