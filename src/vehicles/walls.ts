// Wheeled vehicles against blocks: pushing back, turning along, breaking through (the 'smash' message) and stopping.
import { clamp, V, arr, rr, G } from '../core.ts';
import { S, a3, ahead, fwd, side, ease, a2, at, a1, say, play } from './state.ts';
import { press } from './wheels.ts';

// moves a cylinder through the blocks. The body follows what stopped it smoothly and never in one big step.
// Returns how fast it ran into something, with the direction back out in n
export function shove(v, disc, x, y, z, h, n, dt) {
  const bx = (S.W.map?.bx ?? 36) - v.K.rad - 0.02,
    bz = (S.W.map?.bz ?? 36) - v.K.rad - 0.02;
  x = clamp(x, -bx, bx);
  z = clamp(z, -bz, bz); // the edge is not a wall here, edge() does that
  // on a kerb the world lets a body that stands or sinks slip back a little, as if it hung there by its toes.
  // So the disc stays as high as it was while it is just above the wheels
  const air = disc.y >= y && disc.y < y + 0.36 && v.kind != 'chopper';
  disc.set(x, air ? disc.y : y, z);
  n.set(0, 0, 0);
  a3.copy(v.v);
  if (air) {
    a3.y = 0.02;
  }
  const c = S.W.collide(disc, v.K.rad, h, a3),
    dx = disc.x - x,
    dz = disc.z - z,
    l = Math.hypot(dx, dz);
  if (l < 0.002) {
    return 0;
  }
  const w = c?.wallN,
    wall = w && (w.x * dx + w.z * dz) / l > 0.2;
  if (!wall && l < 0.055 && c?.ground && disc.y > 0.05 && S.W.ground(disc.x, disc.z, disc.y + 0.05) < disc.y - 0.06) {
    return 0;
  }
  const sp = Math.hypot(v.v.x, v.v.z),
    k = Math.min(sp < 3 ? 0.35 : 1, ((sp + 7) * dt) / l); // gently when slow, or it trembles in tight places
  v.p.x += dx * k;
  v.p.z += dz * k;
  if (wall) {
    n.set(w.x, 0, w.z).normalize();
  } else {
    n.set(dx / l, 0, dz / l);
  }
  return Math.max(0, -(v.v.x * n.x + v.v.z * n.z));
}

/** Take away the speed into a surface with normal n; bounce > 1 throws it back. */
export function stop(v, n, bounce) {
  const into = -(v.v.x * n.x + v.v.z * n.z);
  if (into <= 0) {
    return;
  }
  v.v.x += n.x * into * bounce;
  v.v.z += n.z * into * bounce;
}

function corner(v, n, m) {
  stop(v, m, 1);
  stop(v, n, 1);
  if (v.v.x * m.x + v.v.z * m.z < -0.01) {
    v.v.x = v.v.z = 0;
  }
}

const held = V();

const held2 = V();

