// One frame for all vehicles: use and horn keys, then for each: the owner of the driver (or the host, if empty) moves it,
// everybody else follows its reports; then shells, drawing, the rider's position and my camera.
import type { Order } from '../types/body.ts';
import { G, arr, clamp } from '../core.ts';
import {
  orders,
  S,
  of,
  say,
  list,
  cam,
  play,
  P,
  simulates,
  turnTo,
  ease,
  a1,
  a2,
  a3,
  a4,
  q1,
  e1,
  sound,
} from './state.ts';
import { FLAT, FADE, AWAY, RATE, PI, MG } from './kinds.ts';
import { leave, ask, why, freeNear, unseat } from './riding.ts';
import { drop, faced } from './build.ts';
import { bump, guard, squash } from './unstick.ts';
import { swarm, march } from './mech.ts';
import { flyShells, trigger, bullet } from './guns.ts';
import { pose } from './looks.ts';
import { chase } from './camera.ts';
import { hurt } from './damage.ts';
import { sail, rock } from './boat.ts';
import { fly } from './chopper.ts';
import { roll, floorUnder, slope } from './wheels.ts';

// ---------- controls ----------
// for bots: call every think, orders fade after .4 s. aim with p.yaw and p.pitch
/** For bots: what to do this moment. Orders fade after 0.4 s, aim with p.yaw and p.pitch. */
export function drive(p, o) {
  let d = orders.get(p.id);
  if (!d) {
    orders.set(p.id, (d = {}));
  }
  Object.assign(d, { fwd: 0, strafe: 0, up: 0, fire: false, alt: false, boost: false, drift: false }, o);
  d.t = S.now;
}

export const IDLE: Order = { fwd: 0, strafe: 0, up: 0, fire: false, alt: false, boost: false, drift: false };

const mine = { ...IDLE };

/** What whoever drives wants now: my keys, or a bot order. */
export function control(p) {
  if (!p) {
    return IDLE;
  }
  if (p.id != G.me) {
    const o = orders.get(p.id);
    return o && S.now - o.t < 0.4 ? o : IDLE;
  }
  const I = G.input;
  if (!I || !G.canPlay()) {
    return IDLE;
  }
  mine.fwd = I.fwd || 0;
  mine.strafe = I.strafe || 0;
  mine.up = (I.jump ? 1 : 0) - (I.slide ? 1 : 0);
  mine.fire = !!I.fire;
  mine.alt = !!I.alt;
  mine.boost = !!I.jump;
  mine.drift = !!I.slide;
  return mine;
}

/** Every frame: input, movement, shells, drawing and the chase camera. */
export function update(g, dt) {
  if (S.mode == 'menu') {
    return;
  }
  S.W = G.surface || (G.world?.ground ? G.world : FLAT); // a variant may drive on ground of its own
  const self = G.self(),
    raw = G.raw || dt;
  S.now += dt;
  const used = G.input?.useHit; // on a pad one button is use and reload
  if (self && used && G.canPlay() && self.alive && !(self.stun > 0)) {
    if (of(G.me) ? leave(self) : ask(self)) {
      G.input.useHit = false;
    } else if (!of(G.me) && why(self) && freeNear(self)) {
      G.audio?.ui?.('error');
      G.ui?.toast?.(why(self));
    }
  }
  // the reload key is the horn while one sits in something
  const car = self?.alive && !used && G.input?.reloadHit && G.canPlay() && of(G.me);
  if (car && !(S.now - car.hornT < 0.6)) {
    car.hornT = S.now;
    say('horn', car, { id: G.me });
  }
  if (dt) {
    for (const v of list) {
      step(v, dt);
    }
    for (let i = list.length; i--;) {
      if (list[i].dead && list[i].K.once) {
        drop(list[i]);
      }
    }
    bump(dt);
    for (const v of list) {
      if (v.salvo) {
        swarm(v, dt);
      }
    }
    flyShells(dt);
  }
  for (const v of list) {
    if (v.dead) {
      continue;
    }
    pose(v, dt);
    ride(v);
  }
  const v = self?.alive && of(G.me);
  if (v && !G.replay?.on && !G.photo?.on) {
    chase(v, self, raw);
  } else {
    cam.on = false;
  }
}

