// The four monsters of Horror: who they are, and what three of them do besides biting. The Sawman lunges (src/horror.ts), the
// Stalker steps through the dark, the Howler screams, the Puppeteer strings traps and sends a puppet. Their heads: beast.js
//
// The table MONSTERS is read by nearly every file of the mode. use() runs on every screen when a huse arrives (deeds.ts),
// update() every frame (the host decides, rules = true), draw() shows strings and the puppet.
// Careful: tools[1] is the main power of a kind: controls.ts presses it and the HUD shows it.
import * as THREE from 'three';
import { V, clamp } from '../core.ts';
import { thing } from '../world/build.ts';
import * as noise from './noise.ts';

// pace: how much faster than a runner. hear: how far noise reaches it. reach: its hands, the Sawman has the saw instead
// thin, tall: how the body is pulled. tools: its two tiles, [key, name]
export const MONSTERS = {
  saw: {
    name: 'Sawman',
    say: 'Chainsaw and a lunge',
    pace: 1.22,
    hear: 32,
    reach: 0,
    thin: 1,
    tall: 1,
    fur: '#120a22',
    tools: [
      ['saw', 'Saw'],
      ['lunge', 'Lunge'],
    ],
  },
  stalk: {
    name: 'Stalker',
    say: 'Steps unseen. Slow while watched',
    pace: 1.28,
    hear: 28,
    reach: 3.7,
    thin: 0.66,
    tall: 1.16,
    fur: '#1a1d24',
    tools: [
      ['claw', 'Claw'],
      ['step', 'Step'],
    ],
  },
  howl: {
    name: 'Howler',
    say: 'Blind, hears far, screams',
    pace: 1.22,
    hear: 75,
    reach: 3.6,
    thin: 1.12,
    tall: 0.96,
    fur: '#2a120e',
    tools: [
      ['claw', 'Bite'],
      ['scream', 'Scream'],
    ],
  },
  puppet: {
    name: 'Puppeteer',
    say: 'String traps and a puppet',
    pace: 1.2,
    hear: 30,
    reach: 3.4,
    thin: 0.88,
    tall: 1.06,
    fur: '#2a0a26',
    tools: [
      ['string', 'String'],
      ['puppet', 'Puppet'],
    ],
  },
};
// The kinds in the order of the keys 1 to 4. The index is sent: add at the end.
export const KINDS = Object.keys(MONSTERS);
const STEP = 30,
  SCREAM = 18,
  DAZE = 4,
  STRINGS = 6,
  HALF = 1.8,
  WALK = 7.5,
  LIFE = 6;

let G,
  root,
  strings,
  doll = null,
  dim,
  thread;
const flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const sound = (n, o) => G.audio?.play?.('horror_' + n, o);
const A = V(),
  B = V();
function clear(a, b) {
  const d = B.subVectors(b, a),
    l = d.length();
  return l < 1 || !G.world.ray(a, d.multiplyScalar(1 / l), l - 0.5);
}
const eye = (p) => V(p.p.x, p.p.y + p.eye, p.p.z);

// does a runner look right at it: then the Stalker is slow
export function watched(D, m) {
  for (const q of G.horror.runners()) {
    if (!q.alive || D.in[q.id] != null) {
      continue;
    }
    const x = m.p.x - q.p.x,
      z = m.p.z - q.p.z,
      d = Math.hypot(x, z);
    if (d > 20 || x * -Math.sin(q.yaw) + z * -Math.cos(q.yaw) < d * 0.8) {
      continue;
    }
    if (clear(eye(q), V(m.p.x, m.p.y + 2, m.p.z))) {
      return true;
    }
  }
  return false;
}
// where the Stalker steps to: a place nobody can see, as near to where it wants to be as there is
export function aimStep(D, p, aim, front?) {
  const W = G.world,
    who = G.horror.runners().filter((q) => q.alive);
  let best = null,
    top = 1e9;
  for (const l of [W.spawns || [], D.jobs, D.hides, D.items]) {
    for (const q of l) {
      const s = q.p || q,
        d = flat(s, p.p),
        score = flat(s, aim);
      // a person goes where they look, never behind their back
      if (front && (s.x - p.p.x) * -Math.sin(p.yaw) + (s.z - p.p.z) * -Math.cos(p.yaw) < 0) {
        continue;
      }
      if (d < 6 || d > STEP - 2 || score >= top || who.some((r) => flat(r.p, s) < 6)) {
        continue;
      }
      const at = V(s.x, W.ground(s.x, s.z, s.y + 1), s.z);
      if (
        !isFinite(at.y) ||
        !W.free(at) ||
        who.some((r) => flat(r.p, at) < 24 && clear(eye(r), V(at.x, at.y + 2, at.z)))
      ) {
        continue;
      }
      best = at;
      top = score;
    }
  }
  return best;
}

