// Swimming and getting out, as player/water.ts.
import { G } from '../../core.ts';
import { surface, FLOAT, LEAP, swim } from '../../world/water.ts';
import { T } from '../../player.ts';
import { spring, run as boost } from '../../powerups.ts';
import { land } from './step.ts';
import { leave } from './state.ts';

// at the surface. A jump kicks out of it, a wall in the way is climbed
export function inWater(p, c, dt, x, z, push, s, limp) {
  const v = p.v,
    top = surface() - FLOAT * s - p.p.y < 0.5;
  // an ice block floats, and that is all
  if (p.st.ice > G.time) {
    x = z = 0;
    limp = true;
  }
  c.sliding = p.jet = c.slam = false;
  if (c.slamY) {
    const y = c.slamY;
    land(p, c, 0, s);
    c.slamY = 0;
    c.slamT = y ? 9 : c.slamT;
  }
  c.climbT = c.wallJumps = c.turns = c.airT = 0;
  c.last.set(0, 0, 0);
  p.fuel = Math.min(1, p.fuel + T.jetRefill * dt);
  if (c.flingCd <= 0) {
    c.charges = 2;
  }
  if (!limp && top && c.jump) {
    v.y = LEAP * spring(p);
    c.jump = c.swim = false;
    c.out = 0.35;
    leave(p, c);
    return;
  }
  if (!limp && top && c.wallT > 0 && -(x * c.wall.x + z * c.wall.z) > 0.4) {
    c.climbing = true;
    c.swim = false;
    c.climbP = 0;
    c.airT = 1;
    c.out = 0.1;
    v.y = 3;
    return;
  }
  swim(p, c, dt, x, z, 0, boost(p) * (p.zoom ? 0.8 : 1));
}
