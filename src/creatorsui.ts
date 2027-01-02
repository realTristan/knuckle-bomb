// The creator program on screen: one panel (from Settings and from a locked creator card), the welcome of a fan link,
// and the weekly quiet look at the channel. The rules and the YouTube call are creators.ts. Called by ui.ts (init).
// Careful: a channel name, a handle and ?c come from outside, only ever set as text (el). The panel closes with its
// screen (ui/onscreen.ts hides every child of the menu). Without a YouTube key there is no entry at all.
import * as C from './creators.ts';
import * as pop from './pop.ts';
import * as road from './road.ts';
import { copyText } from './matchcode.ts';
import { walk } from './transfer.ts';
import { icon } from './icons.ts';
import { ALL } from './skins/index.ts';
import { STYLES, TITLES } from './names.ts';
import { LISTS } from './extras/list.ts';
import { FITS } from './core.ts';
import { art, use, isOn } from './rewards/art.ts';

const REST = 20000;
const YT =
  '<svg class="cr-yt" viewBox="0 0 36 26" aria-hidden="true"><rect x="2" y="2" width="32" height="22" rx="7" fill="#f0232f" stroke="#1c1230" stroke-width="3"/><path d="M14.500 8v10l9-5z" fill="#fff"/></svg>';
const TICK =
  '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.500l4.500 4.500L19 7" fill="none" stroke="#1c1230" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const SAY = {
  offline: 'No connection to YouTube. Try again.',
  quota: 'Too many checks today. Try again tomorrow.',
  missing: 'Channel not found. Start over and check the spelling.',
  nolink: 'Your link is not in the description yet. YouTube can take a few minutes.',
  hidden: 'Your subscriber count is hidden. Show it in YouTube Studio, then check again.',
};

let G: any, panel: HTMLElement, body: HTMLElement, hello: HTMLElement;
let typed = '',
  copied = false,
  say = '',
  rested = 0,
  busy = false,
  party = false,
  turn = 0,
  topKey = '',
  upper: HTMLElement;

const el = (t: string, c = '', text?: string): any => {
  const e = document.createElement(t);
  e.className = c;
  if (text != null) {
    e.textContent = text;
  }
  return e;
};
const add = (e, ...kids) => {
  e.append(...kids.filter(Boolean));
  return e;
};
const button = (c: string, text: string, f: (b) => void, snd = 'press') => {
  const b = el('button', 'btn ' + c, text);
  b.type = 'button';
  b.dataset.snd = snd;
  b.onclick = () => f(b);
  return b;
};
const num = (n: number) => n.toLocaleString('en-US');
const mine = (): C.Creator | undefined => G.save.data.creator;

// what each level (and the fan link) adds, as reward things: {kind, key, name, what}
function gives(c: number) {
  const out: { kind: string; key: number; name: string; what: string }[] = [];
  const put = (kind, key, name, what) => key >= 0 && out.push({ kind, key, name, what });
  ALL.forEach((s, i) => s.cre == c && put('skin', i, s.name, 'Weapon skin'));
  const fit = FITS.findIndex((f) => f[2].cre == c);
  put('avatar', fit, FITS[fit]?.[0], 'Outfit');
  const trail = LISTS.trail.findIndex((t) => t[4] == c);
  put('trail', trail, LISTS.trail[trail]?.[0], 'Trail');
  const tag = STYLES.findIndex((s) => s[7] == c);
  put('tag', tag, STYLES[tag]?.[0], 'Name style');
  const title = TITLES.findIndex((t) => t[1] == 'cre' && t[2] == c);
  put('title', title, TITLES[title]?.[0], 'Title');
  return out;
}

