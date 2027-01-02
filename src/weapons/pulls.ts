// What one pull of the trigger does for each weapon, in the table GO[key](p, eye, dir, seed, mine, x).
// The same code runs for me, for bots and again on every other screen with mine false, so anything left to chance has
// to come from rng(seed) or the screens disagree.
// The packs add their own entries through MORE[key].fire.
// Careful: x is the number of bundled bullets (fast guns) or how full a charge was.
import { off, e1, state, tight, dir, e3, m1 } from './state.ts';
import { UP, eyeOf, burst, spark, sound, rayWorld, centre, rayPlayers } from './util.ts';
import { toss, plain, kickBack, after } from './aiming.ts';
import { rng, clamp, G } from '../core.ts';
import { scatter, bullet, spill } from './hitscan.ts';
import { add, muzzle, hitCar, rayShots, shootDown, pushShots } from './shots.ts';
import { view } from './view.ts';
import { DEFS } from './defs.ts';
import { hurt, hurtVehicle } from './combat.ts';
import { MORE } from '../guns/index.ts';

// one piece of toast from the left (side -1) or right slot
function slice(p, d, seed, mine, side) {
  off
    .crossVectors(d, UP)
    .normalize()
    .multiplyScalar(0.16 * side);
  toss('toaster', p, eyeOf(p, e1).add(off), d, seed, mine);
}

