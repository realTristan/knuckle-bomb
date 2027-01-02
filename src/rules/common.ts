// What the files of src/rules/ share: G and R (= G.rules), a few constants and the small questions (which mode, whose
// message). G and R are set once by init() of src/rules.ts.

import type { Game } from '../types/game.ts';
import type { Rules } from '../types/net.ts';
import { icon } from '../icons.ts';
import { WEAPONS, V } from '../core.ts';
import { MORE } from '../guns/index.ts';
import { KING_HP } from '../status/traits.ts';

// The match: damage, splats, score, golden banana, crates, banana meter, end and rematch.
// The owner of a player decides its hp and death. The host alone decides score, crates and the golden banana.
// The score is bananas, and what you collect is what you take home: pay() puts it in the save, road.js opens things with it.
// Every client keeps the whole state, so any of them can become host at any moment.

export let G: Game, R: Rules;

export const NANA = icon('banana', '', '#ffcb1f');

// Seconds: spawn protection, how long a hit still earns the splat, health coming back.
export const SAFE = 1.5,
  CREDIT = 5,
  REGEN_WAIT = 5,
  REGEN = 20,
  RESULTS = 12;

// Half size of a map that does not say.
export const BOUND = 34.5;

// Health of the king (chaos).
export { KING_HP };

// Streak items, and the ordinary guns a crate can hold.
export const STREAKS = Object.keys(WEAPONS).filter((k) => WEAPONS[k].power);

export const FUN = Object.keys(WEAPONS).filter(
  (k) => !WEAPONS[k].power && !MORE[k] && !['minigun', 'rpg', 'shotgun', 'sniper'].includes(k),
);

export const num = (x, d = 0) => (typeof x === 'number' && isFinite(x) ? x : d);

export const isPos = (a) => Array.isArray(a) && a.length == 3 && a.every((x) => typeof x === 'number' && isFinite(x));

// The player with this id.
export const P = (id) => G.players.get(id);

export const inMatch = () => G.mode == 'match';

export const normal = () => inMatch() && G.variants.normal;

export const inDuel = () => G.mode == 'duel';

export const inHorror = () => G.mode == 'horror'; // src/horror.ts says who gets hurt and who is put where

export const inZombie = () => G.mode == 'zombie'; // src/zombies.ts: down instead of splatted, everybody on one side

export const playing = () => G.mode != 'menu' && G.phase == 'play';

// did this message come from someone allowed to say it
export const fromOwner = (p, from) => from === G.me || p.owner === from;

export const fromHost = (from) => from === G.me || G.net?.hostId == null || from === G.net.hostId;

// Scratch vector, reused for every throw.
export const knockV = V();

// ---------- splats and score ----------
export function say(txt, p, size, colour, big) {
  G.fx?.pop?.(txt, p, size, colour, big);
}

export const over = (p, y) => V(p[0], p[1] + y, p[2]);

export const lavaOn = () => G.chaos?.active?.k == 'lava';

export const touches = (q, p, r) =>
  q.alive &&
  Math.hypot(q.p.x - p.x, q.p.z - p.z) < r + q.r * q.scale &&
  p.y > q.p.y - 1.6 &&
  p.y < q.p.y + q.h * q.scale + 0.6;

export const flies = (p) => G.vehicles?.of?.(p.id)?.kind == 'chopper';

// init() of src/rules.ts sets these two once. Everybody else only reads them.
export const bindGame = (g: Game) => {
  G = g;
};
export const setRules = (r: Rules) => (R = r);
