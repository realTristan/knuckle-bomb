// What flies behind projectiles (TRAIL by kind) and small helpers for puffs and glows. A new projectile kind wants a row.

import { G, PAL, rr, pick } from '../core.ts';
import { ammo, dyed } from '../skins/ammo.ts';
import { SOUND, col } from './base.ts';
import { YEL } from './sizes.ts';
import { CUT, OUT, shower } from './pieces.ts';
import { cubes, light, now, soft } from '../fx.ts';
import { fx } from './effects.ts';
import { st } from './state.ts';

/** The small sound of a bouncing piece. */
export const tap = (o) => SOUND('tap', { p: o.p });
// things a bullet loses between a and b
export function shed(e, a, b, k) {
  for (; k > 0; k--) {
    if (Math.random() < k) {
      CUT.lerpVectors(a, b, rr(0.15, 0.9));
      shower(e, [e.shed], CUT, OUT, 0.8, 1.1);
    }
  }
}
/** A soft puff from the options of fx.puff and fx.smoke. */
export function soften(o, ink, op, thin = 0) {
  const { p, v } = o;
  // hot puffs of a skin glow in its colour, not in that of fire
  const e = ammo(),
    cool = o.heat && e && !e.fire;
  const q = soft.add(
    p.x,
    p.y,
    p.z,
    v?.x || 0,
    v?.y || 0,
    v?.z || 0,
    o.s || 0.4,
    o.life || 0.6,
    cool ? e.pal[0] : dyed(o.c),
    cool ? e.pal[1] : dyed(o.c2),
  );
  q.g = o.g || 0;
  q.drag = o.drag || 0;
  q.grow = o.grow || 0;
  q.heat = cool ? 0 : o.heat || 0;
  q.op = Math.min(o.op ?? op, 1);
  q.ink = o.ink ?? ink;
  q.thin = o.thin ?? thin;
  q.fl = o.fl ?? -99;
  return q;
}
/** A solid bit from the options of fx.cube and friends. */
export function bit(pool, o) {
  const { p, v } = o;
  const q = pool.add(p.x, p.y, p.z, v?.x || 0, v?.y || 0, v?.z || 0, o.s || 0.3, o.life || 1, dyed(o.c));
  if (o.c2) {
    q.c2 = col(dyed(o.c2));
  }
  if (o.r) {
    q.r.set(o.r.x, o.r.y, o.r.z);
  }
  if (o.w) {
    q.w.set(o.w.x, o.w.y, o.w.z);
  }
  q.g = o.g || 0;
  q.b = o.b || 0;
  q.fl = o.fl ?? 0.3;
  q.drag = o.drag || 0;
  q.grow = o.grow || 0;
  q.line = o.line || 0;
  q.hold = o.hold || 0;
  q.snd = o.snd || null;
  return q;
}
/** Shake and hit stop of an explosion, by distance. */
export function kick(s, stop, p) {
  if (s > 0.01) {
    const k = now - st.shookAt < 0.12 ? 0.4 : 1;
    fx.shake(s * k);
    st.shookAt = now;
  }
  if (p > 0.05) {
    fx.punch(p);
  }
  // freeze only for blasts close by, and not again and again in a big fight
  if (stop && now - st.stopAt > 0.35) {
    st.stopAt = now;
    G.hitstop?.(stop);
  }
}
/** Flashes the one shared point light. */
export function glow(p, power, reach) {
  if (G.save.data.set.calm) {
    power *= 0.35;
  }
  // at most two fresh lights a second and a half, or a row of blasts would strobe
  if (now - st.glowAt < 0.38) {
    power = Math.min(power, light.power0);
  } else {
    st.glowAt = now;
  }
  light.position.set(p.x, p.y + 1, p.z);
  light.power0 = power;
  light.distance = reach;
}

