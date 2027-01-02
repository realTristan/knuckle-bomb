// Procedural monke animator. Standalone: the game, the locker and the podium all use it.
//
//   const body=G.assets.body(char,fit), anim=makeAnim(body);
//   parent.add(body);                 // parent holds position, yaw and player scale. anim owns body position, rotation and scale
//   anim.hold.add(gun);               // the gun rides in anim.hold, anim.gun='minigun' picks the grip
//   anim.hold2.add(other);            // the left one of a pair
//   anim.update(dt,state);            // every frame
//
// state (reuse one object, every field is optional): v velocity Vector3, yaw, pitch, fire bool, gun key or null, scale,
//   move 'ground'|'air'|'slide'|'climb'|'jet'|'slam'|'ride'|'swim', steer -1..1,
//   beat 0..1 phase of the music, dances lock to it,
//   dance a name from DANCES, or one is picked,
//   fx null|'stun'|'ice'|'bubble'|'dance'   play null|'victory'|'sad'|'rest' (rest = idle with the gun lowered)
// one shots: hit(x,z,power,head) direction of the blow in the world, recoil(side), reload(sec), toss(), fling(point,parent),
//   emote(name), spawn(), die(), revive(), pop(power) squash kick
// reads: step -1|0|1 the foot that landed this frame, dying 0..1
import * as THREE from 'three';
import { MORE } from './guns/index.ts';
import { WEAPONS, clamp } from './core.ts';
import type { Animator } from './types/core.ts';
import { dancePoses } from './extras/dances.ts';
const Q = () => new THREE.Quaternion(),
  V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const cl = clamp,
  mix = (a, b, t) => a + (b - a) * t,
  ss = (x, a, b) => {
    x = cl((x - a) / (b - a), 0, 1);
    return x * x * (3 - 2 * x);
  };
const sin = Math.sin,
  cos = Math.cos,
  PI = Math.PI,
  TAU = PI * 2;
export const EMOTES = ['wave', 'flex', 'laugh', 'point', 'clap', 'flip', 'groove', 'twist', 'floss', 'disco'];
const EM_T = {
  wave: 1.9,
  flex: 1.9,
  laugh: 1.9,
  point: 1.6,
  clap: 1.8,
  flip: 0.95,
  groove: 3.4,
  twist: 3.4,
  floss: 3.4,
  disco: 3.4,
};

// channels of a pose
const HP = 0,
  HR = 3,
  CR = 6,
  HD = 9,
  HA = 12,
  HG = 18,
  FT = 20,
  AIM = 28,
  AIML = 29,
  UP = 30,
  N = 31;
// hands are metres from the shoulder in chest space (HG=1 means flat space, for hands on the floor). side 0 is the right (-x), 1 the left (+x)
// UP is where a carried gun points: -1 down, 0 ahead, 1 up, 2 slung on the back
// feet are metres from where they stand, plus toe pitch. head rotation is flat space so it stays level
const P = new Float32Array(N),
  A = new Float32Array(N);
const hand = (i, out, y, z, g = 0) => {
  const o = HA + i * 3;
  P[o] = (i ? 1 : -1) * out;
  P[o + 1] = y;
  P[o + 2] = z;
  P[HG + i] = g;
};
const foot = (i, out, y, z, pitch = 0) => {
  const o = FT + i * 4;
  P[o] = (i ? 1 : -1) * out;
  P[o + 1] = y;
  P[o + 2] = z;
  P[o + 3] = pitch;
};
const set3 = (o, x, y, z) => {
  P[o] = x;
  P[o + 1] = y;
  P[o + 2] = z;
};

