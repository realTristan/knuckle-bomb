// The state of a match for a late joiner or somebody who loaded again, sent inside 'init' (net/sync.ts).
// Every part of the state that lasts must be in snapshot() and restore(). A new host ignores restore (it knows better),
// and nobody takes over hp or life of their own players.

import { MOST } from '../variants/list.ts';
import * as duel from '../duel.ts';
import { arr, clamp, WEAPONS } from '../core.ts';
import { R, G, inDuel, P, num, RESULTS, inMatch, inHorror, inZombie, isPos } from './common.ts';
import { freshPlayer, freshGold } from './fresh.ts';
import { STATUS } from './status.ts';
import { CRATE_EVERY, MAX_CRATES } from './golden.ts';
import { crownCheck } from './score.ts';

// ---------- late joiners ----------
const KEEP = ['score', 'splats', 'deaths', 'streak', 'hp', 'maxHp', 'alive', 'king'];

// The host's side: plain data only.
export function snapshot() {
  const g = R.golden,
    players = {};
  for (const p of G.players.values()) {
    const o = (players[p.id] = { crown: p.crown, p: arr(p.p), dead: Math.max(0, p.respawnAt - G.time), st: {} });
    for (const k of KEEP) {
      o[k] = p[k];
    }
    for (const k in p.st) {
      o.st[k] = p.st[k] - G.time;
    }
  }
  return {
    time: G.time,
    endsAt: G.endsAt,
    golden: { state: g.state, id: g.id, p: arr(g.p), t: g.t },
    nextCrate: R.nextCrate,
    crates: [...R.crates.values()].map((c) => ({ ...c })),
    players,
    duel: duel.snapshot(),
    variant: G.variants.snapshot(),
    horror: G.horror?.snapshot(),
    zombie: G.zombies?.snapshot(),
    results: G.phase == 'results' && R.results && !inDuel() ? resultsNow() : null,
  };
}

// for somebody who comes while the results are up
function resultsNow() {
  const { kind: k, ranks: l, winner } = R.results;
  return {
    ranks: l.map((r) => ({ id: r.id, score: r.score, splats: r.splats, deaths: r.deaths })),
    kind: k && { win: k.win, team: k.team, score: k.score },
    winner,
    left: Math.max(0, R.resT),
  };
}

function showResults(d) {
  const list = [];
  for (const r of d.ranks.slice(0, MOST)) {
    const p = P(r?.id);
    if (p) {
      list.push({
        id: p.id,
        name: p.name,
        bot: p.bot,
        look: { ...p.look },
        score: num(r.score),
        splats: num(r.splats),
        deaths: num(r.deaths),
      });
    }
  }
  const k = d.kind,
    bananas = G.save.data.bananas;
  G.phase = 'results';
  R.resT = clamp(num(d.left), 0, RESULTS + 2);
  R.shown = false;
  R.results = {
    kind: k
      ? {
          win: Array.isArray(k.win) ? k.win : [],
          team: num(k.team, -1),
          score: Array.isArray(k.score) ? k.score : [],
          name: G.variants.name,
        }
      : null,
    ranks: list,
    winner: d.winner ?? null,
    place: 0,
    won: false,
    splats: 0,
    take: { from: bananas, got: 0, parts: [], total: 0 },
    next: Math.ceil(R.resT),
  };
}

// The newcomer's side.
export function restore(s) {
  if (!s || typeof s !== 'object' || (!inMatch() && !inDuel() && !inHorror() && !inZombie())) {
    return;
  }
  // a new host already knows everything and must not go back to an older copy
  if (G.isHost) {
    return;
  }
  G.time = Math.max(0, num(s.time));
  G.endsAt = num(s.endsAt, 300);
  for (const id in s.players || {}) {
    const p = P(id),
      o = s.players[id];
    if (!p || !o || typeof o !== 'object') {
      continue;
    }
    const own = G.mine(p);
    if (p.safe === undefined) {
      freshPlayer(p);
    }
    for (const k of KEEP) {
      if (typeof o[k] === typeof p[k] && !(own && ['hp', 'maxHp', 'alive', 'king'].includes(k))) {
        p[k] = o[k];
      }
    }
    p.crown = !!o.crown;
    if (own) {
      continue;
    }
    if (isPos(o.p)) {
      p.p.fromArray(o.p);
    }
    p.respawnAt = G.time + num(o.dead);
    p.st = {};
    for (const k in o.st || {}) {
      if (Object.hasOwn(STATUS, k)) {
        p.st[k] = G.time + clamp(num(o.st[k]), 0, STATUS[k]);
      }
    }
  }
  if (inDuel()) {
    return duel.restore(s.duel);
  }
  if (inHorror()) {
    return G.horror.restore(s.horror);
  }
  if (inZombie()) {
    G.zombies.restore(s.zombie);
  }
  if (G.variant) {
    G.variants.restore(s.variant);
  }
  const g = s.golden || {};
  R.golden = freshGold();
  if (['ground', 'held'].includes(g.state) && isPos(g.p)) {
    Object.assign(R.golden, { state: g.state, id: g.id ?? null, t: num(g.t) });
    R.golden.p.fromArray(g.p);
    for (const p of G.players.values()) {
      p.golden = g.state == 'held' && p.id === g.id;
    }
  }
  R.nextCrate = num(s.nextCrate, G.time + CRATE_EVERY);
  R.crates.clear();
  for (const c of (s.crates || []).slice(0, MAX_CRATES + 1)) {
    if (!Object.hasOwn(WEAPONS, c?.k)) {
      continue;
    }
    R.crates.set(c.i, { i: c.i, x: num(c.x), z: num(c.z), y: num(c.y), t: num(c.t), k: c.k, down: !!c.down });
  }
  crownCheck();
  if (Array.isArray(s.results?.ranks) && G.phase == 'play') {
    showResults(s.results);
  }
}
