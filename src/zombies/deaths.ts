// What follows a death, on every page, when the host says 'zdie': pay, splat count, boss rewards, the bang at the end of a
// wave and the words for many kills in a row.
// Owns: st.chain, st.chainT (my own kill streak).
// Careful: a guest may already have dropped the zombie from its list (sync.take) when 'zdie' arrives; then nothing here
// runs for it.
import { V } from '../core.ts';
import { KINDS } from './kinds.ts';
import * as bosses from './bosses.ts';
import * as hard from './hardcore.ts';
import * as escape from './escape.ts';
import * as moves from './moves.ts';
import { CALLS, CHAIN, D, G, P, PAYS, PER, byId, fromHost, on, people, rules, st } from './state.ts';
import { alive } from './horde.ts';

/** Bananas for a player, doubled in Hardcore. */
export const pay = (id, why) => G.rules.addScore(id, PAYS[why] * (hard.on() ? hard.PAY : 1), why);
/** Every page, on zdie: counts, pays (host), boss and last-of-wave show. */
export function onDie(d, from) {
  if (!on() || !fromHost(from)) {
    return;
  }
  const z = byId.get(d.id);
  if (!z && !rules()) {
    return;
  }
  if (z?.alive) {
    z.alive = false;
    z.hp = 0;
    z.act = 'dead';
    z.actT = G.time;
  }
  moves.died(d);
  hard.died(d, KINDS[d.k]);
  if (rules()) {
    bosses.died(d);
  }
  bosses.beaten(d, D.wave);
  if (rules() && KINDS[d.k].boss) {
    for (const q of people()) {
      if (!escape.gone(q.id)) {
        pay(q.id, 'zchief');
      }
    }
  }
  if (D.phase == 'wave' && !D.todo && !alive() && Array.isArray(d.p)) {
    finale(d.p);
  }
  const p = d.by != null && P(d.by);
  if (!p) {
    return;
  }
  if (p.id === G.me && Array.isArray(d.p)) {
    streak(d.p);
  }
  const n = (D.splats[p.id] = (D.splats[p.id] || 0) + 1);
  G.rules.splat(p);
  if (!rules()) {
    return;
  }
  if (!KINDS[d.k].boss && n % PER == 0) {
    pay(p.id, 'zsplat');
  }
}
// the last one of a wave goes out with a bang
function finale(at) {
  const p = V(at[0], at[1] + 1.2, at[2]);
  G.fx?.explode?.(p, 5);
  G.fx?.confetti?.(p, 90);
  G.fx?.ring?.(p, 11, 0.6, '#ffcb1f', 0);
  G.fx?.shake?.(0.6);
}
// many at once, by me
function streak(at) {
  st.chain = G.time - st.chainT < CHAIN && G.time >= st.chainT ? st.chain + 1 : 1;
  st.chainT = G.time;
  if (!CALLS[st.chain]) {
    return;
  }
  const p = V(at[0], at[1] + 3.2, at[2]);
  G.fx?.pop?.(CALLS[st.chain], p, 30 + Math.min(14, st.chain), '#ffcb1f', true);
  G.fx?.confetti?.(p, 12 + st.chain * 3);
  G.audio?.play?.('levelup', { own: true, vol: 0.5 });
}
