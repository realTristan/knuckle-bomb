// What Zombies and Horror give, on screen: a locked card, the goal under the locker stage, the row on the results and the
// line on the play panel. src/trophies.ts has the list, src/career.ts counts.
//
// Called by: locker (locked, goal), results.ts (results), ui.ts (chip). Own screen only, changes nothing but through use().
import { G, FITS } from './core.ts';
import { ALL } from './skins/index.ts';
import { LISTS } from './extras/list.ts';
import { art } from './extras/pics.ts';
import { pic, LOCK } from './locker.ts';
import { use } from './rewards.ts';
import * as trophies from './trophies.ts';
const { TROPHIES, MODE_NAMES } = trophies;
import type { SkinEntry } from './types/shop.ts';

const el = (t, c?, txt?) => {
  const e = document.createElement(t);
  if (c) {
    e.className = c;
  }
  if (txt != null) {
    e.textContent = txt;
  }
  return e;
};
// { kind, key } of trophy i, as src/road.ts knows it
function thing(i) {
  const { kind } = TROPHIES[i];
  const listed = () =>
    kind == 'avatar' ? FITS.findIndex((f) => f[2].won == i) : LISTS[kind].findIndex((x) => x[3] == i);
  const key = kind == 'skin' ? (ALL as SkinEntry[]).findIndex((s) => s.won == i) : listed();
  return { kind, key: String(key) };
}
function picture(i) {
  const { kind, key } = thing(i),
    d = G.save.data;
  if (kind == 'skin') {
    return pic(`gun:${d.load[0]}:${key}`, 116, 1);
  }
  return kind == 'avatar' ? pic(`fit:${key}:${d.char}`, 116, 1) : art(kind, +key, pic, 116);
}
const face = (i) => {
  const e = el('span', 'zh-pic');
  e.append(picture(i));
  return e;
};
const count = (i) => `${trophies.have(G.save.data.won, i)} of ${TROPHIES[i].n}`;
// nothing for a goal of one: an empty bar says nothing
function bar(i) {
  const b = el('span', 'bar zh-bar'),
    f = el('i');
  f.style.transform = `translateX(${(trophies.have(G.save.data.won, i) / TROPHIES[i].n - 1) * 100}%)`;
  b.append(f);
  return b;
}
const progress = (i) => {
  const e = el('span', 'zh-prog');
  e.append(bar(i), el('small', '', count(i)));
  return e;
};
const words = (...l) => {
  const e = el('span', 'zh-words');
  e.append(...l);
  return e;
};

// a locked card: b the card, s its line under the name
export function locked(b, s, name, i) {
  const t = TROPHIES[i];
  s.classList.add('zh');
  const line = el('span');
  line.innerHTML = LOCK;
  line.append(t.how);
  s.append(line, ...(t.n > 1 ? [bar(i)] : []));
  b.setAttribute('aria-label', `${name}, locked, ${t.how}${t.n > 1 ? ', ' + count(i) : ''}`);
}
// under the locker stage, in place of the name. play: there is a play panel to go to from here
export function goal(box, i, name, play) {
  const t = TROPHIES[i],
    parts = [words(el('b', '', name), el('small', '', t.how), ...(t.n > 1 ? [progress(i)] : []))];
  if (play && MODE_NAMES[t.mode]) {
    const b = el('button', 'btn yel', 'Play ' + MODE_NAMES[t.mode]);
    b.type = 'button';
    b.dataset.snd = 'open';
    b.onclick = () => G.ui.playMode(t.mode);
    parts.push(b);
  }
  box.replaceChildren(...parts);
}
// on the results: what this game opened, two at most, else how far the next one of this mode is
export function results(panel, opened) {
  panel.querySelector('.zh-res')?.remove();
  if ((!MODE_NAMES[G.mode] && !opened.length) || G.watch?.viewer) {
    return;
  }
  const won = opened.slice(-2),
    near = won.length ? 0 : trophies.next(G.save.data.won, G.mode);
  if (!won.length && !near) {
    return;
  }
  const ul = el('ul', 'zh-res');
  ul.append(
    ...(won.length ? won : [near]).map((i) => {
      const t = TROPHIES[i],
        li = el('li');
      if (!won.length) {
        li.append(face(i), words(el('b', '', t.name), el('small', '', t.how), ...(t.n > 1 ? [progress(i)] : [])));
        return li;
      }
      const x = thing(i),
        b = el('button', 'btn white');
      const say = () => {
        const d = G.save.data,
          on = x.kind == 'skin' ? d.skin == x.key : d[x.kind == 'avatar' ? 'fit' : x.kind] == x.key;
        b.disabled = on;
        b.textContent = on ? 'Wearing' : 'Wear it';
      };
      b.type = 'button';
      b.dataset.snd = 'equip';
      b.onclick = () => {
        use(x);
        say();
      };
      say();
      li.className = 'zh-won';
      li.append(face(i), words(el('b', '', t.name), el('small', '', 'Yours now')), b);
      return li;
    }),
  );
  panel.append(ul);
}
// one line on the play panel, only where there is room for it without moving anything
export function chip(box, mode) {
  const i = mode ? trophies.next(G.save.data.won, mode) : 0;
  box.hidden = !i;
  if (!i) {
    return;
  }
  const t = TROPHIES[i];
  box.dataset.tip = `Next to win: ${t.name}`;
  box.replaceChildren(face(i), el('span', '', t.how), ...(t.n > 1 ? [el('small', '', count(i))] : []));
  requestAnimationFrame(() => {
    const side = box.parentElement;
    if (side.scrollHeight > side.clientHeight + 1) {
      box.hidden = true;
    }
  });
}
