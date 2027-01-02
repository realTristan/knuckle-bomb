// The first 18 weapons and every trigger: numbers, clips and hitscan. The rest come in packs, js/guns.
// Flying things live in weapons/shots.js, hands in weapons/view.js.
import { G, V, WEAPONS, arr, vec, rng, rr, clamp, skinOf } from './core.ts';
import {
  UP,
  rayWorld,
  rayPlayers,
  eyeOf,
  centre,
  on,
  friend,
  riding,
  newSeed,
  puff,
  smoke,
  cube,
  spark,
  burst,
  sound,
} from './weapons/util.ts';
import { dye, dyeing, ammoOf, ammo, meshesOf } from './skins/ammo.ts';
import {
  explode,
  hurt,
  hurtVehicle,
  shove,
  plainly,
  onBoom,
  onHit,
  onStatus,
  stepChill,
  goBombs,
  forget,
  forgetAll,
} from './weapons/combat.ts';
import {
  live,
  owners,
  add,
  drop,
  stepShots,
  clearShots,
  dropOwner,
  muzzle,
  hitCar,
  rayShots,
  shootDown,
  popShot,
  pushShots,
  onBlast,
} from './weapons/shots.ts';
import {
  clipOf,
  relOf,
  cdOf,
  aimOf as steady,
  shot as shotUp,
  clear as clearUps,
  drawn as quickDraw,
} from './upgrades.ts';
import { MORE, AIM, LEAN } from './guns/index.ts';
import { kit } from './guns/kit.ts';
import type { WeaponDef } from './types/arms.ts';
import { LOOKS, initView, updateView, view, ejectAt } from './weapons/view.ts';

// cd seconds between shots, clip shots before the quick reload rel, kick view recoil, shake and punch camera,
// range and speed (metres a second, Infinity = at once) help bots and aim assist. No clip means it only has a cooldown.
const OLD: Record<string, WeaponDef> = {
  minigun: { cd: 0.062, clip: 90, rel: 1.1, kick: 3.2, shake: 0.06, punch: 0.06, range: 45, batch: 1, spin: 0.5 },
  rpg: { cd: 0.72, clip: 4, rel: 1.3, kick: 16, shake: 0.25, punch: 0.4, range: 45, speed: 46 },
  shotgun: { cd: 0.3, clip: 2, rel: 0.85, kick: 20, shake: 0.38, punch: 0.7, range: 13 },
  sniper: { cd: 1.05, clip: 5, rel: 1.3, kick: 19, shake: 0.34, punch: 0.9, range: 80 },
  glove: { cd: 0.62, kick: 21, shake: 0.3, punch: 0.6, range: 12, speed: 95 },
  boomerang: { cd: 0.3, kick: 5, shake: 0.05, punch: 0.1, range: 20, speed: 34 },
  jam: { cd: 0.75, clip: 3, rel: 1.5, kick: 6, shake: 0.06, punch: 0.1, range: 30, speed: 17 },
  bees: { cd: 0.42, clip: 6, rel: 1.2, kick: 7, shake: 0.07, punch: 0.1, range: 30, speed: 18 },
  flame: { cd: 0.07, clip: 60, rel: 1.1, kick: 1.1, shake: 0.025, punch: 0, range: 8.5, batch: 1 },
  freeze: { cd: 0.15, clip: 14, rel: 1, kick: 5, shake: 0.05, punch: 0.05, range: 28, speed: 44 },
  toaster: { cd: 0.48, clip: 6, rel: 1, kick: 9, shake: 0.1, punch: 0.15, range: 24, speed: 33 },
  bubble: { cd: 0.34, clip: 6, rel: 0.9, kick: 5, shake: 0.03, punch: 0.05, range: 20, speed: 24 },
  plunger: { cd: 0.6, kick: 12, shake: 0.14, punch: 0.3, range: 42, speed: 68 },
  boombox: { cd: 0.36, kick: 12, shake: 0.2, punch: 0.35, range: 9 },
  disco: { cd: 0.7, clip: 2, rel: 1.7, kick: 6, shake: 0.05, punch: 0.1, range: 20, speed: 23 },
  piano: { cd: 0.9, kick: 8, shake: 0.1, punch: 0.2, range: 60, power: true },
  blackhole: { cd: 0.9, kick: 10, shake: 0.15, punch: 0.3, range: 28, speed: 22, power: true },
  nuke: { cd: 0.9, kick: 24, shake: 0.5, punch: 1, range: 50, speed: 21, power: true },
};
export const DEFS: Record<string, WeaponDef> = OLD;
// The sniper has a real scope, guns only tighten up, thrown and melee ones just lean in
for (const k in DEFS) {
  DEFS[k].zoom = ['glove', 'boomerang', 'jam', 'boombox', 'disco'].includes(k) || DEFS[k].power ? LEAN : AIM;
}
DEFS.sniper.zoom = { fov: 4.5, spread: 0.03, move: 0.6 };
Object.assign(DEFS, MORE);
for (const k in DEFS) {
  Object.assign(DEFS[k], { k, n: WEAPONS[k].n, speed: DEFS[k].speed || Infinity });
}

