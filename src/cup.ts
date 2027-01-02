// A tournament in a private room: 3 to 8, a bracket of 1v1s fought by the rules of src/duel.ts while the others watch.
// The whole state is tiny: who was drawn where and who won so far. Every page works out the bracket from that,
// so late joiners need only the latest word and anybody can go on as the host.
//
// Called by: main.ts (init, update, reset); duel.ts asks G.cup (on, pair, two, won). Host only: draw, lead, won, publish.
// Every page: apply (from the 'cup' event), the board and following a fighter.
// State C (what is sent) and T (the bracket worked out from it). reset() must clear both for the next match.
// Careful: a message with an older n is ignored. A player who leaves is put through by lead(), bots too when two meet.
// New state must go into snapshot/restore, or late joiners and a new host lack it.
import * as duel from './duel.ts';
import { paint } from './names.ts';

const DRAW = 6,
  AFTER = 7,
  WAIT = 2.5,
  AGAIN = 3;
// where the drawn places stand. Places nobody has are free passes, spread out
const ORDER = { 4: [0, 3, 1, 2], 8: [0, 7, 3, 4, 1, 6, 2, 5] };

let G,
  C = null,
  T = null,
  board,
  sig = '',
  at = -1,
  waited = 0,
  sent = 0,
  gone = 0,
  shown = false,
  followed = null;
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
const P = (id) => G.players.get(id);
const host = () => G.isHost && !G.net?.settling;
const fromHost = (from) => from === G.me || G.net?.hostId == null || G.net.rules(from);

// the rounds of matches. Real fights are counted in the order they are fought
export function tree(l, w) {
  const size = l.length > 4 ? 8 : 4,
    rounds = [];
  let row = ORDER[size].map((i) => l[i] ?? null),
    k = 0,
    next = null;
  for (let r = 0; row.length > 1; r++) {
    const out = [],
      list = [];
    for (let i = 0; i < row.length; i += 2) {
      const a = row[i],
        b = row[i + 1],
        m = { a, b, win: undefined, bye: r == 0 && (a === null || b === null) };
      if (m.bye) {
        m.win = a ?? b;
      } else {
        m.win = w[k];
        if (k == w.length) {
          next = m;
        }
        k++;
      }
      list.push(m);
      out.push(m.win);
    }
    rounds.push(list);
    row = out;
  }
  return { rounds, next, champ: row[0] };
}

// ---------- what duel.js asks ----------
const pair = () => (C?.k == 'fight' && T?.next ? [T.next.a, T.next.b].filter((id) => G.players.has(id)) : []);
// the two on the screen, me first when I fight
function two() {
  const m = T?.next || T?.rounds.at(-1)?.[0];
  const l = m ? [m.a, m.b] : [];
  if (l[1] === G.me) {
    l.reverse();
  }
  return l.map(P);
}
function won(win) {
  if (!host() || C?.k != 'fight' || !T.next) {
    return;
  }
  const m = T.next,
    // a winner who is not in this fight: whoever of the two is still there
    stays = P(m.a) ? m.a : m.b,
    w = [...C.w, win === m.a || win === m.b ? win : stays];
  const over = !tree(C.l, w).next;
  publish({ l: C.l, w, k: over ? 'done' : 'draw', at: +(G.time + AFTER).toFixed(2) });
}

