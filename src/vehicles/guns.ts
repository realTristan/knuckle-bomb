// Mounted guns, the tank's shells, the chopper's bombs and the mech's missiles. The driver's owner aims and does damage;
// others draw the bullets from p.firing (frame.ts remoteFire).
import { V, G, clamp, arr, rr } from '../core.ts';
import { cam, a1, S, of, list, say, a2, play, ahead, a3, sound, shells, P, Z, zero } from './state.ts';
import { MG, SHELL_G } from './kinds.ts';
import { punch, blast } from './mech.ts';
import { hurt } from './damage.ts';

const muzzle = V();

export const aim = V();

const target = V();

// how far along a line a shot gets: to the body it meets, else to the wall, else all the way
const reachOf = (hit, wall, max: number) => hit?.t ?? wall?.t ?? max;

// where the driver is looking, from the camera for me and from the eyes for others
function look(v, p) {
  const c = Math.cos(p.pitch);
  aim.set(-Math.sin(p.yaw) * c, Math.sin(p.pitch), -Math.cos(p.yaw) * c);
  if (p.id == G.me && cam.on) {
    a1.copy(G.cam.position).addScaledVector(aim, cam.far);
  } else {
    a1.copy(v.p).setY(v.p.y + 2.5);
  }
  const w = S.W.ray(a1, aim, 140),
    h = body(a1, aim, w ? w.t : 140, p, v);
  target.copy(a1).addScaledVector(aim, reachOf(h, w, 140));
}

// nearest player or vehicle on a line
const found = { t: 0, pl: null, veh: null, head: false };

function body(o, d, max, p, v) {
  found.t = max;
  found.pl = found.veh = null;
  for (const t of G.targets()) {
    if (!t.alive || t === p || of(t.id)) {
      continue;
    }
    const s = t.scale || 1;
    for (let i = 0; i < 2; i++) {
      const r = (i ? 0.8 : 0.75) * s,
        y = t.p.y + (i ? 2.15 : 0.95) * s;
      const x = t.p.x - o.x,
        q = y - o.y,
        z = t.p.z - o.z,
        k = x * d.x + q * d.y + z * d.z;
      if (k < 0 || k > found.t + r) {
        continue;
      }
      const l = x * x + q * q + z * z - k * k;
      if (l > r * r) {
        continue;
      }
      const u = k - Math.sqrt(r * r - l);
      if (u < found.t) {
        found.t = Math.max(0, u);
        found.pl = t;
        found.head = !!i;
        found.veh = null;
      }
    }
  }
  for (const u of list) {
    if (u === v || u.dead) {
      continue;
    }
    const x = u.p.x - o.x,
      y = u.p.y + u.r * 0.7 - o.y,
      z = u.p.z - o.z,
      k = x * d.x + y * d.y + z * d.z;
    if (k < 0 || k > found.t + u.r) {
      continue;
    }
    const l = x * x + y * y + z * z - k * k;
    if (l > u.r * u.r) {
      continue;
    }
    const t = Math.max(0, k - Math.sqrt(u.r * u.r - l));
    if (t < found.t) {
      found.t = t;
      found.veh = u;
      found.pl = null;
    }
  }
  return found.pl || found.veh ? found : null;
}

function muzzleAt(v, n) {
  const K = v.K.size;
  if (v.kind == 'tank') {
    v.m.turret.updateWorldMatrix(true, false);
    return muzzle.set(0, 0.32, 4.1).applyMatrix4(v.m.turret.matrixWorld);
  }
  if (v.m.gun) {
    v.m.gun.updateWorldMatrix(true, false);
    return muzzle.set(0, 0.12, 2.7).applyMatrix4(v.m.gun.matrixWorld);
  }
  return muzzle
    .set((n % 2 ? 1 : -1) * 1.35 * K, 1.15 * K, 1.3 * K)
    .applyQuaternion(v.m.body.quaternion)
    .applyQuaternion(v.m.g.quaternion)
    .add(v.p);
}

