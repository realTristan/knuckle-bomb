// Something silly every 45 seconds of a match (not in duel, Horror, Zombies or the den). This is the front door: G.chaos,
// the table of all events (EV), start, reset and the frame step.
//   chaos/state.ts    shared numbers       chaos/turn.ts     order, network, late joiners
//   chaos/props.ts    meshes               chaos/actions.ts  what events do to players
//   chaos/fall.ts     falling things       chaos/duck.ts     the duck      chaos/events/  the events themselves
// Called by main.ts (init once, reset each match, update each frame).
// Careful: a new event goes into one of the events files and into MAIN or EXTRA (state.ts) or it never comes up.
// Everything an event changes (gravity G.grav, sizes, weapons, looks) must be put back by end() and reset().
import { RULE_EVENTS } from './chaos/events/rules.ts';
import { SKY_EVENTS } from './chaos/events/sky.ts';
import { SILLY_EVENTS } from './chaos/events/silly.ts';
import { useGame, G, useChaos, C, sound, WARN } from './chaos/state.ts';
import { start, stop, snapshot, restore, grab, onWarn, onGo, onEnd, plan, playing, lastPlace } from './chaos/turn.ts';
import { buildMeshes } from './chaos/props.ts';
import { V } from './core.ts';

export const EV: Record<string, any> = { ...RULE_EVENTS, ...SKY_EVENTS, ...SILLY_EVENTS };

// ---------- module ----------
export function init(g) {
  useGame(g);
  G.grav = G.air;
  G.chaos = useChaos({
    next: null,
    active: null,
    warn: null,
    pause: false,
    order: [],
    slot: 0,
    seed: 0,
    list: Object.keys(EV).map((k) => ({ k, n: EV[k].n })),
    start,
    stop,
    snapshot,
    restore,
    grab,
  });
  buildMeshes();
  G.on('chaos', onWarn);
  G.on('chaosgo', onGo);
  G.on('chaosend', onEnd);
  // the host gives a point for a banana, and its place tells everyone which one is gone
  G.on('score', (d) => {
    const a = C.active;
    // the King was paid for: a page that becomes host later must not pay again
    if (a?.k == 'king' && d.why == 'king') {
      a.paid = true;
    }
    if (a?.k != 'banana' || d.why != 'banana' || !Array.isArray(d.p)) {
      return;
    }
    const i = a.items.findIndex((b) => Math.abs(b.x - d.p[0]) < 0.02 && Math.abs(b.z - d.p[2]) < 0.02);
    if (i >= 0) {
      a.taken[i] = true;
    }
    const at = V(d.p[0], d.p[1], d.p[2]);
    G.fx?.banana?.(at, 1, d.id);
    sound('coin', d.id == G.me ? null : at);
  });
  G.on('over', () => {
    if (G.mode == 'match') {
      stop();
    }
  });
  // who took the King down
  G.on('die', (d) => {
    if (C.active?.k == 'king' && d.id == C.active.id) {
      C.active.by = d.by;
    }
  });
}

export function reset(g, mode) {
  stop();
  G.grav = G.air;
  C.pause = false;
  C.next = null;
  C.order = [];
  if (mode == 'match' && G.net?.opts.wild !== false) {
    plan(G.isHost ? (Math.random() * 1e9) | 0 : 0);
  }
}

export function update(g, dt) {
  if (!playing()) {
    if (C.active || C.warn) {
      stop();
    }
    return;
  }
  const w = C.warn,
    a = C.active;
  if (w) {
    w.t += dt;
    EV[w.k].warnTick?.(w, w.at - G.time);
    if (G.isHost && G.time >= w.at) {
      G.send('chaosgo', { k: w.k, s: w.s + Math.floor(w.at), id: w.k == 'king' ? lastPlace() : null });
    }
    // the host vanished and nobody took over in time
    else if (G.time > w.at + 4) {
      stop();
    }
    return;
  }
  if (a) {
    a.t += dt;
    const dur = EV[a.k].dur,
      done = EV[a.k].tick?.(a, dt);
    if (C.active !== a) {
      return;
    }
    if (G.isHost ? done || a.t >= dur : a.t > dur + 3) {
      if (G.isHost) {
        G.send('chaosend', { k: a.k });
      } else {
        stop();
      }
    }
    return;
  }
  if (!G.isHost || G.mode != 'match' || C.pause || !C.next) {
    return;
  }
  const wait = C.next.at - G.time;
  // tell the others early, their HUD shows what is next
  if (G.online && !C.told && G.time > 2 && wait > WARN + 3) {
    C.told = true;
    G.send('chaos', { k: 'plan', at: C.next.at, s: C.seed });
  }
  if (wait > WARN) {
    return;
  }
  G.send('chaos', { k: C.next.k, at: Math.max(C.next.at, G.time + 3), s: C.seed });
}
