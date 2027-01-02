// The 'veh' event and the snapshot for people who join late. Every message is checked for who may send it:
// host() for host-only ones, own for what a rider asks, sim for movement reports.
// Careful: what comes from the net can be anything, keep the checks.
import { G, V, clamp, arr, rng, rr } from '../core.ts';
import type { VehMsg } from '../types/body.ts';
import { S, list, play, P, of, say, turnTo, a1, a2 } from './state.ts';
import { noRides } from './rounds.ts';
import { KINDS, REACH, RATE, RESPAWN } from './kinds.ts';
import { place, drop } from './build.ts';
import { near, called, inReach, seat, unseat, popOut } from './riding.ts';
import { wreck } from './damage.ts';
import { salvo } from './mech.ts';
import { shoot } from './guns.ts';

// ---------- messages ----------
const host = (from) => from === G.me || (from != null && from === G.net?.hostId);

/** Every 'veh' message, own ones too (G.send runs them locally first). */
export function onVeh(d: VehMsg, from: string) {
  if (S.mode == 'menu' || S.mode == 'duel' || noRides() || S.mode == 'horror' || !d) {
    return;
  }
  if (KINDS[d.k]) {
    if (!host(from) || !Array.isArray(d.p)) {
      return;
    }
    if (!list.some((v) => v.i == d.i) && list.length > 11) {
      return;
    }
    const old = list.find((v) => v.i == d.i);
    const made = place(d.i, d.k, V(...d.p), d.yaw || 0);
    made.owner = d.by ?? null;
    made.bornT = S.now;
    if (old) {
      G.fx?.ring?.(V(...d.p).setY(d.p[1] + 0.15), 4, 0.5, '#ffcb1f', true);
      play('crate', V(...d.p), 0.7);
    }
    return;
  }
  const v = list.find((q) => q.i == d.i);
  if (!v) {
    return;
  }
  const who = d.id != null ? P(d.id) : null,
    own = who && (who.owner === from || from === G.me),
    h = host(from);
  const sim = (h && !v.driver) || (v.driver && P(v.driver)?.owner === from) || from === G.me;
  switch (d.k) {
    case 'ask': // two people at once: the host hears both, the first one gets it
      if (
        G.isHost &&
        own &&
        who.alive &&
        !v.driver &&
        !v.dead &&
        !of(d.id) &&
        (near(who, v, REACH + 3) || (called(v, d.id) && inReach(who, v)))
      ) {
        say('own', v, { id: d.id });
      }
      break;
    case 'own':
      if (h && who && !v.dead) {
        seat(v, d.id);
      }
      break;
    case 'horn':
      if (own && v.driver === d.id && !(S.now - v.honked < 0.5)) {
        v.honked = S.now;
        play('honk', v.p, 1, { tank: 0.5, boat: 0.7, mech: 0.35, chopper: 1.35 }[v.kind] || 1);
      }
      break;
    case 'exit':
      if (!(own || h) || v.driver !== d.id) {
        break;
      }
      unseat(d.id);
      if (who && G.mine(who) && d.p) {
        popOut(who, V(...d.p), V(v.v.x * 0.6, Math.max(4, v.v.y * 0.5 + 4), v.v.z * 0.6), v.yaw);
      }
      play('jump', v.p, 0.7);
      break;
    case 's':
      if (from === G.me || !sim || v.dead || !d.p || !d.v) {
        break;
      }
      v.to.set(...d.p);
      v.toV.set(...d.v);
      {
        // reports leave twelve times a second but arrive unevenly: keep a steady clock for them
        const steps = Math.max(1, Math.round((S.now - v.netAt) / RATE)),
          due = v.netAt + steps * RATE,
          off = S.now - due,
          yaw = d.yaw || 0;
        const turned = turnTo(v.toYaw, yaw) / (steps * RATE);
        v.toYawV = steps < 5 ? clamp(turned, -4, 4) : 0;
        v.toYaw = yaw;
        if (S.now - v.netT > 1.5 || v.to.distanceToSquared(v.p) > 200) {
          v.p.copy(v.to);
          v.v.copy(v.toV);
          v.yaw = yaw;
          v.yawV = 0;
        }
        v.netAt = steps < 5 && off > -0.2 ? due + off * 0.15 : S.now;
        v.netT = S.now;
      }
      v.boosting = d.pitch > 0;
      break;
    case 'hurt': {
      const by = d.by != null ? P(d.by) : null;
      if (v.dead || !(d.hp > 0) || d.hp > 400 || (!h && by?.owner !== from)) {
        break;
      }
      v.hp = Math.max(0, v.hp - d.hp);
      v.flash = 1;
      // its own rider (water, lava) takes no credit for it and sees no hit mark
      if (by && by.id !== v.driver) {
        v.lastBy = by.id;
        v.lastByT = S.now;
      }
      play('clank', v.p, 1, 0.8);
      if (by?.id == G.me && by.id !== v.driver) {
        G.fx?.hitmark?.(false);
        if (d.hp >= 12 && !v.driver) {
          G.fx?.pop?.('' + d.hp, V(v.p.x, v.p.y + v.K.h, v.p.z), 22, '#ffd9a8');
        }
      }
      if (G.isHost && v.hp <= 0) {
        say('die', v, { by: P(v.lastBy) ? v.lastBy : null, p: arr(v.p) });
      }
      break;
    }
    case 'hp':
      if (h && from !== G.me && !v.dead) {
        v.hp = clamp(d.hp, 1, v.maxHp);
      }
      break;
    case 'die':
      if (h && !v.dead) {
        wreck(v, d);
      }
      break;
    case 'smash':
      if (!sim || !d.p) {
        break;
      }
      a1.set(d.p[0], d.p[1], d.p[2]);
      if (a1.distanceTo(v.p) < 14) {
        crash(a1.clone(), clamp(d.yaw || 1.5, 0.5, 3), d.hp | 0, v.driver === G.me);
      }
      break;
    case 'gun':
      if (own && v.driver === d.id && d.p && d.v) {
        if (v.kind == 'mech') {
          salvo(v, who, V(...d.v), V(...d.p));
        } else {
          shoot(v, V(...d.p), V(...d.v), d.id);
        }
      }
  }
}

