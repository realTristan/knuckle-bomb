// Host only: moves the balls, notices goals, kick off, overtime golden ball, and saves a ball that is stuck.
// Guests glide after the `bat` messages (on.bat in ../ball.ts).
import { G, arr, rr } from '../../core.ts';
import { depth, walls, blocks, rest, posts, side, net, crumble, hopHome } from './physics.ts';
import {
  goals,
  GRAV,
  BOUNCE,
  WIDE,
  HIGH,
  X,
  CHEER,
  S,
  WIN,
  A,
  mid,
  R,
  KICK,
  STILL,
  num,
  C,
  LATE,
  SEND,
} from './state.ts';
import { openAt, cluttered } from './pitch.ts';
import { shove, bodies } from './push.ts';
import { live } from './balls.ts';

function simulate(b, dt) {
  const n = Math.max(1, Math.ceil((dt * b.v.length()) / 0.5)),
    h = dt / n;
  for (let i = 0; i < n; i++) {
    const d0 = depth(goals[0], b.p),
      d1 = depth(goals[1], b.p);
    b.v.y -= GRAV * G.grav * h;
    b.v.multiplyScalar(Math.exp(-(b.hop ? 0 : 0.2) * h));
    b.p.addScaledVector(b.v, h);
    walls(b, h);
    if (b.p.y > 45) {
      b.p.y = 45;
      b.v.y = Math.min(b.v.y, 0);
    }
    // on its way home it flies over everything
    if (!b.hop || (b.v.y < 0 && G.time > b.hop)) {
      blocks(b);
      b.hop = 0;
    }
    const y = rest(b);
    if (b.p.y <= y) {
      b.p.y += (y - b.p.y) * Math.min(1, h * 25);
      if (b.v.y < -4) {
        b.v.y *= -BOUNCE;
      } else if (b.v.y < 0) {
        b.v.y = 0;
      }
      const k = Math.exp(-0.65 * h);
      b.v.x *= k;
      b.v.z *= k;
    }
    for (let t = 0; t < 2; t++) {
      const g = goals[t],
        was = t ? d1 : d0;
      posts(b, g);
      if (was <= 0.3 && depth(g, b.p) > 0.3 && Math.abs(side(g, b.p)) < WIDE / 2 - 0.4 && b.p.y - g.y < HIGH) {
        return scored(b, t);
      }
      net(b, g);
    }
  }
}
// t: whose goal it went into
function scored(b, t) {
  const team = 1 - t,
    last = G.players.get(b.last),
    worth = b.i ? 2 : 1;
  X.point(team, worth);
  for (const p of X.teams[team]) {
    X.add(p.id, 5, arr(p.p));
  }
  if (last && X.team(last) == team) {
    X.add(last.id, 10 * worth, arr(last.p));
  }
  X.send('bgoal', { i: t, a: last?.id, n: Math.round((G.time + CHEER) * 10), p: arr(b.p), v: [b.i, worth] });
}
// Whether the score ends the match, also in golden goal overtime
export const decided = () => X.score[0] != X.score[1] && (S.ot || Math.max(...X.score) >= WIN);
// back to the middle. all: everybody starts again from their own goal
export function kickoff(b, all) {
  A.copy(mid);
  // the golden one drops beside the other
  if (b.i && openAt(mid.x + 6, mid.y - R, mid.z)) {
    A.x += 6;
  }
  X.send('bkick', { i: b.i, p: arr(A), n: Math.round((G.time + KICK) * 10), k: all ? 'all' : 'one' });
}
function never(b, dt) {
  // never stuck: one that has not gone anywhere for a while breaks what holds it and flies home
  if (b.p.distanceToSquared(b.mark) > 6) {
    b.mark.copy(b.p);
    b.still = G.time;
  } else if (G.time - b.still > STILL) {
    crumble(b.p, 3.5);
    if (Math.hypot(b.p.x - mid.x, b.p.z - mid.z) > 5) {
      hopHome(b);
    } else {
      shove(b, rr(-8, 8), 14, rr(-8, 8));
      b.still = G.time;
    }
  }
  if (!num(b.p.x + b.p.y + b.p.z)) {
    b.p.copy(mid);
    b.v.set(0, 0, 0);
  } else if (G.world.solid(b.p.x, b.p.y, b.p.z)) {
    b.p.y += 20 * dt;
  }
}
function tell(b) {
  X.send('bat', { i: b.i, p: arr(b.p), v: [+b.v.x.toFixed(1), +b.v.y.toFixed(1), +b.v.z.toFixed(1)] });
}
function collide() {
  const [a, b] = S.balls;
  if (!live(a) || !live(b)) {
    return;
  }
  C.copy(b.p).sub(a.p);
  const l = C.length() || 1,
    over = R * 2 - l;
  if (over <= 0) {
    return;
  }
  C.divideScalar(l);
  const into = Math.max(0, (a.v.x - b.v.x) * C.x + (a.v.y - b.v.y) * C.y + (a.v.z - b.v.z) * C.z);
  const f = into * 0.9 + over * 3;
  shove(a, -C.x * f, -C.y * f, -C.z * f);
  shove(b, C.x * f, C.y * f, C.z * f);
}
let clutterT = 2;
// The host's frame: moves the balls, kicks off, adds the golden one
export function run(dt) {
  // the last minute brings the golden one, worth two
  if (!S.balls[1].on && G.endsAt - G.time < LATE && !decided()) {
    X.send('bgold', {});
    kickoff(S.balls[1], false);
  }
  for (const b of S.balls) {
    if (!b.on) {
      continue;
    }
    if (b.into >= 0) {
      // with both balls in play nobody is sent home, it just goes on
      if (G.time >= b.cheer && !decided()) {
        kickoff(b, !S.balls[1].on);
      }
    } else if (G.time >= b.wait) {
      bodies(b);
      simulate(b, Math.min(dt, 0.05));
      if (b.into >= 0) {
        continue;
      }
      never(b, dt);
    }
    if ((b.send -= dt) < 0) {
      b.send = b.v.lengthSq() > 0.1 ? SEND : 0.7;
      tell(b);
    }
  }
  collide();
  // blocks that grew back into a goal go again
  if ((clutterT -= dt) < 0) {
    clutterT = 3;
    for (const g of goals) {
      if (cluttered(g) > 2) {
        crumble(A.set(g.x + g.nx, g.y + 3.5, g.z + g.nz), 6);
      }
    }
  }
}
