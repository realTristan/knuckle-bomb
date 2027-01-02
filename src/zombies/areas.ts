// The parts of the map that open as the waves go up. Every map brings its own (m.areas, see maps/areas.js). Which
// are open follows from the wave alone, so everybody, late joiners and a new host too, has the same, with no message.
// Also what runs over zombies on a map (m.trains, see maps/subway.js): the host's job.
// Called by zombies.ts: init, sync (every frame), onBreak, from/kind (director), update, reset, clear.
// State: which gates just opened (door) and the label on screen; whether an area is open lives in the map itself.
// Careful: the map object outlives a run, so sync() closes areas again, and zombies.ts opens all of them for other modes.
import * as hold from '../ui/hold.ts';
import { V, arr, pick } from '../core.ts';
import { specials } from '../guns/index.ts';
import { KINDS } from './kinds.ts';
import * as waves from './waves.ts';

const ARROW_FOR = 12,
  NAME_FOR = 2.6,
  CRATE = 64; // crate numbers below are the map's own, see src/rules.ts
let G,
  at = 0,
  door = null,
  doorT = -99,
  named = 0;
let label = null;

const areas = () => G.world?.map?.areas;
const here = () => !!areas();
// those that open later, in the order they do
let from_ = null,
  later = [];
const all = () => {
  const l = areas()?.AREAS;
  if (l !== from_) {
    from_ = l;
    later = l?.filter((a) => a.wave > 1) || [];
  }
  return later;
};
const open = (i) => !!areas()?.isOpen(i);
const areaOf = (p) => areas()?.areaAt(p.x, p.z) || 0;
// in a part that is still closed
export const shut = (p) => !!G.world.map?.shut?.(p.x, p.z);
const ground = (x, z) => G.world.ground(x, z, 3);

/** Once at start: takes G and listens to its messages. */
export function init(g) {
  G = g;
}
/** Between runs: forgets everything of the last one. */
export function clear() {
  at = 0;
  door = null;
  doorT = -99;
  named = 0;
}
// opens or closes to fit the state. Gives the areas that opened just now
export function sync(D) {
  const l = all(),
    wave = D && D.phase != 'wait' ? D.wave : 0,
    fresh = [];
  if (!D) {
    return fresh;
  }
  if (l.some((a) => a.wave > wave && open(a.id))) {
    areas().closeAll();
  }
  for (const a of l) {
    if (a.wave <= wave && !open(a.id)) {
      areas().openArea(a.id);
      fresh.push(a);
    }
  }
  return fresh;
}
// a break has begun: the big moment. Only the host puts down the treat
export function onBreak(D, host) {
  const fresh = sync(D);
  if (!fresh.length || G.phase != 'play') {
    return false;
  }
  // a gate to a part that is still closed stays
  door = fresh.flatMap((a) => (a.gates || []).filter((g) => g.to == null || open(g.to)));
  doorT = G.time;
  const a = fresh[fresh.length - 1];
  (G.zombies?.say || G.ui?.banner)?.(`The ${a.name} is open`, D.wave > 1 ? `Wave ${D.wave - 1} cleared` : '');
  for (const g of door) {
    burst(g);
  }
  G.fx?.shake?.(0.6);
  G.audio?.play?.('zombie_open', { own: true });
  for (const o of host ? fresh : []) {
    // on the floor if there is such a spot
    const c = o.crates?.find((q) => !q[2]) || o.crates?.[0];
    if (c) {
      G.send('crate', { i: CRATE + o.id, p: arr(V(c[0], c[2] || 0, c[1])), k: pick(specials()) });
    }
  }
  return true;
}
// true right after the banner, so that nothing else writes over it
export const news = () => G.time >= doorT && G.time - doorT < 1;
// where the HUD arrow points: the nearest of the gates that just went
export function way(me) {
  if (!door?.length || G.time - doorT > ARROW_FOR || G.time < doorT) {
    return null;
  }
  let best = null,
    top = 1e9;
  for (const g of door) {
    const d = Math.hypot(g.x - me.p.x, g.z - me.p.z);
    if (d < top) {
      top = d;
      best = g;
    }
  }
  return V(best.x, ground(best.x, best.z) + 1, best.z);
}
const R = (a, b) => a + Math.random() * (b - a);
function burst(g) {
  const fx = G.fx;
  if (!fx) {
    return;
  }
  const y = ground(g.x, g.z),
    c = Math.cos(g.yaw || 0),
    s = Math.sin(g.yaw || 0),
    w = g.w || 4;
  for (let i = 0; i < 14; i++) {
    const u = (i / 13 - 0.5) * w,
      p = V(g.x + c * u, y + R(0.3, 2.4), g.z - s * u);
    fx.smoke?.({
      p,
      v: V(R(-2, 2), R(0.5, 3), R(-2, 2)),
      s: R(0.8, 1.5),
      life: R(0.8, 1.5),
      grow: 0.3,
      drag: 2,
      c: '#fff6e8',
      c2: '#c9b199',
    });
    fx.cube?.({
      p,
      v: V(R(-6, 6), R(4, 11), R(-6, 6)),
      s: R(0.14, 0.34),
      c: i % 3 ? '#c6823c' : '#ffcb1f',
      life: R(0.7, 1.3),
      g: 20,
      b: 0.4,
      fl: y + 0.1,
    });
  }
  fx.ring?.(V(g.x, y + 0.2, g.z), w * 1.4, 0.5, '#fff3a0', 1);
}

