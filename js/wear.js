// What moves on the clothes: ribbons, a parrot, chimney smoke, lights. Each piece has a bone of its own in the mesh of the
// outfit (bones in tools/wear.js), so none of it costs another draw call.
//   rig.live = liven(rig, fit)      gives null where nothing moves: plain clothes on a monke without a tongue
//   rig.live(dt, anim)              anim.js calls it every frame. rig.still = true stops it, for monkes far away
import { AV, dressAv } from './wear_av.js';
const { sin, cos, max, min, abs, PI } = Math, TAU = PI * 2, OFF = .001;
const cl = (x, a, b) => x < a ? a : x > b ? b : x;
// b = swing to the back and front, s = sideways. Both lag behind the body and swing on when it stops. w = how fast it goes, 0 to 1
const hang = (o, m, k = 1, more = 0) => o.rotation.set((m.b + more) * k, 0, m.s * k);
const ribbons = (B, m, t) => {
  for (const [n, q] of [['a', 0], ['b', 1.3]]) {
    // it hangs down, and flies when he does
    const f = .1 + .16 * m.w, up = -1 + m.w * 1.15 + cl(-m.vy * .05, -.5, 1);
    B[n + '1'].rotation.set(up + f * sin(t * 9 + q), m.s * -.6 + f * .6 * sin(t * 6 + q), 0);
    B[n + '2'].rotation.set(-.15 + f * 2 * sin(t * 9 + q - 1.2), f * sin(t * 6 + q - 1), 0);
  }
};
// n puffs, one after the other: small, rising, gone
const puffs = (L, R, t, speed, high, m, side = 0) => L.forEach((o, i) => {
  const k = (t * speed + i / L.length) % 1;
  o.position.copy(R[i]);
  o.position.y += k * high; o.position.x += sin(t * 2 + i * 2) * .07 * k + side * k; o.position.z -= k * k * m.w * .9;
  o.scale.setScalar(max(OFF, min(1, k * 4) * (.65 + 1.1 * k) * cl((1 - k) * 3, 0, 1)));
});
const blink = (o, on, low = .6) => o.scale.setScalar(on ? 1.15 : low);

