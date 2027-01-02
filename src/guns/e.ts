// Pack e: blades and saws. What every field means is in README.md
// Loaded by guns/index.ts into MORE. The triggers call fire() on every screen (mine = this page simulates the shooter),
// the view model and other players' hands use look, hold and move, the audio uses sound and sounds.
// Careful: damage, pushes and status only where mine is true; chance only from k.rng(seed), or screens disagree. State of a
// pack that outlives a shot has to be dropped in its clear() (new round, new match). A new weapon also needs its line in
// the .names.ts, its models and, for its numbers, an honest hit (the network guard refuses more).
import { kit as k } from './kit.ts';
import { bump, ease, ramp, hinge } from './kit.ts';
import {
  bits,
  fog,
  pose,
  mix,
  inHand,
  others,
  land,
  feel,
  say,
  stars,
  back,
  streak,
  sweep,
  chain,
  bite,
  bitten,
} from './melee.ts';
const { sin, cos, PI, min, max, exp } = Math;

// Like k.swing, but f(who, direction, metres) decides what happens to each one in the way
const cut = (p, mine, { dmg, reach, wide, lag, f }) =>
  k.after(p, lag, (p) => {
    const o = k.eyeOf(p, k.V()),
      d = k.aimOf(p, k.V()),
      w = k.rayWorld(o, d, reach),
      c = k.V();
    if (w.kind != 'none') {
      k.wallLook(w, dmg, mine);
    }
    if (!mine) {
      return;
    }
    for (const q of k.G.targets()) {
      if (!q.alive || q.id === p.id || k.friend(p.id, q)) {
        continue;
      }
      const l = k.centre(q, c).sub(o).length(),
        near = l - 0.6 * q.scale;
      if (near > reach || c.dot(d) < l * (near < 1 ? 0.1 : wide)) {
        continue;
      }
      c.divideScalar(l || 1);
      if (k.rayWorld(o, c, l).t < l - 1.2) {
        continue;
      }
      k.hitLook(k.V().copy(o).addScaledVector(c, near), true, false);
      f(q, c, l);
    }
    const car = k.hitCar(o, d, reach + 0.5, p.id);
    if (car) {
      k.hurtVehicle(car.v, dmg, p.id, p.w);
    }
  });
// quick lines in the direction of a stab
const poke = (p, c, n = 4) => {
  const d = k.aimOf(p, k.V()),
    at = k.muzzle(p, k.V());
  for (let i = 0; i < n; i++) {
    k.spark(at, {
      v: k.V(k.rr(-2, 2), k.rr(-2, 2), k.rr(-2, 2)).addScaledVector(d, k.rr(14, 26)),
      s: 1.1,
      line: 1.5,
      c: i % 2 ? '#ffffff' : c,
      life: 0.11,
      g: 0,
    });
  }
};
// does p stand behind q?
const behind = (p, q) => {
  const x = q.p.x - p.p.x,
    z = q.p.z - p.p.z;
  return (-sin(q.yaw) * x - cos(q.yaw) * z) / (Math.hypot(x, z) || 1) > 0.45;
};
// whose hands these parts are in, and the thing that is out of them right now
const holder = (b, m) => {
  if (m.first) {
    return k.G.me;
  }
  if (k.G.monkes?.get(b.who)?.gun?.parts !== b) {
    b.who = null;
    for (const q of k.G.players.values()) {
      if (k.G.monkes?.get(q.id)?.gun?.parts === b) {
        b.who = q.id;
      }
    }
  }
  return b.who;
};
const away = (type, id) => id && k.live.find((s) => s.type == type && s.by === id);
// a charm on a string: sways by itself and is thrown about by every swing
const sway = (o, m, x, y, z, n = 1) => {
  const w = exp(-m.act * 2.1);
  hinge(o, 'x', n * (0.12 * sin(m.t * 2.3) + 0.95 * w * sin(m.act * 13)), x, y, z);
  o.rotation.z = n * (0.1 * sin(m.t * 1.7) + 0.5 * w * sin(m.act * 9 + 1));
};
// thrown things on their way home. True when the hand has them
const home = (s, dt) => {
  const o = k.owner(s),
    to = k.eyeOf(o, k.V());
  to.y -= 0.4;
  const l = to.sub(s.p).length();
  if (l < 1.4 + dt * 20) {
    return true;
  }
  s.v.lerp(to.multiplyScalar((30 + s.t * 10) / l), min(1, dt * (7 + s.t * 6)));
};
// while it is out the hand waits for it, however long that takes. Another weapon may be used meanwhile
const wait = (s, o) => {
  if (s.mine && o.w == s.type) {
    const q = k.state(o);
    q.cool = max(q.cool, 0.1);
  }
};
const caught = (s) => s.got && k.owner(s);

// ---------- moves: [seconds, x, y, z, rx, ry, rz]. The edge looks down, so rz 1.5 cuts to the left and -1.5 to the right
const FLY = [0, 0.02, 0, -0.35, 0.18, 0.25];
const STAB = chain(
  [
    {
      rows: [
        [0, ...FLY],
        [0.03, 0.06, 0.02, 0.14, -0.2, -0.1, 0.5],
        [0.075, -0.24, 0.1, -0.4, -0.06, 0.06, 0.9],
        [0.12, -0.24, 0.1, -0.36, -0.06, 0.1, 0.9],
        [0.3, ...FLY],
      ],
      dmg: 13,
    },
    {
      rows: [
        [0, ...FLY],
        [0.03, 0.1, -0.08, 0.12, -0.5, -0.3, -0.4],
        [0.075, -0.2, 0.16, -0.38, -0.35, 0.2, -1.1],
        [0.12, -0.22, 0.18, -0.34, -0.45, 0.25, -1.2],
        [0.3, ...FLY],
      ],
      dmg: 13,
    },
    // around the back of the hand and in
    {
      rows: [
        [0, ...FLY],
        [0.05, 0.12, 0.14, 0.2, -1.1, -0.5, 2],
        [0.1, -0.3, 0.08, -0.5, 0.02, 0.1, 3.6],
        [0.17, -0.3, 0.08, -0.46, 0.02, 0.12, 3.5],
        [0.42, 0.0, 0.02, 0, -0.35, 0.18, 0.25 + PI * 2],
      ],
      dmg: 21,
    },
  ],
  0.6,
);
const SLASH = [
  [0, 0, 0, 0, 0, 0, 0],
  [0.035, 0.12, 0.1, 0.1, -0.45, -0.75, 0.1],
  [0.085, -0.34, 0, -0.34, 0.25, 0.6, 0.9],
  [0.15, -0.42, -0.05, -0.22, 0.45, 1, 1.2],
  [0.34, 0, 0, 0, 0, 0, 0],
];
const KEN = [0, 0.02, 0, -0.72, 0.15, 0.3];
const CUTS = chain(
  [
    {
      rows: [
        [0, ...KEN],
        [0.07, 0.12, 0.24, 0.1, -1.3, -0.6, 0.5],
        [0.1, -0.1, 0.24, -0.3, -0.5, 0.15, 0.8],
        [0.14, -0.36, 0.12, -0.34, 0.05, 0.8, 1.1],
        [0.24, -0.46, 0.02, -0.2, 0.3, 1.15, 1.2],
        [0.5, ...KEN],
      ],
      lag: 0.1,
      tilt: -0.6,
      dir: 1,
      dmg: 30,
    },
    {
      rows: [
        [0, ...KEN],
        [0.06, -0.46, 0.02, 0, 0.2, 1.1, -1.5],
        [0.1, -0.2, 0.14, -0.34, -0.15, 0.4, -1.7],
        [0.14, 0.06, 0.24, -0.34, -0.45, -0.4, -1.9],
        [0.24, 0.18, 0.28, -0.16, -0.75, -0.85, -2.1],
        [0.5, ...KEN],
      ],
      lag: 0.1,
      tilt: -0.55,
      dir: -1,
      dmg: 30,
    },
    // all the way around: gone on the left, back again on the right
    {
      rows: [
        [0, ...KEN],
        [0.07, 0.3, 0.05, 0.14, 0, -1, 1.4],
        [0.14, -0.9, -0.05, -0.1, 0.1, 1.7, 1.5],
        [0.15, -1, -1, 0, 0.1, 1.7, 1.5],
        [0.165, 1.1, -1, 0, 0.1, -1.6, 1.5],
        [0.18, 0.5, 0.1, -0.1, -0.1, -1.1, 1.5],
        [0.23, 0.0, 0.16, -0.45, -0.1, 0, 1.5],
        [0.28, -0.4, 0.14, -0.4, -0.05, 0.95, 1.5],
        [0.42, -0.5, 0.08, -0.28, 0, 1.25, 1.5],
        [0.72, ...KEN],
      ],
      far: [
        [0, ...KEN],
        [0.07, 0.3, 0.05, 0.1, 0, -1, 1.4],
        [0.16, -0.5, 0.05, -0.2, 0.05, 1.8, 1.5],
        [0.28, 0.1, 0.05, 0.1, 0.05, 5.2, 1.5],
        [0.36, -0.4, 0.05, -0.3, 0.05, 7.4, 1.5],
        [0.5, -0.45, 0.05, -0.25, 0.05, 7.7, 1.5],
        [0.74, 0, 0.02, 0, -0.72, 0.15 + PI * 2, 0.3],
      ],
      lag: 0.22,
      tilt: 0,
      dir: 1,
      dmg: 44,
    },
  ],
  1,
);
const CHEF = [0, 0.02, 0, -0.65, 0.1, 0.12],
  WOUND = [0.0, 0.24, 0.06, -1.95, -0.25, 0.25];
