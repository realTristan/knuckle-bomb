// Horror on the screen: who is left and how long, the jobs, what is in the bag or the hands, what can be used here, heart and
// noise, how much the monster still takes, who it is and which one it wants to be, dark edges that close in with the fear. The
// head of the monster and the fright are js/horror/fright.js. The look is at the end of style.css and in horror2.css.
import * as THREE from 'three';
import { fear } from './fear.ts';
import { MONSTERS, KINDS } from './monsters.ts';
import { JOB, NAMES, done } from './jobs.ts';
import * as noise from './noise.ts';
import { cap } from '../ui.ts';
import { pic } from '../locker.ts';
import { WEAPONS, skinOf, clamp } from '../core.ts';
import * as face from './fright.ts';
import { icon } from '../icons.ts';
export { draw as after } from './fright.ts';
let G,
  E = null,
  sig = '',
  bagSig = '',
  jobSig = '',
  useSig = '',
  pickSig = '',
  told = 0,
  hunted = 0,
  beats = 0,
  lastOk = 0;
const NAMED = 10; // seconds of a hunt that the tiles say their names and keys
// what a gamepad has for each thing, and the leafy hiding places that are no cupboard
const PAD = { fire: 'RT', zoom: 'LT', power: 'RB', jump: 'A', slide: 'B', use: 'X' },
  LEAFY = ['bush', 'corn', 'tree'];
const keyOf = (a) => (G.input?.pad ? PAD[a] : G.input?.keyOf?.(a)) || '';
const V3 = new THREE.Vector3(),
  MARKS = 6;
const line = (d) =>
  `<path d="${d}" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>`;
const svg = (d, c = '', box = '0 0 24 24') =>
  `<svg class="${c}" viewBox="${box}" fill="currentColor" aria-hidden="true">${d}</svg>`;
