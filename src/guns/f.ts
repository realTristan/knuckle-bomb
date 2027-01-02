// Pack f: hammers, sticks and things that were not meant for this. What every field means is in README.md
// Loaded by guns/index.ts into MORE. The triggers call fire() on every screen (mine = this page simulates the shooter),
// the view model and other players' hands use look, hold and move, the audio uses sound and sounds.
// Careful: damage, pushes and status only where mine is true; chance only from k.rng(seed), or screens disagree. State of a
// pack that outlives a shot has to be dropped in its clear() (new round, new match). A new weapon also needs its line in
// the .names.ts, its models and, for its numbers, an honest hit (the network guard refuses more).
import { kit as k } from './kit.ts';
import { bump, ease, ramp, hinge, grow } from './kit.ts';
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
const { sin, cos, exp, abs, PI, min, max } = Math;

// one move of a chain: the streak, the harm, and f(where, who or null) when it lands. cool = a longer breath after it
const blow = (p, o, d, s, mine, m, reach, wide, f) => {
  sweep(p, o, d, s, mine, max(0, m.lag - 0.07), m.tilt, m.dir);
  k.swing(p, mine, { dmg: m.dmg, knock: m.knock, up: m.up, reach, wide, lag: m.lag });
  land(p, m.lag, reach, wide, (at, who) => {
    feel(p, who, m.feel);
    if (p.w !== 'nunchucks') {
      bite(p, m.feel * 0.18);
    }
    f(at, who);
  });
  breath(p, mine, m.cool);
};
const breath = (p, mine, t) => {
  if (mine && t) {
    const q = k.state(p);
    q.cool = max(q.cool, t);
  }
};
// the weight of a heavy one pulls the view along, hit or not
const heave = (p, t, n) => {
  if (p.id === k.G.me) {
    k.after(p, t, () => k.G.fx?.punch?.(n));
  }
};
// what hits something hangs there for a moment before it goes on
const heavy = (c) => (v) => {
  bitten(v);
  c.pose(v);
};
const ring = (at, r, t, c, flat = 0) => k.G.fx?.ring?.(at, r, t, c, flat);
const flash = (at, s, c2 = '#ffb01f') => k.puff(at, { s, c: '#ffffff', c2, life: 0.14, heat: 1.3 });

// ---------- clawhammer: tap, tap, bonk
const CLAW = [0, 0.02, 0, -0.95, 0.15, 0.1],
  TAPS = chain([
    {
      rows: [
        [0, ...CLAW],
        [0.05, 0.14, 0.16, 0.08, -1.55, -0.55, 0.35],
        [0.1, -0.2, 0.05, -0.22, -0.05, 0.35, 0.6],
        [0.15, -0.19, 0.09, -0.14, -0.35, 0.36, 0.55],
        [0.42, ...CLAW],
      ],
      lag: 0.08,
      dmg: 15,
      knock: 4,
      up: 0.2,
      tilt: 0.8,
      dir: -1,
      feel: 0.12,
    },
    {
      rows: [
        [0, ...CLAW],
        [0.05, -0.36, 0.16, 0.06, -1.5, 0.75, -0.4],
        [0.1, -0.06, 0.04, -0.22, -0.05, -0.15, -0.65],
        [0.15, -0.05, 0.08, -0.14, -0.35, -0.18, -0.55],
        [0.42, ...CLAW],
      ],
      lag: 0.08,
      dmg: 15,
      knock: 4,
      up: 0.2,
      tilt: -0.8,
      dir: 1,
      feel: 0.12,
    },
    {
      rows: [
        [0, ...CLAW],
        [0.1, -0.12, 0.34, 0.2, -2.5, 0.1, 0],
        [0.15, -0.12, 0.37, 0.23, -2.65, 0.1, 0],
        [0.21, -0.3, 0, -0.36, 0.38, 0.2, 0],
        [0.27, -0.3, 0.07, -0.3, -0.05, 0.2, 0],
        [0.34, -0.3, 0.01, -0.32, 0.28, 0.2, 0],
        [0.72, ...CLAW],
      ],
      lag: 0.19,
      dmg: 34,
      knock: 9,
      up: -0.2,
      tilt: 1.2,
      dir: -1,
      feel: 0.34,
      cool: 0.52,
      big: 1,
    },
  ]);

// ---------- sledge: up, light the rocket, hold on
const SLEDGE = [0, -0.02, 0.04, -1.15, 0.2, 0.35],
  DEMOLISH = [
    [0, ...SLEDGE],
    [0.16, 0.16, 0.2, 0.14, -1.9, -0.55, 0.25],
    [0.3, 0.24, 0.34, 0.26, -2.65, -0.6, 0.15],
    [0.36, 0.2, 0.33, 0.24, -2.5, -0.45, 0.2],
    [0.45, -0.34, 0, -0.44, 0.42, 0.3, 0.15],
    [0.56, -0.4, -0.1, -0.34, 0.78, 0.42, 0.1],
    [0.82, -0.34, -0.08, -0.22, 0.62, 0.36, 0.1],
    [1.25, ...SLEDGE],
  ];

// ---------- crowbar: left, right, and the legs away
const BAR = [0, 0.02, 0, -0.9, 0.18, 0.2],
  PRY = chain([
    {
      rows: [
        [0, ...BAR],
        [0.07, 0.2, 0.1, 0.08, -1.0, -1.0, 0.7],
        [0.14, -0.4, 0.05, -0.2, -0.15, 0.95, 1.3],
        [0.24, -0.48, 0, -0.08, -0.25, 1.35, 1.4],
        [0.55, ...BAR],
      ],
      lag: 0.1,
      dmg: 24,
      knock: 6,
      up: 0.2,
      tilt: 0.3,
      dir: 1,
      feel: 0.2,
    },
    {
      rows: [
        [0, ...BAR],
        [0.07, -0.48, 0.1, 0.06, -0.9, 1.35, -0.7],
        [0.14, 0.08, 0.05, -0.2, -0.15, -0.6, -1.3],
        [0.24, 0.18, 0.01, -0.1, -0.25, -1.0, -1.4],
        [0.55, ...BAR],
      ],
      lag: 0.1,
      dmg: 24,
      knock: 6,
      up: 0.2,
      tilt: -0.3,
      dir: -1,
      feel: 0.2,
    },
    {
      rows: [
        [0, ...BAR],
        [0.09, 0.06, -0.06, 0.12, 0.1, -0.5, 0.9],
        [0.16, -0.2, -0.26, -0.42, 0.55, 0.25, 0.6],
        [0.2, -0.22, -0.24, -0.4, 0.5, 0.28, 0.5],
        [0.29, -0.22, 0.34, 0.18, -1.95, 0.1, 0.15],
        [0.42, -0.18, 0.3, 0.14, -1.7, 0.1, 0.15],
        [0.74, ...BAR],
      ],
      lag: 0.21,
      dmg: 28,
      knock: 23,
      up: 3,
      tilt: 1.3,
      dir: 1,
      feel: 0.3,
      cool: 0.55,
      hook: 1,
    },
  ]);

// ---------- axe: a tap chops, held it flies
const AXE = [0, 0, 0.02, -1, 0.18, 0.2],
  COCK = [0.05, 0.32, 0.26, -2.6, 0.1, 0.05],
  CHOP = [
    [0, ...AXE],
    [0.08, 0.16, 0.28, 0.16, -2.25, -0.4, 0.35],
    [0.15, -0.36, 0.02, -0.32, 0.22, 0.45, 0.6],
    [0.22, -0.42, -0.05, -0.24, 0.42, 0.7, 0.75],
    [0.34, -0.4, -0.05, -0.18, 0.35, 0.7, 0.75],
    [0.62, ...AXE],
  ];
const LET_GO = [
  [0, ...COCK],
  [0.07, -0.08, 0.06, -0.42, 0.1, 0.05, 0],
  [0.2, -0.1, -0.06, -0.3, 0.55, 0.1, 0],
  [0.45, -0.08, 0.1, -0.24, -0.5, 0.05, 0],
  [0.6, -0.07, 0.12, -0.22, -0.6, 0.05, 0],
];
let thrown = false,
  caught = -9;
const inAir = (id) => k.live.some((s) => s.type === 'axe' && s.by === id);

// ---------- nunchucks: four in a row, the loose leg does what it wants
const LEG = [0, 0.02, 0, -0.75, 0.3, 0.45],
  WHIRL = chain(
    [
      {
        rows: [
          [0, ...LEG],
          [0.04, 0.12, 0.12, 0.04, -1.2, -0.7, 0.5],
          [0.09, -0.25, 0.06, -0.18, -0.15, 0.75, -0.3],
          [0.38, ...LEG],
        ],
        lag: 0.07,
        dmg: 11,
        knock: 2,
        up: 0.15,
        tilt: 0.5,
        dir: 1,
        feel: 0.08,
      },
      {
        rows: [
          [0, ...LEG],
          [0.04, -0.3, 0.12, 0.02, -1.1, 0.9, -0.5],
          [0.09, 0.05, 0.08, -0.18, -0.15, -0.5, 0.4],
          [0.38, ...LEG],
        ],
        lag: 0.07,
        dmg: 11,
        knock: 2,
        up: 0.15,
        tilt: -0.5,
        dir: -1,
        feel: 0.08,
      },
      {
        rows: [
          [0, ...LEG],
          [0.04, -0.05, -0.14, 0.05, 0.5, 0.1, 0],
          [0.09, -0.15, 0.24, -0.22, -1.5, 0.1, 0.2],
          [0.38, ...LEG],
        ],
        lag: 0.07,
        dmg: 11,
        knock: 3,
        up: 0.5,
        tilt: 1.2,
        dir: 1,
        feel: 0.08,
      },
      {
        rows: [
          [0, ...LEG],
          [0.06, 0, 0.32, 0.16, -2.4, 0.1, 0],
          [0.12, -0.22, -0.02, -0.36, 0.45, 0.15, 0],
          [0.22, -0.22, -0.04, -0.3, 0.3, 0.15, 0],
          [0.5, ...LEG],
        ],
        lag: 0.1,
        dmg: 19,
        knock: 14,
        up: 0.4,
        tilt: 1.2,
        dir: -1,
        feel: 0.22,
        cool: 0.3,
        last: 1,
      },
    ],
    0.6,
  );
// A chain and a leg that hang, trail and whirl: two pendulums in gun space. When the hand turns, they stay behind
const END = 0.86,
  LINKS = 0.47,
  FROM = END + LINKS;
