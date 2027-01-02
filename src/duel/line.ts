// A broken line pauses the round (an ended round without winner) and it goes on with the health, harm and time there
// was. Twice per player; after that, or when somebody drops right after being hit, the round is lost instead.

import { clamp } from '../core.ts';
import { D, G, P, num } from './state.ts';
import { say } from './rounds.ts';

// A broken line pauses the round, twice a duel for each player. It goes on from both ends with the health, damage and
// time there was. After that, or when somebody drops out this soon after being hit, the round is lost instead
export const PAUSES = 2,
  SORE = 2;

// ---------- a broken line ----------
// The pause is an ended round without a winner, so the same round can simply start again
export const clock = () => performance.now() / 1000;

// When the last position of a player arrived.
export const heard = (p) => p?.net?.buf?.at(-1)?.t ?? clock();

function pause() {
  const fight = D.phase == 'fight';
  if (!fight) {
    D.t = D.len;
  }
  D.cut = { at: clock(), hp: G.self()?.hp }; // my own memory, never sent
  Object.assign(D, { phase: 'end', win: null, why: '', endT: 0, waitT: 0, held: true });
  for (const id of D.ids) {
    const p = P(id);
    if (p) {
      p.st = {};
    }
  }
  D.sure = !fight; // nobody can be hurt before Go
}

// whoever is still there runs the duel now and says what happens
function dropped() {
  const id = D.ids.find((i) => i !== G.me),
    used = D.pauses[id] || 0;
  D.held = false;
  if (used >= PAUSES || (!D.sure && heard(P(id)) - (D.sore[id] ?? -1e9) < SORE)) {
    D.phase = 'fight';
    return say(G.me, 'splat');
  }
  D.pauses[id] = used + 1;
  // what I know of both, whatever the other one says later. Nothing heals in a duel
  const keep = (D.keep = { t: D.t, hp: {}, dmg: { ...D.dmg } });
  for (const i of D.ids) {
    const by = D.ids.find((o) => o !== i);
    keep.hp[i] = clamp(Math.min(num(P(i)?.hp, 100), 100 - (D.dmg[by] || 0)), 1, 100);
  }
  D.away = id;
}

// Pause or settle when the transport says the line is broken.
export function checkLine() {
  if (!G.net?.waiting) {
    return;
  }
  if ((D.phase == 'ready' || D.phase == 'fight') && !Object.keys(D.down).length) {
    pause();
  }
  if (D.held && G.isHost) {
    dropped();
  }
}