const e1 = V(),
  e2 = V(),
  e3 = V(),
  m1 = V(),
  dir = V(),
  off = V(),
  aim = V();
export const later = []; // what a shot still has to do, such as the second toast slice
const dir3 = (v) => [+v.x.toFixed(3), +v.y.toFixed(3), +v.z.toFixed(3)];

// firing state per player I simulate
export function state(p) {
  let k = owners.get(p.id);
  if (!k) {
    owners.set(
      p.id,
      (k = {
        cool: 0,
        rel: {},
        spin: 0,
        want: -9,
        out: null,
        batch: 0,
        mark: 0,
        sent: -9,
        pud: -9,
        fired: -9,
        back: 0,
        tap: -9,
        prev: null,
        last: p.w,
        left: 0,
        pull: 0,
        rest: null,
      }),
    );
  }
  return k;
}
const endless = () => G.chaos?.active?.k == 'minigun';
const stuck = (p) => on(p, 'ice') || on(p, 'bubble') || on(p, 'dance') || p.stun > 0.35;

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
const bag = new Map();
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
const g1 = V(),
  g2 = V();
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
// one piece of toast from the left (side -1) or right slot
function slice(p, d, seed, mine, side) {
  off
    .crossVectors(d, UP)
    .normalize()
    .multiplyScalar(0.16 * side);
  toss('toaster', p, eyeOf(p, e1).add(off), d, seed, mine);
}

