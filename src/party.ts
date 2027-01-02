// A private room that stays together: the host picks the mode in the lobby, guests say Ready, after a match it is
// Again or back to the Lobby, and the next map is voted for. G.party is used by src/ui.ts (lobby, again, esc) and by
// rules (nextMap). DOM: a Mode sheet, a Ready button, and vote cards under the results.
// State: ballot (the three maps and votes) lives for one results screen; reset() clears it.
// Careful: a new mode goes into OWN here (name and tip) and into setGame() (net/api.ts).

import type { Game } from './types/game.ts';
import type { Room } from './types/net.ts';
import { MAPS, DRAW, NAMES, picOf } from './maps/list.ts';
import { KINDS, fits } from './variants/list.ts';
import { icon } from './icons.ts';
import { paint } from './names.ts';

const OWN = {
  match: 'Normal match',
  ...Object.fromEntries(Object.entries(KINDS).map(([k, v]) => [k, v.name])),
  horror: 'Horror',
  zombie: 'Zombies',
  cup: 'Tournament',
};
const TICK = icon('tick', '');
const CROSS = icon('cross', '');
const VOTE = 13.4; // the results open 1.4 s in, so 12 s to vote

let G: Game,
  sheet,
  modeBtn,
  readyBtn,
  need,
  res,
  cards,
  who,
  lobbyBtn,
  ballot = null,
  sig = '',
  tick = 0,
  last = '';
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
const button = (c, txt, snd = 'press') => {
  const b = el('button', c, txt);
  b.type = 'button';
  b.dataset.snd = snd;
  return b;
};
const set = (e, k, v) => {
  if (e[k] !== v) {
    e[k] = v;
  }
};
const fromHost = (from) => from === G.me || G.net?.hostId == null || from === G.net.hostId;

// ---------- the lobby ----------
const modeOf = (r: Room) => {
  const own = ['cup', 'horror', 'zombie'].find((k) => r[k]);
  if (own) {
    return own;
  }
  return Object.hasOwn(KINDS, r.opts?.kind) ? r.opts.kind : 'match';
};
// called by src/ui.ts whenever it draws the lobby
function lobby(r: Room | null) {
  const box = document.getElementById('room'),
    on = !!r && !r.random && !r.duel;
  if (!box) {
    return;
  }
  set(modeBtn, 'hidden', !on);
  set(readyBtn, 'hidden', !on || r.host || !!G.net.viewer);
  set(need, 'hidden', !on || !(r.host && r.cup && !r.bots && r.people.length < 3));
  if (!on) {
    if (sheet && !sheet.hidden) {
      shut();
    }
    return;
  }
  if (!modeBtn.parentNode) {
    box.querySelector('.lset').prepend(modeBtn);
  }
  if (!readyBtn.parentNode) {
    box.querySelector('.gorow').prepend(readyBtn);
  }
  if (!need.parentNode) {
    box.querySelector('.gorow').before(need);
  }
  const m = modeOf(r),
    me = r.people.find((p) => p.me),
    mine = !!me && G.net.ready(me.id);
  set(modeBtn.firstChild, 'textContent', OWN[m]);
  set(modeBtn, 'disabled', !r.host);
  if (r.host) {
    delete modeBtn.dataset.tip;
  } else {
    modeBtn.dataset.tip = 'The host picks the mode';
  }
  set(modeBtn.lastChild, 'hidden', !r.host);
  readyBtn.setAttribute('aria-pressed', mine);
  set(readyBtn.lastChild, 'textContent', mine ? 'Ready!' : 'Ready');
  const title = document.querySelector(`#menu [data-s="${G.screen}"].join h2`);
  if (title) {
    set(title, 'textContent', m == 'match' ? 'Lobby' : OWN[m]);
  }
  box.querySelectorAll<HTMLElement>('.crew li').forEach((li) => {
    const p = r.people.find((q) => q.id == li.dataset.id);
    li.classList.toggle('pt-ok', !!p && !p.host && G.net.ready(p.id));
  });
  if (!need.hidden) {
    const go = box.querySelector<HTMLButtonElement>('[data-act=enter]');
    go.disabled = true;
  }
  // guests fetch the rules of the kind before the match starts
  if (m != last) {
    last = m;
    if (Object.hasOwn(KINDS, m)) {
      G.variants?.load?.(m);
    }
  }
  if (sheet && !sheet.hidden && !r.host) {
    shut();
  }
}
function open() {
  const r = G.net?.room;
  if (!r?.host) {
    return;
  }
  const now = modeOf(r),
    top = el('header'),
    x = button('btn sq white pt-x', null, 'back'),
    grid = el('div', 'pt-modes');
  x.innerHTML = CROSS;
  x.setAttribute('aria-label', 'Close');
  x.onclick = shut;
  top.append(el('h2', '', 'Mode'), x);
  for (const [k, name] of Object.entries(OWN)) {
    const b = button('btn pt-mode', name, 'equip');
    // what it is, on hover
    b.dataset.tip =
      KINDS[k]?.text || { match: 'Ranked', horror: 'Ranked', zombie: 'Hold out together', cup: '1v1s, 3 or more' }[k];
    b.setAttribute('aria-pressed', k == now);
    b.onclick = () => choose(k);
    grid.append(b);
  }
  const card = el('div', 'pt-card');
  card.append(top, grid);
  sheet.replaceChildren(card);
  sheet.hidden = false;
  grid.querySelector('[aria-pressed=true]')?.focus({ preventScroll: true });
}
// back to where it was opened from
const shut = () => {
  if (sheet.hidden) {
    return;
  }
  sheet.hidden = true;
  if (modeBtn.isConnected && !modeBtn.hidden) {
    modeBtn.focus({ preventScroll: true });
  }
};
function choose(k) {
  const kind = Object.hasOwn(KINDS, k);
  G.save.data.set.kind = kind ? k : '';
  G.save.write();
  if (kind) {
    G.variants?.load?.(k);
  }
  G.net?.setGame?.(kind ? 'match' : k);
  shut();
}