function crash(p, r, seed, own) {
  const n = S.W.blast?.(p, r, seed) || 0,
    k = rng(seed);
  S.broke = n;
  if (!n) {
    return;
  }
  G.audio?.play?.('crumble', { p, own, vol: clamp(0.35 + n / 24, 0.35, 1) });
  G.fx?.shake?.(clamp(0.3 - G.cam.position.distanceTo(p) * 0.012, 0, 0.3));
  for (let i = 0; i < 6; i++) {
    G.fx?.puff?.({
      p: p.clone().add(a2.set(k() - 0.5, k() - 0.5, k() - 0.5).multiplyScalar(r)),
      v: V(rr(-4, 4), rr(1, 4), rr(-4, 4)),
      drag: 4,
      s: rr(0.5, 1),
      c: '#fff6e8',
      c2: '#c9b199',
      life: rr(0.4, 0.8),
      op: 0.8,
    });
  }
}

/** All vehicles for a late joiner. */
export function snapshot() {
  return {
    v: list.map((v) => ({
      i: v.i,
      k: v.kind,
      p: arr(v.p),
      y: +v.yaw.toFixed(2),
      h: arr(v.home),
      hy: +v.homeYaw.toFixed(2),
      hp: Math.round(v.hp),
      d: v.driver,
      o: v.owner ?? null,
      a: +Math.min(999, S.now - (v.bornT || 0)).toFixed(1),
      w: v.dead ? +Math.max(0, v.backAt - S.now).toFixed(1) : 0,
    })),
  };
}

const nums = (a) => Array.isArray(a) && a.length == 3 && a.every((x) => Number.isFinite(x) && Math.abs(x) < 200);

/** Take over the vehicles of a snapshot; checks every value. */
export function restore(s) {
  if (
    !Array.isArray(s?.v) ||
    s.v.length > 12 ||
    S.mode == 'menu' ||
    S.mode == 'duel' ||
    noRides() ||
    S.mode == 'horror'
  ) {
    return;
  }
  const seen = new Set();
  const good = s.v.filter(
    (o) => o && Object.hasOwn(KINDS, o.k) && Number.isInteger(o.i) && o.i >= 0 && o.i < 64 && nums(o.p) && nums(o.h),
  );
  // an empty list is a true one: no vehicles are left. Only a list of nothing but rubbish is ignored
  if (s.v.length && !good.length) {
    return;
  }
  for (const o of good) {
    const v = place(o.i, o.k, V(...o.h), Number(o.hy) || 0);
    seen.add(o.i);
    v.owner = typeof o.o == 'string' ? o.o : null;
    v.bornT = S.now - clamp(Number(o.a) || 0, 0, 999);
    v.p.set(...o.p);
    v.to.copy(v.p);
    v.yaw = v.toYaw = Number(o.y) || 0;
    v.hp = clamp(Number(o.hp) || 0, 0, v.maxHp);
    if (o.w > 0 || v.hp <= 0) {
      v.dead = true;
      v.m.g.visible = false;
      v.backAt = S.now + clamp(Number(o.w) || RESPAWN, 1, RESPAWN);
    } else if (typeof o.d === 'string' && P(o.d) && o.d != G.me) {
      v.driver = o.d;
    }
  }
  for (const v of [...list]) {
    if (!seen.has(v.i)) {
      drop(v);
    }
  }
}
