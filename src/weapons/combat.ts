// Damage, explosions and status effects: the one place weapon harm goes through (hurt, then G.rules.hit), so boosts and
// status bonuses are the same for every weapon. Called by the triggers, the flying things, chaos and the packs (kit).
// Runs where the shooter is simulated: call hurt and explode only for mine. onHit, onStatus and the looks of 'boom' run
// on every screen. Owns LAST (per player: when hit, chill and freeze counters) and the queued overdrive bombs.
// Careful: LAST is emptied between matches (forgetAll) and for who leaves or respawns (forget).
import { G, V, arr, rr, clamp, skinOf, big } from '../core.ts';
import { MORE } from '../guns/index.ts';
import { hitOf, knockOf, splashOf, spark as sparkUp, HURT } from '../upgrades.ts';
import { kit } from '../guns/kit.ts';
import { dye, ammoOf } from '../skins/ammo.ts';
import { on, friend, riding, gap, centre, newSeed, puff, cube, spark, burst, sound } from './util.ts';

const d1 = V(),
  d2 = V(),
  d3 = V();

// push a player I simulate
export function shove(p, v) {
  if (!G.mine(p) || !p.alive) {
    return;
  }
  if (big(p)) {
    v = v.clone().multiplyScalar(0.25);
  }
  if (p.id === G.me && G.player?.knock) {
    G.player.knock(v);
  } else {
    p.v.add(v);
  }
}

// The one place weapon damage goes through. Only called by the client that owns the shooter.
export function hurt(pl, dmg, by, w, dir, o: { head?: boolean; knock?: number } = {}) {
  if (!pl.alive || dmg <= 0 || riding(pl)) {
    return;
  }
  const self = pl.id === by;
  const boost = self ? 1 : hitOf(by, w),
    hot = !self && sparkUp(by, w);
  dmg *= boost;
  if (self) {
    dmg *= 0.4;
  } else if (on(pl, 'ice') && w != 'freeze' && w != 'flame') {
    dmg *= 1.5;
  } else if (on(pl, 'bubble')) {
    dmg += w == 'minigun' || w == 'flame' || w == 'bees' || MORE[w]?.quick ? 12 : 35;
  } else if (on(pl, 'shrink')) {
    dmg *= 1.4;
  } // small and quick, and it breaks easily
  plainly(() =>
    G.rules?.hit?.(pl, dmg, {
      by,
      w,
      head: !!o.head && !self,
      dir: d3.copy(dir).clone(),
      knock: (o.knock || 0) * (self ? 1 : knockOf(by, w)),
    }),
  );
  // overdrive goes off where the shot landed, once the shot is done
  if (hot) {
    bombs.push({ p: centre(pl, V()), w, t: G.time });
  }
}
const bombs = [];
export function goBombs() {
  for (const b of bombs.splice(0)) {
    if (Math.abs(G.time - b.t) < 1) {
      explode(b.p, HURT.r, HURT.base, G.me, b.w, { knock: 0.5, safe: true });
    }
  }
}
export const hurtVehicle = (v, dmg, by, w) => plainly(() => G.vehicles?.hurt?.(v, dmg, { by, w }));
// what others do when they are hit, splat or break is not in the colours of the gun
export function plainly(f) {
  const was = dye(0);
  try {
    return f();
  } finally {
    dye(was);
  }
}

// The one true explosion. Call it only on the client that owns the cause. by = player id or null, direct = id of who it hit head on
export function explode(
  p,
  r = 3.5,
  dmg = 90,
  by = null,
  w = 'rpg',
  o: { safe?: boolean; direct?: string; knock?: number; spare?: any } = {},
) {
  if (by && by.id) {
    by = by.id;
  }
  const c = p.clone();
  if (dmg > 0 && sparkUp(by, w, true)) {
    r *= 1.35;
    dmg *= 1.35;
  } else if (dmg > 0) {
    r *= splashOf(by, w);
  }
  if (dmg > 0) {
    for (const pl of G.targets()) {
      if (!pl.alive || (o.safe && pl.id === by)) {
        continue;
      }
      const g = pl.id === o.direct ? 0 : gap(c, pl);
      if (g > r) {
        continue;
      }
      const k = 1 - (g / r) * 0.65;
      centre(pl, d1).sub(c);
      if (pl.id === by) {
        d1.y += 0.5;
        d1.normalize();
      } else {
        d1.normalize();
        d1.y = Math.max(d1.y, 0) + 0.45;
        d1.normalize();
      }
      hurt(pl, dmg * k, by, w, d1, { knock: (pl.id === by ? 21 : 13) * (o.knock ?? 1) * (0.45 + 0.55 * k) });
    }
  }
  if (dmg > 0) {
    for (const v of G.vehicles?.list || []) {
      if (!v.p || v.hp <= 0 || v === o.spare) {
        continue;
      }
      const g = Math.max(0, d2.copy(v.p).sub(c).length() - (v.r || 1.4));
      if (g < r) {
        hurtVehicle(v, dmg * (1 - (g / r) * 0.65), by, w);
      }
    }
  }
  plainly(() => G.send('boom', { p: arr(c), r: +r.toFixed(2), w, by, s: newSeed() }));
}

