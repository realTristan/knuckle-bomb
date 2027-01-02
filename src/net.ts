// Online play: the front door of src/net/. main.ts calls init() once and update() every frame.
//
// Every page simulates only its own players. One page, the host, also runs the clock, the scores, the bots, the zombies
// and the chaos. The relay (relay/) only passes messages on, so nothing it carries is trusted.
//
// What hangs on G: G.net (net/api.ts). Who may change what:
//   net/session.ts    S, the one object with everything about the current room (dies with it)
//   net/api.ts        G.net, what the screens call            net/join.ts       getting into a room
//   net/room.ts       lobby, begin a match, back to lobby     net/reconnect.ts  broken lines and reloads
//   net/host.ts       who runs the room, and losing the relay net/peers.ts      people coming and going
//   net/sync.ts       the host's word on the game             net/move.ts       positions out and in
//   net/receive.ts    reading frames                          net/control.ts    room messages
//   net/gate.ts       game events from others                 net/tick.ts       twice a second, also when hidden
//   net/schema.ts     the shape of every message              net/guard.ts      what one sender can have done
//   net/watch.ts      does the host or a player cheat         net/referee.ts    the 1v1 book of the guest
//   net/transport.ts  WebSocket to the relay, or tabs for tests
//
// Careful:
// - A new message needs a rule in net/schema/, a line in net/schema/rooms.ts (host only? which rooms?), a check in
//   net/guard if it can hurt or give something, and PROTOCOL in net/schema.ts goes up.
// - A new mode must be in: EnterOptions.game, guest() (session.ts), modeOf(), kindOf() (sync.ts), CONTROL.sync.game,
//   belongs() (gate.ts), fill() (host.ts) and setGame() (api.ts).
// - Anything kept per match in S must be cleared in toLobby() AND regroup() (room.ts), and what is kept per player in
//   gone() (peers.ts).

import { G, WEAPONS } from './core.ts';
import { fair } from './net/guard.ts';
import { isLocal } from './net/transport.ts';
import { tick } from './net/tick.ts';
import { sure } from './pop.ts';
import { S, live, queue, look, modeOf, duel, newWish, markTurn, mark } from './net/session.ts';
import { hitSeen } from './net/receive.ts';
import { busy, fill } from './net/host.ts';
import { net } from './net/api.ts';
import { regroup } from './net/room.ts';
import { add } from './net/peers.ts';
import { sync } from './net/sync.ts';
import { keepSeat, takeSeat } from './net/reconnect.ts';
import { smooth, pump } from './net/move.ts';

// Called once by main.ts. Hangs the room on the game's local events and on the page (hidden, closed, invited).
export async function init() {
  setInterval(tick, 500);
  // a gun without an entry in guard/limits.ts is silently refused for everybody else, so say it while testing
  if (isLocal) {
    const bare = Object.keys(WEAPONS).filter((k) => !fair(k));
    if (bare.length) {
      console.warn('no net limits for: ' + bare.join(', '));
    }
  }
  const dirty = () => {
    if (S) {
      S.dirty = true;
    }
  };
  G.on('join', dirty);
  G.on('gone', dirty);
  // what my own players do counts as seen too
  G.on('hit', (d, from) => {
    if (live() && from === G.me && d.by != null && !G.mine(G.players.get(d.to)) && G.mine(G.players.get(d.by))) {
      hitSeen(d, G.me);
    }
  });
  G.on('veh', (d, from) => {
    if (live() && from === G.me && d.k === 'hurt') {
      S.watch.car(d.by);
    }
  });
  G.on('die', (d) => {
    if (live()) {
      S.watch.died(d);
      S.ref.died(d.id);
    }
  });
  G.on('hurt', (d) => {
    if (live()) {
      S.ref.hurt(d);
    }
  });
  G.on('pow', (d) => {
    if (live() && (d.g === 'heal' || d.g === 'shield')) {
      S.watch.gift(d.id);
    }
  });
  // rounds I run myself go in the same book. Those of the other side were checked before they got here
  G.on('duelround', (d, from) => {
    markTurn();
    if (live()) {
      S.watch.hurts.clear();
      if (from === G.me) {
        S.ref.start(d, true);
      }
    }
  });
  G.on('hround', () => {
    markTurn();
  });
  G.on('duelend', (d, from) => {
    if (live() && from === G.me) {
      S.ref.end(d, true);
    }
  });
  G.on('gone', (d) => {
    if (S) {
      S.watch.gone(d.id);
    }
  });
  // new clothes from the locker
  G.on('look', ({ id }) => {
    if (live() && !S.view && id === G.me) {
      queue('look', look(G.self()?.look || G.save.data));
    }
  });
  G.on('over', () => {
    if (live()) {
      busy();
    }
  });
  G.on('left', () => {
    if (!S) {
      newWish();
    } else if (!S.starting) {
      net.leave();
    }
  });
  G.on('started', ({ mode }) => {
    if (!S) {
      newWish();
    } else {
      S.ready = false;
      for (const p of S.peers.values()) {
        p.ready = false;
      }
    }
    if (!live() || S.starting) {
      return;
    }
    if (mode !== modeOf(S.game)) {
      return net.leave();
    }
    // a rematch: the host began again and everybody follows at the next sync
    if (!G.isHost) {
      S.round = -1;
      return;
    }
    const s = S;
    if (duel() && !S.peers.size) {
      return setTimeout(() => {
        if (S === s && s.on && !s.peers.size) {
          regroup();
        }
      });
    }
    S.ref.clear();
    S.round++;
    for (const p of S.peers.values()) {
      if (p.hi) {
        add(p);
      }
    }
    fill();
    sync();
    busy();
  });
  document.addEventListener('visibilitychange', () => {
    if (S?.tr && S.on && !S.view) {
      S.tr.tell(document.hidden ? 'away' : 'back');
    }
  });
  const invited = () => {
    const c = /^#room=([A-Za-z]{5})$/.exec(location.hash)?.[1].toUpperCase();
    if (!c || S?.tr?.code === c) {
      return;
    }
    const go = () => {
      if (G.mode !== 'menu') {
        G.leave();
      }
      G.net.join(c, true);
    };
    // an invitation pasted in a running match does not walk out of it without asking
    if (G.mode !== 'menu') {
      const middle = { getBoundingClientRect: () => new DOMRect(innerWidth / 2, innerHeight * 0.62, 0, 0) };
      document.exitPointerLock?.();
      sure(middle as HTMLElement, { title: 'Join this room?', yes: 'Join', no: 'Stay here', bad: true }).then((yes) => {
        if (yes) {
          go();
        } else {
          mark(S?.tr?.code || '');
        }
      });
    } else if (G.ui?.ask) {
      G.ui.ask(go);
    } else {
      go();
    }
  };
  addEventListener('pagehide', keepSeat);
  G.on('shown', async () => {
    if (!(await takeSeat())) {
      invited();
    }
  });
  addEventListener('hashchange', invited);
}

// Every frame: draw the others between their last two positions and send mine when it is time.
export function update() {
  if (!live()) {
    return;
  }
  smooth();
  pump();
}
