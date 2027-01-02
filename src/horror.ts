// HORROR, the front door of the mode. One player is a monster, all others run, hide and get jobs done until the time is
// up or the way out opens. Somebody else is the monster every round.
//
// Who calls it: main.ts loads this file and calls init(G) once, then reset(G, mode) before every match and update(G, dt)
// every frame. Everybody else (rules.ts, player.ts, the touch buttons, hud, bots) talks to the mode through G.horror,
// which is put together in init below (shape: src/types/horror.ts).
//
// The files of the mode (all in horror/):
//   state.ts     the numbers of the mode, D (the whole state) and the small questions everybody asks it
//   places.ts    where players, batteries, peels and guns lie (worked out from the seed)
//   rounds.ts    how a round begins and ends, and who is paid
//   hands.ts     what MY players may do and how they say it (huse)
//   deeds.ts     what every screen does when a huse arrives, and what only the host then decides
//   events.ts    what the host saw happen (hdo, hitem)
//   cuts.ts      the saw and hands against runners (hswing, hhit)
//   guns.ts      the guns against the monster (hshot)
//   judge.ts     what only the host watches every frame
//   finale.ts    the last half minute
//   controls.ts  my own keys, mouse, pad and the ghost camera
//   bodies.ts    how fast, how big, how hidden everybody is, every frame
//   snapshot.ts  the state as it is sent to somebody who joins late
//   monsters, jobs, noise, look, hud, bots, fear, fright, sound, beast: the four monsters, the things and the show
//
// Who says what counts: everybody keeps the whole state in D, so anybody can go on as the host. The host alone says what
// counts (hround, hhit, hend, hitem, hdo). What a player does (hswing, huse, hshot) is said by its owner, and the host
// looks at it again before it counts. Every handler therefore checks fromHost or fromOwner first.
//
// Careful:
// - D is made new for every match (G.horror.clear) and round() again for every round. A new per player record has to be
//   added to round() in state.ts, to the list under 'renamed' below and, if a late joiner needs it, to snapshot.ts.
// - A handler runs on every screen, so anything random in it differs between screens unless it comes from D.seed.
import {
  on,
  G,
  D,
  rules,
  people,
  PAYDAY,
  runners,
  pay,
  role,
  setGame,
  HUNT,
  armed,
  STAY,
  WAIT,
  BEAT,
  ZONE,
  setState,
  fresh,
  SAW,
  GUNS,
} from './horror/state.ts';
import * as hud from './horror/hud.ts';
import { roles } from './horror/bodies.ts';
import { endgame } from './horror/finale.ts';
import { next, onRound, onEnd } from './horror/rounds.ts';
import { judge } from './horror/judge.ts';
import { guns, onItem, onShot, onFired, forget } from './horror/guns.ts';
import * as noise from './horror/noise.ts';
import * as monsters from './horror/monsters.ts';
import * as bots from './horror/bots.ts';
import * as fear from './horror/fear.ts';
import * as look from './horror/look.ts';
import * as jobs from './horror/jobs.ts';
import { clamp } from './core.ts';
import { hit, onSwing, onHit } from './horror/cuts.ts';
import { settle } from './horror/places.ts';
import { control, drift, bump, saw, prompt, beat, was } from './horror/controls.ts';
import { use, able } from './horror/hands.ts';
import { snapshot, restore } from './horror/snapshot.ts';
import { onUse } from './horror/deeds.ts';
import { onDo } from './horror/events.ts';

// Every frame (main.ts): the order matters, roles before the host judges.
export function update(g, dt) {
  if (!on()) {
    return;
  }
  const raw = dt > 0 ? G.raw || dt : 0;
  if (G.phase == 'play') {
    if (D.phase == 'reveal' && G.time >= D.at) {
      D.phase = 'hunt';
      hud.hunt();
    }
    roles(dt);
    endgame();
    if (D.phase == 'wait') {
      // others need a moment to get here
      D.waitT += raw;
      if (rules() && people().length > 1 && D.waitT > (G.online ? 1.5 : 0.2)) {
        next();
      }
    } else if (D.phase == 'end') {
      // all alone there is no next round, or empty ones would race by
      if ((D.endT -= raw) <= 0) {
        if (D.n >= D.of || (rules() && people().length < 2)) {
          D.done = true;
        } else if (rules()) {
          next();
        }
      }
    } else if (rules()) {
      judge();
    }
    guns();
    if (D.phase != 'wait') {
      noise.update(D);
      monsters.update(D, dt, rules());
    }
    // everybody counts along, so that the next host does not pay twice
    const day = Math.floor((G.time - D.at) / PAYDAY);
    if (D.phase == 'hunt' && day > D.paid) {
      D.paid = day;
      if (rules()) {
        for (const p of runners()) {
          pay(p.id, 'alive');
        }
      }
    }
    bots.ghosts(dt);
  }
  if (G.phase == 'play') {
    fear.update(G.raw || 0);
  }
  look.update(dt);
  if (D.phase == 'wait' || G.screen == 'results' || G.screen == 'unlocked') {
    jobs.hide();
    monsters.hide();
  } else {
    jobs.draw(D, G.raw || 0);
    monsters.draw(D);
  }
  hud.update();
}

