// Reading what the others send. Size and rate first (guard.ts), then the shape of the frame, then each item: room
// messages to control.ts, game events to gate.ts. Hits are run after the rest of their frame.
// Breaking a rule earns strikes (bad), and too many block the sender. soft() forgives for 4 s after a change of host.

import { G } from '../core.ts';
import { PROTOCOL, CONTROL } from './schema.ts';
import { peer, block } from './peers.ts';
import { S, now, blocked, live, end, mark, OWN } from './session.ts';
import { wasHost } from './host.ts';
import { states } from './move.ts';
import { another } from './join.ts';
import { status } from './api.ts';
import { control } from './control.ts';
import { gate } from './gate.ts';

// reading. A frame is [sender clock in ms, states or null, [[type,data],...]]

// A frame from sender id.
export function receive(id, text) {
  const p = peer(id);
  if (!p) {
    return;
  }
  const isHost = id === S.tr.host,
    g = p.guard;
  g.wide(isHost);
  p.last = now();
  if (!g.pass(text.length)) {
    return judge(p);
  }
  if (text.length > (isHost ? 65536 : 12000)) {
    return bad(p, 8);
  }
  let m;
  try {
    m = JSON.parse(text);
  } catch {
    return bad(p, 4);
  }
  if (
    !Array.isArray(m) ||
    m.length !== 3 ||
    !Number.isInteger(m[0]) ||
    m[0] < 0 ||
    m[0] > 1e11 ||
    !Array.isArray(m[2]) ||
    m[2].length > (isHost ? 400 : 80)
  ) {
    return bad(p, 4);
  }
  // their clock against mine, by the quickest message so far. Lets go slowly, in case it drifts
  const gap = now() - m[0] / 1000;
  p.off = p.off === null || Math.abs(gap - p.off) > 2 || gap < p.off ? gap : p.off + Math.min(0.002, gap - p.off);
  // Careful: what the host queued before the 'sync' that starts a round (the first wave, a horror round) was dropped, as
  // this page was not in that match yet. So that sync is read first
  const i = isHost ? m[2].findIndex((e) => e?.[0] === 'sync' && (!S.on || e[1]?.round !== S.round)) : -1;
  if (i > 0) {
    const [first] = m[2].splice(i, 1);
    // an older sync in the same frame still tells of the last round: after this one it would throw us back into it,
    // and a host who starts over again and again is taken for a cheat
    m[2] = [first, ...m[2].filter((e, n) => n >= i || e?.[0] !== 'sync')];
  }
  const hits = [];
  for (const e of m[2]) {
    if (!S || !S.tr || blocked.has(id)) {
      return;
    }
    if (!Array.isArray(e) || e.length !== 2 || typeof e[0] !== 'string') {
      bad(p, 4);
      return;
    }
    if (!g.item()) {
      return judge(p);
    }
    if (e[0] === 'hit' || e[0] === 'zhit') {
      hits.push(e);
      continue;
    }
    item(p, e[0], e[1], id === S.tr.host, wasHost(id));
  }
  for (const e of hits) {
    if (!S?.tr || blocked.has(id)) {
      return;
    }
    item(p, e[0], e[1], id === S.tr.host, wasHost(id));
  } // a hit is said before the shot it came from
  if (!S?.tr) {
    return;
  }
  if (m[1] !== null && live() && !blocked.has(id) && !p.hi?.view) {
    states(p, m[1], m[0] / 1000 + p.off, id === S.tr.host);
  }
}

// the room belongs to a page of another version. Before the rest of its words, which may mean something else
function other(v) {
  const { code, pub } = S.tr;
  if (v < PROTOCOL && pub && !S.view) {
    return void another();
  }
  end();
  mark(code);
  status('failed', v > PROTOCOL ? 'version' : 'old host');
}

// one thing that somebody said. Control messages run the room (./control.ts), the rest are game events (./gate.ts)
function item(p, t: string, raw: unknown, isHost: boolean, late: boolean) {
  if (p.hi?.view && t !== 'hi') {
    return bad(p, 2);
  } // a viewer says hello and nothing else
  const v = (raw as { v?: number })?.v;
  if (t === 'hi' && Number.isInteger(v) && v !== PROTOCOL) {
    if (isHost && !S.on && !S.hold) {
      other(v);
    }
    return;
  }
  if (OWN(CONTROL, t)) {
    return control(p, t, raw, isHost);
  }
  gate(p, t, raw, isHost || late);
}

// a fair hit on somebody else. Whoever takes a lot of them and never falls is cheating
export function hitSeen(d, owner) {
  const q = S.peers.get(d.to);
  if (!S.watch.hit(d, owner, !!q && now() - q.last < 1)) {
    return;
  }
  if (G.isHost || d.to === S.tr.host) {
    block(d.to);
  }
}

// the host's story does not fit. Small things can go wrong, so it takes a few
export function doubt(n) {
  if (!n || !live() || G.isHost) {
    return;
  }
  const t = now();
  S.doubt = Math.max(0, S.doubt - (t - S.doubtAt) / 60) + n;
  S.doubtAt = t;
  if (S.doubt >= 2.5) {
    block(S.tr.host);
  }
}

// Count k strikes against a sender.
export function bad(p, k) {
  p.guard.bad(k);
  judge(p);
}

// an honest player can say these too, for a moment while the host changes
export function soft(p) {
  if (now() - (S.moved || -99) > 4) {
    bad(p, 1);
  }
}

function judge(p) {
  if (p.guard.out) {
    block(p.id);
  }
}