const HEAD = svg(
  '<path d="M12 3c4 0 7 2.8 7.3 6.4A3.2 3.2 0 0 1 19 15.700c-1 3-3.700 5.300-7 5.300s-6-2.300-7-5.300a3.200 3.200 0 0 1-.3-6.300C5 5.800 8 3 12 3Z"/><path fill="#1c1230" d="M8.300 10.500a1.400 1.700 0 1 1 2.800 0 1.400 1.700 0 1 1-2.800 0Zm4.600 0a1.400 1.700 0 1 1 2.800 0 1.400 1.700 0 1 1-2.800 0ZM8.500 15.200h7c-.6 2-1.900 3-3.500 3s-2.900-1-3.500-3Z"/>',
);
const GHOST = svg(
  '<path d="M12 2.500c4.300 0 7 3.200 7 7.500v11l-2.300-1.800-2.400 1.800-2.300-1.800-2.300 1.800-2.400-1.800L5 21V10c0-4.300 2.700-7.500 7-7.500Z"/><path fill="#1c1230" d="M8.200 10a1.300 1.800 0 1 1 2.600 0 1.300 1.800 0 1 1-2.600 0Zm5 0a1.300 1.800 0 1 1 2.600 0 1.300 1.800 0 1 1-2.600 0ZM10.500 14.500a1.500 1.600 0 1 1 3 0 1.500 1.600 0 1 1-3 0Z"/>',
);
const SAWS = svg(
  '<path d="M2 9l3-3h4l2 2h10l1.500 3-1.500 3H11l-2 3H4l-2-2Z"/><path d="M11 6.800l1-1.800 1.200 1.800 1.200-1.800 1.200 1.800L16.800 5 18 6.800 19.200 5l1 1.800ZM12 15.200l1 1.800 1.200-1.800 1.200 1.800 1.200-1.800 1.200 1.800 1.200-1.800 1.200 1.800.8-1.800Z"/>',
);
const ICON = {
  bat: svg(
    '<path d="M9.500 2h5v2H17a1.500 1.500 0 0 1 1.500 1.500v15A1.500 1.500 0 0 1 17 22H7a1.500 1.500 0 0 1-1.500-1.500v-15A1.500 1.500 0 0 1 7 4h2.500Z"/><path fill="#1c1230" d="M13.300 7 8.500 13.800h3L10.700 19l4.800-6.800h-3Z"/>',
  ),
  peel: svg(
    '<path d="M10.800 2h2.400l.5 4.600c1.300 3.600 4 6.500 8.300 8.400-.2 1.900-1.600 2.900-3.300 2.700-2-.3-3.600-1.400-4.800-3l-.4 6c-.9 1.700-2.700 1.700-3.400 0l-.2-6c-1.400 1.700-3 2.800-5 3-1.700.2-3-.9-3-2.800 4.400-1.800 7.200-4.700 8.400-8.300Z"/>',
  ),
  lunge: svg('<path d="M12 3l9 9-9 9v-5.500H8.500v-7H12ZM5 8.500h2v7H5Zm-3 1.500h1.700v4H2Z"/>'),
  boo: GHOST,
  saw: SAWS,
  claw: svg(line('M5 3q-2 9 2 18M12 3q-1 9 1 18M19 3q0 10-4 18')),
  bite: svg(
    '<path d="M3 4h18l-1.5 7-2.500-4-2 5-3-5-3 5-2-5-2.500 4ZM4 21l1.500-6 2.500 3 2-4 2 4 2-4 2 4 2.500-3L20 21Z"/>',
  ),
  step: svg(
    '<path d="M5 20c-2-4 0-9 3-9s3 5 2 9c-.6 2.4-4 2.400-5 0ZM14 12c-1-5 1-10 4-10s4 5 2 9c-1.200 2.800-5.500 3.500-6 1Z"/>' +
      line('M3 7h5M2 3h8'),
  ),
  scream: svg('<path d="M4 8c4 0 7 1.500 7 4s-3 5-7 5Z"/>' + line('M14 9q2 3 0 7M17.500 6q4 6 0 12M7 3l2 3')),
  up: svg(line('M5 15l7-7 7 7')),
  down: svg(line('M5 9l7 7 7-7')),
  string: svg(line('M3 20V8M21 20V8M3 12q9 5 18 0') + '<circle cx="12" cy="14.500" r="2.600"/>'),
  puppet: svg(
    '<circle cx="12" cy="9" r="4"/><path d="M8.500 14h7l1.500 7h-3l-1-3h-2l-1 3H7Z"/>' +
      line('M5 2h14M7 2l1.500 11M17 2l-1.500 11'),
  ),
  lamp: svg(
    '<path d="M1.500 9.500h8v5h-8zM10.500 9l4-2.500v11l-4-2.500z"/><path d="M17 8l4-3M18 12h5M17 16l4 3" stroke="currentColor" stroke-width="2.400" stroke-linecap="round"/>',
  ),
};
const JOBI = {
  gen: svg(
    '<path d="M3 8h13v10H3zM17 11h4v5h-4zM5 4h3v4H5zM5 18h2.500v3H5zM12 18h2.500v3H12z"/><path fill="#1c1230" d="m11 9-4 5h3l-1 3 4-5h-3Z"/>',
  ),
  wires: svg(
    line('M3 6q8 0 9 6t9 6M3 18q8 0 9-6t9-6') + '<path d="M2 3h3v6H2zM19 3h3v6h-3zM2 15h3v6H2zM19 15h3v6h-3z"/>',
  ),
  valve: svg(
    line('M12 3v18M3 12h18') +
      '<circle cx="12" cy="12" r="8" fill="none" stroke="currentColor" stroke-width="3"/><circle cx="12" cy="12" r="3"/>',
  ),
  bell: svg(
    '<path d="M12 2.500c4 0 6 3 6 7.500 0 4 1 6 3 7.500H3c2-1.500 3-3.500 3-7.500 0-4.500 2-7.500 6-7.500Z"/><circle cx="12" cy="20.500" r="2.300"/>',
  ),
  fuse: svg(
    '<path d="M7 2h10v4H7zM7 18h10v4H7zM8 7h8v10H8z"/><path fill="#1c1230" d="m13 8-3.500 4.500H12L11 16l3.500-4.500H12Z"/>',
  ),
};
const EXIT = svg(
  '<path d="M4 2h11v20H4z"/><circle fill="#1c1230" cx="12" cy="12.500" r="1.500"/>' +
    line('M17 12h5M19.500 8.500 23 12l-3.500 3.500'),
);
const HEART = icon('heart', '');
const EYE = svg(line('M2 12q10-12 20 0-10 12-20 0Z') + '<circle cx="12" cy="12" r="3"/>');
const EAR = svg(
  line('M7 9a6 6 0 0 1 12 0c0 4-4 4.500-4 8a3.500 3.500 0 0 1-6.500 1.800M10 9.500a3 3 0 0 1 6 0') +
    line('M3 6q-2 5 0 10'),
);
const set = (e, v) => {
  if (e._t !== v) {
    e._t = v;
    e.textContent = v;
  }
};
const hide = (e, v) => {
  if (e.hidden !== v) {
    e.hidden = v;
  }
};

