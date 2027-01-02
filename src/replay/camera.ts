// The camera of a replay: finds a spot that sees the hero and moves between shots.

import { V } from '../core.ts';
import { G } from './ctx.ts';
import { RP } from './state.ts';
import { wrap } from './tables.ts';

const focus = V();
export const want = V();
const dir = V();
export const tmp = V();
// where the camera would be. Something in the way: the other side with the most room, as a cut, never with its nose in a back
const TURNS = [0, 0.6, -0.6, 1.2, -1.2, 1.9, -1.9, 2.6, -2.6, Math.PI];
function room(at, yaw, dist, up) {
  dir.set(Math.sin(yaw) * dist, up, Math.cos(yaw) * dist);
  const far = dir.length(),
    hit = G.world.ray?.(at, dir.divideScalar(far), far + 0.4);
  return hit ? Math.max(0, hit.t - 0.4) / far : 1;
}
function place(at, yaw, dist, up) {
  if (RP.show.snap) {
    RP.show.turn = 0;
    RP.show.high = 1;
  }
  let clear = room(at, yaw + RP.show.turn, dist, up * RP.show.high);
  if (clear < 0.65 && (RP.show.snap || performance.now() - (RP.show.cutAt || 0) > 900)) {
    let best = clear + 0.15,
      turn = null,
      high = 1;
    for (const h of [1, 3]) {
      for (const q of TURNS) {
        const c = room(at, yaw + q, dist, up * h);
        if (c > best + 0.05) {
          best = c;
          turn = q;
          high = h;
        }
      }
    }
    if (turn !== null) {
      RP.show.turn = turn;
      RP.show.high = high;
      RP.show.snap = true;
      RP.show.cutAt = performance.now();
      clear = best;
    }
  }
  dir.set(Math.sin(yaw + RP.show.turn) * dist, up * RP.show.high, Math.cos(yaw + RP.show.turn) * dist);
  // no room anywhere: the wall is cut away
  const full = dir.length(),
    far = Math.max(full * 0.6, full * clear);
  want.copy(at).addScaledVector(dir.divideScalar(full), far);
  want.y = Math.max(0.5, want.y);
  RP.show.near = far > full * clear + 0.01 ? far - full * clear + 0.4 : 0.08;
}
function lens(fov) {
  const c = G.cam,
    a = G.W / G.H,
    v = a < 1 ? fov * 1.3 : fov;
  if (c.view) {
    c.clearViewOffset();
  }
  // the stage of the results has a lens of its own
  if (Math.abs(c.fov - v) > 0.01 || Math.abs(c.aspect - a) > 0.001 || Math.abs(c.near - RP.show.near) > 0.01) {
    c.fov = v;
    c.aspect = a;
    c.near = RP.show.near;
    c.updateProjectionMatrix();
  }
}
// called by player.update in place of its own camera
export function camera(raw) {
  if (!RP.show) {
    return false;
  }
  const c = G.cam,
    hero = RP.show.rigs.get(RP.show.clip.hero),
    p = hero.p;
  RP.show.clock += raw;
  if (RP.show.dance < 0) {
    const kills = RP.show.clip.kills,
      kill = kills.find((k) => k.t > RP.show.t - 0.45) || kills.at(-1);
    const victim = RP.show.rigs.get(kill.victim),
      near = kill.t - RP.show.t;
    const zed = !victim && RP.show.fakes.size ? [...RP.show.fakes.values()].find((z) => z.id === kill.victim) : null;
    const at = victim ? victim.p.p : zed?.p;
    const far = at ? p.p.distanceTo(at) : 0,
      big = p.scale || 1,
      tall = victim?.p.scale || 1;
    // a long shot is seen from where it lands
    const cut = far > 18 && near < 0.5;
    if (cut != RP.show.cut) {
      RP.show.cut = cut;
      RP.show.snap = true;
    }
    if (cut) {
      focus.copy(at).y += 1.5 * tall;
      place(focus, Math.atan2(p.p.x - at.x, p.p.z - at.z) + 2.3 - RP.show.clock * 0.08, 6.5 * tall, 1.6 * tall);
    } else {
      focus.copy(p.p).y += 2 * big;
      if (at && far < 18) {
        focus.lerp(tmp.copy(at).setY(at.y + 1.6), near < 0.5 ? 0.45 : 0.2);
      }
      if (RP.show.snap) {
        RP.show.yaw = p.yaw + 0.75;
      }
      RP.show.yaw += wrap(p.yaw + 0.75 - RP.show.yaw) * (1 - Math.exp(-1.6 * raw)) + raw * 0.14;
      place(focus, RP.show.yaw, 5.2 * big + Math.min(far, 18) * 0.25, 1.7 * big);
    }
  } else {
    const big = p.scale || 1;
    focus.copy(p.p).y += 1.9 * big;
    // round to the front of the dancer
    place(focus, p.yaw + Math.PI - 0.7 + RP.show.dance * 0.35, (6.4 - RP.show.dance * 0.45) * big, 0.9 * big);
  }
  if (RP.show.snap) {
    c.position.copy(want);
    RP.show.look ||= V();
    RP.show.look.copy(focus);
    RP.show.snap = false;
  }
  c.position.lerp(want, 1 - Math.exp(-5 * raw));
  RP.show.look.lerp(focus, 1 - Math.exp(-9 * raw));
  c.up.set(0, 1, 0);
  c.lookAt(RP.show.look);
  lens(RP.show.dance < 0 ? 52 : 46);
  G.fx?.camera?.(c);
  return true;
}