// ---------- the host ----------
function publish(s) {
  sent = 0;
  G.send('cup', { ...s, n: (C?.n || 0) + 1 });
}
function draw(raw) {
  waited += raw;
  if (waited < WAIT) {
    return;
  }
  const humans = [...G.players.values()].filter((p) => !p.bot && !p.dummy).length,
    bots = G.net?.fillsBots;
  // bots make it at least four and an even number
  G.bots?.fill?.(bots ? Math.min(8, Math.max(4, humans + (humans % 2))) - humans : 0);
  const l = [...G.players.values()]
    .filter((p) => !p.dummy)
    .map((p) => p.id)
    .slice(0, 8);
  if (l.length < 3) {
    return;
  }
  for (let i = l.length - 1; i > 0; i--) {
    const j = (Math.random() * (i + 1)) | 0;
    [l[i], l[j]] = [l[j], l[i]];
  }
  publish({ l, w: [], k: 'draw', at: +(G.time + DRAW).toFixed(2) });
}
function lead(raw) {
  if (!C) {
    return draw(raw);
  }
  if ((sent += raw) > AGAIN) {
    sent = 0;
    G.net?.broadcast?.('cup', C);
  }
  const m = T.next;
  if (!m) {
    return;
  }
  const here = (id) => G.players.has(id);
  if (C.k == 'draw') {
    if (G.time < C.at) {
      return;
    }
    // somebody left: the other goes through without a fight
    // and two bots are not watched, one of them just goes through
    const bots = P(m.a)?.bot && P(m.b)?.bot;
    if (!here(m.a) || !here(m.b) || bots) {
      let through = here(m.a) ? m.a : m.b;
      if (bots) {
        through = Math.random() < 0.5 ? m.a : m.b;
      }
      return publish({
        l: C.l,
        w: [...C.w, through],
        k: tree(C.l, [...C.w, m.a]).next ? 'draw' : 'done',
        at: +(G.time + 4).toFixed(2),
      });
    }
    publish({ l: C.l, w: C.w, k: 'fight', at: C.at });
  } else if (C.k == 'fight') {
    // once a round has begun src/duel.ts sees to that itself
    gone = (!here(m.a) || !here(m.b)) && !G.rules.duel?.n ? gone + raw : 0;
    if (gone > 1.5) {
      won(here(m.a) ? m.a : m.b);
    }
  }
}

// ---------- every page ----------
function apply(s) {
  if (C && s.n <= C.n) {
    return;
  }
  // somebody who came after the draw is in no bracket, say so once
  if (!C && !s.l.includes(G.me)) {
    G.ui?.toast?.('Watching. You play in the next one');
  }
  C = { l: [...s.l], w: [...s.w], k: s.k, at: s.at, n: s.n };
  T = tree(C.l, C.w);
  gone = 0;
  // another fight: the 1v1 starts from nothing
  if (C.w.length != at) {
    at = C.w.length;
    if (C.k != 'done') {
      duel.restart();
    }
    followed = null;
  }
  if (C.k == 'done') {
    finish();
  }
}
function onCup(d, from) {
  if (G.mode != 'duel' || G.phase != 'play' || !fromHost(from) || d.l.length < 3) {
    return;
  }
  apply(d);
}
function finish() {
  if (G.phase != 'play') {
    return;
  }
  const wins = (id) => C.w.filter((w) => w === id).length,
    champ = T.champ,
    last = T.rounds.at(-1)[0];
  const place = (id) => {
    if (id === champ) {
      return 100;
    }
    return id === last.a || id === last.b ? 50 : wins(id);
  };
  const list = C.l
    .map(P)
    .filter(Boolean)
    .sort((a, b) => place(b.id) - place(a.id))
    .map((p) => ({
      id: p.id,
      name: p.name,
      bot: p.bot,
      look: { ...p.look },
      score: wins(p.id),
      splats: p.splats | 0,
      deaths: p.deaths | 0,
    }));
  G.rules.finish(
    list,
    champ === G.me,
    list.some((r) => r.id === G.me),
  );
}

