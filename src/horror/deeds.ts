// Horror: somebody used something (huse). This runs on every screen: sounds and looks happen here for everybody, and what
// has consequences is decided by the host only (rules()) and said again as hdo or hhit.
import {
  P,
  D,
  fromOwner,
  G,
  WAIT,
  KINDS,
  sound,
  near,
  rules,
  eye,
  clear,
  MOST,
  inHide,
  flat,
  lives,
  PULSE,
  DASH,
  REACH,
  pay,
} from './state.ts';
import { able } from './hands.ts';
import { V, arr } from '../core.ts';
import * as look from './look.ts';
import * as noise from './noise.ts';
import * as jobs from './jobs.ts';
import * as monsters from './monsters.ts';

// huse arrived.
export function onUse(d, from) {
  const p = P(d.id),
    m = P(D?.monster);
  if (!p || !fromOwner(p, from) || !able(p.id, d.k, 0.5)) {
    return;
  }
  const at = V(...d.p),
    dir = V(...(d.d || [0, 0, 0])).normalize();
  D.used[p.id + d.k] = G.time + WAIT[d.k];
  if (d.k == 'pick') {
    if (KINDS[d.i] && D.kind != KINDS[d.i]) {
      D.kind = KINDS[d.i];
      if (p.id === G.me) {
        G.audio?.ui?.('press');
      }
    }
  } else if (d.k == 'lamp') {
    // dark, and hard to see
    D.off[p.id] = !D.off[p.id];
    if (p.id === G.me) {
      G.audio?.ui?.('press');
    }
  } else if (d.k == 'bat') {
    D.bag[p.id].bat--;
    look.flash(p, dir);
    sound('flash', near(p));
    if (!rules() || !m?.alive) {
      return;
    }
    const a = eye(p),
      b = V(m.p.x, m.p.y + 1.6, m.p.z),
      to = b.clone().sub(a),
      l = to.length();
    // not twice in a row, or a few friends could keep it blind for good
    if (G.time > D.blind + 4 && l < 16 && (l < 2.5 || to.dot(dir) / l > 0.8) && clear(a, b)) {
      G.send('hdo', { k: 'blind', id: m.id, by: p.id });
    }
  } else if (d.k == 'peel') {
    D.bag[p.id].peel--;
    at.y = G.world.float(at.x, at.z, at.y + 0.6);
    D.peels.push({ p: at, t: G.time });
    if (D.peels.length > MOST) {
      D.peels.shift();
    }
    sound('drop', { p: at });
  } else if (d.k == 'hide') {
    if (!rules()) {
      return;
    }
    const h = D.hides[d.i];
    if (d.i == null) {
      if (D.in[p.id] != null) {
        G.send('hdo', { k: 'unhide', id: p.id, i: D.in[p.id] });
      }
    } else if (h && D.in[p.id] == null && !inHide(d.i) && flat(h.p, p.p) < h.r + 1.6 && Math.abs(h.p.y - p.p.y) < 3) {
      G.send('hdo', { k: 'hide', id: p.id, i: d.i });
    }
  } else if (d.k == 'open') {
    const h = D.hides[d.i];
    if (!rules() || !h || flat(h.p, p.p) > h.r + 3) {
      return;
    }
    G.send('hdo', { k: 'open', id: p.id, i: d.i });
    const who = P(inHide(d.i));
    if (!who) {
      return;
    }
    // dragged out, with one cut to show for it
    G.send('hdo', { k: 'unhide', id: who.id, i: d.i });
    const v = V().subVectors(who.p, p.p).setY(0).normalize();
    G.send('hhit', {
      id: who.id,
      left: Math.max(0, lives(who.id) - 1 - (D.hits[who.id] || 0)),
      p: arr(who.p),
      d: arr(v),
    });
  } else if (d.k == 'work' || d.k == 'miss') {
    const j = D.jobs[d.i];
    if (!j || flat(j.p, p.p) > 5) {
      return;
    }
    if (d.k == 'miss') {
      noise.add(j.p, 2, p.id);
      sound('miss', { p: j.p });
      G.fx?.ring?.(V(j.p.x, j.p.y + 1.4, j.p.z), 3, 0.4, '#ff7a3c');
    }
    if (rules() && !j.done) {
      G.send('hdo', {
        k: 'job',
        id: p.id,
        i: d.i,
        hp: d.k == 'work' ? Math.min(jobs.JOB, +(j.at + PULSE).toFixed(1)) : Math.max(0, +(j.at - 1.5).toFixed(1)),
      });
    }
  } else if (d.k == 'lunge') {
    D.dash = G.time + DASH[1];
    sound('lunge', near(p));
  } else if (d.k == 'claw') {
    D.swipe = G.time;
    D.side = -D.side;
    sound(D.kind == 'howl' ? 'bite' : 'claw', near(p));
  } else if (d.k == 'smash') {
    if (at.distanceTo(p.p) > 6) {
      return;
    }
    if (G.world.blast(at, 1.7, d.s | 0)) {
      G.audio?.play?.('chainsaw_wall', { p: at });
      if (p.id === G.me) {
        G.fx?.shake?.(0.16);
      }
    }
  } else if (d.k == 'boo') {
    look.boo(p.p);
    sound('boo', near(p));
    if (!rules() || !m?.alive) {
      return;
    }
    const l = m.p.distanceTo(p.p);
    if (l > REACH) {
      return;
    }
    G.send('hdo', { k: l < 7 && G.time >= D.stunAt ? 'boo' : 'mark', id: m.id, by: p.id });
    pay(p.id, 'boo');
  } else {
    monsters.use(D, p, d);
  }
}