export function init(g) {
  G = g;
  face.init(g);
  // which monster: a number key, or a tap. With the mouse caught there is nothing to click with
  const pick = (i) => {
    const me = G.self();
    if (me && i >= 0 && i < KINDS.length && G.horror?.on) {
      G.horror.use(me, 'pick', null, me.p, { i });
    }
  };
  const open = () => E && !E.pick.hidden && !E.cover.hidden && G.canPlay();
  addEventListener('keydown', (e) => {
    const n = /^(?:Digit|Numpad)([1-4])$/.exec(e.code);
    if (n && !e.repeat && open()) {
      pick(Number(n[1]) - 1);
    }
  });
  // Enter or Space on a button that has the focus
  addEventListener('click', (e) => {
    const b = !e.detail && (e.target as Element).closest?.<HTMLElement>('.h2-kind');
    if (b && open()) {
      pick(+b.dataset.i);
    }
  });
  addEventListener(
    'pointerdown',
    (e) => {
      if (!open()) {
        return;
      }
      for (const b of E.pick.children) {
        const r = b.getBoundingClientRect();
        if (e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom) {
          return pick(+b.dataset.i);
        }
      }
    },
    true,
  );
  // a finger on the bar of a job is a hit, so that the other thumb can stay on Use
  addEventListener(
    'pointerdown',
    (e) => {
      if (!G.input?.touch || !E || E.use.hidden || E.beat.hidden || !G.canPlay()) {
        return;
      }
      const r = E.beat.getBoundingClientRect();
      if (e.clientX > r.left - 30 && e.clientX < r.right + 30 && e.clientY > r.top - 30 && e.clientY < r.bottom + 40) {
        G.horror.beat.tap = true;
      }
    },
    true,
  );
}
// ui.js makes the page after this file has started, so these wait for the first round
function build() {
  const top = document.querySelector('#hud .h-top'),
    hud = document.querySelector('#hud');
  if (!top) {
    return false;
  }
  const make = (c, html) => {
    const d = document.createElement('div');
    d.className = c;
    d.innerHTML = html;
    d.hidden = true;
    return d;
  };
  E = {
    top: make(
      'box h-hunt',
      '<span class="hr"></span><div class="h2-jobs"></div><div class="heads"></div><b class="ht"></b><div class="h2-hp" hidden><i></i></div>',
    ),
    bag: make('h-bag', ''),
    edge: make('h-edge', ''),
    blind: make('h-blind', ''),
    cover: make('h-cover', '<b class="hn"></b><span class="hs"></span><b class="hc"></b><div class="h2-pick"></div>'),
    use: make(
      'h2-use',
      '<div class="h2-ask"></div><div class="h2-bar"><i></i></div><div class="h2-beat"><i></i><b></b><span></span></div>',
    ),
    peek: make('h2-peek', ''),
    marks: make('h2-marks', '<i></i>'.repeat(MARKS)),
  };
  top.insertBefore(E.top, top.querySelector('#banner'));
  hud.prepend(E.peek, E.edge, E.blind, E.marks);
  hud.append(E.bag, E.use, E.cover);
  E.hud = hud;
  const q = (s) => hud.querySelector(s);
  Object.assign(E, {
    round: q('.hr'),
    heads: q('.heads'),
    time: q('.ht'),
    name: q('.hn'),
    say: q('.hs'),
    count: q('.hc'),
    hp: q('.h2-hp'),
    life: q('.h2-hp i'),
    jobs: q('.h2-jobs'),
    pick: q('.h2-pick'),
    ask: q('.h2-ask'),
    bar: q('.h2-bar'),
    fill: q('.h2-bar i'),
    beat: q('.h2-beat'),
    zone: q('.h2-beat i'),
    needle: q('.h2-beat b'),
    hit: q('.h2-beat span'),
  });
  return true;
}
export function round() {
  if (!E && !build()) {
    return;
  }
  sig = bagSig = jobSig = useSig = pickSig = '';
  told = hunted = 0;
  face.show(false);
}
// who it is and what it is, while it is announced. It may still change its mind
// the key to press for the i-th monster. A pad only has the two shoulder buttons, shown at both ends
function keyCap(i, pad, touch) {
  if (touch) {
    return '';
  }
  if (!pad) {
    return `<kbd>${i + 1}</kbd>`;
  }
  if (i == 0) {
    return '<kbd>LB</kbd>';
  }
  return i == KINDS.length - 1 ? '<kbd>RB</kbd>' : '';
}

