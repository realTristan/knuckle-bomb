// The adventure pages: the path with fifteen stops, the card of a mission, the comic panels and how it went.
// Loaded when Adventure is first opened. screen.js owns the section and calls in here.
//
// screen.ts calls init, draw, result, restart and escape. It starts missions through G.start and reads state.result after.
import { MISSIONS, WHAT, SECOND } from './missions.ts';
import { panel, poster, speaker } from './art.ts';
import { facts, state } from './state.ts';
import * as story from './progress.ts';
import { icon } from '../icons.ts';

let G,
  page,
  card = null,
  play = null,
  at = 1;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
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
const btn = (cls, txt, snd, f) => {
  const b = el('button', cls, txt);
  b.type = 'button';
  b.dataset.snd = snd;
  b.onclick = f;
  return b;
};
const STAR = icon('star', '', 'inherit');
const LOCK = icon('lock', '');
const BOSS = icon('crown', '');
const CROSS = icon('cross');
const BANANA = icon('banana');
const stars = (n) => {
  const s = el('span', 'adv-stars');
  s.setAttribute('role', 'img');
  s.setAttribute('aria-label', `${n} of 3 stars`);
  s.innerHTML = [0, 1, 2]
    .map((i) => `<i class="${i < n ? 'on' : ''}" style="animation-delay:${i * 0.25}s">${STAR}</i>`)
    .join('');
  return s;
};

// Once, when Adventure is first opened.
export function init(g, section) {
  G = g;
  page = section;
}

// ---------- the path ----------
// a snake: five across and three down, or on a tall window three across and five down
const where = (n, cols, rows) => {
  const r = Math.floor(n / cols),
    c = r % 2 ? cols - 1 - (n % cols) : n % cols;
  return [((c + 0.5) / cols) * 100, ((r + 0.5) / rows) * 100 + (n % 2 ? 2.5 : -2.5)];
};
const path = (cols, rows, cls) =>
  `<svg class="${cls}" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="M${MISSIONS.map((_, i) => where(i, cols, rows).join(' ')).join('L')}"/></svg>`;

// Redraw the path: after a mission or a save change.
export function draw() {
  if (!page) {
    return;
  }
  close();
  const d = G.save.data;
  const head = el('header', 'top'),
    total = el('div', 'adv-total'),
    seg = el('div', 'seg adv-level');
  const back = btn('btn white', 'Back', 'back', () => G.setScreen('home'));
  total.dataset.tip = 'Stars earned';
  total.innerHTML = STAR;
  total.append(el('b', '', `${MISSIONS.reduce((s, _, i) => s + story.stars(d, i + 1), 0)}/${MISSIONS.length * 3}`));
  const pick = el('div');
  for (const k of ['easy', 'medium', 'hard']) {
    const b = btn('', k[0].toUpperCase() + k.slice(1), 'press', () => {
      d.set.bots = k;
      G.save.write();
      for (const q of pick.children) {
        q.setAttribute('aria-pressed', q == b);
      }
    });
    b.setAttribute('aria-pressed', d.set.bots == k);
    pick.append(b);
  }
  seg.setAttribute('role', 'group');
  seg.setAttribute('aria-label', 'Difficulty');
  seg.append(pick);
  head.append(back, el('h2', '', 'Adventure'), total, seg);
  const map = el('div', 'adv-map');
  map.innerHTML = path(5, 3, 'adv-wide') + path(3, 5, 'adv-tall');
  let next = 1;
  MISSIONS.forEach((m, i) => {
    const n = i + 1,
      can = story.open(d, n),
      got = story.stars(d, n);
    if (can && !got && next == 1) {
      next = n;
    }
    const b = btn(
      `adv-stop${can ? '' : ' adv-shut'}${m.boss ? ' adv-boss' : ''}${got ? ' adv-done' : ''}`,
      '',
      can ? 'open' : 'error',
      () => {
        if (can) {
          open(n);
        } else {
          locked(b, n);
        }
      },
    );
    if (!can) {
      b.dataset.tip = `Finish mission ${n - 1} first`;
    }
    const [x, y] = where(i, 5, 3),
      [px, py] = where(i, 3, 5);
    b.style.cssText = `--x:${x}%;--y:${y}%;--px:${px}%;--py:${py}%;animation-delay:${i * 0.03}s`;
    b.setAttribute('aria-label', can ? `${n}. ${m.name}, ${got} of 3 stars` : `Mission ${n}, locked`);
    // the place, its number, and its name once it is open
    const face = el('span', 'adv-face'),
      num = el('em', '', n);
    face.innerHTML = `<img src="art/maps/${m.map}.webp" alt="" draggable="false">`;
    if (!can) {
      num.innerHTML = LOCK;
    }
    face.append(num);
    if (m.boss) {
      const c = el('i', 'adv-crown');
      c.innerHTML = BOSS;
      face.append(c);
    }
    if (can) {
      face.append(stars(got));
    }
    b.append(face, el('b', '', can ? m.name : ''));
    map.append(b);
  });
  map.querySelectorAll('.adv-stop')[next - 1]?.classList.add('adv-now');
  page.replaceChildren(head, map);
}

