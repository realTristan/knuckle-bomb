// init (once): G.vehicles (VehiclesApi in types/body.ts) and the listeners.
// reset (every match): removes all, then places one per spot of the map named buggy, tank, chopper, boat...
import type { Game } from '../types/game.ts';
import type { VehiclesApi } from '../types/body.ts';
import { G, arr } from '../core.ts';
import { build, clear, drop, place } from './build.ts';
import { list, of, simulates, S, say, orders, shells, cam } from './state.ts';
import { noRides } from './rounds.ts';
import { KINDS, FLAT, SPOTS } from './kinds.ts';
import { hurt } from './damage.ts';
import { drive } from './frame.ts';
import { snapshot, restore, onVeh } from './messages.ts';
import { why, label, freeNear, ask, leave, shore, unseat } from './riding.ts';
import { afloat } from './boat.ts';

/** Once at start: G.vehicles and the listeners. */
export function init(_g: Game) {
  const api: VehiclesApi = {
    // ghost: a machine of that kind to look at, no more, for the play of the match
    ghost: (kind) => build(kind),
    list,
    KINDS,
    of,
    hurt,
    drive,
    simulates,
    snapshot,
    restore,
    why,
    label,
    reach: (p) => freeNear(p),
    enter: (p, call) => ask(p, call),
    exit: (p) => leave(p),
    shore: (v) => !!S.W.map?.deep || !!shore(v), // from a boat on deep water one simply jumps in
    armor: (id) => {
      const v = of(id);
      return v ? KINDS[v.kind].armor : 1;
    },
    // take the parked ones of the map away, on this page: all below a number, or where at(p) says so
    clear: (a) => {
      if (typeof a === 'function') {
        return clear(a);
      }
      for (let i = list.length; i--;) {
        if (list[i].i < a) {
          drop(list[i]);
        }
      }
    },
    // host: put a new one somewhere. Gives back its index
    // by: who called it down, and may be pulled in from a little way off
    spawn(kind, p, yaw = 0, by = null) {
      if (!KINDS[kind] || !G.isHost || list.length > 11) {
        return -1;
      }
      const old = list.filter((v) => v.K.once && !v.dead);
      // making room takes an empty one, quietly. One that is being driven stays
      const spare = KINDS[kind].once && old.length > 2 && old.find((v) => !v.driver);
      if (spare) {
        say('die', spare, { by: null, p: arr(spare.p), soft: 1 });
      }
      const i = list.length ? Math.max(...list.map((v) => v.i)) + 1 : 0;
      G.send('veh', { i, k: kind, p: arr(p), yaw, by });
      return i;
    },
  };
  G.vehicles = api;
  G.on('veh', onVeh);
  G.on('die', (d) => unseat(d.id));
  G.on('renamed', (d) => {
    const v = of(d.from);
    if (v) {
      v.driver = d.to;
    }
  });
  G.on('gone', (d) => {
    orders.delete(d.id);
    unseat(d.id);
  });
}

/** Every match start: remove old vehicles and place the ones of the map. */
export function reset(g, md) {
  S.mode = md;
  while (list.length) {
    drop(list[0]);
  }
  for (const s of shells) {
    s.g.visible = s.on = false;
  }
  orders.clear();
  cam.on = false;
  S.W = G.world?.ground ? G.world : FLAT; // what a variant laid last time is gone
  if (S.mode == 'menu' || S.mode == 'duel' || noRides() || S.mode == 'horror') {
    return;
  }
  // the map marks them as buggy, buggy2, tank, chopper...
  let named: [string, any][] = Object.entries<any>(G.world?.spots || {}).filter(
    ([n, p]) => p?.isVector3 && KINDS[n.replace(/\d+$/, '')],
  );
  if (!named.length && !G.world?.map) {
    named = Object.entries(SPOTS);
  }
  named.forEach(([n, at], i) => {
    const p = at.clone();
    p.y = n.startsWith('boat') ? afloat() : S.W.ground(p.x, p.z, p.y + 1);
    place(i, n.replace(/\d+$/, ''), p, at.yaw || 0);
  });
}
