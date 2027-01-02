// The front door of the weapons: its start, the reset between matches and the frame step. The rest is in weapons/.
//   defs.ts      the numbers of every weapon          trigger.ts   holding the trigger, reload, shots from others
//   pulls.ts     what one shot of each weapon does    aiming.ts    what those pulls are built from
//   hitscan.ts   bullets                              arsenal.ts   G.weapons, for the rest of the game
//   state.ts     per shooter state                    feedback.ts  hit marks and damage numbers
//   shots/       things that fly                      combat.ts    damage, explosions, status effects
//   view/        the gun in my hands                  util.ts      hit tests and small effects
// main.ts calls init once, reset for every new match, update every frame.
// Careful: anything a weapon keeps per player or per match has to be dropped in reset() here, in the 'gone' and 'spawn'
// handlers below and in G.weapons.clear (arsenal.ts). A change of my id ('renamed') has to move it over.
import { downed } from './status/traits.ts';
import { kit } from './guns/kit.ts';
import { bullet, spill, scatter, hitLook, wallLook, bag } from './weapons/hitscan.ts';
import { toss, kickBack, aimOf, after, rounds, swing, plain } from './weapons/aiming.ts';
import { state, tight, later, sight, may, stuck, aim, busyHands } from './weapons/state.ts';
import { meshesOf, dye } from './skins/ammo.ts';
import { skinOf, G, vec, V, clamp } from './core.ts';
import { weapons, setW } from './weapons/arsenal.ts';
import { initView, view, updateView } from './weapons/view.ts';
import { remoteShot, tell, shoot, loose, reload, fire } from './weapons/trigger.ts';
import { onBlast, dropOwner, owners, drop, live, clearShots, stepShots } from './weapons/shots.ts';
import { onBoom, onHit, onStatus, forget, forgetAll, goBombs, stepChill, renamed } from './weapons/combat.ts';
import { reown } from './weapons/late.ts';
import { feedback } from './weapons/feedback.ts';
import { DEFS } from './weapons/defs.ts';
import { MORE } from './guns/index.ts';
import { clear as clearUps, clipOf } from './upgrades.ts';
import { riding, sound, lands } from './weapons/util.ts';
export { DEFS } from './weapons/defs.ts';
export { later, state, tight } from './weapons/state.ts';
export { hitLook, wallLook, bullet, spill, scatter } from './weapons/hitscan.ts';
export { toss, kickBack, aimOf, after, rounds, swing, plain } from './weapons/aiming.ts';

Object.assign(kit, {
  lands,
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
      for (let i = s.hit?.length; i--;) {
        if (s.hit[i] === d.from) {
          s.hit[i] = d.to;
        }
      }
    }
    // and what still has to happen, or a second slice or a late swing is lost
    for (const q of later) {
      if (q.id === d.from) {
        q.id = d.to;
      }
    }
    renamed(d.from, d.to);
  });
  G.on('host', reown);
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
  sight.zoom = 0;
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
    play = G.canPlay() && !!me?.alive && !ride && !downed(me),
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
  if (I?.powerHit && me?.alive && !downed(me) && G.canPlay() && !G.horror?.on && G.mode != 'duel' && (ride || !me.power)) {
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
  sight.zoom += (want - sight.zoom) * (1 - Math.exp(-18 * raw));
  if (sight.zoom < 0.01) {
    sight.zoom = 0;
  }
  if (G.player) {
    G.player.zoom = want;
  }
  G.fx?.scope?.(me?.w == 'sniper' ? clamp((sight.zoom - 0.55) / 0.35, 0, 1) : 0);
  if (G.fx && me?.w == 'minigun' && k) {
    G.fx.spread = Math.max(G.fx.spread || 0, k.spin * 5 * tight(me));
  }
  // no scope, no aim: the crosshair shows how wide a sniper sends it
  if (G.fx && me?.w == 'sniper' && play && sight.zoom < 0.5) {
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
    zoom: sight.zoom,
  });
  stepShots(dt);
  for (const k in MORE) {
    MORE[k].tick?.(G, dt);
  }
}
