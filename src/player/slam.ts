// The ground slam: who is hit around the landing spot, and cars near it. bots/body.ts uses slamWall and slamCars too.
// The hits go through G.rules.hit, the look is sent as 'slam' and drawn by effects.ts on every screen.
import { clamp, G, arr, V } from '../core.ts';
import { a, S, low, to } from './state.ts';
import { T } from './tuning.ts';

/** The moment a ground slam hits: effects for everybody and damage around. */
export function slam(drop, s) {
  a.slam = 0;
  a.slamT = 0;
  a.dipV -= 8;
  // a big one hits a little wider, not by its whole size
  const k = clamp(drop / 14, 0.25, 1),
    R = T.slamR * (0.8 + k * 0.5) * Math.min(s, 1.5);
  G.fx?.shake?.(0.25 + k * 0.3);
  G.input?.rumble?.(0.9, 180);
  G.send('slam', { id: S.P.id, p: arr(S.P.p), k: +k.toFixed(2), r: +R.toFixed(2) });
  let got = 0;
  for (const t of G.targets()) {
    if (t == S.P || !t.alive) {
      continue;
    }
    const dx = t.p.x - S.P.p.x,
      dz = t.p.z - S.P.p.z,
      d = Math.hypot(dx, dz);
    if (d > R || Math.abs(t.p.y - S.P.p.y) > 2.6 || slamWall(S.P.p, t.p)) {
      continue;
    }
    const near = 1 - (d / R) * 0.6,
      l = d || 1;
    G.rules?.hit?.(t, Math.round((12 + 20 * k) * near), {
      by: S.P.id,
      w: 'slam',
      head: false,
      dir: [dx / l, 0.6, dz / l],
      knock: (8 + 8 * k) * near,
    });
    got++;
  }
  got += slamCars(S.P, R, 20 + 40 * k);
  if (!got) {
    return;
  }
  G.hitstop(0.07);
  G.fx?.flash?.('#fff6e6', 0.12);
  G.fx?.pop?.('Slam', V(S.P.p.x, S.P.p.y + 3 * s, S.P.p.z), 34, '#ffcb1f', true);
}

/** Is there a wall between the one who slams and a target, so the target is safe. */
export function slamWall(from, at) {
  low.copy(from).y += 1;
  to.copy(at).y += 1;
  const l = to.sub(low).length();
  if (l < 1.5) {
    return false;
  }
  const h = G.world?.ray?.(low, to.divideScalar(l), l);
  return !!h && h.t < l - 0.8;
}

/** Slam damage to vehicles in reach R; returns how many. Runs on the client that owns the one who slams. */
export function slamCars(by, R, dmg) {
  let got = 0;
  for (const v of G.vehicles?.list || []) {
    if (v.dead || Math.hypot(v.p.x - by.p.x, v.p.z - by.p.z) > R + v.K.rad || Math.abs(v.p.y - by.p.y) > 3.5) {
      continue;
    }
    G.vehicles.hurt(v, Math.round(dmg), { by: by.id, w: 'slam' });
    got++;
  }
  return got;
}
