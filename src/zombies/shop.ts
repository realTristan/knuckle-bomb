// The shop of a run, front door: a hungry vending machine that opens between waves, and the traps it sells. The purse is
// what this run earned minus what it spent here; saved bananas are never touched. A client asks ('zbuy'), the host says
// what was bought ('zbought'), and everybody keeps the same books, so anybody can go on as the host.
// zombies.ts calls init, update, onBreak, clear, reset, snapshot, restore and rename, and uses purse, sauce, saved, lure,
// wants, pad and way. escape and secret use place, spotOf, spot and taken. The jobs are in shop/:
//   state.ts goods and books    places.ts where it stands    books.ts buying and its rules
//   bots.ts computer shoppers   traps.ts traps out there     machine.ts the machine and pictures of the goods
//   panel.ts the shop window    hands.ts keys, pad, clicks
// Careful: the place of a good in ITEMS goes into messages and snapshots, so new goods go at the end. The machine adds a
// post to the map that unbuild() must take out.
import * as THREE from 'three';
import { arr, V, clamp } from '../core.ts';
import { mats } from '../world/build.ts';
import { A, G, ITEMS, W, api, bind, fresh, st } from './shop/state.ts';
import { places } from './shop/places.ts';
import { animate, makeMachine } from './shop/machine.ts';
import { built, drop, runTraps, syncTraps } from './shop/traps.ts';
import { bots } from './shop/bots.ts';
import { hands, hint, onClick, onKey } from './shop/hands.ts';
import { draw, open, show, ui } from './shop/panel.ts';
import { lull, near, onBought, onBuy, purse } from './shop/books.ts';
export { place, spotOf, spot, taken } from './shop/places.ts';
export { purse, sauce, saved, buy, onBreak } from './shop/books.ts';
export { wants } from './shop/bots.ts';
export { lure } from './shop/traps.ts';
export { pad } from './shop/hands.ts';

export let group = null;
let botT = 0;
// ---------- every frame ----------
/** Every frame. */
export function update(dt) {
  const m = W()?.map;
  if (!m || !mats.decor) {
    return;
  }
  if (st.map !== m) {
    unbuild();
    st.map = m;
    places();
    st.machine = makeMachine();
    group.add(st.machine);
    (m.posts ||= []).push((st.post = { x: st.at.x, z: st.at.z, r: 0.95, y: st.at.y, h: st.at.y + 3.4 }));
  }
  group.visible = true;
  const me = G.self(),
    raw = G.raw || 0;
  // the big magazine: no clip runs dry this wave
  for (const p of G.players.values()) {
    if (st.S.big[p.id] === api.D().wave && api.D().phase == 'wave' && G.mine(p)) {
      p.ammo = {};
    }
  }
  syncTraps();
  runTraps(dt, raw);
  // a spare life stands them up by itself
  if (api.rules()) {
    for (const id in st.S.kit) {
      const down = api.D().down[id];
      if (down != null && G.time - down > 2) {
        G.send('zup', { id, by: id });
      }
    }
  }
  if (dt > 0 && (botT -= dt) <= 0) {
    botT = 0.7;
    bots();
  }
  animate(me, raw);
  hands(me);
  draw(me);
}
// where the HUD arrow points while the shop is open
export const way = (me) =>
  st.at && me && lull() && !open && !near(me) && purse(me.id) >= ITEMS[0].c ? A.copy(st.at).setY(st.at.y + 2) : null;
// ---------- late joiners ----------
const pack = (v) => [...arr(v), +v.yaw.toFixed(3)];
const unpack = (q) =>
  Array.isArray(q) && q.length == 4 && q.every(Number.isFinite)
    ? Object.assign(V(q[0], q[1], q[2]), { yaw: q[3] })
    : null;
