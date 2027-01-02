// The outfits 35 to 46, by their place in FITS (core.ts).
import { wink, swing, cl, sin, trail, PI, cos, max, SHUT, min } from './common.ts';

export const STREET = {
  35: (B, R, t, m) => {
    wink(B, t);
    swing(B.ice, m, 0.35);
  },
  36: (B, R, t, m) => {
    wink(B, t);
    const fly = cl(0.04 + m.w * 0.7 + cl(-m.vy * 0.05, -0.1, 0.8) + 0.03 * sin(t * 2), 0, 1.3);
    B.cp1.rotation.set(fly * 0.7, 0, m.s * 0.35);
    B.cp2.rotation.set(fly * 0.45 + (0.03 + 0.14 * m.w) * sin(t * 10), 0, m.s * 0.45);
  },
  37: (B, R, t, m) => {
    wink(B, t);
    trail(B.e1, B.e2, m, t);
    trail(B.f1, null, m, t, 1);
    trail(B.g1, null, m, t, 2.4);
    trail(B.h1, null, m, t, 4);
    B.h1.rotation.x *= -0.5;
  },
  38: (B, R, t, m) => {
    wink(B, t);
    swing(B.sword, m, 0.22);
    B.flag.rotation.set(0, m.s * 0.8 + (0.06 + 0.3 * m.w) * sin(t * 8), 0);
  },
  39: (B, R, t, m, a) => {
    wink(B, t);
    swing(B.pan, m, 0.7);
    B.pan.rotation.x += sin(a.ph * PI * 2) * 0.35 * m.w;
    B.orb.rotation.y = t * 1.15;
    B.orb.position.y = R.orb.y + 0.1 * sin(t * 1.9);
  },
  40: (B, R, t, m) => {
    wink(B, t);
    for (let i = 1; i < 5; i++) {
      // each goes round at its own distance. The rest place is the far left of the round
      const o = B['bee' + i],
        r = R['bee' + i].x,
        q = t * (1.5 + i * 0.33) * (i & 1 ? 1 : -1) + i * 1.9;
      o.position.set(cos(q) * r, R['bee' + i].y + 0.16 * sin(t * 3.1 + i * 2) + 0.025 * sin(t * 31 + i), sin(q) * r);
      o.rotation.set(0, i & 1 ? -q : PI - q, 0.25 * sin(t * 17 + i));
    }
    swing(B.can, m, 0.6);
    for (let i = 1; i < 3; i++) {
      const o = B['s' + i],
        k = (t * 0.6 + i * 0.5) % 1;
      o.position.copy(R['s' + i]);
      o.position.y += k * 0.7;
      o.position.z += k * 0.15 - k * k * m.w * 0.8;
      o.scale.setScalar(max(SHUT, min(1, k * 4) * (0.6 + k) * cl((1 - k) * 3, 0, 1)));
    }
  },
  41: (B, R, t, m, a, dt) => {
    B.ball.rotation.y += dt * (0.7 + m.w * 2.5);
    for (let i = 1; i < 6; i++) {
      const o = B['spk' + i],
        k = max(0, sin(t * 2.6 + i * 2.3)) ** 6;
      o.scale.setScalar(SHUT + k * 1.35);
      o.rotation.z = t * (i & 1 ? 1.4 : -1.4);
    }
  },
  42: (B, R, t, m, a, dt) => {
    wink(B, t);
    B.key.rotation.z += dt * (1.2 + m.w * 8);
    B.needle.rotation.z = 0.9 - 1.8 * m.w + 0.1 * sin(t * 19) * (0.3 + m.w);
    B.flap.rotation.x = 0.05 + m.w * 0.5 + max(0, m.b) * 0.4 + 0.12 * m.w * sin(t * 13);
  },
  43: (B, R, t, m) => {
    wink(B, t);
    // it hops when it is bored and flaps when things get fast
    const q = t % 6,
      hop = q < 0.5 ? sin(q * PI * 2) ** 2 : 0,
      fly = max(hop, cl(Math.abs(m.vy) / 9, 0, 1), m.w > 0.85 ? 0.6 : 0);
    B.crow.position.copy(R.crow).y += hop * 0.15 + fly * 0.04 * sin(t * 24);
    B.crow.rotation.set(m.b * 0.3, sin(t * 0.8) * 0.45 + sin(t * 2.1) * 0.25, m.s * 0.3);
    const f = 0.05 + fly * (1.2 + 0.8 * sin(t * 26));
    B.wingL.rotation.z = f;
    B.wingR.rotation.z = -f;
  },
  44: (B, R, t, m, a, dt) => {
    wink(B, t);
    // shaken up when he moves, settles again when he stands
    const s = B.fk1.userData;
    s.k = max(min(1, m.w * 1.6 + Math.abs(m.vy) * 0.08), (s.k || 0) - dt * 0.45);
    s.a = (s.a || 0) + dt * (0.2 + s.k * 5);
    for (let i = 0; i < 8; i++) {
      // the middle of the globe, above the head bone
      const o = B['fk' + (i + 1)],
        fall = (t * (0.09 + (i % 3) * 0.035) + i * 0.131) % 1;
      const y = (0.72 - fall * 1.35) * (1 - s.k) + sin(s.a * 1.3 + i * 1.7) * 0.62 * s.k;
      const r = Math.sqrt(max(0.04, 0.9 - y * y)) * (0.72 + (i % 4) * 0.08),
        q = i * 2.4 + s.a * (1 + (i % 3) * 0.2);
      o.position.set(sin(q) * r, 0.7 + y, 0.1 + cos(q) * r);
    }
  },
  45: (B, R, t, m) => {
    for (const [n, q] of [
      ['a', 0],
      ['b', 1.4],
    ] as [string, number][]) {
      trail(B[n + '1'], B[n + '2'], m, t, q);
    }
    B.a1.rotation.x *= -0.6;
    B.b1.rotation.x *= -0.6;
    B.a2.rotation.x *= -0.5;
    B.b2.rotation.x *= -0.5;
  },
  // anim.js holds him still when he stands. The pigeon does not care
  46: (B, R, t, m, a) => {
    a.body.statue = true;
    const q = t % 5;
    B.dove.rotation.y = sin(t * 0.7) > 0.3 ? 0.7 : -0.3;
    B.beak.rotation.x = q < 1.2 ? 0.5 * Math.abs(sin(q * 10)) : 0;
  },
};
