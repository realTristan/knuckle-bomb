// Never stuck (guard: pads, walls that grew back, backing out of dead ends), vehicles pushing each other and people, and
// running people over (squash, run by the client that moves the vehicle).
import { clamp, arr, G, V } from '../core.ts';
import { edgeX, edgeZ, S, say, a1, play, P, ahead, a2, fwd, list, simulates, of, side } from './state.ts';
import { control, IDLE } from './frame.ts';
import { PI } from './kinds.ts';
import { friend } from './damage.ts';

// ---------- never stuck ----------
export function guard(v, dt) {
  if (!isFinite(v.p.x + v.p.y + v.p.z + v.v.x + v.v.y + v.v.z + v.yaw)) {
    v.p.copy(v.home);
    v.v.set(0, 0, 0);
    v.yaw = v.homeYaw;
  }
  v.p.x = clamp(v.p.x, -edgeX(), edgeX());
  v.p.z = clamp(v.p.z, -edgeZ(), edgeZ());
  if (v.p.y < -1) {
    v.p.y = Math.max(0, S.W.ground(v.p.x, v.p.z, 2));
    v.v.y = 0;
  }
  // covered by a wall that grew back or by rubble: move up until it fits
  if (v.kind != 'tank' && S.W.solid(v.p.x, v.p.y + (v.kind == 'mech' ? 2.4 : 1.2), v.p.z)) {
    S.broke = 0;
    if (v.driver && v.smashT < S.now) {
      v.smashT = S.now + 0.3;
      say('smash', v, { p: arr(a1.copy(v.p).setY(v.p.y + 1.7)), yaw: 2.6, hp: (Math.random() * 4999) | 0 });
    }
    if (!S.broke) {
      v.p.y += 9 * dt;
      v.v.y = Math.max(v.v.y, 0);
    }
  }
  for (const q of S.W.pads || []) {
    // a parked one beside a pad was thrown up for the whole match
    if (v.padT > S.now || v.kind == 'chopper' || (!v.driver && v.v.x ** 2 + v.v.z ** 2 < 1)) {
      break;
    }
    if (Math.hypot(v.p.x - q.p.x, v.p.z - q.p.z) > q.r + 0.8 || Math.abs(v.p.y - q.p.y) > 1.3) {
      continue;
    }
    v.padT = S.now + 0.6;
    v.ground = false;
    v.p.y += 0.2;
    v.v.y = (q.up || 20) * (v.kind == 'tank' ? 0.6 : 0.85);
    v.bounceV += 3;
    play('jump', v.p, 1, 0.6);
  }
  const o = v.driver ? control(P(v.driver)) : IDLE;
  if (v.stuckP.distanceToSquared(v.p) > 1.2 || !o.fwd || v.kind == 'chopper' || v.kind == 'mech') {
    if (!v.free) {
      v.tries = 0;
    }
    v.stuckP.copy(v.p);
    v.stuck = 0;
    return;
  }
  v.stuck += dt;
  if (v.stuck < 1.3 || v.free) {
    return;
  }
  v.stuck = 0.3;
  // back out while turning towards the most open side. When even that fails: hop
  let best = 0,
    far = -1;
  v.freeDir = Math.sign(o.fwd);
  a1.copy(v.p).setY(v.p.y + 1.5);
  for (const a of [0.8, -0.8, 1.2, -1.2, 1.8, -1.8, 2.6, -2.6]) {
    const w = S.W.ray(a1, ahead(v.yaw + a + (o.fwd < 0 ? PI : 0), a2), 14),
      t = (w ? w.t : 14) - Math.abs(a);
    if (t > far) {
      far = t;
      best = a;
    }
  }
  v.free = 0.7;
  v.freeTurn = clamp(best, -1.3, 1.3) / 0.7;
  ahead(v.yaw, fwd);
  say('smash', v, {
    p: arr(
      a1
        .copy(v.p)
        .addScaledVector(fwd, v.freeDir * 2.4)
        .setY(v.p.y + 1.6),
    ),
    yaw: 2.2,
    hp: (Math.random() * 4999) | 0,
  });
  if (++v.tries > 1) {
    v.v.y = 9;
    v.ground = false;
    v.p.y += 0.05;
  }
}