// ---- what an explosion looks like, per weapon
const finale = {
  piano: pianoCrash,
  disco: discoPop,
  suck() {},
  // a zombie broke something, no bang
  zsmash(p) {
    G.fx?.crumbs?.(p, 1.5);
  },
  nuke(p, d) {
    G.fx?.explode?.(p, Math.max(10, d.r), { nuke: 1 });
  },
  blackhole(p, d) {
    G.fx?.explode?.(p, d.r, { c: '#a35cff', c2: '#2a1250' });
    G.fx?.ring?.(p, d.r * 2, 0.4, '#4be1ff', 0);
    G.fx?.ring?.(p, d.r * 2.8, 0.7, '#a35cff');
    burst(cube, p, 40, 17, 15, (i) => ({
      c: ['#a35cff', '#4be1ff', '#2a1250', '#d9b3ff'][i % 4],
      s: rr(0.18, 0.5),
      life: rr(0.8, 1.6),
    }));
    burst(spark, p, 30, 26, 22, (i) => ({ c: i % 2 ? '#d9b3ff' : '#fff', s: rr(1, 2), line: 1.6, life: rr(0.3, 0.6) }));
  },
  jam(p, d) {
    G.fx?.explode?.(p, d.r, { c: '#ff6a9c', c2: '#8b1239' });
    G.fx?.splat?.(p, '#d3134f', d.r * 1.5);
    burst(cube, p, 14, 8, 11, (i) => ({ c: i % 3 ? '#d3134f' : '#ff6a9c', s: rr(0.1, 0.28), life: rr(0.7, 1.4) }));
  },
};
export function onBoom(p, d) {
  const near = 1 - clamp(G.cam.position.distanceTo(p) / (18 + d.r * 5), 0, 1),
    f = MORE[d.w]?.bang || finale[d.w];
  const by = G.players.get(d.by),
    was = dye(by && d.w != 'suck' ? ammoOf(skinOf(by.look, d.w), d.w) : 0);
  if (f) {
    f(p, d, near);
  } else {
    G.fx?.explode?.(p, d.r);
  }
  G.fx?.blast?.(p, d.r);
  dye(was);
  sound(d.w + '_boom', p); // what this weapon adds to the bang
  const n = G.world?.blast?.(p, d.r * 0.82, d.s);
  if (n && d.by) {
    G.rules?.smashed?.(d.by, n);
  }
}
// it goes off: keys and strings everywhere
function pianoCrash(p, d, near) {
  G.fx?.explode?.(p, d.r);
  G.fx?.shake?.(0.5 * near);
  G.fx?.punch?.(near);
  if (near > 0.3) {
    G.hitstop(0.09);
  }
  d1.copy(p).y += 0.15;
  G.fx?.ring?.(d1, d.r * 2, 0.55, '#fff', 1);
  burst(cube, d1, 46, 15, 18, (i) => ({
    s: i % 3 ? rr(0.14, 0.3) : rr(0.25, 0.6),
    c: ['#fff9ee', '#15101f', '#33244e'][i % 3],
    life: rr(1.2, 2.2),
    b: 0.45,
  }));
  burst(spark, d1, 26, 18, 20, (i) => ({
    c: i % 2 ? '#ffcb1f' : '#fff9ee',
    s: rr(1.4, 2.6),
    line: 2.2,
    life: rr(0.4, 0.9),
    g: 16,
  }));
}
const PARTY = ['#ee2f78', '#ffcb1f', '#4be1ff', '#35c46a', '#7c3df0'];
function discoPop(p, d, near) {
  sound('pop', p);
  G.fx?.shake?.(0.35 * near);
  for (let i = 0; i < 3; i++) {
    d1.copy(p).y += 0.1;
    G.fx?.ring?.(d1, d.r * (0.5 + i * 0.25), 0.3 + i * 0.12, PARTY[i], i != 1);
  }
  for (let i = 0; i < 16; i++) {
    d1.set(rr(-1, 1), rr(-0.2, 1), rr(-1, 1)).normalize();
    puff(p, {
      v: d2.copy(d1).multiplyScalar(rr(5, 13)),
      drag: 5,
      s: rr(0.35, 0.8),
      c: PARTY[i % 5],
      c2: '#3a2778',
      life: rr(0.4, 0.8),
    });
    spark(p, { v: d2.copy(d1).multiplyScalar(rr(12, 26)), line: 1.2, c: PARTY[(i + 2) % 5], life: rr(0.2, 0.45) });
  }
  burst(cube, p, 26, 8, 12, (i) => ({ c: PARTY[i % 5], s: rr(0.08, 0.18), life: rr(1, 2), g: 12 }));
}

