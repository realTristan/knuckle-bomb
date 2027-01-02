// The end of a match: the host sees it (checkEnd) and says 'over' with the ranks; every page builds its results, pays
// prizes into the save (finish), and the host starts the next one after RESULTS seconds (rematch).
// Careful: finish() runs once, because it also ends the play phase. Names and looks come from my own list, not the wire.
// bank() saves what was earned when somebody leaves or closes the tab mid match.
// Matches and wins count only when played.ts says so; kills are counted by stats.ts alone.

import { MOST as HEADS } from '../variants/list.ts';
import * as road from '../road.ts';
import { PAL } from '../core.ts';
import { played } from '../played.ts';
import { G, inHorror, inZombie, inMatch, fromHost, P, num, inDuel, R, RESULTS } from './common.ts';
import { ranks } from './score.ts';

// Only for you, when it is over. Somebody who stood around, or came for the last seconds, did not play it.
export const END = 10,
  PLACE = [40, 25, 15],
  ROUND_WON = 10,
  ROUND = 3,
  DUEL = 30,
  MODE_WON = 40,
  PLAYED = 40,
  TRIED = 5,
  MOST = 250;

// what you collected, again on top of it, for stronger bots
export const BONUS = { easy: 0, medium: 0.25, hard: 0.5 };

// How good the bots are now, as the room or my settings say.
export const levelNow = () => {
  const l = G.net?.level || G.save.data.set.bots;
  return l in BONUS ? l : 'medium';
};

// ---------- end, results, rematch ----------
// has this kind of game run its course? top is the best score
function timeUp(top: number) {
  if (inHorror()) {
    return G.horror.done;
  }
  if (inZombie()) {
    return G.zombies.s.phase == 'over';
  }
  return inMatch() && (top >= G.goal || G.time >= G.endsAt);
}

// Host, every frame.
export function checkEnd() {
  if (!G.isHost || G.phase != 'play') {
    return;
  }
  if (G.variant && inMatch()) {
    const o = G.variants.end();
    if (o) {
      G.send('over', {
        ...o,
        ranks: ranks()
          .slice(0, HEADS)
          .map((p) => ({ id: p.id, score: p.score, splats: p.splats, deaths: p.deaths })),
      });
    }
    return;
  }
  let top = 0;
  for (const p of G.players.values()) {
    top = Math.max(top, p.score);
  }
  if (!timeUp(top)) {
    return;
  }
  G.send('over', {
    ranks: ranks()
      .slice(0, HEADS)
      .map((p) => ({ id: p.id, score: p.score, splats: p.splats, deaths: p.deaths })),
  });
}

// did I win? every kind of game has its own answer
function didWin(v: { win: string[] } | null, place: number, players: number) {
  if (v) {
    return v.win.includes(G.me);
  }
  if (inHorror()) {
    return !!G.horrorWon?.();
  }
  if (inZombie()) {
    return !!G.escape?.result()?.me;
  }
  return place == 1 && players > 1;
}

// Everybody: the host says it is over.
export function onOver(d, from) {
  if ((!inMatch() && !inHorror() && !inZombie()) || G.phase != 'play' || !fromHost(from) || !Array.isArray(d.ranks)) {
    return;
  }
  // names and looks come from our own list
  const list = [];
  for (const r of d.ranks.slice(0, HEADS)) {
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
  const place = list.findIndex((r) => r.id == G.me) + 1;
  const v = G.variant
    ? {
        win: Array.isArray(d.win) ? d.win : [],
        team: num(d.team, -1),
        score: [...G.variants.score],
        name: G.variants.name,
      }
    : null;
  // whoever won stands on top
  if (v) {
    list.sort((a, b) => v.win.includes(b.id) - v.win.includes(a.id) || b.score - a.score);
  }
  finish(list, didWin(v, place, list.length), place > 0, v);
}

// the extra for winning or placing: a mode of its own, a 1v1, or the first three of a match
function prizeOf(v, won: boolean, place: number, players: number) {
  if (v) {
    return won ? MODE_WON : 0;
  }
  if (inDuel()) {
    return won && !R.duel?.left ? DUEL : 0;
  }
  if (inZombie() || place >= players) {
    return 0;
  }
  return Math.round((PLACE[place - 1] || 0) * Math.min(1, G.goal / 150));
}

// the results of a match or a duel. Counts once, because it also ends the play phase
export function finish(list, won, mine, v = null) {
  if (G.phase != 'play') {
    return;
  }
  G.phase = 'results';
  for (const p of G.players.values()) {
    p.firing = p.jet = false;
  }
  R.resT = RESULTS;
  R.shown = false;
  const place = list.findIndex((r) => r.id == G.me) + 1;
  const s = G.save.data,
    got = R.take.got,
    parts = [],
    from = s.bananas - got;
  if (mine) {
    if (played()) {
      s.matches++;
      if (won) {
        s.wins++;
      }
    }
    // leaving and coming back, or doing nothing, pays nothing extra
    if (R.take.t > PLAYED && got >= TRIED) {
      const prize = prizeOf(v, won, place, list.length);
      parts.push(['Finish', END]);
      if (prize) {
        parts.push([inDuel() || v ? 'Win' : ['1st', '2nd', '3rd'][place - 1], prize]);
      }
      const l = levelNow(),
        more =
          inZombie() || [...G.players.values()].some((p) => p.bot && !p.dummy)
            ? Math.round((got + END + prize) * BONUS[l])
            : 0;
      if (more) {
        parts.push([l == 'hard' ? 'Hard' : 'Medium', more]);
      }
      for (const [, n] of parts) {
        road.earn(n);
      }
    }
    G.save.write();
  }
  R.results = {
    kind: v,
    ranks: list,
    winner: list[0]?.id ?? null,
    place,
    won,
    splats: R.mySplats,
    take: { from, got, parts, total: s.bananas - from },
    next: RESULTS,
  };
  R.mySplats = 0;
  G.slowmo(0.2, 1.1);
  G.audio?.play?.(won ? 'win' : 'lose', { own: 1 });
}

// Each frame on the results: open the screen, then the host starts again.
export function tickResults() {
  // no new match under somebody who looks at what just opened. Online it cannot wait
  if (G.screen && G.screen != 'results' && !G.online) {
    return;
  }
  if (G.replay?.busy()) {
    return;
  } // the play of the match comes first
  R.resT -= G.raw || G.dt || 0;
  if (R.results) {
    R.results.next = Math.max(0, Math.ceil(R.resT));
  }
  // let the winning splat play out first
  if (!R.shown && R.resT < RESULTS - 1.4) {
    R.shown = true;
    if (G.screen != 'results') {
      G.setScreen('results');
    }
  }
  if (R.resT <= 0 && G.isHost) {
    rematch();
  }
}

// G.start makes a clean match, online the net module passes it on. Only the host may skip the wait
export function rematch() {
  if ((!inMatch() && !inDuel() && !inHorror() && !inZombie()) || G.phase != 'results') {
    return;
  }
  // the map that was voted for, and in a private room Again from a guest means ready (src/party.ts)
  if (G.isHost) {
    G.maps.go(G.mode, G.party?.nextMap());
  } else if (!G.party?.again()) {
    G.ui?.toast?.('Waiting for the host', PAL.cyan);
  }
}

// left in the middle of a match, or closed the tab: keep what was earned
export function bank() {
  if (!R?.mySplats && !R?.take.got) {
    return;
  }
  G.save.write();
}
