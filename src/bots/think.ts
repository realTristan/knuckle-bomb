// Ten times a second per bot: look, ask the mode (variant, Horror, Zombies) what is wanted, and get unstuck.
import { G, rr, lerp } from '../core.ts';
import { sees, choose, look } from './sight.ts';
import { aimFor, wander, powerFor, decide } from './goals.ts';
import { turn, S, visible, flat, dueling, has, A } from './state.ts';
import { weaponFor, usable, takeOut, streak } from './arms.ts';
import { level, THINK, PI } from './table.ts';
import { tactics } from './duel.ts';
import { guard } from './zombie.ts';

// what src/horror/bots.ts borrows from here
const KIT = { sees, aimFor, wander, turn: (a, b) => turn(a, b) };

// what the kind of match wants of this bot, see src/variants.ts
function wish(p, b) {
  // the map's own lava comes first, whatever the game asks for
  const low = p.p.y < (S.W.map?.flood?.() || 0);
  const o = (b.wish = (!low && G.variant && G.variants.bot(p)) || null);
  if (!o) {
    return false;
  }
  const foe = o.at === undefined ? choose(p, b) : o.at;
  b.target = foe?.id ?? null;
  // asked for by name, so it knows where that one is
  if (o.at && p.p.distanceTo(o.at.p) < 40 && sees(p, o.at)) {
    b.seen.set(o.at.id, G.time);
  }
  if (G.variant.weapon?.(p) == null) {
    weaponFor(p, b, foe ? p.p.distanceTo(foe.p) : 30);
  }
  if (foe && visible(b, foe.id) && o.fire !== false && usable(p, p.p.distanceTo(foe.p)) && Math.random() < 0.03) {
    takeOut(p, b);
  }
  // a power up on the way is taken, whatever the kind of game asks for
  const up = !p.golden && !o.busy && powerFor(p, 11 * level().ups);
  if (up && Math.abs(up.y - p.p.y) < 4) {
    if (b.goal != 'crate' || G.time > b.goalT) {
      aimFor(p, b, 'crate', up.x, up.y, up.z, 2.5);
    }
  } else if (o.go) {
    if (b.goal != 'go' || G.time > b.goalT || flat(b.goalP, o.go) > 1.5 || Math.abs(b.goalP.y - o.go.y) > 2) {
      aimFor(p, b, 'go', o.go.x, o.go.y, o.go.z, 2.5);
    }
  } else if (b.goal != 'roam' || G.time > b.goalT) {
    wander(p, b, 'roam', (n) => Math.hypot(n.x - p.p.x, n.z - p.p.z) * 0.3, 4);
  }
  return true;
}

// who to go for, with what, and where
function plan(p, b) {
  const L = level();
  if (L.pause && Math.random() < L.pause * THINK) {
    b.idle = G.time + rr(0.5, 1.1);
  }
  const foe = choose(p, b),
    d = foe ? p.p.distanceTo(foe.p) : 30;
  weaponFor(p, b, d);
  // a power weapon comes out when there is somebody worth it
  if ((L.power || foe?.bot) && foe && visible(b, foe.id) && d > 9 && d < 34 && usable(p, d)) {
    if ((b.powerT += THINK) > lerp(11, 1, S.skill) * L.wait) {
      b.powerT = 0;
      takeOut(p, b);
      b.react = Math.max(b.react, G.time + 0.35 * L.react);
    }
  }
  if (dueling()) {
    tactics(p, b, foe);
  } else {
    decide(p, b, foe);
  }
}

/** Ten times a second for each living bot. */
export function think(p, b) {
  const foe0 = G.target(b.target);
  if (foe0 && !foe0.alive) {
    b.target = null;
  }
  if (G.mode == 'zombie') {
    guard(p, b);
  } else {
    look(p, b);
    if (G.horror?.on) {
      G.horror.think(p, b, KIT);
    } else if (!wish(p, b)) {
      plan(p, b);
    }
  }
  if (!G.horror?.on) {
    streak(p, b);
  }
  // stuck?
  if (
    flat(b.anchor, p.p) > 1.3 ||
    Math.abs(b.anchor.y - p.p.y) > 1.6 ||
    has(p, 'ice') ||
    has(p, 'bubble') ||
    has(p, 'dance') ||
    G.time < b.taunt ||
    G.time < b.idle ||
    b.hid ||
    // standing where they want to be: by a friend, on the spot of the mode, at the machine
    ((b.goal == 'lift' || b.goal == 'go' || b.goal == 'shop') &&
      flat(p.p, b.goalP) < 1.5 &&
      Math.abs(p.p.y - b.goalP.y) < 1.5)
  ) {
    b.anchor.copy(p.p);
    b.anchorT = G.time;
    b.tries = 0;
  }
  const still = G.time - b.anchorT;
  if (still > 0.8 + b.tries * 0.7) {
    b.tries++;
    if (b.last >= 0 && b.at >= 0 && b.path[b.at] !== undefined) {
      S.nav.block(b.last, b.path[b.at] >> 2, G.time + 20);
    }
    const a = rr(0, 2 * PI);
    b.fx = Math.sin(a);
    b.fz = Math.cos(a);
    b.freeT = G.time + rr(0.35, 0.6);
    b.body.jump = true;
    b.jets = b.tries > 1;
    b.path.length = 0;
    b.at = -1;
    b.goalT = 0;
    b.side = -b.side;
    // walled in by something that grew or fell: shoot the way out of it is slow, so hop to the nearest open place
    if (b.tries > 4) {
      const n = S.nav.nearest(p.p);
      if (n && S.W.free(A.set(n.x, (n.wet ? n.y : S.W.ground(n.x, n.z, n.y + 1)) + 0.05, n.z))) {
        p.p.copy(A);
        p.v.set(0, 6, 0);
      }
      b.tries = 1;
    }
  }
}