/** For a late joiner or a new host. */
export function snapshot() {
  const own: Record<string, any> = {},
    big = {};
  for (const id in st.S.own) {
    own[id] = st.S.own[id].slice();
  }
  for (const id in st.S.big) {
    big[id] = st.S.big[id];
  }
  return {
    at: st.at ? pack(st.at) : null,
    slots: st.slots.map(pack),
    spent: { ...st.S.spent },
    own,
    team: st.S.team.slice(),
    big,
    done: { ...st.S.done },
    kit: Object.keys(st.S.kit),
    traps: st.S.traps.map((t) => [t.k, t.s, t.until, t.by, +(t.at || 0).toFixed(2)]),
  };
}
/** Takes over what the host had; checks every field, it comes from another machine. */
export function restore(s) {
  if (!s || typeof s !== 'object') {
    return;
  }
  const int = (x, hi = 1e6) => (Number.isInteger(x) && x >= 0 && x <= hi ? x : 0);
  st.S = fresh();
  for (const p of G.players.values()) {
    const get = (o) => (o && Object.hasOwn(o, p.id) ? o[p.id] : null);
    if (get(s.spent) != null) {
      st.S.spent[p.id] = int(get(s.spent));
    }
    if (Array.isArray(get(s.own))) {
      st.S.own[p.id] = ITEMS.map((_, i) => int(get(s.own)[i], 999));
    }
    if (Array.isArray(s.kit) && s.kit.includes(p.id)) {
      st.S.kit[p.id] = true;
    }
    if (get(s.done) != null) {
      st.S.done[p.id] = int(get(s.done), 999);
    }
    if (get(s.big) != null) {
      st.S.big[p.id] = int(get(s.big), 999);
    }
  }
  if (Array.isArray(s.team)) {
    st.S.team = st.S.team.map((_, i) => int(s.team[i], 999));
  }
  for (const t of Array.isArray(s.traps) ? s.traps.slice(0, 12) : []) {
    if (Array.isArray(t)) {
      st.S.traps.push({
        at: clamp(+t[4] || 0, 0, G.time + 60),
        k: int(t[0], 4),
        s: int(t[1], 11),
        until: int(t[2], 2000),
        by: typeof t[3] === 'string' ? t[3] : null,
      });
    }
  }
  // the places as the host has them, so a trap is drawn where it bites
  const where = unpack(s.at),
    l = (Array.isArray(s.slots) ? s.slots.slice(0, 12) : []).map(unpack).filter(Boolean);
  if (!where) {
    return;
  }
  unbuild();
  st.at = where;
  st.given = l.length ? l : null;
}
/** A player id changed: move what is kept under it. */
export function rename(from, to) {
  for (const k of ['spent', 'own', 'big', 'kit', 'done']) {
    if (Object.hasOwn(st.S[k], from)) {
      st.S[k][to] = st.S[k][from];
      delete st.S[k][from];
    }
  }
  for (const t of st.S.traps) {
    if (t.by === from) {
      t.by = to;
    }
  }
}
// ---------- module ----------
function unbuild() {
  for (const o of built.values()) {
    drop(o);
  }
  built.clear();
  if (st.machine) {
    drop(st.machine);
  }
  if (st.post && st.map?.posts) {
    const i = st.map.posts.indexOf(st.post);
    if (i >= 0) {
      st.map.posts.splice(i, 1);
    }
  }
  st.machine = st.post = st.map = null;
}
/** Between runs: forgets everything of the last one. */
export function clear() {
  unbuild();
  st.at = st.given = null;
  st.slots = [];
  st.S = fresh();
  st.boughtT = -9;
  st.sel = 0;
  reset();
}
/** The screen is left: hides what is on it. */
export function reset() {
  show(false);
  hint(null);
  if (group) {
    group.visible = false;
  }
  if (ui) {
    ui.chip.hidden = true;
  }
}
/** Once at start: takes G and listens to its messages. */
export function init(g, a) {
  bind(g, a);
  group = new THREE.Group();
  group.visible = false;
  G.scene.add(group);
  G.on('zbuy', onBuy);
  G.on('zbought', onBought);
  // a lift by oneself is the spare life, used up
  G.on('zup', (d) => {
    if (d.by === d.id) {
      delete st.S.kit[d.id];
    }
  });
  addEventListener('keydown', onKey, true);
  addEventListener('mousedown', onClick, true);
}
