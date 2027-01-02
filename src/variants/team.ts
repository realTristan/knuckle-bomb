// Team match, 4 against 4: every banana counts for the team, first team to GOAL.
// Kills fill the team meter, a full one is a frenzy for the whole side. At the end everything counts double.
// The host adds every banana to the team score and runs the meters, the kit tells everybody and late joiners.
// The parts are in team/. Only the host adds to the team score (X.point).
import { V, clamp } from '../core.ts';
import {
  low,
  rush,
  lead,
  setLow,
  setLead,
  setRush,
  setWipeT,
  setSparkT,
  meter,
  until,
  X,
  setXState,
  G,
  setGState,
  GOAL,
  hud,
  setHud,
  wild,
  DRAIN,
  FILL,
  friendNear,
  total,
  FRENZY,
} from './team/state.ts';
import { hook, comeback, leadChange, finalRush, fill, wiped } from './team/play.ts';
import { sparks, frenzy, onWipe } from './team/events.ts';
import { build, draw } from './team/hud.ts';

function clear() {
  setLow(setLead(-1));
  setRush(false);
  setWipeT(setSparkT(0));
  meter.fill(0);
  until.fill(0);
}
export const mode = {
  plain: true,
  start(x) {
    setXState(x);
    setGState(x.G);
    hook(mode);
    clear();
    X.say('Team match', 'First team to ' + GOAL + ' wins');
  },
  stop() {
    hud?.root.replaceChildren();
    setHud(null);
    clear();
  },
  update(dt) {
    if (G.phase != 'play' || !dt) {
      return;
    }
    comeback(dt);
    leadChange();
    finalRush();
    sparks(dt);
  },
  pace: (p) => (X && wild(X.team(p)) ? 1.25 : 1),
  onDie(d) {
    const p = G.players.get(d.id),
      k = d.by != null && d.by !== d.id ? G.players.get(d.by) : null;
    if (!p || p.dummy) {
      return;
    }
    const t = X.team(p);
    if (X.host && t >= 0) {
      if (!wild(t) && meter[t]) {
        fill(t, -DRAIN);
      }
      wiped(1 - t);
    }
    if (!k || !X.foe(k, p)) {
      return;
    }
    const kt = X.team(k);
    if (X.host && kt >= 0) {
      fill(kt, FILL * (kt === low ? 1.5 : 1));
    }
    const together = friendNear(k),
      more = (together ? 1 : 0) + (kt === low ? 2 : 0);
    if (!more) {
      return;
    }
    if (k.id === G.me && Array.isArray(d.p)) {
      G.fx?.pop?.((together ? 'Together +' : 'Comeback +') + more, V(d.p[0], d.p[1] + 1.8, d.p[2]), 24, X.TEAMC[kt]);
    }
    if (X.host) {
      X.add(k.id, more, d.p);
    }
  },
  over(late) {
    const a = total(0),
      b = total(1);
    if (!late && a < GOAL && b < GOAL) {
      return null;
    }
    return { team: a == b ? -1 : +(b > a) };
  },
  hud: build,
  draw,
  // said: the news a late joiner has missed and must not hear as new
  snapshot: () => ({
    v: [...meter.map(Math.round), ...until.map((t) => Math.max(0, Math.ceil(t - G.time)))],
    said: [low, rush, lead],
  }),
  restore(s) {
    const v = s?.v;
    if (!Array.isArray(v) || v.length != 4 || !v.every(Number.isFinite)) {
      return;
    }
    for (let t = 0; t < 2; t++) {
      meter[t] = clamp(v[t], 0, 100);
      until[t] = G.time + clamp(v[t + 2], 0, FRENZY);
    }
    if (Array.isArray(s.said)) {
      setLow([0, 1].includes(s.said[0]) ? s.said[0] : -1);
      setRush(!!s.said[1]);
      setLead([0, 1].includes(s.said[2]) ? s.said[2] : -1);
    }
  },
  on: {
    tm(d) {
      if (d.i === 0 || d.i === 1) {
        meter[d.i] = clamp(d.n | 0, 0, 100);
      }
    },
    tfz: frenzy,
    tw: onWipe,
  },
};
export default mode;