// trail recipes: rate is particles a second
const wisp = (c, c2, s, life, op, ink) => (x, y, z) => {
  const q = soft.add(
    x,
    y,
    z,
    rr(-0.4, 0.4),
    rr(0, 0.8),
    rr(-0.4, 0.4),
    rr(s * 0.75, s * 1.25),
    rr(life * 0.7, life * 1.3),
    c,
    c2,
  );
  q.grow = 0.1;
  q.op = op;
  q.ink = ink;
  q.thin = 0.7;
};
const hot = (x, y, z, s, life) => {
  const q = soft.add(x, y, z, 0, 0, 0, s, life);
  q.heat = 1.3;
};
const glint = (cs, s, g) => (x, y, z) => {
  const q = cubes.add(
    x + rr(-0.2, 0.2),
    y + rr(-0.2, 0.2),
    z + rr(-0.2, 0.2),
    rr(-1, 1),
    rr(0, 2),
    rr(-1, 1),
    s,
    rr(0.35, 0.7),
    pick(cs),
  );
  q.g = g;
  q.fl = 0.1;
};
const rocket = wisp('#ffffff', '#aaa2b6', 0.17, 0.7, 0.55, 0.6),
  dust = wisp('#fff6e8', '#c9b199', 0.3, 0.4, 0.6, 0.5);
const meteor = wisp('#8f8296', '#3a2d44', 0.9, 1.2, 0.55, 0.6);
export const TRAIL: Record<string, any> = {
  smoke: { rate: 50, make: wisp('#ffffff', '#aaa2b6', 0.2, 0.7, 0.5, 0.5) },
  rocket: {
    rate: 110,
    make(x, y, z) {
      if (Math.random() < 0.5) {
        rocket(x, y, z);
      } else {
        hot(x, y, z, 0.24, 0.14);
      }
    },
  },
  meteor: {
    rate: 90,
    make(x, y, z) {
      if (Math.random() < 0.4) {
        meteor(x, y, z);
      } else {
        hot(x + rr(-0.5, 0.5), y + rr(-0.5, 0.5), z + rr(-0.5, 0.5), rr(0.6, 1.1), 0.35);
      }
    },
  },
  jet: {
    rate: 40,
    make(x, y, z) {
      const q = soft.add(x, y, z, rr(-1, 1), -6, rr(-1, 1), rr(0.15, 0.28), 0.3);
      q.heat = 1.1;
    },
  },
  slide: { rate: 40, make: dust },
  dust: { rate: 30, make: dust },
  flame: {
    rate: 60,
    make(x, y, z) {
      hot(x + rr(-0.2, 0.2), y + rr(-0.2, 0.2), z + rr(-0.2, 0.2), rr(0.2, 0.4), 0.28);
    },
  },
  ice: { rate: 45, make: wisp('#f2fdff', '#8fdcf5', 0.2, 0.5, 0.6, 0.3) },
  bubble: { rate: 16, make: wisp('#eafaff', '#a8ecff', 0.12, 0.5, 0.5, 0.3) },
  golden: { rate: 26, make: glint([YEL, '#fff3a0', '#fff'], 0.11, 3) },
  spark: { rate: 40, make: glint([YEL, '#fff'], 0.08, 10) },
  jam: { rate: 24, make: glint(['#d4145a', '#ee2f78', '#7c1040'], 0.13, 18) },
  toast: { rate: 26, make: glint(['#c98a4a', '#f0c987'], 0.08, 12) },
  disco: { rate: 40, make: glint([PAL.pink, PAL.cyan, YEL, PAL.purple], 0.1, 4) },
};
// the same for a gun with a skin: a cloud in its colours, with a little fire left in it
export const skinned = (x, y, z) => {
  const e = ammo();
  if (Math.random() < 0.2) {
    hot(x, y, z, 0.2, 0.12);
    return;
  }
  const q = soft.add(
    x,
    y,
    z,
    rr(-0.5, 0.5),
    rr(0, 0.8),
    rr(-0.5, 0.5),
    rr(0.13, 0.25),
    rr(0.4, 0.8),
    e.mix ? pick(e.mix) : e.pal[(Math.random() * 2) | 0],
    e.pal[1],
  );
  q.grow = 0.1;
  q.op = 0.65;
  q.ink = 0.6;
  q.thin = 0.7;
};
TRAIL.rpg = TRAIL.rocket;
TRAIL.freeze = TRAIL.ice;
TRAIL.boomerang = TRAIL.golden;
TRAIL.bees = TRAIL.spark;
TRAIL.toaster = TRAIL.toast;