const CHOP = [
  [0, ...WOUND],
  [0.03, 0.02, 0.3, 0.1, -1.8, -0.05, 0.1],
  [0.06, -0.12, 0.28, -0.25, -0.7, 0.1, 0],
  [0.09, -0.18, 0.16, -0.34, 0.1, 0.16, 0],
  [0.16, -0.18, 0.11, -0.32, 0.22, 0.16, 0.04],
  [0.2, -0.18, 0.15, -0.3, 0.1, 0.16, 0.03],
  [0.4, ...CHEF],
];
const CAST = [
  [0, ...WOUND],
  [0.07, -0.16, 0.02, -0.42, 0.5, 0.12, 0],
  [0.2, -0.2, -0.14, -0.25, 0.9, 0.2, 0],
  [0.5, 0, -0.02, 0, -0.2, 0.1, 0.1],
];
const SAWS = chain(
  [
    {
      rows: [
        [0, 0.02, 0.02, 0.02, -0.3, 0.1, 0.2],
        [0.04, 0.1, 0.05, 0.2, -0.2, -0.35, 0.9],
        [0.1, -0.2, 0.06, -0.42, -0.05, 0.5, 1.25],
        [0.17, -0.26, 0.04, -0.3, 0, 0.75, 1.3],
        [0.5, 0.02, 0.02, 0.02, -0.3, 0.1, 0.2],
      ],
      dir: 1,
    },
    {
      rows: [
        [0, -0.26, 0.04, -0.3, 0, 0.75, 1.3],
        [0.04, -0.3, 0.03, -0.1, 0, 0.8, 1],
        [0.1, 0.08, 0.08, -0.36, -0.1, -0.45, -1.1],
        [0.17, 0.14, 0.08, -0.2, -0.1, -0.7, -1.2],
        [0.42, 0.02, 0.02, 0.02, -0.3, 0.1, 0.2],
      ],
      dir: -1,
    },
  ],
  0.7,
);
const MOW = [-0.02, 0.04, 0.06, -0.5, 0.05, -1.25];
// out wide, around the far side, and a tug home
const REAP = [
  [0, ...MOW],
  [0.16, 0.18, 0.18, 0.2, -0.25, -0.75, -1.1],
  [0.21, 0.2, 0.18, 0.18, -0.2, -0.8, -1.2],
  [0.29, 0.02, 0.05, -0.5, 0.1, -0.05, -1.5],
  [0.36, -0.3, 0, -0.4, 0.12, 0.75, -1.6],
  [0.5, -0.2, -0.1, 0.3, -0.15, 0.5, -1.3],
  [0.6, -0.16, -0.08, 0.26, -0.2, 0.45, -1.1],
  [0.92, ...MOW],
];
const afar = (C) =>
  others((o, fresh, was) => {
    if (fresh) {
      o.n = was < 1 ? ((o.n || 0) + 1) % C.moves.length : 0;
    }
    const m = C.moves[o.n || 0];
    return m.far || m.rows;
  });

// ---------- the butterfly knife. [seconds, blade, other handle]: 0 0 is open, -PI PI is closed
const OPEN = [
    [0, -PI, PI],
    [0.13, 0.3, 2.6],
    [0.22, 0, -0.15],
    [0.3, -0.3, 0.5],
    [0.42, -PI, 2.9],
    [0.5, -PI * 1.55, 1.1],
    [0.6, -PI * 2 + 0.2, -0.2],
    [0.68, -PI * 2, 0],
  ],
  SNAPS = [0.2, 0.4, 0.62];
const TRICKS = [
  [0, 0, 0],
  [0.07, -2.9, 2.9],
  [0.14, 0.2, 2.4],
  [0.19, 0, 0],
  [0.27, -PI, -0.5],
  [0.34, -PI * 2 - 0.2, -2.8],
  [0.4, -PI * 2, -PI * 2],
  [0.47, -PI * 3, -PI],
  [0.53, -PI * 1.95, -PI * 1.4],
  [0.58, -PI * 2, -PI * 2],
  [0.66, -PI * 3, -PI * 2.9],
  [0.74, -PI * 4, -PI * 3.2],
  [0.8, -PI * 5, -PI * 3],
  [0.88, -PI * 6 + 0.2, -PI * 3.9],
  [0.94, -PI * 6, -PI * 4],
  [1, -PI * 6, -PI * 4],
];
const TWIDDLE = [
  [0, 0, 0],
  [0.72, 0, 0],
  [0.78, -0.5, 2.2],
  [0.84, 0.1, 2.6],
  [0.89, 0, -0.1],
  [0.92, 0, 0.35],
  [0.95, 0, 0],
  [1, 0, 0],
];
function flip(b, a, c) {
  // the blade turns on the pin of the handle in the hand, the other handle on its own pin in the blade
  const y = 0.07,
    z = 0.28,
    w = -2 * y;
  hinge(b.blade, 'x', a, 0, y, z);
  b.bite.rotation.set(a + c, 0, 0);
  b.bite.position.set(0, y + w * cos(a), z + w * sin(a)).sub(k.V(0, -y, z).applyEuler(b.bite.rotation));
}
const clack = (m, v) => {
  if (m.first) {
    k.sound('butterfly_clack', null, { own: 1, vol: v });
  }
};

// ---------- the musical saw: where its four keys meet
const KEYS = [0.12, 0.58, 1.04, 1.5];
function bend(b, f) {
  let y = 0,
    x = 0,
    z = KEYS[0];
  ['a', 'b', 'c', 'd'].forEach((n, i) => {
    y += f(i);
    const o = b[n];
    o.rotation.set(0, y, 0);
    o.position.set(x - sin(y) * KEYS[i], 0, z - cos(y) * KEYS[i]);
    x += sin(y) * 0.46;
    z += cos(y) * 0.46;
  });
}
const PITCH = (PI * 0.19) / 4; // from tooth to tooth on the chain
const QUICK = ['#ff7a10', '#ffffff', '#6f8cff'],
  LEMON = ['#ffd21f', '#ffffff', '#fff6b0'],
  HAY = ['#f0c658', '#ff8a1e', '#b9a2ff'],
  TONES = ['#ee2f78', '#ffb31f', '#35c46a', '#2f8bf0'];
let hurled = false,
  purr = 0;