// ---------- after a game ----------
const together = () => !!G.online && !!G.net?.private && !G.net.viewer;
// pressed Again as a guest: that says I am ready
function again() {
  if (!together()) {
    return false;
  }
  G.net.setReady(!G.net.ready(G.me));
  sig = '';
  return true;
}
function voting() {
  return G.mode == 'match' && G.variants?.id != 'adventure' && !KINDS[G.variants?.id]?.map;
}
function offer() {
  const pool = DRAW.filter((id) => id != G.mapId && fits(G.variants?.id, id) && (!G.online || G.maps.has(id)));
  const l = [];
  while (l.length < 3 && pool.length) {
    l.push(MAPS.indexOf(pool.splice((Math.random() * pool.length) | 0, 1)[0]));
  }
  if (l.length == 3) {
    G.send('ballot', { l });
  }
}
const counts = () => {
  const n = [0, 0, 0];
  for (const [id, i] of ballot.votes) {
    if (G.players.has(id)) {
      n[i]++;
    }
  }
  return n;
};
// what src/rules.ts starts next. Nobody voted: any of the three
function nextMap() {
  if (!ballot) {
    return undefined;
  }
  const n = counts(),
    top = Math.max(...n),
    best = [0, 1, 2].filter((i) => n[i] == top);
  ballot.won ??= MAPS[ballot.l[best[(Math.random() * best.length) | 0]]];
  return ballot.won;
}
// the cards and the ticks under the results
function results() {
  const private_ = together(),
    n = ballot ? counts() : null,
    mine = ballot?.votes.get(G.me);
  const people = private_ ? [...G.players.values()].filter((p) => !p.bot && !p.dummy) : [];
  const ready = people.map((p) => !!G.net.ready(p.id)),
    host = !!G.isHost,
    chief = private_ ? G.net.hostId : null;
  const s = JSON.stringify([ballot?.l, n, mine, private_, host, people.map((p) => p.name), ready, chief]);
  const more = document.querySelector('#menu .results [data-act=again]');
  if (more && private_) {
    set(more, 'hidden', false);
    set(more, 'textContent', 'Again');
    const on = !host && !!G.net.ready(G.me);
    more.classList.toggle('pt-on', on);
    more.setAttribute('aria-pressed', String(on));
  } else {
    more?.classList.remove('pt-on');
  }
  set(lobbyBtn, 'hidden', !(private_ && host));
  if (s == sig) {
    return;
  }
  sig = s;
  cards.hidden = !ballot || !!G.net?.viewer;
  if (ballot) {
    if (cards.dataset.l != String(ballot.l)) {
      cards.dataset.l = String(ballot.l);
      const row = el('div');
      ballot.l.forEach((m, i) => {
        const id = MAPS[m],
          b = button('pt-map', null, 'equip'),
          pic = el('span', 'pt-pic');
        pic.innerHTML = picOf(id);
        b.append(pic, el('b', '', NAMES[id]), el('i'));
        b.onclick = () => {
          G.send('vote', { id: G.me, i });
          sig = '';
        };
        row.append(b);
      });
      cards.replaceChildren(el('h4', '', 'Next map'), row);
    }
    cards.querySelectorAll('.pt-map').forEach((b, i) => {
      b.setAttribute('aria-pressed', i === mine);
      const c = b.querySelector('i');
      if (c.textContent != String(n[i])) {
        c.textContent = n[i];
      }
      c.hidden = !n[i];
    });
  }
  who.hidden = people.length < 2;
  who.replaceChildren(
    ...people.map((p, i) => {
      const hostMark = p.id === chief ? 'pt-host' : '';
      const li = el('li', ready[i] ? 'pt-ok' : hostMark),
        tickmark = el('i');
      tickmark.innerHTML = TICK;
      const name = el('span', '', p.id === G.me ? 'You' : p.name);
      if (p.id !== G.me && !ready[i]) {
        paint(name, p.look, '');
      }
      li.append(name, tickmark);
      return li;
    }),
  );
}