const MOVING = {
  idle(a, t) {
    const b = sin(t * 2.1),
      lk = a.look;
    set3(HP, sin(t * 0.7) * 0.02, -0.035 + b * 0.014, 0);
    set3(HR, 0, 0, sin(t * 0.7) * 0.025);
    set3(CR, 0.05 + b * 0.025, lk * 0.12, 0);
    set3(HD, -a.pitch * 0.55 + b * 0.015, lk, sin(t * 0.9) * 0.04);
    for (let i = 0; i < 2; i++) {
      hand(i, 0.3, -0.56 + b * 0.02, 0.2);
      foot(i, 0.03, 0, i ? 0.04 : -0.03);
    }
    P[AIM] = a.rest ? 0 : 1;
    P[AIML] = a.rest ? 0 : 1;
    P[UP] = -0.35;
  },
  // feet stay planted: the standing foot slides back at exactly the speed the body moves forward
  run(a) {
    const k = ss(a.spd, 3, 9),
      d = a.duty,
      A_ = a.reach,
      dx = a.dx,
      dz = a.dz,
      lift = mix(0.16, 0.42, k) * (a.heavy ? 1.5 : 1);
    for (let i = 0; i < 2; i++) {
      const f = (a.ph + i * 0.5) % 1;
      let o,
        y = 0,
        r = 0;
      if (f < d) {
        o = A_ * (1 - (2 * f) / d);
      } else {
        const u = (f - d) / (1 - d);
        o = -A_ * cos(u * PI);
        y = lift * sin(u * PI);
        r = mix(0.9, -0.45, u) * k * dz;
      }
      foot(i, 0, y, 0, r);
      P[FT + i * 4] += dx * o;
      P[FT + i * 4 + 2] += dz * o;
      const s = -sin((a.ph + i * 0.5) * TAU + 0.9);
      hand(
        i,
        0.3 + 0.05 * k,
        mix(-0.52, -0.32, k) + Math.max(0, s) * 0.16 * k,
        (0.12 + s * mix(0.25, 0.46, k)) * (dz < -0.2 ? 0.6 : 1),
      );
    }
    const bob = -cos(a.ph * 2 * TAU + 0.6),
      tw = cos(a.ph * TAU) * 0.22 * k;
    set3(HP, 0, -0.07 - 0.05 * k + bob * mix(0.025, 0.065, k), 0);
    const turn = a.turn;
    set3(HR, (0.1 + 0.16 * k) * dz, turn + tw, -0.14 * k * dx - sin(a.ph * TAU) * 0.05);
    set3(CR, 0.1 * k * dz, -turn - tw * 2, 0);
    set3(HD, -a.pitch * 0.55, 0, -0.06 * dx);
    P[AIM] = 1;
    P[AIML] = 1;
    P[UP] = -0.2;
  },
  // knuckle gallop: knuckles plant, feet swing through between them
  gallop(a) {
    const A_ = a.reach;
    for (let i = 0; i < 2; i++) {
      let f = (a.ph + (i ? 0.07 : 0)) % 1,
        o,
        y = 0,
        r = 0;
      const d = a.duty;
      if (f < d) {
        o = A_ * (1 - (2 * f) / d);
      } else {
        const u = (f - d) / (1 - d);
        o = -A_ * cos(u * PI);
        y = 0.34 * sin(u * PI);
        r = mix(1, -0.5, u);
      }
      foot(i, 0.06, y, o + 0.02, r);
      f = (a.ph + 0.5 + (i ? 0.07 : 0)) % 1;
      if (f < d) {
        o = A_ * (1 - (2 * f) / d);
        y = 0;
      } else {
        const u = (f - d) / (1 - d);
        o = -A_ * cos(u * PI);
        y = 0.5 * sin(u * PI);
      }
      hand(i, 0.16, a.floorHand + y, o + 0.62, 1);
    }
    const w = sin(a.ph * TAU);
    set3(HP, 0, -0.13 + 0.1 * sin(a.ph * 2 * TAU + 0.4), -0.16);
    set3(HR, 0.62 + w * 0.2, 0, a.dx * -0.2);
    set3(CR, 0.2 - w * 0.16, 0, 0);
    set3(HD, -0.05 - a.pitch * 0.5 + w * 0.05, 0, 0);
    P[AIM] = 0;
    P[AIML] = 0;
    P[UP] = 2;
  },
  rise(a) {
    set3(HP, 0, 0.02, 0);
    set3(HR, 0.06 + a.lz * 0.02, 0, -a.lx * 0.02);
    set3(CR, -0.14, 0, 0);
    set3(HD, -0.12 - a.pitch * 0.55, 0, 0);
    hand(0, 0.5, 0.1, 0.3);
    hand(1, 0.52, 0.42, 0.2);
    foot(0, 0.02, 0.3, 0.3, 0.3);
    foot(1, 0.06, 0.02, -0.28, 1);
    P[AIM] = 1;
    P[AIML] = 0.0;
    P[UP] = 0.2;
  },
  fall(a, t) {
    const f = ss(-a.vy, 2, 16),
      w = t * mix(9, 19, f);
    set3(HP, 0, 0, 0);
    set3(HR, 0.1 + a.lz * 0.015, 0, sin(t * 6) * 0.05);
    set3(CR, 0.06, 0, 0);
    set3(HD, 0.15 - a.pitch * 0.55, 0, sin(t * 7) * 0.06);
    for (let i = 0; i < 2; i++) {
      const q = w + i * PI;
      hand(i, 0.56 + 0.1 * cos(q), 0.34 + 0.22 * sin(q), 0.1 + 0.25 * cos(q) * f);
      foot(i, 0.1, 0.2 + 0.1 * sin(q + 1), 0.14 * sin(q) + 0.05, 0.5);
    }
    P[AIM] = 1;
    P[AIML] = 0;
    P[UP] = 0.3;
  },
  land(a) {
    set3(HP, 0, -0.3 * a.landK, -0.04);
    set3(HR, 0.3 * a.landK, 0, 0);
    set3(CR, 0.25 * a.landK, 0, 0);
    set3(HD, 0.1, 0, 0);
    const g = a.slammed ? 1 : 0;
    for (let i = 0; i < 2; i++) {
      hand(i, g ? 0.1 : 0.5, g ? a.floorHand : -0.35, g ? 0.5 : 0.05, g);
      foot(i, 0.16, 0, i ? 0.08 : -0.05);
    }
    P[AIM] = g ? 0 : 1;
    P[AIML] = g ? 0 : 0.5;
    P[UP] = g * 2;
  },
  slide(a, t) {
    const w = sin(t * 13) * 0.02;
    set3(HP, 0, -0.43 + w, -0.12);
    set3(HR, -0.52, 0, 0.1);
    set3(CR, 0.28, 0.1, 0);
    set3(HD, -0.02 - a.pitch * 0.5, 0, -0.08);
    hand(0, 0.35, -0.3, 0.35);
    hand(1, 0.5, -0.62, -0.28, 1);
    foot(0, 0.02, 0.1 + w, 0.62, -0.5);
    foot(1, 0.1, 0.03, 0.3, -0.15);
    P[AIM] = 1;
    P[AIML] = 0;
    P[UP] = 0;
  },
  climb(a) {
    const q = a.climbPh * TAU;
    set3(HP, sin(q) * 0.05, sin(q * 2) * 0.04, 0.1);
    set3(HR, 0.04, sin(q) * 0.16, -sin(q) * 0.1);
    set3(CR, -0.08, 0, 0);
    set3(HD, -0.3 - a.pitch * 0.3, 0, sin(q) * 0.06);
    for (let i = 0; i < 2; i++) {
      const s = sin(q + i * PI),
        c = Math.max(0, cos(q + i * PI));
      hand(i, 0.12, 0.46 + 0.36 * s, 0.52 - 0.22 * c);
      foot(i, 0.14, 0.34 - 0.24 * s, 0.3 - 0.14 * c, -0.5);
    }
    P[AIM] = 0;
    P[AIML] = 0;
    P[UP] = 2;
  },
  jet(a, t) {
    const b = ss(a.vy, 2, 8),
      h = sin(t * 5),
      fx = cl(0.1 + a.lz * 0.06, -0.45, 0.8),
      sx = cl(a.lx * 0.05, -0.5, 0.5);
    set3(HP, 0, h * 0.03, 0);
    set3(HR, fx * (1 - 0.4 * b), 0, -sx);
    set3(CR, -0.1 - fx * 0.3, 0, sx * 0.3);
    set3(HD, -0.08 * b - a.pitch * 0.55, 0, -sx * 0.2);
    hand(0, 0.4, -0.2, 0.3);
    hand(1, 0.62 + 0.04 * h, mix(-0.12, -0.5, b), mix(0.16, -0.2, b));
    foot(0, 0.0, mix(0.34, 0.1, b) + h * 0.04, -0.42 - 0.1 * b, mix(1, 1.2, b));
    foot(1, 0.05, mix(0.16, 0.02, b) - h * 0.05, -0.24 - 0.24 * b, mix(0.9, 1.2, b));
    P[AIM] = 1;
    P[AIML] = a.fireW;
    P[UP] = 0.1;
  },
  slam() {
    set3(HP, 0, 0.05, 0);
    set3(HR, 0.5, 0, 0);
    set3(CR, 0.25, 0, 0);
    set3(HD, 0.3, 0, 0);
    for (let i = 0; i < 2; i++) {
      hand(i, -0.12, 0.72, 0.35);
      foot(i, 0.08, 0.46, 0.16, 0.7);
    }
    P[AIM] = 0;
    P[AIML] = 0;
    P[UP] = 2;
  },
  ride(a, t) {
    const s = a.steer;
    set3(HP, 0, -0.3 + sin(t * 23) * 0.008, -0.06);
    set3(HR, -0.1, 0, -s * 0.08);
    set3(CR, 0.16, s * 0.08, 0);
    set3(HD, -a.pitch * 0.5, s * 0.3, -s * 0.1);
    for (let i = 0; i < 2; i++) {
      hand(i, -0.14, -0.24 + (i ? -1 : 1) * s * 0.2, 0.64);
      foot(i, 0.06, 0.2, 0.5, -0.4);
    }
    P[AIM] = 0;
    P[AIML] = 0;
    P[UP] = 2;
  },
  // upright in the water: the arms scull, the legs whisk
  tread(a, t) {
    const q = t * 4.4;
    set3(HP, 0, 0.3 + sin(t * 1.9) * 0.05, 0); // high enough to keep the gun dry
    set3(HR, 0.1 + a.lz * 0.02, sin(q) * 0.06, sin(t * 1.3) * 0.05 - a.lx * 0.02);
    set3(CR, -0.05, 0, 0);
    set3(HD, -0.06 - a.pitch * 0.55, 0, sin(t * 1.9) * 0.05);
    for (let i = 0; i < 2; i++) {
      const p = q + i * PI;
      hand(i, 0.62 + 0.16 * cos(q), -0.14 + 0.07 * sin(q * 2), 0.3 + 0.2 * sin(q));
      foot(i, 0.2 + 0.14 * cos(p), 0.24 + 0.1 * sin(p), 0.2 * sin(p), 0.7);
    }
    P[AIM] = 1;
    P[AIML] = a.fireW;
    P[UP] = 0.3;
  },
  // Crawl: the whole body lies down (a.lean), so up is ahead here and the back is where the sky is.
  // The arms go round, the shoulders roll with them, the feet flutter
  swim(a) {
    const q = a.swimPh * TAU,
      back = a.lean < 0 ? -1 : 1,
      slow = ss(a.spd, 1, 6);
    set3(HP, 0, 0, 0);
    set3(HR, 0.05, sin(q) * 0.42 * slow, 0);
    set3(CR, -0.12 * back, sin(q) * 0.2 * slow, 0);
    set3(HD, cl(-a.lean * 0.8 - a.pitch * 0.5, -1.25, 1), sin(q) * 0.25 * slow, 0);
    for (let i = 0; i < 2; i++) {
      const p = back * q + i * PI,
        s = sin(p),
        c = cos(p),
        f = q * 3 + i * PI;
      hand(i, 0.2 + 0.3 * Math.max(0, -s), 0.16 + 0.78 * c, s > 0 ? 0.5 * s : 0.34 * s);
      foot(i, 0.04, 0.1 + 0.08 * sin(f), 0.3 * sin(f) - 0.05, 1.15 + 0.3 * sin(f + 1));
    }
    P[AIM] = a.fireW;
    P[AIML] = 0;
    P[UP] = 0.95;
  },
  stun(a, t) {
    const q = t * 5;
    set3(HP, sin(q) * 0.07, -0.1, cos(q) * 0.05);
    set3(HR, 0.1 + cos(q) * 0.1, 0, sin(q) * 0.13);
    set3(CR, 0.22, sin(q * 0.5) * 0.2, 0);
    set3(HD, 0.25 + cos(q) * 0.25, 0, sin(q) * 0.32);
    for (let i = 0; i < 2; i++) {
      hand(i, 0.24 + sin(q + i) * 0.08, -0.62, 0.18 + cos(q) * 0.1);
      foot(i, 0.1, 0, i ? 0.1 : -0.08);
    }
    P[AIM] = 0;
    P[AIML] = 0;
    P[UP] = -0.25;
  },
  ice(a, t) {
    const j = sin(t * 61) * 0.022,
      k = sin(t * 53 + 1) * 0.022;
    set3(HP, j, -0.12, k);
    set3(HR, 0.12, j * 2, k);
    set3(CR, 0.2, k * 2, 0);
    set3(HD, 0.16 + k, j * 3, j);
    for (let i = 0; i < 2; i++) {
      hand(i, -0.22, -0.28 + j, 0.42 + k);
      foot(i, -0.06, 0, 0);
    }
    P[AIM] = 0;
    P[AIML] = 0;
    P[UP] = 2;
  },
  bubble(a, t) {
    set3(HP, 0, 0, 0);
    set3(HR, 0.1, 0, 0);
    set3(CR, 0, sin(t * 2) * 0.2, 0);
    set3(HD, 0, sin(t * 1.7) * 0.4, sin(t * 2.3) * 0.2);
    for (let i = 0; i < 2; i++) {
      const q = t * 4.2 + i * PI;
      hand(i, 0.55, 0.2 + 0.3 * sin(q), 0.2 + 0.25 * cos(q));
      foot(i, 0.22, 0.28 + 0.12 * sin(q + 1), 0.28 * cos(q), 0.5);
    }
    P[AIM] = 0;
    P[AIML] = 0;
    P[UP] = 0.2;
  },
  dead() {
    set3(HP, 0, 0.05, 0);
    set3(HR, -0.25, 0, 0);
    set3(CR, -0.3, 0, 0);
    set3(HD, -0.55, 0, 0.15);
    hand(0, 0.72, 0.5, 0.1);
    hand(1, 0.76, 0.62, 0.05);
    foot(0, 0.42, 0.32, 0.3, 0.4);
    foot(1, 0.46, 0.24, -0.2, 0.6);
    P[AIM] = 0;
    P[AIML] = 0;
    P[UP] = 0.5;
  },
  victory(a, t) {
    const q = t * 7.5,
      h = Math.abs(sin(q * 0.5));
    set3(HP, 0, h * 0.2 - 0.08, 0);
    set3(HR, -0.05, sin(q * 0.25) * 0.25, 0);
    set3(CR, -0.16, 0, sin(q * 0.5) * 0.1);
    set3(HD, -0.2, 0, sin(q * 0.5) * 0.12);
    for (let i = 0; i < 2; i++) {
      hand(i, 0.72, 0.62 + 0.12 * sin(q + i * PI), 0.06);
      foot(i, 0.08, Math.max(0, h * 0.24 - 0.05) + (i ? 0.05 : 0) * h, 0, h * 0.5);
    }
    P[AIM] = 0;
    P[AIML] = 0;
    P[UP] = 2;
  },
  sad(a, t) {
    const b = sin(t * 1.5),
      k = Math.max(0, sin(t * 1.9));
    set3(HP, 0, -0.11 + b * 0.01, -0.03);
    set3(HR, 0.1, 0, 0.03);
    set3(CR, 0.38 + b * 0.03, 0, 0);
    set3(HD, 0.62 + b * 0.04, sin(t * 0.95) * 0.25, 0);
    for (let i = 0; i < 2; i++) {
      hand(i, 0.06, -0.7, 0.2 + b * 0.02);
    }
    foot(0, 0, 0, 0);
    foot(1, 0, 0.05 * k, 0.24 * k, 0.3 * k);
    P[AIM] = 0;
    P[AIML] = 0;
    P[UP] = 2;
  },
};
// emotes and dances. t is the time since it began (dances: beats)
const PLAYING = {
  wave(a, t) {
    const w = sin(t * 13);
    set3(HP, 0, -0.04, 0);
    set3(HR, 0, 0, 0.08);
    set3(CR, 0, 0, 0.06);
    set3(HD, -0.06, 0, 0.16 + w * 0.03);
    hand(0, 0.28, -0.56, 0.15);
    hand(1, 0.74 + w * 0.2, 0.56 - w * 0.06, 0.14);
    foot(0, 0.04, 0, 0);
    foot(1, 0.06, 0, 0);
    P[AIM] = 0;
    P[AIML] = 0;
    P[UP] = -0.5;
  },
  flex(a, t) {
    const b = sin(t * 9) * 0.04,
      tw = sin(t * 3.4) * 0.4;
    set3(HP, 0, -0.12 + b, 0);
    set3(HR, 0, tw, 0);
    set3(CR, -0.1, 0, tw * 0.3);
    set3(HD, -0.05, tw * 0.3, 0);
    for (let i = 0; i < 2; i++) {
      hand(i, 0.5, 0.34 + b * 1.5, 0.1);
      foot(i, 0.16, 0, i ? 0.06 : -0.06);
    }
    P[AIM] = 0;
    P[AIML] = 0;
    P[UP] = 2;
  },
  laugh(a, t) {
    const h = Math.abs(sin(t * 11));
    set3(HP, 0, -0.1 + h * 0.05, 0);
    set3(HR, 0.06, 0, 0);
    set3(CR, -0.12 + h * 0.14, 0, 0);
    set3(HD, -0.35 + h * 0.22, 0, sin(t * 5) * 0.1);
    hand(0, -0.16, -0.46, 0.44);
    hand(1, -0.1, -0.42, 0.46);
    foot(0, 0.08, 0, 0);
    foot(1, 0.08, 0, 0);
    P[AIM] = 0;
    P[AIML] = 0;
    P[UP] = 2;
  },
  point(a, t) {
    const p = ss(t, 0, 0.18),
      h = sin(t * 10);
    set3(HP, 0, -0.08 + h * 0.015, 0.05 * p);
    set3(HR, 0.05, -0.3 * p, 0);
    set3(CR, 0.1, -0.2 * p, 0);
    set3(HD, h * 0.05, 0, 0.1);
    hand(0, 0.2, -0.48, -0.1);
    hand(1, -0.05, mix(-0.3, 0.02, p) + h * 0.03, 0.86 * p);
    foot(0, 0.05, 0, -0.16);
    foot(1, 0.03, 0, 0.2);
    P[AIM] = 0;
    P[AIML] = 0;
    P[UP] = -0.4;
  },
  clap(a, t) {
    const c = Math.abs(sin(t * 11));
    set3(HP, 0, -0.06 + c * 0.03, 0);
    set3(HR, 0, sin(t * 2.7) * 0.1, 0);
    set3(CR, 0.02, 0, 0);
    set3(HD, -0.1, 0, sin(t * 5.5) * 0.1);
    for (let i = 0; i < 2; i++) {
      hand(i, -0.3 + c * 0.3, 0.0, 0.58);
      foot(i, 0.05, 0, 0);
    }
    P[AIM] = 0;
    P[AIML] = 0;
    P[UP] = 2;
  },
  flip(a, t) {
    const u = cl(t / 0.8, 0, 1),
      tk = sin(u * PI);
    set3(HP, 0, 0, 0);
    set3(HR, 0, 0, 0);
    set3(CR, 0.3 * tk, 0, 0);
    set3(HD, 0.2 * tk, 0, 0);
    for (let i = 0; i < 2; i++) {
      hand(i, 0.3 - 0.3 * tk, mix(-0.3, -0.35, tk), 0.2 + 0.3 * tk);
      foot(i, 0, 0.4 * tk, 0.2 * tk, 0.4 * tk);
    }
    P[AIM] = 0;
    P[AIML] = 0;
    P[UP] = 2;
  },
  groove(a, t) {
    const q = t * 8.4,
      b = Math.abs(cos(q * 0.5)),
      s = sin(q * 0.5);
    set3(HP, s * 0.08, -0.16 * b, 0);
    set3(HR, 0, s * 0.22, -s * 0.1);
    set3(CR, 0.05, -s * 0.3, s * 0.1);
    set3(HD, 0.12 * b, 0, -s * 0.16);
    for (let i = 0; i < 2; i++) {
      const k = Math.max(0, i ? s : -s);
      hand(i, 0.42 + 0.25 * k, -0.12 + 0.72 * k, 0.3 - 0.15 * k);
      foot(i, 0.1, 0.17 * k, 0, 0.3 * k);
    }
    P[AIM] = 0;
    P[AIML] = 0;
    P[UP] = 2;
  },
  twist(a, t) {
    const s = sin(t * 8.4);
    set3(HP, 0, -0.17 + 0.05 * cos(t * 16.8), 0);
    set3(HR, 0, s * 0.65, 0);
    set3(CR, 0.1, -s * 1, 0);
    set3(HD, 0, -s * 0.12, sin(t * 4.2) * 0.14);
    for (let i = 0; i < 2; i++) {
      hand(i, 0.3, -0.3, 0.34 + (i ? -s : s) * 0.25);
      foot(i, 0.1, Math.max(0, i ? s : -s) * 0.06, (i ? s : -s) * 0.1, 0.2);
    }
    P[AIM] = 0;
    P[AIML] = 0;
    P[UP] = 2;
  },
  floss(a, t) {
    const q = t * 9,
      s = sin(q),
      front = sin(q * 0.5) > 0 ? 1 : -1;
    set3(HP, -s * 0.15, -0.08, 0);
    set3(HR, 0, 0, s * 0.13);
    set3(CR, 0, 0, -s * 0.2);
    set3(HD, 0, 0, -s * 0.05);
    for (let i = 0; i < 2; i++) {
      hand(i, 0, -0.6, 0.34 * (i ? front : -front));
      P[HA + i * 3] = s * 0.72;
      foot(i, 0.08, 0, 0);
    }
    P[AIM] = 0;
    P[AIML] = 0;
    P[UP] = 2;
  },
  disco(a, t) {
    const q = t * 4.2,
      p = ss(sin(q), -0.35, 0.35),
      b = Math.abs(sin(q * 2));
    set3(HP, mix(-0.1, 0.1, p), -0.05 - 0.08 * b, 0);
    set3(HR, 0, mix(0.3, -0.3, p), mix(0.1, -0.1, p));
    set3(CR, 0, 0, mix(-0.1, 0.14, p));
    set3(HD, mix(0.1, -0.25, p), mix(-0.3, 0.3, p), 0);
    hand(0, 0.24, -0.5, 0.12);
    hand(1, mix(-0.5, 0.85, p), mix(-0.66, 0.66, p), mix(0.45, 0.06, p));
    foot(0, 0.12, 0, 0);
    foot(1, 0.12, 0, 0.08, 0.35 * b);
    P[AIM] = 0;
    P[AIML] = 0;
    P[UP] = 2;
  },
  // the silly ones count in beats. Arms like cooked noodles
  noodle(a, b) {
    const s = sin(b * PI),
      up = Math.abs(cos(b * PI));
    set3(HP, s * 0.16, -0.12 * up, 0);
    set3(HR, 0, 0, -s * 0.2);
    set3(CR, 0, sin(b * PI * 0.5) * 0.25, s * 0.34);
    set3(HD, 0.1, 0, s * 0.4);
    for (let i = 0; i < 2; i++) {
      const w = sin(b * PI * 2 + i * 1.6);
      hand(i, 0.34 + w * 0.34, 0.66 + sin(b * PI * 2 + i * 2 + 1) * 0.16, 0.1);
      foot(i, 0.14, Math.max(0, i ? s : -s) * 0.12, 0, 0);
    }
    P[UP] = 2;
  },
  // turned round, hands on the knees, all behind
  wiggle(a, b) {
    const s = sin(b * TAU),
      look = ss(b % 8, 5.4, 6) * (1 - ss(b % 8, 7.5, 8));
    set3(HP, s * 0.2, -0.24, 0);
    set3(HR, 0.42, PI + s * 0.34, s * 0.2);
    set3(CR, 0.2, -s * 0.3, -s * 0.2);
    set3(HD, 0.15, PI - look * 2, s * 0.1);
    for (let i = 0; i < 2; i++) {
      hand(i, 0.16, -0.58, 0.34);
      foot(i, 0.2, 0, 0, 0);
    }
    P[UP] = 2;
  },
  // scratching both armpits while hopping from foot to foot
  itchy(a, b) {
    const s = sin(b * PI),
      hop = Math.abs(s),
      q = sin(b * TAU * 2) * 0.09;
    set3(HP, s * 0.12, -0.2 + hop * 0.26, 0);
    set3(HR, 0.08, s * 0.3, -s * 0.24);
    set3(CR, 0.1, 0, s * 0.18);
    set3(HD, -0.25 * hop, 0, -s * 0.3);
    for (let i = 0; i < 2; i++) {
      hand(i, 0.06, -0.22 + q * (i ? 1 : -1), 0.16);
      foot(i, 0.2, Math.max(0, i ? -s : s) * 0.42, 0.06, 0.3);
    }
    P[UP] = 2;
  },
  // stiff as a plank, arms flapping, feet pointing out, tipping over further and further
  penguin(a, b) {
    const s = sin(b * PI),
      f = Math.abs(sin(b * TAU)),
      more = 0.16 + 0.24 * ss(b % 8, 2, 7);
    set3(HP, s * 0.2, 0.02, 0);
    set3(HR, 0, s * 0.25, s * more);
    set3(CR, -0.12, 0, 0);
    set3(HD, -0.15, sin(b * PI * 0.5) * 0.5, -s * more * 0.8);
    for (let i = 0; i < 2; i++) {
      hand(i, 0.5 + f * 0.22, -0.42 + f * 0.36, -0.06);
      foot(i, 0.12, Math.max(0, i ? s : -s) * 0.3, 0.05, -0.3);
    }
    P[UP] = 2;
  },
};
const POSES = { ...MOVING, ...PLAYING };
// seconds of dance time per beat
const BEAT = {
  groove: 0.748,
  twist: 0.374,
  floss: 0.349,
  disco: 0.374,
  victory: 0.838,
  noodle: 1,
  wiggle: 1,
  itchy: 1,
  penguin: 1,
};
// the dances that are earned join as poses and as emotes
for (const [k, f] of Object.entries(dancePoses({ P, HP, HR, CR, HD, UP, hand, foot, set3 }))) {
  POSES[k] = f;
  BEAT[k] = 1;
  EM_T[k] = 4.4;
}
export const SILLY = ['noodle', 'wiggle', 'itchy', 'penguin'],
  DANCES = ['groove', 'twist', 'floss', 'disco', ...SILLY];