function dangle(b, m) {
  const V = k.V,
    Q = k.THREE.Quaternion,
    g = b.chain.parent;
  if (!b.a) {
    Object.assign(b, {
      a: V(0, -0.7, 0.7),
      av: V(),
      s: V(0, -0.9, 0.4).normalize(),
      sv: V(),
      q: null,
      was: 9,
      side: 1,
    });
  }
  const now = g.getWorldQuaternion(new Q()),
    inv = now.clone().invert(),
    dt = min(m.dt || 0, 0.05);
  if (b.q) {
    const r = inv.clone().multiply(b.q);
    for (const o of [b.a, b.av, b.s, b.sv]) {
      o.applyQuaternion(r);
    }
  }
  b.q = now;
  if (m.act < b.was) {
    b.side = -b.side;
  }
  b.was = m.act;
  const down = V(0, -1, 0).applyQuaternion(inv),
    whirl = max(m.fire ? 0.75 : 0, 1 - ramp(m.act, 0.16, 0.34), bump(m.inspect || 0, 0.1, 0.9)),
    f = V(),
    swing = (d, v, pull, h) => {
      // round and round the end of the stick in the hand, and a little outwards
      if (whirl) {
        f.set(-d.y, d.x, 0)
          .multiplyScalar(240 * whirl * b.side)
          .addScaledVector(f.clone().set(d.x, d.y, 0.35), 160 * whirl);
      } else {
        f.set(0, 0, 0);
      }
      v.addScaledVector(f, h).addScaledVector(down, 34 * h);
      if (pull) {
        v.addScaledVector(f.copy(pull).sub(d), 150 * h);
      }
      v.addScaledVector(d, -v.dot(d))
        .multiplyScalar(exp(-(whirl ? 1.5 : 3.2) * h))
        .clampLength(0, 34);
      d.addScaledVector(v, h).normalize();
      if (d.z < -0.8) {
        d.z = -0.8;
        d.normalize();
      }
    };
  for (let t = dt; t > 0.0001; t -= 0.008) {
    const h = min(t, 0.008);
    swing(b.a, b.av, null, h);
    swing(b.s, b.sv, b.a, h);
  }
  const Z = V(0, 0, 1);
  b.chain.quaternion.setFromUnitVectors(Z, b.a);
  b.chain.position.set(0, 0, END).addScaledVector(b.a, -END);
  b.leg.quaternion.setFromUnitVectors(Z, b.s);
  b.leg.position.set(0, 0, END).addScaledVector(b.a, LINKS).addScaledVector(b.s, -FROM);
}

// ---------- guitar: three chords and the big finish
const AXEL = [0.02, -0.02, 0.04, -1.05, 0.2, 0.25],
  GIG = chain(
    [
      {
        rows: [
          [0, ...AXEL],
          [0.08, 0.2, 0.1, 0.1, -0.9, -0.95, 0.9],
          [0.16, -0.44, 0.04, -0.22, -0.15, 1.0, 1.3],
          [0.27, -0.52, 0, -0.08, -0.2, 1.4, 1.4],
          [0.55, ...AXEL],
        ],
        lag: 0.13,
        dmg: 26,
        knock: 9,
        up: 0.3,
        tilt: 0.3,
        dir: 1,
        feel: 0.22,
      },
      {
        rows: [
          [0, ...AXEL],
          [0.08, -0.48, 0.1, 0.06, -0.8, 1.35, -0.9],
          [0.16, 0.06, 0.04, -0.22, -0.15, -0.5, -1.3],
          [0.27, 0.17, 0, -0.1, -0.2, -0.9, -1.4],
          [0.55, ...AXEL],
        ],
        lag: 0.13,
        dmg: 26,
        knock: 9,
        up: 0.3,
        tilt: -0.3,
        dir: -1,
        feel: 0.22,
      },
      {
        rows: [
          [0, ...AXEL],
          [0.08, 0.06, -0.22, 0.1, 0.6, -0.3, 2.4],
          [0.16, -0.2, 0.12, -0.28, -1.0, 0.3, 2.8],
          [0.27, -0.22, 0.32, -0.08, -1.95, 0.35, 2.9],
          [0.55, ...AXEL],
        ],
        lag: 0.13,
        dmg: 30,
        knock: 13,
        up: 0.9,
        tilt: 1.2,
        dir: 1,
        feel: 0.26,
      },
      {
        rows: [
          [0, ...AXEL],
          [0.14, -0.05, 0.3, 0.22, -2.5, 0.05, 0],
          [0.27, -0.08, 0.36, 0.27, -2.7, 0, 0],
          [0.36, -0.36, -0.08, -0.38, 0.58, 0.2, 0],
          [0.46, -0.38, -0.03, -0.32, 0.42, 0.22, 0.05],
          [0.68, -0.38, -0.1, -0.3, 0.6, 0.22, 0.05],
          [1, ...AXEL],
        ],
        lag: 0.34,
        dmg: 42,
        knock: 22,
        up: 0.5,
        tilt: 1.2,
        dir: -1,
        feel: 0.5,
        cool: 0.95,
        last: 1,
      },
    ],
    0.95,
  );
const RIFF = [0, 0, 7, 5, 8, 7, 3, -2],
  STAGE = ['#ee2f78', '#ffcb1f', '#4be1ff', '#a35cff'];
const crotchet = (at, n, v = 7) => {
  for (let i = 0; i < n; i++) {
    k.cube(at, {
      v: k.V(k.rr(-v, v), k.rr(3, v + 2), k.rr(-v, v)),
      s: k.rr(0.1, 0.2),
      c: STAGE[i % 4],
      life: k.rr(0.5, 0.9),
      g: 9,
    });
  }
};
function encore(p, mine, m) {
  const c = k.centre(p, k.V()),
    d = k.aimOf(p, k.V()),
    at = k
      .V(-sin(p.yaw), 0, -cos(p.yaw))
      .multiplyScalar(1.6 * p.scale)
      .add(p.p),
    got = [];
  at.y = (k.G.world?.ground?.(at.x, at.z, p.p.y + 1.2) ?? 0) + 0.12;
  if (p.p.y - at.y > 3) {
    at.y = p.p.y + 0.3;
  }
  say(p, 'guitar_smash', at);
  feel(p, null, m.feel);
  STAGE.forEach((q, i) => ring(at, 2.6 + i * 1.3, 0.24 + i * 0.09, q, 1));
  ring(c, 4.4, 0.3, '#ffffff');
  crotchet(at, 14, 8);
  flash(at, 0.8, '#ee2f78');
  fog(at, 7, '#fff0f7', '#a35cff', 0.35, 6);
  k.swing(p, mine, { dmg: m.dmg, knock: m.knock, up: m.up, reach: 4, wide: 0.4, hit: (q) => got.push(q.id) });
  k.pushShots(c, d, 5, -1, p.id);
  if (!mine) {
    return;
  }
  // everybody near the stage gets the sound
  const to = k.V();
  for (const q of k.G.targets()) {
    if (!q.alive || q.id === p.id || got.includes(q.id) || k.gap(c, q) > 4.6) {
      continue;
    }
    k.centre(q, to).sub(c);
    const l = to.length() || 1;
    if (k.rayWorld(c, to.divideScalar(l), l).t < l - 1.2) {
      continue;
    }
    to.y = max(to.y, 0) + 0.5;
    k.hurt(q, 20, p.id, 'guitar', to.normalize(), { knock: 19 });
  }
}

// ---------- stopsign: no further
const SIGN = [-0.02, -0.1, -0.02, -1.36, 0.06, 0.04],
  TRAFFIC = chain(
    [
      {
        rows: [
          [0, ...SIGN],
          [0.13, 0.26, 0.06, 0.14, -0.85, -1.2, 0.9],
          [0.19, 0.3, 0.07, 0.18, -0.8, -1.35, 1],
          [0.28, -0.46, 0.02, -0.32, -0.1, 1.05, 1.5],
          [0.42, -0.58, -0.05, -0.1, -0.1, 1.65, 1.55],
          [0.56, -0.54, -0.05, -0.08, -0.2, 1.55, 1.4],
          [0.84, ...SIGN],
        ],
        lag: 0.24,
        tilt: 0.15,
        dir: 1,
      },
      {
        rows: [
          [0, ...SIGN],
          [0.13, -0.52, 0.06, 0.1, -0.85, 1.5, -0.9],
          [0.19, -0.56, 0.07, 0.14, -0.8, 1.65, -1],
          [0.28, 0.1, 0.02, -0.32, -0.1, -0.55, -1.5],
          [0.42, 0.2, -0.05, -0.12, -0.1, -1.15, -1.55],
          [0.56, 0.18, -0.05, -0.1, -0.2, -1.05, -1.4],
          [0.84, ...SIGN],
        ],
        lag: 0.24,
        tilt: -0.15,
        dir: -1,
      },
    ],
    1.5,
  );
// Everybody who holds the sign up has one of these. It runs on every screen, so a rocket turns round for the one who fired it too
const shield = {
  cap: 10,
  stays: 1,
  local: true, // every page makes its own (below), not for late joiners
  make() {},
  start(s) {
    s.life = 1e9;
  },
  step(s) {
    const o = k.owner(s),
      G = k.G;
    if (!o?.alive || o.w !== 'stopsign') {
      return k.drop(s);
    }
    k.eyeOf(o, s.p);
    const t = G.time - (k.state(o).signT ?? -9);
    if ((t >= 0 && t < 0.62) || k.riding(o)) {
      return;
    }
    const d = k.aimOf(o, k.V()),
      v = k.V(),
      got = [];
    for (const q of k.live) {
      if (q.by !== s.by && q.back !== s.by && v.copy(q.p).sub(s.p).lengthSq() < 11 && v.dot(d) > v.length() * 0.35) {
        got.push(q);
      }
    }
    if (!got.length) {
      return;
    }
    k.pushShots(s.p, d, 3.4, 0.3, s.by);
    for (const q of got) {
      if (q.skip === null) {
        q.back = s.by;
        k.state(o).blockT = G.time;
        say(o, 'stopsign_block', q.p);
        feel(o, null, 0.22);
        ring(q.p, 1.8, 0.24, '#ff5a4a');
        stars(q.p, 8, ['#ffcb1f', '#ffffff'], 11);
      }
    }
  },
};
// something can only fly after a shot, so that is when to look who holds a sign
k.G.on('shot', () => {
  for (const p of k.G.players.values()) {
    if (p.alive && p.w === 'stopsign' && !k.live.some((s) => s.type === 'stopsign_guard' && s.by === p.id)) {
      k.add('stopsign_guard', p.id, false, p.p, k.V(0, 0, 1), 1);
    }
  }
});

// ---------- glowstick: round the rainbow in a dozen seconds
const GLOW = [0, 0.02, 0, -0.85, 0.2, 0.2],
  RAVE = chain([
    {
      rows: [
        [0, ...GLOW],
        [0.07, 0.18, 0.22, 0.1, -1.5, -1.05, 0.5],
        [0.15, -0.42, 0, -0.24, 0.1, 1.05, 0.9],
        [0.25, -0.5, -0.05, -0.1, 0.1, 1.5, 1],
        [0.55, ...GLOW],
      ],
      lag: 0.11,
      dmg: 22,
      knock: 5,
      up: 0.2,
      tilt: 0.6,
      dir: 1,
      feel: 0.16,
    },
    {
      rows: [
        [0, ...GLOW],
        [0.07, -0.46, -0.04, 0.06, 0.15, 1.35, -0.6],
        [0.15, 0.05, 0.12, -0.26, -0.5, -0.5, -1],
        [0.25, 0.16, 0.22, -0.08, -1.1, -1.0, -1.1],
        [0.55, ...GLOW],
      ],
      lag: 0.11,
      dmg: 22,
      knock: 5,
      up: 0.2,
      tilt: 0.45,
      dir: -1,
      feel: 0.16,
    },
    {
      rows: [
        [0, ...GLOW],
        [0.1, 0.02, 0.36, 0.24, -2.7, 0, 0],
        [0.16, 0, 0.38, 0.26, -2.8, 0, 0],
        [0.24, -0.3, -0.02, -0.42, 0.45, 0.2, 0],
        [0.36, -0.32, -0.08, -0.3, 0.72, 0.24, 0],
        [0.78, ...GLOW],
      ],
      lag: 0.21,
      dmg: 34,
      knock: 19,
      up: 0.4,
      tilt: 1.25,
      dir: -1,
      feel: 0.36,
      cool: 0.5,
      last: 1,
    },
  ]);
