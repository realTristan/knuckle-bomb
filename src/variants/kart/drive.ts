// How a kart drives, drifts, jumps and bumps. drive() is called by ../../vehicles.ts in place of its own driving.
import * as THREE from 'three';
import { clamp, V, rr, lerp } from '../../core.ts';
import { levelNow } from '../../rules.ts';
import { toon } from '../../toon.ts';
import { S, G, RAIL, HANDS, play, GO, WIDE, TOP, BOOST, wrap, GRAV, COL, X } from './state.ts';
import { mod, locate, solid } from './track.ts';

// ---------- the kart ----------
export function kartOf(id) {
  let k = S.kart.get(id);
  if (!k) {
    S.kart.set(
      id,
      (k = {
        at: mod(S.prog.get(id) ?? 0),
        rev: 0,
        started: false,
        jumped: -1,
        dir: 0,
        charge: 0,
        held: false,
        stun: 0,
        safe: 0,
        puff: 0,
        wrong: 0,
      }),
    );
  }
  return k;
}
// A kick of speed for a while
export const turbo = (id, t) => S.boost.set(id, Math.max(S.boost.get(id) || 0, t));
// Whether this page drives that player's kart
export const mineNow = (p) => p.id === G.me;
// the raised edges: put back inside, and what went outwards comes back in. Gives how hard it hit
function rails(v, h) {
  const s = S.seg[h.i],
    out = Math.abs(h.s) - RAIL,
    way = Math.sign(h.s);
  if (out <= 0 || v.p.y < h.y - 1.2 || v.p.y > h.y + 7) {
    return 0;
  }
  v.p.x -= s.side.x * way * out;
  v.p.z -= s.side.z * way * out;
  const go = (v.v.x * s.side.x + v.v.z * s.side.z) * way;
  if (go <= 0) {
    return 0.01;
  }
  const back = go + Math.min(go * 0.5 + 2, 8);
  v.v.x -= s.side.x * way * back;
  v.v.z -= s.side.z * way * back;
  return go;
}
// karts that pushed each other stay on the road too
export function fence(v) {
  if (S && v.driver) {
    rails(v, locate(v.p.x, v.p.z, kartOf(v.driver).at));
  }
}
// how fast this one may go today: the race stays close
function pace(p) {
  const q = S.prog.get(p.id) ?? 0;
  if (p.bot) {
    return clamp(1 - (q - S.human) * 0.012, 0.8, 1.22) * HANDS[levelNow()];
  }
  return 1 + clamp((S.first - q - 4) * 0.007, 0, 0.17);
}
// hold jump or slide while steering: the kart slides round the bend and the longer it does, the bigger the kick after
const CHARGE = [
  [1.9, 1.5, '#ff4df0'],
  [1.1, 1, '#ffb01f'],
  [0.5, 0.55, '#4be1ff'],
];
function drifting(v, p, k, o, run, dt) {
  const press = !!(o.drift || o.boost);
  if (press && !k.held && v.ground && !k.stun) {
    v.v.y = 5;
    v.ground = false;
    v.bounceV += 2;
    if (mineNow(p)) {
      G.audio?.play?.('jump', { own: 1, vol: 0.6 });
    }
  }
  k.held = press;
  if (press && !k.dir && Math.abs(o.strafe) > 0.25 && run > 12 && !k.stun) {
    k.dir = Math.sign(o.strafe);
  }
  if (!k.dir) {
    return;
  }
  if (press && run > 9 && !k.stun) {
    k.charge += dt * (o.strafe * k.dir > 0.2 ? 1.25 : 0.85);
    return;
  }
  const got = !k.stun && CHARGE.find((c) => k.charge >= c[0]);
  if (got) {
    turbo(p.id, got[1]);
    kick(v, p);
  }
  k.dir = k.charge = 0;
}
// The sound, sparks and push of a turbo
export function kick(v, p) {
  play('jet', v.p);
  if (mineNow(p)) {
    G.fx?.shake?.(0.22);
    G.input?.rumble?.(0.6, 140);
  }
}
// (fx.puff copies what it is given)
const AT = V(),
  FLY = V();
