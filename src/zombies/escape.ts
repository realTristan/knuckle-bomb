// The way out of a run, front door. A broken ride stands in the middle (a rescue chopper, or a rail car where there are
// trains) and misses three parts, one in each of the first areas to open. Carry them back and fit them, from wave 10 start
// the engine, hold out for 75 seconds, then get on. Nobody has to: a ride that has left comes back later with one part
// missing, and it pays more the longer you waited.
// zombies.ts calls init, update, clear, reset, snapshot, restore and rename; others use G.escape (camera, way, result,
// control, model, seed). The jobs are in escape/:
//   state.ts what all share    host.ts the rules (host)     news.ts the state over the network, and what is said
//   goals.ts what to do now    use.ts holding use           pump.ts the fuel pump game
//   models.ts the things       show.ts animation and camera row.ts the line on the HUD
// The host decides everything and says the whole state ('zesc'), so anybody can go on as the host.
// Careful: anything kept between frames must be put back in clear() below. The ride and the pump are solid: they add posts
// to the map that must be taken out again (unbuild).
import * as THREE from 'three';
import { clamp } from '../core.ts';
import { mats } from '../world/build.ts';
import { G, GONE, LOCKED, OFF, api, bind, gone, job, paid, st } from './escape/state.ts';
import { lead, onRide } from './escape/host.ts';
import { build, model, unbuild } from './escape/models.ts';
import { animate, camera, noise } from './escape/show.ts';
import { hands, hint } from './escape/use.ts';
import { draw, row } from './escape/row.ts';
import { onEsc, pack, result, unpack } from './escape/news.ts';
import { box, control, onTap } from './escape/pump.ts';
import { ring } from '../ui/hold.ts';
import { way } from './escape/goals.ts';
export { payFor, gone, horde, away, holds, allGone } from './escape/state.ts';
export { target, bite, gate, wants, way } from './escape/goals.ts';
export { start } from './escape/host.ts';
export { result } from './escape/news.ts';
export { model } from './escape/models.ts';
export { camera } from './escape/show.ts';

let group = null;
// ---------- every frame ----------
/** Every frame. */
export function update(dt) {
  const m = G.world?.map,
    raw = G.raw || 0,
    me = G.self();
  if (st.S && m && mats.decor) {
    if (dt > 0 && api.rules()) {
      lead(dt, raw);
    }
    // in the ride or gone with it: out of the fight on every page
    for (const p of G.players.values()) {
      if (gone(p.id)) {
        p.alive = false;
        p.firing = p.jet = false;
        p.backAt = 0;
      }
    }
  }
  const up = !!st.S?.r && !!m && !!mats.decor;
  if (up) {
    if (st.map !== m) {
      unbuild();
      st.map = m;
      st.view = build();
      group.add(st.view.o);
    }
    group.visible = true;
    animate(raw);
    noise(raw);
  }
  hands(me, raw);
  draw(me);
}
// ---------- late joiners ----------
/** For a late joiner or a new host. */
export const snapshot = () => (st.S ? pack() : null);
/** Takes over what the host had; checks every field, it comes from another machine. */
export function restore(s) {
  const n = (x, lo, hi) => (Number.isFinite(x) ? clamp(x, lo, hi) : lo),
    int = (x, hi) => n(x, 0, hi) | 0,
    pos = (p) => (Array.isArray(p) && p.length == 3 && p.every(Number.isFinite) ? p.slice() : null);
  const str = (x) => (typeof x === 'string' ? x : null);
  if (!s || typeof s !== 'object' || !Array.isArray(s.q) || s.q.length != 3 || !s.q.every(Array.isArray)) {
    return;
  }
  clear();
  st.S = {
    s: int(s.s, 1e6),
    trip: int(s.trip, 999),
    n: int(s.n, GONE),
    q: s.q.map(([st, a, by, p, z, w]) => {
      const q = { s: int(st, LOCKED), a: int(a, 15), by: str(by), p: pos(p), z: int(z, 1e6), w: n(w, 0, 1) };
      if ((q.s == 1 || q.s == LOCKED) && !q.p) {
        q.s = 0;
      }
      return q;
    }),
    r: Array.isArray(s.r) && s.r.length == 4 && s.r.every(Number.isFinite) ? s.r.slice() : null,
    hp: n(s.hp, 0, 2e4),
    max: n(s.max, 1, 2e4),
    t: n(s.t, 0, 1e5),
    left: n(s.left, 0, 100),
    boss: s.boss === true,
    ab: (Array.isArray(s.ab) ? s.ab : []).filter(str).slice(0, 8),
    out: (Array.isArray(s.out) ? s.out : [])
      .filter((o) => Array.isArray(o) && str(o[0]))
      .slice(0, 32)
      .map((o) => [o[0], int(o[1], 999)]),
  };
  st.seen = unpack(pack());
  st.shot = st.S.n == OFF ? 1 : 0;
}
/** A player id changed: move what is kept under it. */
export function rename(from, to) {
  for (const s of [st.S, st.seen]) {
    if (s) {
      for (const q of s.q) {
        if (q.by === from) {
          q.by = to;
        }
      }
      s.ab = s.ab.map((id) => (id === from ? to : id));
      for (const o of s.out) {
        if (o[0] === from) {
          o[0] = to;
        }
      }
    }
  }
}
// ---------- module ----------
/** Between runs: forgets everything of the last one. */
export function clear() {
  unbuild();
  st.S = st.seen = null;
  st.held = st.sirenT = st.boomT = st.sendT = st.hordeT = 0;
  st.gateN = st.shot = 0;
  st.workedT = -9;
  Object.assign(job, { t: -9, at: -1, ok: -9, bad: -9, tap: false });
  paid.clear();
  st.last = [null, null, null];
  reset();
}
/** The screen is left: hides what is on it. */
export function reset() {
  hint(null);
  if (group) {
    group.visible = false;
  }
  if (row) {
    row.hidden = true;
  }
  if (box) {
    box.hidden = true;
  }
  ring('pump', null);
  if (row) {
    row._was = null;
  }
}
/** Once at start: takes G and listens to its messages. */
export function init(g, a) {
  bind(g, a);
  group = new THREE.Group();
  group.visible = false;
  G.scene.add(group);
  G.on('zride', onRide);
  G.on('zesc', onEsc);
  addEventListener('pointerdown', onTap, true);
  G.escape = {
    camera,
    way,
    result,
    control,
    model,
    get seed() {
      return st.S?.s;
    },
  };
}