function levels() {
  const row = el('div', 'cr-levels');
  for (const l of C.LEVELS) {
    const list = gives(l.n),
      box = el('div', 'cr-level' + ((mine()?.level | 0) >= l.n ? ' have' : '')),
      pic = el('div', 'cr-pic');
    pic.append(art(list[0].kind == 'title' ? list[1] : list[0], 232));
    add(
      box,
      pic,
      el('b', '', l.name),
      el('span', 'cr-need', num(l.at) + '+ subscribers'),
      el(
        'small',
        '',
        list
          .filter((x) => x.kind != 'title')
          .map((x) => `${x.what}: ${x.name}`)
          .join(', ') + ' and title',
      ),
    );
    row.append(box);
  }
  return add(
    el('div'),
    row,
    el('p', 'cr-note', 'Each level also has everything of the levels before it. Whoever splats you online gets a pet.'),
  );
}
function step(n: number, title: string, done: boolean, open: boolean, ...kids) {
  const s = el('div', 'cr-step' + (open ? ' open' : '') + (done ? ' cr-ok' : '')),
    dot = el('i', '', String(n));
  if (done) {
    dot.innerHTML = TICK;
  }
  add(s, dot, el('h3', '', title));
  if (open) {
    s.append(add(el('div', 'cr-in'), ...kids));
  }
  return s;
}
function linkRow(link: string) {
  const out = el('input', 'cr-link');
  out.readOnly = true;
  out.value = link;
  out.setAttribute('aria-label', 'Your fan link');
  out.onfocus = () => out.select();
  return add(
    el('div', 'cr-row'),
    out,
    button('yel', 'Copy', async (b) => {
      const ok = await copyText(link);
      b.textContent = ok ? 'Copied' : 'No luck';
      if (ok && !copied) {
        copied = true;
        setTimeout(draw, 900);
      }
    }),
  );
}
function checkButton(text: string) {
  const b = button('yel cr-check', busy ? 'Checking' : text, check, 'start');
  const tick = () => {
    const left = Math.ceil((rested - Date.now()) / 1000);
    b.disabled = busy || left > 0;
    const rest = left > 0 ? `${text} (${left})` : text;
    b.textContent = busy ? 'Checking' : rest;
    if (left > 0 && b.isConnected) {
      setTimeout(tick, 300);
    }
  };
  b.disabled = true;
  setTimeout(tick);
  return b;
}
const status = () => {
  const p = el('p', 'cr-say', say);
  p.setAttribute('role', 'status');
  return p;
};
const over = () =>
  button('white cr-over', 'Start over', async (b) => {
    const c = mine();
    const yes = await pop.sure(b, {
      title: 'Start over?',
      text: c.level ? 'Your creator rewards close until you check again.' : 'You type your channel again.',
      yes: 'Start over',
      no: 'Keep',
      bad: true,
    });
    if (yes) {
      // the secret stays, so a link that already stands in a description keeps working
      G.save.data.creator = { secret: mine().secret, handle: '', level: 0, at: 0, lost: 0, t: Date.now() };
      typed = say = '';
      copied = false;
      changed();
      await draw();
      body.querySelector<HTMLElement>('.cr-input')?.focus({ preventScroll: true });
    }
  });

function applying(link: string) {
  const c = mine(),
    has = !!c?.handle;
  // step 1
  const input = el('input', 'cr-input'),
    found = el('p', 'cr-found'),
    next = button('yel', 'Next', () => {
      const r = C.read(input.value);
      if (!r.handle) {
        return;
      }
      G.save.data.creator = { ...(mine() || { secret: C.newSecret() }), handle: r.handle, level: 0, at: 0, lost: 0 };
      G.save.data.creator.t = Date.now();
      say = '';
      copied = false;
      G.save.write();
      draw();
    });
  input.value = typed;
  input.placeholder = '@yourname or youtube.com/@yourname';
  input.maxLength = 200;
  input.spellcheck = false;
  input.autocomplete = 'off';
  input.setAttribute('aria-label', 'Your YouTube link or @handle');
  const read = () => {
    const r = C.read((typed = input.value));
    found.replaceChildren();
    found.classList.toggle('bad', !r.handle);
    if (r.handle) {
      found.innerHTML = YT;
      found.append(r.handle.startsWith('UC') ? 'Channel found in the link' : '@' + r.handle);
    } else {
      found.textContent = r.why;
    }
    next.disabled = !r.handle;
  };
  input.oninput = read;
  // Careful: a handler that gives back false throws the key away, so nothing could be typed
  input.onkeydown = (e) => {
    if (e.key == 'Enter') {
      next.click();
    }
  };
  read();
  const seen = has && (copied || c.at > 0);
  const handle = c?.handle.startsWith('UC') ? 'your channel' : '@' + c?.handle;
  const one = step(
    1,
    has ? 'Your channel: ' + handle : 'Paste your YouTube link or @handle',
    has,
    !has,
    add(el('div', 'cr-row'), input, next),
    found,
  );
  // next to the channel it would change
  if (has) {
    one.append(over());
  }
  return [
    one,
    step(
      2,
      'Put this link in your channel description',
      seen,
      has,
      has && linkRow(link),
      el(
        'p',
        'cr-note',
        'In YouTube Studio: Customisation, then Description. Not the "Links" part, the game cannot see that.',
      ),
    ),
    step(3, 'Check my channel', false, has, has && checkButton('Check my channel'), has && status()),
  ];
}

