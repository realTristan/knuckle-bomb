// Small things that float over the page: the name of a button that only has a picture (data-tip, title or
// aria-label), and sure(), the question before something that cannot be taken back. One of each for the whole game.
// A new screen closes both. Use sure() instead of window.confirm.

import { boundTo, nameOf } from './keys.ts';

const GAP = 10,
  WAIT = 350,
  EDGE = 8;
const el = (tag, name, text?) => {
  const e = document.createElement(tag);
  e.className = name;
  if (text != null) {
    e.textContent = text;
  }
  return e;
};
const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));

let G,
  tip,
  box,
  tipFor = null,
  timer = 0,
  done = null,
  asked = null;

// above the thing when there is room, below it otherwise, and never over the edge of the window
function place(e, at) {
  const r = at.getBoundingClientRect(),
    w = e.offsetWidth,
    h = e.offsetHeight;
  const above = r.top - h - GAP,
    below = r.bottom + GAP;
  const top = above >= EDGE ? above : Math.min(below, innerHeight - h - EDGE);
  const left = clamp(r.left + r.width / 2 - w / 2, EDGE, Math.max(EDGE, innerWidth - w - EDGE));
  e.style.transform = `translate(${Math.round(left)}px,${Math.round(Math.max(EDGE, top))}px)`;
}

// ---------- tooltips ----------
const hasWords = (e) => !!e.innerText?.trim();
// a key at the end of a name, "(Del)" or "({left})" for the key of an action: as the player set it, and not at all for
// a finger or a gamepad, which have no such key
function keyed(text: string) {
  if (G?.input?.touch || G?.input?.pad) {
    return text.replace(/ \(([A-Za-z]{1,6}|\{\w+\})\)$/, '');
  }
  return text.replace(/\{(\w+)\}/g, (_, a) => nameOf(boundTo(a)));
}
// what to say: the text given on purpose, or the name of a button that shows none
function wordsOf(e) {
  if (e.title) {
    e.dataset.tip = e.title;
    e.removeAttribute('title');
  }
  if (e.dataset.tip) {
    return keyed(e.dataset.tip);
  }
  return hasWords(e) ? '' : e.getAttribute('aria-label') || '';
}
function hideTip() {
  clearTimeout(timer);
  tipFor = null;
  tip.hidden = true;
}
function showTip(e, now?) {
  if (e === tipFor) {
    return;
  }
  hideTip();
  const text = e && !document.pointerLockElement ? wordsOf(e) : '';
  if (!text) {
    return;
  }
  tipFor = e;
  timer = setTimeout(
    () => {
      if (!e.isConnected || !e.checkVisibility()) {
        return hideTip();
      }
      tip.textContent = text;
      tip.hidden = false;
      place(tip, e);
    },
    now ? 0 : WAIT,
  );
}
const target = (e) => e.target.closest?.('button,a,[data-tip],[title]');

// a finger has no hover: held still in a menu it shows the same words, and lifting it presses nothing
const HOLD = 450,
  READ = 2500;
let press = 0,
  from = null,
  held = false;
const letGo = () => {
  clearTimeout(press);
  from = null;
};
function fingers() {
  addEventListener(
    'pointerdown',
    (e) => {
      letGo();
      held = false;
      const at = e.pointerType != 'mouse' && (e.target as HTMLElement).closest?.('#menu') && target(e);
      if (!at || at.closest('.holdfill') || !wordsOf(at)) {
        return;
      }
      from = e;
      press = setTimeout(() => {
        held = true;
        showTip(at, true);
      }, HOLD);
    },
    true,
  );
  addEventListener(
    'pointermove',
    (e) => {
      if (from && Math.hypot(e.clientX - from.clientX, e.clientY - from.clientY) > 10) {
        letGo();
      }
    },
    true,
  );
  addEventListener('pointercancel', letGo, true);
  addEventListener(
    'pointerup',
    () => {
      letGo();
      if (held) {
        setTimeout(hideTip, READ);
      }
    },
    true,
  );
  addEventListener(
    'click',
    (e) => {
      if (held) {
        held = false;
        e.preventDefault();
        e.stopImmediatePropagation();
      }
    },
    true,
  );
  addEventListener(
    'contextmenu',
    (e) => {
      if (from || held) {
        e.preventDefault();
      }
    },
    true,
  );
}

// ---------- the question ----------
function close(yes) {
  if (!done) {
    return;
  }
  const answer = done,
    back = asked;
  done = asked = null;
  box.hidden = true;
  if (!yes && back?.isConnected) {
    back.focus({ preventScroll: true });
  }
  answer(yes);
}
// sure(button, { title, text, yes, no, bad }) gives true or false
export function sure(at, { title, text = '', yes = 'Yes', no = 'Cancel', bad = false }) {
  close(false);
  hideTip();
  const row = el('div', 'pop-row'),
    stop = el('button', 'btn white', no),
    go = el('button', 'btn ' + (bad ? 'pink' : 'yel'), yes);
  stop.type = go.type = 'button';
  stop.dataset.snd = 'back';
  go.dataset.snd = 'press';
  stop.onclick = () => close(false);
  go.onclick = () => close(true);
  row.append(stop, go);
  box.replaceChildren(el('h3', '', title), ...(text ? [el('p', '', text)] : []), row);
  box.setAttribute('aria-label', title);
  box.hidden = false;
  asked = at;
  place(box, at);
  (bad ? stop : go).focus({ preventScroll: true });
  return new Promise((answer) => {
    done = answer;
  });
}
// Esc closes the question and nothing behind it, Tab stays inside
function onKey(e) {
  if (!done) {
    return;
  }
  if (e.code == 'Escape') {
    e.preventDefault();
    e.stopImmediatePropagation();
    G.audio?.ui?.('back');
    close(false);
  } else if (['Tab', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.code)) {
    e.preventDefault();
    e.stopImmediatePropagation();
    const [a, b] = box.querySelectorAll('button');
    (document.activeElement === a ? b : a).focus();
  }
}

export function init(g) {
  G = g;
  const root = document.getElementById('menu').parentElement;
  tip = el('div', 'tooltip');
  tip.setAttribute('role', 'tooltip');
  box = el('div', 'popover');
  box.setAttribute('role', 'alertdialog');
  tip.hidden = box.hidden = true;
  root.append(box, tip);
  fingers();
  document.addEventListener('pointerover', (e) => {
    if (e.pointerType == 'mouse') {
      showTip(target(e));
    }
  });
  document.addEventListener('focusin', (e) => {
    if ((e.target as HTMLElement).matches(':focus-visible')) {
      showTip(target(e), true);
    }
  });
  document.addEventListener('focusout', hideTip);
  document.addEventListener('scroll', hideTip, { capture: true, passive: true });
  addEventListener(
    'pointerdown',
    (e) => {
      hideTip();
      if (!done || box.contains(e.target)) {
        return;
      }
      // a click beside it only closes the question
      e.preventDefault();
      e.stopImmediatePropagation();
      addEventListener(
        'click',
        (c) => {
          c.preventDefault();
          c.stopImmediatePropagation();
        },
        { capture: true, once: true },
      );
      close(false);
    },
    true,
  );
  addEventListener('keydown', onKey, true);
  G.on('screen', () => {
    hideTip();
    close(false);
  });
  G.on('resize', () => {
    hideTip();
    close(false);
  });
}
