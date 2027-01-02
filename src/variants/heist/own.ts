// The players this page owns: the banana empties the hands, no vehicles, slapping, rebuilding the wall with Use.
// Careful: "hold Use" and its hint (G.ui.hint) must work on keys, pad and phone.
import { ring } from '../../ui/hold.ts';
import { arr } from '../../core.ts';
import { stuck } from '../../status/traits.ts';
import {
  G,
  carried,
  held,
  slapT,
  X,
  SLAP,
  SHOVE,
  near,
  base,
  BASE,
  fixT,
  setFixT,
  WALL_HINT,
  SLAP_HINT,
  hinted,
  setHinted,
} from './state.ts';
import { missing } from './damage.ts';

// ---------- my own players ----------
// the banana takes both hands, on every screen. Afterwards they get back what they had
export function hands() {
  for (const p of G.players.values()) {
    if (carried(p) >= 0) {
      if (p.w) {
        held.set(p.id, p.w);
        p.w = '';
      }
    } else if (p.w === '') {
      p.w = held.get(p.id) || p.load[0];
    }
  }
}
function slap(p) {
  if (G.time < (slapT.get(p.id) || 0) || stuck(p)) {
    return;
  }
  const fx = -Math.sin(p.yaw),
    fz = -Math.cos(p.yaw);
  let best = null,
    far = 3.6;
  for (const q of G.players.values()) {
    if (!q.alive || !X.foe(p, q)) {
      continue;
    }
    const dx = q.p.x - p.p.x,
      dz = q.p.z - p.p.z,
      l = Math.hypot(dx, dz);
    if (l < far && Math.abs(q.p.y - p.p.y) < 2.6 && (p.bot || l < 1.4 || (dx * fx + dz * fz) / l > 0.35)) {
      far = l;
      best = q;
    }
  }
  if (!best && p.bot) {
    return;
  }
  slapT.set(p.id, G.time + 0.8);
  X.sound('land', p.p);
  if (!best) {
    return;
  }
  const l = far || 1;
  G.rules.hit(best, SLAP, {
    by: p,
    w: 'slam',
    dir: [(best.p.x - p.p.x) / l, 0.6, (best.p.z - p.p.z) / l],
    knock: SHOVE,
  });
  G.send('slap', { p: arr(best.p) });
}
// What carrying means for the players this page runs
export function own(dt) {
  const I = G.input,
    me = G.self();
  for (const p of G.players.values()) {
    if (!p.alive || !G.mine(p) || carried(p) < 0) {
      continue;
    }
    if (G.vehicles?.of?.(p.id)) {
      G.vehicles.exit(p);
      if (p === me) {
        G.ui?.toast?.('No driving with the banana', '#ffcb1f');
      }
    }
    p.fuel = Math.min(p.fuel, 0.35);
    if (p.bot || (p === me && I?.fire && G.canPlay())) {
      slap(p);
    }
  }
  homeWork(me, dt);
}
// hold use at home to put walls back. One hint at a time, and only mine is ever taken away
function homeWork(me, dt) {
  const t = me ? X.team(me) : -1,
    has = me?.alive && carried(me) >= 0;
  const home = t >= 0 && me.alive && !has && near(me.p, base[t], BASE + 1.5) && missing(t);
  if (home && G.input?.use && G.canPlay()) {
    if (setFixT(fixT - dt) <= 0) {
      setFixT(0.35);
      X.ask('hfix', { a: G.me, i: t });
      X.sound('clank', me.p);
    }
  } else {
    setFixT(0);
  }
  // one turn of the ring for every piece that goes back
  ring('heist', home && fixT > 0 ? { f: 1 - fixT / 0.35 } : null);
  const wall = home ? WALL_HINT : null;
  hint(has ? SLAP_HINT : wall);
}
// Shows or takes away my own hint line, and never somebody else's
export function hint(h) {
  if (h === hinted || !G.ui) {
    return;
  }
  if (h || G.ui.hint === hinted) {
    G.ui.hint = h;
  }
  setHinted(h);
}