// ---------- zombies ----------
const standing = () => [...G.players.values()].filter((p) => !p.dummy && p.alive && !G.zombies.isDown(p));
// the ways in to choose from. The map lists those of open areas only: mostly one with people in it is picked
export function from(gates) {
  const opened = all().filter((a) => open(a.id));
  if (!opened.length) {
    return gates;
  }
  const people = standing(),
    among = people.map((p) => areaOf(p.p)).filter((i) => i);
  let i = 0;
  if (among.length && Math.random() < (0.8 * among.length) / people.length) {
    i = pick(among);
  } else if (Math.random() < 0.15) {
    i = pick<any>(opened).id;
  }
  const out = gates.filter((g) => areaOf(g.p) == i);
  return out.length ? out : gates;
}

// how often an area's gate sends a plain wave zombie instead of a local one: the start area rarely has its own
function spawnOdds(area, inside) {
  if (!area) {
    return 0.2;
  }
  return inside ? 0.65 : 0.4;
}
// the kinds of an area come once it is open, mostly out of its own ways in. Which two of them a wave brings: waves.js
export function kind(g, wave) {
  if (!here()) {
    return null;
  }
  const picks = waves.local(wave);
  if (!picks.length) {
    return null;
  }
  const i = areaOf(g.p),
    own = i ? picks.filter((k) => waves.own(areas().AREAS[i]).includes(k)) : [];
  const may = own.length ? own : picks;
  const inside = i && standing().some((p) => areaOf(p.p) == i);
  if (Math.random() >= spawnOdds(i, inside)) {
    return null;
  }
  let r = Math.random() * may.reduce((s, k) => s + (KINDS[k].weight || 1), 0);
  return may.find((k) => (r -= KINDS[k].weight || 1) < 0) || may[0];
}

// ---------- on screen ----------
function build() {
  const top = document.querySelector('#hud .z-top');
  if (!top) {
    return false;
  }
  label = document.createElement('div');
  label.className = 'z-place';
  label.hidden = true;
  top.querySelector('.z-info').after(label);
  return true;
}
// a train goes through what stands on the track. at() gives a number for each passing, its sign the way it runs
function trains() {
  const T = G.world?.map?.trains;
  if (!T || !G.isHost || G.net?.settling || G.phase != 'play' || !(G.dt > 0)) {
    return;
  }
  for (const z of G.zombies.list) {
    const n = z.alive && T.at(z.p.x, z.p.y, z.p.z, G.time);
    if (!n || z.train == n) {
      continue;
    }
    z.train = n;
    // a boss takes one hit, everything else is gone
    for (let i = KINDS[z.k].boss ? 1 : 12; i-- && z.alive;) {
      G.zombies.hit(z, 400, { dir: [Math.sign(n) * 0.6, 0.8, 0], knock: 30 });
    }
  }
}
// whoever got behind a closed wall after all, by a portal or a blast, is put back
function bringBack() {
  for (const p of G.players.values()) {
    if (!p.alive || !G.mine(p) || !shut(p.p)) {
      continue;
    }
    let best = null,
      top = 1e9;
    for (const s of G.world.spawns) {
      const d = Math.hypot(s.x - p.p.x, s.z - p.p.z);
      if (d < top) {
        top = d;
        best = s;
      }
    }
    if (best) {
      p.p.copy(best);
      p.v.set(0, 0, 0);
    }
  }
}
/** Every frame: trains on the host, puts back who got behind a wall, and area names. */
export function update() {
  trains();
  bringBack();
  if (!label && !build()) {
    return;
  }
  const me = G.self();
  const i = me?.alive && here() ? areaOf(me.p) : 0;
  if (i != at) {
    at = i;
    if (i) {
      label.textContent = areas().AREAS[i].name;
      // starts the fade again
      label.hidden = true;
      void label.offsetWidth;
      label.hidden = false;
      named = performance.now() + NAME_FOR * 1000;
    }
  }
  if (!label.hidden && performance.now() > named) {
    label.hidden = true;
  }
  locked(me);
}
/** Standing at a shut gate says when it opens: it was a plain wall and nothing more. */
function locked(me) {
  const a =
    me?.alive && G.phase == 'play' && !G.ui?.now && !(G.world.map as any).painted
      ? all().find(
          (q) =>
            !open(q.id) &&
            q.gates?.some((g) => open(g.to ?? 0) && Math.hypot(g.x - me.p.x, g.z - me.p.z) < 4.5),
        )
      : null;
  if (a) {
    hold.show('', `Opens at wave ${a.wave}`, null, 'gate');
  } else {
    hold.clear('gate');
  }
}
/** The screen is left: hides what is on it. */
export function reset() {
  hold.clear('gate');
  if (label) {
    label.hidden = true;
  }
}
