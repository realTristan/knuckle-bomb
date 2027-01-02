// Every page, each frame: the walking pose, parts falling off, the little helpers biting, the death of the mech.
// update() is the kind's frame loop.
import { clamp, rr, V } from '../../core.ts';
import {
  play,
  M,
  G,
  S,
  PI,
  phase,
  broken,
  CORE,
  PARTS,
  parts,
  targets,
  T,
  GONE,
  X,
  ARMOUR,
  minis,
  A,
  standing,
  B,
  C,
  health,
  atks,
  down,
  P,
  FINALE,
  PAY_WIN,
  AT,
  FLY,
} from './state.ts';
import { land, askStrike, acts, burn } from './attacks.ts';
import { at, flush } from './targets.ts';
import { lead } from './brain.ts';
import { rearrange, ringOf } from './sync.ts';

// ---------- drawing ----------
function tumble(q, dt) {
  q.off += dt;
  const o = q.o;
  if (o.position.y > S.floor + 1) {
    q.v.y -= 22 * dt;
    o.position.addScaledVector(q.v, dt);
    o.rotation.x += q.w.x * dt;
    o.rotation.z += q.w.z * dt;
  } else {
    o.position.y = S.floor + 1;
    if (q.v.y < -8) {
      q.v.y *= -0.35;
      q.v.x *= 0.5;
      q.v.z *= 0.5;
      o.position.y = S.floor + 1.05;
      play('clank', o.position);
      land(o.position, 2);
    }
  }
  if (q.off > 6) {
    o.scale.setScalar(Math.max(0.001, 7 - q.off));
  }
  if (q.off > 7) {
    o.visible = false;
  }
}
// Places the mech and its targets, and drops parts that are gone
export function pose(dt) {
  const R = M.root,
    t = G.time,
    dead = S.deadAt ? t - S.deadAt : 0;
  S.walk += S.moving && !S.deadAt ? dt * 3.5 : 0;
  const sw = S.moving ? Math.sin(S.walk) : 0,
    stag = clamp((S.stag - t) * 2, 0, 1);
  R.position.set(S.x, S.floor + S.y, S.z);
  R.rotation.set(Math.min(0.35, dead * dead * 0.08), S.yaw + PI, dead ? Math.sin(t * 25) * 0.04 : 0, 'YXZ');
  M.body.position.y = Math.abs(sw) * 0.3 - stag * 0.5 - S.crouch * 1.2 + Math.sin(t * 2) * 0.06;
  // dying: the head takes off and the arms give up
  const up = Math.max(0, dead - 1.4),
    out = Math.max(0, dead - 0.8);
  M.head.position.y = 4.25 + up * up * 16;
  M.armL.position.set(3 + out * out * 5, 3.1 + out * 4 - out * out * 4, 0);
  M.armR.position.set(-M.armL.position.x, M.armL.position.y, 0);
  M.legL.rotation.x = sw * 0.38;
  M.legR.rotation.x = -sw * 0.38 - S.leg * 0.9;
  M.torso.rotation.set(stag * 0.35 + S.arm * 0.2, sw * 0.08, stag * Math.sin(t * 20) * 0.06);
  M.armL.rotation.x = -sw * 0.35 - S.gun * 0.8;
  M.armR.rotation.x = sw * 0.35 - S.arm * 1.25 - S.gun * 0.8;
  let turn = Math.sin(t * 0.7) * 0.25,
    nod = 0;
  if (S.look) {
    const a = Math.atan2(S.look.x - S.x, S.look.z - S.z) - (S.yaw + PI);
    turn = clamp(Math.atan2(Math.sin(a), Math.cos(a)), -1, 1);
    nod = clamp(Math.atan2(10, Math.hypot(S.look.x - S.x, S.look.z - S.z)), 0, 0.7);
  }
  M.head.rotation.set(nod, turn + up * 12, 0, 'YXZ');
  M.eyes.visible = !S.deadAt && (phase() < 3 || Math.sin(t * 14) > -0.6);
  const open = broken() >= CORE;
  M.lids.forEach((lid, i) => {
    const k = i ? 1 : -1;
    lid.position.x += (k * (0.5 + (open ? 1.35 : 0)) - lid.position.x) * Math.min(1, dt * 3);
  });
  R.updateMatrixWorld(true);
  // a part with nothing left comes off
  PARTS.forEach((info, i) => {
    const q = parts[i],
      h = targets[i];
    if (S.f[i] > 0) {
      T.set(0, 0, 0).applyMatrix4(q.o.matrixWorld);
      at(h, T.x, T.y, T.z);
      h.alive = !S.deadAt && (i != CORE || open);
    } else {
      h.alive = false;
      if (!q.off) {
        M.fx.attach(q.o);
        q.off = 0.001;
        q.v.set(rr(-6, 6), rr(8, 13), rr(-6, 6));
        q.w.set(rr(-6, 6), 0, rr(-6, 6));
        land(q.o.position, 3.6);
        G.fx?.confetti?.(q.o.position, 30);
        play('clank', q.o.position);
        if (!S.deadAt && GONE[info.n]) {
          X.say(GONE[info.n], i < CORE && broken() < CORE ? `${CORE - broken()} to go` : '');
        }
      }
      if (dt) {
        tumble(q, dt);
      }
    }
    // smoke from where something was, or is badly hurt
    if (dt && !S.boomed && S.f[i] < 0.35 && i != CORE && Math.random() < dt * 5) {
      T.set(...(info.at as [number, number, number])).applyMatrix4(q.parent.matrixWorld);
      G.fx?.smoke?.({
        p: T,
        v: FLY.set(rr(-1, 1), rr(2, 4), rr(-1, 1)),
        s: rr(0.4, 0.8),
        c: '#8f8296',
        c2: '#3a2d44',
        life: rr(0.7, 1.2),
      });
    }
  });
  ARMOUR.forEach(([name, local], i) => {
    const h = targets[PARTS.length + i];
    T.set(...local).applyMatrix4(M[name].matrixWorld);
    at(h, T.x, T.y, T.z);
    h.alive = !S.deadAt;
  });
}
function helpers(dt) {
  minis.forEach((m, i) => {
    const o = M.minis[i],
      alive = m.hp > 0 && !S.deadAt;
    if (m.was && !alive) {
      A.set(m.x, S.floor + 1, m.z);
      G.fx?.explode?.(A, 1.2);
    }
    m.was = alive;
    o.visible = m.t.alive = alive;
    if (!alive) {
      return;
    }
    if (!X.host) {
      const k = Math.min(1, dt * 8);
      m.x += (m.tx - m.x) * k;
      m.z += (m.tz - m.z) * k;
    }
    const y = G.world.ground(m.x, m.z, S.floor + 3),
      hop = Math.abs(Math.sin(G.time * 9 + i)) * 0.25;
    let near = 1e9;
    for (const p of G.players.values()) {
      if (!standing(p)) {
        continue;
      }
      const dx = p.p.x - m.x,
        dz = p.p.z - m.z,
        d = Math.hypot(dx, dz);
      if (d < near) {
        near = d;
        m.yaw = Math.atan2(dx, dz);
      }
      if (d < 1.6 && Math.abs(p.p.y - y) < 2 && G.time > m.bite) {
        m.bite = G.time + 1;
        play('clank', A.set(m.x, y + 1, m.z));
        for (let k = 0; k < 8; k++) {
          G.fx?.spark?.({
            p: B.set(p.p.x, p.p.y + 1.4, p.p.z),
            v: FLY.set(rr(-8, 8), rr(-2, 9), rr(-8, 8)),
            c: k % 2 ? C.yel : C.white,
            s: rr(0.6, 1.1),
            line: 1,
            life: 0.22,
            g: 14,
          });
        }
        G.fx?.puff?.({
          p: AT.set((m.x + p.p.x) / 2, y + 1.2, (m.z + p.p.z) / 2),
          s: 0.5,
          life: 0.2,
          heat: 1.5,
          c: C.yel,
          c2: C.orange,
        });
        if (G.mine(p)) {
          G.rules.hit(p, 9, { w: 'slam', dir: [dx / (d || 1), 0.6, dz / (d || 1)], knock: 9 });
        }
      }
    }
    // it jumps at whoever it swipes
    const lunge = Math.max(0, m.bite - G.time - 0.75) * 4;
    o.position.set(m.x + Math.sin(m.yaw) * lunge * 0.6, y + hop + lunge * 0.5, m.z + Math.cos(m.yaw) * lunge * 0.6);
    o.rotation.x = lunge * 0.5;
    o.rotation.y = m.yaw;
    m.t.p.set(m.x, y + 1 - 1.35 * m.t.scale, m.z);
  });
}
// The kind's frame loop on every page
export function update(dt) {
  if (!S || !(dt > 0)) {
    return;
  }
  if (X.host) {
    lead(dt);
  } else {
    const k = Math.min(1, dt * 6);
    S.x += (S.tx - S.x) * k;
    S.z += (S.tz - S.z) * k;
    S.yaw += Math.atan2(Math.sin(S.tyaw - S.yaw), Math.cos(S.tyaw - S.yaw)) * k;
  }
  if (!S.deadAt && health() <= 0) {
    S.deadAt = G.time;
    atks.length = 0;
    S.wreck.length = 0;
    X.say('It is down', 'Stand back');
    play('stone', A.set(S.x, S.floor + 6, S.z));
  }
  if (S.deadAt) {
    dying(dt);
  }
  flush(dt);
  askStrike();
  acts(dt);
  burn(dt);
  pose(dt);
  helpers(dt);
  // nobody walks through its legs
  for (const p of G.players.values()) {
    if (S.deadAt || S.y > 1 || !standing(p) || !G.mine(p) || p.p.y > S.floor + 5 || G.vehicles?.of?.(p.id)) {
      continue;
    }
    const dx = p.p.x - S.x,
      dz = p.p.z - S.z,
      d = Math.hypot(dx, dz);
    if (d < 2.4) {
      p.p.x = S.x + (d > 0.01 ? dx / d : 1) * 2.4;
      p.p.z = S.z + (d > 0.01 ? dz / d : 0) * 2.4;
    }
  }
  const ph = phase();
  if (ph != S.phase) {
    if (ph > S.phase && !S.deadAt) {
      X.say(ph == 2 ? 'Now it is angry' : 'The core is open', ph == 2 ? 'There goes the neighbourhood' : 'Finish it');
      play('countdown');
      G.fx?.shake?.(0.5);
      if (X.host) {
        rearrange(ph);
      }
    }
    S.phase = ph;
  }
  let n = 0;
  for (const [id, d] of down) {
    const p = P(id),
      o = M.downs[n];
    if (!p || (p.alive && G.time - d.at > 1)) {
      down.delete(id);
      continue;
    }
    if (d.up || p.alive || !o) {
      continue;
    }
    n++;
    o.visible = true;
    o.position.set(d.x, d.y + 0.15, d.z);
    o.rotation.y = G.time * 2;
    o.scale.setScalar(1.4 + 0.12 * Math.sin(G.time * 5) + d.lift * 0.6);
  }
  for (; n < M.downs.length; n++) {
    M.downs[n].visible = false;
  }
}

// bigger and faster bangs, then one that is far too big
function dying(dt) {
  const t = G.time - S.deadAt;
  if (t < FINALE) {
    if (Math.random() < dt * (6 + t * 8)) {
      land(A.set(S.x + rr(-3, 3), S.floor + rr(1, 11), S.z + rr(-3, 3)), rr(1.5, 2.5 + t));
    }
    return;
  }
  if (S.boomed) {
    return;
  }
  S.boomed = true;
  M.root.visible = false;
  G.fx?.explode?.(A.set(S.x, S.floor + 5, S.z), 16);
  for (const q of ringOf(S.x, S.z, S.floor + 3, 7, 8)) {
    G.fx?.explode?.(q, 4);
    G.fx?.confetti?.(q, 40);
  }
  for (const p of X.people()) {
    G.fx?.banana?.(A.set(S.x, S.floor + 8, S.z), 16, p.id);
  }
  X.say('KABOOM', `+${PAY_WIN} bananas`);
  play('win');
}
