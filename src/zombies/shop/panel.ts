// The shop window on screen: shelves, prices, the chewing face, the fruit machine of the random weapon, what stands out
// there. Made the first time it is drawn, redrawn every frame while open, writing only what changed.
// Careful: show(false) must run whenever a run or the screen ends, or the cursor stays free (reset does).
import { pick, clamp } from '../../core.ts';
import { specials } from '../../guns/index.ts';
import * as hard from '../hardcore.ts';
import { icon } from '../../icons.ts';
import { made, pic } from '../../locker.ts';
import { BANANA, G, ITEMS, SHELVES, TRAPS, api, st } from './state.ts';
import { good } from './machine.ts';
import { buy, count, jolt, price, purse, refusal } from './books.ts';

export let ui = null;
export let open = false;
// ---------- on screen ----------
const reel = [];
let reelAt = 0;
let reelT = 0;
let saidT = 0;
let line = '';
// the face of the machine: two eyes and a mouth full of teeth
const FACE =
  '<svg class="zs-face" viewBox="0 0 96 64" aria-hidden="true"><g stroke="#1c1230" stroke-width="3" stroke-linejoin="round">' +
  '<circle cx="30" cy="16" r="13" fill="#fff6e6"/><circle cx="66" cy="16" r="13" fill="#fff6e6"/>' +
  '<g class="zs-jaw"><path d="M12 33h72c0 14-14 24-36 24S12 47 12 33z" fill="#1c1230"/><path d="M34 54c3-9 25-9 28 0-8 3-20 3-28 0z" fill="#ff7aa8" stroke="none"/>' +
  '<path d="M17 34l5 8 6-8 6 8 7-8 7 8 7-8 7 8 6-8 6 8 5-8z" fill="#fff6e6" stroke-width="1.5"/></g></g>' +
  '<g class="zs-eyes" fill="#1c1230"><circle cx="30" cy="17" r="6"/><circle cx="66" cy="17" r="6"/></g></svg>';
