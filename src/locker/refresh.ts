// Marks everything on the locker panel to match the save and what is on show. Read src/locker.ts first.
// Every press ends here. It changes no save, only buttons and the words under the stage, and closes the upgrade page
// outside the Weapons tab.
import { G, GUNS, WEAPONS, skinOf } from '../core.ts';
import * as Ends from '../skins/ends.ts';
import { GOLD } from '../skins/i.gold.ts';
import { owns, wonOf } from '../road.ts';
import * as trophyui from '../trophyui.ts';
import { RANKS, tierOf } from '../ranks.ts';
import * as ups from '../upgrades.ts';
import { HINTS } from '../hints.ts';
import { setPic } from './pictures.ts';
import { showName } from './name.ts';
import { drawStrip } from './weapons.ts';
import { drawUps } from './upgrades.ts';
import { el } from './dom.ts';
import { S, TICK, type Card } from './state.ts';

// under the stage, where the name is: what it takes to get the thing on show, and the way to go and do it
export function goal(i: number, name?: string) {
  S.els.name.hidden = !!i;
  S.els.goal.hidden = !i;
  if (i) {
    trophyui.goal(S.els.goal, i, name, G.mode == 'menu' && !G.net?.room);
  }
}
const pips = (n: number) => {
  const p = el('span', 'pips');
  p.setAttribute('role', 'img');
  p.setAttribute('aria-label', `Level ${n} of ${ups.STEPS}`);
  for (let i = 0; i < ups.STEPS; i++) {
    p.append(el('i', i < n ? 'y' : ''));
  }
  return p;
};
// which of the parts of the panel the open tab shows
function frame() {
  const { tab, els } = S;
  if (tab != 'gun') {
    S.upping = false;
  }
  const upping = S.upping;
  els.slots.hidden = tab != 'gun' || upping;
  els.ups.hidden = !upping;
  els.cards.hidden = upping;
  els.up.hidden = tab != 'gun' || upping || !GUNS.includes(S.gunKey);
  S.root.classList.toggle('upping', upping);
  els.naming.hidden = tab != 'tag';
  [...els.tabs.children].forEach((b: HTMLElement) => b.setAttribute('aria-selected', String(b.dataset.tab == tab)));
}
// the three weapon slots
function slots() {
  const d = G.save.data;
  [...S.els.slots.children].forEach((b: HTMLElement, i) => {
    b.setAttribute('aria-pressed', String(i == S.slot));
    b.setAttribute('aria-label', `Slot ${i + 1}, ${WEAPONS[d.load[i]].n}`);
    b.dataset.tip = WEAPONS[d.load[i]].n;
    setPic(b.lastChild, `gun:${d.load[i]}:${skinOf(d, d.load[i])}`, 1);
  });
}
// the number of the thing on show in the open list
function shown() {
  const { tab, look } = S;
  if (tab == 'skin') {
    return look.skin;
  }
  if (tab == 'fit') {
    return look.fit;
  }
  return tab == 'char' ? look.char : GUNS.indexOf(S.gunKey);
}
// is card i what you wear, and what its tick says
function worn(d, i: number) {
  if (S.tab == 'gun') {
    return d.load.includes(GUNS[i]);
  }
  return i == (S.tab == 'skin' ? skinOf(d, S.gunKey) : d[S.tab]);
}
// presses the card on show and ticks what is worn. Returns the card on show
function cards(on: number) {
  const d = G.save.data;
  let c: Card;
  for (const b of S.cards) {
    const i = b._i;
    b.setAttribute('aria-pressed', String(i == on));
    if (i == on) {
      c = b;
    }
    if (b._no) {
      continue;
    }
    const is = worn(d, i);
    b._stat.innerHTML = is ? TICK : '';
    if (is) {
      b._stat.append(S.tab == 'gun' ? 'Slot ' + (d.load.indexOf(GUNS[i]) + 1) : 'On');
    }
  }
  return c;
}
// the row of guns over the skins, and "Use on all guns"
function picks() {
  const d = G.save.data;
  for (const b of S.picks) {
    b.setAttribute('aria-pressed', String(b._k == S.gunKey));
    S.shots.set(b.lastChild, `gun:${b._k}:${skinOf(d, b._k)}`);
  }
  if (!S.every) {
    return;
  }
  const b = S.every.firstChild as HTMLButtonElement;
  let why = '';
  if (!owns('skin', S.look.skin)) {
    why = 'Unlock this skin first';
  } else if (GUNS.every((k) => skinOf(d, k) == S.look.skin)) {
    why = 'Already on all guns';
  }
  b.disabled = !!why;
  if (why) {
    b.dataset.tip = why;
  } else {
    delete b.dataset.tip;
  }
}
const cardName = (c?: Card) => c?.querySelector('.cname').textContent;
// the name under the stage, with what belongs to it
function title(c: Card) {
  const { tab, gunKey, els } = S;
  const gold = tab == 'skin' && S.look.skin == GOLD ? 'Gold finish' : '';
  els.name.textContent = '';
  els.name.append(c ? cardName(c) : gold);
  if (tab == 'skin') {
    drawStrip();
  }
  if (tab == 'gun' && GUNS.includes(gunKey)) {
    els.name.append(pips(ups.level(gunKey)));
    if (S.upping) {
      drawUps();
    }
  }
  // a streak item has no card in the list to take the name from
  else if (tab == 'gun') {
    els.name.textContent = WEAPONS[gunKey].n;
  }
  const does = tab == 'gun' && HINTS[gunKey]?.[1];
  if (does && !S.upping) {
    els.name.append(el('small', 'ttl does', does));
  }
}
// what a locked thing on show takes
function lockedBy(c: Card, on: number) {
  const { tab } = S;
  let zh = 0;
  if (tab == 'skin') {
    zh = !owns('skin', on, S.gunKey) ? wonOf('skin', on) : 0;
  } else if (tab == 'fit' && !owns('avatar', on)) {
    zh = wonOf('avatar', on);
  }
  goal(zh, cardName(c));
  if (c?._no && tab == 'skin' && tierOf(on)) {
    S.els.name.append(el('small', 'ttl', 'Reach ' + RANKS[tierOf(on)].name));
  } else if (tab == 'skin' && Ends.endOf(on)) {
    S.els.name.append(el('small', 'ttl', 'Own knockout'));
  }
}
export function refresh() {
  frame();
  if (S.tab == 'extra') {
    return S.extras.refresh();
  }
  if (S.tab == 'tag') {
    goal(0);
    return showName();
  }
  slots();
  const on = shown();
  const c = cards(on);
  picks();
  title(c);
  lockedBy(c, on);
}
