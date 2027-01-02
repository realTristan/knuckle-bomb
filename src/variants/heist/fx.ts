// Listening to shots and blasts (once per page), resetting a round, and every screen's sights and sounds.
// Careful: hook() registers once for all matches, so each handler must check that this kind is the one running.
import {
  G,
  made,
  num,
  ban,
  HOME,
  base,
  wall,
  FULL,
  HELD,
  DOWN,
  clock,
  FLY,
  sirenT,
  setSirenT,
  trailT,
  setTrailT,
  X,
  T,
  raidT,
  setRaidT,
  near,
  BASE,
  lastMinute,
  setLastMinute,
  setClock,
  N,
} from './state.ts';
import { onShot, blastAt } from './damage.ts';
import { mineTeam } from './base.ts';
import { drawBlock } from './wall.ts';

// ---------- the mode ----------
let hooked = null;
// Listens for shots and blasts, once per page
export function hook(mode) {
  if (hooked === G) {
    return;
  }
  hooked = G;
  const on = () => G.variant === mode && made;
  G.on('shot', (d) => {
    if (on()) {
      onShot(d);
    }
  });
  G.on('boom', (d) => {
    if (on()) {
      blastAt(d.p, Math.min(num(d.r), 12));
    }
  });
  G.on('slam', (d) => {
    if (on()) {
      blastAt(d.p, 3);
    }
  });
}
// Bananas home and walls whole
export function reset() {
  for (let t = 0; t < 2; t++) {
    Object.assign(ban[t], { s: HOME, id: null, t: 0, air: 0 });
    ban[t].p.copy(base[t]);
    wall[t].mask = FULL;
  }
}
function drawBanana(t, dt) {
  const b = ban[t],
    o = made.bases[t],
    p = b.s == HELD ? G.players.get(b.id) : null;
  if (b.s == DOWN) {
    b.t += dt;
  }
  if (p) {
    b.p.copy(p.p);
  } else if (b.s == HOME) {
    b.p.copy(base[t]);
  }
  o.cloth.rotation.y = Math.sin(clock * 2.6 + t * 3) * 0.35;
  o.cloth.scale.x = 1 + Math.sin(clock * 5.2 + t) * 0.06;
  const down = b.s == DOWN;
  const scale = p ? 1.25 : [2.8, 1.8][+down];
  o.nana.scale.setScalar(scale * (p ? p.scale : 1));
  // over the head of who carries it
  const y = p ? p.h * p.scale + 1 : [2.4, 1.3][+down];
  o.nana.position.set(b.p.x, b.p.y + y + Math.sin(clock * (p ? 9 : 2.4) + t) * 0.15, b.p.z);
  if (b.s == DOWN && o.fly > 0) {
    // on its way to where it lands, in a high arc
    const u = 1 - (o.fly = Math.max(0, o.fly - dt)) / FLY;
    o.nana.position.lerpVectors(o.from, b.p, u).y += 1.3 + Math.sin(u * Math.PI) * 4;
  }
  o.nana.rotation.y = p ? p.yaw + Math.PI / 2 : clock * (o.fly > 0 ? 14 : 1.3);
  // my own screen: not in front of my eyes
  o.nana.visible = !(p && p.id === G.me);
  // only the side that was robbed sees the thief through walls
  o.glow.visible = !!p && p.id !== G.me && mineTeam() == t;
  if (o.glow.visible) {
    o.glow.position.set(p.p.x, p.p.y + p.h * p.scale * 0.5, p.p.z);
    o.glow.scale.setScalar(p.scale);
  }
  beam(t, o, p);
}
// over the banana, and over the robbed base it flashes as an alarm
function beam(t, o, carrier) {
  const flash = Math.abs(Math.sin(clock * 6));
  o.beam.position.copy(carrier ? base[t] : ban[t].p);
  o.beam.scale.x = o.beam.scale.z = carrier ? 2 + flash * 2 : 1;
  o.mat.opacity = carrier ? 0.1 + flash * 0.3 : 0.22;
}
// sirens, ground rings and the gold a thief leaves behind
export function noise(dt) {
  const ring = setSirenT(sirenT - dt) <= 0,
    trail = setTrailT(trailT - dt) <= 0;
  if (ring) {
    setSirenT(2.4);
  }
  if (trail) {
    setTrailT(0.12);
  }
  for (let t = 0; t < 2; t++) {
    const p = ban[t].s == HELD ? G.players.get(ban[t].id) : null;
    if (!p) {
      continue;
    }
    if (ring) {
      X.sound('siren', base[t]);
      G.fx?.ring?.(T.set(base[t].x, base[t].y + 0.3, base[t].z), 8, 0.8, X.TEAMC[t]);
    }
    if (trail && p.id !== G.me) {
      G.fx?.puff?.({ p: T.set(p.p.x, p.p.y + 1, p.p.z), s: 0.25, c: '#fff3c0', c2: '#ffcb1f', life: 0.6 });
    }
  }
}
// somebody sneaks into my base while the banana still sits there
export function raiders(dt) {
  const me = G.self(),
    t = mineTeam();
  if (setRaidT(raidT - dt) > 0 || !me?.alive || ban[t].s != HOME || near(me.p, base[t], BASE + 10, 12)) {
    return;
  }
  for (const q of G.players.values()) {
    if (!q.alive || q.dummy || !X.foe(me, q) || !near(q.p, base[t], BASE + 4, 6)) {
      continue;
    }
    setRaidT(15);
    G.ui?.toast?.('Raiders at your base', '#ff4d5e');
    X.sound('siren', me.p);
    return;
  }
}
// The last minute call, once
export function clockWords() {
  if (lastMinute || !(G.endsAt - G.time < 60) || G.time < 5) {
    return;
  }
  setLastMinute(true);
  X.say('Last minute', 'Steal one now');
}
// Every screen's animation of bananas and blocks
export function look(dt) {
  setClock(clock + dt);
  for (let t = 0; t < 2; t++) {
    drawBanana(t, dt);
  }
  for (let k = 0; k < N * 2; k++) {
    let q = made.pop[k];
    if (q >= 1) {
      continue;
    }
    q = made.pop[k] = Math.min(1, q + dt * 3.5);
    const u = q - 1;
    drawBlock(k, q <= 0 ? 0 : 1 + 2.7 * u * u * u + 1.7 * u * u);
  }
}