// [bones, what they do]. B bones by name, R where they rest, t seconds, m how the body moves, a the animator, dt
const MOVES = {
  6: (B, R, t, m, a) => { const k = sin(a.ph * TAU) * .4 * m.w; hang(B.ladle, m, .9, k); hang(B.pan, m, .7, -k); },
  7: (B, R, t, m, a) => {
    // it looks about, hops when it gets bored, and flaps whenever things get fast
    const q = t % 7, hop = q < .5 ? sin(q * TAU) ** 2 : 0, fly = max(hop, cl(abs(m.vy) / 9, 0, 1), m.w > .85 ? .6 : 0);
    B.parrot.position.copy(R.parrot).y += hop * .16 + fly * .04 * sin(t * 24);
    B.parrot.rotation.set(m.b * .35, sin(t * .9) * .5 + sin(t * 2.3) * .3, m.s * .4);
    const f = .06 + fly * (1.3 + .9 * sin(t * 27));
    B.wingL.rotation.z = f; B.wingR.rotation.z = -f;
  },
  9: (B, R, t, m, a) => { ribbons(B, m, t); B.sword.rotation.set(m.b * .25, 0, m.s * .2); },
  10: (B, R, t, m, a) => hang(B.chain, m, 1, sin(a.ph * TAU) * .5 * m.w),
  11: (B, R, t, m) => {
    B.orbit.rotation.y = t * 1.1; B.orbit.position.y = R.orbit.y + .12 * sin(t * 1.7);
    // never into the chest
    B.beard.rotation.set(min(.04, -abs(m.b) * .5 - .05 + .05 * sin(t * 2)), 0, m.s * .5);
  },
  12: (B, R, t, m) => {
    B.plume.rotation.set(m.b * -.35 + .05 * sin(t * 3), m.s * -.3, m.s * .3);
    B.plume2.rotation.set(m.w * .35 - m.b * .3 + (.08 + .16 * m.w) * sin(t * 8), m.s * -.6, 0);
  },
  13: (B, R, t, m, a, dt) => {
    B.valve.rotation.y += dt * (.4 + m.w * 9);
    B.needle.rotation.z = 2 - 4 * m.w + .12 * sin(t * 21) * (.3 + m.w);
    puffs([B.bub1, B.bub2, B.bub3], [R.bub1, R.bub2, R.bub3], t, .45, 1.3, m, .12);
  },
  14: (B, R, t, m) => { B.cap1.rotation.set(m.b * -.25, 0, m.s * .5 + .04 * sin(t * 2)); B.cap2.rotation.set(m.b * -.8, 0, m.s * 1.1 + cl(-m.vy * .05, -.3, 1) + .1 * sin(t * 2 - .8)); },
  15: (B, R, t, m) => { ribbons(B, m, t); puffs([B.s1, B.s2, B.s3], [R.s1, R.s2, R.s3], t, .5, 1, m); },
  16: (B, R, t, m) => { ribbons(B, m, t); blink(B.lamp, t * 2.4 % 1 < .5); },
  17: (B, R, t, m, a, dt) => {
    hang(B.ant, { b: -m.b, s: -m.s }, .7); hang(B.ant2, { b: -m.b, s: -m.s }, .5);
    blink(B.ant2, t * 1.3 % 1 < .5, .85); blink(B.blink, t * 2.1 % 1 < .3, .55);
    B.dishL.rotation.x += dt * (1 + 7 * m.w); B.dishR.rotation.x = -B.dishL.rotation.x;
    for (let i = 1; i < 4; i++) B['bar' + i].scale.y = .3 + .75 * abs(sin(t * (2.3 + i * .9) + i * 2)) * (.6 + .4 * m.w);
  },
  18: (B, R, t, m) => {
    B.core.rotation.z = t * 1.5; B.core.scale.setScalar(1 + .22 * sin(t * 5) ** 3);
    B.radar.rotation.y = sin(t * .8) * 1.3 + m.s;
    blink(B.eye, t * .7 % 1 < .85, .15);
    puffs([B.pipe1], [R.pipe1], t, .9, .8, m); puffs([B.pipe2], [R.pipe2], t + .55, .9, .8, m);
  },
};
// Slobber's tongue, whatever he wears. It trails out to the side in a run, flies up in a fall and slaps down when he lands.
// x never goes far above 0, that way lies the chest
const lick = (B, R, t, m, a, dt) => {
  const e = min(dt, .033), step = sin(a.ph * TAU) * m.w, idle = sin(t * 2.1);
  m.jv += ((cl(m.vy * .09, -1.1, .25) - m.j) * 130 - m.jv * 5) * e; m.j += m.jv * e;
  B.tng1.rotation.set(cl(m.j * .5 - abs(m.b) * .3 + .05 * step, -.8, .06), 0, m.s * .5 + .3 * m.w + .1 * idle);
  B.tng2.rotation.set(cl(m.j * .6 - .12 * abs(step), -.8, .08), 0, m.s * .6 + .35 * step + .13 * sin(t * 2.1 - .9));
  B.tng3.rotation.set(cl(m.j * .8 + .2 * step, -.9, .1), 0, m.s * .7 + .5 * sin(a.ph * TAU - 1.2) * m.w + .18 * sin(t * 2.1 - 1.8));
  // it stretches as it flops
  B.tng2.scale.y = 1 + cl(m.jv * .025, -.15, .25);
  // drool: a drop swells, lets go and falls
  ['drip1', 'drip2'].forEach((n, i) => {
    const o = B[n], k = (t * .7 + i * .55) % 1, fall = max(0, k - .55) / .45;
    o.position.copy(R[n]).y -= fall * fall * .55;
    o.scale.setScalar(max(OFF, min(1, k * 2.2) * (1 - fall * fall)));
  });
};
export function liven(rig, fit) {
  dressAv(rig, fit);
  const go = MOVES[fit] || AV[fit], tongue = rig.bones.tng1 && lick;
  if (!go && !tongue) return null;
  const B = rig.bones, R = {}, m = { b: 0, bv: 0, s: 0, sv: 0, w: 0, vy: 0, j: 0, jv: 0 };
  for (const k in B) R[k] = B[k].position.clone();
  let yaw = null, t = Math.random() * 9;
  return (dt, a) => {
    if (rig.still) return;
    const e = min(dt, .033), turn = yaw === null || !dt ? 0 : cl(Math.atan2(sin(a.yaw - yaw), cos(a.yaw - yaw)) / dt, -9, 9);
    yaw = a.yaw; t += dt;
    m.w += (min(1, Math.hypot(a.spd, a.vy * .6) / 11) - m.w) * min(1, dt * 6);
    m.vy += (a.vy - m.vy) * min(1, dt * 9);
    m.bv += ((cl(a.lz * .06, -.7, .7) - m.b) * 90 - m.bv * 7) * e; m.b += m.bv * e;
    m.sv += ((cl(-a.lx * .06 - turn * .07, -.7, .7) - m.s) * 90 - m.sv * 7) * e; m.s += m.sv * e;
    go?.(B, R, t, m, a, dt); tongue?.(B, R, t, m, a, dt);
  };
}
