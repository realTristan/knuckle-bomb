// Buying. buy() is what a click, a pad or a bot does; the host checks everything again (serve) and sends 'zbought', which
// every page books and carries out (onBought). The rules of each good are in useful, price and onBought.
// Careful: a new good needs: ITEMS, useful, refusal, onBought, its picture (machine.ts good) and bots (wish).
import { pick, WEAPONS, V } from '../../core.ts';
import { specials } from '../../guns/index.ts';
import * as hard from '../hardcore.ts';
import { G, ITEMS, KIT, MEDKIT, REACH, SAUCE, SHIELD, SHIELD_FOR, TRAPS, W, api, st } from './state.ts';
import { open, say, spit, ui } from './panel.ts';

// ---------- books ----------
/** Bananas a player can spend in this run. */
export const purse = (id) => Math.max(0, Math.floor(G.players.get(id)?.score || 0) - (st.S.spent[id] || 0));
/** How many of good i are owned (team goods by the team). */
export const count = (id, i) => (ITEMS[i].team ? st.S.team[i] : st.S.own[id]?.[i] || 0);
/** Price grows by half with each one owned. */
export const price = (id, i) => Math.round(ITEMS[i].c * (1 + 0.5 * count(id, i)));
/** How many blocks of the map are gone. */
export const broken = () =>
  (W().map?.builds || []).reduce((s, q) => s + (q.hard || q.wait == Infinity ? 0 : q.lost + q.burnt), 0);
const freeSlot = () => st.slots.findIndex((_, i) => !st.S.traps.some((t) => t.s == i));
// the shop never shuts while a run goes on. Bots shop, and the arrow points at it, between the waves only
export const trading = () => ['break', 'wave'].includes(api.D().phase) && G.phase == 'play';
/** A break, when bots shop and arrows show. */
export const lull = () => api.D().phase == 'break' && G.phase == 'play';
// can this be bought at all just now
export function useful(p, i) {
  if (i == 0) {
    return hard.on() ? p.bot || !G.mine(p) || hard.room(p) : st.S.big[p.id] !== api.D().wave;
  }
  if (i == 2) {
    return !(p.up?.shield > G.time && p.soak > SHIELD * 0.7);
  }
  if (i == 3) {
    return broken() > 0;
  }
  if (i == MEDKIT) {
    return p.hp < p.maxHp - 5;
  }
  if (i == KIT) {
    return !st.S.kit[p.id];
  }
  if (ITEMS[i].max) {
    return count(p.id, i) < ITEMS[i].max;
  }
  return !TRAPS.includes(i) || freeSlot() >= 0;
}
// how much harder this one hits, and whether a spare life is about to stand them up
export const sauce = (id) => 1 + 0.2 * (st.S.own[id]?.[SAUCE] || 0);
/** Down but holding a spare life. */
export const saved = (id) => !!st.S.kit[id] && id in (api.D()?.down || {});
/** Close enough to the machine. */
export const near = (p) =>
  st.at && Math.hypot(p.p.x - st.at.x, p.p.z - st.at.z) < REACH && Math.abs(p.p.y - st.at.y) < 2.5;
