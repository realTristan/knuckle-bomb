// King of the tower: stand on the marked roof alone and it pays. The tower comes down under your feet floor by floor,
// then the next one is marked. Pads throw you up from the street. The host marks, blows and pays, every page works
// out who stands there.
// The parts are in tower/. Host: sites.ts and play.ts run(). on: {} below is every page.
import { clamp, PAL, V, arr } from '../core.ts';
import { makeMark } from './mark.ts';
import {
  T,
  G,
  LONGEST,
  CALM,
  padT,
  setPadT,
  X,
  A,
  R,
  WARN,
  AGAIN,
  pads,
  setXState,
  setGState,
  setTState,
  setPay,
  look,
  setLook,
  shown,
  setShown,
  later,
  flying,
  el,
  setEl,
  sign,
  setSign,
  FIRST,
  topOf,
  vehicle,
  inZone,
  LAST,
  topScore,
  GOAL,
  PAD_R,
  FINALE,
  winners,
  CROWN,
} from './tower/state.ts';
import { level, layPads, fly, launch } from './tower/pads.ts';
import { blow, finale, runLater } from './tower/bangs.ts';
import { make, paintZone, holderText } from './tower/mesh.ts';
import { next, prepare } from './tower/sites.ts';
import { watch, cheer, run } from './tower/play.ts';
export { crownMesh } from './tower/mesh.ts';