// how far away a name can be read: a hidden runner or the monster never gives itself away
function tag(p) {
  if (D.phase == 'wait' || D.hid[p.id] || p.id === D.monster) {
    return 0;
  }
  const mine = role(G.me);
  if (mine == 'ghost') {
    return 30;
  }
  return mine == 'monster' ? 9 : 14;
}

// ---------- module ----------
export function init(g) {
  setGame(g);
  look.init(G);
  hud.init(G);
  bots.init(G);
  fear.init(G);
  monsters.init(G);
  jobs.init(G);
  noise.init(G);
  G.horror = {
    get on() {
      return on();
    },
    get s() {
      return D;
    },
    get done() {
      return !!D?.done;
    },
    get left() {
      if (D?.phase == 'wait') {
        return HUNT;
      }
      return D?.phase == 'end' ? 0 : clamp(D.at + HUNT - G.time, 0, HUNT);
    },
    role,
    runners,
    hit,
    armed,
    settle,
    STAY,
    control,
    use,
    able,
    drift,
    bump,
    saw,
    snapshot,
    restore,
    WAIT,
    prompt,
    beat,
    BEAT,
    ZONE,
    // nobody moves before the hunt begins, if it is the monster. Nor does who sits in a hiding place
    frozen: (p) => on() && ((D.phase == 'reveal' && p.id === D.monster) || D.in[p?.id] != null),
    // not drawn: they are inside something
    in: (id) => on() && D.in[id] != null,
    // the touch buttons ask
    puppeteer: () => on() && D.kind == 'puppet' && D.monster === G.me,
    tag,
    think: bots.think,
    act: bots.act,
    after: hud.after,
    // src/rules.ts calls this before anybody is put anywhere
    clear() {
      setState(G.mode == 'horror' ? fresh() : null);
    },
  };
  for (const [t, f] of Object.entries({
    hround: onRound,
    hend: onEnd,
    hswing: onSwing,
    hhit: onHit,
    huse: onUse,
    hdo: onDo,
    hitem: onItem,
    hshot: onShot,
    shot: onFired,
  })) {
    G.on(t, f);
  }
  G.on('renamed', ({ from, to }) => {
    if (!D) {
      return;
    }
    D.ids = D.ids.map((id) => (id === from ? to : id));
    if (D.monster === from) {
      D.monster = to;
    }
    if (D.last === from) {
      D.last = to;
    }
    for (const k of [
      'been',
      'since',
      'hits',
      'safe',
      'free',
      'bag',
      'burst',
      'hid',
      'still',
      'spots',
      'gun',
      'had',
      'pend',
      'sent',
      'paidHit',
      'off',
      'in',
      'out',
      'seen',
      'slow',
      'dazed',
    ]) {
      if (from in D[k]) {
        D[k][to] = D[k][from];
        delete D[k][from];
      }
    }
    // a wait is kept under id + action
    for (const k of Object.keys(D.used)) {
      if (k.startsWith(from) && k.slice(from.length) in WAIT) {
        D.used[to + k.slice(from.length)] = D.used[k];
        delete D.used[k];
      }
    }
  });
}
// Before every match of any mode: forget held buttons and remove everything of Horror.
export function reset(g, mode) {
  was.alt = was.fire = true;
  if (mode == 'horror') {
    for (const w of [SAW, 'claws', ...Object.keys(GUNS)]) {
      G.assets?.want?.(w);
    }
  }
  look.reset(mode);
  hud.reset();
  forget();
  bots.reset();
  noise.clear();
  jobs.reset();
  monsters.hide();
}