const hue = (out, o = 0) => out.setHSL((k.G.time * 0.08 + o) % 1, 1, 0.6),
  hueOf = (o) => '#' + hue(new k.THREE.Color(), o).getHexString();
const arc = streak('#ffffff', 2.7),
  ROOT = 0.5;
let drawn = false,
  power = 1,
  hum = 0;
const glowing = () =>
  k.shared('glow', () => ({
    rod: new k.THREE.MeshBasicMaterial(),
    halo: new k.THREE.MeshBasicMaterial({
      transparent: true,
      opacity: 0.25,
      depthWrite: false,
      blending: k.THREE.AdditiveBlending,
    }),
  }));

// ---------- tongue: a wind up frog with a very long reach
const REACH = 14,
  OUT = 0.12,
  BACK = 0.18,
  SEG = 24,
  SIDES = 8,
  PINK = '#ff5c93';
const TA = k.V(),
  TB = k.V(),
  TT = k.V(),
  TS = k.V(),
  TU = k.V(),
  TP = k.V(),
  UPW = k.V(0, 1, 0),
  PTS = new Float32Array((SEG + 1) * 3);
// two strips along the top, [from, to] round the tube: the groove and the wet shine
const STRIPS = [
  ['#d82a6c', 1.4, 1.74],
  ['#ffd3e4', 2.08, 2.38],
];
// rings of n points each, joined up
function sleeve(n, closed?) {
  const I = [],
    T = k.THREE;
  for (let i = 0; i < SEG; i++) {
    for (let j = 0; j < (closed ? n : n - 1); j++) {
      const a = i * n + j,
        b = i * n + ((j + 1) % n);
      I.push(a, a + n, b, b, a + n, b + n); // facing out
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.BufferAttribute(new Float32Array((SEG + 1) * n * 3), 3));
  g.setIndex(I);
  return g;
}
function build(g) {
  const T = k.THREE,
    mesh = (geo, mat, at = g) => {
      const m = new T.Mesh(geo, mat);
      m.frustumCulled = false;
      at.add(m);
      return m;
    };
  g.tube = mesh(sleeve(SIDES, true), k.basic(PINK)).geometry;
  g.ink = mesh(sleeve(SIDES, true), k.EDGE).geometry;
  g.strips = STRIPS.map((q) => mesh(sleeve(2), k.basic(q[0])).geometry);
  const ball = k.shared('lickball', () => new T.SphereGeometry(1, 16, 12));
  g.tip = new T.Group();
  g.add(g.tip);
  mesh(ball, k.basic(PINK), g.tip).scale.set(0.23, 0.17, 0.24);
  mesh(ball, k.EDGE, g.tip).scale.set(0.265, 0.205, 0.275);
  const shine = mesh(ball, k.basic('#ffd3e4'), g.tip);
  shine.scale.set(0.05, 0.025, 0.08);
  shine.position.set(-0.09, 0.16, 0.02);
}
// from the mouth to the tip. It ripples on the way out, sags when it holds on and curls up on the way home
function shape(s) {
  const o = k.owner(s),
    g = s.g;
  if (!o) {
    return;
  }
  g.position.set(0, 0, 0);
  k.muzzle(o, TA);
  if (s.state === 3) {
    TB.copy(s.from).lerp(TA, ease((s.t - s.at) / BACK));
  } else {
    k.near(s.p, TB.copy(s.p).addScaledVector(s.off, max(0, 1 - s.t / OUT)));
  }
  TT.copy(TB).sub(TA);
  const len = TT.length();
  if (!(g.visible = len > 0.15)) {
    return;
  }
  TT.divideScalar(len);
  TS.crossVectors(TT, UPW);
  if (TS.lengthSq() < 1e-4) {
    TS.set(1, 0, 0);
  }
  TS.normalize();
  TU.crossVectors(TS, TT);
  const back = s.state === 3 ? min(1, (s.t - s.at) / BACK) : 0,
    held = s.state === 1 || s.state === 2;
  let waveBy;
  if (held) {
    waveBy = 0.34 * exp(-s.stuck * 9);
  } else if (s.state) {
    waveBy = 0;
  } else {
    waveBy = 0.2;
  }
  const wave = waveBy * min(1, len / 5);
  const sag = held ? -0.25 * min(1, s.stuck * 6) : 0.22 * (s.state ? 0 : 1);
  const curl = back ? sin(min(1, back * 1.2) * PI) * min(1, len * 0.2) : 0;
  for (let i = 0; i <= SEG; i++) {
    const u = i / SEG,
      mid = sin(u * PI),
      roll = u * u * u * 6.5;
    TP.copy(TA)
      .lerp(TB, u)
      .addScaledVector(TU, sag * mid + curl * (1 - cos(roll)) * 0.55)
      .addScaledVector(TS, wave * mid * sin(u * 11 - s.t * 48));
    TP.addScaledVector(TT, -curl * sin(roll) * 0.45).toArray(PTS, i * 3);
  }
  const P = g.tube.attributes.position,
    K = g.ink.attributes.position,
    Q = g.strips.map((q) => q.attributes.position);
  for (let i = 0; i <= SEG; i++) {
    const u = i / SEG,
      a = max(0, i - 1) * 3,
      b = min(SEG, i + 1) * 3,
      at = i * 3;
    TT.set(PTS[b] - PTS[a], PTS[b + 1] - PTS[a + 1], PTS[b + 2] - PTS[a + 2]).normalize();
    TS.crossVectors(TT, UPW);
    if (TS.lengthSq() < 1e-4) {
      TS.set(1, 0, 0);
    }
    TS.normalize();
    TU.crossVectors(TS, TT);
    // thick at the root, thin in the middle, fat again before the end
    const r = 0.075 + 0.045 * (1 - u) * (1 - u) + (0.06 * max(0, u - 0.6)) / 0.4;
    const ring = (out, n, ang, w) => {
      const x = cos(ang) * (r * 1.35 + w),
        y = sin(ang) * (r * 0.75 + w);
      out.setXYZ(
        n,
        PTS[at] + TS.x * x + TU.x * y,
        PTS[at + 1] + TS.y * x + TU.y * y,
        PTS[at + 2] + TS.z * x + TU.z * y,
      );
    };
    for (let j = 0; j < SIDES; j++) {
      const ang = (j / SIDES) * PI * 2;
      ring(P, i * SIDES + j, ang, 0);
      ring(K, i * SIDES + j, ang, 0.032);
    }
    STRIPS.forEach((q, n) => {
      ring(Q[n], i * 2, q[1], 0.012);
      ring(Q[n], i * 2 + 1, q[2], 0.012);
    });
  }
  P.needsUpdate = K.needsUpdate = true;
  for (const q of Q) {
    q.needsUpdate = true;
  }
  g.tip.position.copy(TB);
  g.tip.lookAt(TP.copy(TB).add(TT));
  g.tip.scale.setScalar(min(1, 0.35 + len * 0.25) * (1 + (held ? 0.35 * exp(-s.stuck * 12) : 0)));
}
const homeward = (s) => {
  s.state = 3;
  s.at = s.t;
  s.from.copy(s.p);
  say(k.owner(s), 'tongue_back', s.p, { vol: 0.7 });
};
const slime = (at, n, size) => {
  k.G.fx?.splat?.(at, '#ff7ab8', size);
  stars(at, 5, ['#ffffff', '#ff9ac8'], 8);
  bits(at, n, ['#ff5c93', '#ffd3e4', '#ff9ac8'], 0.11, 5, 6);
  for (let i = 0; i < 5; i++) {
    k.puff(at, {
      v: k.V(k.rr(-4, 4), k.rr(-1, 5), k.rr(-4, 4)),
      s: k.rr(0.12, 0.24),
      c: '#ff9ac8',
      c2: '#d82a6c',
      g: 14,
      life: 0.35,
    });
  }
};
// caught: the pull is an arc that comes down about 2.5 metres in front of me
function catchOne(s, o, q) {
  s.state = 2;
  s.target = q.id;
  s.stuck = 0;
  k.centre(q, s.p);
  say(o, 'tongue_slap', s.p);
  slime(s.p, 8, 1.5);
  feel(o, q, 0.3);
  ring(s.p, 1.6, 0.2, '#ff9ac8');
  if (!s.mine) {
    return;
  }
  const to = k.V(o.p.x - q.p.x, 0, o.p.z - q.p.z),
    far = to.length(),
    rise = o.p.y - q.p.y,
    g = 25 * k.G.grav;
  const vy = k.clamp(Math.sqrt(2 * g * (max(0, rise) + 1.1)), 6, 22),
    h = (vy * vy) / (2 * g);
  const vx = max(0, far - 2.5) / (vy / g + Math.sqrt((2 * max(0.1, h - rise)) / (g * 1.12)));
  to.setLength(vx).y = vy;
  const knock = to.length();
  k.hurt(q, 34, s.by, 'tongue', to.divideScalar(knock), { knock: min(40, knock) });
}
const lick = {
  look: ['tongue', 'banana', 1],
  cap: 12,
  stays: 1,
  make: build,
  start(s) {
    s.v.copy(s.d).multiplyScalar(REACH / OUT);
    s.r = 0.3;
    s.stuck = 0;
    s.at = 0;
    s.from = k.V();
    s.g.visible = false;
  },
  step(s, dt) {
    const o = k.owner(s);
    if (!o?.alive || (s.mine && o.w !== 'tongue')) {
      return k.drop(s);
    }
    if (s.state === 0) {
      // never past its length, however long the frame was
      const h = k.sweep(s, min(dt, max(0, OUT - s.t + dt)));
      if (h?.pl) {
        catchOne(s, o, h.pl);
      } else if (h?.veh) {
        if (s.mine) {
          k.hurtVehicle(h.veh, 34, s.by, 'tongue');
        }
        say(o, 'tongue_slap', s.p);
        slime(s.p, 7, 1.2);
        homeward(s);
      } else if (h?.wall) {
        say(o, 'tongue_stick', s.p);
        slime(s.p, 6, 1.3);
        // a wall or something overhead holds. The floor at my feet does not
        if (h.wall.n.y < 0.7 || s.p.y > o.p.y + 1.5) {
          s.state = 1;
          s.stuck = 0;
        } else {
          homeward(s);
        }
      } else if (s.t >= OUT) {
        homeward(s);
      }
    } else if (s.state === 1) {
      if (k.reel(s, o, dt, 24, 2.4, 0.4)) {
        homeward(s);
      }
    } else if (s.state === 2) {
      const q = k.G.players.get(s.target);
      if (q?.alive) {
        k.centre(q, s.p);
      }
      if ((s.stuck += dt) > 0.2) {
        homeward(s);
      }
    } else if (s.t - s.at > BACK) {
      k.drop(s);
    }
  },
  draw: shape,
};
let wound = false;

export default {
  clawhammer: {
    cd: 0.22,
    kick: 2.5,
    shake: 0,
    punch: 0,
    range: 3.5,
    reach: 12,
    hit: 34,
    melee: 1,
    stand: 'glove',
    fire(p, o, d, s, mine) {
      const m = TAPS.step(p);
      blow(p, o, d, s, mine, m, 3.4, 0.5, (at, who) => {
        let pitch;
        if (m.big) {
          pitch = 0.8;
        } else if (m.dir > 0) {
          pitch = 1.19;
        } else {
          pitch = 1;
        }
        say(p, m.big && who ? 'clawhammer_bonk' : 'clawhammer_tink', at, { pitch });
        stars(at, m.big ? 10 : 4, ['#ffffff', '#ffcb1f', '#ff8a1e'], m.big ? 12 : 8);
        flash(at, m.big ? 0.55 : 0.22);
        if (who && m.big) {
          const top = k.V().copy(who.p);
          top.y += 3.1 * who.scale;
          ring(top, 1.9, 0.26, '#ffcb1f', 1);
          stars(top, 6, ['#ffcb1f'], 6);
          k.G.fx?.pop?.('Bonk', top, 30, '#ffcb1f', true);
        } else if (!who) {
          bits(at, m.big ? 6 : 2, ['#c9b199', '#8f8296'], 0.09, 3, 5);
        }
      });
    },
    // the big one leaves them half as tall for a moment
    onHit(p, d, by) {
      if (d.by !== d.to && d.dmg > 28) {
        k.status(p, 'shrink', 1.3, by);
      }
    },
    shots: { clawhammer_arc: streak('#ffb26a', 1.9) },
    look: {
      s: 0.36,
      p: [0.45, -0.42, -0.84],
      m: [0, 1.6],
      fl: 0,
      one: 1,
      pose: heavy(TAPS),
      draw(v, d) {
        v.o.y -= d * 0.5;
        v.o.rx -= d * PI * 2;
        v.o.z += d * 0.1;
      },
      // toss it up, catch it again
      inspect(v, q, e) {
        const a = ease((q - 0.3) / 0.32);
        v.o.x -= 0.18 * e;
        v.o.y += 0.05 * e + 0.3 * bump(q, 0.3, 0.62);
        v.o.rx -= a * PI * 2;
        v.o.ry += 0.5 * e;
        v.rh.y -= 0.3 * bump(q, 0.33, 0.6);
      },
    },
    hold: { p: [-0.38, 1, 0.32], s: 0.86, k: 0.1, one: 1, act: TAPS.act },
    move(b, m) {
      hinge(b.nail, 'x', 0.1 * sin(m.t * 3) * 0.3 + 0.5 * sin(m.act * 42) * exp(-m.act * 6), 0, 0.5, 1.45);
    },
    // quick air, and the loose nail rattles in the claw
    sound({ take }) {
      take(
        'clawhammer',
        0.2,
        (p) => {
          p.air(2500, 0.1, 1, { at: 0.7, q: 2.2 });
          p.drops('steel', 3300, 3, 0.32, { dl: 0.05, gap: 0.032, d: 0.05 });
          p.tone('sine', 620, 1180, 0.06, 0.2, { a: 0.02 });
        },
        0.4,
        { takes: 4, wild: 0.05 },
      );
    },
    sounds: {
      tink({ take }) {
        take(
          'clawhammer_tink',
          0.4,
          (p) => {
            p.crack(1, 4600);
            p.struck('steel', 1560, 1, { d: 0.3, hard: 2 });
            p.struck('wood', 690, 0.9);
            p.struck('flesh', 150, 0.5);
          },
          0.65,
          { takes: 4 },
        );
      },
      // hollow head, and a spring in the neck
      bonk({ take, dip }) {
        take(
          'clawhammer_bonk',
          1,
          (p) => {
            p.struck('log', 430, 1.5, { d: 0.8, hard: 0.8 });
            p.struck('skin', 105, 0.8, { d: 0.25 });
            p.tone('triangle', 240, 620, 0.62, 0.62, { dl: 0.17, a: 0.03, stay: 0.3, vib: [13, 120] });
            p.spring(300, 0.45, 0.22, { dl: 0.17, gap: 0.08 });
          },
          0.8,
        );
        dip(0.5, 0.3);
      },
    },
    limits: { lim: [0.07, 4], extra: 0.8 },
    duel: 2,
    puff: { c: '#ffffff', d: '#ffcb1f', v: 9, n: 4, s: 0.16, life: 0.25, wide: 4, cd: 0.22 },
  },

  // the wall was in the way
  sledge: {
    cd: 1.3,
    kick: 5,
    shake: 0.04,
    punch: 0,
    range: 4.4,
    reach: 14,
    hit: 70,
    push: 42,
    boom: 3.4,
    melee: 1,
    stand: 'plunger',
    fire(p, o, d, s, mine) {
      const lag = 0.42;
      sweep(p, o, d, s, mine, lag - 0.07, 0.95, -1);
      heave(p, 0.33, 0.35);
      // the rocket pulls the one who holds it along
      k.after(p, 0.31, (p) => {
        if (mine && p.ground) {
          k.shove(p, k.aimOf(p, k.V()).setY(0).setLength(7));
        }
      });
      for (let i = 0; i < 5; i++) {
        k.after(p, 0.29 + i * 0.03, (p) => {
          const at = k.muzzle(p, k.V());
          at.y += 1.1 - i * 0.25;
          k.puff(at, { s: 0.3, c: '#fff3a0', c2: '#ff6a10', life: 0.22, heat: 1.2 });
          k.smoke(at, { s: 0.24, c: '#ffffff', c2: '#9a90ae', op: 0.6, life: 0.5 });
        });
      }
      k.swing(p, mine, { dmg: 70, knock: 42, up: 0.45, reach: 4, wide: 0.42, lag });
      land(p, lag, 4, 0.42, (at) => {
        bite(p, 0.09);
        if (mine) {
          k.explode(at, 3.4, 0, p.id, 'sledge');
        }
      });
    },
    shots: { sledge_arc: streak('#ff8a1e', 2.9) },
    bang(p, d, near) {
      k.G.fx?.shake?.(0.8 * near);
      k.G.fx?.punch?.(0.7 * near);
      if (near > 0.7) {
        k.G.hitstop?.(0.05);
      }
      flash(p, 1.1, '#ff6a10');
      ring(p, 4.4, 0.3, '#ffcb1f');
      ring(p, 2.6, 0.2, '#ffffff');
      stars(p, 14, ['#ffcb1f', '#ffffff', '#ff6a10'], 17);
      fog(p, 9, '#fff6e8', '#c9b199', 0.5, 5);
      bits(p, 14, ['#c9b199', '#8f8296', '#e3271c'], 0.18, 8, 9);
    },
    look: {
      s: 0.32,
      p: [0.43, -0.46, -0.88],
      m: [0, 1.9],
      fl: 0,
      pose(v) {
        bitten(v);
        inHand(v, pose(DEMOLISH, v.act));
        const b = bump(v.act, 0.26, 0.48);
        v.o.x += sin(v.t * 83) * 0.016 * b;
        v.o.y += sin(v.t * 71) * 0.016 * b;
      },
      draw(v, d) {
        v.o.y -= d * 0.8;
        v.o.rx += d * 1.4;
        v.o.rz += d * 0.5;
      },
      // a pat on the tank, and it coughs
      inspect(v, q, e) {
        v.o.x -= 0.2 * e;
        v.o.ry += (0.9 + 0.3 * sin(q * 7)) * e;
        v.o.rx += 0.35 * e;
        v.o.y += 0.03 * e;
        v.lh.z -= 0.35 * e;
        v.lh.y += 0.12 * bump(q, 0.4, 0.5) + 0.12 * bump(q, 0.52, 0.62);
      },
    },
    hold: { p: [-0.28, 1, 0.32], s: 0.88, k: 0.1, act: others(() => DEMOLISH) },
    move(b, m) {
      const on = ramp(m.act, 0.24, 0.31) * (1 - ramp(m.act, 0.44, 0.6)),
        cough = bump(m.inspect || 0, 0.55, 0.7);
      grow(b.fire, 0.14 + 0.05 * sin(m.t * 19) + max(on, cough * 0.7) * (1.25 + 0.25 * sin(m.t * 71)), 0, 0.84, 1.74);
    },
    // flint, flint, and off it goes
    sound({ take }) {
      take(
        'sledge',
        0.95,
        (p) => {
          for (const t of [0, 0.12]) {
            p.part('click', 0.5, { dl: t, size: 1.6 });
            p.noise('highpass', 5200, 3800, 0.05, 0.3, { dl: t, grain: 2500 });
          }
          p.air(260, 0.25, 0.5, { at: 0.6 });
          p.blast(1900, 0.5, 1.5, { dl: 0.26, dirt: 3 });
          p.noise('bandpass', 420, 1900, 0.26, 1.6, { dl: 0.26, a: 0.06, q: 0.9, stay: 0.5, flut: [33, 0.5] });
          p.tone('sawtooth', 58, 150, 0.24, 0.5, { dl: 0.26, a: 0.04, stay: 0.5, fm: [0.5, 0.6, 0.6] });
          p.room('tube', 0.35);
        },
        0.45,
      );
    },
    sounds: {
      // a pile driver, then what is left of the wall comes down
      boom({ take, tail, dip }) {
        take(
          'sledge_boom',
          1.5,
          (p) => {
            p.crack(1.4, 1800);
            p.drop(41, 1.3, 0.3, { dirt: 5 });
            p.struck('steel', 205, 1.3, { d: 0.25 });
            p.struck('stone', 260, 1.3, { hard: 0.6 });
            p.noise('bandpass', 1300, 380, 0.12, 1, { q: 0.7 });
            for (const [t, f, v] of [
              [0.27, 380, 1.3],
              [0.36, 520, 1],
              [0.49, 300, 1.2],
              [0.56, 610, 0.8],
              [0.68, 450, 0.8],
              [0.82, 560, 0.5],
            ]) {
              p.struck('stone', f, v, { dl: t, d: 1.6 });
              p.struck('log', f * 0.55, v * 0.6, { dl: t, d: 0.4 });
            }
            p.noise('bandpass', 1500, 900, 0.6, 0.5, { dl: 0.27, grain: 300 });
          },
          1.1,
        );
        tail(0.4);
        dip(0.2, 0.6);
      },
    },
    limits: { prio: 1.5, reach: 20, extra: 0.8, feel: 'heavy' },
    duel: 2,
    puff: { c: '#fff3a0', d: '#ff6a10', v: 13, n: 9, s: 0.32, heat: 0.9, life: 0.45, wide: 5, cd: 0.95 },
  },

  // everybody hates it, nobody can get away
  tongue: {
    cd: 1,
    kick: 5,
    shake: 0.05,
    punch: 0.2,
    range: REACH,
    speed: REACH / OUT,
    reach: 17,
    hit: 34,
    stand: 'glove',
    fire(p, o, d, s, mine) {
      k.toss('tongue', p, o, d, s, mine);
      k.smoke(k.muzzle(p, k.V()), { s: 0.14, c: '#ffd3e4', c2: '#ff9ac8', op: 0.5, life: 0.25 });
    },
    shots: { tongue: lick },
    look: {
      s: 0.34,
      p: [0.44, -0.45, -0.86],
      m: [-0.02, 1.3],
      fl: 0,
      // wound up fresh every time it comes out
      draw(v, d) {
        v.o.y -= d * 0.6;
        v.o.rx += d * 0.9;
        v.o.rz += d * 0.6;
        if (d > 0.6) {
          wound = true;
        }
        if (wound && d < 0.55) {
          wound = false;
          k.sound('tongue_wind', k.G.self().p, { own: true });
        }
      },
      // have a look down its throat
      inspect(v, q, e) {
        v.o.x -= 0.24 * e;
        v.o.y += 0.06 * e;
        v.o.ry += (1.5 + 0.3 * sin(q * 9)) * e;
        v.o.rx -= 0.3 * e;
        v.o.rz += 0.25 * bump(q, 0.35, 0.75);
      },
    },
    hold: { p: [-0.3, 1, 0.34], s: 0.76, k: 1.2 },
    move(b, m) {
      // the mouth flies open, the little tongue is gone while the long one is out, then the key winds it up again
      const open = ramp(m.act, 0, 0.05) * (1 - ramp(m.act, 0.34, 0.52)),
        croak = bump(m.t % 3.1, 0, 0.3);
      hinge(b.jaw, 'x', 0.07 + 0.04 * croak + 0.62 * open + 0.3 * bump(m.inspect || 0, 0.2, 0.85), 0, 0, 0.3);
      grow(b.lick, m.act < 0.5 ? 0 : 1 + 0.12 * croak, 0, -0.04, 0.9);
      b.lick.position.y -= 0.03 * croak;
      hinge(b.key, 'x', m.t * 0.8 - ramp(m.act, 0.45, 0.95) * PI * 4, 0, 0.08, 0.05);
    },
    // a rude noise and a long elastic whip
    sound({ take }) {
      take(
        'tongue',
        0.42,
        (p) => {
          p.noise('bandpass', 420, 240, 0.09, 1, { q: 5, flut: [55, 0.9] });
          p.tone('sawtooth', 150, 90, 0.08, 0.5, { flut: [55, 0.8] });
          p.tone('sine', 240, 1250, 0.13, 0.9, { dl: 0.04, a: 0.02, stay: 0.5 });
          p.air(900, 0.16, 0.8, { dl: 0.03, at: 0.7, q: 2 });
          p.struck('rubber', 320, 0.5, { dl: 0.14, rub: 0.1 });
        },
        0.55,
        { takes: 4, wild: 0.05 },
      );
    },
    sounds: {
      // wet fish on a kitchen floor
      slap({ take }) {
        take(
          'tongue_slap',
          0.5,
          (p) => {
            p.crack(0.9, 1700);
            p.struck('flesh', 165, 1.5, { hard: 2, d: 0.8 });
            p.noise('lowpass', 3200, 350, 0.11, 1.1, { q: 4 });
            p.tone('sine', 300, 70, 0.12, 0.8);
            p.drops('flesh', 620, 4, 0.35, { dl: 0.09, gap: 0.05 });
          },
          0.7,
        );
      },
      stick({ take }) {
        take(
          'tongue_stick',
          0.4,
          (p) => {
            p.struck('flesh', 230, 1.1, { hard: 1.5 });
            p.noise('lowpass', 2200, 500, 0.07, 0.8, { q: 6 });
            p.struck('rubber', 520, 0.7, { dl: 0.07, rub: 0.16 });
            p.tone('sine', 380, 620, 0.14, 0.35, { dl: 0.07, vib: [24, 60] });
          },
          0.5,
        );
      },
      back({ take }) {
        take(
          'tongue_back',
          0.3,
          (p) => {
            p.noise('bandpass', 600, 2800, 0.17, 0.9, { a: 0.1, q: 4, grain: 260 });
            p.tone('sine', 190, 760, 0.17, 0.45, { a: 0.08 });
            p.struck('plastic', 900, 0.6, { dl: 0.18 });
          },
          0.3,
        );
      },
      // the spring ratchets up and the frog has something to say
      wind({ take }) {
        take(
          'tongue_wind',
          0.75,
          (p) => {
            p.ticks(9, 0.036, 2300, 0.7, { up: 1.06, q: 7 });
            p.struck('brass', 880, 0.4, { dl: 0.34, d: 0.3 });
            p.say('oa', [190, 130], 0.12, 0.8, { dl: 0.42, rough: 0.6, size: 1.3 });
            p.say('ea', [170, 240], 0.1, 0.6, { dl: 0.57, rough: 0.6, size: 1.3 });
          },
          0.55,
        );
      },
      hit({ take }) {
        take(
          'tongue_hit',
          0.25,
          (p) => {
            p.tone('sine', 640, 180, 0.07, 0.9);
            p.noise('lowpass', 1500, 500, 0.05, 0.5, { q: 5 });
          },
          0.3,
        );
      },
    },
    limits: { lim: [0.1, 4], extra: 0.8, feel: 'wet' },
    duel: 1,
    puff: { c: '#ffd3e4', d: '#ff5c93', v: 12, n: 4, s: 0.22, life: 0.35, wide: 3, cd: 1 },
  },

  // somebody left the door locked
  crowbar: {
    cd: 0.33,
    kick: 3,
    shake: 0,
    punch: 0,
    range: 3.7,
    reach: 13,
    hit: 28,
    melee: 1,
    stand: 'glove',
    fire(p, o, d, s, mine) {
      const m = PRY.step(p);
      if (m.hook) {
        k.after(p, 0.1, (p) => say(p, 'crowbar_hook', p.p));
      }
      blow(p, o, d, s, mine, m, 3.6, 0.5, (at, who) => {
        let pitch2;
        if (m.hook) {
          pitch2 = 0.8;
        } else if (m.dir > 0) {
          pitch2 = 1;
        } else {
          pitch2 = 1.12;
        }
        say(p, 'crowbar_clank', at, { pitch: (who ? 0.84 : 1.1) * pitch2 });
        stars(at, m.hook ? 9 : 6, ['#ff7a10', '#ffcb1f', '#ffffff'], 10);
        flash(at, m.hook ? 0.5 : 0.32);
        if (!who) {
          bits(at, 5, ['#1fb89a', '#d9a866', '#8f8296'], 0.11, 4, 6);
        } else if (m.hook) {
          const low = k.V().copy(who.p);
          low.y += 0.2;
          ring(low, 2.4, 0.3, '#ffcb1f', 1);
          for (let i = 0; i < 7; i++) {
            k.spark(low, {
              v: k.V(k.rr(-2, 2), k.rr(10, 17), k.rr(-2, 2)),
              s: 1.3,
              c: i % 2 ? '#ffffff' : '#ff7a10',
              life: 0.3,
            });
          }
          fog(low, 4, '#fff6e8', '#c9b199', 0.26, 3);
        }
      });
    },
    shots: { crowbar_arc: streak('#ff9a4a', 2.1) },
    look: {
      s: 0.36,
      p: [0.45, -0.42, -0.84],
      m: [0, 1.9],
      fl: 0,
      one: 1,
      pose: heavy(PRY),
      draw(v, d) {
        v.o.y -= d * 0.55;
        v.o.rx += d * 1.1;
        v.o.rz -= d * 2.4;
      },
      // spin it by the hook
      inspect(v, q, e) {
        v.o.x -= 0.2 * e;
        v.o.rz += PI * 2 * ease((q - 0.25) / 0.45) + 0.2 * e;
        v.o.ry += 0.55 * e;
        v.o.rx += 0.2 * e;
        v.o.y += 0.04 * e;
      },
    },
    hold: { p: [-0.38, 0.98, 0.32], s: 0.86, k: 0.1, one: 1, act: PRY.act },
    move(b, m) {
      // the lock falls round the bar and slams about
      const to = 0.5 * sin(m.t * 2.3) + 2.4 * sin(m.act * 23) * exp(-m.act * 3.4);
      b.a = (b.a || 0) + (to - (b.a || 0)) * min(1, m.dt * 22);
      hinge(b.lock, 'z', b.a, 0, 0, 0);
    },
    // the bar hums, the lock on it has an opinion
    sound({ take }) {
      take(
        'crowbar',
        0.36,
        (p) => {
          p.tone('sine', 262, 392, 0.3, 0.8, { a: 0.05, fm: [2.76, 0.5, 0.1] });
          p.air(900, 0.16, 0.5, { at: 0.6, q: 3 });
          p.struck('tin', 1750, 0.8, { dl: 0.13, d: 0.3 });
          p.struck('tin', 2050, 0.6, { dl: 0.2, d: 0.3 });
          p.struck('tin', 1800, 0.4, { dl: 0.28, d: 0.3 });
        },
        0.85,
        { takes: 4 },
      );
    },
    sounds: {
      clank({ take }) {
        take(
          'crowbar_clank',
          0.9,
          (p) => {
            p.crack(0.9, 2600);
            p.struck('steel', 430, 1.3, { d: 0.25, hard: 1.6 });
            p.struck('flesh', 130, 0.7, { d: 1.3 });
            p.struck('steel', 1720, 0.5, { dl: 0.06, d: 0.12 });
            p.struck('tin', 1480, 1.1, { dl: 0.16, d: 2 });
            p.struck('tin', 1900, 0.8, { dl: 0.25 });
            p.struck('tin', 1650, 0.5, { dl: 0.31 });
          },
          0.42,
        );
      },
      // a door that did not want to open, and then did
      hook({ take }) {
        take(
          'crowbar_hook',
          0.6,
          (p) => {
            p.struck('log', 330, 1.6, { rub: 0.17, d: 0.5 });
            p.ticks(7, 0.025, 1100, 0.9, { up: 1.17, q: 5 });
            p.struck('wood', 620, 1.1, { dl: 0.19, hard: 2 });
            p.air(1500, 0.28, 0.9, { dl: 0.19, at: 0.25 });
            p.tone('sine', 230, 1150, 0.26, 0.45, { dl: 0.19, a: 0.015 });
          },
          0.32,
        );
      },
    },
    limits: { lim: [0.09, 4], extra: 0.8 },
    duel: 2,
    puff: { c: '#ff9a4a', d: '#ffcb1f', v: 11, n: 4, s: 0.2, life: 0.3, wide: 5, cd: 0.35 },
  },

  // hold it, let it go, and it comes home by itself
  axe: {
    cd: 0.52,
    charge: { full: 0.45, keep: 0.55 },
    kick: 4,
    shake: 0,
    punch: 0,
    range: 15,
    speed: 27,
    reach: 34,
    hit: 48,
    total: 76,
    melee: 1,
    stand: 'plunger',
    fire(p, o, d, s, mine, x) {
      const far = (+x || 0) > 0.6;
      if (p.id === k.G.me) {
        thrown = far;
      }
      if (far) {
        k.toss('axe', p, o, d, s, mine);
        say(p, 'axe_throw', p.p);
        stars(k.muzzle(p, k.V()), 5, ['#ffffff', '#ff5a4a'], 7);
        heave(p, 0, 0.25);
        // no second one until this one is back
        return breath(p, mine, 3);
      }
      blow(
        p,
        o,
        d,
        s,
        mine,
        { lag: 0.13, dmg: 36, knock: 12, up: 0.25, tilt: 0.85, dir: -1, feel: 0.3 },
        3.7,
        0.5,
        (at, who) => {
          say(p, 'axe_chop', at, { pitch: who ? 0.88 : 1.08 });
          stars(at, 7, ['#ffffff', '#ffcb1f', '#ff5a4a'], 11);
          flash(at, 0.42, '#ff5a4a');
          bits(at, who ? 3 : 8, ['#d99a4e', '#b97a34', '#ffe0ae'], 0.1, 4, 7);
        },
      );
    },
    shots: {
      axe_arc: streak('#ff7a6a', 2.4),
      axe: {
        look: ['axe.fly', 'banana', 0.8],
        cap: 10,
        stays: 1,
        start(s) {
          s.v.copy(s.d).multiplyScalar(27);
          s.v.y += 1;
          s.life = 9;
          s.r = 0.24;
          s.turn = 1;
          s.got = [];
          s.at = 0;
        },
        step(s, dt) {
          const o = k.owner(s),
            G = k.G;
          if (!o?.alive) {
            return k.drop(s);
          }
          // put away, it flies on and the next thing is ready. Held again, there is no second one yet
          const held = o.w === 'axe';
          if (s.mine) {
            const q = k.state(o);
            if (held) {
              if (s.away) {
                q.cool = max(q.cool, 0.1);
              }
            } else if (!s.away) {
              s.away = 1;
              q.cool = min(q.cool, 0.2);
            }
          }
          const gun = G.monkes?.get?.(s.by)?.gun;
          if (gun && held) {
            gun.visible = false;
            s.gun = gun;
          } else if (s.gun) {
            s.gun.visible = true;
            s.gun = null;
          }
          if ((s.beat = (s.beat || 0) - dt) < 0 && s.state != 1) {
            s.beat = 0.13;
            k.sound('axe_whup', s.p);
          }
          if (!s.state) {
            s.v.y -= 5 * G.grav * dt;
            const h = k.sweep(s, dt);
            s.turn += dt * 19;
            if ((s.tick -= dt) < 0) {
              s.tick = 0.035;
              k.smoke(s.g.position, { s: 0.12, c: '#ffffff', c2: '#ff9a8f', op: 0.45, life: 0.25 });
            }
            if (h?.pl || h?.veh) {
              k.strike(s, h, 48, 19);
              s.hit.push(h.pl ? h.pl.id : h.veh);
              say(o, 'axe_chop', s.p, { pitch: 0.8 });
              stars(s.p, 11, ['#ffffff', '#ffcb1f', '#ff5a4a'], 13);
              flash(s.p, 0.6, '#ff5a4a');
              ring(s.p, 2, 0.22, '#ffffff');
              if (h.veh) {
                home(s);
              }
            } else if (h?.wall) {
              const n = h.wall.n.clone();
              if (s.mine && h.wall.raw && h.wall.kind == 'block') {
                G.world?.chip?.(h.wall.raw, 48, true);
              }
              say(o, 'axe_stick', s.p);
              bits(s.p, 7, ['#d99a4e', '#8f8296', '#ffffff'], 0.11, 4, 6);
              stars(s.p, 6, ['#ffcb1f', '#ffffff'], 9);
              // the blade is in, the handle hangs out of the wall
              const up = abs(n.y) > 0.7 ? k.V(s.d.x, 0, s.d.z).normalize() : k.V(0, 1, 0);
              up.addScaledVector(n, -up.dot(n)).normalize();
              s.stuck = new k.THREE.Quaternion().setFromRotationMatrix(
                new k.THREE.Matrix4().makeBasis(k.V().crossVectors(n, up), n, up),
              );
              s.p.addScaledVector(n, 0.4).addScaledVector(up, -0.35);
              s.state = 1;
              s.at = s.t;
            } else if (s.t > 0.75) {
              home(s);
            }
          } else if (s.state == 1) {
            if (s.t - s.at > 0.55) {
              home(s);
            }
          } else {
            const to = k.eyeOf(o, k.V());
            to.y -= 0.5;
            to.sub(s.p);
            const l = to.length(),
              sp = min(34, 6 + (s.t - s.at) * 60),
              from = s.p.clone();
            s.turn -= dt * 22;
            if (l < 1.3 || l < sp * dt) {
              if (s.mine && held) {
                k.state(o).cool = min(k.state(o).cool, 0.14);
              }
              say(o, 'axe_catch', s.p);
              feel(o, null, 0.16);
              return k.drop(s);
            }
            s.v.copy(to).multiplyScalar(sp / l);
            s.p.addScaledVector(s.v, dt);
            // once more for everybody on the way home
            for (const q of G.targets()) {
              if (
                !q.alive ||
                q.id === s.by ||
                s.got.includes(q.id) ||
                k.riding(q) ||
                min(k.gap(s.p, q), k.gap(from, q)) > 0.45
              ) {
                continue;
              }
              s.got.push(q.id);
              say(o, 'axe_chop', s.p, { pitch: 1.1 });
              stars(s.p, 6, ['#ffcb1f', '#ffffff'], 10);
              if (s.mine) {
                k.hurt(q, 24, s.by, 'axe', k.V().copy(s.v).normalize().setY(0.4).normalize(), { knock: 9 });
              }
            }
          }
        },
        draw(s) {
          if (s.state == 1) {
            s.g.quaternion.copy(s.stuck);
            const t = s.t - s.at;
            s.g.rotateX(0.35 * sin(t * 44) * exp(-t * 7));
            return;
          }
          s.g.rotation.set(0, Math.atan2(s.v.x, s.v.z) + (s.state ? PI : 0), 0);
          s.g.rotateX(s.turn);
        },
        end(s) {
          if (s.gun) {
            s.gun.visible = true;
          }
          if (s.by === k.G.me) {
            caught = k.G.time;
          }
        },
      },
    },
    look: {
      s: 0.35,
      p: [0.44, -0.44, -0.86],
      m: [0, 1.7],
      fl: 0,
      pose(v) {
        bitten(v);
        const out = inAir(k.G.me);
        if (v.charge > 0) {
          const c = ease(v.charge * 1.6);
          inHand(v, mix(AXE, COCK, c));
          v.o.x += sin(v.t * 59) * 0.007 * v.charge;
          return;
        }
        if (!thrown) {
          return inHand(v, pose(CHOP, v.act));
        }
        // the hand stays out until it is back, and gives a little when it is
        const t = k.G.time - caught,
          b = out ? 0 : bump(t, -0.04, 0.3);
        inHand(
          v,
          out || v.act < 0.3 ? pose(LET_GO, min(v.act, 0.6)) : mix(LET_GO[4].slice(1), AXE, ramp(t, 0.12, 0.4)),
        );
        v.o.z += 0.2 * b;
        v.o.rx -= 0.5 * b;
        if (out) {
          v.lh.y -= 0.5;
        }
      },
      draw(v, d) {
        v.o.y -= d * 0.7;
        v.o.rx -= d * 1.2;
        v.o.rz += d * 0.6;
      },
      // both edges in the light, first one, then the other
      inspect(v, q, e) {
        v.o.x -= 0.2 * e;
        v.o.rx += 0.3 * e;
        v.o.ry += 0.5 * e;
        v.o.rz += PI * (ease((q - 0.2) / 0.2) + ease((q - 0.6) / 0.2));
        v.o.y += 0.04 * e;
      },
    },
    hold: { p: [-0.3, 1, 0.32], s: 0.88, k: 0.1, act: others(() => CHOP) },
    move(b, m) {
      if (m.first && inAir(k.G.me)) {
        b.tag.parent.visible = false;
      }
      hinge(b.tag, 'x', 0.2 * sin(m.t * 2.6) + 1.5 * sin(m.act * 17) * exp(-m.act * 3), 0, -0.14, -0.66);
    },
    sound({ take }) {
      take(
        'axe',
        0.42,
        (p) => {
          p.air(330, 0.36, 1.5, { at: 0.75, q: 1.1 });
          p.tone('sine', 62, 104, 0.3, 0.6, { a: 0.18 });
          p.struck('flesh', 210, 0.4, { dl: 0.01 });
          p.noise('bandpass', 2600, 1900, 0.09, 0.25, { dl: 0.27, a: 0.03, q: 4 });
        },
        0.48,
      );
    },
    sounds: {
      charge({ take }) {
        take(
          'axe_charge',
          0.5,
          (p) => {
            p.struck('rubber', 170, 0.8, { rub: 0.16, d: 0.4 });
            p.struck('wood', 250, 0.5, { dl: 0.2, rub: 0.12 });
            p.air(380, 0.45, 0.6, { at: 0.95 });
          },
          0.25,
        );
      },
      throw({ take }) {
        take(
          'axe_throw',
          0.5,
          (p) => {
            p.struck('flesh', 150, 0.6);
            p.air(1000, 0.42, 1.3, { at: 0.35, edge: 0.5, turns: 3.5 });
            p.tone('triangle', 150, 430, 0.2, 0.25, { a: 0.06 });
          },
          0.3,
        );
      },
      whup({ take }) {
        take(
          'axe_whup',
          0.16,
          (p) => {
            p.air(620, 0.13, 1, { at: 0.5, q: 1.8 });
            p.tone('sine', 105, 160, 0.1, 0.5, { a: 0.05 });
          },
          0.5,
        );
      },
      // dry wood that gives way
      chop({ take }) {
        take(
          'axe_chop',
          0.7,
          (p) => {
            p.crack(0.9, 1500);
            p.struck('wood', 395, 1.5, { d: 1.2, hard: 1.5 });
            p.struck('log', 185, 1, { d: 0.4 });
            for (const [t, f, v] of [
              [0.07, 1500, 1],
              [0.11, 2300, 0.8],
              [0.17, 1250, 0.8],
              [0.22, 2700, 0.6],
              [0.3, 1700, 0.5],
            ]) {
              p.struck('wood', f, v, { dl: t, hard: 2, d: 0.7 });
            }
            p.noise('bandpass', 2300, 1300, 0.3, 0.9, { dl: 0.06, grain: 90, q: 2.5, stay: 0.3 });
          },
          0.9,
        );
      },
      stick({ take }) {
        take(
          'axe_stick',
          1.1,
          (p) => {
            p.struck('wood', 300, 1.5, { d: 1.5 });
            p.struck('log', 150, 0.9, { d: 0.6 });
            for (let i = 0; i < 9; i++) {
              p.pluck(118 + i * 5, 0.09, 0.95 * 0.82 ** i, { dl: 0.05 + i * 0.058, soft: 0.55, bend: 0.35 });
            }
          },
          0.85,
        );
      },
      catch({ take }) {
        take(
          'axe_catch',
          0.3,
          (p) => {
            p.struck('flesh', 300, 1.2, { hard: 2 });
            p.noise('bandpass', 1700, 800, 0.03, 0.9);
            p.struck('wood', 240, 0.8, { dl: 0.075 });
            p.struck('flesh', 190, 0.8, { dl: 0.08 });
          },
          0.7,
        );
      },
    },
    limits: { lim: [0.1, 4], prio: 1.2, extra: 0.8, feel: 'blade' },
    duel: 1,
    bot: { arc: [5, 1] },
    puff: { c: '#ffffff', d: '#ff5a4a', v: 22, n: 5, s: 0.2, life: 0.35, wide: 3, cd: 0.55 },
  },

  // one table, two legs, no manners
  nunchucks: {
    cd: 0.17,
    kick: 1.2,
    shake: 0,
    punch: 0,
    range: 3.5,
    reach: 12,
    hit: 19,
    melee: 1,
    stand: 'glove',
    fire(p, o, d, s, mine) {
      const m = WHIRL.step(p);
      blow(p, o, d, s, mine, m, 3.3, 0.5, (at, who) => {
        say(p, 'nunchucks_tok', at, { pitch: [1, 1.12, 1.26, 0.74][WHIRL.moves.indexOf(m)] });
        stars(at, m.last ? 9 : 3, ['#ffcb1f', '#ffffff', '#3fe0bb'], m.last ? 12 : 8);
        flash(at, m.last ? 0.46 : 0.2, '#3fe0bb');
        if (m.last) {
          ring(at, 1.9, 0.22, '#3fe0bb');
        }
        if (!who) {
          bits(at, 2, ['#c9b199', '#8f8296'], 0.08, 3, 5);
        }
      });
      // as long as they whirl nothing gets through
      back(p, [0, 0.04, 0.08, 0.12, 0.16], 3.7, 0.35, 1.2, (q) => {
        say(p, 'nunchucks_tok', q.p, { pitch: 1.6 });
        feel(p, null, 0.18);
        ring(q.p, 1.7, 0.22, '#ffcb1f');
        stars(q.p, 7, ['#ffcb1f', '#3fe0bb', '#ffffff'], 11);
      });
    },
    shots: { nunchucks_arc: streak('#7ff0d4', 1.9) },
    look: {
      s: 0.35,
      p: [0.44, -0.4, -0.84],
      m: [0, 1.3],
      fl: 0,
      one: 1,
      pose(v) {
        WHIRL.pose(v);
        if (v.fire) {
          v.o.rx += 0.14 * sin(v.t * 31);
          v.o.ry += 0.14 * cos(v.t * 31);
        }
      },
      draw(v, d) {
        v.o.y -= d * 0.5;
        v.o.rx += d * 0.9;
        v.o.rz += d * 3;
      },
      // a figure of eight, just because
      inspect(v, q, e) {
        v.o.x -= (0.16 + 0.1 * sin(q * PI * 8)) * e;
        v.o.y += (0.08 + 0.05 * sin(q * PI * 16)) * e;
        v.o.rx -= 0.2 * e;
        v.o.ry += 0.5 * sin(q * PI * 8) * e;
      },
    },
    hold: { p: [-0.4, 1.04, 0.36], s: 0.86, k: 0.1, one: 1, act: WHIRL.act },
    move: dangle,
    // bath chain through the air
    sound({ take }) {
      take(
        'nunchucks',
        0.17,
        (p) => {
          p.air(1500, 0.085, 1, { at: 0.6, q: 2.4 });
          p.ticks(4, 0.017, 5800, 0.9, { q: 8 });
          p.struck('steel', 4200, 0.35, { dl: 0.03, d: 0.05 });
        },
        0.5,
        { takes: 5, wild: 0.06 },
      );
    },
    sounds: {
      tok({ take }) {
        take(
          'nunchucks_tok',
          0.3,
          (p) => {
            p.struck('wood', 930, 1.3, { d: 1.1, hard: 2 });
            p.struck('flesh', 190, 0.5);
            p.struck('wood', 1240, 0.9, { dl: 0.06, hard: 2 });
            p.drops('steel', 4600, 4, 0.3, { dl: 0.075, gap: 0.035, d: 0.05 });
          },
          0.42,
          { takes: 5 },
        );
      },
    },
    limits: { lim: [0.05, 5], extra: 0.6 },
    duel: 2,
    puff: { c: '#ffffff', d: '#3fe0bb', v: 11, n: 2, s: 0.15, life: 0.2, wide: 5, cd: 0.18 },
  },

  // every hit is a chord. The last one is for the back row
  guitar: {
    cd: 0.42,
    kick: 3.5,
    shake: 0,
    punch: 0,
    range: 3.8,
    reach: 14,
    hit: 42,
    melee: 1,
    stand: 'plunger',
    fire(p, o, d, s, mine) {
      const m = GIG.step(p);
      if (!m.last) {
        return blow(p, o, d, s, mine, m, 3.7, 0.48, (at, who) => {
          const q = k.state(p),
            n = (q.riff = ((q.riff ?? -1) + 1) % RIFF.length);
          say(p, 'guitar_chord', at, { pitch: 2 ** (RIFF[n] / 12) });
          stars(at, 7, ['#ffffff', STAGE[n % 4]], 11);
          flash(at, 0.4, STAGE[n % 4]);
          ring(at, 1.9, 0.24, STAGE[n % 4]);
          crotchet(at, who ? 4 : 2, 5);
        });
      }
      sweep(p, o, d, s, mine, m.lag - 0.07, m.tilt, m.dir);
      breath(p, mine, m.cool);
      heave(p, m.lag - 0.1, 0.3);
      // on the knees across the stage
      k.after(p, 0.12, (p) => {
        if (mine && p.ground) {
          k.shove(p, k.V(-sin(p.yaw), 0, -cos(p.yaw)).multiplyScalar(11));
        }
      });
      for (let i = 0; i < 4; i++) {
        k.after(p, 0.14 + i * 0.05, (p) => {
          const at = k.V().copy(p.p);
          at.y += 0.15;
          stars(at, 3, ['#ffcb1f', '#ee2f78'], 6);
          k.smoke(at, { s: 0.2, c: '#fff0f7', c2: '#a35cff', op: 0.5, life: 0.4 });
        });
      }
      k.after(p, m.lag, (p) => encore(p, mine, m));
    },
    shots: { guitar_arc: streak('#ff8fc0', 2.4) },
    look: {
      s: 0.34,
      p: [0.44, -0.44, -0.86],
      m: [0, 1.9],
      fl: 0,
      pose: heavy(GIG),
      draw(v, d) {
        v.o.y -= d * 0.6;
        v.o.ry -= d * 1.6;
        v.o.rz += d * PI * 2;
      },
      // one lick for yourself
      inspect(v, q, e) {
        v.o.x -= 0.26 * e;
        v.o.y += 0.04 * e;
        v.o.ry -= 1.05 * e;
        v.o.rx += 0.75 * e;
        v.o.rz -= 0.25 * e;
        v.rh.y += 0.04 * sin(q * 70) * bump(q, 0.25, 0.8);
        v.lh.z -= 0.3 * e;
      },
    },
    hold: { p: [-0.3, 0.98, 0.34], s: 0.86, k: 0.1, act: GIG.act },
    move(b, m) {
      const w = exp(-m.act * 3) * +(m.act < 2.5) + bump(m.inspect || 0, 0.25, 0.8);
      b.strings.position.x = 0.012 * sin(m.t * 190) * w;
      b.strings.position.y = 0.009 * cos(m.t * 173) * w;
      hinge(b.whammy, 'x', 0.09 * sin(m.t * 27) * w, 0, 0.15, 1.76);
    },
    // a hand over the strings
    sound({ take }) {
      take(
        'guitar',
        0.3,
        (p) => {
          [
            [0, 1],
            [0.07, 0.7],
            [0.14, 0.9],
          ].forEach(([t, v], i) => {
            for (const f of [147, 220, 294]) {
              p.pluck(f * (i == 1 ? 1.5 : 1), 0.035, v, { dl: t, soft: 0.6 });
            }
            p.noise('bandpass', 1900, 1300, 0.02, v * 0.6, { dl: t, q: 2 });
          });
          p.drive(1.6);
        },
        0.6,
        { takes: 4 },
      );
    },
    sounds: {
      // two quick ones with the hand on the strings, then let it ring
      chord({ take }) {
        take(
          'guitar_chord',
          0.95,
          (p) => {
            for (const [t, d, v] of [
              [0, 0.07, 1],
              [0.095, 0.07, 0.8],
              [0.19, 0.8, 1],
            ]) {
              [110, 164.8, 220, 329.6].forEach((f, i) =>
                p.pluck(f, d, v * (i ? 0.6 : 0.9), { dl: t + i * 0.003, soft: 0.08 }),
              );
            }
            p.drive(5);
            p.cut('lowpass', 4200);
            p.struck('log', 130, 0.8, { d: 0.5 });
            p.crack(0.6, 2600);
            p.room('room', 0.2);
          },
          0.28,
        );
      },
      // everything on eleven, then the lever: down, and all the way up
      smash({ take, tail, dip }) {
        take(
          'guitar_smash',
          1.6,
          (p) => {
            [82.4, 123.5, 164.8, 247].forEach((f, i) => {
              p.pluck(f, 0.1, 1, { soft: 0.05 });
              p.tone('sawtooth', f * 2, f * 0.8, 0.5, 0.3, { dl: 0.13, stay: 0.5 });
              p.pluck(f * 2, 0.7, 0.5, { dl: 0.13 + i * 0.004, soft: 0 });
            });
            p.tone('sawtooth', 196, 1568, 0.6, 0.5, { dl: 0.64, a: 0.03, stay: 0.5, vib: [8, 26] });
            p.tone('sine', 1568, 3136, 0.55, 0.4, { dl: 0.8, a: 0.15, stay: 0.4 });
            p.drive(5);
            p.cut('lowpass', 5200);
            p.struck('log', 105, 1.6, { d: 1.2 });
            p.drop(46, 1, 0.3);
            p.struck('wood', 480, 1);
            p.crack(1, 2200);
            p.room('hall', 0.3);
          },
          0.5,
        );
        tail(0.4);
        dip(0.2, 0.7);
      },
    },
    limits: { lim: [0.1, 4], prio: 1.2, extra: 0.8 },
    duel: 2,
    puff: { c: '#ee2f78', d: '#ffcb1f', v: 12, n: 5, s: 0.2, life: 0.4, wide: 5, cd: 0.44 },
  },

  // held up it turns back whatever comes flying
  stopsign: {
    cd: 0.86,
    kick: 4,
    shake: 0.02,
    punch: 0,
    range: 4.3,
    reach: 13,
    hit: 46,
    melee: 1,
    stand: 'plunger',
    fire(p, o, d, s, mine) {
      const m = TRAFFIC.step(p);
      k.state(p).signT = k.G.time;
      heave(p, 0.17, 0.22);
      blow(p, o, d, s, mine, { ...m, dmg: 46, knock: 3, up: 0.1, feel: 0.42 }, 4.1, 0.2, (at, who) => {
        say(p, 'stopsign_clang', at, { pitch: who ? 1 : 1.16 });
        ring(at, 2.8, 0.3, '#ff5a4a');
        ring(at, 1.8, 0.2, '#ffffff');
        stars(at, 11, ['#ffffff', '#ffcb1f', '#ff5a4a'], 13);
        flash(at, 0.6, '#ff5a4a');
        bits(at, 6, ['#a9a4b3', '#837d90', '#58b947'], 0.12, 4, 6);
        if (who) {
          say(p, 'stopsign_skid', at);
          const low = k.V().copy(who.p);
          low.y += 0.15;
          fog(low, 7, '#ffffff', '#9a90ae', 0.3, 4);
        }
      });
    },
    // their legs listen to the sign for half a second, but not twice in a row
    onHit(p, d) {
      const q = k.state(p),
        t = k.G.time;
      if (d.by === d.to || (t - (q.haltT ?? -9) < 2.2 && t >= q.haltT)) {
        return;
      }
      q.haltT = t;
      k.slow(p, 0.9);
      for (let i = 0; i < 9; i++) {
        k.after(p, i * 0.055, (p) => {
          p.v.x *= 0.1;
          p.v.z *= 0.1;
        });
      }
    },
    shots: { stopsign_arc: streak('#ff7a6a', 2.9), stopsign_guard: shield },
    look: {
      s: 0.32,
      p: [0.47, -0.42, -0.86],
      m: [0, 1.9],
      fl: 0,
      pose(v) {
        heavy(TRAFFIC)(v);
        const b = bump(v.t - (k.state(k.G.self()).blockT ?? -9), 0, 0.25);
        v.o.z += 0.16 * b;
        v.o.rx -= 0.25 * b;
      },
      draw(v, d) {
        v.o.y -= d * 0.95;
        v.o.rx -= d * 0.3;
        v.o.rz += d * 0.5;
      },
      // and what does it say?
      inspect(v, q, e) {
        v.o.x -= 0.2 * e;
        v.o.rx += 0.25 * e;
        v.o.rz += PI * (ease((q - 0.15) / 0.2) + ease((q - 0.65) / 0.2));
        v.o.y += 0.04 * e;
      },
    },
    hold: { p: [-0.22, 0.96, 0.44], s: 0.84, k: 0.1, act: TRAFFIC.act },
    move(b, m) {
      const w = exp(-m.act * 3.2) * +(m.act < 2);
      hinge(b.plate, 'z', 0.03 * sin(m.t * 2.1) + 0.32 * sin(m.act * 47) * w, 0, -0.07, 1.78);
    },
    // a big sheet of tin in the wind
    sound({ take }) {
      take(
        'stopsign',
        0.62,
        (p) => {
          p.air(700, 0.3, 0.8, { at: 0.7 });
          p.tone('triangle', 235, 372, 0.42, 0.9, { a: 0.14, vib: [12, 90], fm: [1.34, 0.6, 1] });
          p.struck('tin', 560, 0.8, { dl: 0.05, rub: 0.3, d: 1.5 });
        },
        0.42,
      );
    },
    sounds: {
      // the plate has one loose bolt
      clang({ take, dip }) {
        take(
          'stopsign_clang',
          1.1,
          (p) => {
            p.crack(1, 3000);
            p.struck('tin', 205, 1.5, { d: 0.7, hard: 2 });
            p.struck('flesh', 110, 0.8, { d: 1.5 });
            [0.11, 0.21, 0.3, 0.38, 0.45, 0.51, 0.56].forEach((t, i) => {
              p.struck('tin', i % 2 ? 905 : 560, 1.5 * 0.84 ** i, { dl: t, d: 0.5, hard: 2 });
              p.struck('steel', 2600, 0.3 * 0.8 ** i, { dl: t, d: 0.05 });
            });
          },
          0.55,
        );
        dip(0.4, 0.4);
      },
      // four tyres on dry road
      skid({ take }) {
        take(
          'stopsign_skid',
          0.45,
          (p) => {
            p.noise('bandpass', 2350, 1750, 0.34, 1, { a: 0.02, q: 9, stay: 0.5, flut: [37, 0.6] });
            p.tone('sawtooth', 1130, 840, 0.34, 0.3, { a: 0.02, stay: 0.5, vib: [29, 55] });
            p.noise('bandpass', 700, 500, 0.34, 0.5, { a: 0.03, grain: 900 });
          },
          0.13,
        );
      },
      block({ take }) {
        take(
          'stopsign_block',
          0.8,
          (p) => {
            p.crack(0.8, 4600);
            p.struck('brass', 1480, 1, { d: 0.35, hard: 2 });
            p.struck('glass', 2100, 0.3, { d: 0.5 });
            p.air(2400, 0.26, 0.7, { dl: 0.05, at: 0.15, edge: 1 });
          },
          0.27,
        );
      },
    },
    limits: { prio: 1.2, reach: 18, extra: 0.8 },
    duel: 2,
    puff: { c: '#ffffff', d: '#ff5a4a', v: 10, n: 6, s: 0.26, life: 0.35, wide: 7, cd: 0.8 },
  },

  // the party is over when it says so
  glowstick: {
    cd: 0.3,
    kick: 2.5,
    shake: 0,
    punch: 0,
    range: 3.8,
    reach: 13,
    hit: 34,
    melee: 1,
    stand: 'plunger',
    fire(p, o, d, s, mine) {
      const m = RAVE.step(p);
      blow(p, o, d, s, mine, m, 3.7, 0.48, (at) => {
        const c = hueOf(0),
          c2 = hueOf(0.33);
        let pitch3;
        if (m.last) {
          pitch3 = 0.75;
        } else if (m.dir > 0) {
          pitch3 = 1;
        } else {
          pitch3 = 1.19;
        }
        say(p, 'glowstick_zap', at, { pitch: pitch3 });
        stars(at, m.last ? 14 : 8, ['#ffffff', c, c2], m.last ? 15 : 11);
        flash(at, m.last ? 0.7 : 0.4, c);
        ring(at, m.last ? 3.2 : 1.9, 0.26, c);
        if (m.last) {
          ring(at, 2, 0.2, c2);
        }
        k.burst(k.puff, at, m.last ? 8 : 4, 5, 5, (i) => ({
          s: k.rr(0.08, 0.2),
          c: i % 2 ? c : c2,
          c2: '#ffffff',
          g: 5,
          life: 0.45,
        }));
      });
      // sparks stay where the tip went by
      for (let i = 0; i < 5; i++) {
        k.after(p, max(0, m.lag - 0.04) + i * 0.02, (p) => {
          const a = (i / 4 - 0.5) * 1.9 * m.dir,
            c = cos(m.tilt),
            at = k.aimOf(p, k.V()),
            r = k.V(-at.z, 0, at.x).normalize();
          k
            .eyeOf(p, at.multiplyScalar(2))
            .addScaledVector(k.aimOf(p, k.V()), 2.1)
            .addScaledVector(r, -sin(a) * 1.7 * c).y -= 0.35 + sin(a) * 1.5 * sin(m.tilt);
          k.puff(at, { s: 0.13, c: hueOf(i * 0.07), c2: '#ffffff', life: 0.4, grow: -0.1 });
        });
      }
    },
    shots: {
      // the trail takes its time to go out
      glowstick_arc: {
        ...arc,
        step(s) {
          const o = k.owner(s);
          if (!o?.alive || s.t > s.lag + 0.5) {
            return k.drop(s);
          }
          k.eyeOf(o, s.p).y -= 0.4 * o.scale;
        },
        draw(s) {
          arc.draw(s);
          const q = (s.t - s.lag) / 0.5;
          if (q > 0) {
            s.g.m.forEach((m, i) => {
              m.material.opacity = (i ? 0.75 : 0.6) * (1 - q) ** 1.5;
              if (i) {
                hue(m.material.color, q * 0.25);
              }
            });
          }
        },
      },
    },
    look: {
      s: 0.36,
      p: [0.45, -0.42, -0.84],
      m: [0, 2.1],
      fl: 0,
      one: 1,
      pose: heavy(RAVE),
      draw(v, d) {
        v.o.y -= d * 0.45;
        v.o.rx += d * 0.5;
        v.o.rz -= d * 0.8;
        if (d > 0.6) {
          drawn = true;
        }
        power = ramp(1 - d, 0.3, 0.95);
        if (drawn && d < 0.55) {
          drawn = false;
          k.sound('glowstick_on', k.G.self().p, { own: true });
        }
      },
      // conduct the lights
      inspect(v, q, e) {
        v.o.x -= (0.16 + 0.08 * sin(q * 15)) * e;
        v.o.y += 0.08 * e;
        v.o.ry += 0.7 * sin(q * 15) * e;
        v.o.rz += 1.1 * cos(q * 15) * e;
        v.o.rx -= 0.15 * e;
      },
    },
    hold: { p: [-0.38, 1, 0.34], s: 0.9, k: 0.1, one: 1, act: RAVE.act },
    move(b, m) {
      const g = glowing(),
        t = k.G.time;
      hue(g.rod.color);
      hue(g.halo.color);
      g.halo.opacity = 0.2 + 0.05 * sin(t * 23) + 0.03 * sin(t * 57);
      if (!b.halo) {
        const T = k.THREE;
        b.born = m.t;
        b.halo = new T.Mesh(
          k.shared('halo', () => new T.CapsuleGeometry(0.24, 1.5, 4, 12).rotateX(PI / 2).translate(0, 0, 1.3)),
          g.halo,
        );
        b.halo.frustumCulled = false;
        b.rod.add(b.halo);
        if (m.first) {
          b.halo.onBeforeRender = b.rod.onBeforeRender;
          b.halo.onAfterRender = b.rod.onAfterRender;
        } else {
          k.sound('glowstick_on', b.rod.getWorldPosition(k.V()), { vol: 0.5 });
        }
      }
      b.rod.material = g.rod;
      const q = m.first ? power : ramp(m.t - b.born, 0, 0.35),
        s = max(0.02, q * (1 + 0.12 * bump(q, 0.6, 1)));
      for (const o of [b.rod, b.shine]) {
        o.scale.set(min(1, s * 2.5), min(1, s * 2.5), s);
        o.position.z = ROOT * (1 - s);
      }
      // mine hums, higher when it moves
      if (m.first && m.dt && (t - hum > 0.1 || t < hum)) {
        hum = t;
        k.sound('glowstick_hum', k.G.self().p, { own: true, pitch: 1 + 0.8 * bump(m.act, 0, 0.32) });
      }
    },
    // it goes by: up on the way here, down on the way off
    sound({ take }) {
      take(
        'glowstick',
        0.4,
        (p) => {
          p.tone('triangle', 96, 290, 0.15, 1, { a: 0.05, stay: 0.9, fm: [1, 0.5, 0.5] });
          p.tone('triangle', 290, 72, 0.26, 1, { dl: 0.15, fm: [1, 0.5, 0.1] });
          p.tone('sine', 2093, 3136, 0.12, 0.2, { a: 0.05, stay: 0.5 });
          p.tone('sine', 3136, 1568, 0.2, 0.16, { dl: 0.14 });
        },
        0.5,
        { takes: 4 },
      );
    },
    sounds: {
      // a shock and a little fanfare
      zap({ take }) {
        take(
          'glowstick_zap',
          0.75,
          (p) => {
            p.crack(1, 5400);
            p.tone('sawtooth', 2400, 150, 0.1, 0.9, { fm: [2.7, 1.6, 0.4] });
            p.noise('highpass', 4200, 3000, 0.2, 0.8, { grain: 700 });
            p.struck('flesh', 140, 0.6);
            p.notes('triangle', 660, [0, 4, 7, 12, 16], 0.05, 0.13, 0.8, { dl: 0.055 });
            p.struck('glass', 2640, 0.4, { dl: 0.255, d: 0.6 });
            p.room('room', 0.25);
          },
          0.45,
        );
      },
      // the switch, the light finds its way up, and the bulb
      on({ take }) {
        take(
          'glowstick_on',
          0.9,
          (p) => {
            p.part('clack', 0.8, { size: 1.3 });
            p.tone('sawtooth', 46, 190, 0.34, 0.7, { dl: 0.05, a: 0.06, fm: [1, 0.8, 0.4], flut: [50, 0.5] });
            p.tone('sine', 380, 1760, 0.32, 0.35, { dl: 0.05, a: 0.12 });
            p.noise('bandpass', 1100, 5200, 0.3, 0.5, { dl: 0.05, a: 0.14, q: 3 });
            p.struck('glass', 1760, 1, { dl: 0.36, d: 1 });
          },
          0.32,
        );
      },
      hum({ whirr }) {
        whirr({
          f: 98,
          v: 0.1,
          parts: [
            ['sawtooth', 1, 0.7],
            ['sawtooth', 1.507, 0.35],
            ['sine', 4, 0.2],
          ],
          lp: 900,
          hold: 0.24,
          down: 0.3,
          up: 0.05,
        });
      },
    },
    limits: { lim: [0.08, 4], prio: 1.1, extra: 0.8, feel: 'zap' },
    duel: 2,
    puff: { c: '#5dffb0', d: '#ff6ae0', v: 12, n: 5, s: 0.2, life: 0.4, wide: 5, cd: 0.32 },
  },
};
// The axe turns round. Hits on the way out do not count for the way back
function home(s) {
  s.state = 2;
  s.at = s.t;
  s.beat = 0;
  if (s.stuck) {
    k.sound('axe_catch', s.p, { pitch: 0.7, vol: 0.6 });
  }
}