const NAMES = [
    'idle',
    'run',
    'gallop',
    'rise',
    'fall',
    'land',
    'slide',
    'climb',
    'jet',
    'slam',
    'ride',
    'stun',
    'ice',
    'bubble',
    'dead',
    'victory',
    'sad',
    'dance',
    'emote',
    'tread',
    'swim',
  ],
  IX = Object.fromEntries(NAMES.map((n, i) => [n, i]));
// how quickly each pose takes over
const RATE = [10, 14, 12, 22, 11, 30, 20, 16, 13, 20, 16, 12, 24, 9, 40, 12, 8, 12, 15, 9, 11];

// how each gun is held: p = trigger hand (chest space), r and l = grips in gun space (right trigger hand, left support hand),
// s = size, k = kick, one = one handed, l2 = support hand that wins over the measured grip, two = a gun in each hand,
// toss = the left arm throws, act(t,out) = move the gun t seconds after a shot: out.x y z metres, out.rx ry rz turns
const HOLD_ = { p: [-0.34, 0.93, 0.3], r: [0, -0.1, -0.2], l: [0, -0.06, 0.42], s: 0.72, k: 1 };
export const HOLDS = {
  minigun: { k: 0.4, p: [-0.36, 0.84, 0.3], l2: [0.34, 0.02, 0.3] },
  rpg: { p: [-0.74, 1.3, 0.3], s: 0.84, k: 1.7 },
  shotgun: { p: [-0.34, 0.95, 0.16], s: 0.86, k: 1.9 },
  sniper: { p: [-0.34, 1, 0.24], s: 0.84, k: 1.9 },
  glove: { k: 2.4 },
  boomerang: { k: 1.2, one: 1 },
  jam: {},
  disco: {},
  piano: {},
  nuke: { k: 2 },
  blackhole: {},
  flame: { k: 0.15 },
  freeze: { k: 0.15 },
  bees: { k: 0.7 },
  boombox: { k: 1.3, l2: [0.5, 0.1, 0.2] },
  toaster: { k: 1, l2: [0.42, 0.1, 0.2] },
};
for (const k in MORE) {
  HOLDS[k] = { ...MORE[k].hold, two: WEAPONS[k].two };
}
for (const k in HOLDS) {
  HOLDS[k] = pair({ ...HOLD_, ...HOLDS[k] });
}
function pair(h) {
  if (h.two) {
    h.l = [h.r[0] - (2 * h.p[0]) / h.s, h.r[1], h.r[2]];
  }
  return h;
}
const holdOf = (k) => HOLDS[k] || HOLD_;
// grips measured by the model maker, G.assets.grips
export function setGrips(g) {
  for (const k in g || {}) {
    HOLDS[k] = pair({ ...holdOf(k), r: g[k].r, l: holdOf(k).l2 || g[k].l });
  }
}

