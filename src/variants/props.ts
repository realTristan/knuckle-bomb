// Prop hide: half of the people are things of the map, the others hunt them. Time to hide first, with the hunters' eyes
// shut, then the hunt. Things of the same kinds stand all over (from the seed, the same on every page), and a hunter
// who shoots one gets it in the face. A found hider joins the hunters, so nobody sits and watches. Hiders can make noise
// for bananas, hunters can shout Boo so that things jump, and the last hider runs faster and blows the hunters away.
// Sides swap every round.
// The parts are in props/. Host: rounds.ts and the asks in on: {} below. Careful: stop() must make every disguised
// player a monke again and give the camera back.
import { G, clamp, V } from '../core.ts';
import { still, over, standing } from './props/rounds.ts';
import {
  hider,
  X,
  setXState,
  S,
  setSState,
  fresh,
  blind,
  E,
  setEState,
  setBlind,
  DAZE,
  hunting,
  LAST_PACE,
  world,
  ROUNDS,
  num,
  SEATS,
  CHANGES,
  fromHost,
  ready,
  NEAR,
  spin,
  NAMES,
} from './props/state.ts';
import { minds, bot } from './props/bots.ts';
import { touched } from './props/shots.ts';
import { build, disguise, drop, things } from './props/things.ts';
import { hook } from './props/disguise.ts';
import { update } from './props/keys.ts';
import { found, reveal, backfire, noise, boo, lastOne, blast } from './props/events.ts';
import { hud, draw } from './props/hud.ts';
import { deal, owns } from './props/deal.ts';

