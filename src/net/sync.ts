// The host's word on the game: 'sync' every 1.5 s and after changes (who plays, scores, clock, map, rules), and 'init',
// once for a newcomer: what every part wants them to know (its snapshot() / restore(), listed in SNAP).
// Careful: a new part with state that a late joiner must see goes into SNAP, and gets snapshot() and restore().

import { G, clamp, makePlayer } from '../core.ts';
import { MAX } from './transport.ts';
import { WIN } from './referee.ts';
import { OWN, live, S, nameOf, look, now, queue, guest, duel, blocked, duelish } from './session.ts';
import { myOpts, myLevel, begin } from './room.ts';
import { net } from './api.ts';
import { doubt } from './receive.ts';
import { add, drop } from './peers.ts';

// what other modules want a late joiner to know. rules and chaos first, they set the clock
const SNAP = ['cup', 'rules', 'chaos', 'vehicles', 'weapons', 'powers', 'props', 'den', 'party'];

// The host's side of 'init'.
export function collect() {
  const o: Record<string, any> = {};
  for (const k of SNAP) {
    try {
      const v = G[k]?.snapshot?.();
      if (v != null) {
        o[k] = v;
      }
    } catch (e) {
      console.error('snapshot ' + k, e);
    }
  }
  return o;
}

// A newcomer's side of 'init'.
export function restore(o) {
  for (const k of SNAP) {
    if (o && OWN(o, k)) {
      try {
        G[k]?.restore?.(o[k]);
      } catch (e) {
        console.error('restore ' + k, e);
      }
    }
  }
}

// Host: tell everybody how the game stands.
export function sync() {
  if (!live() || !G.isHost) {
    return;
  }
  const rows = [...G.players.values()]
    .slice(0, MAX)
    .map((p) => [
      p.id,
      !!p.bot,
      p.id === G.me ? S.name : S.peers.get(p.id)?.hi?.n || nameOf(p.name),
      look(p.look),
      clamp(p.score, -1000, 10000),
      p.splats | 0,
      p.deaths | 0,
    ]);
  const gold = [...G.players.values()].find((p) => p.golden);
  S.syncAt = now();
  S.dirty = false;
  queue('sync', {
    t: +clamp(G.time, 0, 1e5).toFixed(3),
    end: clamp(G.endsAt, 0, 1e5),
    phase: G.phase === 'results' ? 'results' : 'play',
    ...(G.variant && { vs: G.variants.seed }),
    rows,
    golden: gold ? gold.id : null,
    round: S.round,
    bots: !S.nobots,
    opts: myOpts(),
    level: myLevel(),
    map: G.mapId,
    want: S.map || '',
    size: G.mapSize,
    wx: G.weather?.now,
    ...(guest() && { game: S.game }),
  });
}

// a match, Horror or Zombies: its host knows
export function kindOf(d) {
  if (!duel()) {
    net.last = S.game = d.game || 'match';
  }
}

// Guest: take over the host's sync. Starts the match when its round number moves on.
export function applySync(d) {
  const s = S; // S is another room once I walk out of this one
  if (!S.on && !S.view && !d.rows.some((r) => r[0] === S.tr.id)) {
    S.shut ||= now();
    return;
  } // not let in yet
  S.opts = d.opts;
  if (S.on) {
    G.goal = d.opts.goal;
  }
  if (d.round !== S.round || !S.on) {
    // starting over in the middle of a duel wipes out rounds I won
    if (S.on) {
      const lately = now() - S.roundAt < 8 ? 1 : 0;
      doubt(duel() && S.ref.begun && S.ref.top < WIN ? 3 : lately);
    }
    if (S !== s) {
      return;
    }
    S.ref.clear();
    if (S.seat) {
      S.ref.load(S.seat);
      S.had = S.seat.hp;
      S.seat = null;
    }
    S.round = d.round;
    S.roundAt = now();
    kindOf(d);
    if (d.vs) {
      G.variants.seed = d.vs;
    }
    S.watch.round();
    begin(false, d.map, d.size);
    if (S !== s) {
      return;
    }
  }
  // somebody I blocked still plays for the others, so I miss part of what happens
  if (![...blocked].some((id) => S.tr.ids.has(id))) {
    doubt(S.watch.check(duelish() ? [] : d.rows, d.t));
  }
  if (S !== s) {
    return;
  }
  if (d.wx) {
    G.weather?.set(d.wx);
  } // the host drew it
  S.syncAt = now();
  S.nobots = !d.bots;
  S.level = d.level;
  S.map = d.want;
  S.size = d.size;
  const want = clamp(d.t + Math.min(S.tr.rtt, 1000) / 1000 + 0.06, 0, 1e5),
    off = want - G.time;
  G.time = Math.abs(off) > 0.4 ? want : Math.max(0, G.time + off * 0.15);
  const keep = new Set([G.me]);
  for (const [id, bot, n, lk, score, splats, deaths] of d.rows) {
    let p = G.players.get(id);
    if (bot) {
      if (id === G.me || S.tr.ids.has(id) || (p && !p.bot)) {
        continue;
      }
      if (!p) {
        p = makePlayer({ id, name: nameOf(n), bot: true, owner: S.tr.host, look: lk, alive: false });
        p.p.set(0, -20, 0);
        p.fresh = true;
        G.players.set(id, p);
        G.local('join', { id });
      }
      p.owner = S.tr.host;
    } else if (id !== G.me) {
      const q = S.peers.get(id);
      if (!q?.hi) {
        continue;
      }
      if (!p) {
        add(q, true);
        p = G.players.get(id);
      }
    }
    if (!p) {
      continue;
    }
    keep.add(id);
    if (!duel()) {
      p.score = score;
    } // a duel counts rounds, see referee.js
    p.splats = splats;
    p.deaths = deaths;
    p.golden = d.golden === id;
  }
  for (const id of [...G.players.keys()]) {
    if (!keep.has(id)) {
      drop(id);
    }
  }
}