/** Fire what the driver holds down; run by the owner of the driver. */
export function trigger(v, p, o, dt) {
  v.gunT -= dt;
  v.bombT -= dt;
  const mg = MG[v.kind];
  if (v.kind == 'mech') {
    if (!o.fire && v.gunT < -0.5) {
      v.combo = 0;
    }
    if (o.alt && v.bombT <= 0) {
      v.bombT = 5;
      v.armed = false;
      look(v, p);
      a1.set(clamp(target.x, -90, 90), clamp(target.y, -30, 160), clamp(target.z, -90, 90));
      say('gun', v, { id: p.id, p: arr(a1), v: arr(a2.copy(aim).multiplyScalar(40)) });
    }
    // a clunk when the next ten are in
    if (!v.armed && v.bombT <= 0) {
      v.armed = true;
      if (p.id == G.me) {
        play('loaded', v.p, 1.2, 0.6);
      }
    }
  }
  p.firing = !!((mg || v.kind == 'mech') && o.fire);
  if (v.kind == 'mech' && o.fire && v.gunT <= 0) {
    v.gunT = 0.42;
    punch(v, p);
  }
  if (mg && o.fire && v.gunT <= 0) {
    v.gunT = Math.max(v.gunT + mg[0], 0);
    bullet(v, p, mg[1]);
  }
  if (v.kind == 'tank' && o.fire && v.gunT <= 0) {
    v.gunT = 1.25;
    look(v, p);
    muzzleAt(v, 0);
    a2.copy(target).sub(muzzle);
    const far = a2.length(),
      sp = 62;
    a2.divideScalar(far || 1);
    if (a2.dot(aim) < 0.2) {
      a2.copy(aim);
    }
    a2.multiplyScalar(sp);
    a2.y += (Math.min(far / sp, 2.3) * SHELL_G * (G.grav ?? 1)) / 2; // aim a little high so it lands on the crosshair
    say('gun', v, { id: p.id, p: arr(muzzle), v: arr(a2) });
    v.v.addScaledVector(ahead(v.aimYaw, a3), -3.5);
  }
  if (v.kind == 'chopper' && o.alt && v.bombT <= 0) {
    v.bombT = 0.9;
    look(v, p);
    muzzle.set(v.p.x, v.p.y + 0.4, v.p.z);
    // lobbed so that it comes down on the crosshair
    const t = clamp(a2.copy(target).sub(muzzle).length() / 34, 0.45, 1.8);
    a2.divideScalar(t);
    a2.y += (SHELL_G * (G.grav ?? 1) * t) / 2;
    a2.clampLength(0, 90);
    say('gun', v, { id: p.id, p: arr(muzzle), v: arr(a2) });
  }
}

// one bullet of the mounted gun. real: I own the driver, so it hurts
export function bullet(v, p, dmg, real = true) {
  look(v, p);
  muzzleAt(v, (v.shots = (v.shots | 0) + 1));
  a2.copy(target).sub(muzzle).normalize();
  if (a2.dot(aim) < 0.1) {
    a2.copy(aim);
  }
  a2.x += rr(-0.014, 0.014);
  a2.y += rr(-0.014, 0.014);
  a2.z += rr(-0.014, 0.014);
  a2.normalize();
  const w = S.W.ray(muzzle, a2, 130),
    h = body(muzzle, a2, w ? w.t : 130, p, v),
    end = muzzle.clone().addScaledVector(a2, reachOf(h, w, 130));
  G.fx?.tracer?.(muzzle.clone(), end, '#ffe45c', 0.06);
  G.fx?.muzzle?.(muzzle.clone(), a2.clone(), 1);
  sound('gun_' + v.kind, v, p.id);
  if (h?.pl) {
    if (real) {
      G.rules?.hit?.(h.pl, dmg * (h.head ? 1.5 : 1), { by: p.id, w: v.kind, head: h.head, dir: a2.clone(), knock: 1 });
    }
  } else if (h?.veh) {
    if (real) {
      hurt(h.veh, dmg * 1.3, { by: p.id, w: v.kind });
    }
  } else if (w) {
    S.W.chip?.(w, dmg * 1.5, real);
  }
}

