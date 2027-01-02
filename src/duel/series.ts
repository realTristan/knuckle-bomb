// Best of three against the same opponent, and the Rematch button. series lives here because a rematch makes D new.

import { D, G, on, P, tools } from './state.ts';

// Best of three against the same one. It lives here, as a rematch makes everything else new.
// key: who. me, him: matches won. bot: the same bot comes back
export let series = null;

// Count a finished duel into the series.
export function tally() {
  const him = D.ids.find((id) => id !== G.me),
    w = D.who[him];
  if (D.set || D.left || !w || !D.ids.includes(G.me) || !D.ids.includes(D.win)) {
    return;
  }
  const key = w.bot ? 'b:' + w.name : 'p:' + him;
  if (!series || series.key != key || series.me > 1 || series.him > 1) {
    series = { key, me: 0, him: 0, bot: w.bot ? { name: w.name, look: { ...w.look } } : null };
  }
  series[D.win == G.me ? 'me' : 'him']++;
  D.set = { me: series.me, him: series.him, over: series.me > 1 || series.him > 1 };
}

// A rematch against a bot brings the same bot.
export function sameBot() {
  const b = series?.bot && [...G.players.values()].find((p) => p.bot && !p.dummy);
  if (!b) {
    return;
  }
  b.name = series.bot.name;
  Object.assign(b.look, series.bot.look);
}

// after a 1v1 against a person: when both have pressed Rematch it starts at once
export function press() {
  if (on() && D && G.phase == 'results' && !D.again[G.me]) {
    G.send('dagain', { id: G.me });
  }
}

// The other one wants a rematch.
export function onAgain(d, from) {
  if (!on() || !D || G.phase != 'results' || !D.ids.includes(d.id) || P(d.id)?.owner !== from) {
    return;
  }
  D.again[d.id] = true;
  if (G.isHost && D.ids.every((id) => !P(id) || P(id).bot || D.again[id])) {
    tools.rematch();
  }
}

// leaving the 1v1 ends the best of three
export const forgetSeries = () => {
  series = null;
};