export default {
  plain: false,
  still,
  hider,
  noRide: (p) => (hider(p) ? 'No rides while hiding' : ''),
  asks: ['pbe', 'pfix', 'ptaunt', 'phoot', 'poops'],
  start(x) {
    setXState(x);
    setSState(fresh());
    minds.clear();
    touched.clear();
    build();
    hook();
  },
  stop() {
    for (const p of G.players.values()) {
      if (p.disguised) {
        disguise(p, false);
        p.scale = 1;
      }
    }
    G.thirdPerson = false;
    drop();
    blind?.remove();
    E?.box.remove();
    setEState(setBlind(setXState(setSState(null))));
    minds.clear();
  },
  update,
  onDie(d) {
    if (!S?.round || S.phase == 'end') {
      return;
    }
    const p = G.players.get(d.id),
      by = d.by != null && d.by !== d.id && G.players.get(d.by);
    if (!p) {
      return;
    }
    // a hunter is only away for a moment
    if (!hider(p)) {
      S.back.set(p.id, (p.respawnAt = G.time + DAZE));
      return;
    }
    disguise(p, false);
    S.out.add(p.id);
    found(p, by);
    if (by && X.host) {
      X.add(by.id, 10, d.p);
    }
  },
  // nothing hurts while they hide, and only hunters hurt, only hiders
  allow(to, by) {
    return hunting() && hider(to) && !hider(by);
  },
  weapon(p) {
    if (S && (S.phase == 'hide' || (hider(p) && S.phase != 'wait'))) {
      return '';
    }
    // handed back here, as handing it to src/variants.ts would leave them that one gun only
    if (!p.w) {
      p.w = p.load[0];
    }
    return null;
  },
  respawn(p) {
    if (S && S.phase == 'hunt' && G.time < (S.back.get(p.id) ?? 0)) {
      return false;
    }
  },
  delay: 1,
  soon: (p) => !!S && G.time < (S.back.get(p.id) ?? 0),
  deadText: (p) => (S && G.time < (S.back.get(p.id) ?? 0) ? 'Back in ' + Math.ceil(S.back.get(p.id) - G.time) : ''),
  pace: (p) => (S && hunting() && S.last === p.id && hider(p) ? LAST_PACE : 1),
  // the hunters wait where they are
  move(p, v) {
    if (!S || S.phase != 'hide' || hider(p) || !p.alive) {
      return;
    }
    let a = S.anchor.get(p.id);
    if (!a || Math.hypot(a.x - p.p.x, a.z - p.p.z) > 4) {
      S.anchor.set(p.id, (a = p.p.clone()));
    }
    p.p.x = a.x;
    p.p.z = a.z;
    v.x = v.z = 0;
    v.y = Math.min(v.y, 0);
  },
  over,
  tally: (id) => S?.wins.get(id) || 0,
  bot,
  hud,
  draw,
  snapshot() {
    if (!S) {
      return null;
    }
    return {
      r: S.round,
      ph: S.phase,
      until: S.until,
      hide: S.hide,
      out: [...S.out],
      last: S.last,
      forms: [...S.forms].map(([id, f]) => [id, f.k, f.left, f.lock]),
      wins: [...S.wins],
    };
  },
  restore(s) {
    if (!S || !world || !s) {
      return;
    }
    const ids = (l) => (Array.isArray(l) ? l.filter((k) => typeof k === 'string') : []);
    S.round = clamp(s.r | 0, 0, ROUNDS);
    S.phase = ['wait', 'hide', 'hunt', 'end'].includes(s.ph) ? s.ph : 'wait';
    S.until = num(s.until) ? s.until : G.time;
    S.hide = ids(s.hide).slice(0, SEATS);
    S.out = new Set(ids(s.out));
    S.last = typeof s.last === 'string' ? s.last : null;
    S.forms = new Map();
    for (const e of Array.isArray(s.forms) ? s.forms : []) {
      if (Array.isArray(e) && typeof e[0] === 'string' && world.sets.has(e[1])) {
        S.forms.set(e[0], { k: e[1], left: clamp(e[2] | 0, 0, CHANGES), lock: num(e[3]) ? e[3] : null });
      }
    }
    S.wins = new Map(
      (Array.isArray(s.wins) ? s.wins : []).filter((e) => Array.isArray(e) && typeof e[0] === 'string' && num(e[1])),
    );
  },
  on: {
    pround(d, from) {
      if (!S || !world || !fromHost(from) || !(d.i >= 1 && d.i <= ROUNDS) || !Array.isArray(d.l)) {
        return;
      }
      Object.assign(S, { round: d.i, phase: 'hide', until: (d.n || 0) / 10, hide: d.l.slice(0, SEATS) });
      for (const m of [S.out, S.anchor, S.beat, S.heard, S.hurt, S.cool, S.back, S.hop, S.oops]) {
        m.clear();
      }
      Object.assign(S, { last: null, rushed: false, tick: 0 });
      deal();
      const me = G.self();
      if (me) {
        X.say(hider(me) ? 'Hide' : 'Hunt', 'Round ' + d.i + ' of ' + ROUNDS);
      }
      for (const p of G.players.values()) {
        if (G.mine(p) && !p.dummy) {
          G.rules.respawn(p);
        }
      }
    },
    pphase(d, from) {
      if (!S || !fromHost(from) || d.i != S.round || (d.k != 'hunt' && d.k != 'end') || d.k == S.phase) {
        return;
      }
      S.phase = d.k;
      S.until = (d.n || 0) / 10;
      const me = G.self();
      if (d.k == 'hunt') {
        X.say(me && hider(me) ? 'Hold still' : 'Find them', '');
        X.sound('siren');
        return;
      }
      const won = d.v?.[0] === 1;
      // the ones who were found do not win with anybody
      for (const p of X.people()) {
        if (won ? hider(p) : !S.hide.includes(p.id)) {
          S.wins.set(p.id, (S.wins.get(p.id) || 0) + 1);
        }
      }
      reveal(won);
      X.say(won ? 'Hiders win' : 'Hunters win', standing());
      X.sound(me && S.hide.includes(me.id) == won ? 'win' : 'crown');
    },
    // a hider asks
    pbe(d, from) {
      if (!X.host || !S || !world || !owns(d, from) || !world.sets.has(d.k)) {
        return;
      }
      const p = G.players.get(d.a),
        f = S.forms.get(d.a);
      if (!p.alive || !hider(p) || !f || f.left <= 0 || f.k == d.k || (S.phase != 'hide' && S.phase != 'hunt')) {
        return;
      }
      for (const q of things()) {
        if (q.k == d.k && Math.hypot(q.x - p.p.x, q.z - p.p.z) < 11) {
          return X.send('pform', { a: p.id, k: d.k, n: f.left - 1 });
        }
      }
    },
    // a taunt, or for the last one the blast
    ptaunt(d, from) {
      if (!X.host || !S || !hunting() || !owns(d, from) || !ready(d.a)) {
        return;
      }
      const p = G.players.get(d.a);
      if (!p.alive || !hider(p)) {
        return;
      }
      if (S.last === p.id) {
        return X.send('pblast', { a: p.id });
      }
      const near = X.people().some((q) => q.alive && !hider(q) && q.p.distanceTo(p.p) < NEAR);
      X.add(p.id, near ? 5 : 2, spin([p.p.x, p.p.y, p.p.z]));
      X.send('pnoise', { a: p.id, i: (Math.random() * 1e6) | 0 });
    },
    phoot(d, from) {
      if (!X.host || !S || !hunting() || !owns(d, from) || !ready(d.a)) {
        return;
      }
      const p = G.players.get(d.a);
      if (p.alive && !hider(p)) {
        X.send('pboo', { a: p.id, i: (Math.random() * 1e6) | 0 });
      }
    },
    // a hunter says what they just shot that was only a thing
    poops(d, from) {
      if (!X.host || !S || !hunting() || !owns(d, from) || !Object.hasOwn(NAMES, d.k) || !Array.isArray(d.p)) {
        return;
      }
      if (G.time - (S.oops.get(d.a) ?? -9) < 0.8) {
        return;
      }
      S.oops.set(d.a, G.time);
      X.send('poof', { a: d.a, k: d.k, p: d.p });
    },
    poof(d, from) {
      const p = G.players.get(d.a);
      if (S && world && p && fromHost(from) && Object.hasOwn(NAMES, d.k) && Array.isArray(d.p)) {
        backfire(p, d.k, d.p);
      }
    },
    pnoise(d, from) {
      const p = G.players.get(d.a);
      if (S && p && fromHost(from)) {
        noise(p, d.i | 0);
      }
    },
    pboo(d, from) {
      const p = G.players.get(d.a);
      if (S && world && p && fromHost(from)) {
        boo(p, d.i | 0);
      }
    },
    plast(d, from) {
      const p = G.players.get(d.a);
      if (S && p && fromHost(from) && S.last !== p.id) {
        lastOne(p);
      }
    },
    pblast(d, from) {
      const p = G.players.get(d.a);
      if (S && p && fromHost(from)) {
        blast(p);
      }
    },
    pfix(d, from) {
      if (X.host && S && owns(d, from) && S.forms.has(d.a)) {
        X.send('plock', { a: d.a, i: d.i ? 1 : 0, n: clamp(d.n | 0, 0, 628) });
      }
    },
    pform(d, from) {
      const f = S?.forms.get(d.a),
        p = G.players.get(d.a);
      if (!f || !p || !world?.sets.has(d.k) || !fromHost(from)) {
        return;
      }
      f.k = d.k;
      f.left = clamp(d.n | 0, 0, CHANGES);
      for (let i = 7; i--;) {
        G.fx?.puff?.({
          p: V(p.p.x + Math.random() - 0.5, p.p.y + Math.random() * 1.6, p.p.z + Math.random() - 0.5),
          s: 0.3,
          grow: 0.1,
          c: '#ffffff',
          c2: '#c9b199',
          life: 0.35,
        });
      }
      X.sound('pop', p.p);
    },
    plock(d, from) {
      const f = S?.forms.get(d.a),
        p = G.players.get(d.a);
      if (!f || !p || !fromHost(from)) {
        return;
      }
      f.lock = d.i ? (d.n || 0) / 100 : null;
      if (d.a === G.me) {
        X.sound('tap');
      }
    },
  },
};
