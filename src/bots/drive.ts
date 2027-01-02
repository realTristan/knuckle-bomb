// A bot at the wheel: sends orders through G.vehicles.drive.
import { clamp, G, rr, lerp } from '../core.ts';
import { S, visible, flat, aim, A, gauss, smart, turn } from './state.ts';
import { level } from './table.ts';
import { aimFor } from './goals.ts';
import { findPath } from './path.ts';

// ---------- driving ----------
export const wheel = { fwd: 0, strafe: 0, up: 0, fire: false, alt: false, boost: false, drift: false };

// a boat: the map says where there is room for one. Join the round that is closest
function laneFor(b, v) {
  if (b.lane) {
    return;
  }
  let best = 1e9;
  for (const l of S.W.map?.lanes || []) {
    l.forEach((q, i) => {
      const r = l[(i + 1) % l.length],
        x = r[0] - q[0],
        z = r[1] - q[1],
        t = clamp(((v.p.x - q[0]) * x + (v.p.z - q[1]) * z) / (x * x + z * z), 0, 1),
        d = Math.hypot(q[0] + x * t - v.p.x, q[1] + z * t - v.p.z);
      if (d < best) {
        best = d;
        b.lane = l;
        b.laneAt = (i + 1) % l.length;
      }
    });
  }
}

/** Every frame while a bot sits in a vehicle: aim, steer, shoot, and get out when stuck or done. */
export function drive(p, b, v, dt, foe) {
  b.rideT += dt;
  p.jet = p.firing = false;
  if (v.kind != 'boat') {
    b.lane = null;
  }
  const seen = foe && visible(b, foe.id, 0.6),
    d = foe ? flat(v.p, foe.p) : 99;
  Object.assign(wheel, { fwd: 0, strafe: 0, up: 0, fire: false, alt: false, boost: false, drift: false });
  if (v.p.distanceTo(b.wall) > 2.5) {
    b.wall.copy(v.p);
    b.backT = 0;
  } else {
    b.backT += dt;
  }
  const boat = v.kind == 'boat',
    done = boat ? b.rideT > 30 && G.vehicles.shore(v) : b.rideT > 24;
  if (done || ((v.hp < v.maxHp * 0.22 || b.backT > (boat ? 9 : 3.6)) && (!boat || G.vehicles.shore(v)))) {
    b.rideT = b.backT = 0;
    b.rideOff = G.time + rr(15, 30);
    b.goal = '';
    G.vehicles.exit(p);
    return;
  }
  let yaw = p.yaw,
    pitch = -0.05;
  // not seen: look where they are going, no turret that follows through walls. The chopper has to fly there
  if (!seen && v.kind != 'chopper' && v.kind != 'mech') {
    yaw = v.yaw;
  }
  if (foe && (seen || v.kind == 'chopper')) {
    aim.copy(foe.p).y += 1.2;
    aim.sub(A.copy(v.p).setY(v.p.y + 2.6));
    yaw = Math.atan2(-aim.x, -aim.z) + b.ex;
    pitch = Math.atan2(aim.y, Math.hypot(aim.x, aim.z)) + b.ey;
    if ((b.errT -= dt) < 0) {
      b.errT = rr(0.3, 0.7);
      b.ex = gauss() * lerp(0.2, 0.04, smart(b)) * level().aim;
      b.ey = b.ex * 0.4;
    }
  }
  const off = turn(p.yaw, yaw),
    rate = 4 * level().turn * dt;
  p.yaw = turn(0, p.yaw + clamp(off, -rate, rate));
  p.pitch = clamp(p.pitch + clamp(pitch - p.pitch, -rate, rate), -1.2, 1.2);
  wheel.fire = !!seen && Math.abs(off) < 0.2 && d < 45 && G.time > b.react && G.time % 2.4 < 0.5 + smart(b);
  if (boat) {
    laneFor(b, v);
  }
  if (v.kind == 'chopper') {
    const up = (foe ? foe.p.y : 0) + 12 - v.p.y;
    wheel.up = clamp(up / 3, -1, 1);
    wheel.fwd = up < 5 ? clamp((d - 16) / 6, -1, 1) : 0;
    wheel.strafe = d < 24 ? b.side * 0.6 : 0;
    if (G.time > b.sideT) {
      b.sideT = G.time + rr(2, 4);
      b.side = -b.side;
    }
  } else if (boat) {
    if (!b.lane) {
      return;
    }
    // along the round, slower where it bends
    let to = b.lane[b.laneAt];
    if (Math.hypot(to[0] - v.p.x, to[1] - v.p.z) < 3.2) {
      to = b.lane[(b.laneAt = (b.laneAt + 1) % b.lane.length)];
    }
    const e = turn(v.yaw, Math.atan2(v.p.x - to[0], v.p.z - to[1])),
      far = Math.hypot(to[0] - v.p.x, to[1] - v.p.z),
      back = b.backT > 1 && b.backT % 2.4 < 1.5;
    wheel.strafe = clamp(-e * 2.4, -1, 1) * (back ? -1 : 1);
    const onward = Math.abs(e) > 0.5 ? 0.25 : clamp(far / 14, 0.4, 1);
    wheel.fwd = back ? -1 : onward;
    wheel.boost = !back && Math.abs(e) < 0.06 && far > 22;
  } else {
    if (b.wish?.go) {
      if (G.time > b.goalT) {
        aimFor(p, b, 'go', b.wish.go.x, b.wish.go.y, b.wish.go.z, 1);
      }
      foe = null;
    } else if (G.time > b.goalT) {
      const q = seen ? foe.p : b.goalP;
      aimFor(p, b, 'hunt', q.x, 0, q.z, 2);
    }
    if (b.want) {
      findPath(p, b);
    }
    let to = foe && seen ? foe.p : b.goalP;
    while (b.at >= 0 && b.at < b.path.length) {
      to = S.nav.nodes[b.path[b.at] >> 2];
      if (flat(to, v.p) > 4) {
        break;
      }
      b.at++;
    }
    const e = turn(v.yaw, Math.atan2(v.p.x - to.x, v.p.z - to.z)),
      back = b.backT > 1 && b.backT % 2.4 < 1.5;
    wheel.strafe = clamp(-e * 2.2, -1, 1) * (back ? -1 : 1);
    const ahead = Math.abs(e) > 1.9 ? 0.45 : 1;
    wheel.fwd = back ? -1 : ahead;
    wheel.boost = v.kind == 'buggy' && !back && Math.abs(e) < 0.15 && flat(to, v.p) > 9;
    if (v.kind == 'mech') {
      // it walks any way it likes: look at the foe, step towards the next place, and use all it has
      if (!seen) {
        p.yaw = turn(0, p.yaw + clamp(turn(p.yaw, Math.atan2(v.p.x - to.x, v.p.z - to.z)), -rate * 2, rate * 2));
      }
      const x = to.x - v.p.x,
        z = to.z - v.p.z,
        l = Math.hypot(x, z) || 1,
        s = Math.sin(p.yaw),
        c = Math.cos(p.yaw),
        close = d < 6;
      wheel.fwd = close ? 0 : (-x * s - z * c) / l;
      wheel.strafe = close ? 0 : (x * c - z * s) / l;
      wheel.up = to.y - v.p.y > 2.5 ? 1 : 0;
      wheel.fire = !!seen && d < 8;
      wheel.alt = !!seen && d > 9 && d < 50;
      wheel.drift = !!seen && v.ground && d > 9 && d < 22;
      if (wheel.fire) {
        b.backT = 0;
      }
    }
  }
  G.vehicles.drive(p, wheel);
}
