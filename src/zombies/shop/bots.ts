// What computer friends buy, on the host, between waves only. wants() is where one should walk for it.
import * as hard from '../hardcore.ts';
import { broken, lull, price, purse, serve, useful } from './books.ts';
import { G, KIT, MEDKIT, SAUCE, api, st } from './state.ts';

// ---------- bots ----------
// what a computer friend would like just now, or -1
function wish(p) {
  if (!p.bot || !lull() || st.S.done[p.id] === api.D().wave || !api.standing(p)) {
    return -1;
  }
  const can = (i) => useful(p, i) && purse(p.id) >= price(p.id, i);
  // trap prices are the whole team's: a bot only buys one when no person can
  if (
    st.S.traps.length < 3 &&
    ![...G.players.values()].some((q) => !q.bot && [4, 5, 6, 7].some((i) => purse(q.id) >= price(q.id, i)))
  ) {
    for (const i of [7, 6, 5, 4]) {
      if (can(i)) {
        return i;
      }
    }
  }
  if (can(2)) {
    return 2;
  }
  if (api.D().wave > 2 && can(KIT)) {
    return KIT;
  }
  if (hard.on() && p.hp < p.maxHp / 2 && can(MEDKIT)) {
    return MEDKIT;
  }
  if (broken() > 60 && can(3)) {
    return 3;
  }
  if (api.D().wave % 3 == 0 && can(1)) {
    return 1;
  }
  if (api.D().wave % 2 == 0 && can(SAUCE)) {
    return SAUCE;
  }
  return -1;
}
// where a bot should walk for it
export const wants = (p) => (st.at && G.mode == 'zombie' && wish(p) >= 0 ? st.at : null);
/** Host: one bot at a time buys. */
export function bots() {
  if (!api.rules() || !lull()) {
    return;
  }
  // late in the break one who could not get there buys from afar, or it would never spend a thing
  const late = api.D().until - G.time < 5;
  for (const p of G.players.values()) {
    const i = wish(p);
    if (i >= 0 && (late || (st.at && Math.hypot(p.p.x - st.at.x, p.p.z - st.at.z) < 5))) {
      return serve(p, i);
    }
  }
}
