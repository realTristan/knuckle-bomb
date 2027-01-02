// The locker panel: built once on the first visit, then one tab at a time. Read src/locker.ts first.
// The words and buttons only, the stage behind it is stage.ts and its neighbours.
//
// Careful: a new tab goes in TABS, in openTab() and in refresh.ts.
import { G } from '../core.ts';
import { NAMEBOX } from '../names.ts';
import { makeExtras } from '../extras/locker.ts';
import { pic, lazy } from './pictures.ts';
import { gunPicker, useOnAll } from './weapons.ts';
import { ST } from './things.ts';
import { dress } from './stage.ts';
import { down, move, up, drop } from './hands.ts';
import { fireButton } from './fire.ts';
import { wear } from './choose.ts';
import { openName, showName, PARTS } from './name.ts';
import { cardList } from './cards.ts';
import { refresh, goal } from './refresh.ts';
import { showUps } from './upgrades.ts';
import { el } from './dom.ts';
import { S, LOCK, TICK, BANANA, hold } from './state.ts';

const TABS = [
  ['skin', 'Skins'],
  ['fit', 'Outfits'],
  ['gun', 'Weapons'],
  ['char', 'Monkes'],
  ['tag', 'Name'],
  ['extra', 'Extras'],
];
function lookUp(root: HTMLElement) {
  const q = (s: string) => root.querySelector<HTMLElement>(s);
  S.els = {
    tabs: q('.tabs'),
    slots: q('#lkslots'),
    naming: q('#lkparts'),
    parts: q('.parts'),
    cards: q('#lkcards'),
    name: q('#lkname'),
    goal: q('#lkgoal'),
    fire: q('#lkfire'),
    ups: q('#lkups'),
    up: q('#lkup'),
    all: q('#lkall'),
    guns: q('#lkguns'),
  };
}
// arrows move along the tabs, only along the row or the column they stand in, the other way leaves them (src/ui.ts)
function tabKeys(e: KeyboardEvent) {
  const [a, b] = S.els.tabs.children as HTMLCollectionOf<HTMLElement>,
    column = b.offsetTop > a.offsetTop + 4;
  let d = 0;
  if ((column ? /Down/ : /Right/).test(e.key)) {
    d = 1;
  } else if ((column ? /Up/ : /Left/).test(e.key)) {
    d = -1;
  }
  if (!d) {
    return;
  }
  const i = (TABS.findIndex((t) => t[0] == S.tab) + d + TABS.length) % TABS.length;
  openTab(TABS[i][0]);
  (S.els.tabs.children[i] as HTMLElement).focus();
}
function buildTabs() {
  for (const [k, n] of TABS) {
    const b = el('button', 'tab', n);
    b.setAttribute('role', 'tab');
    b.dataset.tab = k;
    b.onclick = () => openTab(k);
    S.els.tabs.append(b);
  }
  S.els.tabs.addEventListener('keydown', tabKeys);
}
// the three weapon slots and the two halves of the Name tab
function buildSlots() {
  for (let i = 0; i < 3; i++) {
    const b = el('button', 'slot');
    b.append(el('b', '', i + 1), pic('gun:' + G.save.data.load[i] + ':0', 116));
    b.onclick = () => {
      S.slot = i;
      hold(G.save.data.load[i]);
      dress('gun');
      refresh();
    };
    S.els.slots.append(b);
  }
  for (const [k, n] of PARTS) {
    const b = el('button', 'slot');
    b.append(el('small', '', n), el('b'));
    b.dataset.part = k;
    b.onclick = () => {
      S.part = k;
      openTab('tag');
    };
    S.els.parts.append(b);
  }
}
function buildExtras() {
  S.shots = lazy(S.els.cards);
  S.extras = makeExtras({
    G,
    cards: S.els.cards,
    pics: S.shots,
    LOCK,
    BANANA,
    TICK,
    wear,
    done: (name, won) => {
      S.els.name.textContent = name;
      goal(won, name);
    },
    // the monke in an outfit and the gun in a skin, to look at. Without them, as worn
    dress(fit, skin) {
      const d = G.save.data;
      Object.assign(S.look, { char: d.char, fit: fit ?? d.fit });
      hold(d.load[S.slot]);
      if (skin != null) {
        S.look.skin = skin;
      }
      dress();
    },
  });
  S.els.cards.before(S.extras.row);
}
function wireStage() {
  ST.el.addEventListener('pointerdown', down);
  ST.el.addEventListener('pointermove', move);
  for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    ST.el.addEventListener(t, up);
  }
  // alt tab in the middle of a drag: let go
  addEventListener('blur', drop);
}
/** Build the panel into the locker screen. Once. */
export function dom() {
  const root = (S.root = document.querySelector<HTMLElement>('[data-s=locker]'));
  const bar = root.querySelector('#bar');
  root.innerHTML = `<div id="lkstage"></div>
    <header class="lkhead"><button class="btn white" data-act="back" data-snd="back">Back</button><h2>Locker</h2></header>
    <div class="lkfoot"><p id="lkname" class="tag"></p><div id="lkgoal" hidden></div><button class="btn white" id="lkup" data-snd="open">Upgrade</button><button class="btn white" id="lkall" data-snd="equip" hidden>Use on all guns</button><button class="btn pink holdfill" id="lkfire" data-snd="none"><span>Fire</span></button></div>
    <div class="lkpanel"><div class="tabs" role="tablist"></div><div id="lkups" hidden></div><div id="lkslots" class="slots3"></div><div id="lkparts" hidden>${NAMEBOX}<div class="slots3 parts"></div></div><div id="lkguns" hidden></div><div id="lkcards" class="cards" role="tabpanel"></div></div>`;
  if (bar) {
    root.prepend(bar);
  }
  ST.el = root.querySelector('#lkstage');
  lookUp(root);
  S.els.up.onclick = () => showUps(true);
  useOnAll(S.els.all);
  buildTabs();
  buildSlots();
  buildExtras();
  S.els.naming.addEventListener('input', () => showName());
  fireButton(S.els.fire);
  S.els.fire.dataset.hold = '1'; // A on a pad holds it down (src/input.ts)
  S.els.fire.dataset.tip = 'Hold to fire';
  wireStage();
}
// what you wear is in view
function reveal(long: boolean) {
  const list = S.els.cards,
    c = S.cards.find((b) => b.getAttribute('aria-pressed') == 'true'),
    h = list.clientHeight;
  // the gun being dressed, in the row of guns over the skins
  const row = S.els.guns.querySelector<HTMLElement>('.picks'),
    gun = row?.querySelector<HTMLElement>('[aria-pressed=true]');
  if (gun) {
    row.scrollLeft = gun.offsetLeft - (row.clientWidth - gun.offsetWidth) / 2;
  }
  list.scrollTop =
    long && c != S.cards[0] && c.offsetTop + c.offsetHeight > h
      ? c.offsetTop - Math.max(50, (h - c.offsetHeight) / 2)
      : 0;
}
/** Show one tab, from what you really wear: anything only tried on is gone. */
export function openTab(k: string) {
  if (k != S.tab) {
    ST.arm.clear();
  }
  S.tab = k;
  S.upping = false;
  S.els.guns.hidden = k != 'skin';
  S.els.guns.replaceChildren();
  S.picks = [];
  if (k == 'skin') {
    S.els.guns.append(gunPicker());
  }
  const d = G.save.data;
  Object.assign(S.look, { char: d.char, fit: d.fit });
  hold(d.load[S.slot]);
  if (k == 'extra') {
    S.cards = [];
    S.extras.open();
    dress();
    return refresh();
  }
  S.extras.leave();
  if (k == 'tag') {
    return openName();
  }
  const { all, long } = cardList(k);
  S.els.cards.replaceChildren(...all);
  dress();
  refresh();
  reveal(long);
  const note = S.toBeta && k == 'fit' && S.els.cards.querySelector<HTMLElement>('.sectnote');
  if (note) {
    S.els.cards.scrollTop = note.offsetTop - 60;
  }
  S.toBeta = false;
}
