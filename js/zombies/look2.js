// What the eight zombies of the four areas do beside walking: how they hold themselves, what they carry and give off.
// What they look like: tools/zombies/areas.js and bodies/areas.js
import * as THREE from 'three';
import { V, clamp, lerp, rr, pick } from '../core.js';

const PI = Math.PI;
const A = V(), M = new THREE.Matrix4(), M2 = new THREE.Matrix4();
const ease = k => k * k * (3 - 2 * k);
const MUD = '#7a5232', MUD2 = '#5b3a22', OOZE = '#8dff3c';
let mesh, puddles = [];
export function init(all) { mesh = all; }
export function clear() { puddles.length = 0; }


// ---------- how they move. Only z.sp and z.sk say what special thing is going on
const special = z => (z.sp > 0 ? { sk: z.sk, sp: clamp(z.sp, 0, 1) } : { sk: '', sp: 0 });
export function pose(z, Q, v, t, dead) {
  const { sk, sp } = dead ? { sk: '', sp: 0 } : special(z), s = z.seed % 997, go = z.act == 'walk', busy = z.act == 'swing' || z.act == 'rise';
  const walk = Math.min(1, v.speed / 2), step = Math.sin(v.ph);
  if (z.k == 'porter') {
    // hauling: bent to one side, the case arm trailing
    if (!busy) { Q.aR = .5 + step * .06 * walk; Q.oR = -.24; Q.roll += .1; Q.lean += .1; }
    if (sk == 'throw') {
      const up = ease(clamp(sp / .5, 0, 1)), go2 = ease(clamp((sp - .55) / .12, 0, 1)), back = ease(clamp((sp - .75) / .25, 0, 1));
      Q.aR = lerp(lerp(lerp(.5, 2.3, up), -2.1, go2), .5, back); Q.oR = -.3;
      Q.aL = lerp(-1.4 * up, -.2, back); Q.twist = (-.7 * up + 1.2 * go2) * (1 - back); Q.lean = .14 - .3 * up + .65 * go2 * (1 - back); Q.jaw = .5 * up;
    }
  } else if (z.k == 'sleeper') {
    if (go) { Q.aL = -1.45 + step * .08; Q.aR = -1.38 - step * .08; Q.hz += .25; }
    if (sk == 'doze') {
      const k = Math.min(1, sp * 8), breath = Math.sin(t * 2 + s);
      Q.lean = lerp(Q.lean, .24 + breath * .03, k); Q.roll = lerp(Q.roll, Math.sin(t * .9 + s) * .09, k);
      Q.hx = lerp(Q.hx, .34 + breath * .07, k); Q.hz = lerp(Q.hz, .42, k); Q.hy *= 1 - k; Q.jaw = lerp(Q.jaw, .1 + breath * .1, k);
      Q.aL = lerp(Q.aL, -.08, k); Q.aR = lerp(Q.aR, -.12, k); Q.lL *= 1 - k; Q.lR *= 1 - k;
    }
  } else if (z.k == 'tin') {
    // both hands on the door
    Q.lean *= .6; Q.hx += .05;
    if (z.act != 'swing') { Q.aL = -1.05 + step * .05; Q.aR = -1.05 - step * .05; Q.oL = .22; Q.oR = -.22; }
    Q.roll += step * .08 * walk; Q.y = Math.abs(Math.cos(v.ph)) * .06 * walk;
  } else if (z.k == 'magnet') {
    if (go) Q.lean += .16;
    if (sk == 'pull') {
      const k = Math.min(1, sp * 5) * Math.min(1, (1 - sp) * 8 + .2), shake = Math.sin(t * 38) * .05;
      Q.lean = lerp(Q.lean, 1.02, k); Q.hx = lerp(Q.hx, -.3, k); Q.aL = lerp(Q.aL, .9 + shake, k); Q.aR = lerp(Q.aR, .9 - shake, k);
      Q.oL = lerp(Q.oL, .75, k); Q.oR = lerp(Q.oR, -.75, k); Q.lL = lerp(Q.lL, -.5, k); Q.lR = lerp(Q.lR, .5, k); Q.roll += shake * k; Q.jaw = lerp(Q.jaw, .7, k);
    }
  } else if (z.k == 'digger' || z.k == 'mole') {
    if (go) { Q.lean += .26; Q.aL = -.55 - step * .8 * walk; Q.aR = -.55 + step * .8 * walk; Q.oL = .22; Q.oR = -.22; }
    if (sk == 'under') {
      // head first down, then up with both shovels in the air
      const down = ease(clamp(sp / .22, 0, 1)), up = ease(clamp((sp - .78) / .22, 0, 1)), depth = down * (1 - up);
      Q.y -= depth * 3.4;
      Q.lean = sp < .5 ? .14 + down * 1.1 : -.25 * (1 - up);
      const dig = Math.sin(t * 30) * .7;
      Q.aL = sp < .5 ? -2.4 + dig : -2.7; Q.aR = sp < .5 ? -2.4 - dig : -2.7; Q.oL = sp < .5 ? .2 : .7; Q.oR = -Q.oL; Q.jaw = .6;
    }
  } else if (z.k == 'ghost') {
    const bob = Math.sin(t * 2.2 + s);
    if (z.act != 'rise') Q.y = .34 + bob * .12;
    if (go || z.act == 'run') { Q.lean = .3 + bob * .04; Q.aL = -1.3 + Math.sin(t * 3 + s) * .25; Q.aR = -1.3 + Math.sin(t * 3 + s + 2) * .25; Q.oL = .3; Q.oR = -.3; Q.hx = -.25; }
    Q.roll = Math.sin(t * 1.4 + s) * .12;
    if (sk == 'fade') { const k = Math.sin(sp * PI); Q.lean += .45 * k; Q.aL -= .5 * k; Q.aR -= .5 * k; Q.jaw = .6 * k; }
  } else if (z.k == 'sparky') {
    // it cannot keep still
    const jerk = Math.sin(t * 23 + s) * Math.max(0, Math.sin(t * 3.1 + s));
    Q.roll += jerk * .07; Q.hz += jerk * .16; Q.aL += jerk * .2; Q.aR -= jerk * .2;
    if (sk == 'zap') {
      const k = Math.min(1, sp * 6), q = Math.sin(t * 55) * .14;
      Q.aL = lerp(Q.aL, -.5 + q, k); Q.aR = lerp(Q.aR, -.5 - q, k); Q.oL = lerp(Q.oL, 1.75 + q, k); Q.oR = lerp(Q.oR, -1.75 + q, k);
      Q.lean = lerp(Q.lean, -.22, k); Q.hx = lerp(Q.hx, -.4, k); Q.roll += q * k * .6; Q.lL = lerp(Q.lL, -.25, k); Q.lR = lerp(Q.lR, .25, k); Q.jaw = .8 * k;
    }
  } else if (z.k == 'glow') {
    if (go) { Q.roll += step * .17 * walk; Q.oL = .34; Q.oR = -.34; }
    if (sk == 'ooze') {
      const k = Math.sin(sp * PI), q = Math.sin(t * 31) * .07;
      Q.y -= .3 * k; Q.lean += .35 * k; Q.hx -= .4 * k; Q.aL = lerp(Q.aL, -.3, k); Q.aR = lerp(Q.aR, -.3, k); Q.oL = lerp(Q.oL, 1, k); Q.oR = lerp(Q.oR, -1, k);
      Q.lL = lerp(Q.lL, -.45, k); Q.lR = lerp(Q.lR, -.45, k); Q.roll += q * k; Q.jaw += .5 * k;
    }
  }
}
// how much bigger its belly is just now
export const swell = (z, t) => (z.k == 'glow' && z.sk == 'ooze' && z.sp > 0 ? Math.sin(clamp(z.sp, 0, 1) * PI) * (.14 + Math.sin(t * 26) * .05) : 0);
// a ghost that is fading is drawn with the faint meshes
export const faded = (z, name) => (z.k == 'ghost' && z.sk == 'fade' && z.sp > .12 && z.sp < .88 ? name + '~' : name);

