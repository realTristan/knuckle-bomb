// comeback, leadChange and finalRush run on every page from the score. fill, wiped and hook are host only.
// Careful: hook() listens to `score` once per page and checks that team match is the kind running.
import { clamp } from '../../core.ts';
import {
  total,
  low,
  BEHIND,
  setLow,
  CAUGHT,
  X,
  mineTeam,
  G,
  lead,
  setLead,
  rush,
  RUSH_TIME,
  GOAL,
  RUSH_AT,
  setRush,
  meter,
  wild,
  FRENZY,
  wipeT,
  setWipeT,
  WIPE_EVERY,
  WIPE,
  worth,
  fromHost,
} from './state.ts';

// ---------- callouts, worked out on every page from the score ----------
// one side is far behind: it gets a hand until it has nearly caught up
export function comeback(dt) {
  const d = total(0) - total(1),
    was = low;
  if (low < 0 && Math.abs(d) >= BEHIND) {
    setLow(d > 0 ? 1 : 0);
  } else if (low >= 0 && (low ? d : -d) < CAUGHT) {
    setLow(-1);
  }
  if (low >= 0 && was < 0) {
    X.say('Comeback time', low == mineTeam() ? 'Your kills pay more' : 'Their kills pay more');
  }
  if (low < 0 || G.net?.opts.strk === false) {
    return;
  }
  // the banana meter creeps up for them. It still takes a hit to fill it
  for (const p of G.players.values()) {
    if (p.alive && !p.dummy && G.mine(p) && !p.power && X.team(p) === low && p.meter < 98) {
      p.meter = Math.min(98, p.meter + dt * 2);
    }
  }
}
// only a clear lead counts, so that it does not flip all the time
export function leadChange() {
  const d = total(0) - total(1);
  if (Math.abs(d) < 15) {
    return;
  }
  const now = d > 0 ? 0 : 1;
  if (now === lead) {
    return;
  }
  if (lead >= 0) {
    X.sound(now == mineTeam() ? 'crown' : 'siren');
  }
  setLead(now);
}
// Near the end bananas count double
export function finalRush() {
  if (rush || G.time < 5 || (G.endsAt - G.time > RUSH_TIME && Math.max(total(0), total(1)) < GOAL * RUSH_AT)) {
    return;
  }
  setRush(true);
  X.say('Double bananas', 'Finish them!');
  X.sound('siren');
  G.fx?.shake?.(0.4);
}

// ---------- the host ----------
function tellMeter(t) {
  X.send('tm', { i: t, n: Math.round(meter[t]) });
}
// Host: moves a team meter and starts the frenzy
export function fill(t, n) {
  if (wild(t)) {
    return;
  }
  meter[t] = clamp(meter[t] + n, 0, 100);
  if (meter[t] < 100) {
    return tellMeter(t);
  }
  meter[t] = 0;
  tellMeter(t);
  X.send('tfz', { i: t, n: FRENZY });
}
// the whole other side down at once
export function wiped(t) {
  if (G.time < wipeT) {
    return;
  }
  let n = 0;
  for (const p of G.players.values()) {
    if (!p.dummy && X.team(p) === 1 - t) {
      if (p.alive) {
        return;
      }
      n++;
    }
  }
  if (n < 3) {
    return;
  }
  setWipeT(G.time + WIPE_EVERY);
  X.point(t, WIPE * worth(t));
  X.send('tw', { i: t });
}
let hooked = null;
// Host: counts every score for its team, listens once per page
export function hook(mode) {
  if (hooked === G) {
    return;
  }
  hooked = G;
  G.on('score', (d, from) => {
    if (G.variant !== mode || !X.host || !fromHost(from) || d.why == 'played') {
      return;
    }
    const p = G.players.get(d.id),
      t = p ? X.team(p) : -1;
    if (t >= 0 && Number.isFinite(d.n)) {
      X.point(t, d.n * worth(t));
    }
  });
}
