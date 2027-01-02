// Every page: acting out the attacks. Each page hurts only the players it owns (blow), so lag never splats anybody twice.
// A new attack needs: a choice in brain.ts or sync.ts, a case in onAttack and in acts, and a warning in danger() for bots.
import type { BossAttack } from '../../types/modes.ts';
import { V, clamp, rr } from '../../core.ts';
import {
  G,
  S,
  STRIKE_EVERY,
  X,
  FIRES,
  num,
  standing,
  A,
  atks,
  play,
  PARTS,
  M,
  targets,
  P,
  C,
  PI,
  B,
  T,
  T2,
  AT,
  FLY,
} from './state.ts';
import { mid, harm } from './targets.ts';
import { ringOf } from './sync.ts';

// A splatted player shoots or jumps to call a rocket on the mech
export function askStrike() {
  const me = G.self(),
    I = G.input;
  if (!me || me.alive || S.deadAt || G.time < S.cool || !G.canPlay() || !(I?.fireHit || I?.jumpHit)) {
    return;
  }
  S.cool = G.time + STRIKE_EVERY;
  X.ask('bc', { a: me.id });
}
// The word in the middle of the screen for a short while
export function warn(word) {
  if (!S) {
    return;
  }
  S.word = word;
  S.wordT = G.time + 1.4;
}
// Places the burning patches the host chose
export function setFires(v) {
  S.fires = [];
  for (let i = 0; i + 1 < Math.min(v.length, FIRES * 2); i += 2) {
    const x = num(v[i]),
      z = num(v[i + 1]),
      y = G.world.ground(x, z, S.floor + 3);
    if (isFinite(y)) {
      S.fires.push({ x, z, y });
    }
  }
}
function gift() {
  X.say('Supply drop', 'Big guns for everybody');
  for (const p of G.players.values()) {
    if (!standing(p)) {
      continue;
    }
    G.fx?.confetti?.(A.copy(p.p).setY(p.p.y + 3), 20);
    if (G.mine(p) && !p.power) {
      G.rules.give(p, Math.random() < 0.5 ? 'piano' : 'blackhole');
    }
  }
}

