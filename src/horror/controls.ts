// Horror: my own hands. player.ts calls control() before it looks at the keys: it turns buttons into what they mean in
// this mode (hands.ts), takes the ones it used away from G.input, and flies the camera of a ghost.
// prompt() is what the use key would do now, beat is the timing game of a job. Both are read by the HUD (hud.ts).
//
// Careful: the key names shown to the player are written in hud.ts, not here. was.alt and was.fire are set true by reset()
// so that a button held from the menu does nothing.
import { V, rr, clamp } from '../core.ts';
import { G, on, D, role, flat, inHide, PULSE, BEAT, ZONE, sound, KINDS, beast, eye } from './state.ts';
import { able, use, press } from './hands.ts';
import { less as calm } from '../comfort.ts';

// ---------- my own hands ----------
export const was = { alt: false, fire: false },
  aimV = V(),
  walk = V();
const lookOf = (p) => {
  const k = Math.cos(p.pitch);
  return aimV.set(-Math.sin(p.yaw) * k, Math.sin(p.pitch), -Math.cos(p.yaw) * k);
};
// what the use key would do for me right now: { k: 'open'|'leave'|'work'|'hide', i }, or null
const ask = { k: '', i: 0 },
  answer = (k, i) => {
    ask.k = k;
    ask.i = i;
    return ask;
  };
