// Gun climb: sixteen weapons, the same order for everybody. A splat hands you the next one, the last is the golden
// plunger: one hook splats. A swing in the back or a fall off the map costs one. The host keeps the steps, every page has them.
// The parts are in climb/. Only the host moves steps; on.cstep below is every page.
import { PAL, WEAPONS } from '../core.ts';
import { pic, setPic } from '../locker.ts';
import {
  G,
  stepOf,
  count,
  step,
  A,
  gunAt,
  X,
  HOOK,
  TOP,
  setXState,
  setGState,
  sore,
  dry,
  here,
  shown,
  setShown,
  king,
  setKing,
  order,
  setOrder,
  watching,
  setWatching,
  el,
  setEl,
  LAST,
  melee,
  AGAIN,
  bestStep,
  CROWN,
  LEADS,
} from './climb/state.ts';
import { mineUp, mineDown, hooked, won, newLeader, make, marks, nameOf } from './climb/show.ts';
import { draft, catchUp, gain, move, pity, leader } from './climb/steps.ts';

export default {
  sculpts: ['modes'],
  delay: 2,
  on: {
    cstep(d) {
      const p = G.players.get(d.a),
        was = stepOf(d.a),
        n = count(d.n);
      step.set(d.a, n);
      if (!p || n == was) {
        return;
      }
      const mine = p.id == G.me,
        up = n > was;
      A.copy(p.p).y += 3.6 * p.scale;
      // a fresh gun comes with a full clip and full health
      if (G.mine(p)) {
        delete p.ammo[gunAt(n)];
        if (up && p.alive) {
          p.hp = p.maxHp;
        }
      }
      if (d.k == 'late') {
        return;
      }
      if (mine) {
        if (up) {
          mineUp(p, n, d.k);
        } else {
          mineDown(d.k);
        }
      } else {
        const oops = d.k == 'back' ? 'Bonk' : 'Oops';
        G.fx?.pop?.(up ? 'Up' : oops, A, up ? 24 : 32, up ? PAL.cyan : PAL.pink, !up);
        if (up) {
          G.fx?.ring?.(A, 1.4, 0.35, PAL.cyan, 1);
        } else {
          X.sound('boing', p);
        }
      }
      if (d.k == 'back' && d.b == G.me) {
        G.ui?.toast?.('You bonked ' + p.name, PAL.yel);
      }
      if (n == HOOK && up) {
        hooked(p);
      }
      if (n == TOP) {
        won(p);
      }
      newLeader();
    },
  },

  start(x) {
    setXState(x);
    setGState(x.G);
    step.clear();
    sore.clear();
    dry.clear();
    here.clear();
    setShown('');
    setKing('');
    setOrder(draft(X.seed));
    for (const w of order) {
      G.assets?.want?.(w);
    }
    const K = make();
    for (const m of [...K.beams, K.crown]) {
      m.visible = false;
      X.layer.add(m);
    }
    // no rides: a splat from one would climb nothing
    G.vehicles?.clear?.(1e9);
    X.say('Gun climb', 'Splat to swap guns, plunger wins');
    if (watching) {
      return;
    }
    setWatching(true);
    // a match that turns into a room gives me another id
    G.on('renamed', (d) => {
      if (king == d.from) {
        setKing(d.to);
      }
      if (here.delete(d.from)) {
        here.add(d.to);
      }
      if (step.has(d.from)) {
        step.set(d.to, step.get(d.from));
        step.delete(d.from);
      }
    });
  },
  stop() {
    step.clear();
    sore.clear();
    dry.clear();
    here.clear();
    setEl(null);
    setShown('');
    setKing('');
  },

  update() {
    G.vehicles?.clear?.(1e9);
    // every page notes who was there from the start, so whoever takes over as host knows too
    for (const p of G.players.values()) {
      if (!p.dummy) {
        catchUp(p);
      }
    }
    if (!X.host) {
      return;
    }
    for (const p of G.players.values()) {
      if (p.dummy) {
        continue;
      }
      // the score is the step, whatever else tried to add to it
      const off = stepOf(p.id) - (p.score || 0);
      if (off) {
        X.add(p.id, off, p.p, 'step');
      }
    }
  },
  weapon: (p) => gunAt(stepOf(p.id)),

  onDie(d) {
    if (!X.host) {
      return;
    }
    if (d.by && d.by != d.id && G.players.has(d.by)) {
      gain(d.by, d.id, d.w);
    }
    if (d.w == 'fall') {
      move(d.id, stepOf(d.id) - 1, 'fall');
    } else {
      pity(d.id);
    }
  },
  onHurt(d) {
    if (!d.by || d.by == d.id) {
      return;
    }
    const p = G.players.get(d.id),
      q = G.players.get(d.by);
    if (!p || !q) {
      return;
    }
    // the golden plunger: one hook is enough. Whoever owns the one it hit finishes it
    if (d.w == LAST) {
      if (d.hp > 0 && stepOf(q.id) == HOOK && G.mine(p)) {
        G.rules.hit(p, 400, { by: q, w: LAST });
      }
      return;
    }
    if (!X.host || !melee(d.w) || G.time - (sore.get(p.id) ?? -99) < AGAIN) {
      return;
    }
    const x = q.p.x - p.p.x,
      z = q.p.z - p.p.z,
      l = Math.hypot(x, z);
    if (l < 0.1 || (x * -Math.sin(p.yaw) + z * -Math.cos(p.yaw)) / l > -0.35) {
      return;
    }
    sore.set(p.id, G.time);
    move(p.id, stepOf(p.id) - 1, 'back', q.id);
  },

  over(late) {
    for (const [id, n] of step) {
      if (n >= TOP && G.players.has(id)) {
        return { win: [id] };
      }
    }
    if (!late) {
      return null;
    }
    const top = bestStep();
    return {
      win: X.people()
        .filter((p) => stepOf(p.id) == top)
        .map((p) => p.id),
    };
  },

  // the one with the plunger is hunted by all. With something to swing they have to get there first
  bot(p) {
    let best = null,
      top = -1e9;
    for (const q of G.players.values()) {
      if (q === p || !q.alive || q.dummy) {
        continue;
      }
      const s = stepOf(q.id);
      if (s < HOOK && !melee(p.w)) {
        continue;
      }
      const worth = (s == HOOK ? 100 : s * 1.5) - p.p.distanceTo(q.p);
      if (worth > top) {
        top = worth;
        best = q;
      }
    }
    return best && { go: best.p, at: best, run: p.p.distanceTo(best.p) > 5 };
  },

  hud(root) {
    root.innerHTML = `<div class="mo-cl"><div class="mo-cl-guns">${'<span></span>'.repeat(5)}</div><div class="mo-cl-next"></div>
<div class="mo-cl-track" style="--bit:${100 / TOP}%"><i></i><b>${CROWN}</b></div>
<div class="mo-cl-row"><b class="mo-cl-me"></b><span class="mo-cl-lead">${CROWN}<span></span><b></b></span></div></div>`;
    const q = (s) => root.querySelector(s);
    setEl({
      box: q('.mo-cl'),
      slots: [...q('.mo-cl-guns').children],
      next: q('.mo-cl-next'),
      fill: q('.mo-cl-track i'),
      mark: q('.mo-cl-track b'),
      me: q('.mo-cl-me'),
      name: q('.mo-cl-lead span'),
      lead: q('.mo-cl-lead b'),
    });
    setShown('');
  },
  draw() {
    if (!order.length) {
      return;
    }
    marks();
    if (!el) {
      return;
    }
    const mine = stepOf(G.me),
      top = leader(),
      best = top ? stepOf(top.id) : 0;
    const name = nameOf(top),
      sig = mine + ' ' + best + ' ' + name;
    if (sig == shown) {
      return;
    }
    setShown(sig);
    const now = Math.min(mine, HOOK);
    // the one before, mine, two to come, and the hook at the end
    [now - 1, now, now + 1, now + 2, HOOK].forEach((n, i) => {
      const s = el.slots[i],
        off = n < 0 || (i != 1 && (n > HOOK || (i != 4 && n >= HOOK))) || (i == 4 && now == HOOK);
      s.hidden = off;
      s.className = ['was', 'now', 'next', 'next', 'last'][i];
      if (off) {
        return;
      }
      const key = `gun:${order[n]}:0`;
      if (!s.firstChild) {
        s.append(pic(key, 116, true));
      } else {
        setPic(s.firstChild, key, true);
      }
      s.dataset.tip = WEAPONS[order[n]].n;
    });
    el.next.textContent = now == HOOK ? 'One hook wins' : '';
    el.next.hidden = now != HOOK;
    el.fill.style.width = (mine / TOP) * 100 + '%';
    el.mark.style.left = (best / TOP) * 100 + '%';
    el.me.textContent = Math.min(mine + 1, TOP) + '/' + TOP;
    el.name.textContent = name;
    el.lead.textContent = Math.min(best + 1, TOP);
  },

  snapshot: () => ({ s: Object.fromEntries(step) }),
  restore(s) {
    if (!s?.s || typeof s.s !== 'object') {
      return;
    }
    step.clear();
    for (const [id, n] of Object.entries(s.s).slice(0, 16)) {
      step.set(id, count(n));
    }
    const p = leader();
    setKing(p && stepOf(p.id) >= LEADS ? p.id : '');
  },
};
