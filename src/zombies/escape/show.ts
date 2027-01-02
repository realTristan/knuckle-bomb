// Every frame on every page: where the parts and the ride are drawn, sirens and blasts while it is held, and the camera for
// the shot of it leaving (and for whoever got away, who watches a friend).
import { clamp, V, rr } from '../../core.ts';
import { LINES } from '../../maps/subway.train.ts';
import {
  A,
  AWAY,
  B,
  C,
  DOOR,
  FROM,
  G,
  GONE,
  HELD,
  ICONS,
  LOCKED,
  OFF,
  PART,
  RUN,
  STALL,
  api,
  carries,
  fitted,
  gone,
  horde,
  job,
  kinds,
  rail,
  sound,
  st,
  wave,
  zed,
} from './state.ts';
import { solid } from './models.ts';

// where the ride is in the shot of it leaving, k seconds in
function flight(k, out) {
  const [x, y, z, yaw] = st.S.r;
  if (rail()) {
    // a cut to the line: off into the tunnel
    const L = LINES[0],
      u = clamp(k / (AWAY - 1.5), 0, 1);
    return out.set(L.x1 - 34 + 40 * u * u, 0.05, L.z);
  }
  const up = Math.min(1, k / 2.5),
    off = Math.max(0, k - 2);
  return out.set(
    x + Math.sin(yaw) * off * off * 1.5,
    y + 11 * up * up * (3 - 2 * up) + off * 1.2,
    z + Math.cos(yaw) * off * off * 1.5,
  );
}
/** Every frame: places parts, pump and ride by the state. */
export function animate(raw) {
  const t = performance.now() / 1000,
    [x, y, z, yaw] = st.S.r,
    icons = ICONS[kinds()];
  st.view.items.forEach((it, k) => {
    const q = st.S.q[k],
      p = q.s == 2 ? G.players.get(q.by) : null,
      big = q.s == HELD ? zed(q.z) : null;
    if (p) {
      (st.last[k] ||= V()).copy(p.p);
    }
    if (big) {
      (st.last[k] ||= V()).copy(big.p);
    }
    const on = (q.s == 1 && !!q.p) || !!big?.alive || (!!p?.alive && (p.id !== G.me || !!G.player?.third));
    it.g.visible = on;
    if (!on) {
      return;
    }
    it.lie.visible = !p;
    it.m.scale.setScalar(1);
    if (p) {
      it.g.position.set(p.p.x + Math.sin(p.yaw) * 0.68, p.p.y + 1.6, p.p.z + Math.cos(p.yaw) * 0.68);
      it.g.rotation.y = p.yaw;
      it.m.position.y = 0;
      it.m.rotation.set(0, 0, icons[k] == 'rotor' ? 0.9 : 0);
      it.m.scale.setScalar(icons[k] == 'rotor' ? 0.7 : 0.85);
    } else {
      it.g.position.copy(big ? big.p : A.fromArray(q.p));
      it.g.rotation.y = 0;
      // over the head of the big one, so that it can be told from the others
      it.m.position.y = (big ? 3.4 * big.scale : 1) + Math.sin(t * 3 + k) * 0.18;
      it.m.rotation.set(0, t * 1.6 + k, 0);
      if (Math.random() < raw * 5) {
        G.fx?.spark?.({
          p: V(
            it.g.position.x + rr(-0.7, 0.7),
            it.g.position.y + it.m.position.y + rr(-0.5, 0.8),
            it.g.position.z + rr(-0.7, 0.7),
          ),
          v: V(0, 2.5, 0),
          s: 0.45,
          c: '#fff3a0',
          life: 0.45,
          g: 0,
          line: 0.3,
        });
      }
    }
  });
  st.view.fit.forEach((m, k) => {
    m.visible = st.S.q[k].s == 3;
  });
  const pump = st.S.q[1];
  st.view.pump.visible = pump.s == LOCKED;
  if (pump.s == LOCKED) {
    st.view.pump.position.fromArray(pump.p);
    st.view.pump.rotation.y = Math.atan2(api.hold().x - pump.p[0], api.hold().z - pump.p[2]);
    st.view.pump.rotation.z = G.time - st.workedT < 1 || G.time - job.t < 0.2 ? Math.sin(t * 30) * 0.03 : 0;
  }
  st.view.track.position.set(x, y, z);
  st.view.track.rotation.y = yaw;
  st.view.body.position.set(0, 0, 0);
  st.view.body.rotation.set(0, 0, 0);
  st.view.body.visible = st.S.n != GONE;
  const runs = st.S.n == RUN || st.S.n == DOOR || st.S.n == OFF;
  if (st.view.spin && runs) {
    st.view.spin.rotation.y += raw * 18;
  }
  if (st.view.tail && runs) {
    st.view.tail.rotation.x += raw * 25;
  }
  if (st.S.n == OFF) {
    const k = AWAY - (st.S.t - G.time);
    st.view.track.position.copy(flight(k, A));
    if (rail()) {
      st.view.track.rotation.y = Math.PI / 2;
    } else {
      st.view.body.rotation.x = clamp(k - 2, 0, 1) * 0.22;
    }
  } else if (runs) {
    st.view.body.position.y = Math.sin(t * 38) * 0.025;
  }
  // broken: it smokes
  if ((st.S.n == STALL || (st.S.n == PART && !fitted())) && Math.random() < raw * (st.S.n == STALL ? 9 : 1.6)) {
    G.fx?.smoke?.({
      p: V(x + rr(-0.6, 0.6), y + 2.8, z + rr(-0.6, 0.6)),
      v: V(rr(-0.4, 0.4), rr(1, 2.2), rr(-0.4, 0.4)),
      s: rr(0.4, 0.9),
      life: rr(0.8, 1.4),
      grow: 0.4,
      drag: 1,
      c: '#8a7ab0',
      c2: '#453a5c',
    });
  }
  st.view.light.visible = horde();
  st.view.light.position.set(x, y + 4, z);
  st.view.light.rotation.y = t * 2.4;
  st.view.zone.visible =
    st.S.n == DOOR || st.S.n == STALL || (st.S.n == PART && (carries(G.me) >= 0 || (fitted() && wave() >= FROM)));
  st.view.zone.position.set(x, y + 0.1, z);
  st.view.zone.scale.setScalar(1 + Math.sin(t * 4) * 0.03);
  st.view.beacon.visible = (horde() || st.S.n == STALL) && ((t * 4) | 0) % 2 == 0;
  solid();
}
// sirens, blasts all round and loud music while it is held, and the big one behind it as it leaves
export function noise(raw) {
  const [x, y, z] = st.S.r;
  if (horde() && G.dt > 0) {
    if (G.audio) {
      G.audio.intensity = 1;
    }
    if ((st.sirenT -= raw) <= 0) {
      st.sirenT = 2.4;
      sound('siren', { p: V(x, y + 3, z) });
    }
    if ((st.boomT -= raw) <= 0) {
      st.boomT = rr(0.7, 1.6);
      const a = rr(0, 6.28),
        d = rr(13, 30),
        p = V(x + Math.cos(a) * d, y + rr(1, 7), z + Math.sin(a) * d);
      G.fx?.explode?.(p, rr(2, 3.6));
      sound('boom', { p, vol: 0.6 });
    }
  }
  if (st.S.n != OFF) {
    return;
  }
  const k = AWAY - (st.S.t - G.time);
  if (st.shot < 1 && k > 2.6) {
    st.shot = 1;
    const p = rail() ? V(LINES[0].x1 - 24, 2, LINES[0].z) : V(x, y + 1.5, z);
    G.fx?.explode?.(p, 11);
    G.fx?.ring?.(V(p.x, y + 0.3, p.z), 20, 0.8, '#fff3a0', 1);
    G.fx?.confetti?.(V(p.x, p.y + 3, p.z), 90);
    G.fx?.shake?.(1);
    sound('bigboom', { p });
  }
}
// the shared look at it leaving, and for whoever is out, a friend who is still at it. True: the camera is mine
export function camera(raw) {
  if (!st.S?.r || G.mode != 'zombie' || G.phase != 'play') {
    return false;
  }
  const cam = G.cam,
    off = st.S.n == OFF && st.S.ab.length > 0;
  if (!off && !gone(G.me)) {
    return false;
  }
  if (off) {
    flight(AWAY - (st.S.t - G.time), B);
    if (rail()) {
      C.set(LINES[0].x1 - 38, 4.5, LINES[0].z + 8);
    } else {
      C.set(
        st.S.r[0] + Math.cos(st.S.r[3]) * 15 - Math.sin(st.S.r[3]) * 7,
        st.S.r[1] + 6,
        st.S.r[2] - Math.sin(st.S.r[3]) * 15 - Math.cos(st.S.r[3]) * 7,
      );
    }
    B.y += 1.8;
  } else {
    const l = [...G.players.values()].filter((q) => !q.dummy && api.standing(q)),
      p = l.find((q) => !q.bot) || l[0];
    if (p) {
      B.copy(p.p);
    } else {
      B.set(st.S.r[0], st.S.r[1], st.S.r[2]);
    }
    B.y += 2.3;
    C.copy(B);
    if (p) {
      C.x += Math.sin(p.yaw) * 6;
      C.z += Math.cos(p.yaw) * 6;
    } else {
      C.z += 12;
    }
    C.y += 2.5;
  }
  // pulled in when a wall is in the way
  A.subVectors(C, B);
  const l = A.length(),
    hit = G.world.ray(B, A.divideScalar(l || 1), l);
  if (hit) {
    C.copy(B).addScaledVector(A, Math.max(1, hit.t - 0.4));
  }
  if (off) {
    cam.position.copy(C);
  } else {
    cam.position.lerp(C, Math.min(1, raw * 6));
  }
  cam.lookAt(B);
  G.fx?.camera?.(cam);
  return true;
}