function sparks(v, k, dt) {
  if (!k.dir || !v.ground || (k.puff -= dt) > 0) {
    return;
  }
  k.puff = 0.04;
  const c = CHARGE.find((q) => k.charge >= q[0])?.[2] || '#fff6e8',
    fx = -Math.sin(v.yaw),
    fz = -Math.cos(v.yaw);
  for (const way of [-1, 1]) {
    G.fx?.puff?.({
      p: AT.set(v.p.x - fx * 1.9 - fz * way * 1.4, v.p.y + 0.25, v.p.z - fz * 1.9 + fx * way * 1.4),
      v: FLY.set(rr(-2, 2), rr(1, 4), rr(-2, 2)),
      s: rr(0.16, 0.34),
      heat: 1.6,
      life: 0.24,
      c,
      c2: c,
    });
  }
}
// off the deck too far: straight back onto the next whole piece, facing on, safe for a moment
function rescue(v, p, k) {
  let i = k.at;
  for (let n = 0; n < S.N && (S.mask[i] != 3 || S.mask[mod(i + 1)] != 3 || S.mask[mod(i + 2)] != 3); n++) {
    i = mod(i + 1);
  }
  const s = S.seg[i];
  v.p.copy(s.mid);
  v.v.set(s.dx * 16, 0, s.dz * 16);
  v.yaw = s.yaw;
  v.ground = true;
  v.steer = 0;
  Object.assign(k, { at: i, jumped: -1, dir: 0, charge: 0, stun: 0, safe: G.time + 2.2 });
  S.boost.delete(p.id);
  G.fx?.ring?.(V(v.p.x, v.p.y + 0.2, v.p.z), 5, 0.45, '#ffcb1f', true);
  play('crate', v.p);
  if (mineNow(p)) {
    p.yaw = v.yaw;
    G.fx?.flash?.('#ffffff', 0.25);
  }
}
// one fixed step of one kart of mine, called by src/vehicles.ts in place of its own driving
export function drive(v, p, o, dt) {
  if (!S || !p) {
    return;
  }
  const k = kartOf(p.id);
  if (G.time < GO) {
    // stand dead still on the grid; a late foot on the gas gives a flying start
    v.v.set(0, 0, 0);
    v.boosting = false;
    v.ground = true;
    if (o.fwd > 0) {
      k.rev += dt;
    }
    return;
  }
  if (!k.started) {
    k.started = true;
    if (p.bot ? Math.random() < 0.5 : k.rev > 0.1 && k.rev < 1.3) {
      turbo(p.id, 1.4);
      kick(v, p);
    }
  }
  if (v.p.distanceToSquared(S.seg[k.at].mid) > 400) {
    k.at = mod(S.prog.get(p.id) ?? 0);
  }
  let h = locate(v.p.x, v.p.z, k.at);
  k.at = h.i;
  if (!isFinite(v.p.x + v.p.y + v.p.z + v.v.x + v.v.y + v.v.z + v.yaw) || v.p.y < h.y - 5 || Math.abs(h.s) > WIDE + 8) {
    rescue(v, p, k);
    return;
  }
  const fx = -Math.sin(v.yaw),
    fz = -Math.cos(v.yaw);
  let run = v.v.x * fx + v.v.z * fz,
    slip = v.v.x * -fz + v.v.z * fx;
  k.stun = Math.max(0, k.stun - dt);
  drifting(v, p, k, o, run, dt);

  // pads, ramps and the engine
  if (v.ground && S.pads.includes(h.i)) {
    if (!(S.boost.get(p.id) > 0.3)) {
      kick(v, p);
    }
    turbo(p.id, 0.9);
  }
  const left = S.boost.get(p.id) || 0;
  if (left > 0) {
    S.boost.set(p.id, left - dt);
  }
  v.boosting = left > 0;
  // no key held still rolls on
  const gas = o.fwd ? Math.sign(o.fwd) : 0.6,
    top = TOP * pace(p);
  if (k.stun) {
    run = lerp(run, Math.min(run, TOP * 0.35), Math.min(1, dt * 4));
  } else if (left > 0) {
    run = lerp(run, Math.max(BOOST, top + 8), Math.min(1, dt * 7));
  } else if (gas < 0) {
    run = Math.max(-10, run - (run > 0 ? 50 : 22) * dt);
  } else {
    run =
      run < top * gas
        ? Math.min(top * gas, run + (run < 14 ? 40 : 22) * dt)
        : lerp(run, top * gas, Math.min(1, dt * 1.6));
  }

  // steering, on the road and in the air alike
  v.steer = lerp(v.steer, k.stun ? 0 : o.strafe, Math.min(1, dt * 12));
  const bite = clamp(Math.abs(run) / 7, 0, 1) * (run < -0.5 ? -1 : 1);
  const turn = k.dir ? k.dir * (1.75 + v.steer * k.dir * 1.05) : v.steer * lerp(2.5, 1.9, clamp((run - 14) / 25, 0, 1));
  v.yaw -= turn * bite * dt;
  // hands off: the kart leans into the road. Facing the wrong way for a while turns it round
  const ahead2 = S.seg[mod(h.i + 2)],
    off = wrap(ahead2.yaw - v.yaw);
  k.wrong = Math.abs(off) > 2 ? k.wrong + dt : 0;
  if (!k.dir && Math.abs(o.strafe) < 0.15 && Math.abs(off) < 1.2 && run > 3) {
    v.yaw += off * Math.min(1, dt * 2.6);
  } else if (k.wrong > 1.2) {
    v.yaw += off * Math.min(1, dt * 4);
  }
  const grip = v.ground ? 10 : 2;
  slip = slip * Math.exp(-(k.dir ? 3.5 : grip) * dt) - k.dir * run * 0.45 * dt;
  v.slide = lerp(v.slide || 0, -k.dir * 0.38, Math.min(1, dt * 10));

  const nx = -Math.sin(v.yaw),
    nz = -Math.cos(v.yaw);
  v.v.x = nx * run - nz * slip;
  v.v.z = nz * run + nx * slip;
  v.p.x += v.v.x * dt;
  v.p.z += v.v.z * dt;
  h = locate(v.p.x, v.p.z, k.at);
  k.at = h.i;
  steerClear(v, h, dt);
  bounce(v, p, h, dt);
  upDown(v, p, k, h, dt);
  sparks(v, k, dt);
}
// off the edge and on: the speed stays and the nose comes round to the road, so nobody sticks to a wall
function bounce(v, p, h, dt) {
  const before = Math.hypot(v.v.x, v.v.z),
    into = rails(v, h);
  if (!into) {
    return;
  }
  const after = Math.hypot(v.v.x, v.v.z),
    off = wrap(S.seg[h.i].yaw - v.yaw);
  if (after > 1) {
    const k = (before * (into > 5 ? 0.92 : 1)) / after;
    v.v.x *= k;
    v.v.z *= k;
  }
  v.yaw += off * Math.min(1, dt * (Math.abs(off) < 1.6 ? 7 : 3));
  if (into <= 5) {
    return;
  }
  play('boing', v.p);
  v.leanV += rr(-3, 3);
  v.bounceV += 1.5;
  if (mineNow(p)) {
    G.fx?.shake?.(Math.min(0.25, into * 0.015));
  }
}
// A broken half ahead takes the kart over to the half that stays, sooner and harder the faster it goes. On the broken
// piece itself it is held there, so nobody drops into a missing half: only the gaps with a ramp are jumped.
function steerClear(v, h, dt) {
  const quick = Math.max(12, Math.hypot(v.v.x, v.v.z) * 0.55);
  for (let n = 0; n <= 10; n++) {
    const m = S.mask[mod(h.i + n)];
    if (m != 1 && m != 2) {
      continue;
    }
    const s = S.seg[h.i],
      way = m == 1 ? -1 : 1,
      short = WIDE * 0.45 - h.s * way;
    if (short > 0) {
      // already over the hole: pulled back hard
      const over = !n && h.s * way < 0;
      const d = Math.min(short, (over ? 40 : quick) * dt) * way;
      v.p.x += s.side.x * d;
      v.p.z += s.side.z * d;
    }
    return;
  }
}
function upDown(v, p, k, h, dt) {
  const s = S.seg[h.i],
    on = solid(h),
    along = Math.cos(wrap(s.yaw - v.yaw));
  // the ramp before a gap throws every kart over it, however slow it came. Once a visit: next lap it throws again
  if (k.jumped != h.i) {
    k.jumped = -1;
  }
  if (k.jumped != h.i && on && along > 0 && v.p.y < h.y + 2.5 && !S.mask[mod(h.i + 1)]) {
    k.jumped = h.i;
    v.ground = false;
    v.v.y = 11;
    turbo(p.id, 0.8);
    const run = Math.hypot(v.v.x, v.v.z),
      up = Math.max(28, run) / (run || 1);
    v.v.x *= up;
    v.v.z *= up;
    play('boing', v.p);
    if (mineNow(p)) {
      G.fx?.shake?.(0.3);
      G.fx?.pop?.('Jump', V(v.p.x, v.p.y + 4, v.p.z), 40, '#ffcb1f', true);
    }
  }
  if (v.ground && on) {
    v.p.y = h.y;
    v.v.y = 0;
  } else {
    v.ground = false;
    v.v.y -= GRAV * (v.v.y < 0 ? 1.15 : 1) * dt;
    v.p.y += v.v.y * dt;
    // down onto the deck, or the deck came up under it
    if (on && v.p.y <= h.y && (v.v.y <= 0 || v.p.y < h.y - 0.15) && v.p.y > h.y - 1.5) {
      const hard = -v.v.y;
      v.p.y = h.y;
      v.v.y = 0;
      v.ground = true;
      v.bounceV -= Math.min(hard * 0.3, 4);
      if (hard > 7) {
        play('land', v.p);
        if (mineNow(p)) {
          G.fx?.shake?.(0.15);
        }
      }
    }
  }
  const want = v.ground ? Math.atan2(s.q.y - s.p.y, s.l) * along : clamp(v.v.y * 0.025, -0.35, 0.4);
  v.pitch = lerp(v.pitch, want, Math.min(1, dt * 12));
}

// ---------- looks ----------
export function many(g, n, ink) {
  const o = new THREE.InstancedMesh(g.geo, toon(), n),
    line = new THREE.InstancedMesh(g.ink, ink, n);
  line.instanceMatrix = o.instanceMatrix;
  o.frustumCulled = line.frustumCulled = false;
  for (let i = 0; i < n; i++) {
    o.setColorAt(i, COL.set('#fff'));
  }
  X.layer.add(o, line);
  return o;
}
