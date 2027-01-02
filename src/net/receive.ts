import { G, clamp } from '../core.ts';
import { PROTOCOL, CONTROL, EVENTS, HORROR_ONLY, HORROR_TOO, NOT_ZOMBIE, ZOMBIE_ONLY, MATCH_ONLY, DUEL_ONLY } from './schema.ts';
import { peer, who, admit, block } from './peers.ts';
import { S, now, blocked, live, end, mark, OWN, duel, horror, zombie, duelish, cup } from './session.ts';
import { wasHost } from './host.ts';
import { states } from './move.ts';
import { another } from './join.ts';
import { status, net } from './api.ts';
import { tellLobby, toLobby } from './room.ts';
import { kindOf, applySync, restore } from './sync.ts';

// what can be done in somebody's hideout (js/hideout): walk about, dance, shoot the targets, play with the things
const DEN_OK = new Set(['den', 'denuse', 'shot', 'boom', 'emote', 'act', 'slap', 'slam', 'spawn', 'say', 'drone']);

// our own words on a list of ranks that came from somebody else
const named = (l) => {
  if (Array.isArray(l)) {
    for (const r of l) {
      if (r && typeof r === 'object') {
        r.name = G.players.get(r.id)?.name || 'Monke';
      }
    }
  }
};

// reading. A frame is [sender clock in ms, states or null, [[type,data],...]]

const HOST_CONTROL = new Set(['init', 'sync', 'lobby', 'back']);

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

