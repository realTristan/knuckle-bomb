import { G } from './core.ts';
import { tick } from './net/tick.ts';
import { S, live, queue, look, modeOf, duel, newWish, markTurn } from './net/session.ts';
import { hitSeen } from './net/receive.ts';
import { busy, fill } from './net/host.ts';
import { net } from './net/api.ts';
import { regroup } from './net/room.ts';
import { add } from './net/peers.ts';
import { sync } from './net/sync.ts';
import { keepSeat, takeSeat } from './net/reconnect.ts';
import { smooth, pump } from './net/move.ts';

export async function init() {
  setInterval(tick, 500);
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
    if (G.ui?.ask) {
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

export function update() {
  if (!live()) {
    return;
  }
  smooth();
  pump();
}