function announce(D, r) {
  const p = G.players.get(D.monster),
    mine = D.monster === G.me,
    kind = MONSTERS[D.kind].name;
  set(E.name, mine ? `You are the ${kind}` : `${p?.name || 'Somebody'} is the ${kind}`);
  set(E.say, r == 'ghost' ? 'You watch this round' : mine ? HOW[D.kind] || '' : `Fix ${D.need} or hide`);
  hide(E.pick, !mine);
  E.cover.classList.toggle('h2-picking', mine);
  const pad = !!G.input?.pad;
  if (!mine || pickSig == D.kind + pad) {
    return;
  }
  pickSig = D.kind + pad;
  const touch = G.input?.touch;
  E.pick.innerHTML = KINDS.map(
    (k, i) =>
      `<button class="btn h2-kind" data-snd="press" data-i="${i}" data-tip="${MONSTERS[k].say}" aria-pressed="${k == D.kind}">${ICON[MONSTERS[k].tools[1][0]]}<b>${MONSTERS[k].name}</b>${keyCap(i, pad, touch)}</button>`,
  ).join('');
}
// how to be this one, said on the card
const HOW = {
  saw: 'Cut them all down',
  howl: 'Blind. Follow the rings',
  stalk: 'Slow while they look',
  puppet: 'Set strings, send the puppet',
};
export function hunt() {
  const D = G.horror.s,
    mine = D.monster === G.me;
  hunted = G.time;
  if (G.horror.role(G.me) != 'ghost') {
    G.ui?.banner?.(mine ? 'Hunt' : 'It is coming');
  }
}
export function panic() {
  const r = G.horror.role(G.me);
  if (r == 'ghost') {
    return;
  }
  G.ui?.banner?.(r == 'monster' ? 'Finish them' : 'Get out now');
  G.fx?.shake?.(0.5);
  jobSig = '';
}
export function ended() {
  const D = G.horror.s,
    n = Object.keys(D.out).length + G.horror.runners().length;
  G.ui?.banner?.(
    {
      monster: 'The monster wins',
      runners: 'The runners win',
      slain: 'The monster is down',
      left: 'The monster is gone',
    }[D.win],
    { monster: 'Nobody got away', runners: `${n} got away`, slain: 'The runners win' }[D.win],
  );
}
export const fright = () => face.play();
export const wayOut = () => {
  G.ui?.banner?.(G.horror.s.monster === G.me ? 'They can get out' : 'The way out is open');
  jobSig = '';
};
// nothing is written over the fright
const clear = (on) => {
  const v = on ? 'hidden' : '';
  if (E.hud.style.visibility != v) {
    E.hud.style.visibility = v;
  }
};
// one runner in the row at the top: got out, caught, cut once, or fine
function dot(D, id) {
  const mine = id === G.me ? ' me' : '';
  if (id in D.out) {
    return `<i class="h2-safe${mine}">${EXIT}</i>`;
  }
  if (id in D.free) {
    return `<i class="out${mine}">${GHOST}</i>`;
  }
  return `<i class="${D.hits[id] ? 'hurt' : ''}${mine}">${HEAD}</i>`;
}

