// Warnings and effects of the special moves, and when they are heard. Read from z.sk and z.sp, so it is the same on
// every screen. The zombies, what they carry and the puddles are drawn by look.js and look2.js.
// Warnings, effects and sounds of the moves in moves.ts, on every page. Reads z.sk and z.sp only and changes nothing
// of the game. Called through moves.ts: init, update, clear, landed.
import { V, rr, pick } from '../core.ts';
import { front, ASLEEP, RUMBLING } from './moves.ts';

const GOO = ['#8dff3c', '#c9ff5a', '#52c41a'],
  PULL = ['#ff5a7a', '#c79bff'];
const A = V(),
  B = V();
const O = { p: V(), v: V(), s: 0.2, life: 0.6, c: '#fff', c2: undefined, g: 0, drag: 0, grow: 0, op: 1, fl: undefined };
const seen = new WeakSet();
let G,
  views = new WeakMap(),
  since = 0,
  t = 0;
const play = (name, o) => G.audio?.play?.(name, o);

function bit(kind, x, y, z, vx, vy, vz, s, life, c, op = 1) {
  O.p.set(x, y, z);
  O.v.set(vx, vy, vz);
  O.s = s;
  O.life = life;
  O.c = c;
  O.c2 = c;
  O.op = op;
  O.drag = kind == 'puff' ? 2.5 : 0;
  O.grow = kind == 'puff' ? 0.15 : 0;
  O.fl = kind == 'puff' ? undefined : y - 0.2;
  G.fx?.[kind]?.(O);
}
const ring = (p, r, d, c) => G.fx?.ring?.(B.set(p.x, p.y + 0.12, p.z), r, d, c);