export default {
  sculpts: ['modes'],
  on: {
    tmark(d) {
      if (!T || !Array.isArray(d.p) || d.p.length != 3 || !d.p.every(Number.isFinite) || !Number.isInteger(d.n)) {
        return;
      }
      const first = !T.n;
      T.p.fromArray(d.p);
      const born = clamp(Number(d.v?.[0]) || G.time, G.time - LONGEST, G.time + 1);
      Object.assign(T, {
        n: d.n,
        top: T.p.y,
        born,
        when: born + CALM,
        boom: 0,
        floors: 0,
        gone: false,
        state: 0,
        holder: null,
        last: null,
      });
      level();
      layPads();
      setPadT(2);
      X.say(first ? 'Take the tower' : 'New tower', !first ? 'Follow the beam' : 'Stand on top alone to score');
      G.audio?.play?.(first ? 'siren' : 'levelup', { own: 1 });
      A.copy(T.p).y += 1;
      G.fx?.confetti?.(A, 60);
      G.fx?.ring?.(A, R * 2, 0.6, PAL.yel, 1);
    },
    twarn(d) {
      if (!T || d.n != T.n || !Number.isFinite(d.v?.[0])) {
        return;
      }
      T.boom = clamp(d.v[0], G.time, G.time + WARN + 1);
      T.kind = d.k == 'all' ? 'all' : 'floor';
      T.count = 0;
      X.say(T.kind == 'all' ? 'Tower blows' : 'Floor drops', 'Hang on');
      G.audio?.play?.('siren', { own: 1 });
    },
    tblow(d) {
      if (!T || d.n != T.n || T.gone) {
        return;
      }
      const all = d.k == 'all';
      blow(all, d.v?.[0] | 0);
      T.boom = 0;
      T.floors++;
      T.when = G.time + (all ? 1.6 : AGAIN);
      if (all) {
        T.gone = true;
        T.state = 0;
        T.holder = null;
        pads.length = 0;
        X.say('Tower down');
      }
    },
    tend(d) {
      if (!T || T.final) {
        return;
      }
      T.final = G.time;
      T.win = (d.l || []).filter((id) => G.players.has(id));
      T.state = 0;
      finale(d.v?.[0] | 0);
      const w = G.players.get(T.win.includes(G.me) ? G.me : T.win[0]);
      const king = w && (w.id == G.me ? 'You are king' : w.name + ' is king');
      X.say(king || 'Time', 'Bring it all down');
      if (w) {
        A.copy(w.p).y += 3;
        G.fx?.confetti?.(A, 90);
      }
    },
  },

  start(x) {
    setXState(x);
    setGState(x.G);
    setTState({
      n: 0,
      p: V(),
      top: 0,
      born: 0,
      when: 0,
      boom: 0,
      kind: 'floor',
      count: 0,
      floors: 0,
      gone: false,
      state: 0,
      holder: null,
      last: null,
      since: 0,
      beat: 0,
      hot: false,
      cried: 0,
      final: 0,
      win: [],
      double: false,
      near: false,
    });
    setPay(setLook(setPadT(0)));
    setShown('');
    later.length = pads.length = 0;
    flying.clear();
    const K = make();
    K.group.visible = K.crown.visible = false;
    for (const j of K.jumps) {
      j.g.visible = false;
      X.layer.add(j.g);
    }
    X.layer.add(K.group, K.crown);
  },
  stop() {
    setTState(null);
    setEl(null);
    setShown('');
    later.length = pads.length = 0;
    flying.clear();
    sign?.remove();
    setSign(null);
  },

  update(dt) {
    runLater();
    if (T.final) {
      return;
    }
    if (!T.n) {
      if (X.host && G.time > FIRST) {
        next();
      } else if (X.host) {
        prepare();
      }
      return;
    }
    if (setLook(look - dt) <= 0) {
      setLook(0.2);
      T.top = topOf(T.p.x, T.p.y, T.p.z);
    }
    // rubble moves the ways up
    if (setPadT(padT - dt) <= 0) {
      setPadT(1.5);
      layPads();
    }
    if (!T.gone) {
      watch();
    }
    const me = G.self();
    if (me?.alive && !T.gone && vehicle(me) && inZone(me.p) && G.time > (T.told || 0)) {
      T.told = G.time + 12;
      G.ui?.toast?.('Get out to hold it', PAL.yel);
    }
    const h = T.state == 1 && G.players.get(T.holder);
    if (h) {
      cheer(h);
    }
    if (T.boom) {
      const left = Math.ceil(T.boom - G.time);
      if (left != T.count && left > 0) {
        T.count = left;
        G.audio?.play?.('countdown', { p: T.p });
        A.copy(T.p).y = T.top + 0.2;
        G.fx?.ring?.(A, R * 1.4, 0.5, PAL.pink, 1);
      }
    }
    if (!T.double && G.endsAt - G.time < LAST) {
      T.double = true;
      X.say('Last minute', 'Double points');
      G.audio?.play?.('siren', { own: 1 });
    }
    if (!T.near && topScore() >= GOAL - 20) {
      T.near = true;
      X.say('Almost king');
      G.audio?.play?.('siren', { own: 1 });
    }
    if (X.host) {
      run(dt);
    }
  },

  move(p, v) {
    if (!T?.n || T.gone || T.final || G.vehicles?.of?.(p.id)) {
      return;
    }
    const f = flying.get(p.id);
    if (f) {
      return fly(p, v, f);
    }
    for (const q of pads) {
      if (Math.abs(p.p.y - q.y) < 0.8 && (p.p.x - q.x) ** 2 + (p.p.z - q.z) ** 2 < PAD_R * PAD_R) {
        return launch(p);
      }
    }
  },

  // knocking somebody off pays, so there is always a way to score, also while it is contested
  onDie(d) {
    if (!T?.n || T.gone || T.final || !Array.isArray(d.p) || !d.by || d.by == d.id || !inZone(A.fromArray(d.p), 1)) {
      return;
    }
    const by = G.players.get(d.by);
    if (!by) {
      return;
    }
    const king = d.id == T.holder,
      n = king ? 5 : 3;
    if (by.id == G.me) {
      A.y += 4;
      G.fx?.pop?.((king ? 'Dethroned +' : 'Knocked off +') + n, A, 30, PAL.yel, true);
      X.sound('coin');
    }
    if (X.host) {
      X.add(by.id, n, d.p, 'tower');
    }
  },

  over(late) {
    if (T?.final) {
      return G.time > T.final + FINALE - 0.4 ? { win: T.win } : null;
    }
    return late ? { win: winners() } : null;
  },

  // up there, each to their own corner, and at whoever else wants it
  bot(p) {
    if (!T?.n || T.gone) {
      return null;
    }
    let foe = null,
      best = 1e9;
    for (const q of G.players.values()) {
      if (q === p || !q.alive || q.dummy) {
        continue;
      }
      // one who stands on it counts as much nearer than they are
      const d = p.p.distanceTo(q.p) - (inZone(q.p) ? 20 : 0);
      if (d < best) {
        best = d;
        foe = q;
      }
    }
    let h = 0;
    for (const c of p.id) {
      h = (h * 31 + c.charCodeAt(0)) | 0;
    }
    h = Math.abs(h);
    const there = inZone(p.p),
      at = foe && (best < 0 || p.p.distanceTo(foe.p) < (there ? 22 : 10)) ? foe : undefined;
    // half of them take a pad when they are down in the street, the others climb
    let go = null;
    if (h % 2 == 0 && p.p.y < T.top - 2.5 && !flying.has(p.id)) {
      let near = 30;
      for (const q of pads) {
        const d = p.p.distanceTo(q);
        if (d < near) {
          near = d;
          go = q;
        }
      }
    }
    // never standing still for long
    const a = (h % 628) / 100 + Math.floor(G.time / 1.4 + (h % 7)) * 2.4;
    go ||= V(T.p.x + Math.cos(a) * 1.8, T.top, T.p.z + Math.sin(a) * 1.8);
    return { go, at, run: true };
  },

  hud(root) {
    root.innerHTML = `<div class="mo-tw"><div class="mo-tw-head">${CROWN}<b class="mo-tw-who"></b><span></span></div>
<div class="mo-tw-bar"><i class="lead"></i><i class="me"></i></div></div>`;
    setEl({
      box: root.firstChild,
      who: root.querySelector('.mo-tw-who'),
      n: root.querySelector('.mo-tw-head span'),
      lead: root.querySelector('i.lead'),
      me: root.querySelector('i.me'),
    });
    setShown('');
  },
  draw() {
    if (!T) {
      return;
    }
    paintZone();
    // the way to the tower, until I stand on it
    const me = G.self();
    if (!sign) {
      setSign(makeMark(CROWN, '#ffcb1f'));
    }
    if (T.n && !T.gone && !T.final && me && !inZone(me.p)) {
      sign.at(A.set(T.p.x, T.top, T.p.z));
    } else {
      sign.off();
    }
    if (!el) {
      return;
    }
    const mine = G.self()?.score || 0,
      h = T.holder && G.players.get(T.holder),
      top = topScore();
    const left = T.boom ? Math.max(1, Math.ceil(T.boom - G.time)) : 0;
    const who = holderText(h, left);
    let tone = '';
    if (left || T.state == 2) {
      tone = ' fight';
    } else if (h) {
      tone = h.id == G.me ? ' mine' : ' theirs';
    }
    const cls = 'mo-tw' + tone;
    const sig = cls + who + mine + ' ' + top;
    if (sig == shown) {
      return;
    }
    setShown(sig);
    el.box.className = cls;
    el.who.textContent = who;
    el.n.textContent = mine + ' of ' + GOAL;
    el.me.style.width = Math.min(100, (mine / GOAL) * 100) + '%';
    el.lead.style.width = Math.min(100, (top / GOAL) * 100) + '%';
  },

  snapshot: () =>
    T && {
      p: arr(T.p),
      n: T.n,
      born: T.born,
      when: T.when,
      boom: T.boom,
      kind: T.kind,
      floors: T.floors,
      gone: T.gone,
      final: T.final,
      win: T.win,
      // news a late joiner has missed and must not hear as new
      double: T.double,
      near: T.near,
    },
  restore(s) {
    if (
      !T ||
      !s ||
      !Array.isArray(s.p) ||
      s.p.length != 3 ||
      !s.p.every(Number.isFinite) ||
      !Number.isInteger(s.n) ||
      s.n < 1
    ) {
      return;
    }
    const t = (x) => clamp(Number(x) || 0, 0, G.time + LONGEST);
    T.p.fromArray(s.p);
    Object.assign(T, {
      n: s.n,
      top: T.p.y,
      born: t(s.born),
      when: t(s.when),
      boom: t(s.boom),
      kind: s.kind == 'all' ? 'all' : 'floor',
      floors: s.floors | 0,
      gone: !!s.gone,
      double: !!s.double,
      near: !!s.near,
      final: t(s.final),
      win: Array.isArray(s.win) ? s.win.map(String) : [],
    });
    if (!T.gone && !T.floors) {
      level();
    }
    setPadT(setLook(0));
  },
};
