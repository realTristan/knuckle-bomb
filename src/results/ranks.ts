// Who came where, per kind of game, as one list of rows for the ranking and the stage.

import { G } from './ctx.ts';

// ---------- who came where ----------
export function ranksNow() {
  if (G.mode == 'duel' && !G.cup?.on) {
    return duelRanks();
  }
  if (G.mode == 'zombie') {
    return zombieRanks();
  }
  const r = G.rules?.results,
    l =
      (Array.isArray(r) ? r : r?.ranks) ||
      G.rules?.ranks?.() ||
      [...G.players.values()].sort((a, b) => b.score - a.score);
  return l.map((x) => {
    const p = typeof x === 'object' ? x : { id: x },
      live = G.players.get(p.id);
    return {
      id: p.id,
      name: p.name || live?.name || 'Monke',
      score: p.score ?? p.n ?? live?.score ?? 0,
      splats: p.splats ?? live?.splats ?? 0,
      deaths: p.deaths ?? live?.deaths ?? 0,
      look: p.look || live?.look || { char: 0, fit: 0, skin: 0 },
    };
  });
}
// in Zombies everybody is on one side, so the splats alone give the order
function zombieRanks() {
  const n = G.zombies?.s?.splats || {};
  return [...G.players.values()]
    .filter((p) => !p.dummy)
    .map((p) => ({ id: p.id, name: p.name, look: p.look, score: n[p.id] | 0, deaths: p.deaths | 0 }))
    .sort((a, b) => b.score - a.score);
}
// the two of a 1v1: rounds first, then damage
function duelRanks() {
  const r = G.rules?.results,
    D = G.rules?.duel || {},
    l = r?.ranks || [...G.players.values()].filter((p) => !p.dummy),
    w = r?.winner;
  return l
    .map((x) => {
      const live = G.players.get(x.id);
      return {
        id: x.id,
        name: x.name || live?.name || 'Monke',
        look: x.look || live?.look || { char: 0, fit: 0, skin: 0 },
        splats: x.splats ?? live?.splats ?? 0,
        deaths: x.deaths ?? live?.deaths ?? 0,
        score: x.rounds ?? D.wins?.[x.id] ?? 0,
        dmg: Math.round(x.dmg ?? D.total?.[x.id] ?? D.dmg?.[x.id] ?? 0),
      };
    })
    .sort((a, b) => Number(b.id == w) - Number(a.id == w) || b.score - a.score || b.dmg - a.dmg);
}
