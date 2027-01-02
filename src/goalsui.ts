// Goals on screen and what counts towards them: the button on the home page, the panel, the toast and the line on the results.
//
// Called by: main.ts (init, update), results.ts (results). It listens to game events of this page and counts only for
// G.me, so it works the same for host and guest. It writes save.goals through goals.ts and pays with road.earn.
// Careful: its counters must be reset at 'started'. A new mode must be thought of here: what counts in it (played.ts
// says whether at all). The panel closes with the home page: left open and hidden it once ate Esc, Tab and arrows.
import { WEAPONS, GUNS } from './core.ts';
import { MORE } from './guns/index.ts';
import { BANANA, TICK, pic } from './locker.ts';
import { paint } from './names.ts';
import * as road from './road.ts';
import * as goals from './goals.ts';
import { counting, played, escapedWithIt } from './played.ts';
import { KINDS } from './zombies/kinds.ts';
import { icon } from './icons.ts';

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
const svg = (t, html, c?) => {
  const e = el(t, c);
  e.innerHTML = html;
  return e;
};
const TARGET =
  '<svg viewBox="0 0 32 32" aria-hidden="true" stroke="#1c1230" stroke-width="2.200" stroke-linejoin="round" stroke-linecap="round"><circle cx="15" cy="17" r="12.500" fill="#ee2f78"/><circle cx="15" cy="17" r="8" fill="#fff6e6"/><circle cx="15" cy="17" r="3.500" fill="#ee2f78"/><path d="M15 17 25 7" fill="none" stroke-width="3"/><path d="M23 9V3l4 2.500L30 5l-2 4 1 2z" fill="#ffcb1f"/></svg>';
const CROSS = icon('cross');

let G,
  panel,
  btn,
  done = [],
  said = 0;
const data = () => G.save.data;
const melee = (k) => k == 'glove' || !!MORE[k]?.melee;
const fits = (need) => (need == 'melee' ? GUNS.some((k) => melee(k) && road.owns('gun', k)) : road.owns('gun', need));
const now = () => goals.current(data(), fits);

// ---------- counting ----------
function count(ev, n = 1) {
  if (!(n > 0)) {
    return;
  }
  for (const r of goals.add(data(), ev, n, fits)) {
    const name = r.bonus ? 'All week goals' : r.goal.say(goals.amount(r.goal, r.kind));
    done.push([name, r.pay]);
    road.earn(r.pay);
    G.save.write();
    G.local('purse');
    if (G.mode == 'menu') {
      continue;
    }
    G.ui?.toast?.(`${r.bonus ? name : 'Goal done'} +${r.pay}`, G.PAL.yel);
    G.audio?.play?.('levelup', { own: 1 });
  }
}
let life = 0,
  wave1 = 0,
  last = -99;
function splat({ by, w, head }: { by: string; w?: string; head?: boolean; [k: string]: any }, victim) {
  const me = G.self();
  if (by != G.me || !me) {
    return;
  }
  count('splat');
  if (head) {
    count('head');
  }
  if (w) {
    count('w:' + w);
  }
  if (melee(w)) {
    count('melee');
  }
  if (WEAPONS[w]?.power) {
    count('power');
  }
  if (w == 'slam') {
    count(w);
  }
  if (G.time < G.player?.flung) {
    count('fling');
  } // thrown by nobody but yourself: any kill on the way counts
  if (G.vehicles?.of?.(G.me)) {
    count('ridesplat');
  } else if (me.alive && !me.ground) {
    count('air');
  }
  if (me.alive && me.hp < 30) {
    count('low');
  }
  if (victim && me.p.distanceTo(victim) > 25) {
    count('far');
  }
  if (G.time - last < 4) {
    count('double');
  }
  last = G.time;
  count('life', ++life);
}
function die(d) {
  if (!counting()) {
    return;
  }
  if (d.id == G.me) {
    life = 0;
    last = -99;
    return;
  }
  const p = G.players.get(d.id);
  if (!p || p.dummy) {
    return;
  }
  splat(d, p.p);
  G.save.soon();
  if (G.mode == 'horror' && d.by == G.me && G.horror?.s?.monster == G.me) {
    count('catch');
  }
}
function zdie(d) {
  if (G.mode != 'zombie' || d.by != G.me) {
    return;
  }
  splat({ by: d.by, w: d.w }, null);
  count('zsplat');
  if (KINDS[d.k]?.boss) {
    count('chief');
  }
}
// a match or a 1v1 that ran to its end
function over() {
  const res = G.rules?.results;
  if (!res || G.phase != 'results' || !played() || !res.ranks.some((r) => r.id == G.me)) {
    return;
  }
  const mode = G.mode;
  if (mode == 'duel') {
    count('duel');
    if (res.won) {
      count('duelwin');
    }
  }
  if (mode == 'match') {
    count('match');
    if (res.won) {
      count('win');
    }
    if (res.place <= 3 && res.ranks.length > 3) {
      count('top3');
    }
    if (G.variant) {
      count('special');
      if (res.won) {
        count('specialwin');
      }
    }
  }
  G.save.write();
}
let round = 0;
function hend({ n, win }) {
  const s = G.horror?.s;
  if (
    G.mode != 'horror' ||
    !s ||
    s.phase != 'end' ||
    s.n != n ||
    round == n ||
    win == 'left' ||
    !s.ids.includes(G.me)
  ) {
    return;
  }
  round = n;
  count('hround');
  if (s.monster != G.me && (s.out?.[G.me] != null || (G.horror.role(G.me) == 'runner' && win != 'monster'))) {
    count('survive');
  }
  G.save.write();
}
// seconds of hiding and of riding
let hid = 0,
  rode = 0;
