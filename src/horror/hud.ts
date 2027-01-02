// Horror: what is on the screen besides the 3d picture, the front door. horror.ts calls init, round, hunt, panic, ended,
// fright, wayOut, update, after (the scare over the picture, fright.ts) and reset. The rest is in hud/:
//   shared.ts  icons, the elements and last written values (HUD), set and hide
//   news.ts    what is said when a round begins, the hunt starts, the way out opens, and the choice of monster
//   tiles.ts   who is left, what I carry, the jobs      ask.ts    the use key: what it would do, and the job's beat bar
//   marks.ts   arrows to the jobs, the way out, the monster
//   cue.ts     a key with a picture under the crosshair when it matters
// Runs on every screen and only reads G.horror.
//
// Careful: players look at the bottom of the screen. What they must do now belongs in ask.ts, near the middle and bottom,
// not only in the line at the top. Key names: keyOf (shared.ts) follows the player's keys and pad, never write a fixed one.
// While the card before the hunt is up (the cover) the tiles and the crosshair are hidden: the card lay on top of them.
import * as hold from '../ui/hold.ts';
import { HUD, MARKS, hide, set, SAWS, NAMED, LEAFY } from './hud/shared.ts';
import * as face from './fright.ts';
import { KINDS } from './monsters.ts';
import { clear, announce } from './hud/news.ts';
import { dot, bag, jobs, watched } from './hud/tiles.ts';
import { ask } from './hud/ask.ts';
import { marks } from './hud/marks.ts';
import { cue } from './hud/cue.ts';
import { fear } from './fear.ts';

export { draw as after } from './fright.ts';

// Once: the elements, the keys for choosing a monster.
export function init(g) {
  HUD.G = g;
  face.init(g);
  // which monster: a number key, or a tap. With the mouse caught there is nothing to click with
  const pick = (i) => {
    const me = HUD.G.self();
    if (me && i >= 0 && i < KINDS.length && HUD.G.horror?.on) {
      HUD.G.horror.use(me, 'pick', null, me.p, { i });
    }
  };
  const open = () => HUD.E && !HUD.E.pick.hidden && !HUD.E.cover.hidden && HUD.G.canPlay();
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
      for (const b of HUD.E.pick.children) {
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
      if (!HUD.G.input?.touch || !HUD.E || HUD.E.use.hidden || HUD.E.beat.hidden || !HUD.G.canPlay()) {
        return;
      }
      const r = HUD.E.beat.getBoundingClientRect();
      if (e.clientX > r.left - 30 && e.clientX < r.right + 30 && e.clientY > r.top - 30 && e.clientY < r.bottom + 40) {
        HUD.G.horror.beat.tap = true;
      }
    },
    true,
  );
}
// ui.js makes the page after this file has started, so these wait for the first round
export function build() {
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
  HUD.E = {
    top: make(
      'box h-hunt',
      '<span class="hr"></span><div class="h2-jobs"></div><div class="heads"></div><b class="ht"></b><div class="h2-hp" hidden><i></i></div>',
    ),
    bag: make('h-bag', ''),
    edge: make('h-edge', ''),
    blind: make('h-blind', ''),
    cover: make(
      'h-cover',
      '<b class="hn"></b><span class="hs"></span><div class="h2-keys"></div><b class="hc"></b><div class="h2-pick"></div>',
    ),
    cue: make('h2-cue', ''),
    use: make(
      'h2-use',
      '<div class="h2-ask"></div><div class="h2-beat"><i></i><b></b><span></span></div>',
    ),
    peek: make('h2-peek', ''),
    marks: make('h2-marks', '<i></i>'.repeat(MARKS)),
  };
  top.insertBefore(HUD.E.top, top.querySelector('#banner'));
  hud.prepend(HUD.E.peek, HUD.E.edge, HUD.E.blind, HUD.E.marks);
  hud.append(HUD.E.bag, HUD.E.use, HUD.E.cue, HUD.E.cover);
  HUD.E.hud = hud;
  const q = (s) => hud.querySelector(s);
  Object.assign(HUD.E, {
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
    keys: q('.h2-keys'),
    ask: q('.h2-ask'),
    beat: q('.h2-beat'),
    zone: q('.h2-beat i'),
    needle: q('.h2-beat b'),
    hit: q('.h2-beat span'),
  });
  return true;
}

