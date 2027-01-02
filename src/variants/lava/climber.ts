// The frame loop, and what the lava does to the players this page owns: the one spare bounce, burning, fireworks.
import { G, V, rr } from '../../core.ts';
import { S, tower, X, RING } from './state.ts';
import { level } from './tower.ts';
import { discs } from './discs.ts';
import { run } from './rounds.ts';

// ---------- everybody ----------
// the one spare: the lava throws you back up to a disc well above it
function bounce(p, h) {
  S.used.add(p.id);
  p.lavaSafe = G.time + 1.2;
  let d = null,
    top = 1e9;
  for (const q of tower.discs) {
    if (q.until || q.sunk || q.fuse || q.y < h + 4) {
      continue;
    }
    const far = Math.hypot(q.x - p.p.x, q.z - p.p.z);
    // one right overhead would only stop the head
    const s = (q.y - h) * 2 + far + (far < q.r + 1.5 ? 20 : 0);
    if (s < top) {
      top = s;
      d = q;
    }
  }
  d ||= tower.discs[tower.discs.length - 1];
  const g = 25 * G.grav,
    vy = Math.sqrt(2 * g * (Math.max(d.y - p.p.y, 0) + 3)),
    t = vy / g + Math.sqrt(6 / g);
  p.p.y = Math.max(p.p.y, h + 0.2);
  p.v.set((d.x - p.p.x) / t, vy, (d.z - p.p.z) / t);
  p.ground = false;
  p.fuel = 1;
  X.ask('lsave', { a: p.id });
}
// touching it: whoever owns the player says so
function burn(h) {
  for (const p of G.players.values()) {
    if (!p.alive || p.dummy || !G.mine(p) || p.p.y >= h - 0.15 || G.time < (p.lavaSafe || 0)) {
      continue;
    }
    if (!S.used.has(p.id)) {
      bounce(p, h);
      continue;
    }
    p.safe = 0;
    G.fx?.confetti?.(p.p, 8);
    X.sound('splash', p.p);
    G.rules.hit(p, 999, { w: 'fall' });
  }
}
// bubbles, and every so often something goes off under a climber
function fireworks(dt, h) {
  const bd = G.world.bounds;
  if (Math.random() < dt * 14) {
    G.fx?.puff?.({
      p: V(rr(-bd.x, bd.x), h + 0.1, rr(-bd.z, bd.z)),
      v: V(0, 2, 0),
      s: 0.3,
      grow: 0.2,
      c: '#ffcb1f',
      c2: '#ff5a1f',
      heat: 1.3,
      life: 0.6,
    });
  }
  if ((S.fxT -= dt) > 0) {
    return;
  }
  S.fxT = S.final ? rr(0.25, 0.6) : rr(0.9, 2);
  const a = rr(0, 6.28),
    r = rr(1, RING + 5),
    at = V(tower.cx + Math.cos(a) * r, h + 0.3, tower.cz + Math.sin(a) * r);
  G.fx?.explode?.(at, rr(1.5, 3.2), { c: '#ff8a1e', c2: '#c81f3a' });
  for (let i = 8; i--;) {
    G.fx?.cube?.({
      p: at.clone(),
      v: V(rr(-5, 5), rr(10, 20), rr(-5, 5)),
      s: rr(0.2, 0.5),
      c: i % 2 ? '#ffcb1f' : '#ff5a1f',
      life: 1.4,
      g: 22,
    });
  }
}
// how close it was, said once I am clear of it again
function close(dt, h) {
  const me = G.self();
  if (!me?.alive || h < 0.5) {
    S.near = false;
    return;
  }
  const gap = me.p.y - h;
  if (gap < 3 && (S.beepT -= dt) <= 0) {
    S.beepT = 0.25 + Math.max(0, gap) * 0.18;
    X.sound('tap');
  }
  if (gap < 1.6) {
    S.near = true;
  } else if (S.near && gap > 4) {
    S.near = false;
    me.fuel = 1;
    G.fx?.pop?.(
      'Close one!',
      V(me.p.x - Math.sin(me.yaw) * 5, me.p.y + 3, me.p.z - Math.cos(me.yaw) * 5),
      34,
      '#ffcb1f',
      1,
    );
    X.sound('crown');
  }
}
// The kind's frame loop
export function update(dt) {
  if (!S || !tower) {
    return;
  }
  G.vehicles?.clear?.(1e9);
  const h = level(),
    t = performance.now() / 1000;
  tower.lava.position.y = Math.max(-1, h + Math.sin(t * 2.2) * 0.06);
  tower.lava.visible = h > -0.4;
  tower.lava.material.map.offset.set((t * 0.015) % 1, Math.sin(t * 0.3) * 0.08);
  discs(dt, h);
  if (dt <= 0 || G.phase != 'play') {
    return;
  }
  if (S.phase == 'climb') {
    if (h > 0) {
      fireworks(dt, h);
      burn(h);
    }
    close(dt, h);
  }
  if (X.host) {
    run(dt);
  }
}
