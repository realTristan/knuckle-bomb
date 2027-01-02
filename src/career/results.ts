// The rank box on the results screen: what the match was worth, counted up, and the new rank. Read src/career.ts first.
// match.ts hands it the report of ranks.after(), career.ts calls count() every frame while the results are up.
//
// Careful: report.seen keeps the counting and the party from playing twice when the results are drawn again.
import { G } from '../core.ts';
import * as ranks from '../ranks.ts';
import { calm } from '../comfort.ts';
import { el } from '../locker/dom.ts';
import { badge } from './badge.ts';
import { data } from './who.ts';
import { openPrestige } from './page.ts';
const { RANKS, rankOf } = ranks;

/** seconds before the points start to move, and how long they take */
const WAIT = 0.5,
  COUNT = 1.2;
// ---------- the panel on the results ----------
const STREAK_WORDS = { win: 'wins in a row', ko: 'knockouts in one life' };
// report: what the last match changed. show: where it is on its way up or down
/** what the last match changed, and where the counting up of it is */
let report = null,
  show = null;
// a match that counts for no rank says why, or a long evening of it looks broken
let reason = '';
export const why = (text: string) => {
  reason = text;
};
/** A new match: nothing of the old one is shown again. */
export const forget = () => {
  report = show = null;
  reason = '';
};
/** The points of the match that just ended, to show on the results. */
export const tell = (r) => {
  report = r;
};
/** Fill the rank box of the results. */
export function panel(box) {
  // only what changed
  const none = !report || (report.from == report.pts && report.up == null && !report.streaks.length);
  box.hidden = none && !reason;
  box.parentElement.classList.toggle('ranked', !box.hidden);
  show = null;
  if (none && reason) {
    box.replaceChildren(el('p', 'rk-why', reason));
    return;
  }
  if (box.hidden) {
    return;
  }
  const head = el('div', 'rkhead'),
    info = el('div'),
    face = el('span', 'face'),
    label = el('b'),
    bar = el('span', 'bar'),
    fill = el('i'),
    list = el('ul');
  bar.append(fill);
  info.append(label, bar);
  const d = report.pts - report.from;
  head.append(face, info, el('b', d < 0 ? 'rk-d less' : 'rk-d', (d < 0 ? '' : '+') + d));
  const line = (name, n?) => {
    const li = el('li');
    li.append(el('span', '', name));
    if (n != null) {
      li.append(el('b', n < 0 ? 'less' : '', (n < 0 ? '' : '+') + n));
    }
    return li;
  };
  list.append(
    ...report.lines.map(([name, n]) => line(name, n)),
    ...report.streaks.map((s) => {
      const li = line(`New best: ${s.n} ${STREAK_WORDS[s.k] || 'days in a row'}`);
      li.className = 'best';
      return li;
    }),
  );
  box.replaceChildren(head, list);
  // Kong reached and another prestige to be had: said once, when it happens
  if (report.up == ranks.KONG && ranks.canPrestige(data())) {
    const row = el('div', 'pr-tell'),
      go = el('button', 'btn yel', 'Prestige');
    go.type = 'button';
    go.dataset.snd = 'open';
    go.onclick = openPrestige;
    row.append(el('span', '', 'You can prestige now'), go);
    box.insertBefore(row, list);
  }
  show = { box, face, label, fill, t: report.seen || calm ? WAIT + COUNT : 0, shown: -1, heard: 0, up: report.seen };
  report.seen = true;
  count(0);
}
// straight to the new points
export function rush() {
  if (show) {
    show.t = Math.max(show.t, WAIT + COUNT);
    count(0);
  }
}
export function count(raw) {
  // no rank box on this screen (nothing changed, or a match without rank)
  if (!show || !report) {
    return;
  }
  const q = show,
    { from, pts } = report;
  q.t = Math.min(q.t + raw, WAIT + COUNT + 2);
  const k = Math.max(0, Math.min(1, (q.t - WAIT) / COUNT)),
    n = Math.round(from + (pts - from) * (1 - (1 - k) ** 2));
  if (n == q.shown) {
    return;
  }
  const r = rankOf(n);
  if (q.shown >= 0 && performance.now() - q.heard > 70) {
    q.heard = performance.now();
    G.audio?.play?.('tap', { own: 1, pitch: 1 + k });
  }
  q.shown = n;
  if (q.at !== r.label) {
    q.at = r.label;
    q.face.innerHTML = badge(r.i, r.step, data().rank.pr);
    q.label.textContent = r.label;
  }
  q.fill.style.transform = `translateX(${(r.into - 1) * 100}%)`;
  if (report.up != null && r.i >= report.up && !q.party) {
    celebrate(q);
  }
}
function celebrate(q) {
  q.party = true;
  q.box.classList.add('ranup');
  q.label.textContent = 'New rank: ' + RANKS[report.up].name;
  if (q.up || calm) {
    return;
  }
  G.audio?.play?.('levelup', { own: 1 });
  G.audio?.play?.('crown', { own: 1 });
  for (const x of [-6, 0, 6]) {
    G.fx?.confetti?.(G.V(x, 60, 1));
  }
}
// whatever opens waits until the new points have landed
export const busy = () => G.screen == 'results' && !!show && show.t < WAIT + COUNT + (report.up != null ? 1.2 : 0);