// what an ability does, on every page. d: the huse that said it
export function use(D, p, d) {
  const at = V(...d.p),
    t = G.time,
    own = p.id === G.me;
  if (d.k == 'step') {
    if (!d.q) {
      return;
    }
    const to = V(...d.q);
    if (flat(at, to) > STEP) {
      return;
    }
    smoke(p.p);
    sound('blink', own ? { own: true } : { p: at });
    // it is not walking, the net must not take it for cheating
    if (p.net) {
      p.net.buf.length = 0;
      if (p.net.track) {
        p.net.track.ok = null;
      }
    }
    if (own) {
      G.player.teleport(to, p.yaw);
    } else {
      p.p.copy(to);
      p.v.set(0, 0, 0);
    }
    smoke(to);
    sound('tick', own ? { own: true } : { p: to });
  } else if (d.k == 'scream') {
    sound('scream', own ? { own: true } : { p: at, vol: 1 });
    G.fx?.ring?.(V(at.x, at.y + 1.6, at.z), SCREAM, 0.6, '#ff8a5a', 0);
    for (const q of G.horror.runners()) {
      if (!q.alive || flat(q.p, at) > SCREAM) {
        continue;
      }
      // the light drops out of the hand, and stays down for a while
      D.off[q.id] = true;
      D.dazed[q.id] = D.seen[q.id] = t + DAZE;
      if (q.id === G.me) {
        G.fx?.shake?.(0.5);
        sound('breath', { own: true });
      }
    }
  } else if (d.k == 'string') {
    const dir = d.d || [0, 0, -1];
    at.y = G.world.ground(at.x, at.z, at.y + 1);
    if (!isFinite(at.y)) {
      return;
    }
    D.strings.push({ p: at, yaw: Math.atan2(-dir[0], -dir[2]), n: (D.sn = (D.sn + 1) % 64) });
    if (D.strings.length > STRINGS) {
      D.strings.shift();
    }
    sound('twang', own ? { own: true, vol: 0.5 } : { p: at, vol: 0.25 });
  } else if (d.k == 'puppet') {
    const dir = V(d.d?.[0] || 0, 0, d.d?.[2] || 0);
    if (!dir.lengthSq()) {
      return;
    }
    D.puppet = { p: at, d: dir.normalize(), t, got: {}, say: t };
    smoke(at);
    sound('giggle', own ? { own: true } : { p: at });
  }
}
function smoke(p) {
  for (let i = 0; i < 9; i++) {
    G.fx?.puff?.({
      p: V(p.x, p.y + 0.4 + i * 0.25, p.z),
      v: V(Math.sin(i * 2.4) * 2, 0.6, Math.cos(i * 2.4) * 2),
      drag: 3,
      s: 0.45,
      grow: 0.3,
      c: '#241c3a',
      c2: '#07040f',
      op: 0.7,
      life: 0.8,
    });
  }
}
// the puppet walks and the strings wait. The host says who got caught
export function update(D, dt, rules) {
  const t = G.time,
    q = D.puppet;
  if (q) {
    if (t - q.t > LIFE || D.phase != 'hunt') {
      smoke(q.p);
      D.puppet = null;
    } else {
      const h = G.world.ray(A.set(q.p.x, q.p.y + 0.7, q.p.z), q.d, 0.8);
      if (!h) {
        q.p.addScaledVector(q.d, WALK * Math.min(dt, 0.05));
      }
      const y = G.world.ground(q.p.x, q.p.z, q.p.y + 1.4);
      if (isFinite(y)) {
        q.p.y += (y - q.p.y) * Math.min(1, dt * 10);
      }
      if (t > q.say) {
        q.say = t + 1.1;
        sound('clack', { p: q.p });
      }
    }
  }
  if (D.phase != 'hunt') {
    return;
  }
  for (const p of G.horror.runners()) {
    if (!p.alive || D.in[p.id] != null) {
      continue;
    }
    if (D.puppet) {
      const d = flat(p.p, D.puppet.p);
      if (d < 7 && Math.abs(p.p.y - D.puppet.p.y) < 4) {
        D.seen[p.id] = Math.max(D.seen[p.id] || 0, t + 2);
      }
      if (rules && d < 1.3 && Math.abs(p.p.y - D.puppet.p.y) < 2 && !D.puppet.got[p.id]) {
        D.puppet.got[p.id] = true;
        G.send('hdo', { k: 'snag', id: p.id });
      }
    }
    if (rules) {
      for (const s of D.strings) {
        const x = p.p.x - s.p.x,
          z = p.p.z - s.p.z,
          ax = Math.cos(s.yaw),
          az = -Math.sin(s.yaw),
          u = clamp(x * ax + z * az, -HALF, HALF);
        if (Math.abs(p.p.y - s.p.y) < 0.9 && Math.hypot(x - ax * u, z - az * u) < 0.6) {
          G.send('hdo', { k: 'snag', id: p.id, i: s.n });
          break;
        }
      }
    }
  }
}
// somebody touched a string or the puppet
export function snag(D, p, n) {
  const i = n == null ? -1 : D.strings.findIndex((s) => s.n === n);
  if (i >= 0) {
    D.strings.splice(i, 1);
  }
  D.seen[p.id] = G.time + 6;
  D.slow[p.id] = G.time + 1.6;
  noise.add(p.p, 2, p.id);
  sound('twang', p.id === G.me ? { own: true } : { p: p.p });
  // the threads snap round whoever it was
  G.fx?.ring?.(V(p.p.x, p.p.y + 0.9, p.p.z), 1.6, 0.35, '#ff7ad0');
  for (let i = 0; i < 10; i++) {
    G.fx?.spark?.({
      p: V(p.p.x, p.p.y + 0.3 + i * 0.22, p.p.z),
      v: V(Math.sin(i * 2.4) * 6, 2, Math.cos(i * 2.4) * 6),
      g: 10,
      s: 0.8,
      line: 1.4,
      c: i % 2 ? '#ff7ad0' : '#ffffff',
      life: 0.35,
    });
  }
  if (D.monster === G.me) {
    sound('giggle', { own: true, vol: 0.6 });
  }
}

