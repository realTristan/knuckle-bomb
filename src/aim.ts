// Aim help for people without a mouse. Three parts, all scaled by G.input.assist (0 = nothing happens):
// the view turns slower near a target, follows a little of its movement while you move or look, and starting
// to fire closes a small gap. Also decides when auto fire pulls the trigger.
// Called by player/update.ts each frame for my own monke only; nothing of it is sent. State: the target and timers
// below, cleared by reset() at every teleport. input/frame.ts decides I.assist (0 with a mouse).
// Careful: a new kind of thing that can be hit (G.targets) is aimed at too; things that must not be (dud, decoys of a
// friend) are filtered in list(). A mode where only some may be shot (Horror) must be handled there.
import { G, V, clamp } from './core.ts';
import { eyeOf, rayPlayer, friend, headAt } from './weapons/util.ts';

const FRICTION = 0.55,
  FOLLOW = 0.85,
  PULL = 0.6; // at assist 1
const MAGNET = 0.16,
  REACT = 0.12,
  LET_GO = 0.18; // seconds
const eye = V(),
  fwd = V(),
  ray = V(),
  hit = { t: 0, head: false };
const seen = new Map(); // id -> { t: last time it was visible, at: last check }
const all = []; // this frame's candidates
const was = { id: null, yaw: 0, pitch: 0 };
let target = null,
  rival = null,
  rivalT = 0,
  magnet = 0,
  held = false,
  onT = 0,
  offT = 9,
  auto = false,
  autoW = '';

const turn = (a) => a - 2 * Math.PI * Math.round(a / (2 * Math.PI));
/** Forget the target and timers: at every teleport or spawn of my own monke. */
export function reset() {
  seen.clear();
  all.length = 0;
  target = rival = was.id = null;
  magnet = rivalT = onT = 0;
  offT = 9;
  auto = held = false;
}

// everybody worth aiming at. Somebody in a vehicle is aimed at as the vehicle
function list(me, D) {
  let n = 0;
  const reach = D?.range ? D.range * 1.15 + 3 : 60;
  for (const q of G.targets()) {
    if (q === me || !q.alive || q.safe > G.time || q.dud || friend(me.id, q)) {
      continue;
    }
    // in Horror only the monster is worth a shot, and it does not feel who hides
    if (G.horror?.on && (me.id != G.horror.s.monster ? q.id != G.horror.s.monster : G.horror.s.hid[q.id])) {
      continue;
    }
    const car = G.vehicles?.of?.(q.id);
    if (car?.dead) {
      continue;
    }
    const c = all[n] || (all[n] = {}),
      b = car || q,
      s = q.scale || 1;
    c.q = q;
    c.car = car || null;
    c.x = b.p.x - eye.x;
    c.y = b.p.y - eye.y;
    c.z = b.p.z - eye.z;
    c.flat = Math.hypot(c.x, c.z);
    c.d = Math.hypot(c.flat, c.y + 1.3);
    if (c.d > reach || c.d < 0.3 || (c.d > 8 && !car && G.powers?.hidden(q))) {
      continue;
    }
    c.low = car ? 0.5 : 0.5 * s;
    c.high = car ? car.K.h * 0.75 : Math.min(1.55, headAt(q) - 0.55) * s;
    c.head = car ? c.high : headAt(q) * s;
    c.r = car ? car.K.rad * 0.8 : 0.62 * s;
    // slow shots need to go a little ahead
    const ahead = D?.speed ? Math.min(0.45, c.d / D.speed) * 0.6 : 0;
    c.ax = c.x + b.v.x * ahead;
    c.az = c.z + b.v.z * ahead;
    n++;
  }
  all.length = n;
  return n;
}
// how far the view is from it. Body and head count, whichever is nearer
function measure(c, me) {
  const up = Math.tan(me.pitch) * c.flat - c.y;
  c.at = up > (c.high + c.head) / 2 ? c.head : clamp(up, c.low, c.high);
  c.yaw = turn(Math.atan2(-c.ax, -c.az) - me.yaw);
  c.pitch = Math.atan2(c.y + c.at, Math.max(0.2, c.flat)) - me.pitch;
  const level = Math.cos(me.pitch),
    size = Math.atan2(c.r, c.d);
  c.off = Math.max(0, Math.hypot(c.yaw * level, c.pitch) - size);
  c.cone = clamp(2.2 / c.d, 0.045, 0.24) + 0.015;
  c.near = clamp(1 - c.off / c.cone, 0, 1);
}
const visible = (id) => G.time - (seen.get(id)?.t ?? -9) < 0.3;
// one or two line of sight checks a frame: the current target and whoever waited longest
function look(c) {
  let s = seen.get(c.q.id);
  if (!s) {
    seen.set(c.q.id, (s = { t: -9, at: -9 }));
  }
  s.at = G.time;
  for (const h of [c.at, c.head]) {
    ray.set(c.x, c.y + h, c.z);
    const d = ray.length();
    if (!G.world?.ray?.(eye, ray.divideScalar(d), Math.max(0.1, d - c.r))) {
      s.t = G.time;
      return;
    }
  }
  s.t = -9;
}
function pick(dt) {
  let best = null,
    cur = null,
    late = null;
  for (const c of all) {
    if (c.q.id == target) {
      cur = c;
    }
    const s = seen.get(c.q.id);
    if (c.near > 0 && G.time - (s?.at ?? -9) > 0.1 && (!late || (s?.at ?? -9) < (seen.get(late.q.id)?.at ?? -9))) {
      late = c;
    }
  }
  if (late) {
    look(late);
  }
  for (const c of all) {
    if (
      c.near > 0 &&
      visible(c.q.id) &&
      (!best || c.off / c.cone + c.d * 0.004 < best.off / best.cone + best.d * 0.004)
    ) {
      best = c;
    }
  }
  if (cur && !(cur.near > 0 && visible(target))) {
    cur = null;
  }
  if (!cur || best === cur) {
    rival = null;
    target = best ? best.q.id : null;
    return best;
  }
  // stay on one target unless another is clearly better for a while
  const better = best && cur.off > 0 && best.near > cur.near + 0.25;
  if (!better || rival != best.q.id) {
    rival = better ? best.q.id : null;
    rivalT = 0;
  } else if ((rivalT += dt) > 0.15) {
    target = rival;
    rival = null;
    return best;
  }
  return cur;
}

