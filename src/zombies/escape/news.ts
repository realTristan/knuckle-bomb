// The state of the way out over the network and what every page says when it changes (banners, toasts, sounds), by
// comparing the new state with the last one heard. result() is how it ended, for the results screen.
// Careful: a field added to st.S goes into pack, unpack here and restore in escape.ts.
import { V } from '../../core.ts';
import {
  C,
  DOOR,
  FROM,
  G,
  GONE,
  HELD,
  LOCKED,
  OFF,
  PART,
  RUN,
  STALL,
  Thing,
  api,
  fitted,
  gone,
  low,
  name,
  say,
  sound,
  st,
  thing,
  toast,
  wave,
  who,
} from './state.ts';

// ---------- everybody ----------
/** The state as it goes over the network. */
export const pack = () => ({
  s: st.S.s,
  trip: st.S.trip,
  n: st.S.n,
  q: st.S.q.map((q) => [q.s, q.a, q.by, q.p, q.z, +q.w.toFixed(3)]),
  r: st.S.r && st.S.r.map((v) => +v.toFixed(3)),
  hp: Math.round(st.S.hp),
  max: st.S.max,
  t: +st.S.t.toFixed(3),
  left: +st.S.left.toFixed(2),
  boss: st.S.boss,
  ab: st.S.ab.slice(),
  out: st.S.out.map((o) => o.slice()),
});
/** A copy of a packed state. */
export const unpack = (d) => ({
  s: d.s,
  trip: d.trip,
  n: d.n,
  q: d.q.map(([s, a, by, p, z, w]) => ({ s, a, by, p: p && p.slice(), z, w })),
  r: d.r && d.r.slice(),
  hp: d.hp,
  max: d.max,
  t: d.t,
  left: d.left,
  boss: d.boss,
  ab: d.ab.slice(),
  out: d.out.map((o) => o.slice()),
});
/** A guest or the host takes over the state and says what changed. */
export function onEsc(d, from) {
  if (!api.on() || !api.fromHost(from) || !Array.isArray(d.q) || d.q.length != 3) {
    return;
  }
  const was = st.seen && st.seen.s == d.s ? st.seen : null;
  st.S = unpack(d);
  st.seen = unpack(d);
  if (was) {
    tell(was);
  }
}
// the toast when a part starts lying about, by what it was before
function lyingNews(was, part) {
  if (was == HELD) {
    return `The ${part} is yours to grab`;
  }
  return was == LOCKED ? 'Fuel can is full' : `The ${part} is up high`;
}
function tell(was) {
  const at = st.S.r && V(st.S.r[0], st.S.r[1], st.S.r[2]);
  st.S.q.forEach((q, k) => {
    const o = was.q[k];
    // the pump spilt
    if (q.s == LOCKED && o.s == LOCKED && q.w < o.w - 0.01) {
      toast('Fuel spilt', '#ff8fb8');
      sound('zombie_tin', { p: V(...q.p) });
    }
    if (q.s == o.s) {
      return;
    }
    if (q.s == HELD) {
      say(`A big one has the ${low(k)}`);
    } else if (q.s == LOCKED) {
      say('The fuel pump is on');
    } else if (q.s == 1 && o.s == 2) {
      toast(`${name(k)} dropped`, '#ff8fb8');
    } else if (q.s == 1) {
      toast(lyingNews(o.s, low(k)));
      sound('zombie_note');
    } else if (q.s == 2) {
      toast(`${who(q.by)} ${q.by === G.me ? 'have' : 'has'} the ${low(k)}`);
      sound('zombie_note', { own: true, pitch: 1.3 });
    } else if (q.s == 3 && at) {
      toast(`${name(k)} fitted ${st.S.q.filter((x) => x.s == 3).length}/3`);
      sound('zombie_lift');
      G.fx?.confetti?.(C.copy(at).setY(at.y + 2), 40);
    }
  });
  if (fitted() && !was.q.every((q) => q.s == 3) && st.S.n == PART) {
    say(wave() >= FROM ? `${Thing()} is ready` : `${Thing()} leaves from wave ${FROM}`);
  }
  if (st.S.ab.length > was.ab.length && st.S.n == DOOR) {
    const id = st.S.ab[st.S.ab.length - 1];
    toast(`${who(id)} ${id === G.me ? 'are' : 'is'} in`);
    sound('zombie_lift');
  }
  if (st.S.n == was.n) {
    return;
  }
  if (st.S.n == RUN) {
    say(was.n == STALL ? 'Engine running' : `Guard the ${thing()}`);
    sound('zombie_wave');
    G.fx?.shake?.(0.5);
  } else if (st.S.n == STALL) {
    toast('Engine stalled', '#ff8fb8');
    sound('zombie_down');
    if (at) {
      G.fx?.explode?.(C.copy(at).setY(at.y + 2), 2.5);
    }
  } else if (st.S.n == DOOR) {
    say('Get on or stay');
    sound('zombie_break');
  } else if (st.S.n == OFF) {
    st.shot = 0;
    sound('zombie_secret');
    if (st.S.ab.length) {
      G.local('zescaped', { ids: st.S.ab.slice(), wave: wave() });
    }
  } else if (st.S.n == PART && was.n == GONE) {
    toast(`A new ${thing()} is here`);
    sound('zombie_radio');
  }
}
// how it ended, for the results
export function result() {
  if (!st.S?.out.length) {
    return null;
  }
  const mine = st.S.out.find((o) => o[0] === G.me),
    out = [],
    left = [];
  for (const p of G.players.values()) {
    if (!p.dummy) {
      (gone(p.id) ? out : left).push(p.name);
    }
  }
  return {
    me: !!mine,
    wave: mine ? mine[1] : Math.max(...st.S.out.map((o) => o[1])),
    out,
    left,
    got: st.S.out.map((o) => o[0]),
  };
}
