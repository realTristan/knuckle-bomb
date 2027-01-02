// Buggy and tank: floor under the axles, gas, steering, drifting, ramps, and the soft edge of the map (edge, turnIn), which
// boats, choppers and the mech use too.
import { clamp, G, lerp, V, rr } from '../core.ts';
import { ahead, fwd, side, at, a1, S, ease, play } from './state.ts';
import { dust } from './looks.ts';
import { walls } from './walls.ts';

// floor under the front and back axle. Things up to a block high are climbed
export function floorUnder(v) {
  ahead(v.yaw, fwd);
  side.set(-fwd.z, 0, fwd.x);
  const L = v.len ?? (v.len = v.K.len + v.K.rad * 0.55),
    B = v.K.rad * 0.7,
    top = v.p.y + 1.25;
  let f = -99,
    b = -99;
  for (let s = -1; s < 2; s += 2) {
    at(v, L, s * B, a1);
    f = Math.max(f, S.W.ground(a1.x, a1.z, top));
    at(v, -L, s * B, a1);
    b = Math.max(b, S.W.ground(a1.x, a1.z, top));
  }
  v.gf = f;
  v.gb = b;
  return Math.max((f + b) / 2, S.W.ground(v.p.x, v.p.z, top));
}

/** Tip the nose with the ground or the fall. */
export function slope(v, ground, dt) {
  const L = v.len * 2,
    want = ground ? Math.atan2(clamp(v.gf - v.gb, -2, 2), L) : clamp(v.v.y * 0.022, -0.45, 0.35);
  v.pitch = ease(v.pitch, want, ground ? 14 : 3, dt);
}

// the edge of the map for the whole body, not for each wheel: it takes away only the speed towards the outside,
// softly and early, and gives back how hard the vehicle leans on it (0..1)
export const press = { x: 0, z: 0, k: 0 };

/** Keep the whole body inside the map, softly. */
export function edge(v, dt) {
  const K = v.K,
    fx = K.len * Math.abs(fwd.x) + K.rad + 0.1,
    fz = K.len * Math.abs(fwd.z) + K.rad + 0.1;
  press.x = soft(v, 'x', (S.W.map?.bx ?? 36) - fx, dt);
  press.z = soft(v, 'z', (S.W.map?.bz ?? 36) - fz, dt);
  press.k = Math.max(Math.abs(press.x), Math.abs(press.z));
}

function soft(v, a, limit, dt) {
  const s = Math.sign(v.p[a]) || 1,
    room = limit - Math.abs(v.p[a]),
    out = v.v[a] * s;
  const cap = room > 0 ? Math.min(Math.sqrt(180 * room), room * 9) : 0;
  if (out > cap) {
    v.v[a] = cap * s;
  }
  if (room < 0) {
    v.p[a] += s * room * (1 - Math.exp(-9 * dt));
  }
  return -s * clamp(1 - room / 2.5, 0, 1);
}

// whoever drives on against the edge is turned along it and a little back inside
export function turnIn(v, dir, steer, dt) {
  const k = press.k,
    hx = fwd.x * dir,
    hz = fwd.z * dir,
    l = Math.hypot(press.x, press.z) || 1,
    inward = (hx * press.x + hz * press.z) / l;
  if (!k || !dir || inward > 0.25) {
    if (!k) {
      v.edgeSide = 0;
    }
    return 0;
  }
  if (Math.abs(steer) > 0.3) {
    v.edgeSide = -Math.sign(steer) * (dir < 0 ? -1 : 1);
  }
  // the shorter way round, towards the middle when it stands straight
  if (!v.edgeSide) {
    const side = hz * press.x - hx * press.z;
    v.edgeSide = Math.abs(side) > 0.08 * l ? Math.sign(side) : Math.sign(hz * -v.p.x - hx * -v.p.z) || 1;
  }
  return v.edgeSide * k * k * clamp((0.3 - inward) * 3, 0, 1) * (v.kind == 'tank' ? 1.7 : 3) * dt;
}

