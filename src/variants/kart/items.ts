// Items: picked up (`kbox`), used (`kuse` to the host, `kgo` to all), spins, shockwaves, rockets and peels in the air.
import type { KartShot } from '../../types/modes.ts';
import { arr, V, rr } from '../../core.ts';
import { S, ITEMS, P, G, BOXBACK, play, car, GO, B, X, num, A } from './state.ts';
import { order } from './race.ts';
import { turbo, kick, kartOf, mineNow } from './drive.ts';
import { ground } from './track.ts';

// ---------- items ----------
export function onBox(d) {
  const b = S?.boxes[d.i];
  if (!b || !ITEMS.includes(d.k) || !P(d.a)) {
    return;
  }
  b.back = G.time + BOXBACK;
  S.hold.set(d.a, d.k);
  if (d.a === G.me) {
    S.tell = G.time + 3;
  }
  play('crate', b.p);
  const at = b.p.clone().setY(b.p.y + 1);
  G.fx?.confetti?.(at, 24);
  G.fx?.ring?.(at, 3.5, 0.35, '#4be1ff', false);
}
// host: somebody pressed the button
export function use(d, from) {
  const p = P(d.a),
    k = p && S?.hold.get(p.id),
    v = k && car(p.id);
  if (!v || p.owner !== from || v.dead || G.time < GO || S.fin.includes(p.id)) {
    return;
  }
  const msg: KartShot = { a: p.id, k, i: ++S.shot };
  if (k == 'rocket') {
    const l = order(),
      at = l.indexOf(p.id),
      b = at > 0 ? l[at - 1] : l[1];
    if (b) {
      msg.b = b;
    }
  } else if (k == 'peel') {
    msg.p = arr(B.set(v.p.x + Math.sin(v.yaw) * 4, v.p.y, v.p.z + Math.cos(v.yaw) * 4));
  }
  X.send('kgo', msg);
}
// An item was used (`kgo`)
export function onGo(d) {
  const p = S && P(d.a),
    v = p && car(p.id);
  if (!p) {
    return;
  }
  S.shot = Math.max(S.shot, num(d.i));
  S.hold.delete(p.id);
  if (!v) {
    return;
  }
  if (d.k == 'boost') {
    turbo(p.id, 2.2);
    kick(v, p);
  } else if (d.k == 'blast') {
    shockwave(p, v);
  } else if (d.k == 'rocket') {
    if (S.rockets.length >= S.rocketMesh.length) {
      S.rockets.shift();
    }
    const at = S.prog.get(p.id) ?? 0;
    S.rockets.push({
      n: d.i,
      a: p.id,
      b: d.b ?? null,
      p: v.p.clone().setY(v.p.y + 1.4),
      at: (((at % S.N) + S.N) % S.N) + 2,
      t: 0,
      d: V(-Math.sin(v.yaw), 0, -Math.cos(v.yaw)),
    });
    play('gun_rocket', v.p);
  } else if (d.k == 'peel' && Array.isArray(d.p) && d.p.length == 3 && d.p.every(Number.isFinite)) {
    if (S.peels.length >= S.peelMesh.length) {
      S.peels.shift();
    }
    const m = { n: d.i, a: p.id, p: V().fromArray(d.p), at: G.time };
    m.p.y = ground(m.p.x, m.p.z, m.p.y + 1.5) || m.p.y;
    S.peels.push(m);
    play('drop', m.p);
  }
}
// thrown up and round. The owner slows it, everybody sees it turn; a moment of protection follows
function spin(id, v) {
  const p = v.driver && P(v.driver);
  if (!p) {
    return;
  }
  const k = kartOf(id);
  if (G.time < k.safe) {
    return;
  }
  S.spun.set(id, G.time + 0.9);
  if (!G.mine(p)) {
    return;
  }
  v.v.multiplyScalar(0.4);
  v.v.y = 10;
  v.ground = false;
  v.leanV += rr(-7, 7);
  Object.assign(k, { stun: 0.9, safe: G.time + 2.5, dir: 0, charge: 0 });
  S.boost.delete(id);
  if (mineNow(p)) {
    G.fx?.shake?.(0.5);
    G.fx?.flash?.('#ff8a1e', 0.3);
    G.input?.rumble?.(1, 300);
  }
}
// everybody near goes flying
function shockwave(p, v) {
  const at = v.p.clone().setY(v.p.y + 1.5);
  G.fx?.explode?.(at, 8);
  G.fx?.ring?.(at, 18, 0.5, '#ffcb1f', true);
  turbo(p.id, 0.8);
  for (const [id] of S.car) {
    const t = id !== p.id && car(id);
    if (!t || t.dead || t.p.distanceTo(v.p) > 18) {
      continue;
    }
    G.fx?.explode?.(t.p.clone().setY(t.p.y + 1), 2.5);
    spin(id, t);
  }
}
// A rocket or peel hit (`khit`)
export function onHit(d) {
  if (!S) {
    return;
  }
  const list = d.k == 'rocket' ? S.rockets : S.peels,
    j = list.findIndex((m) => m.n === d.i);
  if (j < 0) {
    return;
  }
  const [m] = list.splice(j, 1),
    p = P(d.b),
    v = p && car(p.id);
  G.fx?.explode?.(m.p.clone().setY(m.p.y + 0.6), d.k == 'rocket' ? 4.5 : 3);
  if (v) {
    spin(p.id, v);
  }
}
// Moves rockets and peels
export function flying(dt) {
  for (let j = S.rockets.length; j--;) {
    const m = S.rockets[j];
    m.t += dt;
    const v = m.b != null && car(m.b);
    if (v && !v.dead && m.p.distanceTo(v.p) < 13) {
      B.copy(v.p).y += 1.2;
    } else {
      const s = S.seg[(m.at | 0) % S.N];
      if (v) {
        B.copy(s.mid).y += 1.4;
        if (m.p.distanceTo(B) < 4) {
          m.at++;
        }
      } else {
        B.copy(m.p).addScaledVector(m.d, 10);
      }
    }
    A.subVectors(B, m.p);
    const l = A.length() || 1;
    m.p.addScaledVector(A, Math.min(1, (52 * dt) / l));
    m.d.copy(A).divideScalar(l);
    if (Math.random() < dt * 30) {
      G.fx?.smoke?.({ p: m.p.clone(), v: V(0, 1, 0), s: 0.35, c: '#fff6e8', c2: '#8f8296', life: 0.4 });
    }
    if (m.t > 6) {
      G.fx?.explode?.(m.p, 1.6);
      S.rockets.splice(j, 1);
    }
  }
  for (let j = S.peels.length; j--;) {
    if (G.time - S.peels[j].at > 25) {
      S.peels.splice(j, 1);
    }
  }
}