/** Every frame: things that are counted over time. */
export function update(raw) {
  if (!G || G.mode == 'menu') {
    return;
  }
  // a season reward reached in the middle of it all
  if (road.reached.length > said) {
    const r = road.reached[said++];
    G.ui?.toast?.('Season reward: ' + r.name, G.PAL.cyan);
  }
  if (!counting() || !G.canPlay() || !G.self()?.alive) {
    return;
  }
  if (G.mode == 'horror' && G.horror?.s?.phase == 'hunt' && G.horror.s.hid?.[G.me] && (hid += raw) >= 1) {
    hid -= 1;
    count('hide');
  }
  const car = G.vehicles?.of?.(G.me);
  if (car && car.v.lengthSq() > 4 && (rode += raw) >= 1) {
    rode -= 1;
    count('ride');
  }
}

// ---------- the panel ----------
const left = (kind) => {
  const h = Math.ceil(goals.until(kind) / 36e5);
  return h > 47 ? `${Math.ceil(h / 24)} days left` : `${h} h left`;
};
function row(say, have, need, pay, ok, i) {
  const li = el('li', ok ? 'gl-done' : ''),
    mid = el('div'),
    bar = el('span', 'bar'),
    f = el('i');
  li.style.setProperty('--gl-i', i);
  f.style.transform = `translateX(${(Math.min(1, have / need) - 1) * 100}%)`;
  bar.append(f);
  mid.append(el('b', '', say), bar);
  // "0 of 1" says nothing the empty bar does not
  li.append(
    mid,
    el('small', '', ok || need < 2 ? '' : `${have.toLocaleString('en-US')} / ${need.toLocaleString('en-US')}`),
    svg('span', BANANA + pay, 'gl-pay'),
  );
  if (ok) {
    li.children[1].innerHTML = TICK;
  }
  return li;
}
function draw() {
  const s = now(),
    body = panel.querySelector('.gl-body');
  body.replaceChildren(
    ...[
      ['d', 'Today'],
      ['w', 'This week'],
    ].flatMap(([kind, name]) => {
      const head = el('header'),
        ul = el('ul');
      head.append(el('h4', '', name), el('small', '', left(kind)));
      ul.append(
        ...s[kind].list.map(([id, have, ok], i) => {
          const x = goals.find(id),
            need = goals.amount(x, kind);
          return row(x.say(need), have, need, goals.PAY[kind], ok, i + (kind == 'w' ? 3 : 0));
        }),
      );
      if (kind == 'w') {
        const n = s.w.list.filter((q) => q[2]).length,
          li = row('All three', n, s.w.list.length || goals.COUNT, goals.PAY.all, s.bonus, 6);
        li.classList.add('gl-all');
        ul.append(li);
      }
      return [head, ul];
    }),
  );
}
function open(on) {
  if (!panel.hidden == on) {
    return;
  }
  if (on) {
    draw();
  }
  panel.hidden = !on;
  if (on) {
    panel.querySelector('.gl-x').focus({ preventScroll: true });
  } else if (G.screen == 'home') {
    btn.focus({ preventScroll: true });
  }
}
function badge() {
  const s = now(),
    n = s.d.list.filter((q) => q[2]).length;
  btn.querySelector('b').textContent = `${n}/${s.d.list.length}`;
  btn.classList.toggle('all', n == s.d.list.length);
  btn.setAttribute('aria-label', `Goals, ${n} of ${s.d.list.length} done today`);
}

