// Pack b: bows, bombs, beams and sprays, all made of things from home. What every field means is in README.md
// Loaded by guns/index.ts into MORE. The triggers call fire() on every screen (mine = this page simulates the shooter),
// the view model and other players' hands use look, hold and move, the audio uses sound and sounds.
// Careful: damage, pushes and status only where mine is true; chance only from k.rng(seed), or screens disagree. State of a
// pack that outlives a shot has to be dropped in its clear() (new round, new match). A new weapon also needs its line in
// the .names.ts, its models and, for its numbers, an honest hit (the network guard refuses more).
import { kit as k } from './kit.ts';
import { bump, ease, ramp, hinge, grow } from './kit.ts';
const { sin, cos, abs, PI, max, min, exp, hypot } = Math;

const SWEET = ['#ff3d6e', '#ffcb1f', '#35c46a', '#2f9bff', '#ff8a1e', '#b05cff'];
const PAINT = ['#ff3d6e', '#ffb01f', '#35c46a', '#2f9bff', '#a35cff'];
const any = (a, b) => k.V(k.rr(-a, a), k.rr(-b, b), k.rr(-a, a));
// how far a charged weapon was pulled. On other screens it comes from the network
const pulled = (x) => k.clamp(+x || 0.15, 0.15, 1);
// crumbs of colour
const bits = (at, n, cols, sp = 4, s = 0.1) =>
  k.burst(k.cube, at, n, sp, sp * 1.5, (i) => ({
    c: cols[i % cols.length],
    s: k.rr(s * 0.6, s * 1.4),
    life: k.rr(0.35, 0.7),
  }));
// the clip is empty: the sound of filling it again
const refill = (p, mine, name) => {
  if (mine && p.ammo[p.w] === 0) {
    k.after(p, 0.22, (p) => k.sound(name, p.p, { own: p.id === k.G.me }));
  }
};
// keeps turning on its own. to = wanted speed
const turning = (b, m, to, soft = 8) => {
  b.v = (b.v || 0) + (to - (b.v || 0)) * min(1, m.dt * soft);
  return (b.q = (b.q || 0) + b.v * m.dt);
};
// squash or stretch a part along z or y, seen from one spot
const along = (o, axis, s, at) => {
  o.scale[axis] = max(s, 0.001);
  o.position[axis] = at * (1 - s);
};
// what flew stays in the wall for a moment and shivers
function pin(s, back, t = 2.4) {
  s.state = 1;
  s.life = s.t + t;
  s.t0 = s.t;
  s.v.normalize();
  s.p.addScaledVector(s.v, 0.2 - back);
  k.face(s, s.v);
  s.rest = s.g.quaternion.clone();
}
function shiver(s) {
  const t = s.t - s.t0;
  s.g.quaternion.copy(s.rest);
  s.g.rotateX(sin(t * 62) * 0.16 * exp(-t * 6));
  s.g.scale.setScalar(min(1, (s.life - s.t) * 6));
  if (s.t > s.life) {
    k.drop(s);
  }
}

// ---------- static cling: a jagged line from a to b
function zap(a, b, n, jit, looks) {
  const at = a.clone(),
    to = k.V();
  for (let i = 1; i <= n; i++) {
    to.copy(a).lerp(b, i / n);
    if (i < n) {
      to.add(any(jit, jit));
    }
    for (const [c, w] of looks) {
      k.G.fx?.tracer?.(at, to, c, w);
    }
    at.copy(to);
  }
}
const clear = (o, q, l) => {
  const d = k.centre(q, k.V()).sub(o).normalize();
  return k.rayWorld(o, d, l).t > l - 1.2;
};
// closest monke to a spot that is not in the list yet. With d only those in front
function spark(o, max, skip, d?) {
  let best = null,
    bs = 1e9;
  for (const q of k.G.targets()) {
    if (!q.alive || skip.includes(q.id) || k.friend(skip[0], q) || k.riding(q)) {
      continue;
    }
    const v = k.centre(q, k.V()).sub(o),
      l = v.length(),
      c = d ? v.dot(d) / (l || 1) : 1;
    // an unseen one is not sought out: only a straight aim up close finds it
    if ((!d || l > 8) && k.G.powers?.hidden(q)) {
      continue;
    }
    if (l > max || (d && c < (l < 3 ? 0.6 : 0.9))) {
      continue;
    }
    const s = l * (4 - 3 * c);
    if (s < bs && clear(o, q, l)) {
      bs = s;
      best = q;
    }
  }
  return best;
}

// ---------- wet paint: blobs on my own screen that run down and fade. Never over the middle
let pane = null,
  blob = 0;
function smear() {
  if (!pane?.isConnected) {
    pane = document.createElement('div');
    pane.style.cssText = 'position:absolute;inset:0;overflow:hidden;pointer-events:none';
    document.getElementById('fx')?.after(pane);
  }
  const a = Math.random() * 6.28,
    s = k.rr(20, 34),
    o = pane.children[blob % 6] || pane.appendChild(document.createElement('div')),
    c = k.pick(PAINT);
  blob++;
  const pts = Array.from({ length: 14 }, (_, i) => {
    const q = (i / 14) * 6.283,
      r = i % 2 ? k.rr(24, 31) : k.rr(34, 47);
    return [50 + cos(q) * r, 42 + sin(q) * r * 0.85];
  });
  const path = pts
    .map((p, i) => {
      const n = pts[(i + 1) % 14];
      return (
        (i ? '' : 'M' + (pts[13][0] + p[0]) / 2 + ' ' + (pts[13][1] + p[1]) / 2) +
        'Q' +
        p[0] +
        ' ' +
        p[1] +
        ' ' +
        (p[0] + n[0]) / 2 +
        ' ' +
        (p[1] + n[1]) / 2
      );
    })
    .join('');
  const x = k.rr(34, 44),
    drip = k.rr(12, 30);
  o.innerHTML = `<svg viewBox="0 0 100 130" width="100%" height="100%"><g fill="${c}" stroke="#1c1230" stroke-width="2.5" stroke-linejoin="round"><path d="M${x} 50v${40 + drip}a5 5 0 0 0 10 0V50zM${x + 20} 50v${30 + drip / 2}a4 4 0 0 0 8 0V50z"/><path d="${path}"/></g><path d="${path}" fill="${c}"/><ellipse cx="38" cy="30" rx="9" ry="5" fill="#fff" opacity=".6" transform="rotate(-25 38 30)"/></svg>`;
  o.style.cssText = `position:absolute;width:${s}vmin;height:${s * 1.3}vmin;left:${50 + cos(a) * k.rr(26, 42)}%;top:${46 + sin(a) * k.rr(30, 42)}%;opacity:0`;
  o.getAnimations?.().forEach((x) => x.cancel());
  o.animate?.(
    [
      { transform: 'translate(-50%,-50%) scale(.4)', opacity: 0.95 },
      { transform: 'translate(-50%,-50%) scale(1)', opacity: 0.95, offset: 0.06 },
      { transform: 'translate(-50%,-42%) scale(1)', opacity: 0.8, offset: 0.6 },
      { transform: 'translate(-50%,-30%) scale(1)', opacity: 0 },
    ],
    { duration: 1500 },
  );
}

let glow = null;

