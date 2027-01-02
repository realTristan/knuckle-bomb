// 2v2 and 3v3 (kinds duo and trio in list.ts): the rounds of a 1v1 for two teams. Last team standing takes the round,
// first to BEST rounds the match. No regen, no friendly fire, a fallen one watches a team mate.
// Shared with the 1v1: the judge (duel/judge.ts), the guns (duel/loadout.ts), getting ready (duel/places.ts) and the
// numbers (duel/state.ts). Sides, joining, host change, bots in empty places and results come from variants.ts.
//
// Every page keeps S, so any of them can go on as host. The host alone starts a round ('round') and ends it ('end').
// n is the round; a drawn one is played again under the same n with a new seed. score[] of the kit is rounds won.
// Careful: S.in (id: side) is who plays this round. Whoever is not in it (came late, a bot for somebody who left) is
// kept down on every page until the next one. A new field of S goes into fresh(), snapshot() and restore().

import { V, clamp } from '../core.ts';
import { RULE_IDS } from '../options.ts';
import { pay } from '../rules/score.ts';
import { ROUND_WON, ROUND as ROUND_PAY } from '../rules/end.ts';
import { loadFor, ruleNow, gunsOf } from '../duel/loadout.ts';
import { stand } from '../duel/places.ts';
import { decide, toss, REPLAYS } from '../duel/judge.ts';
import { BEST, COUNT, ROUND, END, SLOW, WHY } from '../duel/state.ts';
import { sidesOf, place } from './shared/places.ts';
import { build, draw, clearHud } from './squads/hud.ts';
import { drawMates, dropMates } from './squads/mates.ts';

const fresh = () => ({
  n: 0,
  phase: 'wait',
  at: 0,
  turn: 0,
  seed: 0,
  rule: 'all',
  in: {} as Record<string, number>,
  down: {} as Record<string, number>,
  dmg: [0, 0],
  ties: 0,
  win: -1,
  why: '',
  done: false,
});
export let S = fresh();
let X = null,
  G = null,
  load: string[] = [],
  endT = 0,
  waitT = 0;

// ---------- places ----------
// the far end of a side, team mates next to each other. The sides change ends each round
function spotOf(p) {
  const t = S.in[p.id] ?? X.team(p),
    end = (t + S.n) & 1,
    mine = sidesOf()[end],
    theirs = sidesOf()[1 - end],
    from = mine.at(end ? -1 : 0),
    to = theirs.at(end ? 0 : -1),
    yaw = Math.atan2(from.x - to.x, from.z - to.z),
    k = Object.keys(S.in)
      .filter((i) => S.in[i] == t)
      .sort()
      .indexOf(p.id),
    base = place(from);
  let at = base;
  if (k > 0) {
    // 2 m to one side, then the other. Where that is a wall or a drop, the next spawn of this end
    const off = (k & 1 ? 2.2 : -2.2) * Math.ceil(k / 2),
      q = place(V(from.x + Math.cos(yaw) * off, from.y, from.z - Math.sin(yaw) * off)),
      fits =
        Math.abs(q.y - base.y) < 1 && !G.world.solid?.(q.x, q.y + 0.5, q.z) && !G.world.solid?.(q.x, q.y + 1.8, q.z);
    at = fits ? q : place(mine[(end ? mine.length - 1 - k + mine.length : k) % mine.length]);
  }
  return { p: at, yaw };
}
function ready(p) {
  const s = spotOf(p);
  stand(p, { p: [s.p.x, s.p.y, s.p.z], yaw: s.yaw }, gunsOf(p, S.seed, S.rule, load), S.rule == 'onehit');
  p.st = {};
}

