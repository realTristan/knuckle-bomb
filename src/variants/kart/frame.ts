// The frame loop: my controls, flames and twirls, fireworks, boxes and projectiles moving.
import { rr, clamp } from '../../core.ts';
import { S, WIDE, B, wrap, X, G, P, car, GO, TAU, NONE, ONE, A, CP, COL, CAR } from './state.ts';
import { kartOf } from './drive.ts';
import { mod } from './track.ts';
import { follow } from './race.ts';
import { put } from './build.ts';
import { lead } from './host.ts';
import { falling } from './breaks.ts';
import { flying } from './items.ts';

// ---------- the drivers ----------
// a bot at the wheel
function wheel(p, v, dt) {
  let b = S.bots.get(p.id);
  if (!b) {
    S.bots.set(p.id, (b = { lane: rr(-3.5, 3.5), wait: 0, o: { fwd: 1, strafe: 0, drift: false } }));
  }
  const i = kartOf(p.id).at;
  let lane = b.lane;
  for (let n = 8; n >= 0; n--) {
    const m = S.mask[mod(i + n)];
    if (m == 1) {
      lane = -WIDE / 2;
    } else if (m == 2) {
      lane = WIDE / 2;
    }
  }
  const s = S.seg[mod(i + 4)];
  B.copy(s.mid).addScaledVector(s.side, lane);
  const off = wrap(Math.atan2(v.p.x - B.x, v.p.z - B.z) - v.yaw);
  b.o.strafe = clamp(-off * 2.4, -1, 1);
  b.o.fwd = Math.abs(off) > 1.4 ? 0 : 1;
  // drifts into bends like a person, and gets the same kick for it
  b.o.drift = Math.abs(off) > (b.o.drift ? 0.12 : 0.38);
  p.yaw = v.yaw;
  p.pitch = -0.05;
  if (S.hold.has(p.id) && (b.wait += dt) > 1.2) {
    b.wait = -rr(0, 2);
    X.ask('kuse', { a: p.id });
  }
  G.vehicles.drive(p, b.o);
}
function drivers(dt) {
  S.first = 0;
  S.human = -1;
  for (const [id, q] of S.prog) {
    S.first = Math.max(S.first, q);
    const p = P(id);
    if (p && !p.bot) {
      S.human = Math.max(S.human, q);
    }
  }
  if (S.human < 0) {
    S.human = S.first;
  }
  for (const [id] of S.car) {
    const p = P(id),
      v = p && car(id);
    if (!v || v.dead || v.driver !== id) {
      continue;
    }
    if (G.time >= GO) {
      follow(id, v);
    }
    if (!G.mine(p)) {
      continue;
    }
    if (p.bot) {
      wheel(p, v, dt);
    }
    // any of the buttons that fire or use does the item
    else if (id === G.me && G.canPlay() && (G.input?.fireHit || G.input?.altHit || G.input?.useHit)) {
      G.input.altHit = G.input.useHit = false;
      // and with nothing it says where to get one
      if (S.hold.has(id)) {
        X.ask('kuse', { a: id });
      } else if (G.time >= GO && G.time > (S.empty || 0)) {
        S.empty = G.time + 2;
        G.audio?.ui?.('error');
        G.ui?.toast?.('Drive through a box first');
      }
    }
  }
}
// flames, the turning of a hit one and the blinking of a protected one
function karts(dt) {
  const flame = (S.flame -= dt) <= 0;
  if (flame) {
    S.flame = 0.03;
  }
  for (const [id] of S.car) {
    const v = car(id);
    if (!v || v.dead) {
      continue;
    }
    const spun = Math.max(0, (S.spun.get(id) || 0) - G.time),
      safe = S.kart.get(id)?.safe || 0;
    v.twirl = (v.slide || 0) + spun * spun * TAU * 2.5;
    v.m.g.visible = !(safe > G.time && !spun && ((G.time * 12) | 0) % 2);
    if (!flame || !v.boosting) {
      continue;
    }
    const fx = -Math.sin(v.yaw),
      fz = -Math.cos(v.yaw);
    for (const way of [-1, 1]) {
      G.fx?.puff?.({
        p: A.set(v.p.x - fx * 2.5 - fz * way * 0.7, v.p.y + 1.4, v.p.z - fz * 2.5 + fx * way * 0.7),
        s: rr(0.35, 0.65),
        heat: 1.6,
        life: 0.2,
        c: '#ffb01f',
        c2: '#ff5a1f',
      });
    }
  }
}
// fireworks over the line once somebody is home
function party(dt) {
  if (!S.fin.length || G.time - S.finAt > 9 || (S.pop -= dt) > 0) {
    return;
  }
  S.pop = rr(0.2, 0.45);
  const s = S.seg[0],
    at = s.mid
      .clone()
      .addScaledVector(s.side, rr(-14, 14))
      .setY(s.mid.y + rr(6, 14));
  G.fx?.explode?.(at, rr(2, 4));
  G.fx?.confetti?.(at, 30);
}
function looks() {
  const t = G.time;
  S.boxes.forEach((b, i) =>
    put(
      S.cubes,
      i,
      b.p.x,
      b.p.y + 1.2 + Math.sin(t * 3 + i) * 0.2,
      b.p.z,
      t * 1.6 + i,
      0.25,
      0.15,
      b.back > t ? NONE : ONE,
    ),
  );
  S.cubes.instanceMatrix.needsUpdate = true;
  S.rocketMesh.forEach((o, i) => {
    const m = S.rockets[i];
    o.visible = !!m;
    if (m) {
      o.position.copy(m.p);
      o.lookAt(A.copy(m.p).add(m.d));
    }
  });
  S.peelMesh.forEach((o, i) => {
    const m = S.peels[i];
    o.visible = !!m;
    if (m) {
      o.position.copy(m.p);
      o.rotation.y = i * 2 + Math.sin(t * 3 + i) * 0.3;
    }
  });
  const q = S.prog.get(G.me) ?? 0,
    next = (Math.floor(Math.max(q, -1) / CP) + 1) % (S.N / CP);
  if (next !== S.next) {
    for (let g = 0; g < S.N / CP; g++) {
      S.gates.setColorAt(g, COL.set(g == next ? '#ffcb1f' : '#ffffff'));
    }
    S.gates.instanceColor.needsUpdate = true;
    S.next = next;
  }
}
// The kind's frame loop
export function update(dt) {
  if (!S) {
    return;
  }
  G.vehicles.clear(CAR);
  if (!(dt > 0)) {
    return;
  }
  if (X.host) {
    lead(dt);
  }
  drivers(dt);
  falling(dt);
  flying(dt);
  karts(dt);
  party(dt);
  looks();
  if (!S.went && G.time >= GO) {
    S.went = true;
    X.say('Go');
    G.audio?.play?.('honk', { own: 1 });
  }
}