const E = new THREE.Euler(0, 0, 0, 'YXZ'),
  qH = Q(),
  qC = Q(),
  qD = Q(),
  qG = Q(),
  q1 = Q(),
  q2 = Q(),
  q3 = Q(),
  qI = Q(),
  pH = V(),
  pC = V(),
  S = V(),
  T = V(),
  D = V(),
  M_ = V(),
  K = V(),
  a1 = V(),
  a2 = V(),
  a3 = V(),
  m1 = new THREE.Matrix4(),
  pG = V(),
  qL = Q(),
  pL = V(),
  pD = V(),
  gr = V(),
  hW = [V(), V()],
  hQ = [Q(), Q()];
// rotation that maps x to dir and y as close as possible to pole
function frame(out, dir, pole) {
  a1.copy(dir);
  a2.copy(pole).addScaledVector(dir, -pole.dot(dir));
  if (a2.lengthSq() < 1e-6) {
    a2.set(dir.y, -dir.x, 0.01);
  }
  a2.normalize();
  a3.crossVectors(a1, a2);
  return out.setFromRotationMatrix(m1.makeBasis(a1, a2, a3));
}

// two bone IK in body space: points the limb l from `from` to `to`, knee or elbow towards `pole`.
// Leaves the world rotation of the lower bone in q2
const limb = (l, parentQ, from, to, pole, stretch) => {
  D.subVectors(to, from);
  let d = D.length() || 1e-4;
  D.multiplyScalar(1 / d);
  const full = (l.al + l.bl) * 0.995,
    st = cl(d / full, 1, stretch),
    al = l.al * st,
    bl = l.bl * st;
  d = cl(d, Math.abs(al - bl) + 0.02, al + bl - 0.002);
  const x = (al * al - bl * bl + d * d) / (2 * d),
    h = Math.sqrt(Math.max(0, al * al - x * x));
  K.copy(pole).addScaledVector(D, -pole.dot(D));
  if (K.lengthSq() < 1e-5) {
    K.set(0, 0, 1);
  }
  K.normalize();
  M_.copy(D).multiplyScalar(x).addScaledVector(K, h);
  T.copy(D).multiplyScalar(d).sub(M_).normalize();
  M_.normalize();
  frame(q1, M_, K).multiply(l.ru);
  frame(q2, T, K).multiply(l.rw);
  l.up.quaternion.copy(qI.copy(parentQ).invert()).multiply(q1);
  l.mid.quaternion.copy(qI.copy(q1).invert()).multiply(q2);
  l.mid.position.copy(l.u).multiplyScalar(st);
  l.end.position.copy(l.w).multiplyScalar(st);
  T.copy(from).addScaledVector(D, d);
};
export function makeAnim(body: any): Animator {
  const B = body.bones || body.userData?.bones,
    hold = new THREE.Group(),
    hold2 = new THREE.Group();
  body.add(hold, hold2);
  body.rotation.order = 'YXZ';
  // measure the rig once
  const rest: Record<string, any> = {};
  for (const k in B) {
    rest[k] = B[k].position.clone();
  }
  const sideOf = (n) => {
      const r = rest['arm' + n].x < 0 ? 0 : 1;
      return r;
    },
    L = [];
  for (const n of ['L', 'R']) {
    for (const leg of [0, 1]) {
      const i = sideOf(n),
        up = B[(leg ? 'leg' : 'arm') + n],
        mid = B[(leg ? 'shin' : 'fore') + n],
        end = B[(leg ? 'foot' : 'hand') + n],
        u = mid.position.clone(),
        w = end.position.clone(),
        al = u.length(),
        bl = w.length(),
        line = u.clone().add(w).normalize(),
        pole = u.clone().addScaledVector(line, -u.dot(line));
      const want = leg ? V(0, 0, 1) : V(i ? 0.35 : -0.35, -0.1, -1).normalize();
      if (pole.length() < 0.03 || pole.dot(want) < 0) {
        pole.copy(want);
      }
      pole.normalize();
      L[leg * 2 + i] = {
        up,
        mid,
        end,
        al,
        bl,
        ru: frame(Q(), u.clone().normalize(), pole).invert(),
        rw: frame(Q(), w.clone().normalize(), pole).invert(),
        u: u.clone(),
        w: w.clone(),
        dir: w.clone().normalize(),
      };
    }
  }
  const hipY = rest.hips.y,
    armLen = L[0].al + L[0].bl,
    W = new Float32Array(NAMES.length);
  W[0] = 1;
  const ankle = [2, 3].map((i) => rest.hips.clone().add(L[i].up.position).add(L[i].u).add(L[i].w)),
    shoulder = [0, 1].map((i) => L[i].up.position.clone());
  const shY = rest.hips.y + rest.chest.y + shoulder[0].y;
  // the skull is a ball around 2.16 m, the banana suit is taller and wider
  let high = 0;
  body.traverse((o) => {
    const g = o.isMesh && o.geometry;
    if (g) {
      if (!g.boundingBox) {
        g.computeBoundingBox();
      }
      if (o.isSkinnedMesh) {
        high = Math.max(high, g.boundingBox.max.y);
      }
    }
  });
  const tall = high > 3.9,
    bulk = tall ? 1.12 : 0.98,
    skull = V(0, 2.16 - rest.hips.y - rest.chest.y - rest.head.y, 0.05);
  // springs: squash, tilt, flinch x and z, recoil
  const a = {
    body,
    hold,
    hold2,
    gun: null,
    side: 0,
    shotT: 9,
    t: Math.random() * 9,
    pitch: 0,
    look: 0,
    lookTo: 0,
    lookT: 0,
    spd: 0,
    lx: 0,
    lz: 0,
    vy: 0,
    dx: 0,
    dz: 1,
    turn: 0,
    ph: 0,
    duty: 0.5,
    reach: 0.3,
    climbPh: 0,
    swimPh: 0,
    lean: 0,
    soaked: false,
    shakeT: 9,
    steer: 0,
    fireW: 0,
    rest: false,
    armed: false,
    heavy: false,
    landT: 9,
    landK: 1,
    slammed: false,
    floorHand: 0,
    danceK: 0,
    step: 0,
    dying: 0,
    dead: false,
    sq: 0,
    sv: 0,
    tilt: 0,
    tv: 0,
    fx: 0,
    fxv: 0,
    fz: 0,
    fzv: 0,
    rec: 0,
    rv: 0,
    nod: 0,
    nv: 0,
  } as unknown as Animator;
  a.floorHand = -(shY - 0.2);
  let prev = 'ground',
    pvy = 0,
    em = null,
    emT = 0,
    relT = 9,
    relD = 1,
    tossT = 9,
    flT = 9,
    spinT = 9,
    bubT = 0,
    bubW = 0,
    spawnT = 9,
    aimL = 0,
    calm = 9,
    beats = 0;
  const flP = V();
  const spring = (x, v, k, c, e) => {
    a[v] += (-a[x] * k - a[v] * c) * e;
    a[x] += a[v] * e;
  };
  // which pose stands for a state: the dance and the emote states have many
  const poseName = (n, s) => {
    if (n == 'dance') {
      return s.dance || DANCES[a.danceK];
    }
    return n == 'emote' ? em || a.lastEm : n;
  };
  const pole = V();
  a.pop = (k) => {
    a.sv += k;
  };
  a.hit = (x, z, power = 1, head = false) => {
    const th = a.yaw + PI,
      c = cos(th),
      s = sin(th),
      X = c * x - s * z,
      Z = s * x + c * z;
    a.fxv += X * 7 * power;
    a.fzv += Z * 7 * power;
    a.sv -= (head ? 9 : 5) * Math.min(1, power);
    a.tv += X * 7 * power + (Math.random() - 0.5) * 3;
    if (head) {
      a.nv -= 9 * (Z > 0 ? -1 : 1);
    }
  };
  a.recoil = (side = 0) => {
    const k = holdOf(a.gun).k;
    a.side = side;
    a.shotT = 0;
    a.rv += 20 * k;
    a.fzv -= 1.4 * k;
  };
  a.reload = (s) => {
    relT = 0;
    relD = s || 0.9;
  };
  a.toss = () => {
    tossT = 0;
  };
  a.fling = (p, parent) => {
    flP.copy(p);
    (parent || body).worldToLocal(flP);
    flT = 0;
    a.sv += 5;
  };
  a.emote = (n) => {
    if (typeof n === 'number') {
      n = EMOTES[((n % EMOTES.length) + EMOTES.length) % EMOTES.length];
    }
    if (!Object.hasOwn(EM_T, n)) {
      return;
    }
    em = n;
    emT = 0;
    if (n == 'flip') {
      a.sv += 8;
    }
  };
  a.stopEmote = () => {
    em = null;
  };
  a.emoting = () => em;
  a.spawn = () => {
    a.revive();
    spawnT = 0;
  };
  a.die = () => {
    a.dead = true;
    a.dying = 0;
    em = null;
  };
  a.revive = () => {
    a.dead = false;
    a.dying = 0;
    em = null;
    relT = tossT = flT = spinT = spawnT = 9;
    bubW = bubT = 0;
    a.sq = a.sv = a.tilt = a.tv = a.fx = a.fxv = a.fz = a.fzv = a.rec = a.rv = a.nod = a.nv = 0;
    W.fill(0);
    W[0] = 1;
    prev = 'ground';
  };
  a.update = (dt, s) => {
    const e = Math.min(dt, 0.033),
      sc = s.scale || 1,
      mv = s.move || 'ground';
    // a statue (wear_av.js) holds its last pose as long as it stands
    const still =
      body.statue && mv == 'ground' && a.spd < 0.4 && !em && !s.fire && !s.fx && s.play != 'victory' && s.play != 'sad';
    if (!still) {
      a.t += dt;
    }
    const t = a.t;
    a.yaw = s.yaw || 0;
    a.pitch = cl(s.pitch || 0, -1.4, 1.4);
    a.gun = s.gun || null;
    a.steer += ((s.steer || 0) - a.steer) * Math.min(1, dt * 9);
    a.heavy = sc > 1.5;
    a.rest = s.play == 'rest' || !a.gun;
    a.armed = !!a.gun;
    const th = a.yaw + PI,
      c = cos(th),
      sn = sin(th),
      vx = s.v ? s.v.x / sc : 0,
      vz = s.v ? s.v.z / sc : 0;
    a.vy = s.v ? s.v.y : 0;
    const lx = c * vx - sn * vz,
      lz = sn * vx + c * vz,
      sm = Math.min(1, dt * 14);
    a.lx += (lx - a.lx) * sm;
    a.lz += (lz - a.lz) * sm;
    const spd = (a.spd = Math.hypot(a.lx, a.lz));
    if (spd > 0.3) {
      const k = Math.min(1, dt * 12);
      a.dx += (a.lx / spd - a.dx) * k;
      a.dz += (a.lz / spd - a.dz) * k;
    }
    // hips turn into a strafe, backwards included
    const tt =
      cl(a.dz > -0.25 ? Math.atan2(a.dx, Math.max(0.25, a.dz)) : Math.atan2(-a.dx, Math.max(0.25, -a.dz)), -0.8, 0.8) *
      0.75;
    a.turn += (tt - a.turn) * Math.min(1, dt * 9);
    a.fireW += ((s.fire ? 1 : 0) - a.fireW) * Math.min(1, dt * (s.fire ? 20 : 3));
    // pick the pose
    calm = s.fire ? 0 : calm + dt;
    const onG = mv == 'ground',
      gal = onG && calm > 1.1 ? ss(spd, 8.6, 10.4) * ss(a.dz, 0.5, 0.9) : 0;
    if (onG && prev != 'ground' && prev != 'slide' && prev != 'ride' && prev != 'swim') {
      const v = Math.max(0, -pvy);
      a.slammed = prev == 'slam';
      if (v > 3 || a.slammed) {
        a.sv -= Math.min(14, v * 0.7) + (a.slammed ? 4 : 0);
        a.landT = 0;
        a.landK = cl(v / 16, 0.35, 1);
      }
    }
    if ((mv == 'air' || mv == 'jet') && (onGround(prev) || prev == 'swim') && a.vy > 3) {
      a.sq = Math.min(a.sq, -0.24);
      a.sv = Math.max(a.sv + 8, 8);
    } // crouch for a blink, then stretch
    if (mv != 'ground' && a.vy > 15 && pvy < 8) {
      spinT = 0;
      a.sv = Math.max(a.sv, 9);
    } // bounce pad: somersault
    // out of the water: shake it off like a wet dog
    if (mv == 'swim') {
      a.soaked = true;
    } else if (onG && a.soaked) {
      a.soaked = false;
      a.shakeT = 0;
    }
    a.shakeT += dt;
    pvy = a.vy;
    prev = mv;
    a.landT += dt;
    if (em && (emT += dt) > EM_T[em]) {
      em = null;
    }
    if (em && em != 'flip' && (spd > 2.5 || s.fire || !onG)) {
      em = null;
    } // a flip always lands
    let to = 0,
      mixR = 0;
    const fx = s.fx;
    if (fx == 'dance' && W[IX.dance] < 0.01) {
      a.danceK = (Math.random() * DANCES.length) | 0;
    }
    if (a.dead) {
      to = IX.dead;
    } else if (fx && IX[fx] !== undefined) {
      to = IX[fx];
    } else if (s.play && s.play != 'rest') {
      to = IX[s.play] || 0;
    } else if (em) {
      to = IX.emote;
    } else if (mv == 'ride') {
      to = IX.ride;
    } else if (mv == 'slide') {
      to = IX.slide;
    } else if (mv == 'climb') {
      to = IX.climb;
    } else if (mv == 'jet') {
      to = IX.jet;
    } else if (mv == 'slam') {
      to = IX.slam;
    } else if (mv == 'swim') {
      to = Math.hypot(spd, a.vy) > 2 ? IX.swim : IX.tread;
    } else if (mv == 'air') {
      to = a.vy > 1 ? IX.rise : IX.fall;
    } else if ((a.landT < 0.16 && spd < 7) || (a.slammed && a.landT < 0.3)) {
      to = IX.land;
    } else {
      to = IX.run;
      mixR = ss(spd, 0.25, 1.6);
    }
    // stride from real speed, so feet never skate
    a.step = 0;
    if (onG && to != IX.emote) {
      const k = ss(spd, 2, 11);
      a.duty = mix(0.62, 0.3, k);
      a.reach = mix(0.16, 0.48, ss(spd, 0.5, 8));
      if (gal > 0.5) {
        a.duty = 0.27;
        a.reach = 0.5;
      }
      const dist = (2 * a.reach) / a.duty,
        p0 = a.ph;
      a.ph = (a.ph + (spd * dt) / dist) % 1;
      if (spd > 1) {
        const f = (p0 * 2) | 0,
          g = (a.ph * 2) | 0;
        if (f != g) {
          a.step = g ? 1 : -1;
          if (a.heavy) {
            a.sv -= 5;
          }
        }
      }
    }
    if (mv == 'swim') {
      a.swimPh = (a.swimPh + (0.35 + Math.hypot(spd, a.vy) * 0.11) * dt) % 1;
    }
    // face down on the way forward, head first on the way down, on the back when it swims backwards
    let lean = 0;
    if (to == IX.swim) {
      lean =
        (a.dz < -0.3 ? -0.85 : cl(1.2 - Math.atan2(a.vy, spd), -0.15, 2.6) * Math.max(0.4, a.dz)) *
        ss(Math.hypot(spd, a.vy), 1.5, 5);
    }
    a.lean += (lean - a.lean) * Math.min(1, dt * 7);
    if (mv == 'climb') {
      a.climbPh = (a.climbPh + ((Math.hypot(a.vy, spd) + 0.4) * dt) / 1.5) % 1;
    }
    // idle glances
    if (!still && (a.lookT -= dt) < 0) {
      a.lookT = 0.8 + Math.random() * 2.4;
      a.lookTo = Math.random() < 0.45 ? 0 : (Math.random() - 0.5) * (a.rest ? 1.1 : 0.35);
    }
    a.look += (a.lookTo - a.look) * Math.min(1, dt * 7);
    let sum = 0;
    for (let i = 0; i < W.length; i++) {
      let g = 0;
      if (to == IX.run) {
        if (i == 0) {
          g = 1 - mixR;
        } else if (i == 1) {
          g = mixR * (1 - gal);
        } else if (i == 2) {
          g = mixR * gal;
        }
      } else {
        g = i == to ? 1 : 0;
      }
      W[i] += (g - W[i]) * Math.min(1, dt * (g > W[i] ? RATE[i] : RATE[to]));
      if (W[i] < 0.004 && !g) {
        W[i] = 0;
      }
      sum += W[i];
    }
    beats += dt * 2.3;
    if (s.beat !== undefined) {
      const d = ((((s.beat - beats) % 1) + 1.5) % 1) - 0.5;
      beats += d * Math.min(1, dt * 6);
    }
    A.fill(0);
    for (let i = 0; i < W.length; i++) {
      if (W[i]) {
        P.fill(0);
        const n = NAMES[i],
          k_ = poseName(n, s);
        if (k_) {
          // dances run on the beat, an emote from when it began, the rest on the clock of this monke
          const clock = n == 'emote' ? emT : t;
          POSES[k_](a, BEAT[k_] ? beats * BEAT[k_] : clock);
        }
        const w = W[i] / sum;
        for (let j = 0; j < N; j++) {
          A[j] += P[j] * w;
        }
      }
    }
    if (em) {
      a.lastEm = em;
    }
    // body: squash, tilt, tumbles, drop in, death swell
    spring('sq', 'sv', 230, 13, e);
    spring('tilt', 'tv', 120, 11, e);
    spring('fx', 'fxv', 150, 13, e);
    spring('fz', 'fzv', 150, 13, e);
    spring('rec', 'rv', 260, 22, e);
    spring('nod', 'nv', 170, 13, e);
    const q = cl(a.sq, -0.45, 0.45);
    body.scale.set(1 - q * 0.6, 1 + q, 1 - q * 0.6);
    body.position.set(0, 0, 0);
    body.rotation.set(0, 0, cl(-a.tilt * 0.5, -0.7, 0.7));
    bubW += ((to == IX.bubble ? 1 : 0) - bubW) * Math.min(1, dt * 7);
    if (bubW > 0.01) {
      const w = bubW,
        y = 1.35;
      // the tumble starts upright, and ends with the shortest way back
      if (to == IX.bubble) {
        bubT += dt;
      }
      const wrap = (x) => x - TAU * Math.round(x / TAU);
      E.set(wrap(bubT * 1.3) * w, wrap(bubT * 0.7) * w, sin(bubT * 0.9) * 0.8 * w);
      body.rotation.copy(E);
      S.set(0, y, 0).applyEuler(E);
      body.position.set(-S.x, y - S.y, -S.z);
    } else {
      bubT = 0;
    }
    let spin = 0;
    if ((spinT += dt) < 0.62) {
      spin = ss(spinT, 0, 0.62) * TAU;
    }
    if (em == 'flip') {
      const u = cl(emT / 0.8, 0, 1);
      spin = -ss(u, 0.05, 0.95) * TAU;
      body.position.y += sin(u * PI) * 1.5;
    }
    if (Math.abs(a.lean) > 0.01) {
      const y = 1.6; // the shoulders stay at the surface
      body.rotation.x += a.lean;
      body.position.y += y - y * cos(a.lean);
      body.position.z -= y * sin(a.lean);
    }
    if (a.shakeT < 0.75) {
      const k = ss(a.shakeT, 0, 0.1) * (1 - ss(a.shakeT, 0.4, 0.75));
      body.rotation.y += sin(a.shakeT * 46) * 0.3 * k;
      body.rotation.z += sin(a.shakeT * 46 + 1) * 0.07 * k;
      A[HD + 2] += sin(a.shakeT * 46 - 1.2) * 0.5 * k;
    }
    if (spin) {
      const y = 1.3;
      body.rotation.x += spin;
      body.position.y += y - y * cos(spin);
      body.position.z += -y * sin(spin);
    }
    if (spawnT < 0.3) {
      spawnT += dt;
      const k = 1 - cl(spawnT / 0.26, 0, 1);
      body.position.y += k * 7;
      body.scale.x *= 1 - k * 0.3;
      body.scale.z *= 1 - k * 0.3;
      body.scale.y *= 1 + k * 0.45;
      if (k <= 0) {
        spawnT = 9;
        a.sv -= 11;
        a.landT = 0;
        a.landK = 1;
        a.slammed = false;
      }
    }
    if (a.dead) {
      a.dying = Math.min(1, a.dying + dt / 0.1);
      const k = 1 + a.dying * 0.5;
      body.scale.set(k * 1.06, k * 0.96, k * 1.06);
    }
    // spine
    const fbx = cl(a.fz, -0.7, 0.7),
      fbz = cl(-a.fx, -0.7, 0.7);
    pH.set(rest.hips.x + A[HP], hipY + A[HP + 1] + Math.min(0, q) * 0.25, rest.hips.z + A[HP + 2]);
    qH.setFromEuler(E.set(A[HR] + fbx * 0.35, A[HR + 1], A[HR + 2] + fbz * 0.35));
    const aw = A[AIM] * (a.gun ? 1 : 0),
      aim = a.pitch + a.lean; // a body that lies down still aims where it looks
    qC.setFromEuler(
      E.set(A[CR] - aim * 0.3 * aw + fbx * 0.6 - a.rec * 0.1 * aw, A[CR + 1], A[CR + 2] + fbz * 0.6),
    ).premultiply(qH);
    qD.setFromEuler(E.set(A[HD] + a.nod + fbx * 0.3, A[HD + 1], A[HD + 2] + fbz * 0.4));
    B.hips.position.copy(pH);
    B.hips.quaternion.copy(qH);
    B.chest.quaternion.copy(qI.copy(qH).invert()).multiply(qC);
    B.head.quaternion.copy(qI.copy(qC).invert()).multiply(qD);
    pC.copy(rest.chest).applyQuaternion(qH).add(pH);
    if (B.tail) {
      const w = sin(t * (3 + spd * 0.7)) * (0.22 + Math.min(0.25, spd * 0.03));
      B.tail.rotation.set(cl(-a.vy * 0.03 + a.lz * 0.02, -0.5, 0.5), w, 0);
      B.tail2?.rotation.set(0, sin(t * (3 + spd * 0.7) - 1) * 0.4, 0);
    }
    body.live?.(dt, a); // ribbons, parrots and smoke, see wear.js
    pD.copy(rest.head).applyQuaternion(qC).add(pC);
    S.copy(skull).applyQuaternion(qD);
    pD.add(S);
    // gun: aimed from the chest, or carried in the right hand
    const H = holdOf(a.gun),
      gs = H.s,
      rel = relT < relD ? sin(PI * cl(relT / relD, 0, 1)) : 0;
    relT += dt;
    tossT += dt;
    const kR = H.two && a.side ? 0.2 : 1,
      kL = a.side ? 1 : 0.2;
    a.shotT += dt;
    const act = (a.swing ||= { x: 0, y: 0, z: 0, rx: 0, ry: 0, rz: 0 }); // each monke its own: swings keep notes on it
    act.x = act.y = act.z = act.rx = act.ry = act.rz = 0;
    H.act?.(a.shotT, act);
    S.set(H.p[0] + act.x, H.p[1] + act.y - rest.hips.y - rest.chest.y, H.p[2] + act.z - a.rec * 0.14 * kR - rel * 0.08);
    S.applyQuaternion(q3.setFromEuler(E.set(-aim * 0.55, 0, 0)));
    const up = -aim + rel * 0.5 + act.rx,
      hop = Math.max(0, a.rec) * 0.22;
    if (H.two) {
      qL.setFromEuler(E.set(up - hop * kL, -act.ry, -rel * 0.55 - act.rz));
    }
    qG.setFromEuler(E.set(up - hop * kR, act.ry, rel * 0.55 + act.rz));
    gr.set(H.r[0] * gs, H.r[1] * gs, H.r[2] * gs).applyQuaternion(qG);
    pG.copy(pC).add(S).sub(gr);
    pG.y += sin(a.ph * 2 * TAU) * 0.02 * ss(spd, 1, 8);
    aimL += ((H.one ? 0 : mix(A[AIML], 1, a.fireW * A[AIM])) - aimL) * Math.min(1, dt * 18);
    let wL = 0;
    for (let i = 0; i < 2; i++) {
      const o = HA + i * 3,
        fl = A[HG + i];
      S.copy(shoulder[i]).applyQuaternion(qC).add(pC);
      T.set(A[o], A[o + 1], A[o + 2]);
      if (fl < 1) {
        T.multiplyScalar(mix(armLen / 0.9, 1, fl));
      }
      a1.copy(T).applyQuaternion(qC);
      if (fl > 0) {
        a2.set(T.x + shoulder[i].x, T.y + shY, T.z).sub(S);
        a1.lerp(a2, fl);
      }
      a1.add(S);
      const w = aw * (i ? aimL * (1 - (H.two ? 0 : rel)) : 1);
      if (i) {
        wL = w;
      }
      if (w > 0.001) {
        const g = i ? H.l : H.r;
        gr.set(g[0] * gs, g[1] * gs, g[2] * gs)
          .applyQuaternion(qG)
          .add(pG);
        a1.lerp(gr, w);
      }
      if (i && rel > 0 && !H.two) {
        gr.set(0.2, -0.5, 0.1).add(S);
        a1.lerp(gr, rel * 0.8);
      }
      if (i && tossT < 0.42) {
        const u = tossT / 0.42,
          wu = sin(PI * Math.min(1, u * 1.15 + 0.12));
        if (u < 0.35) {
          gr.set(0.35, 0.35, -0.35);
        } else {
          gr.set(-0.1, mix(0.5, -0.2, (u - 0.35) / 0.65), 0.8);
        }
        gr.add(S);
        a1.lerp(gr, cl(wu * 1.4, 0, 1));
      }
      if (i && flT < 0.4) {
        const u = flT / 0.4,
          wu = u < 0.55 ? 1 : 1 - (u - 0.55) / 0.45;
        gr.copy(flP).sub(S);
        const d = gr.length();
        if (d > 1.35) {
          gr.multiplyScalar(1.35 / d);
        }
        gr.multiplyScalar(u < 0.3 ? 1 : 1 - (u - 0.3) * 1.1).add(S);
        a1.lerp(gr, wu);
      }
      if (w < 1) {
        // keep fists out of the big head, and out of the banana
        gr.subVectors(a1, pD);
        const d = gr.length();
        if (d < bulk && d > 0.01) {
          a2.copy(gr)
            .multiplyScalar(bulk / d)
            .add(pD);
          a1.lerp(a2, 1 - w);
        }
        if (tall && a1.y > 0.9 + A[HP + 1]) {
          const f = cl((1.02 - Math.hypot(a1.x - pC.x, a1.z - pC.z)) * (1 - w), 0, 1);
          gr.set(i ? 1 : -1, 0, 0.35).applyQuaternion(qC);
          a1.addScaledVector(gr, f);
        }
      }
      M_.copy(a1);
      pole.set(i ? 0.55 : -0.55, -0.55, -0.75).applyQuaternion(qC);
      gr.copy(M_);
      limb(L[i], qC, S, gr, pole, i && flT < 0.4 ? 1.5 : mix(1.5, 1.22, w));
      hW[i].copy(T);
      hQ[i].copy(q2);
      L[i].end.quaternion.identity();
    }
    flT += dt;
    for (let i = 0; i < 2; i++) {
      const l = L[i + 2],
        o = FT + i * 4;
      S.copy(l.up.position).applyQuaternion(qH).add(pH);
      gr.set(ankle[i].x + A[o], ankle[i].y + A[o + 1], ankle[i].z + A[o + 2]);
      pole.set(i ? 0.2 : -0.2, 0.1, 1).applyQuaternion(qH);
      limb(l, qH, S, gr, pole, 1.16);
      q3.setFromEuler(E.set(A[o + 3], (i ? 0.14 : -0.14) + A[HR + 1] * 0.4, 0));
      l.end.quaternion.copy(qI.copy(q2).invert()).multiply(q3);
    }
    // the gun follows the hand when it is not aimed
    if (a.gun) {
      if (aw < 0.999) {
        a1.copy(L[0].dir).applyQuaternion(hQ[0]);
        q3.setFromEuler(E.set(-Math.min(1, A[UP]) * 1.35, 0, 0)).premultiply(qC);
        qG.slerp(q3, 1 - aw);
        gr.set(H.r[0] * gs, H.r[1] * gs, H.r[2] * gs).applyQuaternion(qG);
        S.copy(hW[0]).addScaledVector(a1, 0.12).sub(gr);
        pG.lerp(S, 1 - aw);
        const st = ss(A[UP], 1, 1.9);
        if (st > 0) {
          S.set(-0.05, 0.12, -0.78).applyQuaternion(qC).add(pC);
          pG.lerp(S, st);
          q3.setFromEuler(E.set(-0.75, PI / 2, 0)).premultiply(qC);
          qG.slerp(q3, st);
        }
      }
      hold.position.copy(pG);
      hold.quaternion.copy(qG);
      hold.scale.setScalar(gs);
      if (H.two) {
        // the left one sits in the left hand, slung on the other side of the back
        a1.copy(L[1].dir).applyQuaternion(hQ[1]);
        q3.setFromEuler(E.set(-Math.min(1, A[UP]) * 1.35, 0, 0)).premultiply(qC);
        qL.slerp(q3, 1 - wL);
        gr.set(H.r[0] * gs, H.r[1] * gs, H.r[2] * gs).applyQuaternion(qL);
        pL.copy(hW[1])
          .addScaledVector(a1, 0.12 * (1 - wL))
          .sub(gr);
        const st = ss(A[UP], 1, 1.9) * (1 - aw);
        if (st > 0) {
          S.set(0.2, 0.3, -0.78).applyQuaternion(qC).add(pC);
          pL.lerp(S, st);
          q3.setFromEuler(E.set(-0.75, -PI / 2, 0)).premultiply(qC);
          qL.slerp(q3, st);
        }
        hold2.position.copy(pL);
        hold2.quaternion.copy(qL);
        hold2.scale.setScalar(gs);
      }
    }
  };
  const onGround = (m) => m == 'ground' || m == 'slide' || m == 'climb';
  return a;
}