/** One step of a buggy or tank. */
export function roll(v, p, o, dt) {
  const K = v.K,
    tank = v.kind == 'tank',
    floor = floorUnder(v),
    grav = 27 * (G.grav ?? 1);
  let run = v.v.x * fwd.x + v.v.z * fwd.z,
    slip = v.v.x * side.x + v.v.z * side.z;

  // up and down
  if (v.ground && floor > v.p.y - 0.4 && v.v.y <= 0.5) {
    const y = v.p.y + clamp(floor - v.p.y, -12 * dt, (8 + Math.abs(run) * 0.6) * dt);
    v.climb = ease(v.climb, (y - v.p.y) / dt, 9, dt);
    v.p.y = y;
    v.v.y = 0;
  } else {
    if (v.ground) {
      v.ground = false;
      v.v.y = Math.max(v.v.y, clamp(v.climb * 1.15, 0, 11), clamp((Math.abs(run) - 12) * 0.2, 0, 4.5));
    } // off the ramp
    v.v.y = Math.max(v.v.y - grav * dt, -40);
    v.p.y += v.v.y * dt;
    if (v.p.y <= floor && v.v.y <= 0) {
      const hard = -v.v.y;
      v.p.y = Math.max(v.p.y, floor - 0.6);
      v.ground = true;
      v.v.y = v.climb = 0;
      v.bounceV -= Math.min(hard * 0.32, 5);
      if (hard > 6) {
        play('land', v.p, clamp(hard / 18, 0.4, 1.2), 0.7);
        dust(v, 8);
      }
      if (hard > 9 && p?.id == G.me) {
        G.fx?.shake?.(clamp(hard * 0.014, 0, 0.35));
        G.input?.rumble?.(0.6, 120);
      }
    }
  }

  // engine and steering
  // backing out of a dead end, see guard()
  const out = v.free > 0 && o.fwd,
    want = out ? -v.freeDir : o.fwd;
  v.free = Math.max(0, v.free - dt);
  const boost = !out && !tank && o.boost && !v.dry && (o.fwd > 0 || run > 6);
  v.boosting = !!boost;
  v.fuel = clamp(v.fuel + (boost ? -dt / 1.9 : dt / 3.5), 0, 1);
  // empty: it comes back when the key is let go or after a moment, instead of stuttering
  if (!v.fuel) {
    v.dry = true;
  } else if (!o.boost || v.fuel > 0.3) {
    v.dry = false;
  }
  const gas = boost ? 1 : want,
    grip = v.ground ? 1 : 0.12,
    icy = S.W.slick?.(v.p) ? 0.35 : 1;
  if (gas > 0) {
    const top = boost ? K.boost : K.top * gas;
    if (run < top) {
      const braking = run < 0 ? 2.2 : 1;
      run = Math.min(top, run + K.acc * (boost ? 1.9 : braking) * grip * dt);
    } else {
      run = ease(run, top, 1.4, dt);
    }
  } else if (gas < 0) {
    run = Math.max(-K.back, run + gas * K.acc * (run > 0 ? 1.9 : 0.8) * grip * dt);
  } else {
    const coast = p ? 0.9 : 2.5;
    run = ease(run, 0, v.ground ? coast : 0.05, dt);
  }

  v.steer = ease(v.steer, o.strafe, 9, dt);
  const drifting = !tank && o.drift && Math.abs(run) > 6,
    pace = clamp(Math.abs(run) / 9, 0, 1);
  const bite = tank ? 1 : pace * lerp(1, 0.68, clamp((Math.abs(run) - 12) / 22, 0, 1));
  const turn = v.steer * K.turn * bite * (drifting ? 1.5 : 1) * (run < -0.5 && !tank ? -1 : 1) * (v.ground ? 1 : 0.45);
  if (v.ground) {
    slip *= Math.exp(-(drifting ? K.drift : K.grip) * icy * dt);
  }
  // the slide feeds the speed again, so long drifts are worth it
  if (drifting && v.ground) {
    run += Math.sign(run) * Math.min(Math.abs(slip) * 0.35, 6) * dt;
  }
  v.drift = drifting && v.ground && Math.abs(slip) > 3;
  v.v.x = fwd.x * run + side.x * slip;
  v.v.z = fwd.z * run + side.z * slip;
  if (v.brakeT > 0) {
    const k = Math.exp(-v.brake * dt);
    v.brakeT -= dt;
    v.v.x *= k;
    v.v.z *= k;
  }
  edge(v, dt);
  const by = out ? v.freeTurn * dt : turnIn(v, Math.sign(gas), o.strafe, dt) - turn * dt;
  v.yaw += clamp(by, -4 * dt, 4 * dt);

  v.p.x += v.v.x * dt;
  v.p.z += v.v.z * dt;
  slope(v, v.ground, dt);
  walls(v, run, gas, dt);

  if (v.drift && (v.smokeT -= dt) < 0) {
    v.smokeT = 0.05;
    dust(v, 2, true);
    play('slide', v.p, 0.35, 0.8);
  }
  if (boost) {
    for (let s = -1; s < 2; s += 2) {
      at(v, -2.7, s * 0.55, a1);
      a1.y += 1.6;
      G.fx?.puff?.({
        p: a1.clone(),
        v: V(v.v.x * 0.5 + rr(-1, 1), rr(0, 1), v.v.z * 0.5 + rr(-1, 1)),
        s: rr(0.25, 0.45),
        heat: 1.5,
        life: 0.22,
        drag: 3,
        c: '#ffb01f',
        c2: '#ff5a1f',
      });
    }
  }
}
