// Power ups float about the map and work for a few seconds. The host says where they are and who got one ('pow'),
// everybody then runs the same clock. Matches and Zombies hand them out, practice shows one of each.
// This is the front door: G.powers, start, reset and the frame step. The kinds themselves are in powers.ts.
//   powerups/state.ts   numbers and items     powerups/places.ts  host: where and who     powerups/looks.ts  meshes
//   powerups/grant.ts   getting and losing    powerups/hud.ts     my screen
// Public (G.powers): items, near, drop, give, has(p, kind), hidden(p) (do not aim at it from afar), haze(p) (how much of
// the body to draw), defend(target, by, dmg) -> [damage through, shield left] for the owner of the target, snapshot,
// restore, allowed(). Called by main.ts (init, reset, update), the bodies of players and bots (run, spring) and combat.
// Careful: reset() must forget everything per match. Only a match and Zombies share them over the network (shared()).
import { G } from './core.ts';
import { has, RAGE_TOP, RAGE, on, items, hidden, haze, P, play } from './powerups/state.ts';
import { downed } from './status/traits.ts';
import { POWERS, KINDS } from './powers.ts';
import { drop, give, forgetPlaces, clearPlates, stand, host } from './powerups/places.ts';
import { snapshot, restore, onPow, onHurt, clear } from './powerups/grant.ts';
import { buildLooks, draw } from './powerups/looks.ts';
import { buildHud, forgetName, hud, drawHud } from './powerups/hud.ts';
export { has } from './powerups/state.ts';

// what the bodies of players and bots ask for
export const run = (p) => {
  let picked;
  if (G.mode == 'horror') {
    picked = p.pace || 1;
  } else if (G.mode == 'zombie' && G.zombies.isDown(p)) {
    picked = 0.18;
  } else {
    picked = 1;
  }
  return (has(p, 'speed') ? 1.4 : 1) * picked * (G.variant?.pace?.(p) || 1);
};

export const spring = (p) => (has(p, 'jump') ? 1.55 : 1);

function defend(t, by, dmg) {
  if (by && by !== t && has(by, 'rage')) {
    dmg = Math.max(dmg, Math.min(RAGE_TOP, dmg * RAGE));
  }
  if (!has(t, 'shield')) {
    return [dmg, undefined];
  }
  const took = Math.min(t.soak, dmg);
  return [dmg - took, +(t.soak - took).toFixed(1)];
}

// the one close by, for the line on the HUD
export function near(p) {
  let best = null,
    d = 8;
  if (on()) {
    for (const o of items.values()) {
      const l = Math.hypot(p.p.x - o.p.x, p.p.z - o.p.z);
      if (l < d && G.time >= o.at && Math.abs(p.p.y - o.p.y) < 6) {
        d = l;
        best = o;
      }
    }
  }
  return (
    best && {
      text:
        POWERS[best.k].n +
        ': ' +
        (best.k == 'heal' && p.hp >= p.maxHp ? 'you are full' : POWERS[best.k].d.toLowerCase()),
      key: '',
    }
  );
}

// ---------- module ----------
export function init() {
  G.powers = {
    items,
    near,
    drop,
    give,
    has,
    hidden,
    haze,
    defend,
    snapshot,
    restore,
    allowed: () => G.rules?.powers?.() ?? KINDS,
  };
  buildLooks();
  buildHud();
  G.on('pow', onPow);
  G.on('hurt', onHurt);
  G.on('shot', (d) => {
    const p = P(d.id);
    if (p) {
      p.loudT = G.time;
    }
  });
  for (const e of ['die', 'spawn']) {
    G.on(e, (d) => clear(P(d.id)));
  }
  G.on('over', over);
}

export function over() {
  items.clear();
  for (const p of G.players.values()) {
    clear(p);
  }
  forgetName();
}

export function reset(_, mode) {
  over();
  forgetPlaces();
  clearPlates();
  if (mode == 'practice') {
    stand();
  }
}

export function update(_, dt) {
  for (const p of G.players.values()) {
    // going down takes everything off: a lying friend has to be seen, and named
    if (downed(p)) {
      clear(p);
    }
    for (const k in p.up) {
      if (G.time < p.up[k]) {
        if (k == 'fuel') {
          p.fuel = 1;
        }
        continue;
      }
      delete p.up[k];
      if (p.alive) {
        play('powerend', p.id == G.me ? { own: true } : { p: p.p, vol: 0.5 });
      }
    }
  }
  if (on() && G.isHost && dt) {
    host();
  }
  draw(dt, G.raw || 0);
  if (hud) {
    drawHud();
  }
}