// called once a frame before the look is applied. Returns what to add to the view: { yaw, pitch }, and scales I.lookX and I.lookY
const out = { yaw: 0, pitch: 0, slow: 1 };
/** Once a frame before the look is applied: how much to turn the view for me (also pulls the trigger for auto fire). */
export function aim(me, I, dt) {
  out.yaw = out.pitch = 0;
  out.slow = 1;
  const set = G.save.data.set,
    D = G.weapons?.defs?.[me.w];
  // a little more help through a zoom, less through the scope
  const zoomed = me.w == 'sniper' ? 0.45 : 1.2;
  const k = Math.min(1, (I.assist || 0) * (G.player.zoom ? zoomed : 1)),
    wants = set.autofire && !D?.power && !G.horror?.in?.(me.id);
  const start = I.fire && !held;
  held = I.fire;
  if ((!k && !wants) || !(dt > 0) || me.st.dance > G.time || me.st.ice > G.time || me.st.bubble > G.time) {
    was.id = null;
    magnet = 0;
    auto = false;
    return out;
  }
  eyeOf(me, eye);
  list(me, D);
  for (const c of all) {
    measure(c, me);
  }
  const c = pick(dt);
  if (wants) {
    trigger(me, D, dt);
  } else {
    auto = false;
  }
  if (!c || !k) {
    was.id = null;
    magnet = 0;
    return out;
  }

  out.slow = 1 - FRICTION * k * c.near * c.near * (3 - 2 * c.near);

  // where it is from here, always the same spot on the body
  const yaw = Math.atan2(-c.x, -c.z),
    pitch = Math.atan2(c.y + 1.3, Math.max(0.2, c.flat));
  const busy = I.fwd || I.strafe || I.lookX || I.lookY;
  if (was.id == c.q.id && busy) {
    const f = FOLLOW * k * Math.min(1, c.near * 1.6),
      most = 2.6 * dt;
    out.yaw = clamp(turn(yaw - was.yaw) * f, -most, most);
    out.pitch = clamp((pitch - was.pitch) * f * 0.7, -most * 0.6, most * 0.6);
  }
  was.id = c.q.id;
  was.yaw = yaw;
  was.pitch = pitch;

  if (start) {
    magnet = MAGNET;
  }
  if (magnet > 0) {
    magnet -= dt;
    // closes the same share of the gap at any frame rate
    const g = 1 - Math.pow(1 - PULL * k, Math.min(dt, MAGNET) / MAGNET),
      most = 0.9 * k * dt;
    if (c.off > 0) {
      out.yaw += clamp(c.yaw * g, -most, most);
      out.pitch += clamp(c.pitch * g, -most, most);
    }
  }
  return out;
}

// auto fire. True while the crosshair is on somebody visible and in range, a little late both ways
function trigger(me, D, dt) {
  if (autoW != me.w) {
    autoW = me.w;
    onT = 0;
    auto = false;
  }
  const cp = Math.cos(me.pitch);
  fwd.set(-Math.sin(me.yaw) * cp, Math.sin(me.pitch), -Math.cos(me.yaw) * cp);
  let on = false,
    near = 99;
  for (const c of all) {
    if (c.d > (D?.range || 30) || !visible(c.q.id)) {
      continue;
    }
    if (c.car) {
      on = c.off <= (auto ? 0.03 : 0);
    } else {
      on = rayPlayer(eye, fwd, c.q, auto ? 0.35 : 0.05, hit);
      // ahead of somebody running, for slow shots
      if (!on && D?.speed < 1e9) {
        on = c.off <= (auto ? 0.03 : 0);
      }
    }
    if (on) {
      near = c.d;
      break;
    }
  }
  if (on) {
    onT += dt;
    offT = 0;
  } else {
    offT += dt;
    if (offT > LET_GO) {
      onT = 0;
    }
  }
  const was = auto;
  auto = onT >= REACT && offT <= LET_GO;
  // a charged weapon goes while still on target: when full, or at once as a chop when a blade is in reach.
  // The aim gone before that, it is put down again. My own finger on the trigger decides for itself
  const pulled = D?.charge && !held ? G.weapons.pulled(me) : 0;
  if (pulled && auto && on && (pulled >= D.charge.full || (D.melee && near <= 3.5))) {
    G.weapons.loose(me);
    auto = false;
    onT = 0;
  } else if (pulled && was && !auto) {
    G.weapons.cancel(me);
  }
  if (auto && !was) {
    G.input.fireHit = true;
  }
}
/** True while auto fire holds the trigger; player/update.ts copies it into I.fire. */
export const firing = () => auto;
// for the tests
export const state = () => ({ target, auto });
