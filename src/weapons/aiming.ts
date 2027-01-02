// What the triggers are built from: where a player aims, starting a flying thing, recoil, doing something a bit later,
// bundles of shots and the swing of a melee weapon. The packs reach all of this through kit.
// Runs on every screen; swing and toss take mine and hurt only when it is true.
// Careful: a giant (power up of chaos king and the giant streak) aims through the crosshair, not out of its eyes.
import { add, muzzle, pushShots, hitCar } from './shots.ts';
import { m1, e2, MELEE, later, e1, e3 } from './state.ts';
import { shove, hurt, hurtVehicle } from './combat.ts';
import { G, V, clamp, WEAPONS } from '../core.ts';
import { eyeOf, rayWorld, rayPlayers, friend, centre } from './util.ts';
import { dyeing } from '../skins/ammo.ts';
import { wallLook, hitLook } from './hitscan.ts';

// start a thing at the eye, drawn as if it left the gun
export function toss(type, p, o, d, seed, mine) {
  const s = add(type, p.id, mine, o, d, seed);
  s.off.copy(muzzle(p, m1)).sub(o);
  return s;
}

export const kickBack = (p, d, n) => shove(p, e2.copy(d).multiplyScalar(-n));

export const aimOf = (p, out) => {
  const c = Math.cos(p.pitch);
  out.set(-Math.sin(p.yaw) * c, Math.sin(p.pitch), -Math.cos(p.yaw) * c);
  return p.id === G.me && p.giantT > G.time && !MELEE(p.w) ? crosshair(p, out) : out;
};

// a giant is watched from behind: its shots go to what the crosshair is on
const g1 = V();

const g2 = V();

function crosshair(p, out) {
  eyeOf(p, g1);
  g2.copy(G.cam.position);
  const near = Math.max(0, g1.sub(g2).dot(out)) + 3;
  g2.addScaledVector(out, near);
  let t = Math.min(rayWorld(g2, out, 80).t, 80);
  const h = rayPlayers(g2, out, t, p.id, 0, null);
  if (h) {
    t = h.t;
  }
  g2.addScaledVector(out, t);
  return out.copy(g2).sub(eyeOf(p, g1)).normalize();
}

// run f(p) in t seconds, unless p is gone by then
export const after = (p, t, f) => {
  if (later.length < 60) {
    later.push({ t, id: p.id, f, dye: dyeing() });
  }
};

// one call for each bullet of a bundle. A pair of guns takes turns
export function rounds(p, mine, x, f) {
  for (let i = 0, n = mine ? 1 : clamp(x | 0, 1, 4); i < n; i++) {
    if (i && WEAPONS[p.w].two) {
      p.side = p.side ? 0 : 1;
    }
    f(i);
  }
}

// everything within reach of a swing, in front of the eyes. wide: 1 = only dead ahead, 0 = everything in front.
// lag seconds after the trigger. hit(q,dir) runs for each player that was hit, where I simulate the swinger
export interface SwingSpec {
  dmg: number;
  knock?: number;
  up?: number;
  reach?: number;
  wide?: number;
  lag?: number;
  send?: boolean;
  hit?: (q: any, dir: any) => void;
}

export function swing(p, mine, spec: SwingSpec) {
  const { dmg, knock = 14, up = 0.35, reach = 3.4, wide = 0.55, lag = 0, send = false, hit } = spec;
  const w = p.w,
    go = (p) => {
      const o = eyeOf(p, V()),
        d = aimOf(p, V()),
        wall = rayWorld(o, d, reach);
      if (wall.kind != 'none') {
        wallLook(wall, dmg, mine);
      }
      if (send) {
        pushShots(o, d, reach + 1.5, 0.4, p.id);
      }
      if (!mine) {
        return;
      }
      for (const q of G.targets()) {
        if (!q.alive || q.id === p.id || friend(p.id, q)) {
          continue;
        }
        centre(q, e1).sub(o);
        const l = e1.length(),
          near = l - 0.6 * q.scale;
        if (near > reach || e1.dot(d) < l * (near < 1 ? 0.1 : wide)) {
          continue;
        }
        e1.divideScalar(l || 1);
        if (rayWorld(o, e1, l).t < l - 1.2) {
          continue;
        }
        hitLook(e3.copy(o).addScaledVector(e1, near), true, false);
        G.fx?.crumbs?.(e3, 0.7);
        const a = V()
          .copy(e1)
          .setY(Math.max(e1.y, 0) + up)
          .normalize();
        hurt(q, dmg, p.id, w, a, { knock });
        hit?.(q, a);
      }
      const c = hitCar(o, d, reach + 0.5, p.id);
      if (c) {
        hurtVehicle(c.v, dmg, p.id, w);
      }
    };
  if (lag) {
    after(p, lag, go);
  } else {
    go(p);
  }
}

// ---------- what each trigger pull does. Same code for me, bots and remote copies
export const plain = (type) => (p, o, d, s, m) => {
  toss(type, p, o, d, s, m);
};
