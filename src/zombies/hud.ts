// Zombies on the screen: the wave and how many are left, friends and their health, who is down, arrows to those you cannot
// see, and the health of the chief. The look is at the end of style.css.
// Called by zombies.ts: init, update (every frame), reset; say() is how every part of Zombies puts up a banner, one
// after the other. Runs on every page and only reads the run. Owns the DOM it builds inside #hud.
// Careful: the key tip at the bottom is not here (shop, escape, hardcore set
// G.ui.hint). A new arrow goal goes into marks(), one at a time in order of importance.
import * as hold from '../ui/hold.ts';
import { V } from '../core.ts';
import { BLEED, REACH } from './state.ts';
import * as areas from './areas.ts';
import * as shop from './shop.ts';
import { paint } from '../names.ts';
import { KINDS } from './kinds.ts';
import * as hard from './hardcore.ts';
import { once } from '../hints.ts';
import * as waves from './waves.ts';
import { icon } from '../icons.ts';
import { lowTop } from '../ui/dom.ts';
const NEAR = 4,
  ARROWS = 10,
  /** so many left: each gets an arrow */
  LAST = 5;
let G,
  E = null,
  phase = '',
  wave = 0,
  tick = 0,
  called = 0;
const chips = new Map(),
  at = V(),
  lines = []; // lines: banners waiting their turn
