// Play of the match. Every page keeps the last few seconds of what it saw, remembers the best moment, and shows it
// over the results: slow motion, a camera of its own, then the dance. Only looks, nothing is sent.
// G.replay is made here (src/types/ui.ts); rules.ts holds the results back while busy().
// Parts in replay/: tape (recording and scoring), actors (stand-in monkes, start/stop), pose (put the stage at one
// moment), machines (vehicles, shots), camera, play.
// Only match, 1v1 and Zombies are recorded (ON, NOT in replay/tables.ts).
// Careful: while it runs, G.zombies.list is moved aside and live vehicles are hidden; stop() must give all of it back.
// G.slow is set to slow motion and back to 1.

import { G, setG } from './replay/ctx.ts';
import { RP } from './replay/state.ts';
import { camera } from './replay/camera.ts';
import { start, stop } from './replay/actors.ts';
import { build, play } from './replay/play.ts';
import { ZREF, capture, events, frame, grabAt, note, onDie, onZed, runs } from './replay/tape.ts';
import { HZ, ON } from './replay/tables.ts';

export function init(g) {
  setG(g);
  G.replay = {
    get on() {
      return !!RP.show;
    },
    // rules.js holds the results back while there is something to see
    busy: () =>
      (!!RP.show && performance.now() - RP.show.at < 20000) ||
      (G.phase == 'results' && !RP.done && !!RP.best && RP.age > 1),
    camera,
    stop,
    // the stand-ins on the stage, for those who draw what is worn; none once the dance is on
    cast: () => (RP.show ? [...RP.show.rigs].map(([id, r]) => ({ id, p: r.p, m: r.m })) : []),
    // a gamepad button, with the same short wait as the keys
    skip: () => {
      if (RP.show && performance.now() - RP.show.at > 600) {
        G.audio?.ui?.('back');
        stop();
      }
    },
    // the stand in a shot belongs to, see src/weapons/shots.ts
    owner: (id) => (RP.show && typeof id === 'string' && id[0] == '~' ? RP.show.rigs.get(id.slice(1))?.p : undefined),
  };
  build();
  addEventListener(
    'keydown',
    (e) => {
      if (!RP.show || !['Escape', 'Space', 'Enter', 'NumpadEnter'].includes(e.code)) {
        return;
      }
      e.preventDefault();
      e.stopImmediatePropagation();
      if (!e.repeat && performance.now() - RP.show.at > 600) {
        G.audio?.ui?.('back');
        stop();
      }
    },
    true,
  );
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      stop();
      if (G.phase == 'results') {
        RP.done = true;
      }
    }
  });
  G.on('die', onDie);
  G.on('zdie', onZed);
  for (const k of ['shot', 'hurt', 'boom', 'act']) {
    G.on(k, (d) => note(k, d));
  }
}
export function reset() {
  stop();
  RP.T = RP.next = RP.head = RP.filled = RP.age = 0;
  RP.best = RP.pending = null;
  RP.done = false;
  events.length = 0;
  runs.clear();
  ZREF.fill(undefined);
}
export function update(g, dt) {
  if (!ON.includes(G.mode)) {
    return;
  }
  if (RP.show) {
    const vm = G.cam.getObjectByName('viewmodel');
    if (vm) {
      vm.visible = false;
    }
    // never hold up the next match
    if (performance.now() - RP.show.at > 20000) {
      return stop();
    }
    return play(G.raw || 0, dt);
  }
  if (RP.done) {
    return;
  }
  RP.T += dt;
  if (RP.T >= RP.next) {
    RP.next = RP.T + 1 / HZ;
    frame();
  }
  const over = G.phase == 'results';
  RP.age = over ? RP.age + (G.raw || 0) : 0;
  if (RP.pending && (RP.T >= grabAt || RP.age > 0.9)) {
    capture();
  }
  if (over && RP.age > 1.1) {
    if (RP.best && !document.hidden && !G.screen) {
      try {
        start();
      } catch (e) {
        console.warn('replay', e);
        stop();
        RP.done = true;
      }
    } else {
      RP.done = true;
    }
  }
}
