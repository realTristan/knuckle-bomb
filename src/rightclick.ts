// The menu of the right mouse button, everywhere the mouse has an arrow, in place of the one the browser brings. What it
// offers depends on what is under the arrow: a part says so itself with offer(element, () => items), a plain button
// offers what it does, a text box copies and pastes, and every other spot has the ways about the menus.
// While you play, right click zooms and nothing opens. Looks: .rmenu in src/styles/cursor.css.
// Careful: the menu of the browser must never show, so init() prevents it before anybody else hears of the click. A part
// that wants the right button for itself (turning furniture in the hideout) calls stopPropagation, and nothing opens.

import { icon, hasIcon } from './icons.ts';

/** One line: its picture (icons.ts), its words, what it does. red for what hurts. */
export interface Item {
  icon?: string;
  text: string;
  go: () => unknown;
  red?: boolean;
}
type Offer = () => (Item | null | false | undefined)[];

const offers = new WeakMap<Element, Offer>(),
  EDGE = 8,
  LONG = 30;
let G,
  box: HTMLElement,
  back: HTMLElement | null = null,
  loud = 0.8;

/** What a right click on e offers, asked when it happens. Anything false in the list is left out. */
export const offer = (e: Element, f: Offer) => void offers.set(e, f);

// ---------- what there is to offer ----------
const nameOf = (b: HTMLElement) => {
  const words = (b.getAttribute('aria-label') || b.innerText || b.dataset.tip || '').split('\n')[0].trim();
  return words.length > LONG ? words.slice(0, LONG - 1).trimEnd() + '…' : words;
};
const press = (b: HTMLButtonElement): Item | false =>
  !b.disabled && !!nameOf(b) && { icon: 'tick', text: nameOf(b), go: () => b.click() };

function textBox(e: HTMLInputElement): (Item | false)[] {
  const put = (s: string) => {
    e.focus();
    e.value = e.maxLength > 0 ? s.slice(0, e.maxLength) : s;
    e.dispatchEvent(new Event('input', { bubbles: true }));
  };
  return [
    !!e.value && { icon: 'copy', text: 'Copy', go: () => navigator.clipboard?.writeText(e.value) },
    !e.readOnly &&
      !!navigator.clipboard?.readText && {
        icon: 'down',
        text: 'Paste',
        go: () => navigator.clipboard.readText().then((s) => put(s.trim())),
      },
    !e.readOnly && !!e.value && { icon: 'cross', text: 'Clear', go: () => put('') },
  ];
}
function link(a: HTMLAnchorElement): Item[] {
  return [
    { icon: 'right', text: nameOf(a) || 'Open', go: () => a.click() },
    { icon: 'copy', text: 'Copy link', go: () => navigator.clipboard?.writeText(a.href) },
  ];
}
// a row of somebody or something: all the buttons in it
const row = (e: Element): (Item | false)[] => [...(e.closest('li')?.querySelectorAll('button') || [])].map(press);

function sound(): Item {
  const s = G.save.data.set,
    off = !(s.vol > 0.01);
  return {
    icon: off ? 'tick' : 'cross',
    text: off ? 'Sound on' : 'Sound off',
    go() {
      loud = off ? loud : s.vol;
      s.vol = off ? loud : 0;
      G.save.write();
      G.audio?.setVol?.();
    },
  };
}
const full = (): Item | false =>
  !!document.fullscreenEnabled && {
    icon: 'up',
    text: document.fullscreenElement ? 'Leave full screen' : 'Full screen',
    go: () => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()),
  };
const PAGES = [
  ['home', 'banana', 'Play'],
  ['locker', 'avatar', 'Locker'],
  ['road', 'star', 'Rewards'],
  ['rank', 'crown', 'Rank'],
  ['settings', 'gear', 'Settings'],
];
function anywhere(): (Item | false)[] {
  const ways =
    G.mode == 'menu' && !G.net?.room && !G.online
      ? PAGES.filter(([s]) => s != G.screen).map(([s, i, text]) => ({
          icon: i,
          text,
          go: () => (s == 'road' ? G.rewards.open() : G.setScreen(s)),
        }))
      : [];
  const link = G.net?.room && G.net.link;
  return [
    G.screen == 'pause' && { icon: 'right', text: 'Keep playing', go: () => G.setScreen(null) },
    !!link && { icon: 'copy', text: 'Copy lobby link', go: () => navigator.clipboard?.writeText(link) },
    ...ways,
    sound(),
    full(),
  ];
}
function itemsFor(at: Element): Item[] {
  const real = (l) => l.filter(Boolean) as Item[];
  for (let e: Element | null = at; e; e = e.parentElement) {
    const own = offers.get(e);
    const list = own ? real(own()) : [];
    if (list.length) {
      return list;
    }
  }
  const input = at.closest<HTMLInputElement>('input:not([type=range],[type=checkbox],[type=file])');
  if (input) {
    return real(textBox(input));
  }
  const a = at.closest<HTMLAnchorElement>('a[href]');
  if (a) {
    return link(a);
  }
  const b = at.closest('button'),
    list = real(b ? [press(b)] : row(at));
  return list.length ? list : real(anywhere());
}