let free = 0;
const svg = (d, c = '') => `<svg class="${c}" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">${d}</svg>`;
const HEAD = svg(
  '<path d="M12 3c4.6 0 7.600 3 7.800 6.900 2.800-.7 3.100 4.100.2 4.600-.7 4-3.900 6.500-8 6.500s-7.300-2.500-8-6.500c-2.900-.5-2.600-5.300.2-4.600C4.400 6 7.400 3 12 3Z"/><path fill="#1c1230" d="M6.300 10.200a2.600 2.600 0 1 1 5.200 0 2.600 2.600 0 1 1-5.200 0Zm7.700.6a1.500 1.500 0 1 1 3 0 1.500 1.500 0 1 1-3 0ZM7 15.200l10.200 1.300c-.9 2-2.700 2.900-5 2.800-2.500-.2-4.400-1.700-5.200-4.100Z"/><path d="M9 15.4l1 2.100 1.300-1.800ZM14 16l.7 1.900 1.300-1.6Z"/>',
  'z-head',
);
const LIFT = svg('<path d="M12 2l8 9h-4.500v5h-7v-5H4ZM4 18.5h16V22H4Z"/>', 'z-lift');
const DOOR = svg('<path d="M3 3h3v18H3ZM18 3h3v18h-3ZM7 7h4v11H7ZM13 7h4v11h-4Z"/>', 'z-door');
const SHOP = svg(
  '<path d="M5 2h14l1 4H4ZM5 7h14v15h-3v-2H8v2H5ZM8 9v5h8V9Zm0 7v2h8v-2Z" fill-rule="evenodd"/>',
  'z-shop',
);
const AMMO = svg('<path d="M5 22V9l2.5-6L10 9v13ZM14 22V9l2.5-6L19 9v13Z"/>', 'z-ammo');
const CRATE = svg('<path d="M3 6h18v15H3Zm3 3v9h12V9ZM6 9l2-1 10 9-2 1Z" fill-rule="evenodd"/>', 'z-crate');
const ARROW = svg(
  '<path stroke="#1c1230" stroke-width="1" stroke-linejoin="round" d="M23.4 12 18 7.5v9Z"/>',
  'z-point',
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
const fill = (e, k) => {
  k = Math.round(Math.min(1, Math.max(0, k)) * 200) / 200;
  if (e._k !== k) {
    e._k = k;
    e.style.transform = `translateX(${(k - 1) * 100}%)`;
  }
};
const make = (c, html = '') => {
  const d = document.createElement('div');
  d.className = c;
  d.innerHTML = html;
  d.hidden = true;
  return d;
};

// big news of a run, one after the other, so that none writes over another
export function say(t, sub?) {
  lines.push([t, sub]);
  tell();
}
function tell() {
  if (!lines.length || performance.now() < free) {
    return;
  }
  free = performance.now() + 2600;
  G.ui?.banner?.(...lines.shift());
}
/** Once at start: takes G and listens to its messages. */
export function init(g) {
  G = g;
  G.on('zwave', (e) => {
    lines.length = 0;
    free = 0;
    say(`Wave ${e.n}`, waves.theme(e.n)?.n);
  });
  // the first run ever: what this is about, before the first wave
  G.on('zbreak', (e) => {
    if (e.n != 1 || G.mode != 'zombie') {
      return;
    }
    if (once('zgoal')) {
      say('Hold out together', 'Kills pay for the shop');
    }
    if (G.zombies?.hardcore && once('zammo')) {
      say('Ammo runs out', 'Refill at green crates');
    }
  });
  // Hardcore: the one lift of this wave is used up
  G.on('zup', (e) => {
    if (e.id === G.me && G.zombies?.hardcore) {
      G.ui?.toast?.('No second lift this wave', '#ff8fb8');
    }
  });
}
// ui.js makes the page after this file has started, so these wait for the first frame
function build() {
  const hud = document.querySelector('#hud'),
    top = hud?.querySelector('.h-top');
  if (!top) {
    return false;
  }
  E = {
    top: make(
      'z-top',
      '<div class="z-boss box" hidden><b></b><span class="bar"><i></i></span></div><div class="z-info box"><b class="z-wave"></b><span class="z-count">' +
        HEAD +
        '<b></b></span><span class="z-next">Next wave <b></b></span></div><div class="z-crew"></div>',
    ),
    edge: make('z-edge'),
    down: make('z-down box', '<b></b><span class="bar"><i></i></span><span class="z-say"></span>'),
    help: make(
      'z-help box',
      `<span class="z-ring"><svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="16"/><circle class="z-done" cx="20" cy="20" r="16" pathLength="100"/></svg>${LIFT}</span><span></span>`,
    ),
    marks: make('z-marks'),
  };
  top.insertBefore(E.top, top.querySelector('#banner'));
  hud.prepend(E.edge, E.marks);
  hud.append(E.down, E.help);
  const q = (s) => hud.querySelector(s);
  Object.assign(E, {
    boss: q('.z-boss'),
    bossName: q('.z-boss b'),
    bossBar: q('.z-boss i'),
    wave: q('.z-wave'),
    count: q('.z-count'),
    left: q('.z-count b'),
    next: q('.z-next'),
    secs: q('.z-next b'),
    crew: q('.z-crew'),
    downT: q('.z-down>b'),
    downBar: q('.z-down .bar'),
    downFill: q('.z-down i'),
    say: q('.z-say'),
    ring: q('.z-done'),
    ringBox: q('.z-ring'),
    helpT: q('.z-help>span:last-child'),
    arrows: [],
  });
  for (let i = 0; i < ARROWS; i++) {
    const a: HTMLDivElement & { job?: any; point?: any; far?: any } = make(
      'z-mark',
      ARROW + '<i>' + HEAD + LIFT + DOOR + SHOP + AMMO + CRATE + '<span class="z-part"></span></i><b></b>',
    );
    a.job = a.querySelector('.z-part'); // not a.part: every element has one of its own
    a.point = a.querySelector('.z-point');
    a.far = a.querySelector('b');
    E.marks.append(a);
    E.arrows.push(a);
  }
  return true;
}

/** Every frame: the top box, friends, what happened to me, arrows. */
export function update() {
  if (!E && !build()) {
    return;
  }
  tell();
  const Z = G.zombies?.s,
    me = G.self();
  if (Z?.phase == 'wave' && !lines.length && performance.now() > free + 800) {
    for (const z of G.zombies.list) {
      const K = KINDS[z.k];
      if (K.hint && z.alive && z.act != 'rise' && !G.save.data.hints?.includes('z_' + z.k) && once('z_' + z.k)) {
        say(K.n, K.hint);
        break;
      }
    }
  }
  const on = !!Z && !!me && Z.phase != 'wait';
  hide(E.top, !on);
  hide(E.marks, !on || Z.phase == 'over' || G.phase != 'play');
  if (!on) {
    hide(E.edge, true);
    hide(E.down, true);
    hide(E.help, true);
    return;
  }
  const t = G.time,
    brk = Z.phase == 'break';
  if (brk && phase == 'wave' && !areas.news()) {
    say(`Wave ${wave} cleared`);
  }
  phase = Z.phase;
  if (phase == 'wave') {
    wave = Z.wave;
  }
  // the last three seconds of a break are counted down aloud
  const secs = brk ? Math.max(0, Math.ceil(Z.until - t)) : 0;
  if (secs != tick) {
    tick = secs;
    if (secs > 0 && secs <= 3) {
      G.audio?.play?.('countdown', { own: true });
    }
  }
  if (phase == 'wave' && !Z.todo && G.zombies.left == 1 && called != Z.wave) {
    called = Z.wave;
    say('Last one!');
  }
  set(E.wave, `Wave ${Z.wave}`);
  hide(E.wave, !(Z.wave > 0));
  hide(E.count, brk);
  set(E.left, String(G.zombies.left | 0));
  hide(E.next, !brk);
  set(E.secs, String(secs));
  let boss = null;
  for (const z of G.zombies.list) {
    if (KINDS[z.k].boss && z.alive) {
      boss = z;
      break;
    }
  }
  hide(E.boss, !boss);
  if (boss) {
    set(E.bossName, KINDS[boss.k].n);
  }
  if (boss) {
    fill(E.bossBar, boss.hp / boss.maxHp);
  }
  crew(Z);
  self(Z, me, t);
  help(Z, me);
  if (!E.marks.hidden) {
    marks(Z);
  }
}

const healthShare = (p, out) => (out ? 0 : p.hp / p.maxHp);

// one chip for every friend, made once and then only changed
function crew(Z) {
  for (const c of chips.values()) {
    c.seen = false;
  }
  for (const p of G.players.values()) {
    if (p.dummy || p.id === G.me) {
      continue;
    }
    let c = chips.get(p.id);
    if (!c) {
      const e = document.createElement('div');
      e.className = 'z-man box';
      e.innerHTML = `<b></b>${LIFT}<span class="bar"><i></i></span>`;
      E.crew.append(e);
      chips.set(p.id, (c = { e, name: e.querySelector('b'), bar: e.querySelector('i') }));
    }
    c.seen = true;
    // with no lift left, down is as good as out
    const down = p.id in Z.down && !G.zombies.spent(p),
      out = !down && (!p.alive || p.id in Z.down);
    if (c.was !== p.name) {
      c.was = p.name;
      c.name.textContent = p.name;
      paint(c.name, p.look, '');
    }
    c.e.classList.toggle('down', down);
    c.e.classList.toggle('out', out);
    // only who needs help: the rest have their health over their heads
    hide(c.e, !down && !out && p.hp > p.maxHp * 0.4);
    // while somebody is down the bar shows how far the lift is
    fill(c.bar, down ? Z.lift[p.id] || 0 : healthShare(p, out));
  }
  for (const [id, c] of chips) {
    if (!c.seen) {
      c.e.remove();
      chips.delete(id);
    }
  }
}

// what the box says to somebody who is down or out
function downLine(lifted, out, back, spent) {
  if (shop.saved(G.me)) {
    return 'Spare life, hang on';
  }
  if (lifted) {
    return 'Hold on, help is coming';
  }
  if (out) {
    return back;
  }
  if (spent) {
    return 'No second lift this wave';
  }
  const friend = [...G.players.values()].some(
    (p) => p.id !== G.me && !p.dummy && p.alive && !G.zombies.isDown(p),
  );
  return friend ? 'Crawl to a friend' : 'Out until the next break';
}

// what has happened to me: down, or out until the break
function self(Z, me, t) {
  const down = G.me in Z.down,
    out = !down && !me.alive,
    show = (down || out) && !G.zombies.escaped(me) && Z.phase != 'over' && G.phase == 'play';
  hide(E.edge, !show);
  hide(E.down, !show);
  if (!show) {
    return;
  }
  const lifted = down && Z.lift[G.me] > 0,
    spent = down && G.zombies.spent(me);
  set(E.downT, down ? 'You are down' : 'You are out');
  hide(E.downBar, !down || spent);
  // while somebody lifts, the bar is the lift
  E.downBar.classList.toggle('up', lifted);
  if (down) {
    fill(E.downFill, lifted ? Z.lift[G.me] : 1 - (t - Z.down[G.me]) / BLEED);
  }
  const back = me.backAt > t && Z.phase == 'wave' ? `Back in ${Math.ceil(me.backAt - t)}` : 'Back at the next break';
  set(E.say, downLine(lifted, out, back, spent));
}

const liftLine = (d, name) => (d <= REACH * REACH ? `Lifting ${name}` : `Get close to lift ${name}`);

// standing by a friend who is down
function help(Z, me) {
  let best = null,
    d = NEAR * NEAR;
  if (me.alive && !(G.me in Z.down) && G.phase == 'play') {
    for (const id in Z.down) {
      const p = G.players.get(id),
        q = p ? p.p.distanceToSquared(me.p) : d;
      if (q < d) {
        best = p;
        d = q;
      }
    }
  }
  hide(E.help, !best);
  // lifting fills by itself: the ring stands under the crosshair, like every other thing that fills
  if (best && d <= REACH * REACH && !G.zombies.spent(best)) {
    hold.show('', 'Lifting', Z.lift[best.id] || 0, 'lift');
  } else {
    hold.clear('lift');
  }
  if (!best) {
    return;
  }
  const spent = G.zombies.spent(best);
  hide(E.ringBox, spent || d <= REACH * REACH);
  set(E.helpT, spent ? 'Out of lifts' : liftLine(d, best.name));
}

// arrows at the edge of the screen. One goal at a time: a friend who is down (or, down myself, one who can lift me),
// the last five zombies, ammo when dry, the shop, the part of the map that just opened, a crate
let used = 0;
const goal = V();
function nearest(me, list) {
  let best = null,
    top = 1e9;
  for (const p of list) {
    const d = p.distanceToSquared(me.p);
    if (d < top) {
      top = d;
      best = p;
    }
  }
  return best;
}
function friends(Z, me) {
  if (G.me in Z.down) {
    const p =
      !G.zombies.spent(me) &&
      nearest(
        me,
        [...G.players.values()].filter((q) => q !== me && !q.dummy && q.alive && !(q.id in Z.down)).map((q) => q.p),
      );
    if (p) {
      mark(p, true);
    }
    return;
  }
  for (const id in Z.down) {
    const p = id !== G.me && G.players.get(id);
    if (p && !G.zombies.spent(p)) {
      mark(p.p, true);
    }
  }
}
// the prize of a boss and the treat of a break, while they lie there
function crate(Z, me) {
  const l = [];
  for (const c of G.rules?.crates?.values?.() || []) {
    if (c.i >= (Z.phase == 'break' ? 64 : 300)) {
      l.push(goal.clone().set(c.x, c.y + 1, c.z));
    }
  }
  return nearest(me, l);
}
// far away or behind something: its mark stays over it, though it would be on the screen
const unseen = new WeakMap<object, { t: number; on: boolean }>(),
  eye = V(),
  aim = V();
function hiddenFrom(z) {
  let u = unseen.get(z);
  if (!u) {
    unseen.set(z, (u = { t: 0, on: false }));
  }
  if (G.time > u.t || G.time < u.t - 1) {
    u.t = G.time + 0.25;
    eye.copy(G.cam.position);
    aim
      .copy(z.p)
      .setY(z.p.y + 1.2)
      .sub(eye);
    const l = aim.length() || 1;
    u.on = l > 22 || !!G.world.ray(eye, aim.divideScalar(l), Math.max(0.1, l - 1));
  }
  return u.on;
}
function marks(Z) {
  used = 0;
  const me = G.self();
  if (me) {
    friends(Z, me);
  }
  if (Z.phase == 'wave' && !Z.todo && G.zombies.left <= LAST) {
    for (const z of G.zombies.list) {
      if (z.alive) {
        mark(z.p, false, hiddenFrom(z) ? 'zombie' : undefined);
      }
    }
  }
  if (!used && me?.alive && !(G.me in Z.down)) {
    let at, what;
    const out = G.escape?.way(me);
    if ((at = hard.way(me))) {
      what = 'ammo';
    }
    // the next thing to do for the way out, and where
    else if (out) {
      return (mark(out.at, false, 'part', out.k), rest());
    } else if ((at = shop.way(me))) {
      what = 'shop';
    } else if ((at = areas.way(me))) {
      what = 'door';
    } else if ((at = crate(Z, me))) {
      what = 'crate';
    }
    if (at) {
      mark(at, false, what);
    }
  }
  rest();
}
const rest = () => {
  for (let i = used; i < ARROWS; i++) {
    hide(E.arrows[i], true);
  }
};
function mark(p, friend, place?, job?) {
  if (used >= ARROWS) {
    return;
  }
  const c = G.cam,
    w = G.W / 2,
    h = G.H / 2,
    k = Math.tan((c.fov * Math.PI) / 360);
  at.copy(p);
  at.y += 1.5;
  at.applyMatrix4(c.matrixWorldInverse);
  const seen = at.z < 0 && Math.abs(at.x / (-at.z * k * c.aspect)) < 0.9 && Math.abs(at.y / (-at.z * k)) < 0.8;
  // a gate keeps its mark while you look at it, just over it and pointing down
  if (seen && !place) {
    return;
  }
  // behind you points down, so turning either way brings it into sight
  const x = at.x,
    y = at.z > 0 ? at.z : -at.y;
  // kept clear of the boxes at the top, and of the weapons and the key tip at the bottom
  let keep = Math.min(y > 0 ? 200 : 130, G.H * (y > 0 ? 0.32 : 0.24));
  if (y > 0) {
    // above whatever the column of lines really takes, as far as half the screen allows
    keep = Math.max(keep, Math.min(lowTop() + 30, h - 60));
  }
  const s = Math.min((w - 40) / (Math.abs(x) || 1e-6), (h - keep) / (Math.abs(y) || 1e-6));
  const a = E.arrows[used++];
  hide(a, false);
  a.classList.toggle('friend', friend);
  a.classList.toggle('door', place == 'door');
  for (const k of ['shop', 'ammo', 'crate', 'part']) {
    a.classList.toggle(k, place == k);
  }
  if (job && a.job._k !== job) {
    a.job._k = job;
    a.job.innerHTML = icon(job, '');
  }
  const d = Math.round(Math.hypot(p.x - (G.self()?.p.x ?? p.x), p.z - (G.self()?.p.z ?? p.z)));
  set(a.far, d > 12 ? `${d} m` : '');
  a.classList.toggle('over', seen);
  const sx = seen ? w + (at.x / (-at.z * k * c.aspect)) * w : w + x * s,
    sy = seen ? h - (at.y / (-at.z * k)) * h - 40 : h + y * s;
  a.style.transform = `translate(${Math.round(sx)}px,${Math.round(sy)}px)`;
  a.point.style.transform = `rotate(${(seen ? Math.PI / 2 : Math.atan2(y, x)).toFixed(2)}rad)`;
}

/** The screen is left: hides what is on it. */
export function reset() {
  phase = '';
  wave = tick = called = free = 0;
  lines.length = 0;
  hold.clear('lift');
  if (!E) {
    return;
  }
  for (const k of ['top', 'edge', 'down', 'help', 'marks']) {
    E[k].hidden = true;
  }
  for (const c of chips.values()) {
    c.e.remove();
  }
  chips.clear();
}