// Builds the buttons and listens for ballot and vote.
export function init(g) {
  G = g;
  const menu = document.getElementById('menu'),
    foot = menu.querySelector('.results .rfoot');
  sheet = el('div');
  sheet.id = 'pt-sheet';
  sheet.hidden = true;
  sheet.setAttribute('role', 'dialog');
  sheet.setAttribute('aria-label', 'Mode');
  sheet.onclick = (e) => {
    if (e.target == sheet) {
      G.audio?.ui?.('back');
      shut();
    }
  };
  // Tab stays on the sheet
  sheet.addEventListener('keydown', (e) => {
    if (e.code != 'Tab') {
      return;
    }
    const l = [...sheet.querySelectorAll('button')],
      i = l.indexOf(document.activeElement);
    e.preventDefault();
    l.at((i + (e.shiftKey ? -1 : 1)) % l.length)?.focus();
  });
  menu.append(sheet);
  modeBtn = button('btn ink pt-modeb', null, 'open');
  modeBtn.hidden = true;
  modeBtn.append(el('b'), el('span', '', 'Change'));
  modeBtn.onclick = open;
  readyBtn = button('btn yel big pt-readyb', null);
  readyBtn.hidden = true;
  readyBtn.innerHTML = TICK;
  readyBtn.append(el('span', '', 'Ready'));
  readyBtn.onclick = () => G.net?.setReady?.(readyBtn.getAttribute('aria-pressed') != 'true');
  need = el('p', 'pt-need', 'Three or more to start');
  need.hidden = true;
  res = el('div', 'pt-res');
  cards = el('div', 'pt-vote');
  cards.hidden = true;
  who = el('ul', 'pt-who');
  who.hidden = true;
  res.append(cards, who);
  foot?.prepend(res);
  lobbyBtn = button('btn white', 'Lobby', 'back');
  lobbyBtn.hidden = true;
  lobbyBtn.onclick = () => G.net?.toLobby?.();
  foot?.querySelector('[data-act=again]').before(lobbyBtn);

  // the vote for the next map, for somebody who comes during the results (sync.ts SNAP)
  const snapshot = () => (ballot && G.phase == 'results' ? { l: ballot.l, v: [...ballot.votes] } : null);
  const restore = (s) => {
    if (G.phase != 'results' || !Array.isArray(s?.l) || s.l.length != 3 || !s.l.every((m) => MAPS[m])) {
      return;
    }
    const v = Array.isArray(s.v) ? s.v.filter((q) => q?.[1] >= 0 && q[1] < 3) : [];
    ballot = { l: [...s.l], votes: new Map(v), won: null };
    sig = '';
  };
  G.party = { lobby, again, nextMap, snapshot, restore, esc: () => (sheet.hidden ? false : (shut(), true)) };
  G.on('over', () => {
    ballot = null;
    sig = '';
    if (!voting()) {
      return;
    }
    if (G.rules.results) {
      G.rules.resT = VOTE;
    }
    // after the news of the end has gone out, so nobody hears of the cards first
    if (G.isHost) {
      queueMicrotask(() => {
        if (G.phase == 'results') {
          offer();
        }
      });
    }
  });
  G.on('ballot', (d, from) => {
    if (G.mode != 'match' || G.phase != 'results' || !fromHost(from) || d.l.length != 3) {
      return;
    }
    ballot = { l: [...d.l], votes: new Map(), won: null };
    sig = '';
  });
  G.on('vote', (d) => {
    const p = G.players.get(d.id);
    if (ballot && G.phase == 'results' && p && !p.bot && d.i >= 0 && d.i < 3) {
      ballot.votes.set(d.id, d.i);
    }
  });
  G.on('screen', ({ s }) => {
    shut();
    if (s == 'results') {
      sig = '';
      results();
    }
  });
}

// A new match: the vote is gone.
export function reset() {
  ballot = null;
  sig = '';
  last = '';
  delete cards.dataset.l;
  cards.hidden = who.hidden = true;
}

// On the results screen, five times a second.
export function update() {
  if (G.screen != 'results' || (tick -= G.raw || 0) > 0) {
    return;
  }
  tick = 0.2;
  results();
}