// ---------- the menu itself ----------
const lines = () => [...box.querySelectorAll('button')];
function close(focus?: boolean) {
  if (box.hidden) {
    return;
  }
  box.hidden = true;
  box.replaceChildren();
  if (focus && back?.isConnected) {
    back.focus({ preventScroll: true });
  }
  back = null;
}
function line(q: Item) {
  const b = document.createElement('button'),
    s = document.createElement('span');
  b.type = 'button';
  b.setAttribute('role', 'menuitem');
  b.dataset.snd = 'press';
  b.classList.toggle('red', !!q.red);
  b.innerHTML = hasIcon(q.icon) ? icon(q.icon) : '';
  s.textContent = q.text;
  b.append(s);
  b.onclick = () => {
    close();
    // a browser may say no to the clipboard or to full screen: then nothing happens
    Promise.resolve(q.go()).catch(() => {});
  };
  return b;
}
function open(x: number, y: number, items: Item[]) {
  close();
  if (!items.length) {
    return;
  }
  back = document.activeElement as HTMLElement;
  box.replaceChildren(...items.map(line));
  box.hidden = false;
  const left = Math.min(x, innerWidth - box.offsetWidth - EDGE),
    top = y + box.offsetHeight + EDGE > innerHeight ? Math.max(EDGE, y - box.offsetHeight) : y;
  box.style.transform = `translate(${Math.round(Math.max(EDGE, left))}px,${Math.round(top)}px)`;
  G.audio?.ui?.('open');
}
function onMenu(e: MouseEvent) {
  // a finger held still is the tooltip (pop.ts), and in the game the right button aims
  const finger = (e as PointerEvent).pointerType == 'touch',
    at = e.target as Element;
  if (finger || !at.closest || box.contains(at) || (G.canPlay() && !G.input?.free)) {
    return;
  }
  open(e.clientX, e.clientY, itemsFor(at));
}
function onKey(e: KeyboardEvent) {
  if (box.hidden) {
    return;
  }
  const way = { ArrowDown: 1, ArrowUp: -1, Tab: e.shiftKey ? -1 : 1 }[e.code];
  if (e.code != 'Escape' && !way) {
    return;
  }
  e.preventDefault();
  e.stopImmediatePropagation();
  if (!way) {
    G.audio?.ui?.('back');
    return close(true);
  }
  const all = lines(),
    i = all.indexOf(document.activeElement as HTMLButtonElement);
  all[i < 0 && way < 0 ? all.length - 1 : (i + way + all.length) % all.length].focus();
}
export function init(g) {
  G = g;
  box = document.createElement('div');
  box.className = 'rmenu';
  box.setAttribute('role', 'menu');
  box.hidden = true;
  document.getElementById('menu').parentElement.append(box);
  addEventListener('contextmenu', (e) => e.preventDefault(), true);
  addEventListener('contextmenu', onMenu);
  addEventListener('keydown', onKey, true);
  // a press beside it closes it and does nothing else
  addEventListener(
    'pointerdown',
    (e) => {
      if (box.hidden || box.contains(e.target as Node)) {
        return;
      }
      close();
      if (e.button == 0) {
        e.preventDefault();
        e.stopImmediatePropagation();
        const eat = (c) => {
          c.preventDefault();
          c.stopImmediatePropagation();
        };
        addEventListener('click', eat, { capture: true, once: true });
        addEventListener('pointerup', () => setTimeout(() => removeEventListener('click', eat, true), 50), {
          once: true,
        });
      }
    },
    true,
  );
  for (const k of ['blur', 'wheel', 'resize']) {
    addEventListener(k, () => close(), { passive: true });
  }
  G.on('screen', () => close());
}