/** Launch a shell, bomb or missile (from a gun message, on every screen). */
export function shoot(v, p, d, by, at = null, spot = null) {
  let s = shells.find((q) => !q.on);
  if (!s) {
    if (shells.length > 39) {
      return;
    }
    s = { g: G.assets.mesh('warhead'), p: V(), v: V() };
    G.scene.add(s.g);
    shells.push(s);
  }
  const tank = v.kind == 'tank';
  Object.assign(s, { on: true, by, tank, at, spot, t: 0, from: v, real: G.mine(P(by)), puffT: 0 });
  s.p.copy(p);
  s.v.copy(d.clampLength(0, 90));
  s.g.visible = true;
  const small = spot ? 0.75 : 0.95;
  s.g.scale.setScalar(tank ? 1.1 : small);
  if (tank) {
    v.kick = 1;
    v.leanV += 1.5;
    sound('gun_tank', v, by, 1, 0.72);
    G.fx?.muzzle?.(p.clone(), d.clone().normalize(), 3);
    for (let i = 0; i < 6; i++) {
      G.fx?.puff?.({
        p: p.clone(),
        v: d
          .clone()
          .multiplyScalar(rr(0.03, 0.16))
          .add(a3.set(rr(-3, 3), rr(-2, 3), rr(-3, 3))),
        s: rr(0.4, 0.8),
        heat: i < 3 ? 1.5 : 0,
        life: rr(0.25, 0.5),
        drag: 5,
        c: '#fff6e8',
        c2: '#9a8f86',
      });
    }
    if (by == G.me) {
      G.fx?.shake?.(0.35);
      G.input?.rumble?.(0.9, 140);
    }
  } else if (!spot || !(shells.length & 1)) {
    sound('gun_rocket', v, by);
  }
  if (spot) {
    G.fx?.muzzle?.(p.clone(), d.clone().normalize(), 1.6);
  }
}

/** Move all shells; the owner of the shooter explodes them. */
export function flyShells(dt) {
  for (const s of shells) {
    if (!s.on) {
      continue;
    }
    s.t += dt;
    if (s.spot) {
      // up first, then round to the one it was sent for
      if (s.t > 0.32) {
        const on = s.at && (s.at.alive ?? !s.at.dead);
        // who is gone leaves the place where they stood
        if (on) {
          s.spot.set(s.at.p.x, S.W.ground(s.at.p.x, s.at.p.z, s.at.p.y + 1), s.at.p.z);
        }
        a2.copy(s.spot);
        if (on) {
          a2.y = s.at.p.y + 1.2;
        }
        a2.sub(s.p).normalize();
        // the longer it flies the sharper it turns, so that none goes round and round
        const fast = Math.min(52, s.v.length() + 60 * dt);
        a1.copy(s.v)
          .normalize()
          .lerp(a2, 1 - Math.exp(-(5 + s.t * s.t * 26) * dt))
          .normalize();
        s.v.copy(a1).multiplyScalar(fast);
      }
    } else {
      s.v.y -= SHELL_G * (G.grav ?? 1) * dt;
    }
    const len = s.v.length() * dt;
    a1.copy(s.v).normalize();
    const w = S.W.ray(s.p, a1, len + 0.3),
      h = body(s.p, a1, w ? w.t : len + 0.3, P(s.by), s.from);
    const toWall = w ? Math.max(0, w.t - 0.1) : len;
    s.p.addScaledVector(a1, h ? h.t : toWall);
    if (h || w || s.t > 5 || s.p.y < -2) {
      s.on = s.g.visible = false;
      if (s.real && P(s.by)) {
        boom(s, h);
      }
      continue;
    }
    s.g.position.copy(s.p);
    s.g.quaternion.setFromUnitVectors(Z, a1);
    if (s.spot) {
      G.fx?.puff?.({ p: s.p.clone(), v: zero.clone(), s: 0.32, heat: 1.8, c: '#ffb01f', c2: '#ff5a1f', life: 0.16 });
    }
    if ((s.puffT -= dt) < 0) {
      s.puffT = 0.03;
      G.fx?.smoke?.({ p: s.p.clone(), v: zero.clone(), s: 0.28, life: 0.5, c: '#fff6e8', c2: '#c9b199', op: 0.8 });
    }
  }
}

function boom(s, h) {
  if (s.spot) {
    return blast(s.from, P(s.by), s.p, 4, 38);
  }
  const r = s.tank ? 5 : 4.2,
    dmg = s.tank ? 90 : 80,
    w = s.tank ? 'tank' : 'chopper';
  if (G.weapons?.explode) {
    G.weapons.explode(s.p, r, dmg, s.by, w, { direct: h?.pl?.id });
    return;
  }
  for (const t of G.players.values()) {
    const d = a2
      .copy(t.p)
      .setY(t.p.y + 1.4)
      .sub(s.p)
      .length();
    if (t.alive && d < r) {
      G.rules?.hit?.(t, dmg * (1 - (d / r) * 0.6), {
        by: s.by,
        w,
        dir: a2
          .setY(a2.y + 1)
          .normalize()
          .clone(),
        knock: 13,
      });
    }
  }
  for (const v of list) {
    if (!v.dead && v.p.distanceTo(s.p) < r + v.r) {
      hurt(v, dmg, { by: s.by, w });
    }
  }
  G.send('boom', { p: arr(s.p), r, w, by: s.by, s: (Math.random() * 1e9) | 0 });
}