// What the use key would do for me now, or null. The HUD shows exactly this.
export function prompt() {
  const p = G.self();
  if (!on() || D.phase != 'hunt' || !p?.alive) {
    return null;
  }
  const r = role(p.id),
    near = (h, more) => flat(h.p, p.p) < h.r + more && Math.abs(h.p.y - p.p.y) < 2.5;
  if (r == 'monster') {
    const i = D.hides.findIndex((h) => near(h, 0.8));
    return i < 0 || !able(p.id, 'open') ? null : answer('open', i);
  }
  if (r != 'runner') {
    return null;
  }
  if (D.in[p.id] != null) {
    return answer('leave', D.in[p.id]);
  }
  // with the way out open the jobs are for nothing
  let i = D.open ? -1 : D.jobs.findIndex((j) => !j.done && flat(j.p, p.p) < 2.8 && Math.abs(j.p.y - p.p.y) < 2.5);
  if (i >= 0) {
    return answer('work', i);
  }
  i = D.hides.findIndex((h) => near(h, 0.3));
  return i < 0 || inHide(i) ? null : answer('hide', i);
}
// my own job: held down, and now and then a beat to hit: jump, fire, or a tap on the bar. G.horror.beat is for the HUD
export const beat = { i: -1, n: 0, at: -1, next: 0, pulse: 0, zone: 0.6, t: -9, ok: -9, bad: -9, tap: false };
function missed(p) {
  beat.bad = G.time;
  beat.at = -1;
  beat.next = G.time + rr(1.6, 3);
  use(p, 'miss', null, p.p, { i: beat.i });
}
function work(p, I, i, fire) {
  const t = G.time;
  if (beat.i !== i || beat.n !== D.n || t - beat.t > 0.3 || t < beat.t) {
    // the same job again keeps its next beat, and pays nothing for a tap
    if (beat.i !== i || beat.n !== D.n) {
      beat.next = t + rr(1.4, 2.4);
      beat.ok = beat.bad = -9;
    }
    beat.i = i;
    beat.n = D.n;
    beat.at = -1;
    beat.pulse = t + PULSE;
  }
  beat.t = t;
  const strike = I.jumpHit || fire || beat.tap;
  beat.tap = false;
  if (t >= beat.pulse) {
    beat.pulse = t + PULSE;
    use(p, 'work', null, p.p, { i });
  }
  if (beat.at < 0 && t >= beat.next) {
    beat.at = t;
    beat.zone = rr(0.45, 0.7);
    G.audio?.ui?.('press');
  }
  if (beat.at >= 0) {
    const k = (t - beat.at) / BEAT;
    if (strike || k > 1) {
      if (strike && k >= beat.zone - 0.03 && k <= beat.zone + ZONE + 0.03) {
        beat.ok = t;
        sound('ok', { own: true });
        beat.at = -1;
        beat.next = t + rr(1.6, 3);
      } else {
        missed(p);
      }
    }
  }
  I.jump = I.jumpHit = I.jet = I.fire = I.fireHit = false;
  I.fwd = I.strafe = 0;
}
// Called by src/player.ts before it looks at the keys. True: a ghost flies, and the camera is done
export function control(raw) {
  const I = G.input,
    p = G.self();
  if (!on() || !I || !p) {
    return false;
  }
  const play = G.canPlay(),
    alt = I.alt && !was.alt && play,
    fire = I.fire && !was.fire && play,
    r = D.phase == 'wait' ? '' : role(p.id);
  was.alt = I.alt;
  was.fire = I.fire;
  // nobody zooms here, that button does something else
  if (I.alt) {
    I.alt = false;
    I.unzoom?.();
  }
  p.sneak = false;
  if (p.alive) {
    const q = play ? prompt() : null;
    // letting go while the beat runs is a miss
    if (
      beat.at >= 0 &&
      play &&
      beat.n === D.n &&
      !D.open &&
      !D.jobs[beat.i]?.done &&
      (!I.use || q?.k != 'work' || q.i !== beat.i)
    ) {
      missed(p);
    }
    if (r == 'monster') {
      // a pad has no number keys: the shoulder buttons go through the four
      const turn = Number(!!I.powerHit) - Number(!!I.flingHit);
      if (turn && D.phase == 'reveal' && play) {
        use(p, 'pick', null, p.p, { i: (KINDS.indexOf(D.kind) + turn + KINDS.length) % KINDS.length });
      }

      const key = beast().tools[1][0];
      if (D.kind == 'puppet') {
        if (alt) {
          press(p, 'string', lookOf(p));
        }
        if (I.powerHit) {
          press(p, 'puppet', lookOf(p));
        }
      } else if (alt) {
        press(p, key, lookOf(p));
      }
      if (q && I.useHit) {
        press(p, 'open', null, p.p, { i: q.i });
      }
      if (D.blind > G.time || D.phase != 'hunt') {
        I.fire = false;
      } else if (I.fire) {
        saw(p);
        if (D.kind != 'saw') {
          use(p, 'claw');
          I.fire = false;
        }
      }
      if (I.fwd > 0 && play) {
        bump(p, -Math.sin(p.yaw), -Math.cos(p.yaw));
      }
    } else if (r) {
      // the slide key sneaks here: slow, and not heard
      if (I.slide) {
        p.sneak = true;
        I.slide = I.slideHit = false;
      }
      const busy = q?.k == 'work' && I.use;
      if (q?.k == 'work') {
        if (I.use) {
          work(p, I, q.i, fire);
        }
      } else if (q?.k == 'hide' && I.useHit) {
        press(p, 'hide', null, p.p, { i: q.i });
      } else if (q && I.useHit) {
        use(p, 'hide');
      }
      // with a gun the button is the trigger, as everywhere
      const gun = !!D.gun[p.id];
      // a torch that is away comes out first
      if (I.powerHit || (fire && !busy && !gun && D.off[p.id])) {
        press(p, 'lamp');
      } else if (fire && !busy && !gun) {
        press(p, 'bat', lookOf(p));
      }
      if (alt) {
        press(p, 'peel', null, walk.set(p.p.x + Math.sin(p.yaw) * 0.9, p.p.y, p.p.z + Math.cos(p.yaw) * 0.9));
      }
      if (!gun || D.phase == 'reveal' || D.in[p.id] != null) {
        I.fire = false;
      }
    }
    return false;
  }
  if (r != 'ghost' || G.time - (D.free[p.id] ?? D.out[p.id] ?? -9) < 2) {
    return false;
  }
  if ((fire || alt) && !(p.id in D.out)) {
    press(p, 'boo');
  }
  fly(p, I, raw, play);
  return true;
}
// a wall in front of the saw does not stay there for long
export function saw(p) {
  if (!able(p.id, 'smash')) {
    return;
  }
  const h = G.world.ray(eye(p), lookOf(p), 3);
  if (h?.kind == 'block') {
    use(p, 'smash', null, h.p);
  }
}
// a thin wall or a door does not even need the saw: it runs right through. Thick ones have to be cut
export function bump(p, x, z) {
  if (!able(p.id, 'smash') || D.phase != 'hunt') {
    return;
  }
  for (const y of [0.7, 2]) {
    const h = G.world.ray(V(p.p.x, p.p.y + y, p.p.z), V(x, 0, z), 1.5);
    if (h?.kind == 'block' && (D.dash > G.time || !G.world.solid(h.p.x + x * 1.7, h.p.y, h.p.z + z * 1.7))) {
      return void use(p, 'smash', null, h.p);
    }
  }
}
function fly(p, I, raw, play) {
  const cam = G.cam,
    k = Math.cos(p.pitch),
    s = Math.sin(p.yaw),
    c = Math.cos(p.yaw),
    f = play ? I.fwd : 0,
    r = play ? I.strafe : 0;
  p.yaw = Math.atan2(Math.sin(p.yaw - I.lookX), Math.cos(p.yaw - I.lookX));
  p.pitch = clamp(p.pitch + I.lookY, -1.5, 1.5);
  walk
    .set(
      -s * k * f + c * r,
      Math.sin(p.pitch) * f + (play ? (I.jump ? 1 : 0) - (I.slide ? 1 : 0) : 0),
      -c * k * f - s * r,
    )
    .clampLength(0, 1)
    .multiplyScalar(13);
  p.v.lerp(walk, 1 - Math.exp(-4 * raw));
  drift(p, raw);
  cam.position.set(p.p.x, p.p.y + p.eye + (calm.matches ? 0 : Math.sin(G.time * 2) * 0.1), p.p.z);
  const sway = calm.matches ? 0 : 1;
  cam.rotation.set(p.pitch, p.yaw, (-r * 0.05 + Math.sin(G.time * 1.3) * 0.015) * sway, 'YXZ');
  G.fx?.camera?.(cam);
}
// through walls, but not out of the map
export function drift(p, dt) {
  const B = G.world.bounds;
  p.p.addScaledVector(p.v, dt);
  p.p.set(clamp(p.p.x, -B.x, B.x), clamp(p.p.y, -1, 30), clamp(p.p.z, -B.z, B.z));
  p.ground = p.jet = false;
  p.move = 'air';
}
