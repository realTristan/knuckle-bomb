// Getting into a room: quick, public, private or by code. Called by G.net (api.ts), reconnect.ts and receive.ts.
// enter() is async and the player can change their mind at every await, hence the S checks.
// listeners() is what the transport calls back: somebody joined or left, a new host, data, the line broke or was lost.

import { Referee } from './referee.ts';
import { G } from '../core.ts';
import { Watch } from './watch.ts';
import { open } from './transport.ts';
import type { EnterOptions, Session } from './session.ts';
import { end, S, nameOf, guest, now, sleep, left, mark, hi, newWish, setSession } from './session.ts';
import { net, status } from './api.ts';
import { frame, pump } from './move.ts';
import { peer, gone } from './peers.ts';
import { receive } from './receive.ts';
import { lead } from './room.ts';
import { newHost, solo } from './host.ts';

// joining

// kind: quick, public, private or join. o.game: 'match', 'duel', 'horror' or 'zombie'. With a code the relay says which one it is.
// For the relay Horror and Zombies are a match like any other, the host tells the others (lobby, sync)
// quiet: trying to get back in after the connection broke
export async function enter(kind: string, o: EnterOptions = {}, tries = 0): Promise<boolean | string> {
  if (!o.quiet) {
    newWish();
  }
  end();
  const s: Session = setSession({
    kind,
    tries,
    game: o.game || 'match',
    ref: new Referee(),
    tr: null,
    on: false,
    round: 0,
    peers: new Map(),
    guards: new Map(),
    out: [],
    past: new Map(),
    name: nameOf(G.save.data.name),
    sentAt: 0,
    last: '',
    watch: new Watch(),
    doubt: 0,
    doubtAt: 0,
    chief: null,
    view: !!o.view,
  });
  s.on_ = listeners(s);
  net.last = s.game;
  if (!o.quiet) {
    status({ quick: 'finding', join: 'joining' }[kind] || 'making');
  }
  try {
    const tr = await open(kind, { ...o, game: guest() ? 'match' : o.game }, s.on_);
    if (S !== s) {
      tr.close();
      return;
    }
    s.tr = tr;
    if (!guest() || tr.game === 'duel') {
      s.game = tr.game;
    } else {
      s.map = G.maps[s.game];
    }
    s.t0 = now();
    s.chief = tr.host;
    net.last = s.game;
    // a viewer stands last in line to run a room, and a 1v1 has no third seat
    if (s.view) {
      if (tr.game === 'duel' || tr.host === tr.id) {
        const why = tr.game === 'duel' ? 'no watching' : 'not found';
        end();
        status('failed', why);
        return false;
      }
      tr.tell('away');
    }
    // I loaded the page again in the middle of a 1v1. Keep the seat warm until the game is here, then hear how it stands
    if (o.seat && tr.id === o.seat.id) {
      s.early = true;
      // all of them: a rematch draws another map, and one that is not here threw me out
      let got = false;
      Promise.all([o.seat.map && G.maps.load(o.seat.map), G.maps.all?.(), G.variants.all?.()])
        .catch(() => {})
        .then(() => {
          got = true;
        });
      for (let i = 0; !G.ready || !got; i++) {
        if (i % 30 === 0) {
          tr.send(frame(null, []));
        }
        await sleep(0.05);
        if (S !== s) {
          return;
        }
      }
      s.early = false;
      s.t0 = now();
      s.chief = tr.host;
      if (o.seat.n) {
        s.seat = o.seat;
        s.returned = true;
      }
    }
    if (kind === 'quick' && left.has(tr.code)) {
      return another();
    }
    mark(s.view ? '' : tr.code); // loading the page again would join as a player
    for (const id of tr.ids) {
      peer(id);
    }
    if (s.said) {
      receive(s.said[0], s.said[1]);
      if (S !== s) {
        return;
      }
    } // who the other one is
    if (tr.host === tr.id) {
      lead();
    } else {
      if (!o.quiet) {
        status('joining');
      }
      hi();
      pump(true);
    }
    return true;
  } catch (e) {
    if (S !== s) {
      return;
    }
    s.tr?.close(); // or a socket stays in the room until the relay drops it
    setSession(null);
    const why = /^[a-z ]{1,20}$/.test(e.message) ? e.message : 'offline';
    if (o.quiet) {
      return why;
    }
    if (why !== 'offline') {
      mark('');
    } // or loading the page again is another try
    status('failed', o.link && why === 'not found' ? 'closed' : why);
    return false;
  }
}

// What the transport calls for room s. Calls for a room I already left are ignored.
function listeners(s) {
  const is =
    (f, any?) =>
    (...a) => {
      if (S === s && s.tr && (any || !s.early)) {
        f(...a);
      }
    };
  return {
    join: is((id) => {
      const p = peer(id);
      if (p) {
        p.initAt = -99;
        hi();
      }
      if (s.on) {
        return;
      }
      s.waiting = false;
      if (s.hold && s.tr.pub && p) {
        net.start();
      } else {
        pump(true);
      }
      G.local('lobby');
    }),
    leave: is(gone),
    host: is(newHost),
    data: (id, raw) => {
      if (S !== s || !s.tr) {
        return;
      }
      if (!s.early) {
        receive(id, raw);
      } else if (raw.includes('"hi"')) {
        s.said = [id, raw];
      }
    },
    lost: is(solo, true),
    broken: is(() => {
      s.waiting = true;
    }),
  };
}

// this room does not work out, try another one
export function another() {
  const { kind, tries, tr } = S,
    c = tr.code;
  if (kind === 'join' || tries > 2) {
    end();
    if (kind === 'join') {
      mark(c); // loading the page again is another try
    }
    status('failed', 'offline');
    return false;
  }
  return enter('quick', { not: c, game: S.game }, tries + 1);
}
