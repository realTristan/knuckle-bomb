// What every part of the chaos events shares: the game (G), the chaos state (C = G.chaos: warn, active, order, slot, seed),
// the timing numbers and a few helpers.
// each(f) runs f for the players this page simulates, which is how an event hurts or throws people exactly once.
import { PAL } from '../core.ts';

// Something silly every 45 seconds. The host picks the order from a seed and sends three events:
// chaos (warning), chaosgo (start), chaosend. Everything inside an event comes from its seed,
// so every client shows the same pianos. Each client hurts only the players it owns.
export let G;

export let C;

// set once by init, the other files of chaos/ read them through the import
export const useGame = (g) => {
  G = g;
};

export const useChaos = (c) => {
  C = c;
  return c;
};

export const WARN = 5;

export const SLOTS = [45, 90, 135, 180, 225];

export const NUKE_AT = 255;

export const MAIN = ['minigun', 'piano', 'moon', 'king', 'lava', 'flip', 'duck'];

export const EXTRA = ['banana', 'meteor', 'disco', 'ice', 'tiny', 'swap', 'hiccup', 'sneeze'];

export const FLIP_UP = 7;

export const FLIP_HIGH = 17;

export const SNEEZES = [2.5, 6.5, 10.5];

export const COLS = [PAL.pink, PAL.yel, PAL.cyan, PAL.purple, PAL.green, PAL.orange];

export const NUKE_R = 24;

export const num = (x, d = 0) => (typeof x === 'number' && isFinite(x) ? x : d);

export const fromHost = (from) => from === G.me || G.net?.hostId == null || from === G.net.hostId;

export const edge = (k, gap = 0) => (G.world?.bounds?.[k] || 33) - gap;

export const topAt = (x, z) => (G.world?.ground ? G.world.ground(x, z, 200) : 0);

export const ui = (t, sub?) => G.ui?.banner?.(t, sub);

export const sound = (n, p?, pitch?) => G.audio?.play?.(n, p ? { p, pitch } : { own: 1, pitch });

// throw a monke up, off the ground at once or its own legs would cancel it
export const hop = (p, v) => {
  p.v.y = Math.max(p.v.y, v);
  p.ground = false;
};

export const each = (f) => {
  for (const p of G.players.values()) {
    if (G.mine(p) && p.alive && !p.dummy) {
      f(p);
    }
  }
};
