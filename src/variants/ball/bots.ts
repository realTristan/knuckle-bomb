// What a bot does in Monke ball: keeper, attackers, and when shooting pushes the right way.
import { V, G, clamp } from '../../core.ts';
import { S, goals, X, A, B, R } from './state.ts';
import { floor } from './pitch.ts';

// ---------- what bots want ----------
export const want = new Map();
// Asked by the bot code every think for a go place and a target
export function botWant(b) {
  if (!S || !goals.length) {
    return null;
  }
  const t = X.team(b);
  if (t < 0) {
    return null;
  }
  const mates = X.teams[t],
    nr = mates.indexOf(b),
    keeper = mates.length > 2 && nr == 0;
  const both = S.balls.filter((q) => q.on && q.into < 0),
    mine = goals[t],
    theirs = goals[1 - t];
  if (!both.length) {
    return null;
  }
  // the keeper minds whatever is nearest its goal, the others share the balls between them
  const q = keeper
    ? both.reduce((a, c) =>
        Math.hypot(c.p.x - mine.x, c.p.z - mine.z) < Math.hypot(a.p.x - mine.x, a.p.z - mine.z) ? c : a,
      )
    : both[nr % both.length];
  // somebody right in the face comes first, unless the ball is here too
  if (b.p.distanceTo(q.p) > 12) {
    for (const e of X.teams[1 - t]) {
      if (e.alive && e.p.distanceToSquared(b.p) < 36) {
        return null;
      }
    }
  }
  let o = want.get(b.id);
  if (!o) {
    want.set(b.id, (o = { go: V(), at: null, fire: false, run: true }));
  }
  A.set(theirs.x - q.p.x, 0, theirs.z - q.p.z).normalize();
  B.set(q.p.x - b.p.x, 0, q.p.z - b.p.z);
  const d = B.length(),
    behind = B.normalize().dot(A);
  if (keeper && Math.hypot(q.p.x - mine.x, q.p.z - mine.z) > 22) {
    o.go.set(mine.x + (q.p.x - mine.x) * 0.25, mine.y, mine.z + (q.p.z - mine.z) * 0.25);
  } else {
    // each comes in from its own angle, so they do not queue up
    const back = behind > 0.6 ? 1.5 : R + 5,
      wide = ((nr % 3) - 1) * (behind > 0.6 ? 0.5 : 3);
    o.go.set(q.p.x - A.x * back - A.z * wide, 0, q.p.z - A.z * back + A.x * wide);
    // round it, not through it
    if (behind < 0 && d < 10) {
      const s = nr & 1 ? 6 : -6;
      o.go.x += -A.z * s;
      o.go.z += A.x * s;
    }
    const bd = G.world.bounds;
    o.go.x = clamp(o.go.x, 1 - bd.x, bd.x - 1);
    o.go.z = clamp(o.go.z, 1 - bd.z, bd.z - 1);
    o.go.y = floor(o.go.x, o.go.z, q.p.y);
  }
  // shoot only when the push goes the right way, never into the own goal
  const shoot = G.time >= q.wait && d < 30 && d > R + 2 && behind > 0.2;
  o.at = shoot ? q.t : null;
  o.fire = shoot;
  return o;
}