function mound(c, x, y, z, s) {
  c.put(mesh.areas_diggermound, M.compose(A.set(x, y, z), c.Q.identity(), c.S.setScalar(s)), c.K);
}
// true when all of it is below ground and only the heap shows
export function under(z, c) {
  if (z.k != 'digger' && z.k != 'mole' || z.sk != 'under' || !(z.sp > 0)) return false;
  const sp = clamp(z.sp, 0, 1), { x, y, z: w } = z.p, buried = sp > .22 && sp < .78;
  c.K.setRGB(1, 1, 1);
  mound(c, x, y, w, z.scale * (buried ? 1 + Math.sin(c.t * 18) * .07 : .6 + Math.sin(Math.min(1, Math.min(sp, 1 - sp) / .22) * PI / 2) * .5));
  if (c.tick) for (let i = 0; i < (buried ? 1 : 3); i++) c.bit('cube', x + rr(-.6, .6), y + .2, w + rr(-.6, .6), rr(-2, 2), rr(2, 5), rr(-2, 2), rr(.09, .2), rr(.3, .7), pick([MUD, MUD2]), 18);
  return buried;
}

// ---------- what it carries and gives off. Called when the zombie's own parts are in place
export function extras(z, c) {
  const k = z.k, { sk, sp } = c.dead ? { sk: '', sp: 0 } : special(z), { x, y, z: w } = z.p, size = z.scale || 1, t = c.t;
  if (k == 'porter') {
    // gone once thrown, back in hand when the next throw is over
    if (sk == 'throw' && sp > .6) return;
    const swing = z.act == 'swing' || sk == 'throw';
    c.piece('areas_portercase', c.joint(M2, c.ARM, -.04, -1.22, .2, swing ? 0 : -c.P.aR * .85, 0, swing ? 0 : .1));
    if (c.tick && !c.dead && !swing && c.speed > 1) c.bit('puff', x + Math.sin(z.yaw) * .7, y + .15, w + Math.cos(z.yaw) * .7, 0, .5, 0, rr(.15, .3), .5, '#b39a76', 0, '#6e5844', .5);
  } else if (k == 'sleeper' && sk == 'doze') {
    c.piece('areas_sleeperlids', c.HEAD);
    for (let i = 0; i < 3; i++) {
      const a = (t * .45 + i / 3 + (z.seed % 10) / 10) % 1, s = (.35 + a * .75) * Math.min(1, (1 - a) * 4) * size;
      c.put(mesh.areas_sleeperz, M.compose(A.set(x + (.4 + a * .7 + Math.sin(a * 9) * .14) * size, y + (3 + a * 1.5) * size, w), c.cam, c.S.setScalar(s)), c.K.setRGB(1, 1, 1));
    }
  } else if (k == 'magnet' && sk == 'pull' && c.tick) {
    // bits of scrap fly in from the front
    const fx = -Math.sin(z.yaw), fz = -Math.cos(z.yaw);
    for (let i = 0; i < 3; i++) {
      const d = rr(2.5, 7), side = rr(-.35, .35) * d, h = rr(.3, 2.6), px = x + fx * d - fz * side, pz = w + fz * d + fx * side, life = .3;
      c.bit('cube', px, y + h, pz, (x - px) / life, (1.9 * size - h) / life, (w - pz) / life, rr(.07, .15), life * .9, pick(['#ff5a6a', '#dfe6f2', '#7fb8ff']));
    }
  } else if (k == 'sparky' && !c.dead) {
    // a crackle now and then, and a storm of it when it zaps
    const zap = sk == 'zap', beat = t * 14 + z.seed % 97 | 0;
    if (zap || Math.sin(beat * 12.9898) > .45) {
      const s = size * (zap ? .9 + sp * .8 + Math.sin(t * 40) * .15 : .45);
      c.put(mesh.areas_sparkyzap, M.compose(A.set(x + (zap ? 0 : Math.sin(beat * 7.3) * .4), y + (zap ? 1.8 : 1.6 + Math.sin(beat * 3.1) * .8) * size, w), c.spin(beat * 2.4), c.S.setScalar(s)), c.K.setRGB(1, 1, 1));
    }
    if (c.tick && (zap || Math.random() < .25)) for (let i = zap ? 4 : 1; i--;) c.bit('cube', x + rr(-.5, .5) * size, y + rr(.6, 2.8) * size, w + rr(-.5, .5) * size, rr(-4, 4) * (zap ? 1.6 : .6), rr(-1, 4), rr(-4, 4) * (zap ? 1.6 : .6), rr(.05, .1), rr(.15, .35), pick(['#fff9a8', '#8fe6ff', '#ffffff']), 12);
  } else if (k == 'glow') {
    if (c.dead) return;
    let last = c.v.puddle;
    if (sk == 'ooze') {
      if (!last || last.done) puddles.push(last = c.v.puddle = { x, y, z: w, born: c.now, sp: 0, size, turn: (z.seed % 628) / 100, done: false });
      last.sp = Math.max(last.sp, sp);
    } else if (last) last.done = true;
    if (c.tick && Math.random() < (sk == 'ooze' ? 1 : .12)) c.bit('cube', x + rr(-.5, .5) * size, y + rr(.8, 2.2) * size, w + rr(-.5, .5) * size, rr(-.4, .4), rr(-.5, 1), rr(-.4, .4), rr(.07, .13), .6, pick([OOZE, '#c9ff5a']), 14);
  }
}
// the puddles stay a while after the zombie has moved on, then dry up
export function drawPuddles(c) {
  for (let i = puddles.length; i--;) {
    const p = puddles[i], age = c.now - p.born;
    if (age > 6 || age < 0) { puddles.splice(i, 1); continue; }
    const s = ease(clamp(p.sp * 1.3, 0, 1)) * clamp((6 - age) / 1.5, 0, 1) * p.size * 1.15;
    c.put(mesh.areas_glowpuddle, M.compose(A.set(p.x, p.y + .05, p.z), c.spin(p.turn), c.S.setScalar(s)), c.K.setRGB(1, 1, 1));
  }
}