// ---------- buying ----------
// why it cannot be had, in a few words
export function refusal(p, i) {
  if (!useful(p, i)) {
    if (i == 0) {
      return hard.on() ? 'Full' : 'Got it';
    }
    return { 2: 'Full', 3: 'All good', [MEDKIT]: 'Full', [KIT]: 'Got one' }[i] || (ITEMS[i].max ? 'Maxed' : 'No room');
  }
  return purse(p.id) < price(p.id, i) ? 'Too poor' : null;
}
/** Wants good i for player p: ask the host, or say why not. */
export function buy(p, i) {
  if (!p || !ITEMS[i]) {
    return;
  }
  const no = p.id === G.me && trading() && refusal(p, i);
  if (no) {
    return deny(i, no);
  }
  if (G.isHost) {
    return serve(p, i);
  }
  G.net?.broadcast('zbuy', { id: p.id, i });
}
function deny(i, why) {
  G.audio?.ui?.('error');
  if (!open || !ui) {
    return G.ui?.toast?.(why, '#ff8fb8');
  }
  say(why == 'Too poor' ? `Broke! ${price(G.me, i) - purse(G.me)} more` : why);
  jolt(ui.tiles[i], 'zs-nope');
}
// starts a CSS animation again
export function jolt(e, c) {
  if (!e) {
    return;
  }
  e.classList.remove(c);
  void e.offsetWidth;
  e.classList.add(c);
}
/** Host: checks and books a purchase. */
export function serve(p, i) {
  if (
    !api.rules() ||
    !trading() ||
    !st.at ||
    !api.standing(p) ||
    (!p.bot && Math.hypot(p.p.x - st.at.x, p.p.z - st.at.z) > REACH + 2) ||
    !useful(p, i)
  ) {
    return;
  }
  const cost = price(p.id, i);
  if (purse(p.id) < cost) {
    return;
  }
  const m: { id: string; i: number; t: number; c: number; k?: string; s?: number } = {
    id: p.id,
    i,
    t: (st.S.spent[p.id] || 0) + cost,
    c: Math.min(999, count(p.id, i) + 1),
  };
  if (i == 1) {
    const l = specials();
    m.k = pick(l.filter((k) => !p.load.includes(k))) || pick(l);
    if (!m.k) {
      return;
    }
  }
  if (i == 3) {
    for (const q of W().map.builds) {
      if (!q.hard && q.wait != Infinity && q.lost + q.burnt > 0) {
        G.send('rebuild', { b: q.i });
      }
    }
  }
  if (TRAPS.includes(i)) {
    m.s = freeSlot();
  }
  G.send('zbought', m);
}
/** Host: a guest asks. */
export function onBuy(d, from) {
  const p = G.players.get(d.id);
  if (api.on() && from !== G.me && p && p.owner === from) {
    serve(p, d.i);
  }
}
/** Every page: book it and carry it out. */
export function onBought(d, from) {
  const p = G.players.get(d.id);
  if (!api.on() || !api.fromHost(from) || !p || !ITEMS[d.i]) {
    return;
  }
  st.S.spent[p.id] = d.t;
  if (ITEMS[d.i].team) {
    st.S.team[d.i] = d.c;
  } else {
    (st.S.own[p.id] ||= ITEMS.map(() => 0))[d.i] = d.c;
  }
  st.S.done[p.id] = api.D().wave;
  if (d.i == 0 && hard.on()) {
    if (G.mine(p)) {
      hard.fill(p, 1);
    }
  } else if (d.i == 0) {
    st.S.big[p.id] = api.D().wave;
  } else if (d.i == 1 && Object.hasOwn(WEAPONS, d.k)) {
    G.assets?.want?.(d.k);
    if (G.mine(p)) {
      G.weapons?.give?.(p, d.k);
    }
  } else if (d.i == 2) {
    (p.up ||= {}).shield = G.time + SHIELD_FOR;
    p.soak = SHIELD;
  } else if (d.i == MEDKIT) {
    if (G.mine(p)) {
      p.hp = p.maxHp;
    }
    G.fx?.confetti?.(V(p.p.x, p.p.y + 2, p.p.z), 20);
  } else if (d.i == KIT) {
    st.S.kit[p.id] = true;
  } else if (TRAPS.includes(d.i) && Number.isInteger(d.s)) {
    st.S.traps = st.S.traps.filter((t) => t.s != d.s);
    // bought while a wave runs: the rest of that one comes on top. A decoy waits until it has had its dance
    st.S.traps.push({
      k: TRAPS.indexOf(d.i),
      s: d.s,
      until: api.D().wave + (ITEMS[d.i].life || 99) - (api.D().phase == 'wave' ? 0 : 1),
      by: p.id,
      at: G.time,
    });
    const q = st.slots[d.s];
    if (q) {
      G.fx?.ring?.(V(q.x, q.y + 0.2, q.z), 4, 0.4, '#ffcb1f', 1);
      G.fx?.confetti?.(V(q.x, q.y + 1, q.z), 20);
    }
  }
  st.boughtT = G.time;
  const mine = d.id === G.me;
  if (st.at) {
    G.audio?.play?.('zombie_buy', mine ? { own: true } : { p: st.at });
  }
  if (!mine) {
    return;
  }
  G.audio?.play?.('coin', { own: true });
  const name = d.i == 1 ? WEAPONS[d.k]?.n || 'Weapon' : ITEMS[d.i].n;
  if (open && ui) {
    spit(d.i, name, d.k);
  } else {
    G.ui?.toast?.(name, '#ffcb1f');
  }
}
/** Traps that are used up go. */
export function onBreak(wave) {
  st.S.traps = st.S.traps.filter((t) => t.until >= wave);
}