// Every frame.
export function update() {
  if (!HUD.E && !build()) {
    return;
  }
  const D = HUD.G.horror.s,
    play = HUD.G.phase == 'play',
    me = HUD.G.self(),
    r = D.phase == 'wait' || !me ? '' : HUD.G.horror.role(HUD.G.me),
    t = HUD.G.time;
  hide(HUD.E.top, !r);
  hide(HUD.E.edge, !r);
  hide(HUD.E.cover, D.phase != 'reveal' || !play);
  hide(
    HUD.E.bag,
    !r || !play || D.phase == 'end' || D.phase == 'reveal' || (D.out[HUD.G.me] != null && !!HUD.G.input?.touch),
  );
  // one box: the round before the hunt, then the jobs in its place
  hide(HUD.E.round, D.phase == 'hunt');
  hide(HUD.E.jobs, !r || D.phase != 'hunt');
  hide(HUD.E.peek, !r || !play || D.in[HUD.G.me] == null);
  // its health shows once it has been hurt
  hide(HUD.E.hp, !r || D.hp >= D.hpMax || D.phase == 'end');
  if (!HUD.E.hp.hidden && HUD.E.life._v !== D.hp) {
    HUD.E.life._v = D.hp;
    HUD.E.life.style.transform = `scaleX(${(D.hp / D.hpMax).toFixed(3)})`;
  }
  face.show(!HUD.E.cover.hidden, D.monster === HUD.G.me);
  clear(face.busy());
  if (!r) {
    HUD.E.blind.hidden = HUD.E.use.hidden = HUD.E.marks.hidden = HUD.E.cue.hidden = true;
    hold.clear('horror');
    return;
  }
  // who runs gets the screen back after a moment
  HUD.E.cover.classList.toggle('h2-away', D.monster !== HUD.G.me && D.at - t < 3);
  if (!HUD.E.cover.hidden) {
    announce(D, r);
    set(HUD.E.count, String(Math.max(1, Math.ceil(D.at - t))));
  }
  // out of the round: what happened and what is left to do, once the fright is over
  const out = D.out[HUD.G.me] != null;
  if (
    r == 'ghost' &&
    play &&
    D.phase == 'hunt' &&
    HUD.told != D.n &&
    !face.busy() &&
    (out || D.free[HUD.G.me] != null)
  ) {
    HUD.told = D.n;
    HUD.G.ui?.banner?.(out ? 'You got away' : 'You are a ghost', out ? '' : 'Boo near the monster');
  }
  const left = Math.ceil(HUD.G.horror.left);
  set(HUD.E.round, `Round ${D.n} of ${D.of}`);
  set(HUD.E.time, `${(left / 60) | 0}:${String(left % 60).padStart(2, '0')}`);
  HUD.E.top.classList.toggle('hot', D.panic && D.phase == 'hunt');
  HUD.E.edge.classList.toggle('h2-panic', D.panic && D.phase == 'hunt');
  const s = [
    D.n,
    D.monster,
    ...D.ids.map((id) => id + HUD.G.horror.role(id) + HUD.G.players.has(id) + (D.hits[id] || 0) + (id in D.out)),
  ].join();
  if (s != HUD.sig) {
    HUD.sig = s;
    HUD.E.heads.innerHTML =
      D.ids
        .filter((id) => id !== D.monster && HUD.G.players.has(id))
        .map((id) => dot(D, id))
        .join('') + `<i class="saw">${SAWS}</i>`;
  }
  bag(D, r, t);
  HUD.E.bag.classList.toggle('h2-calm', D.phase == 'hunt' && t - HUD.hunted > NAMED);
  jobs(D, r);
  ask(D, r, t, play);
  marks(D, r, play);
  cue(D, r, t, play);
  const f = r == 'runner' ? fear() : 0;
  // the Howler is blind, so its screen is darkest at the edge
  const own = D.kind == 'howl' ? 1 : 0.55;
  const fog = (r == 'monster' ? own : 0.5 + f * 0.5).toFixed(2);
  if (HUD.E.edge._o !== fog) {
    HUD.E.edge.style.opacity = HUD.E.edge._o = fog;
  }
  HUD.E.edge.classList.toggle('red', r == 'monster');
  HUD.E.edge.classList.toggle('bush', !!D.hid[HUD.G.me]);
  HUD.E.edge.classList.toggle('h2-watched', watched(D));
  if (!HUD.E.peek.hidden) {
    HUD.E.peek.classList.toggle('h2-leaf', LEAFY.includes(D.hides[D.in[HUD.G.me]]?.k));
  }
  const k = r == 'monster' && D.blind > t ? Math.min(1, (D.blind - t) * 1.6) : 0;
  hide(HUD.E.blind, k <= 0);
  if (k > 0) {
    HUD.E.blind.style.opacity = k.toFixed(2);
  }
}
// Before every match.
export function reset() {
  face.stop();
  if (!HUD.E) {
    return;
  }
  clear(false);
  hold.clear('horror');
  for (const k of ['top', 'hp', 'bag', 'edge', 'blind', 'cover', 'jobs', 'use', 'peek', 'marks', 'cue']) {
    HUD.E[k].hidden = true;
  }
  HUD.hunted = 0;
  HUD.got = null;
  HUD.beats = 0;
}
export { HUD } from './hud/shared.ts';
export { round } from './hud/news.ts';
export { hunt } from './hud/news.ts';
export { panic } from './hud/news.ts';
export { ended } from './hud/news.ts';
export { fright } from './hud/news.ts';
export { wayOut } from './hud/news.ts';
