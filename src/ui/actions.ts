// What each button does: data-act="name" in the markup calls ACT.name(button). Also "Again" on the results.

import * as rewards from '../rewards.ts';
import * as pop from '../pop.ts';
import * as adventure from '../adventure/screen.ts';
import * as career from '../career.ts';
import { $ } from './dom.ts';
import { choose, keysOpen } from './settings.ts';
import { UI } from './state.ts';
import { ask, back, leaveNet, now, padIs, pickMode, picking, play, quick, setup, withWho } from './screens.ts';
import { G } from './ctx.ts';
import { joinNote, net, netLook } from './online.ts';
import { reals } from './block.ts';
import { cleanSave, names, roll } from './save.ts';
import { secretRest } from './secret.ts';
import { mapSheet } from './mapsheet.ts';
import { optSheet, setOpt } from './options.ts';
import { copy } from './lobby.ts';
import { sparring } from './pause.ts';

export const ACT = {
  keys: () => keysOpen(true),
  keysdone: () => keysOpen(false),
  home: () => (UI.cur == 'home' ? picking(false) : G.setScreen('home')),
  modes: () => picking(!pickMode),
  mode(b) {
    if (b.dataset.mode == 'match') {
      choose('kind', b.dataset.kind || '');
    }
    choose('mode', b.dataset.mode);
    setup();
    joinNote('');
    if (G.W < G.H) {
      picking(false);
    }
  },
  who(b) {
    choose('who', b.dataset.who);
    setup();
    joinNote('');
  },
  go() {
    const m = now(),
      w = withWho();
    if (w == 'online') {
      return G.noNet ? quick(m) : ask(() => quick(m));
    }
    if (w == 'friends') {
      return ask(() => {
        UI.made = true;
        net(() => G.net.host(false, m));
      });
    }
    ask(() => {
      leaveNet();
      play(m);
    });
  },
  mouse: () => padIs('mouse'),
  trackpad: () => padIs('trackpad'),
  locker: () => G.setScreen('locker'),
  settings: () => G.setScreen('settings'),
  den: () =>
    ask(() => {
      leaveNet();
      G.den.enter();
    }),
  road: () => rewards.open(),
  rank: () => G.setScreen('rank'),
  back,
  resume: () => G.setScreen(null),
  async restart(b) {
    if (await pop.sure(b, { title: 'Restart the mission?', yes: 'Restart', no: 'Stay' })) {
      adventure.restart();
    }
  },
  async leave(b) {
    const asks = G.screen == 'pause' && (career.costly() || G.mode == 'zombie' || G.mode == 'horror' || G.variant);
    // Menu sits right beside Lobby, and the host takes the room's seat with them. From pause too, unless the
    // question below comes anyway
    if (
      (G.screen == 'results' || (G.screen == 'pause' && !asks)) &&
      G.online &&
      G.isHost &&
      reals().length &&
      !(await pop.sure(b, {
        title: 'Leave the room?',
        text: 'Your friends are in it.',
        yes: 'Leave',
        no: 'Stay',
        bad: true,
      }))
    ) {
      return;
    }
    if (
      asks &&
      !(await pop.sure(b, {
        title: 'Leave the match?',
        text: leaveCost(),
        yes: 'Leave',
        no: 'Stay',
        bad: true,
      }))
    ) {
      return;
    }
    career.quit();
    leaveNet();
    if (G.mode != 'menu') {
      G.leave();
    }
  },
  // back to what was really earned
  async lockall(b) {
    if (
      !(await pop.sure(b, {
        title: 'Turn the code off?',
        text: 'You keep what you earned.',
        yes: 'Turn off',
        bad: true,
      }))
    ) {
      return;
    }
    G.save.data.all = false;
    cleanSave();
    G.save.write();
    G.local('purse');
    secretRest();
    if (UI.keys) {
      $('.secret input').focus({ preventScroll: true });
    }
  },
  roll(b) {
    roll();
    names();
    b.classList.remove('spin');
    void b.offsetWidth;
    b.classList.add('spin');
  },
  again() {
    again();
  },
  enter() {
    const r = G.net?.room;
    if (r?.random && r.duel) {
      leaveNet();
      return play('duel');
    }
    if (r) {
      G.net.start();
    }
  },
  maps: () => mapSheet(true),
  opts: () => optSheet(true),
  noopts: () => optSheet(false),
  goal: (b) => setOpt('goal', +b.dataset.v),
  nomap: () => mapSheet(false),
  map(b) {
    if (G.net?.room) {
      G.net.setMap(b.dataset.map);
    } else {
      G.maps[now()] = b.dataset.map;
    }
    setup();
    mapSheet(false);
    netLook();
  },
  copy,
  // a browser may keep old scripts for a while, so ask for each again
  async refresh() {
    const l = performance
      .getEntriesByType('resource')
      .map((r) => r.name)
      .filter((u) => u.startsWith(location.origin) && /\.(js|css)(\?|$)/.test(u));
    await Promise.allSettled(l.map((u) => fetch(u, { cache: 'reload' })));
    location.reload();
  },
  resetarena() {
    G.start('practice');
    sparring();
  },
};
function again() {
  if (G.mode == 'duel' && G.online && !G.cup?.on) {
    return G.rules.duelAgain();
  }
  if (G.rules?.rematch) {
    G.rules.rematch();
  } else {
    play(G.mode);
  }
}

// what leaving now costs, said in the question
function leaveCost() {
  if (career.costly()) {
    return G.mode == 'duel' || G.variant?.ranked ? 'It counts as a loss.' : 'It counts as last place.';
  }
  return G.online ? 'It goes on without you.' : 'This game ends here.';
}