function accepted(link: string) {
  const c = mine(),
    level = C.LEVELS[c.level - 1],
    next = C.LEVELS[c.level];
  const head = el('div', 'cr-won' + (party ? ' party' : ''));
  if (party) {
    const bits = el('div', 'cr-confetti');
    for (let i = 0; i < 36; i++) {
      const b = el('i');
      b.style.cssText = `left:${(i * 37) % 100}%;background:${['#ff3d7f', '#ffcb1f', '#4be1ff', '#7cf08a'][i % 4]};animation-delay:${(i % 9) * 0.07}s`;
      bits.append(b);
    }
    head.append(bits);
    party = false;
  }
  const who = el('p', 'cr-who');
  who.innerHTML = YT;
  who.append(c.handle.startsWith('UC') ? 'Your channel' : '@' + c.handle);
  add(head, who, el('h3', '', 'You are a ' + level.name));
  const warn =
    c.lost &&
    el(
      'p',
      'cr-warn',
      `Your link or subscriber count is short. Fix it before ${new Date(c.lost + C.GRACE).toLocaleDateString('en-US', { month: 'long', day: 'numeric' })}, or the rewards close.`,
    );
  const grid = el('div', 'cr-gifts');
  for (let n = c.level; n; n--) {
    for (const x of gives(n)) {
      const title = x.kind == 'title',
        on = () => (title ? G.save.data.title == x.key : isOn({ ...x, key: String(x.key) }));
      const card = el('div', 'cr-gift'),
        pic = el('div', 'cr-pic');
      pic.append(title ? el('b', 'cr-title', x.name) : art(x, 232));
      const wear = button(
        on() ? 'white' : 'yel',
        on() ? 'Wearing' : 'Wear it',
        () => {
          if (title) {
            G.save.data.title = x.key;
            G.save.write();
          } else {
            use({ ...x, key: String(x.key) });
          }
          draw();
        },
        'equip',
      );
      wear.disabled = on();
      // the older titles are no reason for a card of their own
      if (!title || n == c.level) {
        grid.append(add(card, pic, el('span', 'cr-what', x.what), el('small', '', x.name), wear));
      }
    }
  }
  return [
    head,
    warn,
    grid,
    el('h3', 'cr-h', 'Your fan link'),
    linkRow(link),
    el('p', 'cr-note', 'Whoever opens it gets the Fan club skin. Keep it in your channel description.'),
    next && el('p', 'cr-next', `Next: ${next.name} at ${num(next.at)} subscribers`),
    status(),
    add(el('div', 'cr-row cr-foot'), checkButton('Check again'), over()),
  ];
}

async function draw() {
  const n = ++turn,
    c = mine(),
    link = c?.handle ? C.fanLink(c.handle, await C.codeOf(c.secret)) : '';
  if (n != turn || panel.hidden) {
    return;
  }
  const top = body.scrollTop;
  // the levels keep their pictures: built again only when they would look different
  const key = [c?.level | 0, G.save.data.name, G.save.data.char].join();
  if (key != topKey) {
    topKey = key;
    upper = levels();
  }
  const rest = (c?.level ? accepted(link) : applying(link)).filter(Boolean);
  if (body.firstChild != upper) {
    body.replaceChildren(upper, ...rest);
  } else {
    while (upper.nextSibling) {
      upper.nextSibling.remove();
    }
    body.append(...rest);
  }
  // the levels stay above; what is new is brought into view
  body.scrollTop = top;
}

// rewards may have opened or closed: what is worn but no longer yours comes off
function changed() {
  G.save.write();
  if (G.mode == 'menu') {
    G.ui.cleanSave();
    G.locker?.wear?.();
  }
  G.local('purse');
}
async function look(c: C.Creator) {
  const a = await C.ask(c.handle, await C.codeOf(c.secret)),
    now = mine();
  // started over or changed the channel while it was out
  if (!now || now.handle != c.handle) {
    return null;
  }
  const was = now.level;
  C.settle(now, a);
  changed();
  return { a, was, level: mine().level };
}
async function check() {
  const c = mine();
  if (busy || Date.now() < rested || !c?.handle) {
    return;
  }
  busy = true;
  say = '';
  draw();
  const r = await look(c);
  busy = false;
  rested = Date.now() + REST;
  if (r) {
    const { a, was, level } = r;
    if (a.why == 'few') {
      const short = C.LEVELS[0].at - a.subs;
      say = `${num(a.subs)} subscribers. ${num(short)} more to ${C.LEVELS[0].name}.`;
    } else {
      const good = level > was ? '' : 'All good, checked just now.';
      say = a.why ? SAY[a.why] : good;
    }
    if (level > was) {
      party = true;
      body.scrollTop = 0;
      G.audio?.play?.('levelup', { own: 1 });
    } else if (a.why) {
      G.audio?.ui?.('error');
    }
  }
  await draw();
  if (party === false && r && r.level > r.was) {
    body.querySelector('.cr-won')?.scrollIntoView({ block: 'start' });
  }
}