// ---------- what it does, on every page ----------
export const pos = (a) => Array.isArray(a) && a.length == 3 && a.every((x) => typeof x === 'number' && isFinite(x));
// A `batk` message arrived: remember it so acts() can play it
export function onAttack(d) {
  if (!S || atks.length > 20) {
    return;
  }
  if (d.k == 'gift') {
    return gift();
  }
  if (d.k == 'fire') {
    if (Array.isArray(d.v)) {
      setFires(d.v);
      warn('The floor burns');
    }
    return;
  }
  const a: BossAttack = { k: d.k, at: G.time, done: {}, t: 0, p: V(), q: V(), tick: 0 };
  if (pos(d.p)) {
    a.p.fromArray(d.p);
  }
  if (pos(d.q)) {
    a.q.fromArray(d.q);
  }
  if (d.k == 'rain') {
    if (!Array.isArray(d.v)) {
      return;
    }
    a.seed = num(d.n) | 0;
    a.marks = [];
    for (let i = 0; i + 1 < Math.min(d.v.length, 24); i += 2) {
      const x = num(d.v[i]),
        z = num(d.v[i + 1]);
      a.marks.push({ x, z, y: G.world.ground(x, z, 60), t: 1.6 + i * 0.07, hit: false });
    }
    play('whistle');
    warn(d.i ? 'Take cover!' : 'Move!');
  } else if (d.k == 'grab') {
    a.b = d.b;
    if (d.b === G.me) {
      warn('Run!');
    }
  } else if (d.k == 'laser') {
    play('orbital_charge');
    warn('Laser!');
  } else if (d.k == 'leap') {
    play('siren');
    warn('Get clear!');
  } else if (d.k == 'stomp') {
    warn('Jump!');
  } else if (d.k == 'shot') {
    play('zap', a.p);
    G.fx?.explode?.(a.p, 1.3, { quiet: true });
  } else if (d.k == 'strike' && Number.isInteger(d.i) && PARTS[d.i]) {
    a.by = d.a;
    a.i = d.i;
    play('whistle');
  } else {
    return;
  }
  atks.push(a);
}
// hurt the players I own within reach of a place
function blow(x, z, y, r, dmg, w, up = 10) {
  for (const p of G.players.values()) {
    if (!standing(p) || !G.mine(p)) {
      continue;
    }
    const dx = p.p.x - x,
      dz = p.p.z - z,
      d = Math.hypot(dx, dz);
    if (d > r || Math.abs(p.p.y - y) > r + 1.5) {
      continue;
    }
    G.rules.hit(p, dmg, { w, dir: [dx / (d || 1), 0.8, dz / (d || 1)], knock: up });
  }
}
// An explosion with a shake that fades with distance
export function land(p, r) {
  G.fx?.explode?.(p, r);
  G.fx?.shake?.(clamp(0.35 - G.cam.position.distanceTo(p) * 0.008, 0, 0.35));
}
// Plays every running attack, each frame
export function acts(dt) {
  M.beam.visible = M.beamIn.visible = M.line.visible = false;
  for (const o of M.marks) {
    o.visible = false;
  }
  for (const o of M.rockets) {
    o.visible = false;
  }
  for (const o of M.balls) {
    o.visible = false;
  }
  for (const o of M.rings) {
    o.visible = false;
  }
  let ring = 0,
    mark = 0,
    rocket = 0,
    fire = 0;
  S.look = null;
  S.arm = S.leg = S.gun = S.crouch = S.y = 0;
  for (let i = atks.length; i--;) {
    const a = atks[i],
      t = (a.t = G.time - a.at);
    let done = t > 5;
    if (a.k == 'leap') {
      leaping(a, t, M.marks[mark++], dt);
    } else if (a.k == 'strike') {
      const o = t < 0.7 && M.rockets[rocket++];
      mid(targets[a.i], A);
      if (o) {
        o.visible = true;
        o.position.set(A.x, A.y + (0.7 - t) * 40, A.z);
        o.rotation.y = t * 12;
        o.scale.setScalar(2);
      } else if (t >= 0.7) {
        done = true;
        land(A, 3);
        if (X.host && P(a.by)) {
          harm(a.by, a.i, S.max * 0.008);
        }
      }
    } else if (a.k == 'stomp') {
      if (t < 0.9) {
        S.leg = t / 0.9;
      } else {
        if (!a.bang) {
          a.bang = true;
          play('stone', a.p);
          G.fx?.shake?.(clamp(0.6 - G.cam.position.distanceTo(a.p) * 0.01, 0, 0.6));
          G.fx?.ring?.(A.copy(a.p).setY(S.floor + 0.3), 12, 0.5, C.white, true);
        }
        const r = (t - 0.9) * 14,
          o = M.rings[ring++];
        if (o) {
          o.visible = true;
          o.position.set(a.p.x, S.floor + 0.6, a.p.z);
          o.scale.setScalar(Math.max(0.1, r));
          o.material.opacity = clamp(1.4 - r / 18, 0, 0.9);
        }
        if (r < 18 && (a.tick -= dt) <= 0) {
          a.tick = 0.05;
          for (let k = 0; k < 6; k++) {
            const q = rr(0, PI * 2),
              x = a.p.x + Math.cos(q) * r,
              z = a.p.z + Math.sin(q) * r;
            if (k % 2) {
              G.fx?.puff?.({
                p: AT.set(x, S.floor + 0.3, z),
                v: FLY.set(Math.cos(q) * 3, rr(1, 3), Math.sin(q) * 3),
                s: rr(0.4, 0.8),
                c: C.white,
                c2: '#c9b199',
                life: 0.45,
              });
            } else {
              G.fx?.cube?.({
                p: AT.set(x, S.floor + 0.3, z),
                v: FLY.set(Math.cos(q) * 4, rr(5, 10), Math.sin(q) * 4),
                s: rr(0.2, 0.45),
                c: k % 4 ? '#8a6a44' : C.light,
                life: rr(0.5, 0.9),
                g: 24,
                fl: S.floor + 0.1,
              });
            }
          }
        }
        for (const p of G.players.values()) {
          if (a.done[p.id] || !standing(p) || !G.mine(p) || p.p.y > S.floor + 1.8) {
            continue;
          }
          const dx = p.p.x - a.p.x,
            dz = p.p.z - a.p.z,
            d = Math.hypot(dx, dz);
          if (Math.abs(d - r) > 1.3) {
            continue;
          }
          a.done[p.id] = 1;
          G.rules.hit(p, 26, { w: 'slam', dir: [dx / (d || 1), 0.9, dz / (d || 1)], knock: 17 });
        }
        done = r > 22;
      }
    } else if (a.k == 'rain') {
      done = true;
      for (let j = 0; j < a.marks.length; j++) {
        const m = a.marks[j],
          left = m.t - t;
        if (left > 0) {
          done = false;
          const o = M.marks[mark++],
            r = left < 0.8 && M.rockets[rocket++];
          if (o) {
            o.visible = true;
            o.position.set(m.x, m.y + 0.12 + j * 0.003, m.z);
            o.scale.setScalar(2.6 * (1 + 0.1 * Math.sin(t * 16)));
          }
          if (r) {
            r.visible = true;
            r.position.set(m.x, m.y + left * 34, m.z);
            r.rotation.y = t * 8;
            r.scale.setScalar(1);
          }
        } else if (!m.hit) {
          m.hit = true;
          A.set(m.x, m.y + 0.4, m.z);
          land(A, 2.4);
          G.world.blast?.(A, 2, a.seed + j);
          blow(m.x, m.z, m.y, 3, 30, 'meteor');
        }
      }
    } else if (a.k == 'laser') {
      const k = clamp((t - 0.9) / 2.2, 0, 1);
      A.lerpVectors(a.p, a.q, k);
      S.look = B.copy(A);
      if (t < 0.9) {
        M.line.visible = true;
        M.line.position.copy(a.p).y = S.floor + 0.2;
        M.line.lookAt(a.q.x, S.floor + 0.2, a.q.z);
        M.line.scale.set(1 + 0.6 * Math.sin(t * 20), 1, a.p.distanceTo(a.q));
      } else if (t < 3.1) {
        T.set(0, 1.35, 1.5).applyMatrix4(M.head.matrixWorld);
        const len = T.distanceTo(A),
          w = 0.32 + 0.06 * Math.sin(t * 50);
        for (const [o, s] of [
          [M.beam, w],
          [M.beamIn, w * 0.4],
        ]) {
          o.visible = true;
          o.position.copy(T);
          o.lookAt(A);
          o.scale.set(s, s, len);
        }
        if ((a.tick -= dt) <= 0) {
          a.tick = 0.2;
          G.fx?.smoke?.({ p: AT.copy(A).setY(S.floor + 0.3), v: FLY.set(0, 3, 0), s: 0.6, c: '#fff6e8', c2: '#8f8296', life: 0.6 });
          blow(A.x, A.z, S.floor + 1, 2.1, 9, 'flame', 3);
          if (X.host) {
            G.weapons?.explode?.(T2.copy(A).setY(Math.max(S.floor + 0.5, A.y)), 1.5, 0, null, 'zsmash');
          }
          for (let k = 0; k < 3; k++) {
            G.fx?.cube?.({
              p: A,
              v: FLY.set(rr(-6, 6), rr(5, 11), rr(-6, 6)),
              s: rr(0.12, 0.3),
              c: k ? C.dark : C.orange,
              life: rr(0.5, 1),
              g: 22,
              fl: S.floor + 0.1,
            });
          }
        }
      } else {
        done = true;
      }
    } else if (a.k == 'grab') {
      const p = P(a.b);
      done = !p || t > 2.3;
      S.arm = clamp(t / 0.9, 0, 1) * clamp((2.5 - t) * 3, 0, 1);
      if (p && G.mine(p) && t > 0.9 && p.alive) {
        // it only gets who is still close: run
        if (a.got === undefined) {
          a.got = Math.hypot(p.p.x - S.x, p.p.z - S.z) < 10 && p.p.y < S.floor + 9 && !G.vehicles?.of?.(p.id);
          if (a.got) {
            play('clank', p.p);
          }
        }
        if (a.got && t < 2) {
          T.set(-0.25, -5.2, 0.3).applyMatrix4(M.armR.matrixWorld);
          p.p.set(T.x, Math.max(S.floor, T.y - 1.4), T.z);
          p.v.set(0, 0, 0);
        } else if (a.got && !a.thrown) {
          a.thrown = true;
          T.set(-Math.sin(S.yaw) * 24, 17, -Math.cos(S.yaw) * 24);
          p.v.set(0, 0, 0);
          if (p.id === G.me && G.player?.knock) {
            G.player.knock(T.clone());
          } else {
            p.v.copy(T);
            p.ground = false;
          }
          G.rules.hit(p, 25, { w: 'fling' });
          play('boing', p.p);
        }
      }
    } else if (a.k == 'shot') {
      const k = t / 1.1;
      S.gun = clamp(1.4 - t, 0, 1);
      if (k < 1) {
        const o = M.balls[fire++],
          m = M.marks[mark++];
        if (o) {
          o.visible = true;
          o.position.lerpVectors(a.p, a.q, k).y += 12 * k * (1 - k);
          o.rotation.set(t * 9, t * 7, 0);
          if ((a.tick -= dt) <= 0) {
            a.tick = 0.05;
            G.fx?.puff?.({ p: o.position, s: rr(0.4, 0.7), heat: 1.7, c: C.yel, c2: C.orange, life: 0.25 });
          }
        }
        if (m) {
          m.visible = true;
          m.position.set(a.q.x, a.q.y + 0.14, a.q.z);
          m.scale.setScalar(2.4);
        }
      } else {
        done = true;
        A.copy(a.q).y += 0.4;
        land(A, 2);
        if (X.host) {
          G.weapons?.explode?.(A, 2.2, 0, null, 'zsmash');
        }
        blow(a.q.x, a.q.z, a.q.y, 2.8, 18, 'meteor');
      }
    }
    if (done) {
      atks.splice(i, 1);
    }
  }
}