// Once, from horror.ts.
export function init(g) {
  G = g;
  root = new THREE.Group();
  root.visible = false;
  G.scene.add(root);
  const add = (o) => new THREE.MeshBasicMaterial({ transparent: true, opacity: o, depthWrite: false, fog: false });
  thread = add(0.9);
  thread.color.set('#ff7ad0');
  dim = add(0.28);
  dim.color.set('#b9c8ff');
  const line = new THREE.BoxGeometry(HALF * 2, 0.025, 0.025);
  strings = Array.from({ length: STRINGS }, () => {
    const o = new THREE.Group(),
      s = new THREE.Mesh(line, dim);
    s.position.y = 0.36;
    // a crooked stake at each end, and cans and a little bell that hang from the wire
    for (const x of [-HALF, HALF]) {
      const q = thing('horror_trap_stake', '', false);
      q.position.x = x;
      q.rotation.y = x > 0 ? Math.PI : 0;
      o.add(q);
    }
    s.add(thing('horror_trap_cans', '', false));
    o.add(s);
    (o as THREE.Group & { line?: THREE.Object3D }).line = s;
    o.visible = false;
    root.add(o);
    return o;
  });
}
// Every frame: strings and puppet.
export function draw(D) {
  root.visible = true;
  const mine = D.monster === G.me;
  strings.forEach((o, i) => {
    const s = D.strings[i];
    o.visible = !!s;
    if (!s) {
      return;
    }
    o.position.copy(s.p);
    o.rotation.y = s.yaw;
    o.line.material = mine ? thread : dim;
    o.line.position.y = 0.36 + Math.sin(G.time * 6 + i) * 0.015;
  });
  const q = D.puppet;
  if (q && !doll && G.assets?.has('beast_puppet')) {
    doll = G.assets.mesh('beast_puppet');
    root.add(doll);
  } else if (q && !doll) {
    G.assets?.want?.('beast_puppet');
  }
  if (!doll) {
    return;
  }
  doll.visible = !!q;
  if (!q) {
    return;
  }
  const k = Math.floor(G.time * 10);
  doll.position.set(q.p.x, q.p.y + Math.abs(Math.sin(k * 0.9)) * 0.18, q.p.z);
  doll.rotation.set(0, Math.atan2(q.d.x, q.d.z) + Math.sin(k * 1.7) * 0.25, Math.sin(k * 0.9) * 0.16);
}
// Nothing of the mode is shown.
export function hide() {
  if (root) {
    root.visible = false;
  }
}