const WORD = { tag: 'Name tag', avatar: 'Outfit', fit: 'Outfit', title: 'Title' };
// a season reward as itself: the outfit on your monke, your name in the new tag, a star for a title
function drawn(r) {
  if (r.kind == 'fit' || r.kind == 'avatar') {
    return pic(`fit:${r.key}:${G.save.data.char}`, 116, 1);
  }
  if (r.kind != 'tag') {
    return icon('star');
  }
  const t = el('b', '', 'Abc');
  paint(t, { tag: +r.key });
  return t;
}
// on the results: a row of its own for each goal done, and for each season reward reached
export function results(panel) {
  panel.querySelector('.gl-res')?.remove();
  const all = [
    ...done.map(([n, v]) => [TARGET, n, v]),
    ...road.reached.map((r) => [
      drawn(r),
      `${WORD[r.kind] || 'Title'}: ${r.name}`,
      0,
      `${r.at.toLocaleString('en-US')} season bananas`,
    ]),
  ].slice(-2);
  if (!all.length) {
    return;
  }
  const ul = el('ul', 'gl-res');
  ul.append(
    ...all.map(([art, name, pay, why]) => {
      const li = el('li'),
        face = el('span', 'gl-pic'),
        words = el('span', '', name);
      if (typeof art === 'string') {
        face.innerHTML = art;
      } else {
        face.append(art);
      }
      if (why) {
        words.append(el('small', '', why));
      }
      li.append(face, words);
      if (pay) {
        li.append(svg('b', BANANA + '+' + pay));
      }
      return li;
    }),
  );
  panel.append(ul);
}

/** Wire events, button and panel. */
export function init(g, menu) {
  G = g;
  panel = el('div', 'gl-panel');
  panel.hidden = true;
  panel.setAttribute('role', 'dialog');
  panel.setAttribute('aria-label', 'Goals');
  panel.innerHTML = `<div class="gl-sheet"><header class="gl-top">${TARGET}<h2>Goals</h2><button class="btn sq gl-x" type="button" data-snd="back" aria-label="Close">${CROSS}</button></header><div class="gl-body"></div></div>`;
  for (const b of panel.querySelectorAll('button')) {
    b.onclick = () => open(false);
  }
  panel.addEventListener('click', (e) => {
    if (e.target == panel) {
      G.audio?.ui?.('back');
      open(false);
    }
  });
  menu.append(panel);
  // before the keys of the menu, which come after this
  addEventListener(
    'keydown',
    (e) => {
      if (panel.hidden) {
        return;
      }
      // the arrows stay in here, like Tab: there is only the cross
      if (e.code.startsWith('Arrow') && e.isTrusted) {
        return e.stopImmediatePropagation();
      }
      // and so does Tab: the page behind is covered
      if (e.code == 'Tab' || e.code.startsWith('Arrow')) {
        e.preventDefault();
        e.stopImmediatePropagation();
        return panel.querySelector('.gl-x').focus();
      }
      if (e.code != 'Escape') {
        return;
      }
      e.preventDefault();
      e.stopImmediatePropagation();
      G.audio?.ui?.('back');
      open(false);
    },
    true,
  );
  btn = svg('button', TARGET + '<span>Goals</span><b></b>', 'gl-btn');
  btn.type = 'button';
  btn.dataset.snd = 'open';
  btn.onclick = () => open(true);
  menu.querySelector('.home .corner').append(btn);
  G.on('screen', ({ s }) => {
    if (s == 'home') {
      badge();
    } else {
      open(false);
    }
  });
  G.on('started', () => {
    open(false);
    done = [];
    wave1 = 0;
    road.reached.length = said = 0;
    life = round = hid = rode = 0;
    last = -99;
    if (counting()) {
      now();
    }
  });
  G.on('spawn', ({ id }) => {
    if (id == G.me) {
      life = 0;
    }
  });
  G.on('die', die);
  G.on('zdie', zdie);
  // somebody who came late gets the waves from where they came in, as in stats.ts
  G.on('zbreak', ({ n }) => (wave1 ||= n));
  G.on('zwave', ({ n }) => {
    if (G.mode == 'zombie' && counting() && G.self() && !G.zombies?.escaped?.(G.self())) {
      wave1 ||= n;
      count('wave', n - wave1 + 1);
    }
  });
  G.on('zescaped', ({ ids }) => {
    if (G.mode == 'zombie' && escapedWithIt() && ids.includes(G.me)) {
      count('escape');
    }
  });
  G.on('zup', ({ id, by }) => {
    if (G.mode == 'zombie' && by == G.me && id != G.me) {
      count('revive');
    }
  });
  G.on('over', over);
  G.on('duelend', ({ win }) => {
    if (G.mode == 'duel' && win == G.me) {
      count('round');
    }
  });
  G.on('hend', hend);
  G.on('paid', ({ n, why }) => {
    if (!counting()) {
      return;
    }
    count('bananas', n);
    if (why == 'golden' || why == 'smash' || why == 'assist') {
      count(why);
    }
  });
  G.on('take', ({ id }) => {
    if (counting() && id == G.me) {
      count('crate');
    }
  });
  G.on('pow', ({ id }) => {
    if (counting() && id == G.me) {
      count('pow');
    }
  });
  G.on('emote', ({ id }) => {
    if (counting() && id == G.me) {
      count('emote');
    }
  });
  for (const t of ['zover', 'left']) {
    G.on(t, () => G.save.write());
  }
}
