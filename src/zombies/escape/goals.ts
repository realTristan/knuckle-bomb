// What the way out wants from others: the ride as a target for zombies (brain.ts), the ways in used in turn while it is
// held, where a computer friend walks, and the one thing to do next for the HUD row and arrow.
import { V } from '../../core.ts';
import {
  DOOR,
  FROM,
  G,
  GONE,
  HELD,
  ICONS,
  LOCKED,
  OFF,
  REACH,
  RUN,
  STALL,
  api,
  areas,
  carries,
  clock,
  dist,
  fitted,
  gone,
  kinds,
  low,
  name,
  st,
  wave,
  zed,
} from './state.ts';

let ride = null;
// what zombies go for besides people
export function target() {
  if (!st.S || st.S.n != RUN || !st.S.r) {
    return null;
  }
  ride ||= { id: 'ride', ride: true, p: V(), v: V(), r: 1.8, yaw: 0 };
  ride.p.set(st.S.r[0], st.S.r[1], st.S.r[2]);
  return ride;
}
/** A zombie strikes the ride (brain.ts); only the host counts it. */
export function bite(dmg) {
  if (st.S?.n == RUN && api.rules()) {
    st.S.hp = Math.max(0, st.S.hp - dmg * 0.5);
  }
}
// one way in after the other, so that they come from all sides
export const gate = (gates) => gates[st.gateN++ % gates.length];
// where a computer friend would go: to whoever carries a part, to the ride while it is held
export function wants(p) {
  if (!st.S?.r || !p.bot || !api.standing(p) || st.S.n >= OFF) {
    return null;
  }
  const front = () => V(st.S.r[0] + Math.sin(st.S.r[3]) * 3, st.S.r[1], st.S.r[2] + Math.cos(st.S.r[3]) * 3);
  for (const q of st.S.q) {
    const o = q.s == 2 && G.players.get(q.by);
    if (o) {
      return o.p.distanceTo(p.p) > 5 ? o.p : null;
    }
  }
  return st.S.n == RUN && dist(p, st.S.r[0], st.S.r[2]) > 8 ? front() : null;
}
// what the row says about one part that is still out
function partTask(q, k, big, p) {
  if (q.s == HELD) {
    return big ? `${name(k)}: kill the big one` : `${name(k)}: next wave`;
  }
  if (q.s == LOCKED) {
    return 'Fuel: work the pump';
  }
  if (q.s == 2) {
    return `Cover the ${low(k)}`;
  }
  return p && p.y > 2.5 ? `${name(k)}: up high` : `Grab the ${low(k)}`;
}
// ---------- what to do now ----------
// one thing at a time, in words, and where it is: for the row and the arrow
export function task(me) {
  const ride = (t) => ({ t, at: st.S.r && V(st.S.r[0], st.S.r[1] + 2, st.S.r[2]), k: 'exit', far: REACH });
  if (gone(me.id)) {
    return { t: 'You escaped' };
  }
  if (st.S.n == RUN) {
    return { ...ride(`Guard ${clock(st.S.t - G.time)}`), far: 9 };
  }
  if (st.S.n == DOOR) {
    return ride(`Get on ${clock(st.S.t - G.time)}`);
  }
  if (st.S.n == STALL) {
    return ride('Restart the engine');
  }
  if (st.S.n == GONE) {
    return { t: 'Next ride soon' };
  }
  const mine = carries(me.id);
  if (mine >= 0) {
    return ride(`Bring the ${low(mine)} back`);
  }
  if (fitted()) {
    return ride(wave() < FROM ? `Leaves from wave ${FROM}` : 'Start, or stay and fight');
  }
  const open = [];
  st.S.q.forEach((q, k) => {
    const z = q.s == HELD && zed(q.z),
      by = q.s == 2 && G.players.get(q.by);
    const p = (() => {
      if (q.s == HELD) {
        return z?.p;
      }
      return q.s == 2 ? by?.p : q.p && V(...q.p);
    })();
    if (q.s == 0 || q.s == 3) {
      return;
    }
    open.push({
      at: p ? V(p.x, p.y + (z ? 2.5 : 1), p.z) : null,
      k: ICONS[kinds()][k],
      far: 0,
      t: partTask(q, k, z, p),
    });
  });
  if (open.length) {
    return open.sort((a, b) => (a.at ? a.at.distanceTo(me.p) : 1e4) - (b.at ? b.at.distanceTo(me.p) : 1e4))[0];
  }
  const next = st.S.q
    .map((q) => areas()?.AREAS[q.a]?.wave)
    .filter((w, i) => w && st.S.q[i].s == 0)
    .sort((a, b) => a - b)[0];
  return { t: next ? `Next part at wave ${next}` : 'Find the parts' };
}
// the arrow on the HUD
export function way(me) {
  if (!st.S?.r || !me || !api.standing(me) || st.S.n >= OFF) {
    return null;
  }
  const j = task(me);
  return j.at && dist(me, j.at.x, j.at.z) > (j.far || 0) ? j : null;
}
