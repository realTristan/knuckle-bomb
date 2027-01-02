// What frightens, only for the one it is meant for: heart and breath, the monster out there, crows and creaking wood, eyes in the
// dark, the little frights of the map, and the silence just before the monster comes. Nothing here changes the game.
//
// Called by horror.ts: init once, round at every round, update every frame of a match. Reads the state, owns only its timers.
// fear() (0 to 1) is also read by audio.ts for the music and by hud.ts for the dark edge.
import { V, clamp, rr } from '../core.ts';
import * as look from './look.ts';
let G,
  t,
  beat,
  wind,
  saw,
  noise,
  stare,
  calm,
  sting,
  step,
  sees = null,
  foot = 0;
const sound = (n, o) => G.audio?.play?.(n, o);
const A = V(),
  B = V();
// what each monster gives itself away with: the sound, how often, how far
const OWN = {
  saw: ['horror_saw', 0.46, 999],
  stalk: ['horror_tick', 1.3, 26],
  howl: ['horror_sniff', 2.2, 24],
  puppet: ['horror_clack', 0.7, 22],
};

// Once, from horror.ts.
export function init(g) {
  G = g;
  round();
}
// At every new round: forget the frights of the last.
export function round() {
  t = 0;
  beat = wind = saw = 0;
  noise = rr(7, 12);
  stare = rr(9, 16);
  calm = 0;
  sting = -1;
  step = 0;
  sees = new Map();
}
// 0: far away, 1: right behind me
export const fear = () =>
  G.horror?.on && G.horror.role(G.me) == 'runner' && G.horror.s.phase == 'hunt'
    ? Math.max(G.horror.s.panic ? 0.65 : 0, clamp(1 - (G.horror.s.close - 3) / 24, 0, 1))
    : 0;

// Every frame of a match: sounds and little frights for me alone.
export function update(raw) {
  const D = G.horror.s,
    me = G.self(),
    m = G.players.get(D.monster);
  if (!me || D.phase == 'wait') {
    return;
  }
  t += raw;
  const r = G.horror.role(G.me),
    k = fear();
  if ((wind -= raw) < 0) {
    wind = rr(4, 6);
    sound('horror_wind', { own: true, vol: sting >= 0 ? 0.1 : rr(0.6, 1) });
  }
  // heavy feet and a saw that never quite stops, for everybody but the one who has them
  if (m?.alive && m !== me && D.phase != 'end') {
    const v = Math.hypot(m.v.x, m.v.z);
    if (m.ground && (foot += v * raw) > 3.3) {
      foot = 0;
      sound('horror_step', { p: m.p });
    }
    if ((saw -= raw) < 0 && !m.firing) {
      const [name, every, far] = OWN[D.kind] || OWN.saw;
      saw = every * rr(0.9, 1.15);
      // from further than sounds reach the saw is still there, thin, from the right side. The others are only heard close by
      const d = A.subVectors(m.p, G.cam.position).length();
      if (d < far) {
        sound(name, {
          p: d > 20 ? B.copy(G.cam.position).addScaledVector(A, 20 / d) : m.p,
          vol: clamp(1.15 - d / 70, 0.22, 1),
        });
      }
    }
  }
  if (r == 'runner' && D.phase == 'hunt') {
    if (k > 0.12 && (beat -= raw) < 0) {
      beat = 1.15 - k * 0.72;
      sound('horror_beat', { own: true, vol: 0.25 + k * 0.75, pitch: 1 + k * 0.2 });
    }
    if (k > 0.55 || (D.burst[G.me] || 0) > G.time) {
      sound('horror_breath', { own: true, vol: 0.3 + k * 0.5 });
    }
    hunted(raw, me, m);
    frights(me);
    if ((stare -= raw) < 0) {
      stare = rr(13, 26);
      eyes(me);
    }
  }
  if ((noise -= raw) < 0) {
    noise = rr(8, 17);
    const a = rr(0, 6.3),
      d = rr(11, 19);
    sound(Math.random() < 0.4 ? 'crow' : 'creak', {
      p: B.set(me.p.x + Math.sin(a) * d, me.p.y + rr(2, 6), me.p.z + Math.cos(a) * d),
    });
  }
}
// It looks at me and nothing is in between: everything goes quiet, and then the strings
function hunted(raw, me, m) {
  if (sting >= 0) {
    if ((sting -= raw) < 0) {
      sound('horror_sting', { own: true });
      G.fx?.shake?.(0.12);
    }
    return;
  }
  if (!m?.alive || (step -= raw) > 0) {
    return;
  }
  step = 0.2;
  const d = A.subVectors(me.p, m.p).length(),
    on = d < 19 && !hidden() && A.x * -Math.sin(m.yaw) + A.z * -Math.cos(m.yaw) > d * 0.4 && open(m, me);
  if (!on) {
    return;
  }
  if (t - calm > 14) {
    sting = d < 8 ? 0.25 : 0.75;
    sound('horror_hush', { own: true });
  }
  calm = t;
}
const hidden = () => G.horror.s.hid[G.me];
function open(a, b) {
  const o = V(a.p.x, a.p.y + a.eye, a.p.z),
    d = V(b.p.x, b.p.y + 1.8, b.p.z).sub(o),
    l = d.length();
  return !G.world.ray(o, d.multiplyScalar(1 / l), l - 0.6);
}
function eyes(me) {
  const far = Math.min(15, G.scene.fog.far * 0.85);
  for (let i = 0; i < 8; i++) {
    const a = me.yaw + rr(0.25, 0.75) * (i % 2 ? 1 : -1),
      x = me.p.x - Math.sin(a) * far,
      z = me.p.z - Math.cos(a) * far,
      y = G.world.ground(x, z, me.p.y + 4) + rr(1.1, 2.6);
    const p = V(x, y, z),
      o = G.cam.position,
      d = V().subVectors(p, o),
      l = d.length();
    if (!(Math.abs(y - me.p.y) < 7) || G.world.solid(x, y, z) || G.world.ray(o, d.multiplyScalar(1 / l), l - 0.3)) {
      continue;
    }
    look.stare(p, rr(2.5, 5));
    sound('horror_whisper', { p, vol: 0.6 });
    return;
  }
}
// places the map has chosen: an owl, a branch, bats, a voice
function frights(me) {
  for (const f of G.world.map?.frights || []) {
    if (t < (sees.get(f) || 0) || f.p.distanceTo(me.p) > f.r) {
      continue;
    }
    sees.set(f, t + 25);
    sound('horror_' + f.k, { p: f.p });
    f.go?.();
  }
}
