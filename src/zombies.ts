// Zombies, the front door: everybody holds out together against waves that get bigger. main.ts calls init(G) once, update()
// every frame and reset() when the screen is left; everybody else talks to G.zombies (shape: types/zombies.ts).
// This file owns start and end of a run (clear) and the order of things in a frame. The jobs are next door in zombies/:
//   state.ts the run (D), the constants      horde.ts the list of zombies and where they come out
//   damage.ts hits, statuses, killing        deaths.ts what a death pays and shows
//   downed.ts going down and getting up      lobs.ts goo and rocks in the air
//   director.ts breaks and waves (host)      sync.ts the state over the network and for late joiners
//   brain.ts walking and biting (host)       moves*.ts the special moves      bosses.ts
//   look*.ts drawing, hud.ts the screen      shop.ts, escape.ts, secret.ts, hardcore.ts, areas.ts, waves.ts
// Who decides: the host alone runs the zombies and says what counts. Every page keeps the whole state, so that anybody can
// go on as the host. A client says what it hit ('zhit') and the host takes it from there.
// Careful:
// - every thing kept between frames must be reset in clear() (or the clear() of its file), or it leaks into the next match.
// - whatever a late joiner or a new host must know has to be in snapshot() and restore() (sync.ts).
// - a new message needs its shape in net/schema.ts, and must check who sent it (fromHost).
// - a new kind: kinds.ts, a body in bodies/, and IDS order is what goes over the network (new ones at the end).
import { WEAPONS } from './core.ts';
import { KINDS } from './zombies/kinds.ts';
import * as brain from './zombies/brain.ts';
import * as look from './zombies/look.ts';
import * as hud from './zombies/hud.ts';
import * as bosses from './zombies/bosses.ts';
import * as shop from './zombies/shop.ts';
import * as hard from './zombies/hardcore.ts';
import * as secret from './zombies/secret.ts';
import * as escape from './zombies/escape.ts';
import * as moves from './zombies/moves.ts';
import * as waves from './zombies/waves.ts';
import * as areas from './zombies/areas.ts';
import {
  CROWD,
  D,
  FALLEN,
  G,
  METER,
  MOST,
  P,
  SEND,
  bind,
  byId,
  fresh,
  fromHost,
  isDown,
  list,
  num,
  on,
  people,
  rules,
  setD,
  st,
  standing,
  targets,
} from './zombies/state.ts';
import { alive, gate, gates, hold, make, refresh, remove, spot } from './zombies/horde.ts';
import { apply, hit, kill, onHit, pop, spent, status } from './zombies/damage.ts';
import { glide, onState, packed, restore, snapshot } from './zombies/sync.ts';
import { comeBack, fallen, onDown, onHurt, onSpawn, onUp, putBack, settle } from './zombies/downed.ts';
import { choose, lead, onBreak, onOver, onWave } from './zombies/director.ts';
import { onDie } from './zombies/deaths.ts';
import { fly, onSpit } from './zombies/lobs.ts';
export { STATUS } from './zombies/state.ts';