// crouch, jetpacks up, come down where the ring is, and the ground shakes
function leaping(a, t, mark, dt) {
  if (t < 0.9) {
    S.crouch = t / 0.9;
  }
  const k = clamp((t - 0.9) / 1.2, 0, 1);
  S.x = S.tx = a.p.x + (a.q.x - a.p.x) * k;
  S.z = S.tz = a.p.z + (a.q.z - a.p.z) * k;
  S.y = Math.sin(k * PI) * 18;
  if (mark && k < 1) {
    mark.visible = true;
    mark.position.set(a.q.x, S.floor + 0.2, a.q.z);
    mark.scale.setScalar(8 * (1 + 0.06 * Math.sin(t * 18)));
  }
  if (k > 0 && k < 1) {
    if ((a.tick -= dt) <= 0) {
      a.tick = 0.06;
      for (const s of [-1.5, 1.5]) {
        G.fx?.smoke?.({ p: AT.set(S.x + s, S.floor + S.y + 1, S.z), v: FLY.set(0, -9, 0), s: 1, c: '#ff9a1f', c2: '#8f8296', life: 0.5 });
      }
    }
    return;
  }
  if (k < 1) {
    return;
  }
  G.fx?.shake?.(0.7);
  for (const q of ringOf(a.q.x, a.q.z, S.floor + 1, 5, 7)) {
    G.fx?.explode?.(q, 3);
  }
  blow(a.q.x, a.q.z, S.floor, 8, 34, 'slam', 18);
  if (X.host) {
    S.wreck.push(...ringOf(a.q.x, a.q.z, S.floor + 2, 6, 6));
  }
  // from here on it is a stomp that has just landed
  a.k = 'stomp';
  a.at = G.time - 0.9;
  a.p.copy(a.q);
}
// The burning patches, their flames and their damage
export function burn(dt) {
  const tick = (S.burnT -= dt) <= 0;
  if (tick) {
    S.burnT = 0.5;
  }
  M.fires.forEach((o, i) => {
    const f = !S.deadAt && S.fires[i];
    o.visible = !!f;
    if (!f) {
      return;
    }
    o.position.set(f.x, f.y + 0.1 + i * 0.004, f.z);
    o.scale.setScalar(2.6 + 0.25 * Math.sin(G.time * 9 + i));
    if (!tick) {
      return;
    }
    for (let k = 0; k < 4; k++) {
      G.fx?.puff?.({
        p: AT.set(f.x + rr(-2, 2), f.y + 0.3, f.z + rr(-2, 2)),
        v: FLY.set(0, rr(3, 6), 0),
        s: rr(0.4, 0.9),
        heat: 1.6,
        c: '#ffcb1f',
        c2: '#ff5a1e',
        life: rr(0.3, 0.6),
      });
    }
    blow(f.x, f.z, f.y, 2.6, 7, 'flame', 4);
  });
}
