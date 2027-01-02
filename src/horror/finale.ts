// Horror: the last half minute of a hunt. The way out opens whatever was done, the monster is faster and smells runners.
// Every screen works it out from the clock (D.at), so nothing is sent. Called every frame by horror.ts update.
import { D, HUNT, G, PANIC, sound, SMELL, runners, role } from './state.ts';
import * as hud from './hud.ts';
import * as noise from './noise.ts';

// ---------- the last half minute ----------
// The way out breaks open whatever was done, the monster is wild and smells whoever is not inside something.
// Every page works it out from the clock, so nothing is sent
export function endgame() {
  const left = D.at + HUNT - G.time;
  if (D.phase != 'hunt' || left > PANIC) {
    return;
  }
  if (!D.panic) {
    D.panic = true;
    D.smell = G.time + 2;
    G.audio?.play?.('siren', { own: true, vol: 0.6 });
    if (!D.open && D.exit) {
      sound('gate', { own: true });
    }
    hud.panic();
  }
  // said again each time: a late page may have counted the jobs after
  if (D.exit) {
    D.open = true;
  }
  if (G.time >= D.smell) {
    D.smell = G.time + SMELL;
    for (const q of runners()) {
      const h = D.hides[D.in[q.id]];
      if (!h) {
        D.seen[q.id] = G.time + 1.5;
        continue;
      }
      // it smells them in there too: the place rings out
      noise.add(h.p, 2, q.id);
      if (q.id === G.me) {
        G.ui?.toast?.('It smells you', G.PAL.yel);
      }
    }
    if (D.monster === G.me || role(G.me) == 'runner') {
      sound('sniff', { own: true });
    }
  }
  const s = Math.ceil(left);
  if (s <= 10 && s > 0 && s != D.tick) {
    D.tick = s;
    G.audio?.play?.('countdown', { own: true });
  }
}