export const GO = {
  rpg: plain('rpg'),
  jam: plain('jam'),
  disco: plain('disco'),
  blackhole: plain('blackhole'),
  plunger: plain('plunger'),
  minigun(p, o, d, seed, mine, x) {
    const f = rng(seed),
      n = mine ? 1 : clamp(x | 0, 1, 4),
      s = mine ? (0.011 + 0.012 * state(p).spin) * tight(p) : 0.02;
    for (let i = 0; i < n; i++) {
      scatter(d, s, f, dir);
      bullet(p, o, dir, { dmg: 8, head: 1.5, mine, c: '#fff3a0' });
    }
    if (mine) {
      spill(p, 'minigun', d, 3);
    }
  },
  shotgun(p, o, d, seed, mine) {
    const f = rng(seed),
      s = 0.062 * (mine ? tight(p) : 1);
    for (let i = 0; i < 10; i++) {
      scatter(d, s, f, dir);
      bullet(p, o, dir, { dmg: 8.5, head: 1.15, mine, c: '#ffdf9e', max: 32, far: [7, 0.065] });
    }
    if (mine) {
      spill(
        p,
        'shotgun',
        e3
          .copy(d)
          .setY(Math.max(d.y, 0) + 0.25)
          .normalize(),
        16,
      );
      kickBack(p, d, p.ground ? 10 : 13);
    }
  },
  sniper(p, o, d, seed, mine) {
    scatter(d, mine && p.id === G.me ? 0.03 * tight(p) : 0.001, rng(seed), dir);
    bullet(p, o, dir, { dmg: 60, head: 2, pierce: true, mine, c: '#c9a6ff', w: 1.1, max: 140 });
    if (mine) {
      spill(p, 'sniper', d, 9);
    }
  },
  nuke(p, o, d, s, m) {
    toss('nuke', p, o, d, s, m);
    if (m) {
      kickBack(p, d, 9);
    }
  },
  glove(p, o, d, s, m) {
    const q = add('glove', p.id, m, o, d, s);
    if (m) {
      state(p).fist = q;
    }
    if (m) {
      kickBack(p, d, 8.5);
    }
  },
  boomerang(p, o, d, s, m) {
    const q = toss('boomerang', p, o, d, s, m);
    if (m) {
      state(p).out = q;
    }
  },
  freeze(p, o, d, s, m) {
    scatter(d, 0.012 * (m ? tight(p) : 1), rng(s), dir);
    toss('freeze', p, o, dir, s, m);
  },
  bees(p, o, d, s, m) {
    const f = rng(s),
      w = 0.22 * (m ? tight(p) : 1);
    for (let i = 0; i < 4; i++) {
      scatter(d, w, f, dir);
      toss('bees', p, o, dir, s + i, m);
    }
  },
  bubble(p, o, d, s, m) {
    toss('bubble', p, o, d, s, m);
    burst(spark, muzzle(p, m1), 3, 3, 3, () => ({ c: '#ffb3f2', life: 0.15 }));
  },
  toaster(p, o, d, s, m) {
    // tick, tock
    d = d.clone();
    slice(p, d, s, m, -1);
    after(p, 0.11, (p) => {
      slice(p, d, s + 1, m, 1);
      sound('toaster', p.p, { own: p.id === G.me, pitch: 1.25 });
      if (p.id === G.me && p.w == 'toaster') {
        view.kick(DEFS.toaster);
      }
    });
  },
  flame(p, o, d, seed, mine, x) {
    muzzle(p, m1);
    for (let i = mine ? 1 : 2; i--;) {
      G.fx?.flame?.(m1, d);
    }
    const w = rayWorld(o, d, 9.5),
      reach = w.t,
      k = mine && state(p);
    if (mine ? w.kind != 'none' && w.n.y > 0.6 && G.time - k.pud > 0.3 : x === 1 && w.kind != 'none') {
      if (k) {
        k.pud = G.time;
        k.mark = 1;
      }
      e1.copy(w.p).y += 0.04;
      add('puddle', p.id, mine, e1, d, seed);
    }
    if (!mine) {
      return;
    }
    for (const q of G.targets()) {
      if (!q.alive || q.id === p.id) {
        continue;
      }
      centre(q, e1).sub(o);
      const l = e1.length(),
        t = e1.dot(d);
      if (l > 10.5 || t < 0) {
        continue;
      }
      if (Math.sqrt(Math.max(0, l * l - t * t)) > 0.9 + l * 0.14 + 0.5 * q.scale) {
        continue;
      }
      e1.divideScalar(l || 1);
      if (rayWorld(o, e1, l).t < l - 1) {
        continue;
      }
      hurt(q, 6.2, p.id, 'flame', e1, { knock: 1.2 });
    }
    const c = hitCar(o, d, reach, p.id);
    if (c) {
      hurtVehicle(c.v, 6, p.id, 'flame');
    }
    const s = rayShots(o, d, reach, p.id);
    if (s) {
      shootDown(s.s, p.id);
    }
  },
  boombox(p, o, d, seed, mine) {
    muzzle(p, m1);
    G.fx?.beat?.(m1, 4);
    for (let i = 0; i < 3; i++) {
      add('wave', p.id, false, m1, d, seed + i, { delay: i * 0.05 });
    }
    pushShots(o, d, 13, 0.55, p.id);
    if (!mine) {
      return;
    }
    kickBack(p, d, p.ground ? 2 : 5);
    for (const q of G.targets()) {
      if (!q.alive || q.id === p.id) {
        continue;
      }
      centre(q, e1).sub(o);
      const l = e1.length();
      if (l > 12 || e1.dot(d) < l * (l < 3 ? 0.2 : 0.62)) {
        continue;
      }
      e1.divideScalar(l || 1);
      if (rayWorld(o, e1, l).t < l - 1.5) {
        continue;
      }
      e1.y = Math.max(e1.y, 0) + 0.4;
      e1.normalize();
      hurt(q, 37 * (1 - (l / 12) * 0.35), p.id, 'boombox', e1, { knock: 24 * (1 - (l / 12) * 0.5) });
    }
    for (const v of G.vehicles?.list || []) {
      if (!v.p) {
        continue;
      }
      e1.copy(v.p).sub(o);
      const l = e1.length();
      if (l < 12 && e1.dot(d) > l * 0.6) {
        hurtVehicle(v, 18, p.id, 'boombox');
      }
    }
  },
  piano(p, o, d, s, m) {
    const w = rayWorld(o, d, 75),
      h = rayPlayers(o, d, w.t, p.id, 0.5);
    e1.copy(o).addScaledVector(d, h ? h.t : w.t);
    if (!h && w.kind == 'block' && Math.abs(w.n.y) < 0.5) {
      e1.addScaledVector(w.n, 1.2);
    }
    const b = G.world.bounds,
      bx = b.x - 1,
      bz = b.z - 1;
    e1.x = clamp(e1.x, -bx, bx);
    e1.z = clamp(e1.z, -bz, bz);
    e1.y = G.world?.ground?.(e1.x, e1.z, e1.y + 0.4) ?? 0;
    add('piano', p.id, m, e1, UP, s);
  },
};

for (const k in MORE) {
  GO[k] = MORE[k].fire;
}