// ---------- the board between fights ----------
const name = (id) => {
  if (id == null) {
    return '';
  }
  return id === G.me ? 'You' : P(id)?.name || 'Gone';
};
function show() {
  const on = G.cup.on && G.phase == 'play' && !G.screen && C?.k != 'fight';
  if (on != shown) {
    shown = on;
    board.hidden = !on;
    sig = '';
  }
  if (!on) {
    return;
  }
  const left = C ? Math.max(0, Math.ceil(C.at - G.time)) : 0;
  const s = C ? C.n + ':' + C.l.map(name).join() : `wait ${G.players.size} ${!!G.net?.fillsBots} ${G.isHost}`;
  if (s != sig) {
    sig = s;
    const head = el('h2', '', 'Tournament');
    if (!C) {
      const short = !G.net?.fillsBots && G.players.size < 3;
      board.replaceChildren(head, el('p', '', short ? 'Needs 3 players' : 'Drawing'));
      // no way on from here but back
      if (short && G.isHost && G.net?.private) {
        const b = el('button', 'btn white', 'Lobby');
        b.type = 'button';
        b.dataset.snd = 'back';
        b.onclick = () => G.net.toLobby();
        board.append(b);
      }
      return;
    }
    const cols = el('div', 'cup-cols');
    for (const round of T.rounds) {
      const col = el('div', 'cup-col');
      for (const m of round) {
        const box = el('div', 'cup-match' + (m === T.next ? ' cup-next' : ''));
        for (const id of [m.a, m.b]) {
          const result = m.win === id ? 'cup-win' : 'cup-out',
            row = el('span', m.win != null ? result : ''),
            who = el('em', '', m.bye && id == null ? 'Free' : name(id));
          if (id !== G.me) {
            paint(who, P(id)?.look, '');
          }
          row.append(who);
          if (id === G.me) {
            row.classList.add('cup-me');
          }
          box.append(row);
        }
        col.append(box);
      }
      cols.append(col);
    }
    const foot = el('p', 'cup-foot');
    if (T.next) {
      foot.append(el('span', '', `${name(T.next.a)} vs ${name(T.next.b)}`), el('b'));
    }
    board.replaceChildren(head, cols, foot);
  }
  const b = board.querySelector('.cup-foot b');
  if (b && b.textContent != String(left)) {
    b.textContent = left;
  }
}
// who does not fight looks on through the eyes of one who does (js: G.watch)
function look() {
  const m = C?.k == 'fight' ? T?.next : null,
    viewer = !!m && m.a !== G.me && m.b !== G.me && G.phase == 'play';
  if (viewer) {
    const id = P(m.a)?.alive ? m.a : m.b;
    if (followed == null && P(id)?.alive) {
      followed = id;
      G.watch?.follow?.(id);
    }
  } else if (followed != null) {
    followed = null;
    G.watch?.stop?.();
  }
}

/** Makes the board and G.cup. */
export function init(g) {
  G = g;
  board = el('div');
  board.id = 'cup-board';
  board.hidden = true;
  document.body.append(board);
  G.cup = {
    // a room of the kind 'cup', or one whose line broke and goes on alone
    get on() {
      return G.mode == 'duel' && (G.net?.kind == 'cup' || !!C);
    },
    pair,
    two,
    won,
    snapshot: () => (C ? { ...C } : null),
    restore(s) {
      const ids = (l, n) => Array.isArray(l) && l.length <= n && l.every((x) => typeof x === 'string');
      if (
        G.isHost ||
        !s ||
        !ids(s.l, 8) ||
        s.l.length < 3 ||
        !ids(s.w, 7) ||
        !['draw', 'fight', 'done'].includes(s.k) ||
        !Number.isInteger(s.n)
      ) {
        return;
      }
      apply({ l: s.l, w: s.w, k: s.k, at: +s.at || 0, n: s.n });
    },
  };
  G.on('cup', onCup);
  // somebody new hears at once how things stand
  G.on('join', () => {
    if (C && host()) {
      sent = AGAIN;
    }
  });
  G.on('renamed', ({ from, to }) => {
    if (!C) {
      return;
    }
    C.l = C.l.map((id) => (id === from ? to : id));
    C.w = C.w.map((id) => (id === from ? to : id));
    T = tree(C.l, C.w);
  });
}

/** Every frame. */
export function update(g, dt) {
  if (!G.cup.on) {
    if (shown) {
      shown = false;
      board.hidden = true;
    }
    return;
  }
  const raw = G.raw || dt;
  if (G.phase == 'play') {
    // everybody who is not in this fight is out of the arena
    const in_ = pair();
    for (const p of G.players.values()) {
      if (p.alive && !in_.includes(p.id)) {
        p.alive = false;
        p.firing = p.jet = false;
      }
    }
    if (host()) {
      lead(raw);
    }
  }
  look();
  show();
}

/** New match or menu. */
export function reset() {
  if (followed != null) {
    G.watch?.stop?.();
  }
  C = T = null;
  at = -1;
  waited = sent = gone = 0;
  followed = null;
  sig = '';
  shown = false;
  board.hidden = true;
}
