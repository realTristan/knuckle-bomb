// Host only: how hard it is, where it walks, which attack comes next, its helpers, getting players up, and the messages
// `bs` and `bm` that tell guests. Every attack is one `batk` message that all pages act out (attacks.ts).
import { rr, clamp } from '../../core.ts';
import {
  G,
  standing,
  S,
  phase,
  minis,
  X,
  play,
  A,
  P,
  WALK,
  BIG_EVERY,
  ATTACK_WAIT,
  SHOT_WAIT,
  targets,
  down,
  LIFT,
  SEND,
} from './state.ts';
import { inX, inZ, size, demolish, huge } from './sync.ts';
import { mid } from './targets.ts';

// ---------- the host: walking and choosing ----------
function prey() {
  let best = null,
    near = 1e9;
  for (const p of G.players.values()) {
    if (!standing(p)) {
      continue;
    }
    const l = Math.hypot(p.p.x - S.x, p.p.z - S.z) + Math.random() * 14;
    if (l < near) {
      near = l;
      best = p;
    }
  }
  return best;
}
// One of a list at random (host only)
export const pick = (l) => l[(Math.random() * l.length) | 0];
// One decimal, to keep messages small
export const r1 = (x) => Math.round(x * 10) / 10;
function attack() {
  const ph = phase(),
    up = [...G.players.values()].filter(standing);
  if (!up.length) {
    return;
  }
  const near = up.filter((p) => Math.hypot(p.p.x - S.x, p.p.z - S.z) < 9 && p.p.y < S.floor + 7),
    l = [];
  if (up.some((p) => Math.hypot(p.p.x - S.x, p.p.z - S.z) < 20 && p.p.y < S.floor + 2)) {
    l.push('stomp', 'stomp');
  }
  if (ph == 3 || S.f[2] > 0 || S.f[3] > 0) {
    l.push('rain', 'rain');
  }
  if (ph >= 2) {
    l.push('laser', 'laser');
  }
  if (near.length) {
    l.push('grab', 'grab');
  }
  if (ph >= 2 && minis.filter((m) => m.hp > 0).length < 3) {
    l.push('minis');
  }
  const k = pick(l);
  if (!k) {
    return;
  }
  if (k == 'stomp') {
    S.busy = G.time + 2;
    X.send('batk', { k, p: [r1(S.x), S.floor, r1(S.z)] });
  } else if (k == 'rain') {
    const v = [],
      n = Math.min(12, 6 + ph + ((up.length / 2) | 0));
    for (let i = 0; i < n; i++) {
      const p = up[i % up.length],
        far = i < up.length ? 1 : 7;
      v.push(inX(p.p.x + rr(-far, far)), inZ(p.p.z + rr(-far, far)));
    }
    S.busy = G.time + 1.5;
    X.send('batk', { k, v, n: (Math.random() * 1e6) | 0 });
  } else if (k == 'laser') {
    const p = pick(up),
      a = Math.atan2(p.p.x - S.x, p.p.z - S.z),
      d = clamp(Math.hypot(p.p.x - S.x, p.p.z - S.z), 7, 30),
      s = Math.random() < 0.5 ? 0.8 : -0.8;
    S.busy = G.time + 3.4;
    X.send('batk', {
      k,
      p: [inX(S.x + Math.sin(a - s) * d), S.floor, inZ(S.z + Math.cos(a - s) * d)],
      q: [inX(S.x + Math.sin(a + s) * d), S.floor, inZ(S.z + Math.cos(a + s) * d)],
    });
  } else if (k == 'grab') {
    S.busy = G.time + 2.6;
    X.send('batk', { k, b: pick(near).id });
  } else {
    let n = ph;
    for (const m of minis) {
      if (n > 0 && !(m.hp > 0)) {
        m.hp = 1;
        m.x = m.tx = S.x + rr(-3, 3);
        m.z = m.tz = S.z + rr(-3, 3);
        n--;
      }
    }
    play('power', A.set(S.x, S.floor + 5, S.z));
  }
}
// The host's frame: choose, walk, attack, send
export function lead(dt) {
  const t = G.time;
  // as tough as there are many. Early hits count too, and it is measured once more when everybody is here
  if (!S.max || (!S.sized && t - S.began >= 2)) {
    S.sized = t - S.began >= 2;
    size();
  }
  if (S.deadAt) {
    return;
  }
  demolish(dt);
  const ph = phase();
  if (t > S.preyT || !P(S.prey) || !standing(P(S.prey))) {
    S.prey = prey()?.id ?? null;
    S.preyT = t + 4;
  }
  const p = P(S.prey);
  S.moving = 0;
  if (p && t > S.busy && t > S.stag) {
    const dx = p.p.x - S.x,
      dz = p.p.z - S.z,
      d = Math.hypot(dx, dz),
      want = Math.atan2(-dx, -dz),
      turn = Math.atan2(Math.sin(want - S.yaw), Math.cos(want - S.yaw));
    S.yaw += clamp(turn, -1.1 * dt, 1.1 * dt);
    if (d > 6 && Math.abs(turn) < 1) {
      let v = WALK[ph - 1];
      if (S.f[4] <= 0) {
        v *= 0.8;
      }
      if (S.f[5] <= 0) {
        v *= 0.8;
      }
      const b = G.world.bounds;
      S.x = clamp(S.x - Math.sin(S.yaw) * v * dt, -b.x + 5, b.x - 5);
      S.z = clamp(S.z - Math.cos(S.yaw) * v * dt, -b.z + 5, b.z - 5);
      S.moving = 1;
    }
  }
  // it goes through the buildings
  if (S.moving && (S.stepT -= dt) <= 0) {
    S.stepT = 0.9;
    const s = ++S.step % 2 ? 1.5 : -1.5,
      fx = -Math.sin(S.yaw),
      fz = -Math.cos(S.yaw);
    G.weapons?.explode?.(A.set(S.x + fx * 2.2 + fz * s, S.floor + 1.4, S.z + fz * 2.2 - fx * s), 2.8, 0, null, 'zsmash');
    if (S.step % 2) {
      G.weapons?.explode?.(A.set(S.x + fx * 2.4, S.floor + 5.5, S.z + fz * 2.4), 3.2, 0, null, 'zsmash');
    }
  }
  const age = t - S.began,
    free = t > S.busy && t > S.stag;
  if (age >= S.big && free) {
    huge();
    S.big = age + BIG_EVERY;
  } else if (age >= S.cd && free) {
    attack();
    S.cd = age + ATTACK_WAIT[ph - 1] + Math.random();
  }
  if ((S.shotCd -= dt) <= 0) {
    // whoever hovers out of reach of all the rest gets shot at more often
    const high = [...G.players.values()].filter((p) => standing(p) && p.p.y > S.floor + 7),
      flier = high.length ? pick(high) : null;
    S.shotCd = flier ? 1.3 : SHOT_WAIT[ph - 1];
    const guns = [0, 1].filter((i) => S.f[i] > 0),
      q = flier || prey(),
      far = flier ? 1.1 : 0.4;
    if (guns.length && q && t > S.stag) {
      mid(targets[pick(guns)], A);
      X.send('batk', {
        k: 'shot',
        p: [r1(A.x), r1(A.y), r1(A.z)],
        q: [r1(q.p.x + q.v.x * far), r1(Math.max(S.floor, q.p.y)), r1(q.p.z + q.v.z * far)],
      });
    }
  }
  // the helpers run at whoever is nearest
  for (const m of minis) {
    if (!(m.hp > 0)) {
      continue;
    }
    let q = null,
      near = 1e9;
    for (const o of G.players.values()) {
      const l = Math.hypot(o.p.x - m.x, o.p.z - m.z);
      if (standing(o) && l < near) {
        near = l;
        q = o;
      }
    }
    if (q && near > 1.2) {
      const v = (4.6 * dt) / near;
      m.x += (q.p.x - m.x) * v;
      m.z += (q.p.z - m.z) * v;
    }
    m.tx = m.x;
    m.tz = m.z;
  }
  // getting somebody up
  for (const [id, d] of down) {
    if (d.up) {
      continue;
    }
    const q = P(id);
    if (!q || q.alive) {
      continue;
    }
    let by = false;
    for (const o of G.players.values()) {
      if (o !== q && standing(o) && Math.hypot(o.p.x - d.x, o.p.z - d.z) < 2.2 && Math.abs(o.p.y - d.y) < 2.5) {
        by = true;
        break;
      }
    }
    d.lift = clamp(d.lift + (by ? dt : -dt) / LIFT, 0, 1);
    if (d.lift >= 1) {
      X.send('bup', { a: id });
    }
  }
  if (G.online && (S.sendT -= dt) <= 0) {
    S.sendT = SEND;
    X.send('bs', {
      p: [r1(S.x), S.floor, r1(S.z)],
      v: [+S.yaw.toFixed(2), ...S.f.map((f) => +f.toFixed(3)), S.max, S.moving, S.stag > t ? r1(S.stag - t) : 0],
      n: S.lives,
    });
    const v = [];
    for (const m of minis) {
      v.push(r1(m.x), r1(m.z), +m.hp.toFixed(2));
    }
    X.send('bm', { v });
  }
}
