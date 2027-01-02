// Horror: what the host saw happen (hdo). done(): to somebody who is not the monster (hiding, coughing, a job, getting
// out, a trap). onDo(): to the monster (hurt, blinded, thrown by a boo, slipping on a peel).
// Runs on every screen. Only the screen that owns a body may push it (G.mine).
import { G, D, role, REST, sound, rules, pay, P, on, fromHost, MARK, BLIND, near, STUN, push, SLIP } from './state.ts';
import * as noise from './noise.ts';
import * as jobs from './jobs.ts';
import { clamp, V } from '../core.ts';
import * as hud from './hud.ts';
import { drop, hurt } from './guns.ts';
import * as monsters from './monsters.ts';
import * as look from './look.ts';

const JOBSOUND = { gen: 'gen', wires: 'spark', valve: 'valve', bell: 'bell', fuse: 'fuse' };
// what the host saw happen to somebody who is not the monster
function done(d, p) {
  const own = p.id === G.me ? { own: true } : { p: p.p };
  if (d.k == 'hide' || d.k == 'unhide' || d.k == 'cough') {
    const h = D.hides[d.i];
    if (d.k == 'hide') {
      if (!h || role(p.id) != 'runner') {
        return;
      }
      D.in[p.id] = d.i;
      D.since[p.id] = G.time;
      D.hid[p.id] = true;
      p.v.set(0, 0, 0);
    } else {
      delete D.in[p.id];
      delete D.hid[p.id];
      D.still[p.id] = 0;
    }
    // too long in the dust: out, and heard
    if (d.k == 'cough') {
      D.used[p.id + 'hide'] = G.time + REST;
      noise.add(p.p, 2, p.id);
      sound('miss', own);
      if (p.id === G.me) {
        G.ui?.toast?.('You coughed', G.PAL.yel);
      }
    }
    jobs.swing(d.i);
    sound('door', own);
  } else if (d.k == 'job') {
    const j = D.jobs[d.i];
    if (!j || j.done || d.hp == null) {
      return;
    }
    if (d.hp > j.at) {
      j.by = G.time;
      if (Math.floor(d.hp) > Math.floor(j.at)) {
        sound(JOBSOUND[j.k], { p: j.p });
      }
    }
    j.at = clamp(d.hp, 0, jobs.JOB);
    if (j.at < jobs.JOB) {
      return;
    }
    j.done = true;
    sound('done', { own: true, vol: 0.7 });
    G.fx?.confetti?.(V(j.p.x, j.p.y + 2, j.p.z), 16);
    if (!D.open && jobs.done(D) >= D.need) {
      D.open = true;
      sound('gate', { own: true });
      hud.wayOut();
    }
  } else if (d.k == 'out') {
    if (role(p.id) != 'runner') {
      return;
    }
    D.out[p.id] = G.time;
    p.alive = false;
    drop(p.id);
    delete D.hid[p.id];
    sound('free', own);
    if (D.exit) {
      G.fx?.confetti?.(V(D.exit.p.x, D.exit.p.y + 2.5, D.exit.p.z), 40);
    }
    if (rules()) {
      pay(p.id, 'out');
    }
  } else if (role(p.id) == 'runner') {
    monsters.snag(D, p, d.i);
  }
}
// what the host saw happen to the monster
export function onDo(d, from) {
  const m = P(d.id);
  if (!on() || !fromHost(from) || !m || D.phase != 'hunt') {
    return;
  }
  if (d.k == 'hide' || d.k == 'unhide' || d.k == 'cough' || d.k == 'job' || d.k == 'out' || d.k == 'snag') {
    return done(d, m);
  }
  if (d.id !== D.monster) {
    return;
  }
  if (d.k == 'open') {
    jobs.swing(d.i);
    return void sound('smash', { p: D.hides[d.i]?.p });
  }
  if (d.k == 'mark') {
    D.mark = G.time + MARK;
    return;
  }
  if (d.k == 'hurt') {
    return hurt(m, d);
  }
  if (d.k == 'blind') {
    D.blind = G.time + BLIND;
    sound('dazed', near(m));
    if (G.mine(m)) {
      m.v.multiplyScalar(0.2);
    }
  } else if (d.k == 'boo') {
    D.mark = G.time + MARK;
    D.stunAt = G.time + STUN;
    sound('growl', near(m));
    if (G.mine(m)) {
      push(m, V(0, 9, 0));
      m.stun = 0.5;
    }
    if (m.id === G.me) {
      G.fx?.shake?.(0.4);
    }
  } else {
    let best = -1,
      l = 4;
    D.peels.forEach((q, i) => {
      const e = q.p.distanceTo(m.p);
      if (e < l) {
        l = e;
        best = i;
      }
    });
    if (best >= 0) {
      D.peels.splice(best, 1);
    }
    sound('slip', near(m));
    look.slip(m);
    if (G.mine(m)) {
      const h = Math.max(6, Math.hypot(m.v.x, m.v.z)),
        f = V(m.v.x, 0, m.v.z).normalize();
      m.v.set(0, 0, 0);
      push(m, f.multiplyScalar(h).setY(6));
      m.stun = SLIP;
    }
    if (m.id === G.me) {
      G.fx?.shake?.(0.5);
      G.player.view.recoil = 0.5;
    }
  }
}