function step(v, dt) {
  if (v.dead) {
    if (G.isHost && S.now > v.backAt) {
      say(v.kind, v, { p: arr(v.home), yaw: v.homeYaw });
    }
    return;
  }
  // a dropped one has no spot to go back to: left alone it falls apart, after flashing and beeping
  if (v.K.once) {
    const idle = v.driver ? 0 : S.now - v.emptyT;
    v.m.g.visible = idle < FADE - 5 || S.now % 0.3 < 0.2;
    if (idle > FADE - 5 && S.now > (v.beepT || 0)) {
      v.beepT = S.now + 0.6;
      play('tap', v.p, 1.6, 2);
    }
    if (G.isHost && idle > FADE) {
      return say('die', v, { by: null, p: arr(v.p), soft: 1 });
    }
  }
  // left behind somewhere: back to its own spot, once nobody is near
  if (
    G.isHost &&
    !v.driver &&
    !v.K.once &&
    S.now - v.emptyT > AWAY &&
    (v.hp < v.maxHp || v.p.distanceToSquared(v.home) > 36)
  ) {
    v.emptyT = S.now - AWAY + 3;
    if (
      ![...G.players.values()].some(
        (q) => q.alive && !q.dummy && Math.min(q.p.distanceTo(v.p), q.p.distanceTo(v.home)) < 12,
      )
    ) {
      return say(v.kind, v, { p: arr(v.home), yaw: v.homeYaw });
    }
  }
  const p = v.driver ? P(v.driver) : null;
  if (v.driver && !p?.alive) {
    unseat(v.driver);
    return;
  }
  const o = control(p),
    local = simulates(v);
  // wheels do not like water or lava
  const bite = local && v.kind != 'chopper' && v.kind != 'boat' && S.W.hazard?.(v.p.x, v.p.y, v.p.z, G.time);
  if (bite && (v.soak = (v.soak || 0) - dt) < 0) {
    v.soak = 0.5;
    hurt(v, 60, { by: v.driver }); // without a name a guest's report is refused (messages.ts)
    if (v.driver == G.me) {
      G.ui?.toast?.(bite == 'magma' || bite == 'lava' ? 'Burning, get out' : 'Sinking, get out', G.PAL.yel);
    }
  }
  v.aimYaw += turnTo(v.aimYaw, p ? p.yaw : v.yaw) * (1 - Math.exp(-(v.kind == 'tank' ? 9 : 16) * dt));
  v.aimPitch = ease(v.aimPitch, p ? p.pitch : 0, 14, dt);
  if (local) {
    v.vx = v.v.x;
    v.vz = v.v.z;
    // one frame is cut into small equal steps, so a slow computer drives the same road
    const n = Math.max(1, Math.ceil(dt * 60 - 0.01)),
      h = dt / n;
    for (let i = 0; i < n; i++) {
      if (S.W.drive) {
        S.W.drive(v, p, o, h);
        continue;
      }
      if (v.kind == 'boat') {
        sail(v, p, o, h);
        continue;
      }
      if (v.kind == 'chopper') {
        fly(v, p, o, h);
      } else if (v.kind == 'mech') {
        march(v, p, o, h);
      } else {
        roll(v, p, o, h);
      }
      guard(v, h);
    }
    if (p && S.W.drive) {
      p.firing = false;
    } else if (p) {
      squash(v, p);
      trigger(v, p, o, dt);
    }
    if (v.dead) {
      return;
    }
    report(v, dt);
  } else {
    follow(v, dt);
  }
  v.turnV = ease(v.turnV, turnTo(v.lastYaw, v.yaw) / dt, 12, dt);
  v.lastYaw = v.yaw;
  if (v.kind == 'boat') {
    rock(v, dt);
  }
  if (!local || !faced(v)) {
    v.steer = clamp(v.turnV / -2, -1, 1);
  }
  if (G.isHost && v.hp < v.maxHp && (v.hpT -= dt) < 0) {
    v.hpT = 1.5;
    if (G.online) {
      say('hp', v, { hp: Math.ceil(v.hp) });
    }
  }
  noise(v, p, dt);
}

