// Twice a second, on a timer because frames stop in a hidden tab. Keeps a lobby alive, gives up on rooms that do not
// answer, drops a page that stayed hidden too long, and on the host sends the sync.

import { G } from '../core.ts';
import { S, now, end, hi, duel } from './session.ts';
import { pump } from './move.ts';
import { net, status } from './api.ts';
import { another } from './join.ts';
import { sync } from './sync.ts';

// twice a second, on a timer because frames stop in a hidden tab
export function tick() {
  if (!S?.tr || S.trying || S.early) {
    return;
  }
  const t = now();
  if (!S.on) {
    if (S.hold || S.lobby) {
      if (t - S.sentAt > 2.5) {
        pump(true);
      }
      return;
    } // the relay drops who says nothing
    if (S.view && t - S.t0 > 6) {
      net.leave();
      return status('failed', 'early');
    }
    // the game goes on without me: every seat is taken, and watching is still open
    if (S.kind === 'join' && !S.view && S.shut && t - S.shut > 3) {
      net.offer = S.tr.code;
      end();
      return status('failed', 'full');
    }
    if (t - S.t0 > 6) {
      another();
    } else if (t - S.t0 > 2 && !S.again) {
      S.again = true;
      hi();
      pump(true);
    }
    return;
  }
  if (document.hidden) {
    S.hid ||= t;
    if (t - S.hid > (S.tr.pub ? 180 : 900)) {
      net.leave();
      return status('failed', 'away');
    }
    pump();
  } else {
    S.hid = 0;
  }
  if (duel() && !document.hidden) {
    S.tr.check?.();
  }
  if (!S?.tr || S.trying) {
    return;
  }
  if (G.isHost) {
    if (S.dirty || t - S.syncAt > 1.5) {
      sync();
    }
  }
  // a host that says nothing is no use. The relay drops the silent ones, this is for the stubborn
  else if (t - S.syncAt > 12) {
    if (S.tr.pub && !S.view) {
      another();
    } else {
      net.leave();
      status('failed', 'offline');
    }
  }
}