// front and back against the blocks. What does not fit turns the car or gets knocked down
export function walls(v, run, gas, dt) {
  const K = v.K,
    tank = v.kind == 'tank',
    speed = Math.hypot(v.v.x, v.v.z);
  ahead(v.yaw, fwd);
  side.set(-fwd.z, 0, fwd.x);
  // the world itself lets things step up one block
  const { nf, nb } = v,
    oldF = held.copy(nf),
    oldB = held2.copy(nb);
  const y = v.p.y + 0.15,
    x0 = v.p.x,
    z0 = v.p.z;
  const f = shove(v, v.discs[0], x0 + fwd.x * K.len, y, z0 + fwd.z * K.len, K.h - 0.3, nf, dt);
  const b = shove(v, v.discs[1], v.p.x - fwd.x * K.len, y, v.p.z - fwd.z * K.len, K.h - 0.3, nb, dt);
  const into = Math.max(f, b),
    twist = (nf.dot(side) - nb.dot(side)) * (tank ? 0.6 : 1) * clamp(speed / 5, 0.25, 1);
  // standing against something and still on the gas: it noses its way round
  const nose = gas > 0 ? nf : nb,
    hold =
      gas && nose.lengthSq() && speed < 4
        ? Math.sign(Math.abs(v.steer) > 0.2 ? v.steer * gas : nose.dot(side) * gas) || 1
        : 0;
  v.wallTurn = ease(v.wallTurn, -twist * 2.2 - hold * 2.2, 10, dt);
  if (!v.free) {
    v.yaw += v.wallTurn * (1 - press.k * 0.8) * dt;
  }
  // a touch counts a moment longer, or sliding along a wall would tremble
  v.touchF = nf.lengthSq() ? 0.07 : v.touchF - dt;
  v.touchB = nb.lengthSq() ? 0.07 : v.touchB - dt;
  if (!nf.lengthSq() && v.touchF > 0) {
    stop(v, nf.copy(oldF), 1);
  }
  if (!nb.lengthSq() && v.touchB > 0) {
    stop(v, nb.copy(oldB), 1);
  }
  // in a corner the blocks take turns to push back. What pushed a moment ago still counts
  if (v.touchF > 0 && oldF.dot(nf) < 0.97 && into < 4) {
    corner(v, nf, oldF);
  }
  if (v.touchB > 0 && oldB.dot(nb) < 0.97 && into < 4) {
    corner(v, nb, oldB);
  }
  if (nf.lengthSq() && nb.lengthSq() && into < 4) {
    corner(v, nf, nb);
  }
  // between the edge and a post or a house
  if (!v.free && press.k > 0.7 && nf.x * press.x + nf.z * press.z + nb.x * press.x + nb.z * press.z < -0.2) {
    const l = Math.hypot(press.x, press.z);
    a2.set(press.x / l, 0, press.z / l);
    if (nf.lengthSq()) {
      corner(v, nf, a2);
    }
    if (nb.lengthSq()) {
      corner(v, nb, a2);
    }
    v.wallTurn *= Math.exp(-20 * dt);
  }
  // squeezed from both ends, as when a wall grows back around it
  const jam = nf.dot(nb) < -0.3;
  if (jam) {
    const k = Math.exp(-12 * dt);
    v.v.x *= k;
    v.v.z *= k;
  }
  if (into <= 0 && !jam) {
    return;
  }
  const strong = (jam && gas) || (tank ? Math.abs(gas) > 0.2 || speed > 2 : into > 12);
  if (strong && v.brakeT > 0 && v.smashT >= S.now) {
    // in the middle of breaking through
    const k = 1 - Math.exp(-9 * dt);
    stop(v, nf, k);
    stop(v, nb, k);
    return;
  }
  if (strong && v.smashT < S.now) {
    v.smashT = S.now + (tank ? 0.1 : 0.04);
    at(v, (b > f ? -1 : 1) * (K.len + K.rad + 0.5), 0, a1);
    a1.y += 1.7; // the hole has to fit the whole body
    say('smash', v, { p: arr(a1), yaw: tank ? 3 : 2.6, hp: (Math.random() * 4999) | 0 });
    if (S.broke) {
      // through the new hole in the same step
      v.p.x = x0;
      v.p.z = z0;
      shove(v, v.discs[0], x0 + fwd.x * K.len, y, z0 + fwd.z * K.len, K.h - 0.3, nf, dt);
      shove(v, v.discs[1], v.p.x - fwd.x * K.len, y, v.p.z - fwd.z * K.len, K.h - 0.3, nb, dt);
      v.touchF = v.touchB = 0;
      v.brakeT = 0.18;
      v.brake = tank ? 1.1 : 2;
      return;
    }
    v.smashT = S.now + 0.8; // solid, no use ramming it again at once
  }
  const bounce = !tank && into > 9 ? 1.12 : 1;
  stop(v, nf, bounce);
  stop(v, nb, bounce);
  if (v.v.x * nf.x + v.v.z * nf.z < -0.01) {
    v.v.x = v.v.z = 0;
  } // caught in a corner
  if (into > 7) {
    play('punch', v.p, clamp(into / 20, 0.3, 1), 0.7);
    v.leanV += rr(-2, 2);
    if (v.driver == G.me) {
      G.fx?.shake?.(clamp(into * 0.012, 0, 0.3));
    }
  }
}