// ---------- what each trigger pull does. Same code for me, bots and remote copies
export const plain = (type) => (p, o, d, s, m) => {
  toss(type, p, o, d, s, m);
};
const GO = {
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
Object.assign(kit, {
  bullet,
  spill,
  scatter,
  toss,
  kickBack,
  aimOf,
  after,
  rounds,
  swing,
  state,
  hitLook,
  wallLook,
  tight: (p) => tight(p),
  plain,
});

// a reload or a draw, told to everybody, or only the one holding it would know
const tellAct = (p, w, k, t) => G.send('act', { id: p.id, w, k, t: +clamp(t, 0, 10).toFixed(2) });
// ---------- the trigger. Call it every frame while it is held
const may = (p) =>
  p.alive &&
  !G.zombies?.isDown(p) &&
  G.mine(p) &&
  G.phase == 'play' &&
  G.mode != 'menu' &&
  !stuck(p) &&
  !(p.jamT > G.time) &&
  !riding(p) &&
  G.rules?.duel?.phase != 'ready' &&
  !(p.giantT > G.time && MELEE(p.w));
// a giant shoots what it holds, and slams instead of swinging (guns/j.js)
const MELEE = (w) => !!DEFS[w]?.melee;
function fire(p, d) {
  const w = p?.w,
    D = DEFS[w];
  if (!D || !d || !may(p)) {
    return false;
  }
  const k = state(p);
  if (k.last !== w) {
    k.last = w;
    k.cool = Math.max(k.cool, 0.2);
    k.left = k.pull = 0;
  }
  // pulling it again by hand may be faster than holding it
  if (D.tap && (k.want < G.time || (p.id === G.me && !p.firing))) {
    k.cool = Math.min(k.cool, D.tap * cdOf(p) - (G.time - k.fired));
  }
  if (k.rel[w] > 0 && k.want < G.time && p.id === G.me && !endless()) {
    sound('empty', p.p, { own: true, w });
  }
  k.want = G.time + 0.09;
  if (
    k.spin < (D.spin || 0) ||
    k.cool > 0 ||
    (k.rel[w] > 0 && !endless()) ||
    (w == 'boomerang' && k.out) ||
    (D.power && p.power !== w)
  ) {
    return false;
  }
  if (w == 'boombox' && G.audio?.beat > 0.3 && G.time - k.fired < 0.5) {
    return false;
  } // wait for the drum, one beat at most
  if (D.clip && !endless() && (p.ammo[w] ?? clipOf(p)) <= 0) {
    reload(p);
    return false;
  }
  // held back until it is let go, see loose
  if (D.charge) {
    if (!k.pull) {
      k.pull = G.time;
      D.aimStart?.(p, k);
      sound(w + '_charge', p.p, { own: p.id === G.me });
      tellAct(p, w, 'pull', D.charge.full + (D.charge.keep ?? 0.8));
    }
    return false;
  }
  if (D.burst) {
    k.left = D.burst[0];
  }
  return shoot(p, d);
}
// let go of a charged weapon: x = how full it is, .15 to 1
function loose(p, k) {
  const D = DEFS[p.w];
  if (!D?.charge) {
    k.pull = 0;
    return;
  }
  const x = clamp((G.time - k.pull) / D.charge.full, 0.15, 1);
  k.pull = 0;
  if (x < 0.3 && !D.melee && p.id === G.me && G.fx) {
    G.fx.early = 0.9;
  } // a click only: the crosshair says to hold
  return may(p) && shoot(p, aimOf(p, V()), D.aimX ? D.aimX(p, k) : +x.toFixed(2));
}
function shoot(p, d, x?) {
  const w = p.w,
    D = DEFS[w],
    k = state(p);
  if (D.clip && !endless()) {
    p.ammo[w] = (p.ammo[w] ?? clipOf(p)) - 1;
  }
  shotUp(p, w);
  k.cool = Math.max(k.cool, -0.03) + (D.burst && --k.left > 0 && p.ammo[w] !== 0 ? D.burst[1] : D.cd * cdOf(p));
  k.fired = G.time;
  if (p.ammo[w] === 0) {
    k.left = 0;
  }
  if (WEAPONS[w].two) {
    p.side = p.side ? 0 : 1;
  }
  const self = p.id === G.me,
    seed = newSeed(),
    o = eyeOf(p, V());
  d = d.clone().normalize();
  if (self) {
    view.kick(D, 1 - zoom * 0.35, p.side && WEAPONS[w].two);
    G.fx?.shake?.(D.shake);
    G.fx?.punch?.(D.punch);
    if (G.fx) {
      G.fx.spread = Math.min(40, (G.fx.spread || 0) + D.kick * 0.6 * tight(p));
    }
    if (D.kick > 10) {
      G.input?.rumble?.(Math.min(1, D.kick / 22), 90);
    }
    let picked;
    if (w == 'minigun') {
      picked = [1, '#e0ac3c'];
    } else if (w == 'shotgun') {
      picked = [2, '#ee2f78'];
    } else {
      picked = D.shells || [0];
    }
    const [shells, c] = picked;
    for (let i = shells; i--;) {
      const q = rr(1.5, 3);
      cube(ejectAt(e1), {
        v: e2.set(Math.cos(p.yaw) * q + p.v.x, rr(2, 3.5) + p.v.y, -Math.sin(p.yaw) * q + p.v.z),
        s: 0.055,
        c,
        life: 0.9,
        g: 14,
      });
    }
  }
  sound(w, p.p, { own: self, skin: skinOf(p.look, w) });
  bang(p, w, o, d, seed, true, x);
  // others see the same thing. Fast guns are bundled to stay under ten messages a second
  const say: { id: string; w: string; o: number[]; d: number[]; s: number; x?: any } = {
    id: p.id,
    w,
    o: arr(o),
    d: dir3(d),
    s: seed,
  };
  if (x != null) {
    say.x = x;
  }
  if (D.batch) {
    k.batch++;
    k.rest = say;
    if (G.time - k.sent >= 0.11) {
      tell(k);
    }
  } else {
    G.send('shot', say);
  }
  if (D.power) {
    p.power = null;
    k.back = 0.55;
  } else if (D.clip && p.ammo[w] <= 0 && !endless() && !G.horror?.on) {
    k.rel[w] = relOf(p) + D.cd * 0.6;
    tellAct(p, w, 'reload', k.rel[w]);
    if (self) {
      after(p, Math.min(0.25, D.cd * 0.6), (p) => {
        if (p.w === w && k.rel[w] > 0) {
          sound('reload', p.p, { own: true, vol: 0.8, w });
        }
      });
    }
  }
  return true;
}
// Everything one pull of the trigger does, in the colours of the skin
function bang(p, w, o, d, seed, mine, x) {
  const was = dye(ammoOf(skinOf(p.look, w), w)),
    fl = LOOKS[w].fl;
  if (p.id === G.me) {
    tint();
  }
  if (fl) {
    if (p.id !== G.me) {
      G.fx?.muzzle?.(muzzle(p, m1), d, fl);
    } else if (Math.random() < DEFS[w].cd * 5) {
      G.fx?.spit?.(muzzle(p, m1), d, fl, true);
    }
  }
  GO[w](p, o, d, seed, mine, x);
  dye(was);
}
// the flash in front of my own gun is part of the view model, two materials on cones
let cones = null,
  tinted = null;
function tint() {
  if (!cones?.length) {
    cones = ((l) => {
      G.cam.getObjectByName('viewmodel')?.traverse((o: any) => {
        if (o.geometry?.type == 'ConeGeometry' && o.material.isMeshBasicMaterial && !l.includes(o.material)) {
          l.push(o.material);
        }
      });
      return l;
    })([]);
  }
  if (!cones.length) {
    return;
  }
  const e = ammo();
  if (e === tinted) {
    return;
  }
  tinted = e;
  cones.forEach((m, i) => {
    let picked2;
    if (e) {
      picked2 = e.pal[i ? 1 : 0];
    } else if (i) {
      picked2 = '#ff9a1f';
    } else {
      picked2 = '#fff3a0';
    }
    return m.color.set(picked2);
  });
}
function tell(k) {
  const q = k.rest;
  k.rest = null;
  q.x = q.w == 'flame' ? k.mark : Math.min(k.batch, 4);
  G.send('shot', q);
  k.batch = k.mark = 0;
  k.sent = G.time;
}
function reload(p) {
  const D = DEFS[p?.w];
  if (!D?.clip || G.horror?.on) {
    return;
  } // a gun found in Horror has only what is in it
  if (G.zombies?.dry?.(p)) {
    return;
  }
  const k = state(p);
  if (k.rel[p.w] > 0 || (p.ammo[p.w] ?? clipOf(p)) >= clipOf(p)) {
    return;
  }
  k.rel[p.w] = relOf(p);
  k.left = k.pull = 0;
  tellAct(p, p.w, 'reload', k.rel[p.w]);
  if (p.id === G.me) {
    sound('reload', p.p, { own: true, vol: 0.8, w: p.w });
  }
}
function remoteShot(d, from) {
  const p = G.players.get(d.id);
  if (!p || G.mine(p) || (p.owner !== from && from !== G.me)) {
    return;
  }
  if (!Object.hasOwn(DEFS, d.w) || !Array.isArray(d.o) || !Array.isArray(d.d)) {
    return;
  }
  if (typeof d.x === 'string') {
    return popShot(d.w, d.x, d.s);
  }
  const o = vec(d.o),
    q = vec(d.d);
  if (!p.alive || !isFinite(o.x + o.y + o.z + q.x + q.y + q.z) || q.lengthSq() < 0.01) {
    return;
  }
  q.normalize();
  if (WEAPONS[d.w].two) {
    p.side = p.side ? 0 : 1;
  }
  sound(d.w, p.p, { skin: skinOf(p.look, d.w) });
  bang(p, d.w, o, q, d.s | 0, false, d.x);
}

// ---------- choosing
function setW(p, w) {
  if (!DEFS[w] || p.w === w) {
    return;
  }
  const k = state(p);
  if (!DEFS[p.w]?.power) {
    k.prev = p.w;
  }
  p.w = k.last = w;
  k.cool = Math.max(k.cool, quickDraw(p) ? 0.02 : 0.16);
  k.back = k.left = k.pull = 0;
  if (p.id === G.me) {
    view.draw();
    sound('swap', p.p, { own: true });
  }
}
// the shots that last long enough for a late joiner to meet them
const LONG = new Set([
  'piano',
  'blackhole',
  'nuke',
  'bigboy',
  'airstrike',
  'meteor',
  'orbital',
  'giant',
  'ghosttrain',
  'tornado',
]);
const weapons = {
  defs: DEFS,
  list: live,
  fire,
  explode,
  reload,
  view,
  // a charged pull, for auto fire (js/aim.js): seconds so far, let it go now, or put it down again
  pulled(p) {
    const k = owners.get(p.id);
    return k?.pull ? G.time - k.pull : 0;
  },
  loose(p) {
    const k = owners.get(p.id);
    if (k?.pull) {
      loose(p, k);
    }
  },
  cancel(p) {
    const k = owners.get(p.id);
    if (k) {
      k.pull = 0;
    }
  },
  refused: -9, // when the trigger last did nothing (js/status.js)
  // a shot seen again in the play of the match (js/replay.js): looks and noise, nobody is hurt
  echo(p, d) {
    if (!Object.hasOwn(GO, d.w) || !Array.isArray(d.o) || !Array.isArray(d.d)) {
      return;
    }
    sound(d.w, p.p, { skin: skinOf(p.look, d.w) });
    bang(p, d.w, vec(d.o), vec(d.d).normalize(), d.s | 0, false, d.x);
  },
  // everything in the air is gone and every clip is full, for a new duel round
  clear() {
    clearShots();
    for (const k in MORE) {
      MORE[k].clear?.();
    }
    later.length = 0;
    owners.clear();
    forgetAll();
    for (const p of G.players.values()) {
      if (G.mine(p)) {
        p.ammo = {};
      }
    }
  },
  // somebody who joins late gets the big ones that are already under way
  snapshot() {
    return live
      .filter((s) => LONG.has(s.type))
      .map((s) => [
        s.type,
        s.by,
        arr(s.o0),
        arr(s.d0),
        s.seed,
        s.x0?.b ? { b: arr(s.x0.b) } : s.x0 || null,
        +(G.time - s.born).toFixed(2),
        s.way?.map(arr) || null,
      ]);
  },
  restore(l) {
    if (G.isHost || !Array.isArray(l)) {
      return;
    }
    const ok = (a) => Array.isArray(a) && a.length == 3 && a.every(Number.isFinite),
      vecs = (x) => (x?.b ? { ...x, b: vec(x.b) } : { ...x });
    const todo = l
      .slice(0, 24)
      .filter((e) => Array.isArray(e) && LONG.has(e[0]) && ok(e[2]) && ok(e[3]) && e[6] > 0 && e[6] < 20)
      .sort((a, b) => b[6] - a[6]);
    if (!todo.length) {
      return;
    }
    // played forward to now, without the noise of everything it did on the way
    const play = G.audio?.play;
    if (play) {
      G.audio.play = () => {};
    }
    const old = [];
    try {
      for (let t = todo[0][6], i = 0; t > 0; t -= 0.05) {
        for (; i < todo.length && todo[i][6] >= t; i++) {
          const [type, by, o, d, seed, x, age, way] = todo[i],
            q = G.players.get(by),
            hp = q?.hp;
          const s = add(type, by, false, vec(o), vec(d), seed | 0, x ? vecs(x) : undefined);
          s.born = G.time - age;
          if (Array.isArray(way) && way.length == 9 && way.every(ok)) {
            s.way = way.map(vec);
          }
          if (q && q.giantS === s) {
            q.hp = hp;
            old.push([q, age]);
          }
        }
        stepShots(0.05);
      }
    } finally {
      if (play) {
        G.audio.play = play;
      }
    }
    for (const [q, age] of old) {
      q.giantT -= age;
    }
  },
  // my own weapon, by key
  select(w) {
    const p = G.self();
    if (p && DEFS[w] && !(DEFS[w].power && p.power !== w)) {
      setW(p, w);
    }
  },
  // crate finds become the fourth weapon, power weapons wait on Q
  give(p, w) {
    if (typeof p === 'string') {
      p = G.players.get(p);
    }
    const D = DEFS[w];
    if (!p || !D) {
      return;
    }
    if (D.power) {
      const holding = DEFS[p.w]?.power;
      p.power = w;
      if (holding) {
        setW(p, w);
      }
      return;
    }
    if (!p.load.includes(w)) {
      p.load = G.zombies?.keeps?.(p.load, w) || [...p.load.slice(0, 3), w];
    }
    if (D.clip) {
      p.ammo[w] = clipOf(p, w);
    }
    state(p).rel[w] = 0;
    setW(p, w);
  },
  // Q: bring out the power weapon, or put it away again. Bots can use this, then fire
  power(p = G.self()) {
    if (!p?.power || !p.alive) {
      return false;
    }
    setW(p, p.w === p.power ? state(p).prev || p.load[0] : p.power);
    // auto fire leaves these to the player
    if (p.id === G.me && p.w === p.power && G.save.data.set.autofire) {
      G.ui?.toast?.(G.input?.touch ? 'Tap Fire' : 'Click to throw', '#ffcb1f');
    }
    return true;
  },
  // seconds until this player may fire again, and how far a reload is (-1 when none)
  ready(p) {
    const k = state(p);
    return Math.max(0, k.cool, k.rel[p.w] || 0);
  },
  reloading(p) {
    const r = owners.get(p.id)?.rel[p.w] || 0,
      D = DEFS[p.w];
    return r > 0 && D?.clip ? clamp(1 - r / relOf(p), 0, 1) : -1;
  },
};

// ---------- zoom
// zoom is how far in the view is, 0 to 1. Turning it off is instant in the rules, the view follows
let zoom = 0;
const zoomed = (p) => {
  if (p.id === G.me) {
    return zoom;
  } else if (p.zoom) {
    return 1;
  } else {
    return 0;
  }
};
// what is left of the spread of this gun
export const tight = (p) => (1 - (1 - (DEFS[p.w].zoom.spread ?? 1)) * zoomed(p)) * steady(p);
const busyHands = (p) =>
  p.move == 'slide' ||
  p.move == 'slam' ||
  (p.move == 'climb' && !(p.id == G.me && G.player?.onRun)) ||
  !!p.grab ||
  on(p, 'bubble') ||
  on(p, 'dance') ||
  on(p, 'ice');

// numbers, tick and bonk when I hurt somebody. Small quick hits add up into one number
let sum = 0,
  sumT = -9,
  sumId = null;
function feedback(d) {
  if (d.by !== G.me || d.id === G.me || !(d.dmg > 0)) {
    return;
  }
  const p = G.target(d.id);
  if (!p) {
    return;
  }
  centre(p, e1);
  e1.y += d.head ? 1.5 : 0.7;
  G.fx?.hitmark?.(!!d.head);
  sound('hit', e1, { own: true, w: d.w });
  if (d.head) {
    sound('head', e1, { own: true });
  }
  const same = sumId === d.id && G.time - sumT < 0.13 && G.time >= sumT;
  if (d.dmg >= 12 || d.head || !same) {
    const n = Math.round(d.dmg + (sumId === d.id ? sum : 0));
    sum = 0;
    sumId = d.id;
    sumT = G.time;
    if (n > 0) {
      let picked3;
      if (d.head) {
        picked3 = 34;
      } else if (n > 45) {
        picked3 = 30;
      } else {
        picked3 = 22;
      }
      G.fx?.pop?.('' + n, e1, picked3, d.head ? '#ffcb1f' : '#fff');
    }
  } else {
    sum += d.dmg;
  }
  if (G.time - stopT > 0.1 || G.time < stopT) {
    stopT = G.time;
    G.hitstop(d.dmg > 40 ? 0.05 : 0.012);
  }
}
let stopT = -9;
const fetchMine = (l, look) => {
  for (const k of l) {
    for (const q of [k, ...meshesOf(skinOf(look, k))]) {
      G.assets?.want?.(q);
    }
  }
};
export function init() {
  G.weapons = weapons;
  initView();
  G.on('shot', remoteShot);
  G.on('boom', (d) => {
    if (!Array.isArray(d.p) || !(d.r >= 0) || !isFinite(d.p[0] + d.p[1] + d.p[2])) {
      return;
    }
    const p = vec(d.p);
    onBlast(p, d);
    onBoom(p, { ...d, r: Math.min(d.r, 34) });
  });
  G.on('hurt', feedback);
  G.on('zhurt', feedback);
  G.on('hit', onHit);
  G.on('status', onStatus);
  G.on('gone', (d) => {
    dropOwner(d.id);
    owners.delete(d.id);
    forget(d.id);
    for (let i = later.length; i--;) {
      if (later[i].id === d.id) {
        later.splice(i, 1);
      }
    }
  });
  G.on('spawn', (d) => {
    const p = G.players.get(d.id);
    if (!p || !G.mine(p)) {
      return;
    }
    p.ammo = {};
    forget(p.id);
    const out = owners.get(p.id)?.out;
    owners.delete(p.id);
    if (out) {
      drop(out);
    }
    if (DEFS[p.w]?.power && p.power !== p.w) {
      p.w = p.load[0];
    }
    if (p.id === G.me) {
      view.draw();
      fetchMine(p.load, p.look);
    }
  });
  G.on('ready', () => fetchMine(G.save.data.load, G.save.data));
  // online my id changes when a match turns into a room
  G.on('renamed', (d) => {
    const k = owners.get(d.from);
    if (k) {
      owners.delete(d.from);
      owners.set(d.to, k);
    }
    for (const s of live) {
      if (s.by === d.from) {
        s.by = d.to;
      }
      if (s.skip === d.from) {
        s.skip = d.to;
      }
      if (s.target === d.from) {
        s.target = d.to;
      }
    }
  });
  G.on('emote', (d) => {
    if (d.id === G.me) {
      view.emote(d.k);
    }
  });
  for (const k in MORE) {
    MORE[k].init?.(G);
  } // packs with messages or hooks of their own
}
export function reset() {
  clearShots();
  clearUps();
  owners.clear();
  forgetAll();
  later.length = 0;
  bag.clear();
  zoom = 0;
  G.fx?.scope?.(0);
  if (G.fx) {
    G.fx.charge = G.fx.early = 0;
  }
  weapons.refused = -9;
  for (const k in MORE) {
    MORE[k].clear?.();
  }
  if (G.player) {
    G.player.zoom = 0;
  }
  view.reset();
  updateView(0, { reload: -1, spin: 0, firing: false, out: false, zoom: 0 });
}
export function update(_, dt) {
  const me = G.self(),
    I = G.input,
    ride = !!me && riding(me),
    play = G.canPlay() && !!me?.alive && !ride,
    raw = G.raw || dt;
  for (const p of G.players.values()) {
    const k = owners.get(p.id);
    if (!k || !G.mine(p)) {
      continue;
    }
    const on_ = k.want > G.time;
    k.cool -= dt;
    k.spin += ((on_ ? 1 : 0) - k.spin) * Math.min(1, dt * (on_ ? 9 : 2.5));
    for (const w in k.rel) {
      if (k.rel[w] > 0 && (k.rel[w] -= dt) <= 0) {
        p.ammo[w] = clipOf(p, w);
        if (p.id === G.me && w === p.w) {
          sound('loaded', p.p, { own: true, vol: 0.7, w });
        }
      }
    }
    if (k.rest && G.time - k.sent >= 0.11 && p.alive) {
      tell(k);
    }
    if (k.left > 0 && k.cool <= 0) {
      if (may(p) && k.last === p.w) {
        shoot(p, aimOf(p, V()));
      } else {
        k.left = 0;
      }
    }
    // let go, or held for too long
    const c = DEFS[p.w]?.charge;
    if (k.pull && (!c || k.want <= G.time || G.time - k.pull > c.full + (c.keep ?? 0.8))) {
      loose(p, k);
    }
    if (k.pull && p.id === G.me) {
      DEFS[p.w]?.aimTrace?.(p, k, dt);
    }
    if (k.back > 0 && (k.back -= dt) <= 0 && DEFS[p.w]?.power && !p.power) {
      setW(p, p.load.includes(k.prev) ? k.prev : p.load[0]);
    }
  }
  goBombs();
  for (let i = later.length; i--;) {
    if ((later[i].t -= dt) <= 0) {
      const q = later.splice(i, 1)[0],
        p = G.players.get(q.id);
      if (p?.alive && !riding(p)) {
        const was = dye(q.dye);
        q.f(p);
        dye(was);
      }
    }
  }
  if (me && DEFS[me.w]?.clip) {
    me.ammo[me.w] ??= clipOf(me);
  } // the HUD reads this
  let firing = false;
  // Q never stays silent
  if (I?.powerHit && me?.alive && G.canPlay() && !G.horror?.on && G.mode != 'duel' && (ride || !me.power)) {
    G.ui?.noPower?.(ride && me.power ? 'Get out to use it' : '');
  }
  if (play && I) {
    if (I.powerHit) {
      weapons.power(me);
    }
    if (I.reloadHit) {
      reload(me);
    }
    firing = !!I.fire;
    // a quick tap still gives a minigun time to spin up and spit a few
    if (DEFS[me.w]?.spin) {
      const k = state(me);
      if (firing && !me.firing) {
        k.tap = G.time + 0.2;
      }
      firing ||= k.tap > G.time;
    }
    // a dead trigger is heard and seen
    if (I.fireHit && (stuck(me) || me.jamT > G.time)) {
      weapons.refused = G.time;
      sound('empty', me.p, { own: true, w: me.w });
    }
    if (firing && dt > 0) {
      fire(me, aimOf(me, aim));
    } else if (state(me).pull) {
      loose(me, state(me));
    }
  }
  if (me && !ride) {
    me.firing = firing;
  }
  const k = me && owners.get(me.id),
    rel = me ? weapons.reloading(me) : -1;
  const want = play && I?.alt && !(me.giantT > G.time) && rel < 0 && !busyHands(me) && DEFS[me.w] ? 1 : 0;
  zoom += (want - zoom) * (1 - Math.exp(-18 * raw));
  if (zoom < 0.01) {
    zoom = 0;
  }
  if (G.player) {
    G.player.zoom = want;
  }
  G.fx?.scope?.(me?.w == 'sniper' ? clamp((zoom - 0.55) / 0.35, 0, 1) : 0);
  if (G.fx && me?.w == 'minigun' && k) {
    G.fx.spread = Math.max(G.fx.spread || 0, k.spin * 5 * tight(me));
  }
  // no scope, no aim: the crosshair shows how wide a sniper sends it
  if (G.fx && me?.w == 'sniper' && play && zoom < 0.5) {
    G.fx.spread = Math.max(G.fx.spread || 0, 20 * tight(me));
  }
  const charge = k?.pull && DEFS[me.w]?.charge ? clamp((G.time - k.pull) / DEFS[me.w].charge.full, 0, 1) : 0;
  if (G.fx) {
    if (charge >= 1 && G.fx.charge < 1) {
      G.audio?.play?.('tap', { own: true, vol: 1.2, pitch: 2.2 });
      G.fx.punch?.(0.15);
    }
    G.fx.charge = me?.alive && !ride ? charge : 0;
  }
  stepChill(dt);
  updateView(dt, {
    reload: rel,
    spin: k?.spin || 0,
    firing,
    fist: k?.fist && !k.fist.done,
    charge,
    out: (!!k?.out && me?.w == 'boomerang') || (!!DEFS[me?.w]?.power && !me.power),
    zoom,
  });
  stepShots(dt);
  for (const k in MORE) {
    MORE[k].tick?.(G, dt);
  }
}