function item(p, t, raw, isHost, late) {
  if (p.hi?.view && t !== 'hi') {
    return bad(p, 2);
  } // a viewer says hello and nothing else
  if (t === 'hi' && raw && Number.isInteger(raw.v) && raw.v !== PROTOCOL) {
    if (isHost && !S.on && !S.hold) {
      other(raw.v);
    }
    return;
  }
  if (OWN(CONTROL, t)) {
    const d = CONTROL[t](raw);
    if (d === undefined) {
      return bad(p, 2);
    }
    if (HOST_CONTROL.has(t) && !isHost) {
      return soft(p);
    }
    if (t === 'hi') {
      const fresh = !p.hi;
      p.hi ||= d;
      p.hi.rank = d.rank;
      p.hi.pr = d.pr;
      if (fresh && S.lobbied && !S.on) {
        who(p, 'joined');
      }
      if (fresh && d.view) {
        G.local('who', { name: 'Somebody', what: 'is watching' });
      }
      if (live() && G.isHost) {
        admit(p);
      } else if (S.hold && !S.tr.pub) {
        tellLobby();
      }
      if (!S.on) {
        G.local('lobby');
      }
    } else if (t === 'lobby') {
      if (S.view && !S.ran) {
        if (!S.on) {
          net.leave();
          status('failed', 'early');
        }
        return;
      }
      if (!S.on && !S.hold) {
        S.lobby = true;
        S.nobots = !d.bots;
        S.opts = d.opts;
        S.level = d.level;
        S.map = d.map;
        S.size = d.size;
        kindOf(d);
        if (!S.lobbied) {
          setTimeout(
            (s) => {
              s.lobbied = true;
            },
            1500,
            S,
          );
        }
        status('lobby');
        G.local('lobby');
      }
    } else if (t === 'back') {
      if (S.on && !S.tr.pub && !duel()) {
        toLobby();
      }
    } else if (t === 'ready') {
      if (p.hi && p.guard.rate('ready', '')) {
        p.ready = d.r;
        G.local('lobby');
      }
    } else if (t === 'look') {
      if (!p.hi || !p.guard.rate('look', '')) {
        return;
      }
      p.hi.look = d;
      const o = G.players.get(p.id);
      if (o) {
        Object.assign(o.look, d);
        G.local('look', { id: p.id }, p.id);
      }
    } else if (t === 'rank') {
      if (!p.hi || !p.guard.rate('rank', '')) {
        return;
      }
      p.hi.rank = d.rank;
      p.hi.pr = d.pr;
      const o = G.players.get(p.id);
      if (o) {
        o.rank = d.rank;
        o.pr = d.pr;
      }
      if (!S.on) {
        G.local('lobby');
      }
    } else if (t === 'sync') {
      applySync(d);
    }
    // once from each host: it could otherwise start the nuke or rebuild the city again and again
    else if (live() && !(p.gotInit >= (S.moved || 0))) {
      p.gotInit = now();
      const r = d.mods?.rules;
      if (r && typeof r === 'object') {
        r.time = G.time;
        r.endsAt = G.endsAt;
      }
      named(d.mods?.rules?.results?.ranks);
      restore(d.mods);
      // the guards must know these were fired, or their harm is turned away
      for (const w of Array.isArray(d.mods?.weapons) ? d.mods.weapons.slice(0, 24) : []) {
        const o = G.players.get(w?.[1]);
        if (o) {
          S.peers.get(o.owner)?.guard.credit(w[0], o.id);
        }
      }
      if (d.world !== null) {
        G.world?.setState?.(d.world);
      } // last, a duel that moved on a round puts up new walls first
      if (duel()) {
        const back = S.returned;
        S.returned = false;
        if (back && !S.ref.back(G.rules?.duel)) {
          return doubt(3);
        }
        if (!back && !S.ref.begun && G.rules?.duel?.n > 0) {
          return doubt(3);
        }
      } // a duel with me starts at zero
      for (const o of G.players.values()) {
        for (const k of ['score', 'splats', 'deaths', 'streak']) {
          o[k] = clamp(o[k] | 0, 0, 10000);
        }
      }
    }
    return;
  }
  if (!OWN(EVENTS, t)) {
    return bad(p, 2);
  }
  const d = EVENTS[t](raw);
  if (d === undefined) {
    return bad(p, 2);
  }
  if (!S.on || !G.players.has(p.id)) {
    return;
  }
  if (S.game === 'den' && !DEN_OK.has(t)) {
    return;
  }
  if (
    horror()
      ? !HORROR_ONLY.has(t) && !HORROR_TOO.has(t)
      : HORROR_ONLY.has(t) ||
        (zombie() ? NOT_ZOMBIE.has(t) : ZOMBIE_ONLY.has(t) || (duelish() ? MATCH_ONLY : DUEL_ONLY).has(t))
  ) {
    return soft(p);
  }
  // in Horror only the saw, and the guns somebody there has found
  if (
    horror() &&
    ((t === 'shot' && d.w !== 'chainsaw' && !G.horror.armed(d.id, d.w)) || (t === 'boom' && !G.horror.armed(d.by, d.w)))
  ) {
    return;
  }
  const own = duelish() && t === 'shot' && G.rules?.duel?.load;
  if (Array.isArray(own) && own.length && !own.includes(d.w)) {
    return;
  } // not one of the three of this round
  const ok = p.guard.event(t, d, p.id, isHost || late);
  if (ok === 'seen') {
    return hitSeen(d, p.id);
  }
  if (ok === 'bad') {
    return soft(p);
  }
  if (!ok || (document.hidden && ((t === 'shot' && !horror()) || t === 'emote' || t === 'act'))) {
    return;
  } // Horror counts shots
  if (t === 'die') {
    const v = G.players.get(d.id);
    if (!v.alive) {
      return;
    }
    v.diedAt = now();
    if (G.isHost) {
      d.by = S.watch.who(d);
    }
  }
  if (t === 'spawn') {
    const o = G.players.get(d.id);
    if (o.net) {
      o.net.track.ok = null;
    }
    o.fresh = false;
  }
  if (
    t === 'golden' &&
    d.id &&
    G.rules?.golden?.state === 'ground' &&
    G.rules.golden.p.distanceTo(G.players.get(d.id).p) > 20
  ) {
    const s = S;
    doubt(1);
    if (S !== s) {
      return;
    }
  }
  // in a tournament among friends the host's word counts: the book of js/net/referee.js is for two
  if ((!cup() && t === 'duelround' && !S.ref.start(d)) || (!cup() && t === 'duelend' && !S.ref.end(d))) {
    return doubt(3);
  }
  if (HORROR_ONLY.has(t) && !S.watch.spook(t, d)) {
    return doubt(1);
  }
  if (t === 'over' && G.phase === 'play' && !S.watch.fair(d.ranks)) {
    return doubt(3);
  }
  if (t === 'chaosgo') {
    S.watch.chaos(d.k);
  }
  if (t === 'score') {
    S.watch.point(d);
  }
  if (t === 'veh' && d.k === 'hurt') {
    S.watch.car(d.by);
  }
  if (t === 'over') {
    named(d.ranks);
  }
  G.local(t, d, p.id);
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
