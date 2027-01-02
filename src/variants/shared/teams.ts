// Who is on which side. The host decides (sort) and says so with `vteam` now and then; every page keeps the answer (onTeam).
// Used by all team kinds through X.team/X.foe and by everybody else through G.variants.team/foe.
// Careful: a guest only learns its side from the message, which is why it respawns again when it hears (late joiners too).
import { MOST } from '../list.ts';
import { team, G, X, P, told, tellT, setTold, setTellT, score, fromHost, TEAMN } from './state.ts';

// ---------- teams ----------
export const teamOf = (p) => {
  const i = typeof p === 'string' ? p : p?.id;
  return team.has(i) ? team.get(i) : -1;
};
// Everybody but dummies
export const people = () => [...G.players.values()].filter((p) => !p.dummy);
// Whether a may hurt b
export const foe = (a, b) => a !== b && !(X?.sides && teamOf(a) >= 0 && teamOf(a) == teamOf(b));
// host: everybody has a side, people are spread first and bots even it out
export function sort() {
  if (!X?.sides) {
    return;
  }
  const l = people(),
    n = [0, 0],
    h = [0, 0],
    put = (p, t) => {
      team.set(p.id, t);
      n[t]++;
      if (!p.bot) {
        h[t]++;
      }
    };
  for (const i of [...team.keys()]) {
    if (!P(i)) {
      team.delete(i);
    }
  }
  for (const p of l) {
    if (team.has(p.id)) {
      n[team.get(p.id)]++;
      if (!p.bot) {
        h[team.get(p.id)]++;
      }
    }
  }
  // 2v2 and 3v3: what each one picked in the lobby goes first, as long as that side has room
  const size = X.facts.size | 0;
  for (const p of l) {
    const want = size ? G.net?.sideOf?.(p.id) : -1;
    if (!p.bot && !team.has(p.id) && (want === 0 || want === 1) && h[want] < size) {
      put(p, want);
      // a bot that already sat there makes room
      const b = n[want] > size && l.find((q) => q.bot && team.get(q.id) === want);
      if (b) {
        team.set(b.id, 1 - want);
        n[want]--;
        n[1 - want]++;
      }
    }
  }
  for (const p of l) {
    if (!p.bot && !team.has(p.id)) {
      put(p, h[0] != h[1] ? +(h[0] > h[1]) : +(n[0] > n[1]));
    }
  }
  for (const p of l) {
    if (!team.has(p.id)) {
      put(p, +(n[0] > n[1]));
    }
  }
  for (let i = 0; i < 4 && Math.abs(n[0] - n[1]) > 1; i++) {
    const big = +(n[1] > n[0]),
      b =
        l.find((p) => p.bot && team.get(p.id) == big) ||
        (h[big] > h[1 - big] + 1 && (!size || n[big] > size) ? l.findLast((p) => team.get(p.id) == big) : null);
    if (!b) {
      break;
    }
    n[big]--;
    n[1 - big]++;
    team.set(b.id, 1 - big);
    if (!b.bot) {
      h[big]--;
      h[1 - big]++;
    }
  }
  const sig = l
    .map((p) => p.id + team.get(p.id))
    .sort()
    .join();
  // said again now and then: a page that was still starting the round over missed it
  if (sig == told && G.time < tellT) {
    return;
  }
  setTold(sig);
  setTellT(G.time + 3);
  G.send('vteam', {
    a: l
      .filter((p) => !team.get(p.id))
      .map((p) => p.id)
      .slice(0, MOST),
    b: l
      .filter((p) => team.get(p.id))
      .map((p) => p.id)
      .slice(0, MOST),
  });
  for (const t of [0, 1]) {
    G.send('vpoint', { t, n: score[t] });
  }
}
// The host's team lists arrived (`vteam`)
export function onTeam(d, from) {
  if (!X || !fromHost(from)) {
    return;
  }
  const was = new Map(team);
  team.clear();
  for (const i of d.a) {
    team.set(i, 0);
  }
  for (const i of d.b) {
    team.set(i, 1);
  }
  // I only hear now which side I am on, so I start again from there: at the start, or as a late joiner
  let changed = false;
  for (const p of G.players.values()) {
    if (was.get(p.id) == team.get(p.id)) {
      continue;
    }
    changed = true;
    if (G.mine(p) && G.phase == 'play' && (G.time < 4 || !was.has(p.id))) {
      p.alive = false;
      G.rules.respawn(p);
    }
  }
  if (changed) {
    G.local('teams');
  }
  const mine = team.get(G.me);
  if (was.get(G.me) != null && mine != null && was.get(G.me) != mine && G.time >= 4) {
    G.ui?.toast?.(`You are on ${TEAMN[mine]} now`);
  }
}