export function open() {
  if (!C.live()) {
    return;
  }
  say = '';
  panel.hidden = false;
  body.scrollTop = 0;
  draw();
  panel.querySelector<HTMLElement>('.gl-x').focus({ preventScroll: true });
}
const shut = (e: HTMLElement) => {
  e.hidden = true;
};

function greet(name: string) {
  const x = gives(C.FAN)[0],
    sheet = el('div', 'gl-sheet cr-hello'),
    pic = el('div', 'cr-pic');
  pic.append(art(x, 464));
  const who = name.startsWith('UC') ? 'A creator' : name;
  add(
    sheet,
    el('h2', '', who + ' sent you:'),
    el('p', 'cr-yours', 'Fan skin is yours'),
    pic,
    add(
      el('div', 'cr-row'),
      button(
        'yel big',
        'Wear it',
        () => {
          use({ ...x, key: String(x.key) });
          shut(hello);
        },
        'equip',
      ),
      button('white big', 'Later', () => shut(hello), 'back'),
    ),
  );
  hello.replaceChildren(sheet);
  hello.hidden = false;
  sheet.querySelector('button').focus({ preventScroll: true });
}

const dialog = (label: string) => {
  const p = el('div', 'gl-panel cr-panel');
  p.hidden = true;
  p.setAttribute('role', 'dialog');
  p.setAttribute('aria-label', label);
  p.addEventListener('click', (e) => {
    if (e.target == p) {
      G.audio?.ui?.('back');
      shut(p);
    }
  });
  return p;
};

export function init(g, menu: HTMLElement) {
  G = g;
  panel = dialog('Creator program');
  panel.innerHTML = `<div class="gl-sheet cr-sheet"><header class="gl-top">${YT}<h2>Creators</h2><button class="btn sq gl-x" type="button" data-snd="back" aria-label="Close">${icon('cross')}</button></header><div class="gl-body cr-body"></div></div>`;
  panel.querySelector<HTMLElement>('.gl-x').onclick = () => shut(panel);
  body = panel.querySelector('.cr-body');
  hello = dialog('A gift from a creator');
  menu.append(panel, hello);
  // before the keys of the menu, which come after this
  addEventListener(
    'keydown',
    (e) => {
      const p = !hello.hidden ? hello : panel;
      if (p.hidden) {
        return;
      }
      if (e.code.startsWith('Arrow')) {
        if (!e.isTrusted) {
          e.preventDefault();
          walk(p, e.code == 'ArrowUp' || e.code == 'ArrowLeft' ? -1 : 1);
        }
        return e.stopImmediatePropagation();
      }
      if (e.code == 'Tab') {
        const l = [...p.querySelectorAll<HTMLElement>('button:not(:disabled),input')].filter((b) => b.offsetWidth),
          i = l.indexOf(document.activeElement as HTMLElement);
        if (i < 0 || i == (e.shiftKey ? 0 : l.length - 1)) {
          e.preventDefault();
          l.at(e.shiftKey ? -1 : 0)?.focus();
        }
        return;
      }
      if (e.code == 'Escape') {
        e.preventDefault();
        e.stopImmediatePropagation();
        G.audio?.ui?.('back');
        shut(p);
      }
    },
    true,
  );
  G.creators = { open };
  // on the home page, next to the secret code
  const entry = button('cr-entry', '', open, 'open');
  entry.className = 'cr-entry';
  entry.innerHTML = YT;
  entry.append('Creators');
  entry.dataset.tip = 'YouTube creators get rewards';
  entry.hidden = !C.live();
  menu.querySelector('.corner').append(entry);
  G.on('started', () => {
    shut(panel);
    shut(hello);
  });

  // a fan link: the skin, once, and the address is clean again. No lookup, clicks must not use up the daily quota
  const u = new URL(location.href),
    v = u.searchParams.get('c');
  let from = '';
  if (v != null) {
    u.searchParams.delete('c');
    history.replaceState(history.state, '', u);
    const name = C.fanName(v);
    if (name && G.save.data.fan !== true) {
      G.save.data.fan = true;
      G.save.write();
      from = name;
    }
  }
  G.on('shown', () => {
    if (from) {
      greet(from);
    }
    const c = mine();
    if (C.live() && C.due(c)) {
      look(c).then((r) => {
        // a level up in the background gets the usual "Unlocked" pictures
        for (let n = r?.was; r && n < r.level; n++) {
          road.fresh.push(
            ...gives(n + 1)
              .filter((x) => x.kind != 'title')
              .map((x) => ({ ...x, id: x.kind + ':' + x.key, key: String(x.key) })),
          );
        }
      });
    }
  });
}