// vehicles push each other, parked ones push the people I move
export function bump(dt) {
  for (const v of list) {
    if (v.dead) {
      continue;
    }
    if (simulates(v)) {
      for (const u of list) {
        if (u === v || u.dead || Math.abs(u.p.y - v.p.y) > 3) {
          continue;
        }
        const dx = v.p.x - u.p.x,
          dz = v.p.z - u.p.z,
          l = Math.hypot(dx, dz) || 0.01,
          gap = v.r + u.r - l;
        if (gap <= 0) {
          continue;
        }
        const other = u.kind == 'tank' ? 1 : 0.55,
          k = v.kind == 'tank' ? 0.25 : other,
          into = -((v.v.x - u.v.x) * dx + (v.v.z - u.v.z) * dz) / l;
        const move = Math.min(gap * (1 - Math.exp(-9 * dt)), 9 * dt) * k;
        v.p.x += (dx / l) * move;
        v.p.z += (dz / l) * move;
        // it gives way the more they overlap, which feels like rubber
        if (into > 0) {
          const q = into * k * Math.min(1, (gap * 22 + 3) * dt);
          v.v.x += (dx / l) * q;
          v.v.z += (dz / l) * q;
          if (into > 6 && v.bumpT < S.now) {
            v.bumpT = S.now + 0.3;
            play('punch', v.p, 0.9, 0.7);
            v.leanV += 2;
          }
        }
        S.W.fence?.(v); // pushed, but never off a road that has edges
      }
    }
    for (const t of G.players.values()) {
      if (!t.alive || !G.mine(t) || of(t.id)) {
        continue;
      }
      const y = t.p.y - v.p.y,
        R = v.r * 0.78 + t.r * (t.scale || 1);
      if (y < -2 || y > v.K.h - 0.6) {
        continue;
      }
      const dx = t.p.x - v.p.x,
        dz = t.p.z - v.p.z,
        l = Math.hypot(dx, dz) || 0.01;
      if (l >= R) {
        continue;
      }
      const k = (Math.min(1, dt * 14) * (R - l)) / l;
      if (S.W.solid(t.p.x + dx * k, t.p.y + 1, t.p.z + dz * k)) {
        continue;
      }
      t.p.x += dx * k;
      t.p.z += dz * k;
    }
  }
}

/** Run over whoever is in the way; run by the screen that moves the vehicle. */
export function squash(v, p) {
  const sp = Math.hypot(v.v.x, v.v.z),
    tank = v.kind == 'tank';
  const walking = v.kind == 'mech' ? 2 : 7,
    slowest = tank ? 3 : walking;
  if (v.kind == 'chopper' ? v.v.y > -6 && sp < 14 : sp < slowest) {
    return;
  }
  ahead(v.yaw, fwd);
  for (const t of G.targets()) {
    if (!t.alive || t === p || friend(t, p) || of(t.id) || t.safe > G.time || v.hits.get(t.id) > S.now) {
      continue;
    }
    a1.copy(t.p).sub(v.p);
    const f = a1.x * fwd.x + a1.z * fwd.z,
      s = a1.x * -fwd.z + a1.z * fwd.x,
      r = t.r * (t.scale || 1);
    if (
      Math.abs(f) > v.K.len + v.K.rad + r ||
      Math.abs(s) > v.K.rad + 0.3 + r ||
      a1.y > v.K.h - 0.8 ||
      a1.y < -(t.h || 2.9) * (t.scale || 1) + 0.3
    ) {
      continue;
    }
    if (a1.x * v.v.x + a1.z * v.v.z < -1) {
      continue;
    } // driving away from them
    v.hits.set(t.id, S.now + 0.7);
    a2.set(v.v.x / (sp || 1), 0.55, v.v.z / (sp || 1))
      .addScaledVector(side.set(-fwd.z, 0, fwd.x), Math.sign(s) * 0.35)
      .normalize();
    G.rules?.hit?.(t, Math.round(tank ? 70 : clamp(sp * 4.2, 30, 110)), {
      by: p.id,
      w: v.kind,
      dir: a2.clone(),
      knock: 9 + sp * 0.5,
    });
    play('splat', t.p, 0.8, 0.8);
    v.bounceV += 2.5;
    if (p.id == G.me) {
      G.fx?.pop?.('Squash', V(t.p.x, t.p.y + 3.2, t.p.z), 34, '#ffcb1f', true);
      G.hitstop(0.05);
      G.fx?.shake?.(0.2);
    }
  }
}
