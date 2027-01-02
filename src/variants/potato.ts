// Hot potato: one monke has the bomb. Hit somebody, or run into them, and it is theirs. Who holds it when the time is up is
// out, and comes back tiny: no bomb for them, but they can still shove everybody about.
// The host says who holds it and when it blows, and every page has the whole state, so any of them can go on.
// The parts are in potato/. Host: potato/host.ts. The messages every page hears are in on: {} below.
import { clamp, PAL, arr, V } from '../core.ts';
import { makeMark } from './mark.ts';
import {
  P,
  S,
  whole,
  G,
  tick,
  setTick,
  X,
  live,
  NOBACK,
  GRACE,
  setPulse,
  A,
  SHOVED,
  out,
  GAP,
  name,
  inside,
  BREAK,
  wins,
  setXState,
  setGState,
  flee,
  setSState,
  FIRST,
  shown,
  setShown,
  panic,
  sign,
  el,
  setEl,
  setPanic,
  setSign,
  hot,
  FAST,
  B,
  BOMB,
} from './potato/state.ts';
import { grow, shove, boom, win, run, shrink, may, alarm, standing } from './potato/host.ts';
import { bombTitle, make, place, carrierText } from './potato/bomb.ts';

export default {
  sculpts: ['modes'],
  on: {
    pbomb(d) {
      const at = d.v?.[0],
        len = d.v?.[1];
      if (!P(d.a) || !Number.isFinite(at) || !Number.isFinite(len)) {
        return;
      }
      const fresh = d.i !== S.round || S.phase != 'live',
        round = whole(d.i, 999);
      // a new round: the ones who were out come back by themselves, see respawn
      if (round != S.round) {
        grow();
      }
      Object.assign(S, {
        phase: 'live',
        holder: d.a,
        round,
        at: clamp(at, G.time - 1, G.time + 30),
        len: clamp(len, 1, 30),
        back: null,
        passT: G.time,
        grace: fresh ? false : S.grace,
      });
      setTick(0);
      if (!fresh) {
        return;
      }
      const p = P(d.a),
        last = at > G.endsAt - 2;
      X.say(bombTitle(last, p), p.id == G.me ? 'Shoot or bump to pass' : '');
      X.sound('siren');
    },
    ppass(d) {
      const p = P(d.b),
        q = P(d.a);
      if (!p || !live()) {
        return;
      }
      Object.assign(S, { holder: p.id, back: d.a, backT: G.time + NOBACK, passT: G.time });
      if (!S.grace && S.at - G.time < GRACE) {
        Object.assign(S, { at: G.time + GRACE, grace: true });
      }
      setPulse(1);
      setTick(0);
      A.copy(p.p).y += 2.2;
      G.fx?.ring?.(A, 3.5, 0.35, PAL.orange, 0);
      G.fx?.confetti?.(A, 14);
      G.fx?.pop?.('Tag', A, 40, PAL.orange, true);
      if (q) {
        shove(p, q.p, SHOVED * 0.6);
      }
      X.sound('boing', p);
      if (p.id == G.me) {
        X.say('You have it', 'Shoot or bump to pass');
        G.audio?.play?.('low', { own: 1 });
        G.fx?.shake?.(0.4);
      } else if (q?.id == G.me) {
        G.audio?.play?.('coin', { own: 1 });
        G.fx?.pop?.('Passed', A, 28, PAL.cyan);
      }
    },
    pout(d) {
      const p = P(d.a);
      if (!p) {
        return;
      }
      out.add(p.id);
      Object.assign(S, { phase: 'gap', holder: null, next: G.time + GAP });
      boom(p, whole(d.i, 1e6));
      X.say(name(p) + (p.id == G.me ? ' are out' : ' is out'), p.id == G.me ? 'Shove them' : inside().length + ' left');
      if (G.mine(p) && p.alive) {
        G.send('die', { id: p.id, by: null, w: 'bomb', head: false, p: arr(p.p), dir: [0, 1, 0], f: 40 });
      }
    },
    pwin(d) {
      const p = d.a && P(d.a);
      Object.assign(S, { phase: 'wait', holder: null, next: G.time + BREAK });
      grow();
      if (!p) {
        return;
      }
      wins.set(p.id, whole(d.i, 999));
      win(p);
    },
  },

  start(x) {
    setXState(x);
    setGState(x.G);
    out.clear();
    wins.clear();
    flee.clear();
    setSState({
      phase: 'wait',
      holder: null,
      round: 0,
      at: 0,
      len: 15,
      next: G.time + FIRST,
      back: null,
      backT: 0,
      passT: 0,
      grace: false,
    });
    setShown('');
    setTick(setPulse(0));
    const K = make();
    K.bomb.visible = K.mark.visible = false;
    X.layer.add(K.bomb, K.mark);
    // no rides here: whoever sat in one could not be tagged
    G.vehicles?.clear?.(1e9);
    X.say('Hot potato', 'Do not hold it when it blows');
  },
  stop() {
    grow();
    wins.clear();
    flee.clear();
    panic?.remove();
    sign?.remove();
    setSState(setEl(setPanic(setSign(null))));
  },

  update(dt) {
    G.vehicles?.clear?.(1e9);
    if (X.host) {
      run();
    }
    shrink();
    // faster and higher the less there is left
    const p = live() && S.holder && P(S.holder);
    if (!p) {
      return;
    }
    const k = clamp((S.at - G.time) / S.len, 0, 1);
    if (G.audio) {
      G.audio.intensity = Math.max(G.audio.intensity || 0, 1 - k);
    }
    if (setTick(tick - dt) > 0) {
      return;
    }
    setTick(0.09 + k * 0.8);
    setPulse(1);
    G.audio?.play?.(
      'mine',
      p.id == G.me ? { own: 1, pitch: 1.9 - k * 0.9 } : { p: p.p, pitch: 1.9 - k * 0.9, vol: 1.3 },
    );
    G.fx?.ring?.(A.copy(p.p).setY(p.p.y + 0.15), 2.4 + (1 - k) * 2, 0.3, PAL.pink);
    if (p.id == G.me && hot()) {
      G.fx?.shake?.(0.12);
    }
  },
  // hits do no harm here, they only push. Falling off the map is still falling
  allow(to, by, d) {
    if (by && d.w != 'fall') {
      d.dmg = 0.1;
    }
    return true;
  },
  onHurt(d) {
    if (!X.host || !live() || d.by != S.holder || d.by == d.id) {
      return;
    }
    const h = P(d.by),
      q = P(d.id);
    if (h && may(q, h)) {
      X.send('ppass', { a: h.id, b: q.id });
    }
  },
  // the one with the bomb is a bit quicker, see run() in src/powerups.ts
  pace: (p) => (S && live() && S.holder == p.id ? FAST : 1),
  // recorded for the play of the match
  holds: (p) => !!S && live() && S.holder == p.id,

  over(late) {
    if (!late) {
      return null;
    }
    const l = X.people(),
      worth = (p) => (wins.get(p.id) || 0) * 1e4 + (p.score || 0);
    const top = Math.max(0, ...l.map(worth));
    return { win: l.filter((p) => worth(p) == top).map((p) => p.id) };
  },

  // rounds won, for the results
  tally: (id) => wins.get(id) || 0,

  bot(p) {
    if (!S || !live() || out.has(p.id)) {
      return null;
    }
    if (p.id == S.holder) {
      let best = null,
        near = 1e9;
      for (const q of G.players.values()) {
        if (q === p || !q.alive || q.dummy || out.has(q.id) || (q.id == S.back && G.time < S.backT)) {
          continue;
        }
        const d = p.p.distanceTo(q.p);
        if (d < near) {
          near = d;
          best = q;
        }
      }
      return best && { go: best.p, at: best, run: true };
    }
    const h = P(S.holder);
    if (!h) {
      return null;
    }
    const d = p.p.distanceTo(h.p);
    // far from it: go about, and never towards the one who has it
    if (d > 24) {
      let q = null,
        near = 40;
      for (const o of G.players.values()) {
        if (o === p || o === h || !o.alive || o.dummy || out.has(o.id)) {
          continue;
        }
        const l = p.p.distanceTo(o.p);
        if (l < near) {
          near = l;
          q = o;
        }
      }
      return { at: q };
    }
    let f = flee.get(p.id);
    // each one runs its own way, or they would all go as one
    if (!f) {
      flee.set(p.id, (f = { go: V(), t: -9, lean: 0 }));
    }
    if (G.time > f.t || f.t > G.time + 2) {
      f.t = G.time + 0.5 + Math.random() * 0.6;
      f.lean = (Math.random() - 0.5) * 1.4;
      const W = G.world,
        bx = W.bounds.x - 3,
        bz = W.bounds.z - 3,
        away = Math.atan2(p.p.z - h.p.z, p.p.x - h.p.x) + f.lean;
      // straight away from it, or off to one side where the map ends
      for (const turn of [0, 0.8, -0.8, 1.6, -1.6, 2.4, -2.4]) {
        const x = p.p.x + Math.cos(away + turn) * 12,
          z = p.p.z + Math.sin(away + turn) * 12;
        B.set(clamp(x, -bx, bx), 0, clamp(z, -bz, bz));
        if (B.x == x && B.z == z) {
          break;
        }
      }
      f.go.set(B.x, W.ground(B.x, B.z, p.p.y + 6), B.z);
    }
    return { go: f.go, at: d < 16 ? h : undefined, run: true };
  },

  hud(root) {
    root.innerHTML = `<div class="mo-po"><div class="mo-po-clock">${BOMB}<b></b></div><b class="mo-po-who"></b><small class="mo-po-wins" hidden></small></div>`;
    setEl({
      box: root.firstChild,
      time: root.querySelector('.mo-po-clock b'),
      who: root.querySelector('.mo-po-who'),
      wins: root.querySelector('.mo-po-wins'),
    });
    setShown('');
    if (!sign) {
      setSign(makeMark(BOMB, '#ee2f78'));
    }
  },
  draw(dt = 0) {
    if (!S) {
      return;
    }
    place(dt);
    alarm();
    if (!el) {
      return;
    }
    const on = live(),
      p = on && P(S.holder),
      s = Math.max(0, Math.ceil((on ? S.at : S.next) - G.time));
    const idle = X.people().length < 2 ? 'Waiting for players' : 'Next bomb';
    const carrier = carrierText(p, idle);
    const mine = p && p.id == G.me ? 'Pass it!' : carrier;
    const who = out.has(G.me) ? 'Out: shove them' : mine;
    const held = p?.id == G.me ? ' mine' : '';
    const cls = 'mo-po' + (on ? held : ' idle') + (on && s <= 5 ? ' hot' : '');
    // the rounds only between two bombs
    const tally = on ? '' : standing(),
      sig = cls + s + who + tally;
    if (sig == shown) {
      return;
    }
    setShown(sig);
    el.box.className = cls;
    el.time.textContent = s;
    el.who.textContent = who;
    el.wins.textContent = tally;
    el.wins.hidden = !tally;
  },

  snapshot: () => S && { ...S, out: [...out], wins: Object.fromEntries(wins) },
  restore(s) {
    if (!S || !s || typeof s !== 'object') {
      return;
    }
    const n = (x, lo, hi, d = lo) => (Number.isFinite(x) ? clamp(x, lo, hi) : d);
    Object.assign(S, {
      grace: !!s.grace,
      phase: ['wait', 'gap', 'live'].includes(s.phase) ? s.phase : 'wait',
      holder: typeof s.holder === 'string' ? s.holder : null,
      round: whole(s.round, 999),
      at: n(s.at, G.time - 1, G.time + 30),
      len: n(s.len, 1, 30, 15),
      next: n(s.next, 0, G.time + 10, G.time),
      back: typeof s.back === 'string' ? s.back : null,
      backT: n(s.backT, 0, G.time + NOBACK),
      passT: G.time,
    });
    out.clear();
    wins.clear();
    if (Array.isArray(s.out)) {
      for (const id of s.out.slice(0, 16)) {
        if (typeof id === 'string') {
          out.add(id);
        }
      }
    }
    for (const [id, w] of Object.entries(s.wins || {}).slice(0, 16)) {
      wins.set(id, whole(w, 999));
    }
  },
};