// ---- extra effects of a hit. The target's owner works them out from the weapon, rules keeps the timers
const LAST = new Map(); // player id -> notes about that player
const info = (p) => {
  let i = LAST.get(p.id);
  if (!i) {
    LAST.set(p.id, (i = { chill: 0, chillT: -9, iceDmg: 0, bubT: -9 }));
  }
  return i;
};
export const forget = (id) => LAST.delete(id);
// between matches. Careful: a queued overdrive blast once went off after a quick restart
export const forgetAll = () => {
  LAST.clear();
  bombs.length = 0;
};
// a match turns into a room: what I know about a player moves to his new id
export const renamed = (from, to) => {
  const i = LAST.get(from);
  if (i) {
    LAST.delete(from);
    LAST.set(to, i);
  }
};
export const give = (p, k, t, by) => G.rules?.status?.(p, k, t, by);
const end = (p, k) => {
  if (!on(p, k)) {
    return;
  }
  if (p.zombie) {
    delete p.st[k];
  } else {
    G.send('status', { id: p.id, k, t: 0 });
  }
};
export function onHit(d, from) {
  const p = G.players.get(d.to);
  if (!p || !G.mine(p) || !p.alive || !(d.dmg > 0)) {
    return;
  }
  const by = G.players.get(d.by);
  if (from !== G.me && by?.owner !== from) {
    return;
  }
  if (by && friend(d.by, p)) {
    return;
  } // no freezing, slowing or painting your own side
  effects(p, d, by);
}
// also for zombies, which the host runs
export function effects(p, d, by) {
  const i = info(p),
    self = d.by === d.to,
    w = d.w;
  if (on(p, 'bubble') && !self && w != 'flame' && G.time - i.bubT > 0.2) {
    end(p, 'bubble');
  } else if (w == 'bubble' && !self) {
    give(p, 'bubble', 2.4, by);
  }
  if (on(p, 'ice')) {
    if (w != 'freeze' && w != 'flame' && (i.iceDmg += d.dmg) >= 40) {
      end(p, 'ice');
    }
  } else if (w == 'freeze' && !self) {
    i.chill = G.time - i.chillT < 2.2 ? i.chill + 1 : 1;
    i.chillT = G.time;
    if (i.chill >= 3) {
      i.chill = 0;
      give(p, 'ice', 1.8, by);
    }
  }
  if (w == 'flame' && by && d.dmg != 4) {
    p.burnW = w;
    give(p, 'burn', 2.1, by);
  } // 4 is the burn tick itself
  if (w == 'toaster' && d.dmg > 4) {
    p.burnW = w;
    give(p, 'burn', 1.1, by);
  }
  if (w == 'disco') {
    give(p, 'dance', 2.5, by);
  }
  MORE[w]?.onHit?.(p, d, by);
}
// popping and shattering looks. Runs before rules clears the timer
export function onStatus(d) {
  const p = G.players.get(d.id);
  if (!p) {
    return;
  }
  const i = info(p);
  centre(p, d1);
  if (d.t > 0) {
    if (d.k == 'ice') {
      i.iceDmg = 0;
      sound('ice', d1);
    }
    if (d.k == 'bubble') {
      i.bubT = G.time;
      sound('bubble', d1);
    }
  } else if (d.k == 'ice') {
    sound('ice', d1, { pitch: 1.4 });
    G.fx?.ice?.(d1, 1.4);
    G.fx?.pop?.('Shatter', d1, 32, '#8feaff', true);
  } else if (d.k == 'bubble') {
    sound('pop', d1);
    G.fx?.bubblepop?.(d1, 1.8);
    G.fx?.pop?.('Pop', d1, 34, '#ff9cf0', true);
  }
}
// brain freeze makes legs heavy for a moment
export const chilled = (p) => {
  const i = LAST.get(p.id);
  return !!i && G.time - i.chillT <= 1.3;
};
export function stepChill(dt) {
  if (!dt || !LAST.size) {
    return;
  }
  for (const p of G.players.values()) {
    const i = LAST.get(p.id);
    if (!i || !p.alive || !G.mine(p) || G.time - i.chillT > 1.3) {
      continue;
    }
    const k = Math.exp(-3 * dt);
    p.v.x *= k;
    p.v.z *= k;
  }
}
// heavy legs for s seconds, for a player I simulate
export const slow = (p, s = 1.3) => {
  info(p).chillT = G.time - 1.3 + s;
};
Object.assign(kit, { hurt, hurtVehicle, explode, shove, slow, status: give });
