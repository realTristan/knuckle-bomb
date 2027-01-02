// Twice a second, on a timer because frames stop in a hidden tab. Keeps a lobby alive, gives up on rooms that do not
// answer, drops a page that stayed hidden too long, and on the host sends the sync.

import { G } from '../core.ts';
import { S, now, end, hi, duel } from './session.ts';
import { pump } from './move.ts';
import { net, status } from './api.ts';
import { another } from './join.ts';
import { sync } from './sync.ts';
import { tellLobby } from './room.ts';
import { solo } from './host.ts';

// twice a second, on a timer because frames stop in a hidden tab
export function tick() {
  if (!S?.tr || S.trying || S.early) {
    return;
  }
  const t = now();
  // Careful: a page that hung while building a map counted that time against the host and went to the menu, with the
  // syncs still waiting to be read. Time in which this page did nothing is not the other side's silence
  const hung = S.ticked ? t - S.ticked - 0.5 : 0;
  S.ticked = t;
  if (hung > 1.5) {
    S.t0 += hung;
    if (!G.isHost) {
      S.syncAt += hung;
    }
    if (S.shut) {
      S.shut += hung;
    }
  }
  // a line can die without closing (dead wifi). In every kind of room, not only a 1v1
  if (!document.hidden) {
    // a duel has only ten seconds to get its seat back. Elsewhere a slow machine gets longer before the line is cut
    S.tr.check?.(duel() ? 2800 : 7000);
    if (!S?.tr || S.trying) {
      return;
    }
  }
  if (!S.on) {
    if (S.tell && S.hold && !S.tr.pub) {
      S.tell = false;
      tellLobby();
    }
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
    if (S.kind === 'join' && !S.view && S.shut && t - S.shut > 5) {
      net.offer = S.tr.code;
      end();
      return status('failed', 'full');
    }
    // Careful: a slow machine, or a busy host, takes longer than 6 s and the room is fine. Wait once the host has spoken
    let limit = S.kind === 'join' ? 10 : 6;
    if (S.peers.get(S.tr.host)?.hi) {
      limit = 20;
    }
    if (t - S.t0 > limit) {
      another();
    } else if (t - (S.hiAt ?? S.t0) > 3) {
      S.hiAt = t;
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
      // the same room again, not out into the menu. snap: the relay keeps the seat of a duellist
      const tr = S.tr;
      (tr.snap || tr.close)();
      solo('offline');
    }
  }
}