// ---------- a round ----------
function begin(d, late = false) {
  const now = fresh();
  Object.assign(now, { ties: S.ties, n: d.n, turn: d.turn, seed: d.seed, rule: d.rule, at: d.at, phase: 'ready' });
  for (const p of X.people()) {
    if (X.team(p) >= 0) {
      now.in[p.id] = X.team(p);
    }
  }
  S = now;
  load = loadFor(S.seed, S.rule);
  // the arena as good as new. Somebody who comes late was just told which blocks are gone, and keeps that
  const gone = late && G.world?.state?.();
  G.world?.rebuild?.(S.turn);
  if (gone) {
    G.world.setState(gone);
  }
  G.weapons?.clear?.();
  G.endsAt = S.at + ROUND;
  G.slow = 1;
  if (!late) {
    for (const p of X.people()) {
      if (p.id in S.in) {
        ready(p);
      }
    }
  }
}
// host: the next one
const next = () =>
  X.send('round', {
    n: S.phase == 'end' && S.win < 0 ? S.n : S.n + 1,
    v: [(Math.random() * 1e6) | 0, +(G.time + COUNT).toFixed(3), S.turn + 1],
    k: ruleNow(),
  });
const finish = (win: number, why: string) => X.send('end', { n: S.n, i: win + 1, k: why });

// host: splat, everybody down, or time out
function judge() {
  const sides = [0, 1].map((t) => Object.keys(S.in).filter((i) => S.in[i] == t));
  const r = decide(sides, S.down, S.dmg, Math.max(0, S.at + ROUND - G.time), G.time);
  if (!r) {
    return;
  }
  if (r.win >= 0) {
    finish(r.win, r.why);
  } else if (S.ties < REPLAYS) {
    finish(-1, 'draw');
  } else {
    finish(toss(S.seed + S.n), 'coin');
  }
}

// banner after a round, in the words of my side
function tell() {
  const mine = X.team(G.me),
    won = S.win == mine;
  let title = won ? 'Your team wins the round' : 'They win the round';
  if (mine < 0) {
    title = X.TEAMN[S.win] + ' wins the round';
  }
  const why = { time: 'Time up', coin: 'Coin toss' }[S.why] || '',
    point = Math.max(...X.score) == BEST - 1 ? 'Match point' : '';
  X.say(S.win < 0 ? 'Draw' : title, S.win < 0 ? 'Play it again' : [why, point].filter(Boolean).join(', '));
}

const ids = (v) => Object.entries(v && typeof v === 'object' ? v : {}).slice(0, 16);