export default {
  // three stabs in a row. Whoever shows their back to it is in trouble
  butterfly: {
    cd: 0.2,
    kick: 2,
    shake: 0,
    punch: 0,
    range: 3.4,
    reach: 12,
    hit: 50,
    melee: 1,
    fast: 1,
    stand: 'glove',
    fire(p, o, d, s, mine) {
      const m = STAB.step(p),
        last = m.dmg > 13;
      poke(p, '#ff9a2e', last ? 6 : 3);
      cut(p, mine, {
        dmg: m.dmg,
        reach: 3.2,
        wide: 0.6,
        lag: 0.06,
        f(q, c) {
          const b = behind(p, q);
          c.y = max(c.y, 0) + (last || b ? 0.35 : 0.1);
          let knock;
          if (b) {
            knock = 12;
          } else if (last) {
            knock = 13;
          } else {
            knock = 2;
          }
          k.hurt(q, b ? 50 : m.dmg, p.id, 'butterfly', c.normalize(), { knock });
          if (b) {
            k.state(p).cool = 0.5;
          }
        },
      });
      land(p, 0.06, 3.2, 0.6, (at, who) => {
        const b = who && behind(p, who);
        let picked;
        if (b) {
          picked = 'butterfly_back';
        } else if (who) {
          picked = 'butterfly_flesh';
        } else {
          picked = 'butterfly_wall';
        }
        say(p, picked, at, { pitch: last ? 0.85 : 1 });
        let picked2;
        if (b) {
          picked2 = 0.5;
        } else if (last) {
          picked2 = 0.22;
        } else {
          picked2 = 0.1;
        }
        feel(p, who, picked2);
        bite(p, b ? 0.1 : 0.035);
        let picked3;
        if (b) {
          picked3 = 16;
        } else if (last) {
          picked3 = 8;
        } else {
          picked3 = 4;
        }
        stars(at, picked3, QUICK, b ? 14 : 8);
        k.puff(at, { s: last ? 0.32 : 0.2, c2: '#ff7a10', life: 0.12 });
        if (b) {
          k.G.fx?.ring?.(at, 2.6, 0.3, '#ff7a10', 0);
          k.G.fx?.ring?.(at, 1.6, 0.2, '#ffffff', 0);
        }
        if (b && p.id === k.G.me) {
          k.G.fx?.pop?.('Backstab', at, 30, '#ff7a10', true);
        }
        // the scales come off its wings
        bits(at, b ? 9 : 2, ['#ff7a10', '#ffb31f', '#1c1230'], 0.07, 4, 5);
      });
    },
    look: {
      s: 0.38,
      p: [0.44, -0.4, -0.8],
      m: [0, 1.7],
      fl: 0,
      one: 1,
      pose(v) {
        bitten(v);
        if (!v.inspect) {
          STAB.pose(v);
        } else {
          inHand(v, FLY);
        }
      },
      draw(v, d) {
        v.o.y -= d * 0.3;
        v.o.rx -= d * 0.9;
      },
      inspect(v, q, e) {
        const up = bump(q, 0.6, 0.78);
        v.o.x -= 0.2 * e;
        v.o.y += 0.06 * e + 0.3 * up;
        v.o.rx -= 0.25 * e + 0.18 * sin(q * 40) * e;
        v.o.ry += (0.75 + 0.35 * sin(q * 12)) * e;
        v.o.rz += 0.5 * sin(q * 17) * e;
        // it leaves the hand for a moment
        v.rh.y -= 0.3 * up;
      },
    },
    hold: { p: [-0.34, 1, 0.36], s: 0.8, k: 0.2, one: 1, act: STAB.act },
    move(b, m) {
      b.t0 ??= m.t;
      const t = m.t - b.t0,
        i = m.inspect || 0;
      let q,
        now = 0;
      if (i) {
        q = pose(TRICKS, i);
        now = 10 + [0.12, 0.19, 0.33, 0.4, 0.46, 0.57, 0.65, 0.73, 0.8, 0.88, 0.94].filter((x) => x < i).length;
      } else if (t < 0.7 && m.act > t) {
        q = pose(OPEN, t);
        now = 1 + SNAPS.filter((x) => x < t).length;
      } else if (m.act > 1.6 && !m.fire) {
        const u = (m.t % 3.1) / 3.1;
        q = pose(TWIDDLE, u);
        now = 30 + [0.78, 0.9].filter((x) => x < u).length;
      }
      // one flip more on the last stab of a row
      else {
        q = [0, -PI * 2 * ramp(m.act, 0.12, 0.3)];
      }
      if (now > (b.n ?? 99)) {
        clack(m, now < 20 ? 0.7 : 0.25);
      }
      b.n = now;
      flip(b, q[0], q[1]);
    },
    sound({ take, streak }) {
      const n = streak(0.6) % 3;
      take(
        'butterfly',
        0.24,
        (p) => {
          p.struck('steel', 2100, 0.7, { d: 0.07, hard: 2 });
          p.struck('plastic', 1250, 0.5, { dl: 0.03 });
          p.air(3600, 0.13, 1, { dl: 0.02, at: 0.75, edge: 0.9 });
          p.struck('steel', 3300, 0.35, { dl: 0.1, d: 0.1 });
        },
        0.8,
        { rate: [1, 1.14, 0.84][n], takes: 4 },
      );
    },
    sounds: {
      clack({ take }) {
        take(
          'butterfly clack',
          0.16,
          (p) => {
            p.struck('steel', 1750, 1, { d: 0.07, hard: 2 });
            p.struck('plastic', 760, 0.8);
            p.struck('steel', 2700, 0.4, { dl: 0.028, d: 0.08 });
          },
          0.5,
          { takes: 5, wild: 0.08 },
        );
      },
      // a cork
      flesh({ take }) {
        take(
          'butterfly flesh',
          0.25,
          (p) => {
            p.crack(0.8, 4200);
            p.tone('sine', 420, 1500, 0.1, 1, { stay: 0.4 });
            p.struck('flesh', 210, 0.8);
            for (const t of [0.09, 0.13, 0.17]) {
              p.struck('plastic', 1500, 0.45, { dl: t });
            }
          },
          1.1,
          { takes: 4 },
          0.75,
        );
      },
      wall({ take }) {
        take(
          'butterfly wall',
          0.5,
          (p) => {
            p.struck('glass', 2100, 1, { d: 1.2, hard: 2 });
            p.struck('glass', 2800, 0.7, { dl: 0.05, d: 1 });
            p.noise('highpass', 5200, 3500, 0.07, 0.5, { grain: 2500 });
          },
          0.45,
        );
      },
      // that was not fair at all
      back({ take, dip }) {
        take(
          'butterfly back',
          0.8,
          (p) => {
            p.air(4200, 0.12, 0.7, { at: 0.9, edge: 1 });
            p.struck('steel', 980, 0.8, { dl: 0.1, d: 0.5, hard: 2 });
            p.drop(66, 1, 0.25, { dl: 0.1 });
            p.say('oau', [520, 980, 300], 0.3, 0.7, { dl: 0.15, size: 1.3 });
            p.room('box', 0.25);
          },
          0.65,
        );
        dip(0.45, 0.3);
      },
    },
    limits: { loud: 0.54, lim: [0.06, 5], extra: 1, feel: 'blade' },
    duel: 2,
    puff: { c: '#ff7a10', d: '#6f8cff', v: 15, n: 4, s: 0.16, life: 0.25, wide: 4, cd: 0.2 },
  },

  // left, right, left. Elbows off the table
  knives: {
    cd: 0.17,
    kick: 1.5,
    shake: 0,
    punch: 0,
    range: 3.5,
    reach: 12,
    hit: 19,
    melee: 1,
    stand: 'glove',
    fire(p, o, d, s, mine) {
      const q = k.state(p),
        t = k.G.time,
        n = (q.dine = t >= q.dineT && t - q.dineT < 0.5 ? (q.dine + 1) % 3 : 0),
        left = !!p.side,
        last = n == 2;
      q.dineT = t;
      k.add('knives_arc', p.id, mine, o, d, s, { lag: 0.02, tilt: left ? 0.45 : -0.45, dir: left ? -1 : 1 });
      // every third one is a step forward
      if (mine && last && Math.hypot(p.v.x, p.v.z) < 13) {
        k.shove(p, k.V(d.x, 0, d.z).setLength(3.5));
      }
      k.swing(p, mine, {
        dmg: last ? 19 : 12,
        knock: last ? 11 : 1.5,
        up: last ? 0.35 : 0.05,
        reach: 3.2,
        wide: 0.5,
        lag: 0.06,
      });
      land(p, 0.06, 3.2, 0.5, (at, who) => {
        say(p, who ? 'knives_flesh' : 'knives_wall', at, { pitch: left ? 0.88 : 1.05 });
        feel(p, who, last ? 0.22 : 0.09);
        stars(at, last ? 9 : 4, left ? ['#1fa89c', '#ffffff'] : ['#ff5a6a', '#ffffff'], last ? 11 : 7);
        if (last) {
          k.puff(at, { s: 0.4, c2: '#ffb01f', life: 0.14 });
          bits(at, 4, ['#ffc21f', '#8fb4ff', '#ffffff'], 0.09, 4, 5);
        }
      });
    },
    shots: { knives_arc: streak('#bfe8ff', 1.9) },
    look: {
      s: 0.36,
      p: [0.4, -0.37, -0.78],
      m: [0, 1.5],
      fl: 0,
      // tips up and a little crossed, never quite still
      pose(v) {
        v.o.rx -= 0.42;
        v.o.ry += 0.32;
        v.o.rz += 0.15;
        v.o.y += 0.012 * sin(v.t * 6);
        v.o.x += 0.012 * sin(v.t * 3);
      },
      draw(v, d) {
        v.o.y -= d * 0.5;
        v.o.ry -= d * 1.2;
        v.o.rx += d * 0.6;
      },
      // whet them on each other
      inspect(v, q, e) {
        const w = sin(q * PI * 10) * e;
        v.o.x -= 0.2 * e;
        v.o.y += 0.14 * e;
        v.o.ry += 0.55 * e;
        v.o.rx += 0.2 * e - 0.14 * w;
        v.o.z -= 0.1 * w;
        if (w > 0.6 && v.whet < 0.6) {
          k.sound('knives_whet', null, { own: 1, vol: 0.5 });
        }
        v.whet = w;
      },
    },
    hold: {
      p: [-0.34, 1.02, 0.48],
      s: 0.7,
      k: 0.2,
      act(t, out) {
        out.rx = -0.3 + 0.25 * bump(t, 0, 0.2);
        out.ry = 0.25;
        out.z = 0.1 * bump(t, 0, 0.2);
      },
    },
    move(b, m) {
      const g = b.rag.parent,
        [x, y, z, rx, ry, rz] = pose(SLASH, m.act);
      if (m.first) {
        // each hand does its own half of it
        const h = g.parent,
          s = h.position.x < 0 ? -1 : 1;
        h.position.x += s * x;
        h.position.y += y;
        h.position.z += z;
        h.rotation.x += rx;
        h.rotation.y += s * ry;
        h.rotation.z += s * rz;
        h.updateMatrix();
      } else {
        // who it belongs to decides the side: the left one is not in the same group
        const s = g.body ? 1 : -1;
        g.rotation.set(rx * 1.3, s * ry * 1.5, s * rz);
        g.position.set(s * -x, y, -z * 1.8);
      }
      const w = exp(-m.act * 4);
      hinge(b.rag, 'z', 0.12 * sin(m.t * 3.1) + 0.5 * w * sin(m.act * 26), 0, 0, 0);
      b.rag.rotation.x = 0.06 * sin(m.t * 2.3) + 0.35 * w * sin(m.act * 19);
    },
    sound({ take, streak }) {
      take(
        'knives',
        0.22,
        (p) => {
          p.struck('steel', 2700, 1, { rub: 0.05, d: 0.3 });
          p.air(2600, 0.12, 0.9, { at: 0.6, edge: 0.5 });
          p.struck('china', 2100, 0.25, { dl: 0.05 });
        },
        0.8,
        { rate: streak(0.5) % 2 ? 0.82 : 1.1, takes: 4 },
      );
    },
    sounds: {
      // dinner is served on a plate
      flesh({ take }) {
        take(
          'knives flesh',
          0.45,
          (p) => {
            p.struck('china', 1000, 1, { d: 3 });
            p.struck('flesh', 240, 0.8);
            p.struck('brass', 2640, 0.6, { dl: 0.06, d: 0.25 });
          },
          1,
          { takes: 4, wild: 0.05 },
          0.55,
        );
      },
      // stuck in the wood, still shaking
      wall({ take }) {
        take(
          'knives wall',
          0.6,
          (p) => {
            p.struck('log', 330, 0.7, { hard: 2 });
            p.tone('sawtooth', 587, 554, 0.55, 1, { flut: [22, 1], lp: 3600, stay: 0.3 });
          },
          0.5,
        );
      },
      whet({ take }) {
        take(
          'knives whet',
          0.4,
          (p) => {
            p.struck('steel', 2300, 1, { rub: 0.16, d: 0.35 });
            p.noise('highpass', 5200, 7800, 0.17, 0.4, { a: 0.1 });
          },
          0.8,
          { takes: 4, wild: 0.07 },
        );
      },
    },
    limits: { loud: 0.37, lim: [0.06, 5], extra: 1.2, feel: 'blade' },
    duel: 2,
    puff: { c: '#ffffff', d: '#8fb4ff', v: 12, n: 3, s: 0.18, life: 0.22, wide: 4, cd: 0.17 },
  },

  // three clean cuts, the last one all the way round. What flies at it flies back
  katana: {
    cd: 0.42,
    kick: 3,
    shake: 0,
    punch: 0,
    range: 4.3,
    reach: 13,
    hit: 44,
    melee: 1,
    stand: 'plunger',
    fire(p, o, d, s, mine) {
      const m = CUTS.step(p),
        spin = m.dmg > 30;
      sweep(p, o, d, s, mine, m.lag - 0.07, m.tilt, m.dir);
      if (spin) {
        for (let i = 0; i < 2; i++) {
          k.add('katana_ring', p.id, mine, o, d, s, { lag: 0.1 + i * 0.06, turn: i * 2.4 });
        }
      }
      k.swing(p, mine, {
        dmg: m.dmg,
        knock: spin ? 22 : 6,
        up: spin ? 0.45 : 0.2,
        reach: spin ? 4 : 4.1,
        wide: spin ? -1 : 0.42,
        lag: m.lag,
      });
      land(p, m.lag, 4.1, 0.42, (at, who) => {
        say(p, who ? 'katana_flesh' : 'katana_wall', at, { pitch: spin ? 0.8 : 1 });
        feel(p, who, spin ? 0.4 : 0.2);
        bite(p, spin ? 0.05 : 0.04);
        stars(at, spin ? 16 : 9, LEMON, spin ? 16 : 12);
        if (spin) {
          k.G.fx?.ring?.(at, 2.6, 0.26, '#ffd21f', 0);
        }
        // a drop of lemon in the eye
        k.burst(k.puff, at, spin ? 9 : 4, 5, 6, (i) => ({
          s: k.rr(0.06, 0.15),
          c: i % 2 ? '#ffe98a' : '#ffffff',
          c2: '#ffc400',
          g: 16,
          life: 0.4,
        }));
      });
      back(p, [0, 0.05, 0.1, 0.15, 0.2], 4.6, spin ? 0 : 0.3, 1.3, (s) => {
        say(p, 'katana_back', s.p);
        feel(p, null, 0.25);
        k.G.fx?.ring?.(s.p, 1.8, 0.22, '#ffffff', 0);
        stars(s.p, 10, LEMON, 14);
      });
    },
    shots: {
      katana_arc: streak('#ffe14a', 3.1),
      // the same streak, but around everybody's ears
      katana_ring: {
        ...streak('#ffe14a', 2.9),
        draw(s) {
          const o = k.owner(s),
            q = (s.t - s.lag) / 0.22;
          if (!(s.g.visible = q > 0) || !o) {
            return;
          }
          s.g.rotation.set(0, o.yaw + PI + s.turn + 5 * ease(q), 0);
          s.g.m.forEach((m, i) => {
            m.material.opacity = (i ? 0.5 : 0.35) * (1 - q * q);
          });
        },
      },
    },
    look: {
      s: 0.34,
      p: [0.42, -0.43, -0.86],
      m: [0.1, 2.3],
      fl: 0,
      pose(v) {
        bitten(v);
        CUTS.pose(v);
      },
      // out of a sheath nobody sees
      draw(v, d) {
        v.o.x -= d * 0.7;
        v.o.y -= d * 0.35;
        v.o.ry -= d * 1.5;
        v.o.rz -= d * 1.4;
      },
      // look along the edge, then flick the juice off
      inspect(v, q, e) {
        const f = bump(q, 0.62, 0.78);
        v.o.x -= 0.22 * e;
        v.o.y += 0.14 * e;
        v.o.ry += (1.05 - 1.5 * f) * e;
        v.o.rx += (0.55 + 0.9 * f) * e;
        v.o.rz += (1.1 * sin(q * 6) - 0.6 * f) * e;
        v.lh.x -= 0.1 * f;
      },
    },
    hold: { p: [-0.28, 1, 0.34], s: 0.8, k: 0.1, act: afar(CUTS) },
    move(b, m) {
      sway(b.charm, m, 0, -0.12, -0.85);
    },
    sound({ take, streak }) {
      const n = streak(1) % 3;
      if (n == 2) {
        take('katana spin', 0.7, (p) => {
          p.air(1900, 0.5, 1, { at: 0.6, edge: 0.8, turns: 2 });
          p.struck('brass', 620, 0.5, { dl: 0.08, d: 0.35 });
          p.pluck(440, 0.5, 0.8, { dl: 0.2, soft: 0.1 });
        });
      } else {
        take(
          'katana',
          0.55,
          (p) => {
            p.struck('steel', 1800, 1, { rub: 0.13, d: 0.9 });
            p.tone('sine', 3600, 3560, 0.5, 0.35, { dl: 0.1, vib: [6, 24] });
            p.air(5200, 0.16, 0.6, { dl: 0.04, at: 0.7, edge: 1 });
            p.pluck(880, 0.45, 0.5, { dl: 0.15, soft: 0.1 });
          },
          1,
          { rate: n ? 1.16 : 1 },
        );
      }
    },
    sounds: {
      // nothing, nothing, and then a string and a big drum
      flesh({ take }) {
        take(
          'katana flesh',
          0.8,
          (p) => {
            p.noise('highpass', 6500, 3200, 0.035, 0.7);
            p.pluck(294, 0.7, 1.4, { dl: 0.05, soft: 0.1, bend: 0.06 });
            p.pluck(440, 0.6, 0.8, { dl: 0.09, soft: 0.1 });
            p.struck('skin', 82, 0.7, { dl: 0.05, d: 0.6 });
            p.struck('wood', 880, 0.7, { dl: 0.05 });
          },
          1.9,
        );
      },
      wall({ take }) {
        take(
          'katana wall',
          0.8,
          (p) => {
            p.struck('steel', 1480, 1, { d: 1, hard: 2 });
            p.noise('highpass', 4400, 7000, 0.35, 1, { grain: 1100, stay: 0.3 });
            p.struck('stone', 760, 0.6);
          },
          0.6,
        );
      },
      back({ take }) {
        take(
          'katana back',
          0.9,
          (p) => {
            p.struck('bell', 1400, 1, { d: 0.35, hard: 2 });
            p.struck('steel', 2300, 0.6, { d: 0.4 });
            p.air(3000, 0.25, 0.6, { dl: 0.04, at: 0.2, edge: 1 });
          },
          0.6,
        );
      },
    },
    limits: { loud: 0.41, lim: [0.1, 4], prio: 1.6, extra: 1.3, feel: 'blade' },
    duel: 2,
    puff: { c: '#ffe98a', d: '#ffffff', v: 14, n: 5, s: 0.18, life: 0.3, wide: 6, cd: 0.45 },
  },

  // a tap chops. Held for longer it goes for a walk and comes back
  cleaver: {
    cd: 0.32,
    charge: { full: 0.55, keep: 0.35 },
    kick: 4,
    shake: 0.04,
    punch: 0,
    range: 4,
    reach: 22,
    hit: 52,
    total: 80,
    melee: 1,
    stand: 'plunger',
    fire(p, o, d, s, mine, x) {
      const far = x > 0.7;
      if (p.id === k.G.me) {
        hurled = far;
      }
      if (far) {
        const q = k.toss('cleaver', p, o, d, s, mine);
        q.v.copy(d).multiplyScalar(33);
        q.v.y += 1.5;
        poke(p, '#c3cbe0', 5);
        return;
      }
      sweep(p, o, d, s, mine, 0.03, -1.25, 1);
      k.swing(p, mine, { dmg: 40, knock: 9, up: -0.2, reach: 3.3, wide: 0.5, lag: 0.08 });
      land(p, 0.08, 3.3, 0.5, (at, who) => {
        say(p, who ? 'cleaver_flesh' : 'cleaver_wall', at);
        feel(p, who, 0.32);
        bite(p, 0.07);
        stars(at, 10, ['#ffffff', '#c3cbe0', '#ff8fb4'], 11);
        k.G.fx?.ring?.(at, 1.8, 0.2, '#ffffff', 0);
        k.puff(at, { s: 0.45, c2: '#ff8fb4', life: 0.13 });
        // soup greens
        bits(at, 6, ['#ff8a1e', '#4cc23f', '#ffe98a'], 0.12, 4, 7);
      });
    },
    shots: {
      cleaver_arc: streak('#dfe6ff', 2.5),
      cleaver: {
        look: ['cleaver.blade', 'slice', 0.8],
        cap: 10,
        start(s) {
          s.r = 0.3;
          s.life = 1.7;
          s.v.copy(s.d).multiplyScalar(33);
        },
        step(s, dt) {
          const o = k.owner(s);
          if (!o?.alive || s.t > s.life) {
            return k.drop(s);
          }
          wait(s, o);
          if (s.state && home(s, dt)) {
            s.got = 1;
            return k.drop(s);
          }
          if (!s.state) {
            s.v.y -= 9 * k.G.grav * dt;
          }
          const h = k.sweep(s, dt, { ghost: !!s.state });
          if (h?.pl || h?.veh) {
            k.strike(s, h, s.state ? 26 : 52, s.state ? 5 : 11);
            s.hit.push(h.veh || h.pl.id);
            say(o, 'cleaver_flesh', s.p);
            stars(s.p, 10, ['#ffffff', '#c3cbe0', '#ff8fb4'], 11);
            bits(s.p, 6, ['#ff8a1e', '#4cc23f', '#ffe98a'], 0.12, 4, 7);
          }
          if (!s.state && (h || s.t > 0.42)) {
            if (h?.wall) {
              say(o, 'cleaver_wall', s.p);
              stars(s.p, 8, ['#ffcb1f', '#ffffff'], 10);
              s.v.multiplyScalar(-0.4);
            }
            s.state = 1;
            s.hit.length = 0;
            if (h?.pl) {
              s.hit.push(h.pl.id);
            }
            s.far = s.t;
          }
          // whoever was hit on the way out is fair game again once it has turned
          if (s.state && s.hit.length && s.t - s.far > 0.12 && !s.again) {
            s.again = 1;
            s.hit.length = 0;
          }
          if ((s.tick -= dt) < 0) {
            s.tick = 0.09;
            k.sound('cleaver_whup', s.p, { vol: 0.7 });
            k.smoke(s.g.position, { s: 0.09, op: 0.35, life: 0.2 });
          }
        },
        draw(s) {
          s.g.rotation.set(0, Math.atan2(s.d.x, s.d.z), 0);
          s.g.rotateX(s.t * 26);
        },
        end(s) {
          const o = caught(s);
          if (o) {
            say(o, 'cleaver_catch', o.p);
            if (o.id === k.G.me && o.w == 'cleaver') {
              feel(o, null, 0.12);
            }
          }
        },
      },
    },
    look: {
      s: 0.35,
      p: [0.45, -0.41, -0.84],
      m: [0, 1.4],
      fl: 0,
      one: 1,
      pose(v) {
        bitten(v);
        if (away('cleaver', k.G.me)) {
          v.size = 0.001;
        }
        if (v.charge > 0) {
          const c = ease(v.charge * 2.2);
          inHand(v, mix(CHEF, WOUND, c));
          v.o.rz += 0.05 * sin(v.t * 21) * c;
          v.o.y += 0.01 * sin(v.t * 47) * v.charge;
        } else {
          inHand(v, pose(hurled ? CAST : CHOP, v.act));
        }
      },
      draw(v, d) {
        v.o.y -= d * 0.6;
        v.o.rx -= d * 1.4;
        v.o.rz += d * 0.8;
      },
      // hello. A polite nod
      inspect(v, q, e) {
        v.o.x -= 0.25 * e;
        v.o.y += 0.08 * e;
        v.o.ry += (1.35 + 0.12 * sin(q * 9)) * e;
        v.o.rx += (0.6 + 0.35 * (bump(q, 0.35, 0.48) + bump(q, 0.5, 0.63))) * e;
      },
    },
    hold: { p: [-0.36, 0.98, 0.34], s: 0.84, k: 0.1, one: 1, act: others(() => CHOP) },
    move(b, m) {
      sway(b.links, m, 0, -0.14, -0.63, 1.2);
      // not in the hand while it flies
      const g = b.links.parent;
      if (!m.first) {
        g.visible = !away('cleaver', holder(b, m));
      }
    },
    sound({ take }) {
      take(
        'cleaver',
        0.4,
        (p) => {
          p.say('ua', [170, 340, 210], 0.2, 1, { rough: 0.5, breath: 0.3, size: 0.8 });
          p.air(420, 0.34, 0.6, { at: 0.7, q: 1, turns: 3 });
          p.struck('steel', 1500, 0.35, { dl: 0.3, d: 0.2 });
          p.struck('tin', 300, 0.7, { dl: 0.16, d: 1.2 });
        },
        1,
        { takes: 4, wild: 0.06 },
      );
    },
    sounds: {
      charge({ take }) {
        take(
          'cleaver charge',
          0.5,
          (p) => {
            p.struck('steel', 760, 0.8, { rub: 0.22, d: 0.6 });
            p.tone('triangle', 120, 210, 0.4, 0.3, { a: 0.2 });
          },
          0.5,
        );
      },
      // the board, a stick of celery and the steel
      flesh({ take }) {
        take(
          'cleaver flesh',
          0.6,
          (p) => {
            p.struck('log', 190, 1.1, { d: 1.2 });
            p.noise('bandpass', 2100, 800, 0.1, 1, { grain: 1500, q: 0.8 });
            p.struck('steel', 620, 0.5, { d: 0.25, hard: 2 });
            p.drops('wood', 620, 4, 0.6, { dl: 0.12, gap: 0.07 });
          },
          1.5,
        );
      },
      wall({ take }) {
        take(
          'cleaver wall',
          0.7,
          (p) => {
            p.struck('stone', 420, 1);
            p.struck('steel', 1300, 0.5, { d: 0.1 });
            p.tone('sine', 150, 480, 0.5, 1, { a: 0.02, stay: 0.4, flut: [16, 0.95], fm: [0.5, 0.6] });
          },
          1.3,
        );
      },
      whup({ take }) {
        take('cleaver whup', 0.12, (p) => p.air(620, 0.11, 1, { at: 0.5, q: 1.6 }), 0.7, { takes: 4, wild: 0.08 });
      },
      catch({ take }) {
        take(
          'cleaver catch',
          0.4,
          (p) => {
            p.struck('flesh', 250, 1, { hard: 2 });
            p.noise('bandpass', 1500, 800, 0.03, 0.9);
            p.tone('triangle', 620, 1240, 0.07, 0.5, { dl: 0.08 });
            p.struck('steel', 1860, 0.5, { dl: 0.14, d: 0.25 });
          },
          0.9,
        );
      },
    },
    limits: { loud: 0.5, lim: [0.1, 4], prio: 1.6, extra: 1.2, feel: 'blade' },
    duel: 2,
    puff: { c: '#ffffff', d: '#ff8fb4', v: 10, n: 5, s: 0.22, life: 0.32, wide: 5, cd: 0.5 },
  },

  // it only wants to get close to you
  chainsaw: {
    cd: 0.1,
    batch: 1,
    spin: 0.28,
    kick: 0.5,
    shake: 0.035,
    punch: 0,
    range: 4,
    reach: 13,
    hit: 10,
    melee: 1,
    stand: 'minigun',
    fire(p, o, d, s, mine) {
      if (mine) {
        const q = k.prey(o, p.id, 10, d),
          far = q && q.p.distanceTo(p.p);
        // it pulls, you come along
        if (q && far > 2.1 && Math.hypot(p.v.x, p.v.z) < 11) {
          k.shove(p, k.V(q.p.x - p.p.x, 0, q.p.z - p.p.z).setLength(p.ground ? 2.2 : 0.8));
        }
      }
      cut(p, mine, {
        dmg: 10,
        reach: 3.5,
        wide: 0.62,
        lag: 0,
        f(q, c) {
          c.y = max(c.y, 0) + 0.15;
          k.hurt(q, 10, p.id, 'chainsaw', c.normalize(), { knock: 1.4 });
        },
      });
      const at = k.muzzle(p, k.V());
      k.smoke(
        k
          .V(-0.5 * cos(p.yaw), 0, 0.5 * sin(p.yaw))
          .add(at)
          .addScaledVector(d, -0.9),
        { v: k.V(k.rr(-1, 1), 2, k.rr(-1, 1)), s: 0.13, c: '#d9d4e8', c2: '#8f8aa6', op: 0.5, life: 0.5 },
      );
      land(p, 0, 3.5, 0.62, (at, who) => {
        say(p, who ? 'chainsaw_flesh' : 'chainsaw_wall', at);
        feel(p, who, 0.1);
        const v = k.V(cos(p.yaw), 0, -sin(p.yaw));
        for (let i = 0; i < 4; i++) {
          k.spark(at, {
            v: k.V(k.rr(-3, 3), k.rr(3, 11), k.rr(-3, 3)).addScaledVector(v, k.rr(-5, 5)).addScaledVector(d, -4),
            s: 1.2,
            line: 1,
            c: i % 2 ? '#ffcb1f' : '#ffffff',
            life: k.rr(0.15, 0.3),
          });
        }
        // shavings on a wall, and out of a monke comes its stuffing
        bits(at, 3, who ? ['#ffffff', '#ee2f78', '#ffe9f2'] : ['#e9b84c', '#c9813a', '#ffe0a0'], 0.11, 4, 8);
      });
    },
    look: {
      s: 0.36,
      p: [0.42, -0.47, -0.8],
      m: [0.05, 1.7],
      fl: 0,
      pose(v) {
        const r = (v.saw = (v.saw || 0) + ((v.fire ? 1 : 0) - (v.saw || 0)) * (1 - exp(-10 * v.dt))),
          t = v.t,
          idle = 0.25 + 0.75 * r;
        v.o.rx += 0.02 + 0.06 * r;
        v.o.ry += 0.5 - 0.06 * r;
        v.o.rz += 0.42 - 0.12 * r;
        v.o.z -= 0.03 * r;
        v.o.x -= 0.03 * r;
        v.o.y += 0.02 * r;
        v.lh.x -= 0.3;
        v.lh.y -= 0.3;
        v.lh.z += 0.12; // the left hand low, or it hides the bar
        v.o.x += sin(t * 131) * 0.0055 * idle;
        v.o.y += sin(t * 113) * 0.007 * idle;
        v.o.rz += sin(t * 97) * 0.014 * idle;
        v.o.rx += sin(t * 9) * 0.035 * r;
        v.o.ry += sin(t * 6.3) * 0.06 * r;
        // putt, putt
        if (t - purr > 0.27 || t < purr) {
          purr = t;
          if (!v.fire && r < 0.3) {
            k.sound('chainsaw_idle', null, { own: 1, vol: 0.3 });
            v.o.y += 0.012;
          }
        }
      },
      draw(v, d) {
        v.o.y -= d * 0.8;
        v.o.rx -= d * 0.7;
        if (d > 0.97) {
          k.sound('chainsaw_rev', null, { own: 1, vol: 0.6 });
        }
      },
      // pull the cord twice, then listen to it
      inspect(v, q, e) {
        const c = bump(q, 0.18, 0.34) + bump(q, 0.38, 0.54);
        v.o.x -= 0.22 * e;
        v.o.y += 0.1 * e;
        v.o.ry += 0.8 * e;
        v.o.rx -= 0.25 * e;
        v.o.rz -= 0.1 * c;
        v.lh.x -= 0.25 * e + 0.2 * c;
        v.lh.y -= 0.2 * e - 0.18 * c;
        v.lh.z += 0.2 * c;
        if (q > 0.52 && !(v.yank > 0.52)) {
          k.sound('chainsaw_rev', null, { own: 1, vol: 0.8 });
        }
        v.yank = q;
      },
    },
    hold: {
      p: [-0.36, 0.86, 0.3],
      s: 0.8,
      k: 0.2,
      act(t, out) {
        if (t > 0.3) {
          return;
        }
        const f = k.G.time * 60;
        out.z = 0.14;
        out.y = 0.02 * sin(f);
        out.x = 0.015 * sin(f * 1.3);
        out.rx = 0.07 * sin(f * 0.16);
        out.ry = 0.12 * sin(f * 0.11);
      },
    },
    move(b, m) {
      b.rev =
        (b.rev || 0) + ((m.fire || (m.inspect > 0.52 && m.inspect < 0.8) ? 1 : 0) - (b.rev || 0)) * min(1, m.dt * 9);
      // the teeth go one place further and jump back: it looks like a chain that never ends
      b.q = ((b.q || 0) + m.dt * (3 + 26 * b.rev)) % 1;
      b.top.position.z = b.q * PITCH;
      b.low.position.z = -b.q * PITCH;
      hinge(b.nose, 'x', (b.q * PI) / 4, 0, 0.04, 1.66);
      const w = 0.05 + 0.2 * b.rev;
      hinge(b.leaf, 'z', w * sin(m.t * 37) + 0.08 * sin(m.t * 2), 0, 0.46, -0.02);
      b.leaf.rotation.x = -0.35 * b.rev + w * sin(m.t * 29);
      if (!m.fire && (b.puff = (b.puff || 0) - m.dt) < 0) {
        b.puff = 0.5;
        k.smoke(b.leaf.getWorldPosition(k.V()), {
          v: k.V(0, 0.7, 0),
          s: m.first ? 0.03 : 0.1,
          c: '#d9d4e8',
          c2: '#8f8aa6',
          op: 0.4,
          life: 0.6,
        });
      }
    },
    sound({ take, whirr, streak }) {
      whirr({
        f: 290,
        v: 0.075,
        parts: [
          ['sawtooth', 1, 1],
          ['square', 0.5, 0.9],
          ['sawtooth', 3.02, 0.6],
          ['noise', 9, 0.25, 3],
        ],
        lp: 5200,
        hold: 0.26,
        down: 0.5,
        up: 0.05,
      });
      take(
        'chainsaw',
        0.11,
        (p) => {
          p.tone('sawtooth', 760, 380, 0.06, 1, { fm: [0.5, 0.5], a: 0.002, lp: 2600 });
          p.struck('tin', 1050, 0.7, { d: 0.4 });
          p.noise('bandpass', 1500, 2300, 0.03, 0.5, { grain: 3000, q: 2 });
        },
        streak(0.2) % 2 ? 0.6 : 1.9,
        { takes: 5, wild: 0.06 },
      );
    },
    sounds: {
      idle({ take }) {
        take(
          'chainsaw idle',
          0.14,
          (p) => {
            p.struck('log', 105, 1);
            p.noise('lowpass', 420, 180, 0.05, 0.8);
            p.struck('tin', 480, 0.25);
          },
          0.7,
          { takes: 5, wild: 0.07 },
        );
      },
      rev({ take }) {
        take(
          'chainsaw rev',
          0.8,
          (p) => {
            p.tone('sawtooth', 70, 210, 0.6, 0.7, { fm: [0.5, 0.7, 0.4], sw: 0.25, stay: 0.4, lp: 2200 });
            p.noise('bandpass', 1100, 2300, 0.55, 0.5, { grain: 3000, a: 0.1, stay: 0.3 });
            p.struck('log', 110, 0.8);
          },
          1.4,
        );
      },
      flesh({ take }) {
        take(
          'chainsaw flesh',
          0.18,
          (p) => {
            p.tone('square', 98, 84, 0.16, 1, { flut: [36, 1], lp: 900, stay: 0.6 });
            p.noise('bandpass', 560, 420, 0.14, 0.8, { q: 3, flut: [36, 1], stay: 0.5 });
          },
          1,
          { takes: 5, wild: 0.1 },
          1.7,
        );
      },
      wall({ take }) {
        take(
          'chainsaw wall',
          0.18,
          (p) => {
            p.tone('sawtooth', 1250, 1500, 0.15, 1, { fm: [1.41, 0.5], stay: 0.5, flut: [50, 0.8] });
            p.noise('highpass', 5200, 7200, 0.15, 0.7, { grain: 2200, stay: 0.3 });
            p.struck('log', 280, 0.8, { rub: 0.12 });
          },
          0.8,
          { takes: 5, wild: 0.08 },
          0.4,
        );
      },
    },
    limits: { loud: 0.36, lim: [0.07, 4], prio: 1.4, extra: 4.5, feel: 'blade' },
    duel: 2,
    puff: { c: '#d9d4e8', d: '#8f8aa6', v: 6, n: 2, s: 0.18, life: 0.4, wide: 2, star: 0 },
  },

  // spin it up, let it go, and mind it on the way back
  buzzsaw: {
    cd: 0.5,
    charge: { full: 0.65, keep: 0.6 },
    kick: 10,
    shake: 0.12,
    punch: 0.2,
    range: 18,
    speed: 34,
    hit: 54,
    total: 84,
    stand: 'minigun',
    fire(p, o, d, s, mine, x) {
      x = k.clamp(+x || 0.15, 0.15, 1);
      const q = k.toss('buzzsaw', p, o, d, s, mine);
      q.x = x;
      q.v.copy(d).multiplyScalar(20 + 17 * x);
      stars(k.muzzle(p, k.V()), 6, ['#ffcb1f', '#ffffff'], 9);
      fog(k.muzzle(p, k.V()), 3, '#ffffff', '#9a90ae', 0.16, 2);
      if (mine) {
        k.kickBack(p, d, 3);
      }
    },
    shots: {
      buzzsaw: {
        look: ['buzzsaw.blade', 'slice', 0.95],
        cap: 12,
        size: 0.55,
        start(s) {
          s.r = 0.34;
          s.life = 2.5;
          s.x = 0.15;
          s.down = 0;
          s.v.copy(s.d).multiplyScalar(30);
          s.at = k.V().copy(s.d);
        },
        step(s, dt) {
          const o = k.owner(s);
          if (!o?.alive || s.t > s.life) {
            return k.drop(s);
          }
          wait(s, o);
          if (s.state && home(s, dt)) {
            s.got = 1;
            return k.drop(s);
          }
          if (!s.state) {
            s.v.y -= 15 * k.G.grav * dt;
          }
          const h = k.sweep(s, dt, { ghost: !!s.state });
          if (h?.pl || h?.veh) {
            k.strike(s, h, s.state ? 24 : 24 + 30 * s.x, s.state ? 4 : 6 + 8 * s.x);
            s.hit.push(h.veh || h.pl.id);
            say(o, 'buzzsaw_flesh', s.p);
            stars(s.p, 11, ['#ff2f63', '#ffffff', '#ffcb1f'], 12);
            bits(s.p, 4, ['#ffffff', '#ff8fb4'], 0.1, 4, 7);
          } else if (h?.wall) {
            const n = h.wall.n,
              flat = n.y > 0.6;
            // along floors it rolls, off walls it bounces
            k.bounce(s, n, flat ? 0 : 0.95, 1);
            if (flat) {
              s.v.y = max(s.v.y, 0.4);
            }
            if (!flat || s.t > s.down) {
              s.n += !flat;
              say(o, 'buzzsaw_wall', s.p, { pitch: 1 + 0.09 * s.n, vol: flat ? 0.5 : 1 });
              stars(s.p, 8, ['#ffcb1f', '#ffffff'], 11);
              if (!flat) {
                k.G.fx?.ring?.(s.p, 1.3, 0.18, '#ffcb1f', 0);
              }
            }
            s.down = s.t + 0.25;
            if (flat) {
              k.spark(s.p, {
                v: k.V(k.rr(-2, 2), k.rr(2, 6), k.rr(-2, 2)).addScaledVector(s.v, -0.25),
                s: 1,
                line: 1,
                c: '#ffcb1f',
                life: 0.2,
              });
            }
          }
          if (!s.state && (s.t > 0.45 + 0.4 * s.x || s.n > 4)) {
            s.state = 1;
            s.hit.length = 0;
          }
          if ((s.tick -= dt) < 0) {
            s.tick = 0.12;
            k.sound('buzzsaw_fly', s.p, { vol: 0.55, pitch: s.state ? 1.25 : 1 });
          }
          if (Math.hypot(s.v.x, s.v.z) > 2) {
            s.at.set(s.v.x, 0, s.v.z);
          }
        },
        draw(s) {
          s.g.rotation.set(0, Math.atan2(s.at.x, s.at.z), 0);
          s.g.rotateX(s.t * 38);
        },
        shot(s) {
          k.sound('buzzsaw_wall', s.p);
          stars(s.p, 10, ['#ffcb1f', '#ffffff'], 12);
          k.drop(s);
        },
        end(s) {
          const o = caught(s);
          if (o) {
            say(o, 'buzzsaw_back', o.p);
            if (o.id === k.G.me && o.w == 'buzzsaw') {
              feel(o, null, 0.14);
            }
          }
        },
      },
    },
    look: {
      s: 0.33,
      p: [0.45, -0.42, -0.84],
      m: [0, 1.5],
      fl: 0,
      pose(v) {
        const c = v.charge || 0;
        v.o.ry += 0.42;
        v.o.rz += 0.55;
        v.o.rx += 0.1;
        v.o.y += 0.05;
        v.o.z += 0.1 * c;
        v.o.rx -= 0.06 * c;
        v.o.x += sin(v.t * 117) * 0.009 * c;
        v.o.y += sin(v.t * 101) * 0.009 * c;
        v.o.rz += 0.08 * c + sin(v.t * 83) * 0.02 * c;
        v.o.rx -= 0.35 * bump(v.act, 0, 0.3);
        v.o.z += 0.08 * bump(v.act, 0, 0.25);
      },
      inspect(v, q, e) {
        v.o.x -= 0.2 * e;
        v.o.y += 0.1 * e;
        v.o.ry += (1 + 0.2 * sin(q * 8)) * e;
        v.o.rx -= 0.1 * e;
        v.o.rz += 0.15 * sin(q * 15) * e;
      },
    },
    hold: { p: [-0.38, 0.98, 0.24], s: 0.76, k: 1.4 },
    move(b, m) {
      const out = away('buzzsaw', holder(b, m));
      let v;
      if (m.charge) {
        v = 8 + 50 * m.charge;
      } else if (m.inspect) {
        v = 16;
      } else {
        v = 1.2;
      }
      b.rev = (b.rev || 0) + (v - (b.rev || 0)) * min(1, m.dt * (v > (b.rev || 0) ? 12 : 2.5));
      b.q = (b.q || 0) + b.rev * m.dt;
      // a new one grows when it was lost, the old one only has to click in
      b.g = out ? 0 : min(1, (b.g ?? 1) + m.dt * 7);
      const s = max(0.001, ease(b.g) * (1 + 0.25 * bump(b.g, 0.5, 1)));
      b.blade.rotation.set(b.q, 0, 0);
      b.blade.scale.setScalar(s);
      b.blade.position.set(0, 0, 1.2).sub(k.V(0, 0, 1.2 * s).applyEuler(b.blade.rotation));
    },
    sound({ take, dip }) {
      take('buzzsaw', 0.7, (p) => {
        p.part('clack', 0.8);
        p.spring(300, 0.16, 0.8, { gap: 0.04 });
        p.tone('sawtooth', 3400, 1250, 0.55, 0.8, {
          dl: 0.08,
          fm: [1.41, 0.6, 0.2],
          a: 0.03,
          stay: 0.3,
          flut: [27, 0.85],
        });
        p.struck('steel', 2900, 0.5, { dl: 0.08, d: 0.5 });
      });
      dip(0.6, 0.25);
    },
    sounds: {
      charge({ take }) {
        take(
          'buzzsaw charge',
          1,
          (p) => {
            p.tone('sawtooth', 130, 1050, 0.8, 0.7, { sw: 0.6, a: 0.08, stay: 0.75, fm: [0.5, 0.35], lp: 3800 });
            p.noise('bandpass', 900, 5200, 0.8, 0.5, { a: 0.25, stay: 0.6, grain: 6000 });
            p.part('click', 0.6);
          },
          0.55,
          { takes: 2 },
          0.22,
        );
      },
      fly({ take }) {
        take(
          'buzzsaw fly',
          0.16,
          (p) => {
            p.tone('sawtooth', 980, 940, 0.14, 0.5, { a: 0.04, fm: [1.5, 0.3], flut: [38, 0.7] });
            p.air(3000, 0.15, 0.7, { edge: 0.6 });
          },
          0.4,
          { takes: 4, wild: 0.04 },
        );
      },
      flesh({ take }) {
        take(
          'buzzsaw flesh',
          0.4,
          (p) => {
            p.tone('sawtooth', 2400, 260, 0.3, 1, { fm: [2.7, 0.6, 0.2], a: 0.002, flut: [48, 0.6] });
            p.struck('rubber', 200, 1, { d: 1.4 });
            p.struck('rubber', 300, 0.7, { dl: 0.13 });
          },
          1,
        );
      },
      wall({ take }) {
        take(
          'buzzsaw wall',
          0.6,
          (p) => {
            p.struck('steel', 1120, 0.6, { d: 0.3, hard: 2 });
            p.tone('sine', 380, 2300, 0.34, 1, { dl: 0.01, vib: [30, 90] });
            p.noise('highpass', 5000, 6800, 0.1, 0.6, { grain: 1500 });
          },
          0.9,
          { takes: 4 },
          0.58,
        );
      },
      back({ take }) {
        take(
          'buzzsaw back',
          0.45,
          (p) => {
            p.tone('sawtooth', 1500, 240, 0.2, 0.7, { fm: [0.5, 0.4], a: 0.05 });
            p.part('clack', 1, { size: 1.3, dl: 0.17 });
            p.struck('tin', 700, 0.7, { dl: 0.17, d: 1.5 });
          },
          0.8,
        );
      },
    },
    limits: { loud: 0.36, lim: [0.1, 4], prio: 2, reach: 20, extra: 1.45, feel: 'blade' },
    duel: 1,
    bot: { min: 3 },
    puff: { c: '#ffcb1f', d: '#ffffff', v: 20, n: 5, s: 0.16, life: 0.3, wide: 4, cd: 0.8 },
  },

  // there and back again, and it hums while it works
  handsaw: {
    cd: 0.42,
    burst: [2, 0.16],
    kick: 2,
    shake: 0,
    punch: 0,
    range: 4,
    reach: 12,
    hit: 20,
    melee: 1,
    stand: 'plunger',
    fire(p, o, d, s, mine) {
      const m = SAWS.step(p),
        there = m.dir > 0;
      sweep(p, o, d, s, mine, 0.02, there ? 0.12 : -0.12, m.dir);
      k.swing(p, mine, { dmg: 20, knock: there ? 2 : 11, up: there ? 0.05 : 0.35, reach: 3.6, wide: 0.45, lag: 0.07 });
      land(p, 0.07, 3.6, 0.45, (at, who) => {
        say(p, who ? 'handsaw_flesh' : 'handsaw_wall', at, { pitch: there ? 1.12 : 0.9 });
        feel(p, who, there ? 0.12 : 0.24);
        bite(p, 0.03);
        stars(at, there ? 4 : 8, TONES, 9);
        fog(at, 2, '#ffe9c0', '#d9a45c', 0.16, 2);
        bits(at, there ? 3 : 6, who ? TONES : ['#e9b84c', '#c9813a', '#ffe0a0'], 0.09, 4, 7);
        if (!there) {
          k.G.fx?.ring?.(at, 1.7, 0.22, k.pick(TONES), 0);
        }
      });
    },
    shots: { handsaw_arc: streak('#ffb31f', 2.5) },
    look: {
      s: 0.36,
      p: [0.44, -0.41, -0.84],
      m: [0, 1.9],
      fl: 0,
      one: 1,
      pose(v) {
        bitten(v);
        SAWS.pose(v);
      },
      draw(v, d) {
        v.o.y -= d * 0.5;
        v.o.rx += d * 0.9;
        v.o.rz -= d * 1;
      },
      // held up like a fiddle, and bent until it sings
      inspect(v, q, e) {
        v.o.x -= 0.24 * e;
        v.o.y += 0.12 * e;
        v.o.ry += 0.95 * e;
        v.o.rx -= (0.35 + 0.12 * sin(q * 13)) * e;
        v.o.rz += 0.25 * sin(q * 9) * e;
        if (q > 0.12 && !(v.sung > 0.12)) {
          k.sound('handsaw_sing', null, { own: 1, vol: 0.4 });
        }
        v.sung = q;
      },
    },
    hold: { p: [-0.36, 0.98, 0.34], s: 0.82, k: 0.1, one: 1, act: SAWS.act },
    move(b, m) {
      const a = m.act,
        w = exp(-a * 3.2),
        i = m.inspect || 0,
        e = bump(i, 0.05, 0.95);
      // it lags behind the hand, then whips, then shivers for a while
      bend(
        b,
        (n) =>
          0.016 * sin(m.t * 2.6 - n * 0.7) +
          0.17 * w * sin(a * 31 - n * 0.9) +
          e * (0.17 * sin(i * 11) + 0.035 * sin(m.t * 42 - n)),
      );
    },
    sound({ take, streak }) {
      const n = streak(0.7) % 2;
      take(n ? 'handsaw b' : 'handsaw a', 0.6, (p) => {
        p.noise('bandpass', n ? 1900 : 1200, n ? 1100 : 2000, 0.12, 1, { q: 1.3, flut: [n ? 62 : 74, 0.95], a: 0.01 });
        p.struck('tin', n ? 300 : 360, 0.4, { rub: 0.08 });
        p.tone('sine', n ? 700 : 440, n ? 466 : 660, 0.5, 0.42, { dl: 0.05, a: 0.05, sw: 0.16, vib: [7.5, 24] });
      });
    },
    sounds: {
      flesh({ take }) {
        take(
          'handsaw flesh',
          0.6,
          (p) => {
            p.struck('wood', 420, 1);
            p.struck('flesh', 180, 1);
            p.tone('sine', 880, 330, 0.5, 1, { dl: 0.01, vib: [11, 120], stay: 0.2 });
            p.tone('sine', 1760, 660, 0.3, 0.3, { dl: 0.01, vib: [11, 240] });
          },
          0.4,
          { takes: 4 },
          0.3,
        );
      },
      wall({ take }) {
        take(
          'handsaw wall',
          0.45,
          (p) => {
            for (const t of [0, 0.11, 0.2]) {
              p.noise('bandpass', 1700, 3600, 0.09, 1, { dl: t, q: 2, a: 0.03, flut: [90, 0.9] });
            }
            p.struck('log', 340, 0.7);
          },
          1.6,
        );
      },
      // not bad for a saw
      sing({ take }) {
        take(
          'handsaw sing',
          2,
          (p) => {
            [
              [523, 587],
              [659, 784],
              [784, 740],
              [587, 523],
            ].forEach(([a, b], i) =>
              p.tone('sine', a, b, [0.5, 0.5, 0.42, 0.75][i], 0.6, {
                dl: i * 0.4,
                a: 0.08,
                sw: 0.2,
                stay: 0.3,
                vib: [6.5, 13],
              }),
            );
            p.room('room', 0.25);
          },
          0.5,
          { takes: 1 },
          0.2,
        );
      },
    },
    limits: { loud: 0.21, lim: [0.08, 4], prio: 1.5, extra: 2.2, feel: 'blade' },
    duel: 2,
    puff: { c: '#ffb31f', d: '#35c46a', v: 11, n: 4, s: 0.2, life: 0.3, wide: 5, cd: 0.29 },
  },

  // come in, we are open
  scythe: {
    cd: 0.95,
    kick: 4,
    shake: 0,
    punch: 0,
    range: 6.8,
    reach: 16,
    hit: 46,
    melee: 1,
    stand: 'plunger',
    fire(p, o, d, s, mine) {
      sweep(p, o, d, s, mine, 0.2, -0.08, 1);
      cut(p, mine, {
        dmg: 46,
        reach: 6.4,
        wide: 0.4,
        lag: 0.28,
        f(q, c, l) {
          // the further away, the harder the tug
          k.hurt(q, 46, p.id, 'scythe', k.V(-c.x, 0, -c.z).normalize().setY(0.34).normalize(), {
            knock: k.clamp(l * 3.1 - 3, 3, 19),
          });
        },
      });
      land(p, 0.28, 6.4, 0.4, (at, who) => {
        say(p, who ? 'scythe_flesh' : 'scythe_wall', at);
        feel(p, who, 0.42);
        bite(p, who ? 0.08 : 0.05);
        stars(at, 13, HAY, 13);
        k.G.fx?.ring?.(at, 2.4, 0.28, '#b9a2ff', 0);
        bits(at, 10, ['#f0c658', '#e9b84c', '#fff0b0'], 0.1, 4, 8);
        // a line of straw shows which way it goes
        if (who) {
          const v = k.eyeOf(p, k.V()).sub(at).setLength(13);
          for (let i = 0; i < 6; i++) {
            k.spark(at, {
              v: k.V(k.rr(-2, 2), k.rr(0, 3), k.rr(-2, 2)).add(v),
              s: 1.3,
              line: 1.5,
              c: HAY[i % 3],
              life: 0.3,
              g: 2,
            });
          }
        }
      });
    },
    shots: { scythe_arc: streak('#b9a2ff', 5.6) },
    look: {
      s: 0.31,
      p: [0.4, -0.46, -0.9],
      m: [0.1, 1.8],
      fl: 0,
      pose(v) {
        bitten(v);
        inHand(v, pose(REAP, v.act));
      },
      draw(v, d) {
        v.o.y -= d * 0.7;
        v.o.rx -= d * 1;
        v.o.rz -= d * 2.6;
      },
      // lean on it and say hello to the lantern
      inspect(v, q, e) {
        v.o.x -= 0.12 * e;
        v.o.rx -= 0.55 * e;
        v.o.y -= 0.05 * e;
        v.o.ry += 0.5 * e;
        v.o.rz += (1 + 1.1 * sin(q * 7)) * e;
      },
    },
    hold: { p: [-0.28, 1, 0.36], s: 0.86, k: 0.1, act: others(() => REAP) },
    move(b, m) {
      sway(b.lamp, m, 0, -0.08, 1.66, 0.8);
    },
    sound({ take }) {
      take(
        'scythe',
        0.9,
        (p) => {
          p.say('uouu', [330, 560, 420, 250], 0.7, 1, { breath: 0.35, size: 1.1 });
          p.say('uouu', [392, 660, 500, 290], 0.6, 0.5, { dl: 0.1, breath: 0.5, size: 1.2 });
          p.struck('bell', 1900, 0.35, { dl: 0.03, d: 0.15 });
          p.air(3600, 0.14, 0.5, { dl: 0.24, at: 0.8, edge: 0.7 });
        },
        1,
        { takes: 3, wild: 0.05 },
      );
    },
    sounds: {
      // the bell for dinner
      flesh({ take, dip }) {
        take(
          'scythe flesh',
          1.2,
          (p) => {
            p.struck('bell', 262, 1, { d: 0.45 });
            p.drop(56, 0.9, 0.3);
            p.struck('log', 240, 0.6);
            p.air(1700, 0.3, 0.7, { dl: 0.06, at: 0.85 });
          },
          1.1,
        );
        dip(0.5, 0.3);
      },
      wall({ take }) {
        take('scythe wall', 0.9, (p) => {
          p.struck('tin', 180, 0.8, { d: 1.5 });
          p.struck('stone', 420, 0.9);
          p.drops('steel', 1300, 6, 0.8, { dl: 0.12, gap: 0.12, d: 0.12 });
        });
      },
    },
    limits: { loud: 0.2, lim: [0.12, 3], prio: 2, reach: 20, extra: 2.4, feel: 'blade' },
    duel: 2,
    puff: { c: '#b9a2ff', d: '#f0c658', v: 12, n: 8, s: 0.24, life: 0.45, wide: 7, cd: 0.95 },
  },
};