export default {
  // stretch, let go. A sock that hits a wall first flies on faster, and it can smell you
  slingshot: {
    cd: 0.28,
    charge: { full: 0.5, keep: 0.6 },
    kick: 9,
    shake: 0.1,
    punch: 0.25,
    range: 30,
    speed: 52,
    hit: 84,
    push: 16,
    fire(p, o, d, seed, mine, x) {
      const s = k.toss('slingshot', p, o, d, seed, mine);
      s.x = pulled(x);
      s.v.copy(d).multiplyScalar(24 + 36 * s.x);
      k.burst(k.smoke, k.muzzle(p, k.V()), 3, 1, 1.5, () => ({
        s: 0.13,
        c: '#fff',
        c2: '#d8d2e6',
        op: 0.5,
        life: 0.3,
      }));
    },
    shots: {
      slingshot: {
        look: ['slingshot.sock', 'scoop', 0.95],
        cap: 16,
        push: 1,
        start(s) {
          s.v.copy(s.d).multiplyScalar(45);
          s.x = 0.6;
          s.life = 2.6;
          s.r = 0.2;
        },
        step(s, dt) {
          s.v.y -= 14 * k.G.grav * dt;
          const h = k.sweep(s, dt);
          s.g.rotation.set(s.t * 13, s.seed % 6, s.t * 5);
          // what it smells like
          if ((s.tick -= dt) < 0) {
            s.tick = 0.05;
            k.smoke(s.g.position, {
              v: k.V(0, 0.8, 0),
              s: 0.1 + s.n * 0.04,
              grow: 0.2,
              c: '#d6f58a',
              c2: '#7fae3a',
              op: 0.45,
              life: 0.4,
            });
          }
          if (h?.pl || h?.veh) {
            k.strike(s, h, 6 + 32 * s.x + 12 * min(s.n, 2), 8 + 4 * min(s.n, 2), 1.35);
            k.sound('slingshot_plop', s.p, { pitch: 1 + s.n * 0.15 });
            k.burst(k.smoke, s.p, 6, 2, 2, () => ({
              s: k.rr(0.25, 0.45),
              c: '#d6f58a',
              c2: '#7fae3a',
              op: 0.55,
              life: 0.7,
            }));
            return k.drop(s);
          }
          if (h?.wall) {
            k.sound('slingshot_plop', s.p, { vol: 0.7, pitch: 1.2 + s.n * 0.2 });
            k.puff(s.p, { s: 0.25, c: '#fff', c2: '#35c46a', life: 0.2 });
            if (++s.n > 3) {
              return k.drop(s);
            }
            const sp = min(62, s.v.length() * 1.05);
            k.bounce(s, h.wall.n, 0.9, 1);
            const d = s.v.clone().normalize(),
              q = k.prey(s.p, s.by, 14, d);
            if (q) {
              d.lerp(k.centre(q, k.V()).sub(s.p).normalize(), 0.5).normalize();
            }
            s.v.copy(d).multiplyScalar(sp);
            s.v.y += 1.5;
          }
          if (s.t > s.life) {
            k.puff(s.p, { s: 0.25, c: '#35c46a' });
            k.drop(s);
          }
        },
      },
    },
    look: {
      s: 0.36,
      p: [0.32, -0.4, -0.72],
      m: [0.55, 1.1],
      fl: 0,
      load: 'dip',
      pose(v) {
        const c = ease(v.charge),
          f = bump(v.act, 0, 0.2);
        v.rh.z += 0.135 * c;
        v.o.z -= 0.07 * c - 0.1 * f;
        v.o.rx -= 0.06 * c - 0.25 * f;
        if (v.charge >= 1) {
          v.o.x += sin(v.t * 71) * 0.004;
          v.o.y += sin(v.t * 57) * 0.003;
        }
        v.rh.z -= 0.16 * f;
      },
      draw(v, d) {
        v.o.y -= d * 0.6;
        v.o.rx += d * 0.6;
        v.o.rz += d * 1.4;
      },
      // ping, ping, ping
      inspect(v, q, e) {
        v.o.x -= 0.12 * e;
        v.o.y += 0.16 * e;
        v.o.ry += (0.7 + 0.25 * sin(q * 11)) * e;
        v.rh.y -= 0.5 * e;
        v.o.rx += 0.1 * sin(q * 60) * exp(-((q * 4) % 1) * 5) * e;
      },
    },
    hold: { p: [-0.2, 1.08, 0.42], s: 0.74, k: 0.9 },
    move(b, m) {
      const c = m.charge,
        wob = m.act < 0.6 ? sin(m.act * 46) * exp(-m.act * 9) : 0,
        s = 1 + 0.5 * ease(c) - 0.45 * wob - 0.12 * bump(m.act, 0, 0.1);
      along(b.pants, 'z', s, 0.9);
      grow(b.sock, c ? 1 : ramp(m.act, 0.1, 0.26), 0, 0.6, 0.34);
      b.sock.position.z -= 0.56 * (s - 1);
      b.sock.rotation.y = 0;
    },
    // somebody's underpants pulled all the way up and let go
    sound({ take }) {
      take(
        'slingshot',
        0.7,
        (p) => {
          p.pluck(170, 0.6, 1, { soft: 0.75, bend: 1.3 });
          p.noise('bandpass', 1900, 900, 0.03, 1, { dl: 0.05, a: 0.0006 });
          p.struck('flesh', 130, 0.8, { dl: 0.05 });
        },
        1,
        { takes: 4, wild: 0.05 },
      );
    },
    sounds: {
      // the elastic creaks, higher and higher
      charge({ take }) {
        take(
          'slingshot_charge',
          0.7,
          (p) => {
            p.tone('sawtooth', 90, 260, 0.55, 0.7, { lp: 1400, vib: [23, 14], a: 0.05, stay: 0.6, flut: [31, 0.7] });
            for (let i = 0; i < 7; i++) {
              p.noise('bandpass', 600 + i * 190, 900 + i * 230, 0.05, 0.7, {
                dl: i * 0.075,
                q: 5,
                a: 0.02,
                grain: 4000,
              });
            }
          },
          0.12,
        );
      },
      plop({ take }) {
        take(
          'slingshot_plop',
          0.3,
          (p) => {
            p.noise('lowpass', 1500, 220, 0.1, 1, { q: 4 });
            p.struck('flesh', 110, 1, { d: 1.5 });
            p.tone('sine', 420, 120, 0.09, 0.5);
          },
          0.53,
          { wild: 0.06 },
        );
      },
      hit({ take }) {
        take('slingshot_hit', 0.2, (p) => p.noise('bandpass', 1900, 1100, 0.04, 1, { q: 0.8, a: 0.0005 }), 0.22);
      },
    },
    limits: { loud: 0.38, extra: 1.6, feel: 'blunt' },
    duel: 1,
    bot: { arc: [14, 0] },
    puff: { c: '#eaffb0', d: '#7fae3a', v: 22, n: 2, s: 0.22, g: 8, life: 0.5, cd: 0.6 },
  },

  // up you go
  crossbow: {
    cd: 0.85,
    clip: 5,
    rel: 1.6,
    kick: 15,
    shake: 0.2,
    punch: 0.5,
    range: 55,
    speed: 78,
    hit: 80,
    push: 15,
    zoom: { fov: 1.9, spread: 0.1, move: 0.7 },
    fire(p, o, d, seed, mine) {
      k.toss('crossbow', p, o, k.scatter(d, 0.004 * (mine ? k.tight(p) : 1), k.rng(seed), k.V()), seed, mine);
      refill(p, mine, 'crossbow_lift');
    },
    shots: {
      crossbow: {
        look: ['crossbow.fork', 'plunge', 0.85],
        cap: 14,
        start(s) {
          s.v.copy(s.d).multiplyScalar(78);
          s.life = 1.6;
          s.r = 0.14;
        },
        step(s, dt) {
          if (s.state) {
            return shiver(s);
          }
          s.v.y -= 9 * k.G.grav * dt;
          const h = k.sweep(s, dt);
          k.face(s, s.v);
          if ((s.tick -= dt) < 0) {
            s.tick = 0.02;
            k.spark(s.g.position, {
              v: s.v.clone().multiplyScalar(-0.06),
              s: 0.7,
              line: 1.4,
              c: '#e8f2ff',
              life: 0.14,
              g: 0,
            });
          }
          if (h?.pl) {
            if (s.mine) {
              k.hurt(
                h.pl,
                54 * (h.head ? 1.48 : 1),
                s.by,
                'crossbow',
                k.V((s.v.x / 78) * 0.4, 1, (s.v.z / 78) * 0.4).normalize(),
                { head: h.head, knock: 14 },
              );
            }
            lifted(h.pl.p);
            return k.drop(s);
          }
          if (h?.veh) {
            k.strike(s, h, 54, 0);
            k.sound('crossbow_ting', s.p);
            return k.drop(s);
          }
          if (h?.wall) {
            if (s.mine && h.wall.raw && h.wall.kind == 'block') {
              k.G.world?.chip?.(h.wall.raw, 30, true);
            }
            k.sound('crossbow_ting', s.p);
            k.burst(k.spark, s.p, 6, 7, 6, () => ({}));
            return pin(s, 0.55);
          }
          if (s.t > s.life) {
            k.drop(s);
          }
        },
      },
    },
    look: {
      s: 0.33,
      p: [0.42, -0.42, -0.84],
      m: [0.3, 1.5],
      fl: 0,
      // lower the mast, load, lift
      load(t, v) {
        const b = ease(t / 0.2) * (1 - ease((t - 0.8) / 0.2));
        v.o.rx += 0.5 * b - 0.75 * bump(t, 0.5, 0.95);
        v.o.y += 0.04 * b;
        v.o.x -= 0.08 * b;
        v.lh.y -= 0.5 * bump(t, 0.05, 0.6);
        v.lh.z += 0.35 * bump(t, 0.1, 0.6);
        v.o.y += 0.012 * sin(t * 90) * bump(t, 0.5, 0.9);
      },
      // vroom
      inspect(v, q, e) {
        v.o.x -= (0.2 + 0.05 * sin(q * 12)) * e;
        v.o.y += 0.12 * e;
        v.o.ry += (0.95 + 0.25 * sin(q * 12 + 1)) * e;
        v.o.rx -= 0.22 * e;
        v.o.z += 0.06 * sin(q * 24) * e;
        v.lh.y -= 0.55 * e;
      },
    },
    hold: { p: [-0.34, 0.96, 0.24], s: 0.7, k: 1.6 },
    move(b, m) {
      const r = m.k >= 0 ? ramp(m.k, 0.55, 0.88) : ramp(m.act, 0.3, 0.68);
      along(
        b.string,
        'z',
        0.06 + 0.94 * r - 0.3 * bump(m.act, 0, 0.1) + 0.12 * sin(m.act * 90) * exp(-m.act * 12) * +(m.act < 0.3),
        0.3,
      );
      grow(b.fork, min(1, r * 4), 0, 0.3, -0.2);
      b.fork.position.y -= 0.36 * (1 - r);
      let qBy;
      if (m.inspect) {
        qBy = 9;
      } else if (m.k >= 0) {
        qBy = -7 * bump(m.k, 0, 0.5);
      } else if (m.act < 0.25) {
        qBy = -16;
      } else {
        qBy = 0;
      }
      const q = turning(b, m, qBy, 12);
      hinge(b.wheels, 'x', q, 0, -0.14, 0.3);
      hinge(b.back, 'x', q, 0, -0.14, -0.5);
    },
    // a fork off a thick string: wood, wire, and the fork still sings. Mind the back, beep beep
    sound({ take, tone, dip }) {
      take('crossbow', 1, (p) => {
        p.struck('log', 205, 1, { d: 0.8 });
        p.pluck(87, 0.3, 0.9, { soft: 0.2, bend: 0.2 });
        p.crack(0.6, 4000);
        p.struck('steel', 1240, 0.55, { dl: 0.012, d: 1.3 });
        p.drop(70, 0.7, 0.14);
        p.room('room', 0.25);
      });
      dip(0.6, 0.2);
      for (const t of [0.46, 0.66]) {
        tone('square', 1046, 1046, 0.1, 0.1, { dl: t, lp: 2400, stay: 0.7 });
      }
    },
    sounds: {
      ting({ take }) {
        take(
          'crossbow_ting',
          0.8,
          (p) => {
            p.struck('steel', 1560, 1, { d: 0.8, hard: 2 });
            p.struck('stone', 600, 0.9);
          },
          0.17,
        );
      },
      lift({ take }) {
        take(
          'crossbow_lift',
          1.4,
          (p) => {
            p.tone('sawtooth', 70, 190, 0.8, 0.6, { lp: 800, a: 0.1, vib: [23, 6], stay: 0.6 });
            p.struck('steel', 260, 0.7, { rub: 0.8, d: 0.2 });
            p.part('clack', 1.3, { dl: 0.93, size: 1.4 });
            p.struck('steel', 1240, 0.4, { dl: 0.96, d: 0.4 });
          },
          0.16,
        );
      },
      up({ take }) {
        take(
          'crossbow_up',
          0.4,
          (p) => {
            p.tone('sawtooth', 110, 420, 0.28, 0.6, { lp: 1500, stay: 0.5 });
            p.struck('steel', 500, 0.8, { dl: 0.24, d: 0.3 });
          },
          0.15,
        );
      },
      hit({ take }) {
        take(
          'crossbow_hit',
          0.4,
          (p) => {
            p.struck('wood', 300, 1);
            p.struck('steel', 1560, 0.4, { d: 0.3 });
          },
          0.21,
        );
      },
    },
    limits: { reach: 18, extra: 3.5, loud: 0.37, feel: 'blade' },
    duel: 0,
    bot: { arc: [9, 0], long: 1 },
    puff: { c: '#eef4ff', d: '#9aa2b8', v: 30, n: 2, s: 0.2, life: 0.3 },
  },

  // colours everything, your eyes too
  paintball: {
    cd: 0.13,
    clip: 28,
    rel: 1.3,
    kick: 3.4,
    shake: 0.05,
    punch: 0.07,
    range: 30,
    speed: 62,
    hit: 17.6,
    fire(p, o, d, seed, mine) {
      k.toss('paintball', p, o, k.scatter(d, 0.017 * (mine ? k.tight(p) : 1), k.rng(seed), k.V()), seed, mine);
      if (seed % 2) {
        k.puff(k.muzzle(p, k.V()), {
          v: d.clone().multiplyScalar(4),
          s: 0.12,
          c: '#fff',
          c2: k.pick(PAINT),
          life: 0.16,
        });
      }
      refill(p, mine, 'paintball_squeeze');
    },
    shots: {
      paintball: {
        cap: 30,
        push: 1,
        make(g) {
          const a = k.shared('blob', () => new k.THREE.SphereGeometry(0.15, 12, 9)),
            b = k.shared('blobink', () => new k.THREE.SphereGeometry(0.185, 12, 9)),
            w = k.shared('blobshine', () => new k.THREE.SphereGeometry(0.05, 6, 5).translate(0.05, 0.1, -0.07));
          g.add(
            new k.THREE.Mesh(a, k.basic(PAINT[0])),
            new k.THREE.Mesh(b, k.EDGE),
            new k.THREE.Mesh(w, k.basic('#fff')),
          );
        },
        start(s) {
          s.c = PAINT[(s.f() * 5) | 0];
          s.g.children[0].material = k.basic(s.c);
          s.v.copy(s.d).multiplyScalar(62);
          s.life = 1.3;
          s.r = 0.12;
        },
        step(s, dt) {
          s.v.y -= 13 * k.G.grav * dt;
          const h = k.sweep(s, dt);
          k.face(s, s.v);
          const w = 0.25 * sin(s.t * 40);
          s.g.scale.set(1 - w * 0.5, 1 - w * 0.5, 1.25 + w);
          if (!h && s.t < s.life) {
            return;
          }
          if (h?.pl || h?.veh) {
            k.strike(s, h, 13, 2, 1.35);
          } else if (h?.wall?.n.y > 0.5) {
            k.G.fx?.splat?.(s.p, s.c, k.rr(1, 1.7));
          }
          k.sound('paintball_splat', s.p, { vol: 0.5, pitch: k.rr(0.85, 1.25) });
          k.puff(s.p, { s: k.rr(0.3, 0.42), c: s.c, c2: s.c, life: 0.18 });
          bits(s.p, 4, [s.c], 3.5, 0.11);
          k.drop(s);
        },
      },
    },
    onHit(p) {
      if (p.id === k.G.me) {
        smear();
      }
    },
    look: {
      s: 0.36,
      p: [0.46, -0.42, -0.82],
      m: [0.08, 1.4],
      fl: 0.6,
      // roll it up from the end, squeeze
      load(t, v) {
        const b = bump(t, 0, 0.85),
          q = t * PI * 6;
        v.o.ry += 0.5 * b;
        v.o.rz += 0.25 * b;
        v.o.x -= 0.12 * b;
        v.lh.x += (0.3 + 0.03 * cos(q)) * b;
        v.lh.y += (0.12 + 0.07 * sin(q)) * b;
        v.lh.z += 0.5 * b;
        v.o.rx -= 0.35 * bump(t, 0.75, 1);
      },
      inspect(v, q, e) {
        v.o.x -= 0.2 * e;
        v.o.y += 0.1 * e;
        v.o.ry += 1.05 * e;
        v.o.rz += 0.5 * sin(q * 9) * e;
        v.lh.y -= 0.5 * e;
      },
    },
    hold: { p: [-0.34, 0.95, 0.28], s: 0.7, k: 0.5 },
    move(b, m) {
      let picked;
      if (m.fire) {
        picked = 7;
      } else if (m.k >= 0) {
        picked = 24 * bump(m.k, 0, 0.85);
      } else if (m.inspect) {
        picked = 3;
      } else {
        picked = 0;
      }
      hinge(b.key, 'x', turning(b, m, picked), 0, 0.08, -1);
      b.key.position.z += 0.05 * bump(m.act, 0, 0.12);
    },
    // thoop, splat
    sound({ take }) {
      take(
        'paintball',
        0.2,
        (p) => {
          const f = p.rr(0.88, 1.14);
          p.tone('sine', 560 * f, 190, 0.05, 1, { a: 0.001 });
          p.crack(0.35, 1700);
          p.room('tube', 0.9);
          p.noise('lowpass', 1500 * f, 320, 0.08, 0.8, { q: 6, dl: 0.04 });
          p.drop(75, 0.6, 0.07, { from: 2 });
        },
        1,
        { takes: 6, wild: 0.06 },
      );
    },
    sounds: {
      splat({ take }) {
        take(
          'paintball_splat',
          0.25,
          (p) => {
            p.noise('lowpass', 2100, 300, 0.1, 1, { q: 5 });
            p.noise('bandpass', 1500, 900, 0.09, 0.5, { dl: 0.04, grain: 500, q: 2 });
          },
          0.26,
          { wild: 0.1 },
        );
      },
      squeeze({ take }) {
        take(
          'paintball_squeeze',
          0.9,
          (p) => {
            for (let i = 0; i < 5; i++) {
              p.noise('lowpass', 600 + i * 130, 260, 0.12, 0.9, { dl: i * 0.14, q: 8, a: 0.03 });
            }
            p.struck('steel', 1500, 0.8, { rub: 0.12, d: 0.1, dl: 0.7 });
            p.part('click', 0.8, { dl: 0.78 });
          },
          0.093,
        );
      },
      hit({ take }) {
        take('paintball_hit', 0.15, (p) => p.noise('lowpass', 2300, 400, 0.09, 1, { q: 6 }), 0.15, { takes: 4 });
      },
    },
    limits: { lim: [0.06, 5], extra: 1.7, loud: 0.5 },
    duel: 1,
    bot: { arc: [13, 0], long: 1 },
    puff: { c: '#ff5a8f', d: '#2f9bff', v: 26, n: 2, s: 0.2, g: 12, life: 0.4 },
  },

  // chew on this. Bounces until it meets somebody or has had enough
  grenade: {
    cd: 0.8,
    clip: 5,
    rel: 1.7,
    kick: 14,
    shake: 0.16,
    punch: 0.35,
    range: 32,
    speed: 30,
    hit: 72,
    boom: 3.1,
    stand: 'rpg',
    fire(p, o, d, seed, mine) {
      k.toss('grenade', p, o, d, seed, mine);
      const at = k.muzzle(p, k.V());
      k.burst(k.smoke, at, 4, 1.5, 1.5, () => ({
        s: k.rr(0.14, 0.24),
        c: '#fff',
        c2: '#ffb3d0',
        op: 0.6,
        life: 0.4,
        v: d.clone().multiplyScalar(k.rr(2, 5)).add(any(1, 1)),
      }));
      bits(at, 3, SWEET, 2, 0.07);
      refill(p, mine, 'grenade_coin');
    },
    shots: {
      grenade: {
        look: ['grenade.ball', 'ball8', 0.95],
        cap: 14,
        push: 1,
        start(s) {
          s.v.copy(s.d).multiplyScalar(30);
          s.v.y += 4;
          s.life = 3;
          s.r = 0.24;
          s.fuse = 9;
        },
        step(s, dt) {
          s.v.y -= 22 * k.G.grav * dt;
          s.fuse -= dt;
          const h = k.sweep(s, dt),
            late = s.fuse < 0.45;
          s.g.rotation.set(s.t * 9, s.t * 4, 0);
          s.g.scale.setScalar(late ? 1 + 0.3 * abs(sin(s.fuse * 26)) : 1);
          if ((s.tick -= dt) < 0) {
            s.tick = 0.05;
            k.puff(s.g.position, { s: 0.09, c: SWEET[s.n++ % 6], c2: '#fff', life: 0.25 });
          }
          if (h?.pl || h?.veh) {
            return k.boom(s, 3.1, 72, { direct: h.pl?.id });
          }
          if (h?.wall) {
            const v = abs(s.v.dot(h.wall.n));
            k.bounce(s, h.wall.n, 0.66, 0.86);
            if (s.fuse > 5) {
              s.fuse = 1.1;
            }
            if (v > 3) {
              k.sound('grenade_bonk', s.p, { vol: min(1, v / 18), pitch: k.rr(0.9, 1.2) });
            }
          }
          if (s.fuse < 0 || s.t > s.life) {
            k.boom(s, 3.1, 72);
          }
        },
      },
    },
    bang(p, d) {
      k.G.fx?.explode?.(p, d.r, { c: '#ffd0e4', c2: '#d8408a' });
      k.sound('grenade_crunch', p);
      bits(p, 16, SWEET, 9, 0.2);
    },
    look: {
      s: 0.34,
      p: [0.46, -0.46, -0.84],
      m: [0.04, 1.35],
      fl: 1.2,
      // a coin in the slot, a turn, a rattle
      load(t, v) {
        const b = ease(t / 0.15) * (1 - ease((t - 0.85) / 0.15));
        v.o.ry += 0.55 * b;
        v.o.x -= 0.1 * b;
        v.lh.z += 0.42 * b;
        v.lh.x += 0.17 * b;
        v.lh.y += (0.1 + 0.05 * sin(t * 30) * bump(t, 0.25, 0.6)) * b;
        const r = bump(t, 0.55, 0.95);
        v.o.y += 0.03 * sin(t * 70) * r;
        v.o.rz += 0.14 * sin(t * 50) * r;
      },
      // the teeth chatter
      inspect(v, q, e) {
        v.o.x -= 0.2 * e;
        v.o.y += 0.14 * e;
        v.o.ry += (1.9 + 0.2 * sin(q * 8)) * e;
        v.o.z -= 0.12 * e;
        v.lh.y -= 0.55 * e;
        v.o.y += 0.012 * sin(q * 90) * e;
      },
    },
    hold: { p: [-0.36, 0.96, 0.28], s: 0.74, k: 1.7 },
    move(b, m) {
      let chat;
      if (m.k >= 0) {
        chat = bump(m.k, 0.55, 0.95);
      } else if (m.inspect) {
        chat = 1;
      } else {
        chat = bump(m.act, 0.18, 0.6);
      }
      hinge(b.jaw, 'x', 0.62 * bump(m.act, -0.03, 0.24) + 0.22 * abs(sin(m.t * 24)) * chat, 0, 0.05, 0.95);
      hinge(b.crank, 'x', -2 * PI * (m.k >= 0 ? 2 * ramp(m.k, 0.2, 0.6) : ramp(m.act, 0.1, 0.6)), 0, 0, -0.3);
    },
    // ptoo, and the teeth chatter after it
    sound({ take, dip }) {
      take('grenade', 0.7, (p) => {
        p.noise('bandpass', 2600, 1200, 0.03, 0.9, { q: 0.8, a: 0.0006 });
        p.say('uo', [210, 330, 190], 0.13, 1.3, { breath: 0.5, size: 0.9, dl: 0.01 });
        p.drop(66, 1, 0.16, { dirt: 4 });
        for (let i = 0; i < 7; i++) {
          p.struck('china', 1500 + (i % 2) * 260, 0.8 - i * 0.07, { dl: 0.2 + i * 0.047, d: 1.1, hard: 2 });
        }
      });
      dip(0.6, 0.2);
    },
    sounds: {
      bonk({ take }) {
        take(
          'grenade_bonk',
          0.2,
          (p) => {
            p.struck('china', 640, 1);
            p.struck('wood', 420, 0.8);
          },
          0.29,
          { wild: 0.08 },
        );
      },
      crunch({ take }) {
        take(
          'grenade_crunch',
          0.8,
          (p) => {
            for (let i = 0, t = 0.01; i < 9; i++, t += p.rr(0.02, 0.06)) {
              p.struck('china', p.rr(700, 2200), 0.7, { dl: t, d: 0.6 });
              p.noise('bandpass', p.rr(1500, 3600), 1000, 0.05, 0.8, { dl: t, grain: 3000, q: 1 });
            }
            p.drops('glass', 2600, 6, 0.4, { dl: 0.15, d: 0.3 });
          },
          0.15,
        );
      },
      // a coin, a turn of the handle, and it rolls out
      coin({ take }) {
        take(
          'grenade_coin',
          1.3,
          (p) => {
            p.struck('brass', 2100, 0.6, { d: 0.4 });
            p.noise('bandpass', 1900, 1500, 0.08, 0.5, { dl: 0.1, grain: 5000 });
            for (let i = 0; i < 6; i++) {
              p.struck('steel', 700, 0.6, { dl: 0.3 + i * 0.055, d: 0.06 });
            }
            p.drops('china', 620, 6, 0.9, { dl: 0.72, gap: 0.1 });
          },
          0.098,
        );
      },
      hit({ take }) {
        take('grenade_hit', 0.1, (p) => p.struck('china', 900, 1), 0.14);
      },
    },
    limits: { loud: 0.48, reach: 18, extra: 2.3 },
    duel: 1,
    bot: { arc: [22, 4], feet: 1, min: 4 },
    puff: { c: '#ffd0e4', d: '#ff3d6e', v: 18, n: 4, s: 0.24, g: 6, life: 0.5 },
  },

  // soaks, shoves, puts out fires. In the air it pushes you too
  water: {
    cd: 0.075,
    clip: 60,
    rel: 1.6,
    kick: 0.9,
    shake: 0.018,
    punch: 0,
    range: 14,
    hit: 4.8,
    reach: 24,
    fire(p, o, d, seed, mine) {
      const at = k.muzzle(p, k.V()),
        w = k.rayWorld(o, d, 15.5),
        reach = w.t,
        K = k.state(p),
        end = k.V().copy(w.p),
        flat = w.kind != 'none' && w.n.y > 0.6;
      if (w.kind == 'none') {
        end.copy(o).addScaledVector(d, reach);
      }
      const go = end.clone().sub(at).normalize();
      for (let i = mine ? 1 : 2; i--;) {
        k.smoke(at, {
          v: go.clone().multiplyScalar(k.rr(25, 31)).add(any(0.9, 0.9)),
          s: k.rr(0.13, 0.2),
          grow: 0.32,
          g: 7,
          drag: 0.5,
          c: '#e6fbff',
          c2: '#35b8f5',
          op: 0.62,
          life: min(0.55, reach / 28 + 0.05),
        });
        k.spark(at, {
          v: go.clone().multiplyScalar(k.rr(26, 34)).add(any(1.6, 1.6)),
          s: 0.55,
          line: 1,
          c: i ? '#8fe9ff' : '#fff',
          life: min(0.5, reach / 30),
          g: 9,
        });
      }
      if (reach < 15 && k.G.time - (K.splash ?? -9) > 0.1) {
        K.splash = k.G.time;
        k.burst(k.smoke, end, 2, 2.5, 3, () => ({
          s: k.rr(0.2, 0.34),
          c: '#f2fdff',
          c2: '#7fd4f7',
          op: 0.55,
          life: 0.35,
        }));
        k.burst(k.cube, end, 2, 3, 5, () => ({ s: 0.07, c: '#8fe9ff', life: 0.45 }));
        if (flat && seed % 4 == 0) {
          k.G.fx?.splat?.(end, '#4fc4f5', k.rr(1.2, 2));
        }
      }
      if (!mine) {
        return;
      }
      if (!p.ground) {
        k.kickBack(p, d, 1.45);
      }
      for (const q of k.G.targets()) {
        if (!q.alive || q.id === p.id) {
          continue;
        }
        const v = k.centre(q, k.V()).sub(o),
          l = v.length(),
          t = v.dot(d);
        if (l > 15.5 || t < 0 || hypot(0, max(0, l * l - t * t) ** 0.5) > 0.55 + l * 0.06 + 0.45 * q.scale) {
          continue;
        }
        v.divideScalar(l || 1);
        if (k.rayWorld(o, v, l).t < l - 1) {
          continue;
        }
        v.y = max(v.y, 0) + 0.12;
        k.hurt(q, 4.8, p.id, 'water', v.normalize(), { knock: 1.8 * (1.3 - l / 24) });
      }
      const c = k.hitCar(o, d, reach, p.id);
      if (c) {
        k.hurtVehicle(c.v, 4, p.id, 'water');
      }
      const s = k.rayShots(o, d, reach, p.id);
      if (s) {
        k.shootDown(s.s, p.id);
      }
      refill(p, mine, 'water_flush');
    },
    onHit(p, d, by) {
      if (p.st.burn > k.G.time) {
        k.status(p, 'burn', 0, by);
        k.sound('water_hiss', p.p);
      }
      k.slow(p, 0.3);
    },
    look: {
      s: 0.34,
      p: [0.48, -0.44, -0.8],
      m: [0.02, 1.45],
      fl: 0,
      // pull the chain and wait for the water
      load(t, v) {
        v.lh.x += 0.1 * bump(t, 0, 0.45);
        v.lh.y += (0.42 - 0.3 * bump(t, 0.18, 0.4)) * bump(t, 0, 0.45);
        v.lh.z += 0.28 * bump(t, 0, 0.45);
        v.o.y -= 0.05 * bump(t, 0.18, 0.4);
        const r = bump(t, 0.35, 1);
        v.o.x += 0.012 * sin(t * 90) * r;
        v.o.rz += 0.05 * sin(t * 61) * r;
        v.o.rx -= 0.25 * r;
      },
      // lift the crown
      inspect(v, q, e) {
        v.o.x -= 0.2 * e;
        v.o.y += 0.04 * e;
        v.o.ry += (0.8 + 0.2 * sin(q * 7)) * e;
        v.o.rx += 0.25 * bump(q, 0.3, 0.7) * e;
        v.lh.y -= 0.5 * e;
      },
      pose(v) {
        if (v.fire && v.k < 0) {
          v.o.x += sin(v.t * 83) * 0.003;
          v.o.ry += sin(v.t * 31) * 0.008;
          v.o.z += 0.02;
        }
      },
    },
    hold: { p: [-0.36, 0.94, 0.28], s: 0.7, k: 0.15 },
    move(b, m) {
      let qBy2;
      if (m.fire && m.k < 0) {
        qBy2 = 15;
      } else if (m.inspect) {
        qBy2 = 3;
      } else {
        qBy2 = 0;
      }
      const q = turning(b, m, qBy2, 5);
      hinge(b.roll, 'x', -q, 0, -0.02, 0);
      const f = min(1, (b.v || 0) / 9);
      hinge(b.sheet, 'x', f * (0.35 + 0.3 * sin(m.t * 23)) + 0.05 * sin(m.t * 2), 0, -0.1, 0.125);
      b.sheet.scale.y = 1 + 0.7 * f;
      b.sheet.position.y += 0.07 * f;
      hinge(b.chain, 'x', 0.12 * sin(m.t * 3) + f * 0.2 * sin(m.t * 19), 0.31, 0.62, -0.3);
      b.chain.position.y -= m.k >= 0 ? 0.2 * bump(m.k, 0.15, 0.4) : 0;
    },
    // a strong jet with a gurgle in it
    sound({ take }) {
      take(
        'water',
        0.3,
        (p) => {
          p.noise('bandpass', 1300, 1000, 0.2, 0.9, { a: 0.035, q: 0.9, stay: 0.3, flut: [p.rr(14, 24), 0.5] });
          p.cut('highpass', 450);
          for (let i = 0; i < 3; i++) {
            const f = p.rr(220, 420);
            p.tone('sine', f, f * 1.8, 0.05, 0.6, { dl: p.rr(0, 0.15) });
          }
        },
        0.8,
        { takes: 6, wild: 0.08 },
      );
    },
    sounds: {
      // the chain, the rush, the last gulp
      flush({ take }) {
        take(
          'water_flush',
          1.6,
          (p) => {
            p.struck('steel', 800, 0.5, { d: 0.1 });
            p.part('clack', 0.8, { dl: 0.06, size: 1.5 });
            p.noise('bandpass', 700, 2100, 0.5, 0.9, { dl: 0.1, a: 0.12, q: 0.6, stay: 0.3 });
            p.noise('lowpass', 1500, 180, 0.9, 1, { dl: 0.3, a: 0.1, q: 3, stay: 0.2, flut: [9, 0.6] });
            for (let i = 0; i < 4; i++) {
              p.tone('sine', 150 + i * 30, 420 + i * 60, 0.09, 0.9, { dl: 1.05 + i * 0.09 });
            }
            p.room('box', 0.3);
          },
          0.074,
        );
      },
      hiss({ take }) {
        take('water_hiss', 0.6, (p) => p.noise('bandpass', 1900, 3200, 0.5, 1, { a: 0.02, grain: 5000, q: 1.2 }), 0.23, {
          rv: 0.3,
        });
      },
      hit({ take }) {
        take('water_hit', 0.1, (p) => p.noise('bandpass', 1700, 900, 0.07, 1, { q: 1 }), 0.16);
      },
    },
    limits: { lim: [0.12, 3], loud: 0.31, extra: 7.3 },
    duel: 2,
    puff: { c: '#e6fbff', d: '#35b8f5', v: 24, n: 2, s: 0.2, g: 14, life: 0.5, star: 0 },
  },

  // surprise. Take most of it and you have to dance
  confetti: {
    cd: 0.88,
    clip: 3,
    rel: 1.6,
    kick: 21,
    shake: 0.38,
    punch: 0.75,
    range: 11,
    hit: 62,
    push: 20,
    fire(p, o, d, seed, mine) {
      const f = k.rng(seed),
        dir = k.V(),
        s = 0.088 * (mine ? k.tight(p) : 1),
        at = k.muzzle(p, k.V());
      for (let i = 0; i < 9; i++) {
        k.scatter(d, s, f, dir);
        k.bullet(p, o, dir, { dmg: 6.2, head: 1.1, far: [6, 0.075], max: 26, mine, c: SWEET[i % 6], w: 1 });
      }
      if (mine) {
        k.spill(
          p,
          'confetti',
          d
            .clone()
            .setY(max(d.y, 0) + 0.3)
            .normalize(),
          18,
        );
        k.kickBack(p, d, p.ground ? 9 : 13);
      }
      for (let i = 0; i < 18; i++) {
        k.cube(at, {
          v: d.clone().multiplyScalar(k.rr(5, 20)).add(any(3.5, 3)),
          s: k.rr(0.08, 0.17),
          c: SWEET[i % 6],
          life: k.rr(0.8, 1.5),
          g: 7,
          drag: 2.2,
          b: 0.2,
        });
      }
      for (let i = 0; i < 5; i++) {
        k.puff(at, {
          v: d.clone().multiplyScalar(k.rr(3, 9)).add(any(2, 2)),
          drag: 4,
          s: k.rr(0.25, 0.45),
          c: '#fff',
          c2: SWEET[i],
          life: 0.35,
        });
      }
      refill(p, mine, 'confetti_wrap');
    },
    onHit(p, d, by) {
      if (d.dmg >= 40) {
        k.status(p, 'dance', 0.9, by);
      }
    },
    look: {
      s: 0.34,
      p: [0.46, -0.46, -0.86],
      m: [0.12, 1.25],
      fl: 2.4,
      // lid off, fill up, lid on
      load(t, v) {
        const b = bump(t, 0, 0.9);
        v.o.rx -= 0.75 * b;
        v.o.y -= 0.04 * b;
        v.lh.y += (0.3 - 0.22 * bump(t, 0.5, 0.75)) * b;
        v.lh.z += 0.22 * b;
        v.o.y -= 0.09 * bump(t, 0.55, 0.7);
        v.o.rz += 0.1 * sin(t * 48) * bump(t, 0.25, 0.6);
      },
      // rattle it, what is inside
      inspect(v, q, e) {
        v.o.x -= 0.18 * e;
        v.o.y += 0.14 * e;
        v.o.ry += 0.85 * e;
        const r = bump(q, 0.3, 0.6);
        v.o.y += 0.05 * sin(q * 90) * r * e;
        v.o.rz += 0.18 * sin(q * 70) * r * e;
        v.lh.y += 0.05 * e;
      },
    },
    hold: { p: [-0.34, 0.96, 0.24], s: 0.74, k: 2.1 },
    move(b, m) {
      const u = m.inspect ? abs(sin(m.inspect * 14)) : ramp(m.act, 0, 0.07) * (1 - ramp(m.act, 0.28, 0.6));
      along(b.tongue, 'z', u + 0.15 * u * sin(m.t * 60), 0.42);
      b.tongue.visible = u > 0.04;
      const c = max(0.001, 1 - u);
      b.curl.scale.set(1, c, c);
      b.curl.position.set(0, 0.13 * (1 - c), 0.47 * (1 - c));
    },
    // a cardboard tube goes off, and the blower unrolls: a goose at a birthday
    sound({ take, dip }) {
      take(
        'confetti',
        1,
        (p) => {
          p.crack(1, 3000);
          p.blast(3600, 0.16, 1, { dirt: 5 });
          p.drop(56, 1, 0.2, { dirt: 5 });
          p.struck('log', 230, 0.7);
          p.room('tube', 0.5);
          for (const [t, d, k] of [
            [0.1, 0.12, 0.9],
            [0.28, 0.3, 1],
          ]) {
            p.say('ena', [350 * k, 590 * k, 610 * k, 580 * k, 360 * k], d, 1.3, {
              dl: t,
              rough: 0.35,
              breath: 0.25,
              size: 1.15,
            });
          }
          p.noise('highpass', 5200, 4200, 0.4, 0.4, { dl: 0.15, a: 0.1, grain: 120 });
        },
        1,
      );
      dip(0.4, 0.3);
    },
    sounds: {
      wrap({ take }) {
        take(
          'confetti_wrap',
          1.3,
          (p) => {
            for (let i = 0; i < 6; i++) {
              p.noise('highpass', p.rr(2600, 4600), 3000, 0.1, 0.9, { dl: i * 0.12, a: 0.02, grain: 3500 });
            }
            p.struck('log', 260, 1, { dl: 0.88 });
            p.say('e', [520, 700], 0.1, 0.6, { dl: 0.98, size: 1.3 });
          },
          0.092,
        );
      },
      hit({ take }) {
        take('confetti_hit', 0.2, (p) => p.noise('highpass', 3600, 3000, 0.14, 1, { grain: 1200 }), 0.68);
      },
    },
    limits: { reach: 18, extra: 1.7, loud: 0.39 },
    duel: 2,
    puff: { c: '#ffcb1f', d: '#ee2f78', v: 17, n: 7, s: 0.2, g: 7, life: 0.7, wide: 5 },
  },

  // hold to throw a few, they stick to anything. Let go and they all ring
  sticky: {
    cd: 0.42,
    clip: 4,
    rel: 1.5,
    kick: 6,
    shake: 0.05,
    punch: 0.1,
    range: 24,
    speed: 25,
    hit: 42,
    boom: 2.9,
    stand: 'disco',
    fire(p, o, d, seed, mine) {
      k.toss('sticky', p, o, d, seed, mine);
      refill(p, mine, 'sticky_wind');
    },
    shots: {
      sticky: {
        look: ['sticky.bomb', 'ball8', 0.72],
        cap: 16,
        push: 1,
        size: 0.42,
        start(s) {
          s.v.copy(s.d).multiplyScalar(25);
          s.v.y += 3.5;
          s.life = 7;
          s.r = 0.26;
          s.fuse = 2.5;
          s.on = s.car = null;
          s.ring = 0;
        },
        step(s, dt) {
          if (!s.state) {
            s.v.y -= 20 * k.G.grav * dt;
            const h = k.sweep(s, dt),
              a = s.v.clone().setY(0);
            k.face(s, a.lengthSq() > 1 ? a : s.d);
            s.g.rotateX(s.t * 11);
            if (h?.pl || h?.veh) {
              const q = (s.on = h.pl || h.veh),
                n = s.p.clone().sub(k.V(q.p.x, s.p.y, q.p.z));
              s.car = h.veh;
              if (n.lengthSq() < 0.01) {
                n.copy(s.v).negate().setY(0);
              }
              s.at = s.p.clone().sub(q.p);
              if (h.pl) {
                n.normalize();
                s.at
                  .copy(n)
                  .multiplyScalar(0.62 * q.scale)
                  .setY(k.clamp(s.p.y - q.p.y, 0.7 * q.scale, 2.5 * q.scale));
              }
              s.yaw = q.yaw || 0;
              glued(s, n);
            } else if (h?.wall) {
              s.p.addScaledVector(h.wall.n, -0.06);
              glued(s, h.wall.n.clone());
            } else if (s.t > s.life) {
              k.drop(s);
            }
            return;
          }
          const q = s.on,
            left = q && (s.car ? q.dead || q.hp <= 0 : !q.alive || k.G.target(q.id) !== q);
          if (left) {
            s.on = null;
            s.fuse = min(s.fuse, 0.25);
          } else if (q) {
            const y = (q.yaw || 0) - s.yaw,
              up = k.V(0, 1, 0);
            s.p.copy(s.at).applyAxisAngle(up, y).add(q.p);
            k.face(s, s.nn.clone().applyAxisAngle(up, y));
          }
          s.fuse -= dt;
          // mine wait for the trigger, or for a newer one when there are too many
          if (s.mine && !s.ring) {
            const o = k.owner(s),
              more = k.live.filter((x) => x.type == 'sticky' && x.by === s.by && x.t < s.t).length;
            if (!o?.alive || k.state(o).want < k.G.time - 0.02 || s.fuse <= 0 || more > 3) {
              s.ring = 0.42;
            }
          }
          if (!s.mine && s.t - s.t0 > 2) {
            s.ring ||= 9;
          } // the owner may hold it long: a slow tick until then
          if ((s.tick -= dt) < 0) {
            s.tick = s.ring ? 0.17 : 0.4;
            k.sound(s.ring ? 'sticky_ring' : 'sticky_tick', s.p);
            if (s.ring) {
              k.G.fx?.ring?.(s.p, 1.5, 0.2, '#ffcb1f', 0);
            }
          }
          if (s.ring) {
            s.g.rotateZ(sin(s.t * 75) * 0.22);
            s.g.scale.setScalar(1 + 0.14 * abs(sin(s.t * 38)));
            if ((s.ring -= dt) <= 0) {
              return k.boom(s, 2.9, 42, { direct: s.car ? null : s.on?.id, knock: 0.8 });
            }
          }
          if (!s.mine && s.t - s.t0 > 4) {
            k.drop(s);
          }
        },
        // shoot one and it goes off
        shot(s) {
          k.boom(s, 2.9, 42, { knock: 0.8 });
        },
      },
    },
    bang(p, d) {
      k.G.fx?.explode?.(p, d.r, { c: '#ffc0e2', c2: '#a8387c' });
      k.sound('sticky_crash', p);
      bits(p, 8, ['#ffc21a', '#c3cbe0', '#ff4b3a'], 8, 0.13);
      k.burst(k.puff, p, 5, 6, 6, () => ({ s: k.rr(0.14, 0.26), c: '#ff9ad2', c2: '#d8408a', g: 16, life: 0.6 }));
    },
    look: {
      s: 0.36,
      p: [0.4, -0.36, -1],
      m: [0, 0.6],
      fl: 0,
      held: 1,
      turn: 2.72,
      inspect(v, q, e) {
        v.o.x -= 0.16 * e;
        v.o.y += 0.12 * e;
        v.o.ry += 0.5 * sin(q * 8) * e;
        const r = bump(q, 0.35, 0.7);
        v.o.rz += 0.22 * sin(q * 110) * r * e;
        v.o.y += 0.02 * sin(q * 130) * r * e;
      },
      pose(v) {
        v.o.rz += 0.03 * sin(v.t * PI * 2) ** 15;
      },
    },
    hold: { toss: 1, p: [-0.3, 0.98, 0.34], s: 0.7 },
    move(b, m) {
      let picked2;
      if (m.inspect) {
        picked2 = 9;
      } else if (m.act < 1) {
        picked2 = 14;
      } else {
        picked2 = 0.5;
      }
      b.q = (b.q || 0) + m.dt * picked2;
      hinge(b.hands, 'z', -b.q, 0, 0.05);
      hinge(b.hammer, 'z', m.inspect > 0.35 && m.inspect < 0.7 ? 0.3 * sin(m.t * 80) : 0, 0, 0.46);
    },
    // thrown ticking, with one small ring when it leaves the hand
    sound({ take }) {
      take('sticky', 0.6, (p) => {
        p.air(1100, 0.2, 0.8, { at: 0.4 });
        for (let i = 0; i < 6; i++) {
          p.struck(i % 2 ? 'steel' : 'plastic', i % 2 ? 1500 : 1150, 0.9, { dl: 0.03 + i * 0.065, d: 0.1, hard: 2 });
        }
        p.struck('brass', 2700, 0.8, { dl: 0.1, d: 0.35 });
        p.struck('brass', 3050, 0.6, { dl: 0.16, d: 0.35 });
        p.drop(95, 0.6, 0.08);
      });
    },
    sounds: {
      glue({ take }) {
        take(
          'sticky_glue',
          0.3,
          (p) => {
            p.noise('lowpass', 900, 200, 0.14, 1, { q: 7 });
            p.struck('flesh', 150, 0.9);
            p.tone('sine', 140, 330, 0.09, 0.5, { dl: 0.09 });
          },
          0.4,
        );
      },
      tick({ take }) {
        take('sticky_tick', 0.1, (p) => p.struck('steel', 1700, 1, { d: 0.07, hard: 2 }), 0.19, { takes: 2 });
      },
      ring({ take }) {
        take(
          'sticky_ring',
          0.3,
          (p) => {
            for (let i = 0; i < 5; i++) {
              p.struck('brass', i % 2 ? 2093 : 1661, 0.8, { dl: i * 0.034, d: 0.3, hard: 2 });
            }
          },
          0.11,
        );
      },
      // the bell, the spring and every little wheel
      crash({ take }) {
        take(
          'sticky_crash',
          1.2,
          (p) => {
            p.struck('brass', 1661, 0.9, { d: 0.5 });
            p.struck('tin', 420, 1, { d: 1.5 });
            p.spring(330, 0.4, 0.5, { dl: 0.06 });
            p.drops('brass', 2900, 8, 0.6, { dl: 0.12, d: 0.2 });
          },
          0.2,
        );
      },
      wind({ take }) {
        take(
          'sticky_wind',
          1,
          (p) => {
            for (let i = 0; i < 12; i++) {
              p.struck('steel', 900 + (i % 4) * 120, 0.8, {
                dl: i * 0.045 + +(i > 3) * 0.12 + +(i > 7) * 0.12,
                d: 0.05,
                hard: 2,
              });
            }
          },
          0.13,
        );
      },
      hit({ take }) {
        take('sticky_hit', 0.3, (p) => p.struck('brass', 1900, 1, { d: 0.25 }), 0.11);
      },
    },
    limits: { extra: 2.4, loud: 0.29, feel: 'blunt' },
    duel: 1,
    bot: { arc: [20, 3.5], min: 3.5 },
    puff: { c: '#ff9ad2', d: '#ffc21a', v: 14, n: 4, s: 0.2, g: 10, life: 0.5, star: 0 },
  },

  // the longer you pull, the faster and harder it flies. Goes straight to the heart
  bow: {
    cd: 0.3,
    charge: { full: 0.75, keep: 0.9 },
    clip: 6,
    rel: 1.4,
    kick: 12,
    shake: 0.14,
    punch: 0.45,
    range: 60,
    speed: 78,
    hit: 98,
    push: 15,
    zoom: { fov: 2, spread: 0.1, move: 0.7 },
    fire(p, o, d, seed, mine, x) {
      const s = k.toss('bow', p, o, d, seed, mine);
      s.x = pulled(x);
      s.v.copy(d).multiplyScalar(36 + 54 * s.x);
      if (s.x > 0.97) {
        k.sound('bow_chord', p.p, { own: p.id === k.G.me });
        k.G.fx?.ring?.(k.muzzle(p, k.V()), 1.3, 0.25, '#ffe27a', 0);
      }
      refill(p, mine, 'bow_strum');
    },
    shots: {
      bow: {
        look: ['bow.arrow', 'plunge', 0.95],
        cap: 16,
        push: 1,
        start(s) {
          s.v.copy(s.d).multiplyScalar(70);
          s.x = 0.6;
          s.life = 2.4;
          s.r = 0.13;
        },
        step(s, dt) {
          if (s.state) {
            return shiver(s);
          }
          s.v.y -= 11 * k.G.grav * dt;
          const h = k.sweep(s, dt);
          k.face(s, s.v);
          s.g.rotateZ(s.t * 12);
          if ((s.tick -= dt) < 0) {
            s.tick = 0.03;
            k.spark(s.g.position, {
              v: any(1, 1),
              s: 0.5 + s.x * 0.5,
              line: 0.5,
              c: s.n++ % 2 ? '#ff8fb4' : '#ffe27a',
              life: 0.3,
              g: 3,
            });
          }
          if (h?.pl || h?.veh) {
            k.strike(s, h, 6 + 64 * s.x, 5 + 9 * s.x, 1.4);
            k.sound('bow_heart', s.p, { pitch: 0.8 + 0.4 * s.x });
            bits(s.p, (5 + 6 * s.x) | 0, ['#ff2f5f', '#ff8fb4', '#fff'], 5, 0.13);
            k.G.fx?.ring?.(s.p, 1.8, 0.25, '#ff5a8f', 0);
            return k.drop(s);
          }
          if (h?.wall) {
            k.sound('bow_thock', s.p);
            k.burst(k.spark, s.p, 4, 5, 5, () => ({ c: '#ffe27a' }));
            return pin(s, 0.5);
          }
          if (s.t > s.life) {
            k.drop(s);
          }
        },
      },
    },
    look: {
      s: 0.36,
      p: [0.3, -0.34, -0.74],
      m: [0.04, 1.2],
      fl: 0,
      rl: 1.2,
      pose(v) {
        const c = ease(v.charge),
          f = bump(v.act, 0, 0.22);
        v.o.rz += 0.5 - 0.18 * c;
        v.rh.z += 0.2 * c - 0.1 * f;
        v.rh.y -= 0.03 * c;
        v.o.x -= 0.05 * c;
        v.o.z -= 0.05 * c - 0.12 * f;
        v.o.rx -= 0.18 * f;
        if (v.charge >= 1) {
          v.o.x += sin(v.t * 67) * 0.003;
          v.o.y += sin(v.t * 53) * 0.003;
        }
      },
      // run a hand over the strings
      load(t, v) {
        const b = bump(t);
        v.o.rz -= 0.75 * b;
        v.o.y += 0.08 * b;
        v.o.x -= 0.1 * b;
        v.rh.y += 0.3 * sin(t * PI * 5) * b;
        v.rh.x -= 0.05 * b;
      },
      draw(v, d) {
        v.o.y -= d * 0.8;
        v.o.rz += d * 1.6;
      },
      inspect(v, q, e) {
        v.o.x -= 0.1 * e;
        v.o.y += 0.1 * e;
        v.o.rz -= 0.45 * e;
        v.o.ry += 0.9 * sin(q * 5) * e;
        v.rh.y += 0.22 * sin(q * 20) * e;
      },
    },
    hold: { p: [-0.18, 1.1, 0.36], s: 0.8, k: 0.8 },
    move(b, m) {
      const c = ease(m.charge),
        wob = m.act < 0.8 ? sin(m.act * 70) * exp(-m.act * 7) : 0,
        q = 0.1 + 0.9 * c - 0.16 * wob;
      along(b.string, 'z', q, 0.1);
      let on;
      if (c) {
        on = 1;
      } else if (m.k >= 0) {
        on = ramp(m.k, 0.85, 1);
      } else {
        on = ramp(m.act, 0.12, 0.28);
      }
      grow(b.arrow, on, 0, 0.04, 0);
      b.arrow.position.z += 0.12 - 0.5 * q;
    },
    // a whole harp in one pull: the thick string first, the others ripple up after it
    sound({ take }) {
      take(
        'bow',
        1.1,
        (p) => {
          p.pluck(220, 0.6, 1, { soft: 0.7, bend: 0.04 });
          [0, 4, 7, 11, 14, 16].forEach((n, i) => p.pluck(494 * p.semi(n), 0.7, 1, { dl: 0.08 + i * 0.06, soft: 0.6 }));
        },
        1,
        { wild: 0.006 },
      );
    },
    sounds: {
      // wood bends, string by string
      charge({ take }) {
        take(
          'bow_charge',
          1,
          (p) => {
            [0, 4, 7, 12, 16, 19, 24].forEach((n, i) => p.pluck(196 * p.semi(n), 0.3, 0.6, { dl: i * 0.1, soft: 0.6 }));
            for (let i = 0; i < 6; i++) {
              p.struck('log', 260 + i * 40, 0.5, { dl: 0.05 + i * 0.12, rub: 0.04, d: 0.5 });
            }
          },
          0.073,
          { wild: 0 },
        );
      },
      chord({ take }) {
        take(
          'bow_chord',
          1.2,
          (p) =>
            [0, 4, 7, 12].forEach((n, i) =>
              p.struck('glass', 1568 * p.semi(n), 0.7, { dl: i * 0.02, d: 1.5, hard: 0.5 }),
            ),
          0.098,
          { rv: 0.8 },
        );
      },
      // bu bum
      heart({ take }) {
        take(
          'bow_heart',
          0.7,
          (p) => {
            p.drop(56, 1, 0.11, { dirt: 2, from: 2 });
            p.drop(48, 0.9, 0.16, { dl: 0.15, dirt: 2, from: 2 });
            p.pluck(660, 0.4, 0.5, { dl: 0.02 });
            p.crack(0.4, 2000);
          },
          1.5,
        );
      },
      thock({ take }) {
        take(
          'bow_thock',
          0.5,
          (p) => {
            p.struck('wood', 300, 1);
            p.struck('log', 180, 0.8);
            p.pluck(150, 0.3, 0.6, { dl: 0.01, soft: 0.5, bend: 0.2 });
          },
          0.4,
        );
      },
      strum({ take }) {
        take(
          'bow_strum',
          1.6,
          (p) => {
            [0, 2, 4, 7, 9, 12, 14, 16, 19, 21].forEach((n, i) =>
              p.pluck(294 * p.semi(n), 0.8, 0.6, { dl: i * 0.07, soft: 0.4 }),
            );
            [0, -5, -8, -12].forEach((n, i) => p.pluck(1175 * p.semi(n), 0.5, 0.4, { dl: 0.8 + i * 0.05 }));
            p.room('room', 0.2);
          },
          0.059,
          { wild: 0, takes: 1 },
        );
      },
      hit({ take }) {
        take('bow_hit', 0.5, (p) => p.pluck(784, 0.4, 1, { soft: 0.3 }), 0.11);
      },
    },
    limits: { reach: 18, extra: 3.8, loud: 0.22, feel: 'blade' },
    duel: 0,
    bot: { arc: [11, 0], long: 1 },
    puff: { c: '#ffe27a', d: '#ff5a8f', v: 30, n: 2, s: 0.18, life: 0.35, cd: 0.7 },
  },

  // no need to aim well. It jumps to whoever stands next to them
  lightning: {
    cd: 0.15,
    clip: 26,
    rel: 1.5,
    kick: 2.6,
    shake: 0.05,
    punch: 0.06,
    range: 14,
    reach: 38,
    hit: 12,
    fire(p, o, d, seed, mine) {
      const at = k.muzzle(p, k.V()),
        had = [p.id],
        on = k.V(),
        wall = k.rayWorld(o, d, 14),
        end = o.clone().addScaledVector(d, min(wall.t, 9)),
        reach = wall.t;
      let q = spark(o, 14, had, d),
        dmg = 12,
        from = at;
      if (!q) {
        const a = end.clone().add(any(1.1, 1.1));
        zap(at, a, 4, 0.55, [
          ['#7a5cff', 1.5],
          ['#e9fbff', 1],
        ]);
        if (Math.random() < 0.6) {
          k.burst(k.spark, a, 2, 6, 5, () => ({ c: '#8ff4ff', s: 0.6 }));
        }
      }
      for (let n = 0; q && n < 4; n++) {
        k.centre(q, on).add(any(0.25, 0.5));
        const l = from.distanceTo(on);
        zap(
          from,
          on,
          k.clamp((l / 1.7) | 0, 2, n ? 3 : 6),
          0.22 + l * 0.035,
          n
            ? [['#8ff4ff', 1.1]]
            : [
                ['#7a5cff', 1.6],
                ['#e9fbff', 1],
              ],
        );
        k.burst(k.spark, on, 3, 8, 7, (i) => ({ c: i % 2 ? '#8ff4ff' : '#fff', s: 0.8, line: 1 }));
        k.puff(on, { s: 0.3, c: '#fff', c2: '#8ff4ff', life: 0.1 });
        if (mine) {
          k.hurt(q, dmg, p.id, 'lightning', on.clone().sub(from).normalize(), { knock: 1.5 });
        }
        if (n) {
          k.sound('lightning_hop', on, { pitch: 1 + n * 0.2 });
        }
        had.push(q.id);
        from = k.centre(q, k.V());
        dmg = [8, 6, 5][n];
        q = spark(from, 7, had);
      }
      if (!mine) {
        return;
      }
      const c = k.hitCar(o, d, reach, p.id);
      if (c) {
        k.hurtVehicle(c.v, 10, p.id, 'lightning');
      }
      const s = k.rayShots(o, d, reach, p.id);
      if (s) {
        k.shootDown(s.s, p.id);
      }
      refill(p, mine, 'lightning_rub');
    },
    onHit(p) {
      k.slow(p, 0.28);
    },
    look: {
      s: 0.35,
      p: [0.46, -0.44, -0.8],
      m: [0.22, 1.6],
      fl: 0.5,
      // rub it on the sleeve
      load(t, v) {
        const b = bump(t, 0, 0.9),
          q = sin(t * PI * 11);
        v.o.ry += 0.9 * b;
        v.o.x -= (0.05 + 0.1 * q) * b;
        v.o.y += (0.06 + 0.03 * q) * b;
        v.o.z += 0.1 * b;
        v.lh.x -= 0.2 * b;
        v.lh.y += 0.1 * b;
        v.lh.z -= 0.25 * b;
        v.o.rz += 0.12 * q * b;
      },
      inspect(v, q, e) {
        v.o.x -= 0.2 * e;
        v.o.y += 0.1 * e;
        v.o.ry += (1 + 0.15 * sin(q * 10)) * e;
        v.o.rx += 0.15 * sin(q * 6) * e;
        v.lh.y += 0.32 * e;
        v.lh.z += 0.25 * e;
      },
      pose(v) {
        if (v.fire && v.k < 0) {
          v.o.x += sin(v.t * 97) * 0.004;
          v.o.rz += sin(v.t * 73) * 0.012;
        }
      },
    },
    hold: { p: [-0.35, 0.94, 0.28], s: 0.72, k: 0.4 },
    move(b, m) {
      let busy;
      if (m.fire && m.k < 0) {
        busy = 1;
      } else if (m.k >= 0) {
        busy = 0.6 * bump(m.k);
      } else if (m.inspect) {
        busy = 0.5;
      } else {
        busy = 0;
      }
      hinge(b.drum, 'x', turning(b, m, 24 * busy, 7), 0, 0.24, 0.24);
      b.up = (b.up || 0) + (busy - (b.up || 0)) * min(1, m.dt * 7);
      const s = 0.55 + 0.75 * b.up + 0.1 * sin(m.t * 47) * b.up;
      b.hair.scale.set(1 + 0.25 * b.up, s, 1 + 0.25 * b.up);
      b.hair.position.set(0, 0.2 * (1 - s), -0.35 * -0.25 * b.up);
    },
    // a jumper over the head in the dark: dry snaps in a row
    sound({ take }) {
      take(
        'lightning',
        0.25,
        (p) => {
          p.tone('sawtooth', 95, 120, 0.13, 0.55, { fm: [1.41, 2.2, 1], flut: [61, 0.6] });
          for (let i = 0, t = 0; i < 6; i++, t += p.rr(0.01, 0.03)) {
            p.noise('bandpass', p.rr(2200, 6200), 1800, p.rr(0.008, 0.02), 1.2, { dl: t, q: 1, a: 0.0004 });
            p.tone('square', p.rr(1800, 3600), 300, 0.018, 0.4, { dl: t, a: 0.0005 });
          }
          p.drop(95, 0.4, 0.06, { from: 1 });
        },
        1,
        { takes: 6, wild: 0.08 },
      );
    },
    sounds: {
      hop({ take }) {
        take(
          'lightning_hop',
          0.15,
          (p) => {
            p.tone('square', 2400, 260, 0.06, 0.6, { a: 0.0006, fm: [1.41, 1] });
            p.noise('highpass', 4800, 2600, 0.03, 1, { a: 0.0005 });
          },
          0.23,
        );
      },
      // the balloon is rubbed, it squeaks, it bites
      rub({ take }) {
        take(
          'lightning_rub',
          1.2,
          (p) => {
            for (let i = 0; i < 6; i++) {
              p.struck('rubber', i % 2 ? 620 : 470, 1, { dl: i * 0.15, rub: 0.12, d: 1.5, sag: 0.3 });
            }
            for (let i = 0; i < 6; i++) {
              p.tone('sawtooth', i % 2 ? 660 : 430, i % 2 ? 430 : 700, 0.11, 0.25, {
                dl: i * 0.15,
                lp: 2600,
                vib: [41, 50],
                a: 0.02,
              });
            }
            p.noise('highpass', 4200, 2600, 0.14, 1, { dl: 1, grain: 900 });
          },
          0.16,
        );
      },
      hit({ take }) {
        take('lightning_hit', 0.1, (p) => p.noise('highpass', 4600, 3000, 0.06, 1, { grain: 2000 }), 1);
      },
    },
    limits: { loud: 0.39, lim: [0.08, 4], extra: 2.9, feel: 'zap' },
    duel: 2,
    puff: { c: '#e9fbff', d: '#7a5cff', v: 26, n: 2, s: 0.16, life: 0.22, wide: 3 },
  },

  // stay on them: it gets hotter the longer it shines on the same monke
  laser: {
    cd: 0.06,
    clip: 75,
    rel: 1.5,
    kick: 0.7,
    shake: 0.012,
    punch: 0,
    range: 34,
    hit: 5.6,
    zoom: { fov: 1.6, spread: 1, move: 0.7 },
    fire(p, o, d, seed, mine) {
      const G = k.G;
      let s = k.live.find((s) => s.type == 'laser' && s.by === p.id);
      if (!s) {
        s = k.add('laser', p.id, mine, k.muzzle(p, k.V()), d, seed);
        k.sound('laser_click', p.p, { own: p.id === G.me });
      }
      s.till = G.time + (mine ? 0.1 : 0.24);
      if (!mine) {
        return;
      }
      const w = k.rayWorld(o, d, 36),
        K = k.state(p),
        h = k.rayPlayers(o, d, w.t, p.id, 0.1),
        car = k.hitCar(o, d, h ? h.t : w.t, p.id),
        q = car ? null : h?.pl;
      let far;
      if (car) {
        far = car.t;
      } else if (h) {
        far = h.t;
      } else {
        far = w.t;
      }
      if (q) {
        K.warm = K.hot === q.id && G.time - K.hotT < 0.35 ? min(1, (K.warm || 0) + 0.075) : 0;
        K.hot = q.id;
        K.hotT = G.time;
        k.hurt(q, 2.8 + 2.8 * K.warm, p.id, 'laser', d, { knock: 0.5 });
      } else if (car) {
        k.hurtVehicle(car.v, 4.5, p.id, 'laser');
      }
      const t = k.rayShots(o, d, far, p.id);
      if (t) {
        k.shootDown(t.s, p.id);
      } else if (!q && !car && w.kind != 'none' && seed % 2) {
        k.wallLook(w, 8, true);
      }
      refill(p, mine, 'laser_cool');
    },
    shots: {
      // the beam itself, follows the aim of whoever holds it
      laser: {
        cap: 8,
        make(g) {
          const { Mesh, MeshBasicMaterial: M, CylinderGeometry, SphereGeometry } = k.THREE,
            rod = k.shared('beam', () =>
              new CylinderGeometry(1, 1, 1, 10, 1, true).rotateX(PI / 2).translate(0, 0, 0.5),
            ),
            dot = k.shared('beamdot', () => new SphereGeometry(1, 12, 9));
          glow ||= [
            new M({ color: '#ffb01f', transparent: true, opacity: 0.32, depthWrite: false }),
            new M({ color: '#ffe45c', transparent: true, opacity: 0.7, depthWrite: false }),
          ];
          for (const m of [glow[0], glow[1], k.basic('#fffdf0')]) {
            g.add(new Mesh(rod, m));
          }
          for (const m of [glow[1], k.basic('#fffdf0')]) {
            g.add(new Mesh(dot, m));
          }
        },
        start(s) {
          s.till = k.G.time + 0.2;
          s.warm = s.since = s.zzt = 0;
          s.hot = null;
        },
        step(s, dt) {
          const o = k.owner(s);
          if (!o?.alive || k.G.time > s.till || o.w != 'laser') {
            return k.drop(s);
          }
          // heating up is heard: a sizzle that climbs
          if (s.warm > 0.15 && (s.zzt -= dt) < 0) {
            s.zzt = 0.16;
            k.sound('laser_hit', s.end, { pitch: 0.8 + s.warm, vol: 0.5 + 0.4 * s.warm, own: s.by === k.G.me });
          }
          if ((s.tick -= dt) < 0 && s.end) {
            s.tick = 0.05;
            k.puff(s.end, {
              v: k.V(k.rr(-1, 1), k.rr(1, 2.5), k.rr(-1, 1)),
              s: k.rr(0.12, 0.22),
              heat: 1.6,
              life: 0.2,
            });
            if (s.n++ % 2) {
              k.smoke(s.end, { v: k.V(0, 1.6, 0), s: 0.2, c: '#fff6e0', c2: '#a89a80', op: 0.4, life: 0.6 });
            }
          }
        },
        draw(s) {
          const o = k.owner(s);
          if (!o) {
            return;
          }
          const e = k.eyeOf(o, k.V()),
            d = k.aimOf(o, k.V()),
            w = k.rayWorld(e, d, 36).t,
            h = k.rayPlayers(e, d, w, s.by, 0.1),
            c = k.hitCar(e, d, h ? h.t : w, s.by);
          let endBy;
          if (c) {
            endBy = c.t;
          } else if (h) {
            endBy = h.t;
          } else {
            endBy = w;
          }
          const end = (s.end = e.addScaledVector(d, endBy));
          const at = k.muzzle(o, k.V()),
            go = end.clone().sub(at),
            l = go.length(),
            t = k.G.time,
            q = s.g.children;
          // the longer on one monke the hotter, as the harm in fire: every screen works it out for itself. Wider, and orange to white
          const on = c ? null : (h?.pl?.id ?? null);
          if (on !== s.hot) {
            s.hot = on;
            s.since = t;
          }
          s.warm = on === null ? 0 : min(1, (t - s.since) / 0.8);
          const r = min(1, 0.3 + s.t * 9) * (1 + 0.12 * sin(t * 70)) * (1 + 0.8 * s.warm);
          q[0].material = s.warm > 0.66 ? glow[1] : glow[0];
          q[1].material = s.warm > 0.66 ? k.basic('#fffdf0') : glow[1];
          s.g.position.copy(at);
          k.face(s, go);
          q[0].scale.set(0.17 * r, 0.17 * r, l);
          q[1].scale.set(0.095 * r, 0.095 * r, l);
          q[2].scale.set(0.045 * r, 0.045 * r, l);
          q[3].position.z = q[4].position.z = l;
          q[3].scale.setScalar(0.3 * r * (1 + 0.2 * sin(t * 43)));
          q[4].scale.setScalar(0.15 * r);
        },
      },
    },
    look: {
      s: 0.34,
      p: [0.47, -0.42, -0.82],
      m: [0.2, 1.5],
      fl: 0,
      // too hot: blow on the bulb, click, click, back on
      load(t, v) {
        const b = bump(t, 0, 0.9);
        v.o.ry += 1.1 * b;
        v.o.rx -= 0.3 * b;
        v.o.x -= 0.1 * b;
        v.o.z -= 0.05 * b;
        v.o.y += 0.02 * b + 0.012 * sin(t * 60) * bump(t, 0.2, 0.6);
        v.lh.x += 0.05 * b;
        v.lh.y -= 0.3 * bump(t, 0.1, 0.6);
        v.o.y -= 0.05 * (bump(t, 0.66, 0.74) + bump(t, 0.8, 0.88));
      },
      // follow the moth
      inspect(v, q, e) {
        v.o.x -= 0.18 * e;
        v.o.y += (0.1 + 0.05 * sin(q * 13)) * e;
        v.o.ry += (0.9 + 0.35 * sin(q * 9)) * e;
        v.o.rx -= (0.1 + 0.2 * sin(q * 15)) * e;
        v.lh.y -= 0.5 * e;
      },
      pose(v) {
        if (v.fire && v.k < 0) {
          v.o.x += sin(v.t * 61) * 0.0025;
          v.o.z += 0.03;
        }
      },
    },
    hold: { p: [-0.34, 0.97, 0.28], s: 0.7, k: 0.1 },
    move(b, m) {
      const on = m.fire && m.k < 0,
        i = m.inspect;
      b.g = (b.g || 0) + ((on ? 1 : 0) - (b.g || 0)) * min(1, m.dt * 10);
      grow(
        b.bulb,
        m.k >= 0 ? 0.72 + 0.28 * ramp(m.k, 0.75, 0.9) : 0.9 + 0.16 * b.g + 0.05 * b.g * sin(m.t * 60),
        0,
        0.2,
        1.3,
      );
      hinge(
        b.chain,
        'z',
        0.2 * sin(m.t * 3.1) + 0.25 * sin(m.t * 17) * b.g + (m.k >= 0 ? 0.5 * sin(m.k * 40) * bump(m.k, 0.6, 1) : 0),
        0.2,
        -0.02,
      );
      if (m.k >= 0) {
        b.chain.position.y -= 0.1 * (bump(m.k, 0.66, 0.74) + bump(m.k, 0.8, 0.88));
      }
      // the moth cannot help itself
      const f = max(b.g, i ? 1 : 0),
        a = m.t * 7;
      b.moth.scale.x = 0.62 + 0.38 * abs(sin(m.t * (f > 0.3 ? 38 : 4)));
      b.moth.position.set(f * 0.3 * sin(a), f * (0.16 + 0.1 * sin(a * 1.7)), f * (0.25 + 0.28 * cos(a)));
    },
    // one thick beam of light: a hum you feel, and a wet finger on a glass on top
    sound({ take }) {
      take(
        'laser',
        0.3,
        (p) => {
          for (const [h, v] of [
            [1, 0.6],
            [1.498, 0.35],
            [2.01, 0.3],
          ]) {
            p.tone('sawtooth', 110 * h, 110 * h, 0.24, v, { lp: 1300, a: 0.05, stay: 0.5 });
          }
          p.tone('sine', 1320, 1320, 0.24, 0.55, { a: 0.05, stay: 0.5, flut: [14, 0.5] });
          p.tone('sine', 1988, 1988, 0.24, 0.3, { a: 0.05, stay: 0.5, flut: [21, 0.6] });
          p.noise('bandpass', 5200, 5200, 0.22, 0.3, { a: 0.05, q: 2, grain: 700 });
        },
        0.75,
        { takes: 2, wild: 0.004 },
      );
    },
    sounds: {
      click({ take }) {
        take(
          'laser_click',
          0.4,
          (p) => {
            p.part('click', 1, { size: 1.2 });
            p.part('clack', 0.8, { dl: 0.05 });
            p.tone('sine', 330, 1320, 0.2, 0.7, { dl: 0.05, a: 0.02, stay: 0.4 });
            p.drop(90, 0.5, 0.1, { dl: 0.05 });
          },
          0.11,
        );
      },
      // it ticks as it cools, then a new bulb
      cool({ take }) {
        take(
          'laser_cool',
          1.4,
          (p) => {
            p.noise('highpass', 3000, 6000, 0.6, 0.6, { a: 0.03 });
            p.tone('sine', 1320, 110, 0.5, 0.5);
            for (const t of [0.35, 0.5, 0.72]) {
              p.struck('tin', 1500, 0.5, { dl: t, d: 0.3 });
            }
            p.struck('glass', 1500, 0.6, { rub: 0.2, d: 0.1, dl: 0.8 });
            p.part('clack', 1, { dl: 1.1 });
          },
          0.1,
        );
      },
      hit({ take }) {
        take('laser_hit', 0.12, (p) => p.noise('highpass', 4200, 5600, 0.09, 1, { grain: 2500 }), 0.61);
      },
    },
    limits: { lim: [0.13, 3], loud: 0.28, extra: 8.5, feel: 'zap' },
    duel: 0,
    bot: { long: 1 },
    puff: { c: '#fffbe0', d: '#ffb01f', v: 40, n: 2, s: 0.13, life: 0.22, star: 0 },
  },

  // a full head of steam goes through everybody in the line
  railgun: {
    cd: 0.45,
    charge: { full: 1, keep: 0.7 },
    clip: 3,
    rel: 1.9,
    kick: 25,
    shake: 0.45,
    punch: 1,
    range: 80,
    hit: 119,
    push: 20,
    zoom: { fov: 2.6, spread: 0.2, move: 0.55 },
    stand: 'sniper',
    fire(p, o, d, seed, mine, x) {
      x = pulled(x);
      const end = k.bullet(p, o, d, { dmg: 10 + 75 * x, head: 1.4, pierce: true, max: 120, mine }).clone(),
        at = k.muzzle(p, k.V()),
        go = end.clone().sub(at),
        l = go.length(),
        side = k.V(d.z, 0, -d.x).normalize().multiplyScalar(0.13);
      if (mine) {
        k.spill(
          p,
          'railgun',
          d
            .clone()
            .setY(max(d.y, 0) + 0.15)
            .normalize(),
          18,
        );
        k.kickBack(p, d, (p.ground ? 6 : 11) * x);
      }
      // two rails and some sleepers, drawn by steam
      go.divideScalar(l || 1);
      for (const s of [1, -1]) {
        k.G.fx?.tracer?.(
          at.clone().addScaledVector(side, s),
          end.clone().addScaledVector(side, s),
          s > 0 ? '#ffb01f' : '#fff3c0',
          1 + x * 0.5,
        );
      }
      const n = min(14, (3 + l / 3) | 0);
      for (let i = 0; i < n; i++) {
        k.smoke(at.clone().addScaledVector(go, (l * (i + 0.5)) / n), {
          v: k.V(k.rr(-0.4, 0.4), k.rr(0.6, 1.6), k.rr(-0.4, 0.4)),
          s: k.rr(0.22, 0.4) * (0.6 + 0.4 * x),
          grow: 0.3,
          c: '#fff',
          c2: '#b9b0cc',
          op: 0.5,
          life: k.rr(0.6, 1.1),
        });
      }
      k.burst(k.smoke, at, 7, 3, 2, () => ({ s: k.rr(0.25, 0.45), c: '#fff', c2: '#b9b0cc', op: 0.6, life: 0.7 }));
      k.burst(k.spark, end, 9, 12, 10, () => ({ s: 1.2, line: 1.1 }));
      k.puff(end, { s: 0.7, heat: 1.8, life: 0.2 });
      const s = k.toss('railgun', p, o, d, seed, mine);
      s.life = min(0.6, l / 170);
      s.end = end;
      refill(p, mine, 'railgun_coal');
    },
    shots: {
      // only for the eyes, the harm is done
      railgun: {
        look: ['railgun.train', 'fist', 0.8],
        cap: 8,
        start(s) {
          s.v.copy(s.d).multiplyScalar(170);
          s.life = 0.3;
        },
        step(s, dt) {
          s.p.addScaledVector(s.v, dt);
          k.face(s, s.d);
          if (s.t > s.life) {
            if (s.end) {
              k.sound('railgun_crash', s.end);
            }
            k.drop(s);
          }
        },
      },
    },
    look: {
      s: 0.31,
      p: [0.45, -0.42, -0.94],
      m: [0.2, 2.05],
      fl: 2,
      pose(v) {
        const c = v.charge,
          r = bump(v.act, 0, 0.5);
        if (c) {
          v.o.z += 0.07 * c;
          v.o.x += sin(v.t * 47) * 0.006 * c;
          v.o.y += abs(sin(v.t * (8 + 26 * c))) * 0.012 * c;
          v.o.rz += sin(v.t * 39) * 0.012 * c;
        }
        v.o.rx -= 0.32 * r;
        v.o.y += 0.05 * r;
      },
      // shovel, shovel, shovel
      load(t, v) {
        const b = ease(t / 0.15) * (1 - ease((t - 0.85) / 0.15)),
          q = t * PI * 7;
        v.o.rz -= 0.22 * b;
        v.o.ry += 0.25 * b;
        v.o.x -= 0.06 * b;
        v.lh.z += (0.55 - 0.18 * max(0, sin(q))) * b;
        v.lh.y += (-0.1 + 0.22 * max(0, cos(q))) * b;
        v.lh.x -= 0.04 * b;
        v.o.y -= 0.015 * max(0, sin(q)) * b;
      },
      inspect(v, q, e) {
        v.o.x -= 0.24 * e;
        v.o.y += 0.12 * e;
        v.o.ry += 1.15 * e;
        v.o.rx -= (0.12 + 0.05 * sin(q * 20)) * e;
        v.lh.y -= 0.5 * e;
      },
    },
    hold: { p: [-0.34, 1, 0.2], s: 0.74, k: 2.2 },
    move(b, m) {
      const c = m.charge,
        a = m.act,
        out = a < 0.12,
        back = m.k >= 0 ? ramp(m.k, 0.8, 1) : ramp(a, 0.2, 0.42);
      b.train.visible = c > 0 || out || back > 0.02;
      grow(b.train, c || out ? 1 : max(0.01, back), 0, 0.1, -0.3);
      let picked3;
      if (c) {
        picked3 = -0.06 * c + 0.025 * sin(m.t * 90) * c;
      } else if (out) {
        picked3 = a * 17;
      } else {
        picked3 = 0.2 * (1 - back);
      }
      b.train.position.z += picked3;
      if (m.inspect) {
        b.train.position.z += 0.55 * (1 - cos(m.inspect * PI * 2));
      }
      // the signal says when it may go
      let picked4;
      if (c >= 1) {
        picked4 = 0.55;
      } else if (c) {
        picked4 = -0.5 + 0.6 * c;
      } else {
        picked4 = -0.75;
      }
      b.sig = (b.sig ?? -0.75) + (picked4 - (b.sig ?? -0.75)) * min(1, m.dt * 16);
      hinge(b.signal, 'z', b.sig, -0.3, 0.68);
    },
    // a whole train comes out of it: the boiler goes, the whistle screams past
    sound({ take, dip }) {
      take(
        'railgun',
        1.4,
        (p) => {
          p.noise('highpass', 4600, 1600, 0.09, 1, { a: 0.0006 });
          p.drop(40, 1.1, 0.2, { dirt: 7 });
          p.struck('steel', 190, 0.8, { d: 0.25 });
          for (const [n, v] of [
            [1, 0.42],
            [1.26, 0.36],
            [1.5, 0.32],
            [2.52, 0.15],
          ]) {
            p.tone('triangle', 640 * n, 500 * n, 0.85, v, { dl: 0.09, a: 0.03, stay: 0.5, sw: 0.5, vib: [11, 7] });
          }
          for (let i = 0; i < 3; i++) {
            p.noise('bandpass', 1100, 500, 0.09, 0.7, { dl: 0.5 + i * 0.14, a: 0.01 });
          }
        },
        1,
      );
      dip(0.15, 0.6);
    },
    sounds: {
      // chuff, chuff, chuff chuff chuff
      charge({ take }) {
        take(
          'railgun_charge',
          1.4,
          (p) => {
            let t = 0;
            for (let i = 0; i < 9; i++) {
              p.noise('bandpass', 620 + i * 110, 300 + i * 60, 0.1, 1, { dl: t, q: 0.8, a: 0.01 });
              p.drop(62 + i * 4, 0.6, 0.08, { dl: t, from: 2 });
              p.struck('steel', 420 + i * 20, 0.25, { dl: t + 0.05, d: 0.1 });
              t += 0.19 * 0.82 ** i + 0.035;
            }
            p.tone('triangle', 110, 440, 1, 0.25, { a: 0.2, vib: [19, 9] });
          },
          0.15,
          { wild: 0 },
        );
      },
      crash({ take }) {
        take(
          'railgun_crash',
          0.9,
          (p) => {
            p.blast(2600, 0.3, 1);
            p.drop(40, 0.9, 0.3);
            p.drops('steel', 800, 6, 0.6, { dl: 0.05, d: 0.3 });
            p.struck('stone', 300, 1);
          },
          0.39,
          { rv: 0.4 },
        );
      },
      // three shovels of coal, toot toot
      coal({ take }) {
        take(
          'railgun_coal',
          2,
          (p) => {
            for (let i = 0; i < 3; i++) {
              p.struck('steel', 700, 0.6, { dl: i * 0.42, rub: 0.12, d: 0.2 });
              p.noise('bandpass', 2400, 1300, 0.13, 0.8, { dl: i * 0.42, q: 0.8, a: 0.02, grain: 2500 });
              p.drops('stone', 700, 5, 0.9, { dl: i * 0.42 + 0.17, gap: 0.05 });
            }
            for (const [t, d] of [
              [1.42, 0.1],
              [1.57, 0.24],
            ]) {
              for (const n of [1, 1.26, 1.5]) {
                p.tone('triangle', 740 * n, 700 * n, d, 0.35, { dl: t, a: 0.02, stay: 0.5 });
              }
            }
          },
          0.054,
        );
      },
      hit({ take }) {
        take('railgun_hit', 0.4, (p) => p.struck('steel', 240, 1, { d: 0.4 }), 0.19);
      },
    },
    limits: { prio: 1.5, reach: 24, extra: 2.5, loud: 0.59, feel: 'heavy' },
    duel: 0,
    bot: { long: 1 },
    puff: { c: '#ffffff', d: '#b9b0cc', v: 28, n: 7, s: 0.3, life: 0.6, cd: 1, wide: 2 },
  },
};
function glued(s, n) {
  s.state = 1;
  s.t0 = s.t;
  s.tick = 0;
  s.v.set(0, 0, 0);
  s.nn = n.normalize();
  k.face(s, n);
  k.sound('sticky_glue', s.p);
  k.burst(k.puff, s.p, 4, 3, 3, () => ({ s: 0.14, c: '#ff9ad2', c2: '#d8408a', life: 0.3 }));
}
function lifted(at) {
  const p = k.V().copy(at);
  p.y += 0.2;
  k.sound('crossbow_ting', p);
  k.sound('crossbow_up', p);
  k.G.fx?.ring?.(p, 2.4, 0.3, '#ffcb1f', 1);
  for (let i = 0; i < 6; i++) {
    const a = i * 1.047;
    k.spark(k.V(p.x + cos(a) * 0.9, p.y, p.z + sin(a) * 0.9), {
      v: k.V(0, 15, 0),
      s: 1.2,
      line: 1.6,
      c: i % 2 ? '#fff' : '#ffcb1f',
      life: 0.25,
      g: 0,
    });
  }
}