let sendT = 0;
// a found weapon never takes the place of the secret prize, nor of the only one that swings in Hardcore
function keeps(load, w) {
  if (!on() || load.length < 4) {
    return null;
  }
  const l = load.slice(0, 4),
    swings = (k) => hard.melee(k);
  const held = (k) => secret.boost(k) > 1 || (hard.on() && swings(k) && !swings(w) && l.filter(swings).length == 1);
  let i = 3;
  while (i > 0 && held(l[i])) {
    i--;
  }
  l[i] = w;
  return l;
}
// ---------- module ----------
function clear() {
  setD(G.mode == 'zombie' ? fresh() : null);
  list.length = targets.length = 0;
  byId.clear();
  brain.clear();
  moves.clear();
  areas.clear();
  shop.clear();
  hard.clear();
  secret.clear();
  escape.clear();
  bosses.clear();
  st.next = 1;
  sendT = 0;
  st.chain = 0;
  st.chainT = -9;
  for (const p of G.players.values()) {
    p.backAt = 0;
  }
  if (D) {
    refresh();
  }
}
/** Once at start: takes G and listens to its messages. */
export function init(g) {
  bind(g);
  G.zombies = {
    get on() {
      return on();
    },
    get s() {
      return D;
    },
    list,
    targets,
    get: (id) => byId.get(id),
    make: (kind, at) => make(st.next, kind, at),
    hit,
    status,
    snapshot,
    restore,
    clear,
    isDown,
    spent,
    say: hud.say,
    settle,
    putBack,
    shopPad: (i) => shop.pad(i),
    keeps: (load, w) => keeps(load, w),
    wants: (p) => escape.wants(p) || hard.wants(p) || shop.wants(p),
    escaped: (p) => !!p && escape.gone(p.id),
    get hardcore() {
      return hard.on();
    },
    dry: (p) => hard.dry(p),
    reserve: (p) => hard.reserve(p),
    get left() {
      return D ? D.todo + alive() : 0;
    },
  };
  brain.init(G, {
    list,
    standing,
    gate,
    spot,
    pop,
    hit,
    hold,
    shut: areas.shut,
    lure: shop.lure,
    ride: escape.target,
    bump: escape.bite,
    // nothing more is coming and only a few are left: they stop dawdling
    rush: () => D.phase == 'wave' && !D.todo && alive() <= 3,
  });
  look.init(G);
  moves.init(G, {
    standing,
    hold,
    kill,
    alive,
    apply,
    room: () => CROWD - 4 - alive(),
    make: (kind, at) => make(st.next, kind, at),
    data: (from) => (on() && fromHost(from) ? D : null),
  });
  hud.init(G);
  areas.init(G);
  waves.init(G);
  const api = {
    on,
    rules,
    fromHost,
    standing,
    people,
    hold,
    status,
    hit,
    alive,
    list,
    D: () => D,
    make: (kind, at) => make(st.next, kind, at),
  };
  shop.init(G, api);
  hard.init(G, api);
  secret.init(G, api);
  escape.init(G, {
    ...api,
    // the engine starts: a break is over at once
    rush: () => {
      if (D.phase == 'break') {
        G.send('zwave', { n: D.wave });
      }
    },
    boss: () => {
      const g = gate();
      make(st.next, bosses.pickFor(Math.max(5, D.wave)), spot(g), g.yaw);
      refresh();
    },
    // one more for the jobs of the way out: on the spot, or out of the way in nearest to it
    summon: (kind, at) => {
      if (!kind && alive() >= MOST + 6) {
        return null;
      }
      const g = kind ? null : areas.from(gates()).reduce((a, b) => (b.p.distanceTo(at) < a.p.distanceTo(at) ? b : a));
      const z = make(st.next, kind || choose(g), g ? spot(g) : at, g?.yaw || 0);
      refresh();
      return z;
    },
    // the blast behind the ride takes everything but the bosses with it
    blast: () => {
      for (const z of list) {
        if (z.alive && !KINDS[z.k].boss) {
          z.burst = true;
          z.by = z.w = null;
          kill(z);
        }
      }
      D.todo = 0;
    },
  });
  bosses.init(G, api);
  for (const [t, f] of Object.entries({
    zbreak: onBreak,
    zwave: onWave,
    zover: onOver,
    zdown: onDown,
    zup: onUp,
    zdie: onDie,
    zhit: onHit,
    zs: onState,
    zspit: onSpit,
    hurt: onHurt,
    zbite: brain.onBite,
  })) {
    G.on(t, f);
  }
  // damage fills the banana meter too, or a boss gives nothing
  G.on('zhurt', (d) => {
    const p = d.by != null && P(d.by),
      z = byId.get(d.id);
    if (p && z && !WEAPONS[d.w]?.power) {
      G.rules.meter?.(p, Math.min(num(d.dmg), z.maxHp) * METER);
    }
  });
  for (const t of ['join', 'gone']) {
    G.on(t, () => {
      if (D) {
        refresh();
      }
    });
  }
  G.on('spawn', onSpawn);
  G.on('renamed', ({ from, to }) => {
    if (!D) {
      return;
    }
    for (const k of ['down', 'lift', 'splats']) {
      if (from in D[k]) {
        D[k][to] = D[k][from];
        delete D[k][from];
      }
    }
    shop.rename(from, to);
    hard.rename(from, to);
    escape.rename(from, to);
    if (D.used && from in D.used) {
      D.used[to] = D.used[from];
      delete D.used[from];
    }
    for (const z of list) {
      if (z.by === from) {
        z.by = to;
      }
      if (z.burnBy === from) {
        z.burnBy = to;
      }
    }
  });
}
/** The screen is left: hides what is on it. */
export function reset() {
  look.clear();
  hud.reset();
  areas.reset();
  shop.reset();
  hard.reset();
  secret.reset();
  escape.reset();
  bosses.reset();
}
/** Every frame. */
export function update(g, dt) {
  // the walls of the areas go again for every other kind of game on the same map
  if (G.mode != 'zombie') {
    G.world?.map?.areas?.openAll?.();
  }
  if (!on()) {
    return;
  }
  areas.sync(D);
  if (G.phase == 'play' && dt > 0) {
    fallen(dt);
    comeBack();
    fly();
    moves.update(dt);
    for (let i = list.length; i--;) {
      if (!list[i].alive && G.time - list[i].actT > FALLEN) {
        remove(i);
      }
    }
    if (G.isHost) {
      if (rules()) {
        lead(G.raw || dt);
      }
      if (D.phase != 'over') {
        brain.update(dt);
      }
      if (G.online && (sendT -= G.raw || dt) <= 0) {
        sendT = SEND;
        G.net.broadcast('zs', { t: D.todo, l: packed() });
      }
    } else {
      for (const z of list) {
        glide(z, dt);
      }
    }
    refresh();
  }
  look.update(dt);
  moves.look();
  hud.update();
  areas.update();
  shop.update(G.phase == 'play' ? dt : 0);
  hard.update(G.phase == 'play' ? dt : 0);
  secret.update();
  escape.update(G.phase == 'play' ? dt : 0);
  bosses.update();
}