// one move has started, gone on or ended
function watch(z, tick) {
  let v = views.get(z);
  if (!v) {
    views.set(z, (v = { sk: null, sp: 0, next: 0 }));
  }
  const p = z.p;
  if (z.sk != v.sk) {
    // somebody who has only just come does not hear what began long ago
    const fresh = z.sp < 0.4;
    if (v.sk == 'under' && z.alive) {
      ring(p, 3.5, 0.35, '#cbb89a');
      play('zombie_stomp', { p, pitch: 1.5, vol: 0.7 });
    }
    if (z.sk == 'throw' && fresh) {
      play('zombie_throw', { p });
    } else if (z.sk == 'pull' && fresh) {
      play('zombie_magnet', { p });
    } else if (z.sk == 'zap' && fresh) {
      play('zombie_zap', { p });
    } else if (z.sk == 'fade' && fresh) {
      play('zombie_ghost', { p });
    } else if (z.sk == 'under' && fresh) {
      play('zombie_dig', { p, vol: 0.6, pitch: 1.3 });
    } else if (z.sk == 'charge' && fresh) {
      play('zombie_chief', { p, pitch: 1.35 });
    } else if (z.sk == 'wail' && fresh) {
      play('zombie_ghost', { p, pitch: 0.6 });
    } else if (z.sk == 'heave' && fresh) {
      play('zombie_throw', { p, pitch: 0.6 });
    } else if (z.sk == 'ooze') {
      play('zombie_ooze', { p });
      ring(p, 1.75, 0.7, '#c9ff5a');
    }
    v.sk = z.sk;
    v.sp = z.sk == 'doze' ? ASLEEP : 0;
    v.next = 0;
  }
  if (z.sk == 'doze' && z.sp > ASLEEP && v.sp <= ASLEEP) {
    play('zombie_snort', { p });
  }
  if (z.sk == 'under' && z.sp >= RUMBLING && v.sp < RUMBLING) {
    play('zombie_dig', { p });
    ring(p, 2.2, 0.8, '#ffcb1f');
  }
  v.sp = z.sp;
  if (!tick || !z.alive) {
    return;
  }
  // it paws the ground, then tears up the street as it comes
  if (z.sk == 'charge') {
    for (let i = z.sp < 0.35 ? 1 : 3; i--;) {
      bit(
        'puff',
        p.x + rr(-1.2, 1.2),
        p.y + 0.25,
        p.z + rr(-1.2, 1.2),
        rr(-2, 2),
        rr(1, 3),
        rr(-2, 2),
        rr(0.4, 0.9),
        0.6,
        '#cbb89a',
        0.8,
      );
    }
  }
  if (z.sk == 'under' && z.sp >= RUMBLING && z.sp < 0.8) {
    G.fx?.shake?.(Math.max(0, 0.12 - p.distanceTo(G.cam.position) / 150));
  }
  // rings that show a move is coming, and how far it reaches
  else if ((z.sk == 'zap' || z.sk == 'pull') && G.time > v.next) {
    v.next = G.time + 0.3;
    ring(p, z.sk == 'zap' ? 5 : 2, 0.3, z.sk == 'zap' ? '#4be1ff' : PULL[0]);
  }
}
// where a case will come down
function cases(s, tick) {
  for (const q of s.shots) {
    if (q.k != 'case') {
      continue;
    }
    if (!seen.has(q)) {
      seen.add(q);
      ring(q.to, 1.9, q.t, '#ff5a3c');
    }
    if (tick) {
      bit('puff', q.p.x, q.p.y, q.p.z, 0, 0, 0, 0.25, 0.3, '#e8dcc8', 0.4);
    }
  }
}
/** A thrown case hits the ground. */
export function landed(q) {
  play('zombie_stomp', { p: q.to, pitch: 2, vol: 0.6 });
}
// smoke that runs along the pull, from the player to the magnet
function tugs(s) {
  for (const q of s.pulls || []) {
    const z = G.zombies.get(q.id),
      p = G.players.get(q.to);
    if (!z || !p) {
      continue;
    }
    const k = (t * 2.5) % 1;
    for (let i = 0; i < 3; i++) {
      A.copy(p.p)
        .setY(p.p.y + 1.4)
        .lerp(B.copy(z.p).setY(z.p.y + 1.8 * z.scale), (k + i / 3) % 1);
      bit('puff', A.x, A.y, A.z, 0, 0, 0, 0.25, 0.25, PULL[i % 2], 0.5);
    }
  }
}
// a thin green steam off the puddles
function steam(s) {
  for (const q of s.puddles || []) {
    if (Math.random() > 0.35) {
      continue;
    }
    const a = rr(0, 6.3),
      r = Math.sqrt(Math.random()) * 1.5;
    bit(
      'puff',
      q.p.x + Math.cos(a) * r,
      q.p.y + 0.25,
      q.p.z + Math.sin(a) * r,
      0,
      rr(0.3, 0.8),
      0,
      rr(0.3, 0.55),
      0.7,
      pick(GOO),
      0.35,
    );
  }
}
function events() {
  G.on('zzap', (d) => {
    const p = A.fromArray(d.p);
    ring(p, 5, 0.25, '#fff3a0');
    for (const id of d.ids) {
      const q = G.players.get(id);
      if (!q) {
        continue;
      }
      G.fx?.tracer?.(V(p.x, p.y + 2, p.z), V(q.p.x, q.p.y + 1.4, q.p.z), '#8feaff', 1);
      bit('puff', q.p.x, q.p.y + 1.5, q.p.z, 0, 1, 0, 0.6, 0.5, '#4be1ff', 0.45);
    }
  });
  // a hit on the plate rings
  G.on('zhurt', (d) => {
    const z = G.zombies.get(d.id),
      by = z?.k == 'tin' && G.players.get(d.by);
    if (!by || !front(z, by.p.x - z.p.x, by.p.z - z.p.z)) {
      return;
    }
    play('zombie_tin', { p: z.p });
    for (let i = 0; i < 3; i++) {
      bit(
        'spark',
        z.p.x - Math.sin(z.yaw) * 0.7,
        z.p.y + 1.7 * z.scale,
        z.p.z - Math.cos(z.yaw) * 0.7,
        rr(-8, 8),
        rr(-2, 8),
        rr(-8, 8),
        rr(0.3, 0.6),
        0.2,
        '#fff3a0',
      );
    }
  });
}

/** Once at start: takes G and listens to its messages. */
export function init(g) {
  G = g;
  events();
}
/** Between runs: forgets everything of the last one. */
export function clear() {
  views = new WeakMap();
}
/** Every frame: warnings, effects and sounds of the moves. */
export function update() {
  if (!G.zombies?.on) {
    return;
  }
  const raw = G.raw || 0;
  t += raw;
  const tick = (since += raw) > 0.07;
  if (tick) {
    since = 0;
  }
  for (const z of G.zombies.list) {
    watch(z, tick);
  }
  const s = G.zombies.s;
  cases(s, tick);
  if (tick) {
    tugs(s);
    steam(s);
  }
}