export function update() {
  if (!E && !build()) {
    return;
  }
  const D = G.horror.s,
    play = G.phase == 'play',
    me = G.self(),
    r = D.phase == 'wait' || !me ? '' : G.horror.role(G.me),
    t = G.time;
  hide(E.top, !r);
  hide(E.edge, !r);
  hide(E.cover, D.phase != 'reveal' || !play);
  hide(E.bag, !r || !play || D.phase == 'end' || (D.out[G.me] != null && !!G.input?.touch));
  // one box: the round before the hunt, then the jobs in its place
  hide(E.round, D.phase == 'hunt');
  hide(E.jobs, !r || D.phase != 'hunt');
  hide(E.peek, !r || !play || D.in[G.me] == null);
  // its health shows once it has been hurt
  hide(E.hp, !r || D.hp >= D.hpMax || D.phase == 'end');
  if (!E.hp.hidden && E.life._v !== D.hp) {
    E.life._v = D.hp;
    E.life.style.transform = `scaleX(${(D.hp / D.hpMax).toFixed(3)})`;
  }
  face.show(!E.cover.hidden, D.monster === G.me);
  clear(face.busy());
  if (!r) {
    E.blind.hidden = E.use.hidden = E.marks.hidden = true;
    return;
  }
  // who runs gets the screen back after a moment
  E.cover.classList.toggle('h2-away', D.monster !== G.me && D.at - t < 3);
  if (!E.cover.hidden) {
    announce(D, r);
    set(E.count, String(Math.max(1, Math.ceil(D.at - t))));
  }
  // out of the round: what happened and what is left to do, once the fright is over
  const out = D.out[G.me] != null;
  if (r == 'ghost' && play && D.phase == 'hunt' && told != D.n && !face.busy() && (out || D.free[G.me] != null)) {
    told = D.n;
    G.ui?.banner?.(out ? 'You got away' : 'You are a ghost', out ? '' : 'Boo near the monster');
  }
  const left = Math.ceil(G.horror.left);
  set(E.round, `Round ${D.n} of ${D.of}`);
  set(E.time, `${(left / 60) | 0}:${String(left % 60).padStart(2, '0')}`);
  E.top.classList.toggle('hot', D.panic && D.phase == 'hunt');
  E.edge.classList.toggle('h2-panic', D.panic && D.phase == 'hunt');
  const s = [
    D.n,
    D.monster,
    ...D.ids.map((id) => id + G.horror.role(id) + G.players.has(id) + (D.hits[id] || 0) + (id in D.out)),
  ].join();
  if (s != sig) {
    sig = s;
    E.heads.innerHTML =
      D.ids
        .filter((id) => id !== D.monster && G.players.has(id))
        .map((id) => dot(D, id))
        .join('') + `<i class="saw">${SAWS}</i>`;
  }
  bag(D, r, t);
  E.bag.classList.toggle('h2-calm', D.phase == 'hunt' && t - hunted > NAMED);
  jobs(D, r);
  ask(D, r, t, play);
  marks(D, r, play);
  const f = r == 'runner' ? fear() : 0;
  // the Howler is blind, so its screen is darkest at the edge
  const own = D.kind == 'howl' ? 1 : 0.55;
  const fog = (r == 'monster' ? own : 0.5 + f * 0.5).toFixed(2);
  if (E.edge._o !== fog) {
    E.edge.style.opacity = E.edge._o = fog;
  }
  E.edge.classList.toggle('red', r == 'monster');
  E.edge.classList.toggle('bush', !!D.hid[G.me]);
  E.edge.classList.toggle('h2-watched', watched(D));
  if (!E.peek.hidden) {
    E.peek.classList.toggle('h2-leaf', LEAFY.includes(D.hides[D.in[G.me]]?.k));
  }
  const k = r == 'monster' && D.blind > t ? Math.min(1, (D.blind - t) * 1.6) : 0;
  hide(E.blind, k <= 0);
  if (k > 0) {
    E.blind.style.opacity = k.toFixed(2);
  }
}
const watched = (D) => D.kind == 'stalk' && D.monster === G.me && D.watched && D.phase == 'hunt';
// one small tile for each thing the hands can do, with its key under it
function bag(D, r, t) {
  const touch = G.input?.touch,
    key = keyOf,
    b = D.bag[G.me] || {};
  const dazed = D.dazed[G.me] > t;
  const wait = (k) => Math.max(0, Math.ceil((D.used[G.me + k] || 0) - t));
  // with a gun the left button shoots: its picture, its name and the shots left
  const me = G.self(),
    gun = r == 'runner' && D.gun[G.me];
  // [class, name, count, key, lit]
  let l;
  if (r == 'runner') {
    l = [
      gun
        ? ['gun', WEAPONS[gun.w].n, '', key('fire'), `gun:${gun.w}:${skinOf(me.look, gun.w)}`]
        : ['bat', 'Flash', b.bat | 0, key('fire')],
      ['peel', 'Peel', b.peel | 0, key('zoom')],
      ['lamp', 'Light', '', key('power'), !D.off[G.me]],
      ['step', 'Sneak', '', key('slide'), !!me.sneak],
    ];
  } else if (r == 'monster') {
    const keys = D.kind == 'puppet' ? ['zoom', 'power'] : ['fire', 'zoom'];
    l = MONSTERS[D.kind].tools.map(([k, n], i) => [k, n, wait(k) > 1 ? wait(k) : '', key(keys[i])]);
    // its two tools are on other keys, the fire button still has hands
    if (D.kind == 'puppet') {
      l.unshift(['claw', 'Claw', '', key('fire')]);
    }
  } else {
    // a ghost can boo once it has come to itself, and flies up and down
    const out = D.out[G.me] != null,
      early = Math.max(0, Math.ceil((D.free[G.me] ?? -9) + 2 - t));
    l = [
      ...(out ? [] : [['boo', 'Boo', Math.max(wait('boo'), early) || '', key('fire')]]),
      ...(touch
        ? []
        : [
            ['up', 'Up', '', key('jump')],
            ['down', 'Down', '', key('slide')],
          ]),
    ];
  }
  if (touch) {
    l = l.filter((q) => q[0] != 'lamp' && q[0] != 'step');
  }
  const s = JSON.stringify(l) + touch + r + dazed;
  if (s != bagSig) {
    bagSig = s;
    // heart and ear for who runs, then a tile with its picture, how many are left in the corner, and the key with the name under it
    E.bag.innerHTML =
      (r == 'runner' ? `<div class="h2-me"><i class="h2-heart">${HEART}</i><i class="h2-ear">${EAR}</i></div>` : '') +
      l
        .map(
          ([k, n, c, key, lit]) =>
            `<div class="hact ${k}${c === 0 || (dazed && (k == 'bat' || k == 'lamp')) ? ' no' : ''}${r != 'runner' && c ? ' wait' : ''}${lit === true ? ' lit' : ''}"><div class="face">${ICON[n == 'Bite' ? 'bite' : k] || ''}<b>${c}</b></div><span>${touch ? '' : cap(key)}${n}</span></div>`,
        )
        .join('');
    if (gun) {
      E.bag.querySelector('.gun .face').prepend(pic(l[0][4], 116, 1));
    }
    if (gun) {
      E.bag.querySelector('.gun .face').title = l[0][1];
    }
    E.shots = gun ? E.bag.querySelector('.gun b') : null;
    E.heart = E.bag.querySelector('.h2-heart');
    E.ear = E.bag.querySelector('.h2-ear');
  }
  if (gun) {
    set(E.shots, String(me.ammo[gun.w] ?? gun.n));
  }
  if (r != 'runner' || !E.heart) {
    return;
  }
  // the heart goes with the fear, the ear lights up while I can be heard
  const f = fear(),
    beat = f > 0.12 ? 1.15 - f * 0.72 : 0;
  const k = beat ? 1 + Math.max(0, Math.sin((t * 6.283) / beat)) ** 6 * 0.35 : 1;
  E.heart.style.transform = `scale(${k.toFixed(2)})`;
  E.heart.classList.toggle('h2-on', f > 0.12);
  E.ear.classList.toggle('h2-on', noise.since(G.me) < 0.8);
  E.ear.classList.toggle('h2-quiet', !!me?.sneak);
}
function jobs(D, r) {
  const seen = watched(D),
    s = D.jobs.map((j) => j.k + (j.done ? 1 : 0)).join() + D.need + D.open + seen + r;
  if (s == jobSig) {
    return;
  }
  jobSig = s;
  E.jobs.innerHTML =
    (D.open
      ? `<b class="h2-out">${EXIT}Way out</b>`
      : D.jobs.map((j) => `<i class="${j.done ? 'h2-done' : ''}">${JOBI[j.k]}</i>`).join('') +
        `<b>${Math.min(done(D), D.need)}/${D.need}</b>`) + (seen ? `<b class="h2-eye" title="Watched">${EYE}</b>` : '');
}
// what the use key does here, and a job that is being done
// the word on the use key. j: the job it stands at, if any. holding: the key is held on that job right now
function askWord(D, q, j, t, holding) {
  const B = G.horror.beat;
  if (!j) {
    return hideWord(D, q, t);
  }
  if (t - B.ok < 0.6) {
    return 'Nice';
  }
  if (t - B.bad < 0.9) {
    return 'Missed';
  }
  return holding ? NAMES[j.k] : `Fix ${NAMES[j.k]}`;
}
// the same without a job: search a hiding place, get into one or out of it again
function hideWord(D, q, t) {
  if (q.k == 'leave') {
    const stay = Math.max(0, Math.ceil((D.since[G.me] || 0) + G.horror.STAY - t));
    return stay < 10 ? `Get out ${stay}` : 'Get out';
  }
  if (q.k == 'hide') {
    const rest = Math.ceil((D.used[G.me + 'hide'] || 0) - t);
    return rest > 0 ? `Hide in ${rest}` : 'Hide';
  }
  return 'Search';
}