// other clients: a soft spring pulls it to where the last report says it is by now
function follow(v, dt) {
  v.vx = v.v.x;
  v.vz = v.v.z;
  if (S.now - v.netT > 3) {
    v.v.multiplyScalar(Math.exp(-4 * dt));
    v.yawV = 0;
    return;
  }
  const age = clamp(S.now - v.netAt, 0, 0.25),
    bend = (v.toYawV * age) / 2,
    c = Math.cos(bend),
    s = Math.sin(bend),
    K = 11;
  // it keeps turning the way it did, so follow the bend and not a straight line
  a1.set(v.toV.x * c + v.toV.z * s, v.toV.y, v.toV.z * c - v.toV.x * s);
  a2.copy(v.to).addScaledVector(a1, age);
  a1.set(a1.x * c + a1.z * s, a1.y, a1.z * c - a1.x * s);
  for (let n = Math.ceil(dt * 120), h = dt / n; n > 0; n--) {
    a3.copy(a2)
      .addScaledVector(a1, -(n - 1) * h)
      .sub(v.p);
    v.v.addScaledVector(a3, K * K * h).addScaledVector(a4.copy(a1).sub(v.v), 1 - Math.exp(-2 * K * h));
    v.p.addScaledVector(v.v, h);
    v.yawV +=
      turnTo(v.yaw, v.toYaw + v.toYawV * (age - (n - 1) * h)) * 64 * h + (v.toYawV - v.yawV) * (1 - Math.exp(-16 * h));
    v.yaw += v.yawV * h;
  }
  if (v.kind == 'boat') {
    v.ground = true;
  } else if (v.kind != 'chopper') {
    const y = floorUnder(v);
    v.ground = v.p.y < y + 0.3;
    slope(v, v.ground, dt);
  }
}

function report(v, dt) {
  if (!G.online) {
    return;
  }
  const still = !v.driver && v.v.lengthSq() < 0.05;
  v.restT = still ? v.restT + dt : 0;
  if ((v.sendT -= dt) > 0) {
    return;
  }
  v.sendT = v.restT > 0.5 ? 2 : Math.max(0, v.sendT + RATE);
  say('s', v, { id: v.driver, p: arr(v.p), v: arr(v.v), yaw: +v.yaw.toFixed(3), pitch: v.boosting ? 1 : 0 });
}

// the rider moves with the seat on every client
function ride(v) {
  const p = v.driver && P(v.driver);
  if (!p) {
    return;
  }
  const s = v.K.seat;
  a1.set(s[0], s[1] + v.bounce, s[2]);
  if (v.kind == 'tank') {
    a1.applyAxisAngle(a2.set(0, 1, 0), turnTo(v.yaw, v.aimYaw));
  } // stands in the hatch
  p.p.copy(a1.applyQuaternion(q1.setFromEuler(e1.set(-v.tilt, v.yaw + PI, 0)))).add(v.p);
  if (!G.mine(p)) {
    return;
  }
  p.v.copy(v.v);
  p.ground = p.jet = false;
  p.grab = null;
  p.move = 'ride';
  p.steer = v.steer;
}

// how high the engine sounds at this speed
function engineTone(v, sp: number) {
  if (v.kind == 'chopper') {
    return 1 + v.v.y * 0.012 + sp * 0.004;
  }
  return v.kind == 'tank' ? 0.8 + sp * 0.05 : 0.75 + sp * 0.032;
}

function noise(v, p, dt) {
  if (!p || (v.sndT -= dt) > 0) {
    remoteFire(v, p, dt);
    return;
  }
  const sp = v.v.length(),
    d = G.cam.position.distanceTo(v.p);
  v.sndT = Math.max(v.sndT + 0.1, 0.05);
  if (d < 55) {
    const pitch = engineTone(v, sp);
    sound('ride_' + v.kind, v, v.driver, v.driver == G.me ? 0.34 : 1.3, pitch + (v.boosting ? 0.3 : 0));
  }
  remoteFire(v, p, dt);
}

// guns of other people are drawn from their firing flag, no messages needed
function remoteFire(v, p, dt) {
  const mg = MG[v.kind];
  if (!p || !mg || G.mine(p) || !p.firing) {
    return;
  }
  if ((v.gunT -= dt) > 0) {
    return;
  }
  v.gunT = mg[0];
  bullet(v, p, 0, false);
}
