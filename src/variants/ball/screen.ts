// Every screen: the score box, gliding the balls, the bang of a goal and the confetti after it. clear() takes the balls
// out of G.extra again.
import * as THREE from 'three';
import { makeMark } from '../mark.ts';
import { G, clamp, rr, V } from '../../core.ts';
import { E, setEState, sign, setSign, X, S, view, GRAV, R, Q, C, A, B, goals, WIDE, HIGH } from './state.ts';
import { floor } from './pitch.ts';

// ---------- the screen ----------
const BALL =
  '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="#fff6e6" stroke="#1c1230" stroke-width="2"/><path d="M12 2c-6 4-6 16 0 20 6-4 6-16 0-20Z" fill="#e8333f" stroke="#1c1230" stroke-width="1.6"/></svg>';
// Builds the score box when the HUD is made
export function hud(root) {
  const box = document.createElement('div');
  box.className = 'm3-ball';
  box.innerHTML = `<div class="m3-score"><b></b><span>${BALL}</span><b></b></div><em class="m3-tag" hidden></em>`;
  root.append(box);
  setEState({ box, n: box.querySelectorAll('b'), tag: box.querySelector('em') });
  if (!sign) {
    setSign(makeMark(BALL, '#e8333f'));
  }
  E.n.forEach((b, t) => {
    b.style.background = '#' + new THREE.Color(X.TEAMC[t]).getHexString();
  });
}
const set = (e, v) => {
  if (e._t !== v) {
    e._t = v;
    e.textContent = v;
  }
};
// Updates the score box and the sign to the ball each frame
export function draw() {
  if (!E || !X || !S) {
    return;
  }
  const me = G.self(),
    t = X.team(me);
  E.n.forEach((b, i) => {
    set(b, String(X.score[i] || 0));
    b.classList.toggle('m3-mine', i == t);
  });
  const gold = S.balls[1].on ? 'Gold counts 2' : '';
  const tag = S.ot ? 'Next goal wins' : gold;
  set(E.tag, tag);
  if (E.tag.hidden == !!tag) {
    E.tag.hidden = !tag;
  }
  // which way the nearest ball is
  let q = null;
  for (const b of S.balls) {
    if (b.on && b.into < 0 && (!q || b.p.distanceToSquared(me.p) < q.p.distanceToSquared(me.p))) {
      q = b;
    }
  }
  if (q) {
    sign.at(q.p, 2.5);
  } else {
    sign.off();
  }
}

// ---------- everybody ----------
export function bang(p, r, c) {
  G.fx?.explode?.(p, r, { c, c2: '#3a2d44' });
  G.fx?.ring?.(p, r * 2.4, 0.6, c, 0);
}
// Glides and spins one ball's mesh, also for guests
export function look(b, dt) {
  if (!view) {
    return;
  }
  const m = view.balls[b.i],
    ring = view.rings[b.i],
    seen = b.on && b.into < 0;
  m.visible = ring.visible = seen;
  b.t.alive = seen && G.time >= b.wait;
  if (!seen) {
    return;
  }
  const was = m.userData.vy || 0;
  if (!X.host) {
    // carry on the way it went, and pull towards what was said
    if (G.time >= b.wait && Math.abs(b.av.y) > 0.5) {
      b.av.y -= GRAV * G.grav * dt;
    }
    b.at.addScaledVector(b.av, dt);
    b.at.y = Math.max(b.at.y, R);
    if (b.p.distanceToSquared(b.at) > 120) {
      b.p.copy(b.at);
    } else {
      b.p.addScaledVector(b.av, dt);
      b.p.lerp(b.at, 1 - Math.exp(-dt * 12));
    }
    b.v.copy(b.av);
  }
  b.t.p.set(b.p.x, b.p.y - 1.35 * b.t.scale, b.p.z);
  m.position.copy(b.p);
  const s = Math.hypot(b.v.x, b.v.z);
  if (s > 0.1) {
    m.quaternion.premultiply(Q.setFromAxisAngle(C.set(b.v.z / s, 0, -b.v.x / s), (s * dt) / R));
  }
  const y = floor(b.p.x, b.p.z, b.p.y);
  // a hard bounce: it swells, dust flies and whoever is near feels it
  if (was < -9 && b.v.y > 2) {
    b.bump = 1;
    X.sound('prop_ball', b.p);
    G.fx?.ring?.(A.set(b.p.x, y + 0.15, b.p.z), 3 + Math.min(4, -was * 0.15), 0.4, '#fff6e6', true);
    G.fx?.shake?.(clamp(0.3 - G.cam.position.distanceTo(b.p) * 0.01, 0, 0.25));
  }
  m.userData.vy = b.v.y;
  b.bump = Math.max(0, b.bump - dt * 5);
  m.scale.setScalar(1 + Math.sin(b.bump * Math.PI) * 0.09);
  ring.position.set(b.p.x, y + 0.08, b.p.z);
  ring.scale.setScalar(1 + clamp((b.p.y - y - R) * 0.06, 0, 1));
  // fast ones leave a streak, the golden one always glitters
  const fast = b.v.lengthSq() > 300;
  if (dt > 0 && (fast || b.i) && (b.trail -= dt) <= 0) {
    b.trail = fast ? 0.04 : 0.2;
    A.copy(b.p);
    if (!fast) {
      A.add(B.set(rr(-R, R), rr(0, R), rr(-R, R)));
    }
    G.fx?.puff?.({
      p: A.clone(),
      s: fast ? 0.8 : 0.25,
      grow: 0.1,
      c: b.i ? '#ffcb1f' : '#fff6e6',
      c2: b.i ? '#ff9a1f' : '#b9a9d6',
      op: 0.7,
      life: 0.35,
    });
  }
}
// everybody near a goal that goes off is thrown away from it
export function blowAway(at) {
  for (const p of G.players.values()) {
    if (!p.alive || !G.mine(p)) {
      continue;
    }
    const dx = p.p.x - at.x,
      dz = p.p.z - at.z,
      d = Math.hypot(dx, dz) || 1;
    if (d > 22) {
      continue;
    }
    const f = 30 * (1 - d / 26),
      v = V((dx / d) * f, 7 + f * 0.35, (dz / d) * f);
    if (p.id == G.me && G.player?.knock) {
      G.player.knock(v);
    } else {
      p.v.add(v);
      p.ground = false;
    }
  }
}
// Confetti in the goal while the cheer lasts
export function cheers(dt) {
  for (const b of S.balls) {
    if (b.into < 0 || (b.trail -= dt) > 0 || G.time > b.cheer) {
      continue;
    }
    b.trail = 0.28;
    const g = goals[b.into],
      l = rr(-WIDE / 2, WIDE / 2),
      at = V(g.x - g.nz * l, g.y + rr(2, HIGH + 2), g.z + g.nx * l);
    G.fx?.confetti?.(at, 22);
    bang(at, rr(1.5, 2.6), X.TEAMC[1 - b.into]);
  }
}
// Takes the balls out of G.extra when the mode stops
export function clear() {
  if (!S) {
    return;
  }
  for (const b of S.balls) {
    b.t.alive = false;
    const i = G.extra.indexOf(b.t);
    if (i >= 0) {
      G.extra.splice(i, 1);
    }
  }
}