// a phone has no hover: a locked stop says it under itself for a moment
function locked(b, n) {
  const word = b.lastChild;
  word.textContent = `Finish ${n - 1} first`;
  word.className = 'adv-why';
  clearTimeout(b.said);
  b.said = setTimeout(() => {
    word.textContent = word.className = '';
  }, 2200);
}

// ---------- one mission ----------
function sheet(cls) {
  close();
  card = el('div', 'adv-over ' + cls);
  const box = el('div', 'adv-card');
  card.append(box);
  page.append(card);
  // the keyboard stays on the card
  for (const e of page.children) {
    e.inert = e != card;
  }
  return box;
}
function close() {
  card?.remove();
  card = null;
  play = null;
  for (const e of page.children) {
    e.inert = false;
  }
}
// closed by hand: the focus goes back to the stop of that mission
function shut() {
  close();
  page.querySelectorAll('.adv-stop')[at - 1]?.focus({ preventScroll: true });
}
const second = (m) => SECOND[m.goal.type] || `Under ${Math.floor(m.par / 60)}:${String(m.par % 60).padStart(2, '0')}`;
const wants = (m, got) => {
  const l = el('ul', 'adv-wants');
  ['Finish', second(m), 'No deaths'].forEach((t, i) => {
    const li = el('li', got[i] ? 'on' : '');
    li.innerHTML = STAR;
    li.append(el('span', '', t));
    li.style.animationDelay = i * 0.25 + 's';
    l.append(li);
  });
  return l;
};
function open(n) {
  at = n;
  const m = MISSIONS[n - 1],
    box = sheet('adv-pick'),
    x = btn('btn sq adv-x', '', 'back', shut),
    row = el('div', 'adv-row');
  x.innerHTML = CROSS;
  x.setAttribute('aria-label', 'Close');
  const got = story.stars(G.save.data, n);
  const go = btn('btn yel big', 'Play', 'start', () => begin(n));
  row.append(go);
  if (m.intro.length && got) {
    row.append(btn('btn white', 'Story', 'open', () => tell(n, 'a', () => open(n))));
  }
  const top = el('div', 'adv-top'),
    name = el('div');
  top.innerHTML = m.intro.length ? panel(n, 'a', 0) : poster();
  name.append(el('h3', '', m.name));
  top.append(name);
  const goal = el('p', 'adv-goal', WHAT[m.goal.type](m));
  box.append(top, x, goal, wants(m, [got > 0, got > 1, got > 2]), row);
  go.focus({ preventScroll: true });
}
function begin(n) {
  const start = () => {
    G.setScreen('adventure');
    tell(
      n,
      'a',
      () => launch(n),
      () => open(n),
    );
  };
  if (G.ui?.ask) {
    G.ui.ask(start);
  } else {
    start();
  }
}
let going = false;
async function launch(n) {
  const m = MISSIONS[n - 1];
  if (going) {
    return;
  }
  going = true;
  close();
  at = state.n = n;
  facts.bots = Math.min(7, m.bots + 3) + 1; // me, and room for the ones a twist brings
  state.result = null;
  state.running = true;
  if (G.net?.busy || G.net?.room) {
    G.net.leave();
  }
  try {
    await G.variants.play('adventure', { mission: n }, m.map);
  } catch (e) {
    console.warn('adventure', e.message);
  }
  going = false;
  // it did not start. Before everything has loaded, main.js starts it a little later
  if (G.mode == 'menu' && G.ready) {
    state.running = false;
    G.variants.forget();
    draw();
  }
}