function ask(D, r, t, play) {
  const q = play && D.phase == 'hunt' ? G.horror.prompt() : null;
  const no = !q && play && D.phase == 'hunt' && r == 'runner' ? blocked(D) : '';
  hide(E.use, !q && !no);
  if (no) {
    // nothing to press here, and why
    if (useSig != no) {
      useSig = no;
      E.ask.innerHTML = `<b>${no}</b>`;
    }
    hide(E.bar, true);
    hide(E.beat, true);
    E.use.classList.remove('h2-good', 'h2-bad');
  }
  if (!q) {
    return;
  }
  const j = q.k == 'work' ? D.jobs[q.i] : null,
    touch = G.input?.touch,
    B = G.horror.beat;
  const holding = !!j && B.i === q.i && t - B.t < 0.2;
  // how the last beat went is said for a moment
  const word = askWord(D, q, j, t, holding);
  const how = j && !holding ? 'Hold ' : '',
    pad = !!G.input?.pad;
  const s = how + word + touch + pad;
  if (s != useSig) {
    useSig = s;
    E.ask.innerHTML = `${how}${touch ? '' : cap(keyOf('use') || 'E')}<b>${word}</b>`;
    E.hit.innerHTML = touch ? 'Tap here' : cap(pad ? 'RT' : keyOf('jump') || 'Space');
  }
  hide(E.bar, !j);
  const beating = holding && B.at >= 0;
  hide(E.beat, !beating);
  if (B.ok != lastOk) {
    lastOk = B.ok;
    if (B.ok > 0) {
      beats++;
    }
  }
  hide(E.hit, beats >= 2);
  E.use.classList.toggle('h2-good', !!j && t - B.ok < 0.6);
  E.use.classList.toggle('h2-bad', !!j && t - B.bad < 0.9);
  if (j) {
    E.fill.style.transform = `scaleX(${(j.at / JOB).toFixed(3)})`;
  }
  if (!beating) {
    return;
  }
  E.zone.style.left = `${(B.zone * 100).toFixed(1)}%`;
  E.zone.style.width = `${G.horror.ZONE * 100}%`;
  const k = (t - B.at) / G.horror.BEAT;
  E.needle.style.left = `${(clamp(k, 0, 1) * 100).toFixed(1)}%`;
  // now: the whole beat lights up
  E.beat.classList.toggle('h2-now', k >= B.zone && k <= B.zone + G.horror.ZONE);
}
// why there is nothing to do right here: the shut way out, or somebody else in the hiding place
function blocked(D) {
  const me = G.self();
  if (!me?.alive || D.in[G.me] != null) {
    return '';
  }
  const by = (p, far) => Math.hypot(p.x - me.p.x, p.z - me.p.z) < far && Math.abs(p.y - me.p.y) < 2.5;
  if (D.exit && !D.open && by(D.exit.p, 3)) {
    return `Way out: fix ${Math.max(1, D.need - done(D))} more`;
  }
  return Object.values(D.in as Record<string, number>).some((i) => D.hides[i] && by(D.hides[i].p, D.hides[i].r + 0.3))
    ? 'Somebody is in there'
    : '';
}
// where to go: for who runs the jobs and then the way out, for a ghost the monster to boo. A small sign at each place, and
// the nearest one also stays at the edge of the screen, pointing there, with how far it is
// what a runner is shown arrows to: the way out once it is open, before that the jobs still to do
function goals(D) {
  if (D.open && D.exit) {
    return [[D.exit.p, 'out', EXIT]];
  }
  return D.jobs.filter((j) => !j.done).map((j) => [j.p, j.k, JOBI[j.k]]);
}

