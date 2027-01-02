// The Name tab of the locker: the text of your name, its style and your title. Read src/locker.ts first.
// names.ts has the lists and paints a name. The choice goes to save.tag and save.title and from there with your look.
//
// Careful: a name is typed by a person, only ever set as text (el), never as HTML.
import { G } from '../core.ts';
import { owns, priceOf, presOf, creOf, betaOf, listed } from '../road.ts';
import * as beta from '../beta.ts';
import { ROMAN } from '../prestige.ts';
import { openPrestige } from '../career.ts';
import { STYLES, TITLES, ownsTitle, titleGoal, titleOf, paint as paintName } from '../names.ts';
import { SEASONAL } from '../season.ts';
import { calm } from '../comfort.ts';
import { dress } from './stage.ts';
import { refresh } from './refresh.ts';
import { wear } from './choose.ts';
import { el } from './dom.ts';
import { S, LOCK, TICK, BANANA, type Card } from './state.ts';

/** the two halves of the tab */
export const PARTS = [
  ['tag', 'Style'],
  ['title', 'Title'],
];

// a name on a card. Its longest word must fit on one line, style.css makes it smaller when it does not
export function label(t: string) {
  const e = el('span', 'cname', t);
  const longest = Math.max(
    1,
    ...String(t)
      .split(' ')
      .map((w) => w.length),
  );
  e.style.setProperty('--n', String(longest));
  return e;
}
// [place in the list, name, is it yours, what it takes]
function entries(d) {
  return S.part == 'tag'
    ? STYLES.map((s, i) => [i, s[0], owns('tag', i), priceOf('tag:' + i).toLocaleString('en-US')])
    : TITLES.map((t, i) => [i, t[0], ownsTitle(d, i), ownsTitle(d, i) ? t[3] : titleGoal(d, i)]);
}
function card(d, [i, name, yours, need]: any[], pr: number): Card {
  const tag = S.part == 'tag';
  const b: Card = el('button', 'card word'),
    s = el('span', 'cstat');
  if (tag) {
    const t = label(d.name);
    paintName(t, { tag: i });
    b.append(t, el('span', 'what', name));
  } else {
    b.append(label(name));
  }
  b.dataset.id = String((b._i = i));
  b._stat = s;
  b._no = !yours;
  let sound = 'equip';
  if (!yours) {
    sound = tag || pr ? 'open' : 'error';
  }
  b.dataset.snd = sound;
  if (!yours) {
    b.classList.add('locked');
    b.setAttribute('aria-label', `${name}, locked, ${need}${tag && !pr ? ' bananas' : ''}`);
    s.innerHTML = tag && !pr ? LOCK + BANANA : LOCK;
    s.append(need);
  }
  b.append(s);
  b.onclick = () => (!yours && creOf(S.part, i) ? G.creators.open() : press(b, i, yours, pr));
  return b;
}
function press(b: HTMLElement, i: number, yours: boolean, pr: number) {
  if (yours) {
    return rename(i);
  }
  if (pr) {
    return openPrestige();
  }
  if (S.part == 'tag') {
    return G.rewards.open('tag:' + i);
  }
  // a title is earned, its card says how: a shake of the head
  if (!calm) {
    b.animate([{ translate: '-6px 0' }, { translate: '5px 0' }, { translate: '0 0' }], 220);
  }
}
/** Fill the card list with styles or titles. */
export function openName() {
  const d = G.save.data,
    all: HTMLElement[] = [];
  S.shots.clear();
  S.picks = [];
  S.every = null;
  // those of a season show once they are yours
  const seen = entries(d).filter(
    ([i, name, yours]) => (yours || !SEASONAL.has(S.part + ':' + name)) && listed(S.part, i),
  );
  let headed = false,
    creators = false;
  S.cards = seen.map(([i, name, yours, need]: any[]) => {
    const pr = presOf(S.part, i);
    if (pr && !headed) {
      headed = true;
      all.push(el('h3', 'sect', 'Prestige'));
    }
    if (creOf(S.part, i) && !creators) {
      creators = true;
      all.push(el('h3', 'sect', 'Creators'));
    }
    // one of them, at the very end of its list
    if (betaOf(S.part, i)) {
      all.push(el('h3', 'sect', beta.HEAD), el('p', 'sectnote', beta.LINE));
    }
    const b = card(d, [i, name, yours, pr ? 'Prestige ' + ROMAN[pr] : need], pr);
    all.push(b);
    return b;
  });
  const list = S.els.cards;
  list.replaceChildren(...all);
  dress();
  refresh();
  const c = S.cards.find((b) => b.getAttribute('aria-pressed') == 'true');
  list.scrollTop = c && c.offsetTop + c.offsetHeight > list.clientHeight ? c.offsetTop - list.clientHeight / 2 : 0;
}
function rename(i: number) {
  G.save.data[S.part] = i;
  G.save.write();
  wear();
  refresh();
}
/** Mark the chosen style and title, and write the name as it will look under the stage. */
export function showName() {
  const d = G.save.data,
    now = { tag: STYLES[d.tag][0], title: TITLES[d.title][0] },
    t = el('span', '', d.name),
    title = titleOf(d.title);
  for (const b of S.els.parts.children as HTMLCollectionOf<HTMLElement>) {
    b.lastChild.textContent = String(now[b.dataset.part]);
    b.setAttribute('aria-pressed', String(b.dataset.part == S.part));
  }
  for (const b of S.cards) {
    b.setAttribute('aria-pressed', String(b._i == d[S.part]));
    if (!b._no) {
      b._stat.innerHTML = b._i == d[S.part] ? TICK + 'On' : '';
    }
    if (S.part == 'tag') {
      b.firstChild.textContent = d.name;
    }
  }
  paintName(t, d);
  G.ui?.names?.(document.activeElement);
  S.els.name.replaceChildren(t, ...(title ? [el('small', 'ttl', title)] : []));
}