// from the pause menu: out, and straight back in
export function restart() {
  state.running = false;
  G.leave();
  launch(state.n);
}

// ---------- the comic ----------
// then: after the last panel or Skip. Esc goes one step back where there is one
function tell(n, part, then, back?) {
  const panels = MISSIONS[n - 1][part == 'a' ? 'intro' : 'outro'];
  if (!panels.length) {
    return then();
  }
  const box = sheet('adv-story'),
    skip = btn('btn white adv-skip', 'Skip', 'back', () => end()),
    dots = el('div', 'adv-dots');
  let i = 0,
    t = 0;
  const frame = btn('adv-frame', '', 'press', () => {
    if (performance.now() - t < 300) {
      return;
    }
    if (++i < panels.length) {
      show();
    } else {
      end();
    }
  });
  const end = () => {
    play = null;
    close();
    then();
  };
  const show = () => {
    const [, who, words] = panels[i],
      x = speaker(who);
    t = performance.now();
    frame.innerHTML = panel(n, part, i);
    // the next picture travels while this one is read
    if (i + 1 < panels.length) {
      new Image().src = `art/story/${n}${part}${i + 1}.webp`;
    }
    const say = el('span', 'adv-say' + (x > 0.5 ? ' right' : ''), words);
    say.style.setProperty(
      '--tail',
      Math.round(Math.max(0.12, Math.min(0.88, x > 0.5 ? (x - 0.38) / 0.62 : x / 0.62)) * 100) + '%',
    );
    const go = el('span', 'adv-more');
    go.innerHTML =
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 4l10 8-10 8z" fill="#ffcb1f" stroke="#1c1230" stroke-width="2.5" stroke-linejoin="round"/></svg>';
    frame.append(say, go);
    frame.setAttribute('aria-label', words);
    frame.style.animation = 'none';
    void frame.offsetWidth;
    frame.style.animation = '';
    [...dots.children].forEach((d, k) => d.classList.toggle('on', k <= i));
    if (!calm && i) {
      G.audio?.ui?.('open');
    }
  };
  dots.append(...panels.map(() => el('i')));
  box.append(frame, dots, skip);
  play = {
    back: () => {
      close();
      (back || then)();
    },
  };
  show();
  frame.focus({ preventScroll: true });
}

// ---------- how it went ----------
export function result() {
  const r = state.result;
  state.result = null;
  draw();
  if (!r) {
    return;
  }
  const m = MISSIONS[r.n - 1];
  at = r.n;
  const show = () => {
    // the last picture of the story has the room, one word on it
    const box = sheet('adv-end' + (r.won ? ' won' : '')),
      row = el('div', 'adv-row'),
      top = el('div', 'adv-top'),
      name = el('div');
    const part = r.won && m.outro.length ? 'b' : 'a',
      pics = part == 'b' ? m.outro : m.intro;
    top.innerHTML = pics.length ? panel(r.n, part, pics.length - 1) : poster();
    const ended = r.n == MISSIONS.length ? 'The end' : 'Done';
    name.append(el('h3', '', r.won ? ended : 'Try again'));
    top.append(name);
    box.append(top);
    if (r.won) {
      box.append(wants(m, r.got));
      if (r.gain) {
        const s = el('b', 'adv-gain');
        s.innerHTML = BANANA;
        s.append('+' + r.gain);
        box.append(s);
      }
      G.audio?.play?.('levelup', { own: 1 });
      if (r.n < MISSIONS.length) {
        row.append(btn('btn yel big', 'Next', 'start', () => open(r.n + 1)));
      }
      row.append(btn(r.n < MISSIONS.length ? 'btn white' : 'btn yel big', 'Map', 'back', shut));
      if (r.stars < 3) {
        row.append(btn('btn white', 'Again', 'start', () => launch(r.n)));
      }
    } else {
      if (r.why) {
        box.append(el('p', '', r.why));
      }
      row.append(
        btn('btn yel big', 'Again', 'start', () => launch(r.n)),
        btn('btn white', 'Map', 'back', shut),
      );
    }
    box.append(row);
    row.firstChild.focus({ preventScroll: true });
  };
  if (r.won) {
    tell(r.n, 'b', show);
  } else {
    show();
  }
}

// Esc: one step back. False when there is nothing to close here
export function escape() {
  if (play) {
    play.back();
    return true;
  }
  if (card) {
    shut();
    return true;
  }
  return false;
}