export const mode = {
  still: () => S.phase == 'ready',
  /** '' while bots may move */
  rounds: () => (S.phase == 'ready' || S.phase == 'end' ? S.phase : ''),
  soon: () => S.phase == 'wait' || S.phase == 'ready',
  deadText: () => (S.phase == 'fight' ? 'Back next round' : ''),
  allow: () => S.phase == 'fight' || S.phase == 'wait',
  respawn(p) {
    if (S.phase == 'wait') {
      return undefined;
    }
    return S.phase == 'ready' && p.id in S.in && !(p.id in S.down) ? spotOf(p) : false;
  },
  start(x) {
    X = x;
    G = x.G;
    S = fresh();
    load = [];
    endT = waitT = 0;
    X.say(X.facts.name, 'Last team standing. First to ' + BEST);
  },
  stop() {
    S = fresh();
    clearHud();
    dropMates();
  },
  onDie(d) {
    if (S.phase == 'fight' && d.id in S.in) {
      S.down[d.id] ??= G.time;
    }
  },
  // every page adds up the same numbers
  onHurt(d) {
    const by = S.in[d.by],
      to = S.in[d.id];
    if (S.phase == 'fight' && by != null && to != null && by != to) {
      S.dmg[by] += clamp(+d.dmg || 0, 0, 100);
    }
  },
  update(dt) {
    if (G.phase != 'play' || !dt) {
      return;
    }
    const raw = G.raw || dt,
      host = X.host && !G.net?.settling;
    if (S.phase == 'wait') {
      const both = X.teams.every((l) => l.length);
      waitT = both ? waitT + raw : 0;
      if (host && waitT > (G.online ? 1.5 : 0.4)) {
        next();
      }
      return;
    }
    for (const p of X.people()) {
      if (p.id in S.in) {
        continue;
      }
      if (S.phase == 'ready' && X.team(p) >= 0) {
        // came during the countdown: still in time
        S.in[p.id] = X.team(p);
        if (G.mine(p)) {
          ready(p);
        }
      } else if (p.alive) {
        p.alive = false;
        p.respawnAt = G.time + 0.25;
      }
    }
    if (S.phase == 'ready') {
      if (G.time >= S.at) {
        S.phase = 'fight';
      }
    } else if (S.phase == 'fight') {
      // a broken line can swallow the news that somebody fell, and who left is down too
      for (const id in S.in) {
        if (G.players.get(id)?.alive !== true) {
          S.down[id] ??= G.time;
        }
      }
      if (host) {
        judge();
      }
    } else if ((endT -= raw) <= 0 && !S.done) {
      if (Math.max(...X.score) >= BEST) {
        S.done = true;
      } else if (host) {
        next();
      }
    }
  },
  over: () => (S.done ? { team: +(X.score[1] > X.score[0]) } : null),
  hud: (root) => build(root, X),
  draw() {
    draw(X, S);
    drawMates(X);
  },
  snapshot: () => ({ ...S, in: { ...S.in }, down: { ...S.down }, dmg: [...S.dmg] }),
  restore(s) {
    if (!s || !Number.isInteger(s.n) || s.n < S.n || !s.n || !['ready', 'fight', 'end'].includes(s.phase)) {
      return;
    }
    const at = clamp(+s.at || 0, G.time - ROUND - 5, G.time + COUNT + 1),
      same = s.n === S.n && s.seed === S.seed;
    if (!same) {
      begin(
        {
          n: s.n,
          turn: clamp(s.turn | 0, 1, 999),
          seed: s.seed | 0,
          rule: RULE_IDS.includes(s.rule) ? s.rule : 'all',
          at,
        },
        true,
      );
      // who plays and who is down: the host knows, I only just came
      S.in = Object.fromEntries(ids(s.in).filter(([, t]) => t === 0 || t === 1)) as Record<string, number>;
      S.down = Object.fromEntries(ids(s.down).map(([i, t]) => [i, +t || 0]));
      S.dmg = [0, 1].map((t) => clamp(+s.dmg?.[t] || 0, 0, 2000));
    }
    S.at = at;
    S.phase = s.phase;
    S.ties = clamp(s.ties | 0, 0, REPLAYS + 1);
    S.win = s.win === 0 || s.win === 1 ? s.win : -1;
    S.why = WHY.includes(s.why) ? s.why : '';
    S.done = !!s.done;
    endT = END;
    G.endsAt = S.at + ROUND;
  },
  on: {
    round(d) {
      const again = d.n === S.n && S.phase == 'end' && S.win < 0;
      if (
        !Number.isInteger(d.n) ||
        !(d.n > S.n || again) ||
        d.v?.length != 3 ||
        G.phase != 'play' ||
        !RULE_IDS.includes(d.k)
      ) {
        return;
      }
      begin({ n: d.n, seed: d.v[0] | 0, at: clamp(d.v[1], G.time, G.time + COUNT + 1), turn: d.v[2] | 0, rule: d.k });
    },
    end(d) {
      if (d.n !== S.n || (S.phase != 'ready' && S.phase != 'fight') || !WHY.includes(d.k)) {
        return;
      }
      S.phase = 'end';
      S.win = d.i === 1 || d.i === 2 ? d.i - 1 : -1;
      S.why = d.k;
      endT = END;
      if (S.win < 0) {
        S.ties++;
      } else {
        S.ties = 0;
        X.score[S.win] = Math.min(BEST, X.score[S.win] + 1);
        if (G.me in S.in) {
          pay(S.in[G.me] == S.win ? ROUND_WON : ROUND_PAY, 'round');
        }
      }
      for (const p of X.people()) {
        p.st = {};
      }
      G.slowmo(0.35, SLOW);
      if (S.why == 'coin') {
        X.sound('coin');
      } else if (S.win >= 0 && S.win == X.team(G.me)) {
        X.sound('crown');
      }
      tell();
    },
  },
};
export default mode;