function marks(D, r, play) {
  const me = G.self(),
    m = G.players.get(D.monster);
  const booer = r == 'ghost' && !(G.me in D.out) && !!m?.alive;
  const on = !!me && play && D.phase == 'hunt' && ((r == 'runner' && D.in[G.me] == null) || booer);
  hide(E.marks, !on);
  if (!on) {
    return;
  }
  const far = (p) => Math.hypot(p.x - me.p.x, p.y - me.p.y, p.z - me.p.z);
  const l = booer ? [[m.p, 'boo', GHOST]] : goals(D);
  l.sort((a, b) => far(a[0]) - far(b[0]));
  const side = 32,
    top = Math.min(150, G.H * 0.36),
    low = Math.min(170, G.H * 0.36);
  let n = 0;
  l.forEach(([p, kind, pic], i) => {
    V3.set(p.x, p.y + 3.4, p.z).applyMatrix4(G.cam.matrixWorldInverse);
    const back = V3.z > 0;
    V3.applyMatrix4(G.cam.projectionMatrix);
    const dx = back ? -V3.x : V3.x,
      dy = back ? -V3.y : V3.y;
    let x = ((dx + 1) / 2) * G.W,
      y = ((1 - dy) / 2) * G.H;
    const off = back || x < side || x > G.W - side || y < top || y > G.H - low;
    const e = off && i ? null : E.marks.children[n];
    if (!e) {
      return;
    }
    n++;
    let turn = '';
    if (off) {
      const vx = dx * G.W,
        vy = back && Math.abs(vx) < 1 ? G.H : -dy * G.H;
      const k = 1 / (Math.max(Math.abs(vx) / (G.W / 2 - side), Math.abs(vy) / (G.H / 2 - Math.max(top, low))) || 1);
      x = G.W / 2 + vx * k;
      y = G.H / 2 + vy * k;
      turn = `rotate(${Math.atan2(vy, vx).toFixed(2)}rad)`;
    }
    if (e._k !== kind) {
      e._k = kind;
      e.innerHTML = pic + '<b></b><u></u>';
      e.className = kind == 'out' ? 'h2-out' : '';
    }
    e.hidden = false;
    e.style.transform = `translate(${x | 0}px,${y | 0}px)`;
    const d = far(p);
    set(e.querySelector('b'), !i && d > 6 ? `${Math.round(d)} m` : '');
    const u = e.querySelector('u');
    hide(u, !turn);
    if (turn) {
      u.style.transform = turn;
    }
    // the nearest mark stands out, one I stand next to is gone
    const shown = i ? 0.7 : 0.95;
    e.style.opacity = d < 3 ? 0 : shown;
  });
  for (; n < MARKS; n++) {
    E.marks.children[n].hidden = true;
  }
}
export function reset() {
  face.stop();
  if (!E) {
    return;
  }
  clear(false);
  for (const k of ['top', 'hp', 'bag', 'edge', 'blind', 'cover', 'jobs', 'use', 'peek', 'marks']) {
    E[k].hidden = true;
  }
  hunted = 0;
}
