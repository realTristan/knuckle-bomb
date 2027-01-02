// Bullets that arrive at once: one ray, what it hits, and the damage of all pellets of a shot added up per player.
// Called by the triggers (pulls.ts) and by the packs through kit. Runs on every screen for the looks; damage is only
// collected and dealt when mine is true, which means this page simulates the shooter.
// Careful: a caller that passes mine must call spill() afterwards, or nobody is hurt and the bag carries over to the next shot.
import { burst, spark, puff, UP, smoke, rayWorld, rayPlayers } from './util.ts';
import { rr, G, clamp } from '../core.ts';
import { e2, off, e1, m1 } from './state.ts';
import { plainly, hurtVehicle, hurt } from './combat.ts';
import { kit } from '../guns/kit.ts';
import { MORE } from '../guns/index.ts';
import type { WeaponDef } from '../types/arms.ts';
import { hitCar, rayShots, shootDown, muzzle } from './shots.ts';
import { ground } from '../world/impact.ts';
import { dyeing } from '../skins/ammo.ts';

// ---------- hitscan
export function hitLook(at, big, head) {
  burst(spark, at, big ? 6 : 3, 6, 6, (i) => ({
    s: rr(0.5, 1),
    line: 0.6,
    c: i % 2 ? '#ffcb1f' : '#fff',
    life: rr(0.12, 0.24),
    g: 14,
  }));
  puff(at, { s: head ? 0.45 : 0.28, heat: 1.5, life: 0.14 });
}

export function wallLook(w, dmg, mine) {
  e2.copy(w.p);
  spark(e2, {
    v: off.copy(w.n).multiplyScalar(rr(3, 8)).addScaledVector(UP, rr(0, 3)),
    s: rr(0.5, 1),
    line: 0.6,
    life: 0.18,
  });
  if (Math.random() < 0.5) {
    smoke(e2, { v: off.copy(w.n), s: 0.24, c: '#fff6e8', c2: '#c9b199', op: 0.75, life: 0.35 });
  }
  if (w.kind == 'block' && w.raw) {
    plainly(() => G.world?.chip?.(w.raw, dmg, mine));
  } else if (w.kind == 'floor') {
    ground(w.p, dmg);
  }
}

interface BulletSpec {
  dmg: number;
  head: number;
  pierce?: boolean;
  mine: boolean;
  c?: string;
  w?: number;
  max?: number;
  far?: number[];
  from?: any;
}

// one bullet, gives back where it ended. far = [metres of full damage, share lost a metre after that]. Damage goes into bag (id -> {pl,dmg,head}) so pellets arrive as one hit
export const bag = new Map();

export function bullet(p, o, d, shot: BulletSpec) {
  const { dmg, head, pierce, mine, c, w: width = 0.7, max = 90, far, from } = shot;
  const gate = !from && kit.through?.(o, d, max); // a portal pipe in the way (guns/h.js)
  const w = rayWorld(o, d, gate ? gate.t : max),
    reach = (MORE as Record<string, WeaponDef>).trampo?.mirror(p, o, d, w.t, dmg, mine) ?? w.t,
    seen = pierce ? [] : null,
    at = (t) => dmg * (far ? clamp(1 - (t - far[0]) * far[1], 0.2, 1) : 1);
  let end = reach;
  for (let n = 0; n < 7; n++) {
    const h = rayPlayers(o, d, reach, p.id, 0, seen);
    if (!h) {
      break;
    }
    const pl = h.pl,
      hd = h.head,
      hurts = at(h.t) * (hd ? head : 1);
    e1.copy(o).addScaledVector(d, h.t);
    if (dmg > 20 || Math.random() < 0.5) {
      hitLook(e1, dmg > 20, hd);
    }
    if (mine) {
      const b = bag.get(pl.id);
      if (b) {
        b.dmg += hurts;
        b.head ||= hd;
      } else {
        bag.set(pl.id, { pl, dmg: hurts, head: hd });
      }
    }
    if (!pierce) {
      end = h.t;
      break;
    }
    seen.push(pl.id);
  }
  const c_ = hitCar(o, d, end, p.id);
  if (c_) {
    if (!pierce) {
      end = c_.t;
    }
    if (mine) {
      hurtVehicle(c_.v, at(c_.t), p.id, p.w);
    }
  }
  if (mine) {
    const s = rayShots(o, d, end, p.id);
    if (s) {
      if (!pierce) {
        end = s.t;
      }
      shootDown(s.s, p.id);
    }
  }
  if (end >= w.t && w.kind != 'none') {
    wallLook(w, dmg, mine);
  }
  e1.copy(o).addScaledVector(d, end);
  const tip = () => (from ? m1.copy(from) : muzzle(p, m1));
  if (c) {
    if (dyeing()) {
      G.fx?.bullet?.(tip(), e1, c, width, dmg, end < max - 0.1);
    } else {
      G.fx?.tracer?.(tip(), e1, c, width);
    }
  }
  // into one mouth, on out of the other
  if (gate && w.kind == 'none' && end >= w.t) {
    return bullet(p, gate.o, gate.d, { dmg, head, pierce, mine, c, w: width, max: max - gate.t, far, from: gate.o });
  }
  return e1;
}

export function spill(p, w, d, knock) {
  for (const b of bag.values()) {
    hurt(b.pl, b.dmg, p.id, w, d, { head: b.head, knock: knock * Math.min(1, b.dmg / 60) });
  }
  bag.clear();
}

export const scatter = (d, s, f, out) =>
  out.set(d.x + (f() * 2 - 1) * s, d.y + (f() * 2 - 1) * s, d.z + (f() * 2 - 1) * s).normalize();