function buildUi() {
  const hud = document.querySelector('#hud'),
    info = hud?.querySelector('.z-info');
  if (!info) {
    return false;
  }
  ITEMS.forEach((_, i) => {
    made['zs' + i] = Object.assign(() => good(i), { things: 'shop' });
  });
  const el = document.createElement('div');
  el.className = 'zs-panel';
  el.innerHTML =
    `<div class="zs-top">${FACE}<span class="zs-say"></span>` +
    `<span class="zs-purse">${BANANA}<b></b></span><span class="zs-clock">${icon('clock', '')}<b></b><i></i></span>` +
    `<button type="button" class="btn sq white zs-x" data-snd="back" aria-label="Close" data-tip="Close (Esc)">${icon('cross', '')}</button></div>` +
    '<div class="zs-shelves">' +
    SHELVES.map(
      ([g, name]) =>
        `<div class="zs-shelf ${g}"><h4>${name}</h4><div>` +
        ITEMS.map((q, i) =>
          q.g != g
            ? ''
            : `<button type="button" class="zs-item" data-i="${i}" data-snd="press"><em>${q.life ? icon('clock', '') + q.life : ''}</em><span class="zs-art"></span><b>${q.n}</b><small>${q.t}</small><strong></strong><u></u></button>`,
        ).join('') +
        '</div></div>',
    ).join('') +
    '</div>' +
    // the slot at the bottom: what the one under the cursor does, and what stands out there
    '<div class="zs-tray"><p class="zs-what"><b></b><span></span></p><div class="zs-out"></div></div>';
  el.hidden = true;
  hud.append(el);
  const chip = document.createElement('span');
  chip.className = 'zs-purse';
  chip.innerHTML = BANANA + '<b></b>';
  info.append(chip);
  el.querySelector<HTMLButtonElement>('.zs-x').onclick = () => show(false);
  const tiles = [],
    art = [];
  for (const b of el.querySelectorAll<HTMLButtonElement>('.zs-item')) {
    const i = +b.dataset.i;
    tiles[i] = b;
    b.querySelector('.zs-art').append((art[i] = pic('made:zs' + i, 232)));
    b.onclick = () => {
      b.blur();
      choose(i);
      buy(G.self(), i);
    };
    b.onpointerenter = (e) => {
      if (e.pointerType == 'mouse') {
        choose(i);
      }
    };
  }
  const q = (s) => el.querySelector(s);
  ui = {
    el,
    chip,
    chipT: chip.lastChild,
    tiles,
    art,
    say: q('.zs-say'),
    order: [...el.querySelectorAll<HTMLButtonElement>('.zs-item')].map((b) => +b.dataset.i),
    money: q('.zs-top .zs-purse b'),
    clock: q('.zs-clock'),
    secs: q('.zs-clock b'),
    left: q('.zs-clock i'),
    eyes: q('.zs-eyes'),
    face: q('.zs-face'),
    what: q('.zs-what b'),
    does: q('.zs-what span'),
    out: q('.zs-out'),
  };
  return true;
}
/** The machine says something for a while. */
export function say(t, secs = 1.4) {
  line = t;
  saidT = performance.now() + secs * 1000;
}
const shown = () => ui.order.filter((i) => !ui.tiles[i].hidden);
function choose(i) {
  if (ITEMS[i]) {
    st.sel = i;
  }
}
// one step along the shelves: to the side, or to the shelf above or below
export function move(dx, dy) {
  if (!ui) {
    return;
  }
  const l = shown();
  if (dx) {
    st.sel = l[(Math.max(0, l.indexOf(st.sel)) + dx + l.length) % l.length];
  } else {
    const a = ui.tiles[st.sel].getBoundingClientRect();
    let best = null,
      top = 1e9;
    for (const i of l) {
      const b = ui.tiles[i].getBoundingClientRect(),
        d = (b.top - a.top) * dy,
        s = d + Math.abs(b.left - a.left) * 0.6;
      if (d > 20 && s < top) {
        top = s;
        best = i;
      }
    }
    if (best != null) {
      st.sel = best;
    }
  }
  G.audio?.ui?.('hover');
}
// the thing drops out of the slot, the machine chews and shakes
export function spit(i, name, gun) {
  const from = ui.tiles[i].getBoundingClientRect(),
    box = ui.el.getBoundingClientRect(),
    c = document.createElement('canvas');
  const src = (i == 1 && reel.find((r) => r.k == gun)?.c) || ui.art[i];
  c.width = src.width;
  c.height = src.height;
  c.getContext('2d').drawImage(src, 0, 0);
  c.className = 'zs-drop';
  c.style.left = from.left - box.left + 'px';
  c.style.top = from.top - box.top + 'px';
  c.style.width = from.width + 'px';
  ui.el.append(c);
  const down = Math.max(0, box.bottom - from.top - from.height * 0.8);
  c.animate(
    [
      { transform: 'none' },
      { transform: 'translateY(-18px) rotate(-12deg) scale(1.25)', offset: 0.18 },
      { transform: `translateY(${down}px) rotate(14deg) scale(1.15)`, offset: 0.62 },
      { transform: `translateY(${down - 30}px) rotate(-6deg) scale(1.15)`, offset: 0.78 },
      { transform: `translateY(${down}px) scale(1.1)`, opacity: 0 },
    ],
    { duration: 750, easing: 'ease-in' },
  ).onfinish = () => c.remove();
  jolt(ui.el, 'zs-shake');
  jolt(ui.face, 'zs-chew');
  jolt(ui.tiles[i], 'zs-sold');
  say(i == 1 ? name + '!' : pick(['Yum!', 'Tasty!', 'Burp!', 'Nom nom', 'More!']));
}
// the weapon is a surprise, so the ones it could be spin past like a fruit machine
function spin() {
  const now = performance.now();
  if (now < reelT) {
    return;
  }
  reelT = now + 650;
  for (const k of specials()) {
    if (reel.some((r) => r.k == k)) {
      continue;
    }
    G.assets?.want?.(k);
    if (G.assets?.has?.(k)) {
      reel.push({ k, c: pic(`gun:${k}:0`, 232) });
    }
  }
  const ready = reel.filter((r) => r.c.dataset.ready && specials().includes(r.k));
  if (!ready.length) {
    return;
  }
  const c = ui.art[1],
    x = c.getContext('2d');
  // so the gift box does not paint over it when its turn in the queue comes
  c._key = 'reel';
  x.clearRect(0, 0, c.width, c.height);
  x.drawImage(ready[reelAt++ % ready.length].c, 0, 0, c.width, c.height);
}
/** Opens or closes the window. */
export function show(v) {
  if (open == v) {
    return;
  }
  open = v;
  st.from = null;
  if (!ui) {
    return;
  }
  ui.el.hidden = !v;
  ui.el.parentNode.classList.toggle('zs-open', v);
  G.input?.cursor?.(v);
  if (!v) {
    for (const c of ui.el.querySelectorAll('.zs-drop')) {
      c.remove();
    }
    return;
  }
  const me = G.self();
  st.sel = (me && ui.order.find((i) => !refusal(me, i))) ?? ui.order[0];
  say('Feed me!');
}
const text = (e, v) => {
  if (e._t !== v) {
    e._t = v;
    e.textContent = v;
  }
};
const html = (e, v) => {
  if (e._h !== v) {
    e._h = v;
    e.innerHTML = v;
  }
};
const flag = (e, c, v) => {
  if (e.classList.contains(c) != v) {
    e.classList.toggle(c, v);
  }
};
// what the machine says when it has nothing else to say
function patter(secs, me) {
  if (secs <= 5) {
    return 'Hurry up!';
  }
  return refusal(me, st.sel) == 'Too poor' ? 'Go earn it' : 'Hungry...';
}
/** Every frame: purse chip, and the window while open. */
// what the picked good does. Ammo bought while a wave runs only lasts the rest of it, and says so
function does(q) {
  if (st.sel != 0) {
    return q.d;
  }
  if (hard.on()) {
    return 'Fills your reserve';
  }
  return api.D().phase == 'wave' ? 'No reloading, rest of this wave only' : q.d;
}
export function draw(me) {
  if (!ui && !buildUi()) {
    return;
  }
  const money = me ? String(purse(me.id)) : '0',
    D = api.D();
  text(ui.chipT, money);
  ui.chip.hidden = D.phase == 'wait';
  if (!open || !me) {
    return;
  }
  text(ui.money, money);
  const rest = D.phase == 'break',
    secs = rest ? Math.max(0, Math.ceil(D.until - G.time)) : 99;
  ui.clock.hidden = !rest;
  if (rest) {
    text(ui.secs, String(secs));
    ui.left.style.transform = `scaleX(${clamp((D.until - G.time) / Math.max(1, D.until - D.at), 0, 1).toFixed(3)})`;
    flag(ui.clock, 'late', secs <= 5);
  }
  for (const i of ui.order) {
    const b = ui.tiles[i],
      q = ITEMS[i];
    const cost = price(me.id, i),
      why = refusal(me, i),
      dear = why == 'Too poor';
    // not to be had: why, stamped over it
    html(b.querySelector('strong'), why && !dear ? '' : `${BANANA}<i>${cost}</i>`);
    text(b.querySelector('u'), why && !dear ? why : '');
    if (i == 0) {
      text(b.querySelector('small'), hard.on() ? 'Fill reserve' : q.t);
    }
    if (q.max) {
      const lv = count(me.id, i);
      text(b.querySelector('em'), lv ? 'Lv ' + lv : '');
    }
    flag(b, 'dear', dear);
    flag(b, 'no', !!why && !dear);
    flag(b, 'sel', i == st.sel);
    if (b._off !== !!why) {
      b.setAttribute('aria-disabled', (b._off = !!why));
    }
  }
  // what the pick does
  const q = ITEMS[st.sel];
  text(ui.what, q.n);
  text(ui.does, does(q) + (q.life ? `, ${q.life} waves` : ''));
  traps(D);
  spin();
  // it talks, and looks at what you look at
  text(ui.say, performance.now() < saidT ? line : patter(secs, me));
  const a = ui.tiles[st.sel].getBoundingClientRect(),
    f = ui.face.getBoundingClientRect();
  const dx = a.left + a.width / 2 - f.left - f.width / 2,
    dy = a.top - f.top,
    l = Math.hypot(dx, dy) || 1;
  ui.eyes.style.transform = `translate(${((dx / l) * 5).toFixed(1)}px,${((dy / l) * 4).toFixed(1)}px)`;
}
// the traps out there, and what runs out when
function traps(D) {
  const l: [number, number, boolean][] = st.S.traps.map((t) => [
    TRAPS[t.k],
    t.k == 4 ? 0 : Math.max(1, t.until - D.wave + 1),
    !!ui.art[TRAPS[t.k]].dataset.ready,
  ]);
  const sig = l.join();
  if (ui.out._s === sig) {
    return;
  }
  ui.out._s = sig;
  ui.out.replaceChildren(
    ...l.map(([i, waves]) => {
      const e = document.createElement('span'),
        c = document.createElement('canvas');
      c.width = 58;
      c.height = 48;
      c.getContext('2d').drawImage(ui.art[i], 0, 0, 58, 48);
      e.title = waves
        ? `${ITEMS[i].n}: ${waves} ${waves > 1 ? 'waves' : 'wave'} left`
        : `${ITEMS[i].n}: one dance left`;
      e.append(c);
      if (waves) {
        const n = document.createElement('b');
        n.textContent = String(waves);
        e.append(n);
      }
      if (waves == 1) {
        e.className = 'last';
      }
      return e;
    }),
  );
}
