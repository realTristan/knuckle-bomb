// What stands in the hideout and what it does: the pieces, their little movements, what happens when you press or
// shoot one, the slide, the shooting corner and the button that opens the decorator.
import * as THREE from 'three';
import { G, V } from '../core.ts';
import { FACES, FLOORS, RANGE, SLIDE } from '../maps/den.ts';
import { ITEMS } from './items.ts';
import { make, free, screens, tend } from './models.ts';
import * as edit from './tray.ts';

const TAU = Math.PI * 2,
  REST = { play: 'rest' },
  DANCE = { play: 'dance', dance: 'groove', beat: 0 };
// the word beside E. Everything in the room does something, pressed or shot
const SAY = {
  lamp: 'Light',
  lava: 'Light',
  tv: 'Channel',
  arcade: 'Play',
  aquarium: 'Feed',
  jukebox: 'Play',
  fridge: 'Open',
  drums: 'Drum',
  guitar: 'Strum',
  chest: 'Open',
  bag: 'Punch',
  bath: 'Squeak',
  disco: 'Spin',
  mount: 'Spin',
  stand: 'Dance',
  sofa: 'Bounce',
  armchair: 'Bounce',
  beanbag: 'Bounce',
  bed: 'Bounce',
  hammock: 'Bounce',
  throne: 'Bounce',
  table: 'Bang',
  stool: 'Kick',
  shelf: 'Shake',
  palm: 'Shake',
  cactus: 'Poke',
  flowers: 'Sniff',
  bonsai: 'Trim',
  globe: 'Spin',
  fire: 'Stoke',
  rug: 'Stomp',
  striperug: 'Stomp',
  bananarug: 'Slip',
  lantern: 'Swing',
  neon: 'Zap',
  clock: 'Ring',
  flags: 'Wave',
  mirror: 'Pose',
  poster: 'Poke',
  medal: 'Polish',
  badge: 'Polish',
  cup: 'Cheer',
  goldnana: 'Rub',
  fountain: 'Splash',
};
// jumping onto these throws you back up
const SOFT = { sofa: 11, armchair: 11, beanbag: 13, bed: 13, hammock: 15, throne: 11 };
// these squash when used, the others have a movement of their own
const OWN = new Set(['lamp', 'lava', 'tv', 'aquarium', 'fridge', 'drums', 'guitar', 'bag', 'disco', 'mount', 'chest']);
const BOOKS = ['#ee2f78', '#4be1ff', '#ffcb1f', '#35c46a', '#7c3df0'],
  LEAVES = ['#35a862', '#57c872', '#2b8a52'],
  PETALS = ['#ff9ccb', '#ffcb1f', '#fff6e6'];
export const group = new THREE.Group();
export let objs = [];
let map = null,
  held = '',
  hud = null,
  decorate = null,
  code = null,
  hint = null,
  slid = false;

export const at = (o, p) => {
  o.position.set(p[1] / 2, p[3] / 2, p[2] / 2);
  o.rotation.y = (p[4] * Math.PI) / 4;
};
export const levelOf = (p) => (p[3] >= 10 ? 1 : 0);

export function init() {
  G.scene.add(group);
  edit.init();
  hud = document.createElement('div');
  hud.id = 'dn-hud';
  hud.hidden = true;
  hud.innerHTML =
    '<button class="btn yel" data-snd="open"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 10V8a3 3 0 0 1 6 0v3h6V8a3 3 0 0 1 6 0v2a2 2 0 0 0-2 2v5H5v-5a2 2 0 0 0-2-2zM6 17v3M18 17v3" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg><span>Decorate</span><kbd>B</kbd></button><div class="dn-code" hidden><span>Room code</span><b></b></div>';
  document.body.append(hud);
  decorate = hud.querySelector('button');
  decorate.onclick = () => edit.open();
  code = hud.querySelector('.dn-code');
  addEventListener('keydown', (e) => {
    if (
      e.code != 'KeyB' ||
      e.repeat ||
      e.ctrlKey ||
      e.metaKey ||
      e.altKey ||
      G.mode != 'den' ||
      (e.target as Element).matches?.('input')
    ) {
      return;
    }
    if (G.screen == 'den') {
      G.setScreen(null);
    } else if (G.canPlay() && G.den.mine) {
      edit.open();
    }
  });
  G.on('noswap', () => {
    gunAsked = G.mode == 'den';
  });
  G.on('shot', shot);
  // Y on a gamepad
  G.on('padkey', ({ i }) => {
    if (i == 3 && G.mode == 'den' && !G.screen && G.den.mine) {
      edit.open();
    }
  });
  G.on('slap', (d) => {
    if (G.den.on && Array.isArray(d.p)) {
      objs.forEach((o, i) => {
        if (Math.hypot(o.position.x - d.p[0], o.position.z - d.p[2]) < 1.9 && Math.abs(o.position.y - d.p[1]) < 3) {
          use(i);
        }
      });
    }
  });
  G.on('screen', ({ s }) => {
    if (s != 'den') {
      edit.closed();
    }
  });
}

// a piece of the layout becomes a thing in the room. One that did not change stays as it is
function born(p) {
  const o = make(p[0], p[5], p[6]),
    parts = {};
  o.traverse((c) => {
    if (c.name) {
      (parts[c.name] ||= []).push(c);
    }
  });
  Object.assign(o.userData, { key: p.join(), p, k: ITEMS[p[0]].k, parts, on: true, t: -99, hit: {} });
  at(o, p);
  return o;
}
const drop = (o) => {
  group.remove(o);
  free(o);
};

export function rebuild() {
  if (!map) {
    return;
  }
  const lay = G.den.lay,
    had = new Map();
  for (const o of objs) {
    const k = o.userData.key;
    if (had.has(k)) {
      had.get(k).push(o);
    } else {
      had.set(k, [o]);
    }
  }
  objs = lay.p.map((p) => had.get(p.join())?.pop() || born(p));
  for (const l of had.values()) {
    l.forEach(drop);
  }
  for (const o of objs) {
    group.add(o);
  }
  map.paint(lay.w, lay.f);
  solid();
  edit.changed();
}
// furniture is in the way: round posts of the map, one or a few in a row
function solid() {
  map.posts = map.posts.filter((p) => !p.den);
  for (const p of G.den.lay.p) {
    const it = ITEMS[p[0]];
    if (it.at != 'floor') {
      continue;
    }
    const long = Math.max(it.w, it.d),
      short = Math.min(it.w, it.d),
      n = Math.max(1, Math.round(long / short)),
      r = short * 0.45;
    const a = (p[4] * Math.PI) / 4 + (it.w >= it.d ? 0 : Math.PI / 2),
      dx = Math.cos(a),
      dz = -Math.sin(a),
      y = p[3] / 2;
    for (let i = 0; i < n; i++) {
      const u = n > 1 ? (i / (n - 1) - 0.5) * (long - short) : 0;
      map.posts.push({ x: p[1] / 2 + dx * u, z: p[2] / 2 + dz * u, r, y, h: y + it.h * 0.85, den: true });
    }
  }
}

export function build() {
  clear();
  map = G.world.map;
  if (map?.id != 'den') {
    map = null;
    return;
  }
  map.posts = map.posts.filter((p) => !p.den);
  held = '';
  slid = false;
  rebuild();
}
export function clear() {
  edit.closed();
  objs.forEach(drop);
  objs = [];
  map = null;
  if (hud) {
    hud.hidden = true;
  }
  if (hint && G.ui?.hint === hint) {
    G.ui.hint = null;
  }
  hint = null;
  document.getElementById('hud')?.classList.remove('dn', 'dn-armed');
}

// ---------- pressing, shooting ----------
const play = (n, o, pitch = 1, vol = 0.8) => G.audio?.play?.(n, { p: o.position, pitch, vol });
const later = (ms, f) =>
  setTimeout(() => {
    if (map) {
      f();
    }
  }, ms);
function tune(o, notes, n, gap) {
  notes.forEach((k, i) => later(i * gap, () => play(n, o, 0.45 * 2 ** (k / 12), 0.7)));
}

// bits flying off a thing
function burst(o, colours, up = 1, n = 14) {
  const p = o.position;
  for (let i = 0; i < n; i++) {
    const a = i * 2.4,
      v = 2 + (i % 4);
    G.fx?.cube?.({
      p: V(p.x, p.y + up, p.z),
      v: V(Math.cos(a) * v, 4 + (i % 5), Math.sin(a) * v),
      s: 0.1 + (i % 3) * 0.04,
      c: colours[i % colours.length],
      life: 0.9,
      g: 18,
      b: 0.4,
      fl: p.y + 0.08,
    });
  }
}
const party = (o, up, n = 30) => G.fx?.confetti?.(V(o.position.x, o.position.y + up, o.position.z), n);
const word = (o, text, up, colour = '#ffcb1f') =>
  G.fx?.pop?.(text, V(o.position.x, o.position.y + up, o.position.z), 24, colour, true);
// by: who pressed it, so only that one is thrown about. Nobody for a shot or a slap
export function use(i, by?) {
  const o = objs[i],
    u = o?.userData;
  if (!u || (G.time - u.t < 0.35 && G.time >= u.t)) {
    return;
  }
  u.t = G.time;
  u.n = (u.n | 0) + 1;
  const me = by === G.me ? G.self() : null,
    h = ITEMS[u.p[0]].h;
  switch (u.k) {
    case 'sofa':
    case 'armchair':
    case 'beanbag':
    case 'bed':
    case 'hammock':
    case 'throne':
      play('jump', o, 0.8);
      burst(o, ['#fff6e6'], h, 10);
      if (me) {
        me.v.y = SOFT[u.k];
      }
      if (u.k == 'throne') {
        play('win', o);
        party(o, h + 1);
        word(o, 'All hail', h + 1);
      }
      break;
    case 'table':
      play('hit', o, 1.4);
      burst(o, ['#fff6e6', '#4be1ff'], h);
      break;
    case 'stool':
      play('hit', o, 1.8);
      party(o, h, 10);
      break;
    case 'shelf':
      play('hit', o, 0.8);
      burst(o, BOOKS, 2, 22);
      break;
    case 'palm':
      play('tap', o, 0.7);
      burst(o, LEAVES, 2.6);
      burst(o, ['#ffcb1f'], 2.6, 3);
      break;
    case 'bonsai':
      play('tap', o, 2);
      burst(o, LEAVES, 1.2, 10);
      break;
    case 'flowers':
      play('tap', o, 2.4);
      burst(o, PETALS, 1.2);
      word(o, 'Ahh', 2, '#ff9ccb');
      break;
    case 'cactus':
      play('yell', o, 1.4);
      word(o, 'Ow!', 2.4, '#ff6a8a');
      if (me) {
        const x = me.p.x - o.position.x,
          z = me.p.z - o.position.z,
          l = Math.hypot(x, z) || 1;
        me.v.x = (x / l) * 12;
        me.v.z = (z / l) * 12;
        me.v.y = 9;
      }
      break;
    case 'globe':
      play('slide', o, 1.6, 0.5);
      break;
    case 'fire':
      play('boom', o, 1.8, 0.35);
      burst(o, ['#ff9a1f', '#ffcb1f', '#ff4d2e'], 0.8, 20);
      break;
    case 'rug':
    case 'striperug':
      play('land', o);
      burst(o, ['#e8dcc8'], 0.1, 12);
      break;
    case 'bananarug':
      play('slide', o, 1.4);
      word(o, 'Whoops!', 1);
      if (me) {
        me.v.x = -Math.sin(me.yaw) * 16;
        me.v.z = -Math.cos(me.yaw) * 16;
        me.v.y = 7;
      }
      break;
    case 'lantern':
      play('tap', o, 1.2);
      break;
    case 'neon':
      play('hit', o, 2.4, 0.5);
      party(o, 0, 12);
      break;
    case 'clock':
      tune(o, [24, 20, 24, 20], 'toast', 180);
      word(o, 'Cuckoo!', 0.8);
      break;
    case 'flags':
      play('whistle', o, 1.3, 0.5);
      party(o, 0);
      break;
    case 'mirror':
      play('bubble', o, 1.5);
      G.fx?.flash?.('#dff6ff', 0.25);
      word(o, 'Looking good', 1);
      break;
    case 'poster':
    case 'medal':
    case 'badge':
      play('coin', o, 1.3);
      party(o, 0, 16);
      break;
    case 'cup':
      play('win', o);
      party(o, h, 60);
      word(o, 'Champion!', h + 0.6);
      break;
    case 'goldnana':
      tune(o, [12, 19, 24, 31], 'toast', 90);
      burst(o, ['#ffcb1f', '#fff3a0'], h, 30);
      break;
    case 'fountain':
      play('splash', o, 1.2);
      burst(o, ['#4be1ff', '#dff6ff'], h, 30);
      break;
    case 'lamp':
    case 'lava':
    case 'disco':
      u.on = !u.on;
      play(u.k == 'disco' ? 'disco' : 'tap', o, u.on ? 1.4 : 0.8);
      if (u.k == 'disco' && u.on) {
        party(o, -1.5, 50);
      }
      break;
    case 'tv':
      screens.tv.color.setHSL((u.n * 0.23) % 1, 0.8, 0.65);
      play('tap', o, 1.8);
      break;
    case 'arcade':
      play('coin', o);
      tune(o, [12, 16, 19, 24, 19, 24], 'toast', 110);
      word(o, `Score ${u.n * 370 + 1200}`, 3.6, '#4be1ff');
      break;
    case 'aquarium':
      play('splash', o, 1.5, 0.5);
      break;
    case 'jukebox':
      tune(
        o,
        [
          [0, 4, 7, 4, 9, 7, 4, 0],
          [0, 0, 7, 7, 9, 9, 7, 5],
          [7, 5, 4, 2, 0, 4, 7, 12],
        ][u.n % 3],
        'toast',
        260,
      );
      break;
    case 'fridge':
    case 'chest':
      u.open = G.time + 2.2;
      play(u.k == 'fridge' ? 'tap' : 'crate', o, 1.2);
      break;
    case 'drums': {
      const hit = (n, s, pitch, t) =>
        later(t, () => {
          u.hit[n] = G.time;
          play(s, o, pitch, 0.55);
        });
      if (u.n % 2) {
        hit('kick', 'boom', 2.2, 0);
        hit('snare', 'tap', 1.6, 170);
        hit('kick', 'boom', 2.2, 340);
        hit('tomL', 'tap', 0.8, 470);
        hit('tomR', 'tap', 0.65, 570);
        hit('crashR', 'splash', 2.4, 700);
      } else {
        hit('floor', 'boom', 1.8, 0);
        hit('snare', 'tap', 1.6, 130);
        hit('snare', 'tap', 1.6, 250);
        hit('crashL', 'splash', 2.6, 400);
        hit('kick', 'boom', 2.2, 400);
      }
      break;
    }
    case 'guitar':
      tune(
        o,
        [
          [0, 4, 7, 12],
          [-3, 0, 4, 9],
          [-5, -1, 2, 7],
        ][u.n % 3],
        'toast',
        70,
      );
      break;
    case 'bag':
      play('hit', o, 0.7);
      word(o, u.n % 5 ? 'Pow!' : 'KAPOW!', 2.6);
      if (!(u.n % 5)) {
        party(o, 2);
      }
      break;
    case 'bath':
      play('whistle', o, 2.1, 0.5);
      play('splash', o, 1.8, 0.35);
      break;
    case 'mount':
      play('tap', o, 0.7);
      break;
    case 'stand':
      u.dance = !u.dance;
      play('tap', o, 1.5);
      break;
  }
}
// a ray against a ball: how far along, or -1
const ro = V(),
  rd = V(),
  to = V();
function along(x, y, z, r) {
  to.set(x, y, z).sub(ro);
  const t = to.dot(rd);
  return t > 0 && to.lengthSq() - t * t < r * r ? t : -1;
}
// everybody sees the same shot, so everybody's room does the same
function shot(d) {
  if (!map || !G.den.on || !Array.isArray(d.o) || !Array.isArray(d.d)) {
    return;
  }
  ro.fromArray(d.o);
  rd.fromArray(d.d).normalize();
  for (const t of map.targets) {
    if (along(t.x, t.y, t.z, t.r) < 0 || G.time <= t.down) {
      continue;
    }
    t.down = G.time + 2.2;
    const p = V(t.x, t.y, t.z);
    G.audio?.play?.('hit', { p, pitch: 1.3 });
    G.fx?.confetti?.(p, 14);
    // all three lie flat at once
    if (map.targets.every((q) => G.time < q.down)) {
      G.audio?.play?.('win', { p });
      G.fx?.confetti?.(p, 70);
      G.fx?.pop?.('All three!', p, 30, '#ffcb1f', true);
    }
  }
  let best = -1,
    near = 40;
  objs.forEach((o, i) => {
    const it = ITEMS[o.userData.p[0]],
      p = o.position;
    const drop = it.at == 'hang' ? -it.h * 0.7 : 0;
    const t = along(
      p.x,
      p.y + (it.at == 'floor' ? it.h / 2 : drop),
      p.z,
      it.at == 'rug' ? it.w * 0.3 : Math.min(it.w, it.h) * 0.45,
    );
    if (t >= 0 && t < near) {
      near = t;
      best = i;
    }
  });
  if (best >= 0) {
    use(best);
  }
}

// ---------- every frame ----------
function move(o, dt) {
  const u = o.userData,
    P = u.parts,
    t = G.time,
    age = t - u.t,
    part = (n) => P[n]?.[0];
  if (!OWN.has(u.k)) {
    // squash and stretch, and back to rest
    const b = age >= 0 && age < 0.6 ? Math.sin(age * 22) * 0.16 * (1 - age / 0.6) : 0;
    o.scale.set(1 - b * 0.5, 1 + b, 1 - b * 0.5);
  }
  switch (u.k) {
    case 'lamp':
      part('glow').visible = part('halo').visible = u.on;
      break;
    case 'lava':
      part('glow').visible = u.on;
      for (let i = 0; i < 3; i++) {
        const q = part('blob' + i);
        q.visible = u.on;
        q.position.y = 0.72 + (Math.sin(t * (0.5 + i * 0.17) + i * 2) + 1) * 0.42;
      }
      break;
    case 'palm':
    case 'flowers':
    case 'lantern':
      part('sway').rotation.z = Math.sin(t * 1.3 + o.position.x) * 0.05;
      break;
    case 'hammock':
      part('swing').rotation.x = Math.sin(t * 1.5) * 0.09;
      break;
    case 'tv':
      part('show').position.x = Math.sin(t * 0.9) * 0.55;
      break;
    case 'arcade': {
      const q = part('hero'),
        f = part('foe');
      q.position.x = Math.sin(t * (age < 2 ? 7 : 2)) * 0.33;
      f.position.set(Math.sin(t * 0.7) * 0.36, 2.58 - ((t * 0.6) % 1) * 0.45, 0.17);
      break;
    }
    case 'aquarium':
      for (let i = 0; i < 4; i++) {
        const q = part('fish' + i),
          s = 0.45 + i * 0.13 + (age < 3 ? 1.6 : 0),
          a = t * s + i * 2;
        q.position.x = Math.sin(a) * 0.92;
        q.position.y = age < 3 ? 1.85 + Math.sin(a * 2) * 0.1 : 1.28 + i * 0.2 + Math.sin(t + i) * 0.06;
        q.rotation.y = Math.cos(a) > 0 ? 0 : Math.PI;
      }
      break;
    case 'jukebox':
      part('disc').rotation.z -= dt * (age < 2.5 ? 9 : 0.8);
      break;
    case 'fridge': {
      const q = part('door');
      q.rotation.y += ((t < u.open ? -1.9 : 0) - q.rotation.y) * Math.min(1, dt * 8);
      break;
    }
    case 'chest': {
      const q = part('lid');
      q.rotation.x += ((t < u.open ? -1.8 : 0) - q.rotation.x) * Math.min(1, dt * 8);
      break;
    }
    case 'drums':
      for (const n in u.hit) {
        const q = part(n),
          a = t - u.hit[n];
        if (a < 0.8) {
          q.rotation.z = n.startsWith('crash') ? Math.sin(a * 26) * 0.3 * (1 - a / 0.8) : 0;
          q.scale.setScalar(1 + Math.max(0, 0.16 - a) * 1.4);
        } else {
          q.rotation.z = 0;
          q.scale.setScalar(1);
          delete u.hit[n];
        }
      }
      break;
    case 'guitar':
      o.rotation.z = age < 1 ? Math.sin(age * 40) * 0.04 * (1 - age) : 0;
      break;
    case 'globe':
      part('spin').rotation.y += dt * (age < 3 ? 0.35 + (3 - age) * 7 : 0.35);
      break;
    case 'bag':
      part('swing').rotation.x = age < 2.5 ? -Math.sin(age * 5) * 0.5 * (1 - age / 2.5) : 0;
      break;
    case 'bath': {
      const q = part('duck');
      q.position.y = 1.02 + Math.sin(t * 2.2) * 0.03 + (age < 0.5 ? Math.sin(age * TAU) * 0.3 : 0);
      q.rotation.y = Math.sin(t * 0.5) * 0.7;
      break;
    }
    case 'fire': {
      const up = age < 2 ? 1 - age / 2 : 0;
      P.tongue.forEach((q, i) => {
        q.scale.set(
          1 + Math.sin(t * 7 + i * 2) * 0.08,
          (1 + Math.sin(t * (8 + (i % 3) * 3) + i * 2.4) * 0.2 + Math.sin(t * 17 + i) * 0.08) * (1 + up),
          1,
        );
        q.rotation.set(Math.sin(t * 4.3 + i * 2.9) * 0.1, 0, Math.sin(t * 5 + i * 1.7) * 0.12);
      });
      P.ember.forEach((q, i) => {
        const h = (t * (0.5 + i * 0.07) + i * 0.23) % 1;
        q.position.set(Math.sin(i * 2.4 + t) * 0.3 * h, 0.7 + h * (1.2 + up), Math.cos(i * 3.1 + t) * 0.3 * h);
        q.scale.setScalar(0.45 * (1 - h));
      });
      break;
    }
    case 'disco': {
      const s = part('spin');
      if (u.on) {
        s.rotation.y += dt * 1.2;
      }
      for (let i = 0; i < 6; i++) {
        const q = part('dot' + i),
          a = (i * TAU) / 6 + t * (i % 2 ? 0.9 : -0.6),
          r = 1.6 + (i % 3);
        q.visible = u.on;
        q.position.set(Math.cos(a) * r, levelOf(u.p) * 5 + 0.06 - o.position.y + i * 0.004, Math.sin(a) * r);
      }
      break;
    }
    case 'clock': {
      const d = new Date(),
        m = d.getMinutes();
      part('min').rotation.z = (-m / 60) * TAU;
      part('hour').rotation.z = (-((d.getHours() % 12) + m / 60) / 12) * TAU;
      break;
    }
    case 'neon':
      for (const q of P.spark) {
        q.scale.setScalar(0.7 + Math.abs(Math.sin(t * 3 + q.position.x * 5)) * 0.7);
      }
      break;
    case 'goldnana':
      part('spin').rotation.y += dt;
      for (let i = 0; i < 3; i++) {
        part('twinkle' + i).scale.setScalar(Math.max(0, Math.sin(t * 3 + i * 2.1)));
      }
      break;
    case 'fountain':
      part('spin').rotation.y += dt * 0.8;
      for (let i = 0; i < 8; i++) {
        const h = (t * 0.8 + i / 8) % 1,
          a = (i * TAU) / 8;
        part('drop' + i).position.set(Math.cos(a) * h * 0.75, 1.6 + h * 1.2 - h * h * 2.3, Math.sin(a) * h * 0.75);
      }
      break;
    case 'mount':
    case 'medal': {
      u.gun?.animate?.(t);
      const q = part('gun');
      if (u.k == 'mount' && q) {
        q.rotation.z = age < 0.8 ? (age / 0.8) * TAU : 0;
      }
      break;
    }
    case 'stand':
      u.monke?.tick(dt, u.dance ? DANCE : REST);
      DANCE.beat = G.audio?.beat;
      break;
  }
}
const inside = (a, p) => p.x > a.x0 && p.x < a.x1 && p.z > a.z0 && p.z < a.z1;

let gunAsked = false,
  saidAt = -9;
function noGun() {
  if (G.time >= saidAt && G.time - saidAt < 3) {
    return;
  }
  saidAt = G.time;
  // the sign over the corner says it. Words only with the corner behind me
  const at = V((RANGE.x0 + RANGE.x1) / 2, 2.6, (RANGE.z0 + RANGE.z1) / 2),
    seen = at.clone().project(G.cam);
  if (seen.z < 1 && Math.abs(seen.x) < 0.9 && Math.abs(seen.y) < 0.9) {
    G.fx?.pop?.('Guns here', at, 34, '#ffcb1f', true);
  } else {
    G.ui?.toast?.('Guns are in the shooting corner', '#ffcb1f');
  }
}

export function update(dt) {
  if (!map) {
    return;
  }
  const t = G.time,
    me = G.self(),
    deco = G.screen == 'den';
  // shared screens and tubes
  screens.arcade.color.setHSL((t * 0.35) % 1, 0.85, 0.6);
  screens.neon.color.setHSL(0.13 + Math.sin(t * 0.7) * 0.08, 1, Math.sin(t * 23) > 0.96 ? 0.4 : 0.62);
  screens.disco.color.setHSL((t * 0.8) % 1, 0.9, 0.75);
  tend();
  for (let i = 0; i < objs.length; i++) {
    const o = objs[i],
      u = o.userData;
    // its gun came from a file that was not there yet
    if (u.toy && G.assets.has(u.toy)) {
      const n = born(u.p);
      drop(o);
      group.add((objs[i] = n));
      continue;
    }
    move(o, dt);
  }
  for (const q of map.targets) {
    q.o.rotation.x += ((t < q.down ? 1.45 : 0) - q.o.rotation.x) * Math.min(1, dt * 10);
  }

  // a gun only in the shooting corner
  const armed = !!me && !deco && inside(RANGE, me.p) && me.p.y < 2;
  // trying to shoot anywhere else says where that works
  if (me && !armed && !deco && G.canPlay() && (G.input?.fireHit || gunAsked)) {
    noGun();
  }
  gunAsked = false;
  if (me) {
    if (!armed && me.w) {
      held = me.w;
      me.w = '';
    } else if (armed && !me.w) {
      me.w = me.load.includes(held) ? held : me.load[0];
    }
  }
  // down the slide
  if (me && inside(SLIDE, me.p) && me.ground && Math.abs(me.p.y - (SLIDE.z1 - me.p.z) * 0.5) < 0.5 && me.p.y > 0.2) {
    me.v.z = Math.max(me.v.z, 12);
    if (!slid) {
      G.audio?.play?.('slide', { p: me.p });
    }
    slid = true;
  } else if (me && (me.p.y < 0.1 || !inside(SLIDE, me.p))) {
    slid = false;
  }

  // jumping onto something soft
  if (me?.alive && !deco && me.ground) {
    for (let i = 0; i < objs.length; i++) {
      const u = objs[i].userData,
        p = objs[i].position,
        it = ITEMS[u.p[0]];
      if (
        !SOFT[u.k] ||
        me.p.y - p.y < 0.35 ||
        me.p.y - p.y > it.h + 0.3 ||
        Math.hypot(me.p.x - p.x, me.p.z - p.z) > Math.max(it.w, it.d) * 0.45
      ) {
        continue;
      }
      me.v.y = SOFT[u.k];
      me.ground = false;
      if (G.time - u.t > 0.35) {
        G.send('denuse', { id: G.me, i });
      }
    }
  }

  // what E does
  let near = -1,
    best = 1e9;
  if (me?.alive && !deco) {
    objs.forEach((o, i) => {
      const u = o.userData;
      // a rug loses against whatever stands on it
      const it = ITEMS[u.p[0]],
        p = o.position,
        // a rug is walked on, so it counts as a metre farther than it is
        wide = it.at == 'rug' ? -1 : 0,
        d = Math.hypot(p.x - me.p.x, p.z - me.p.z) - (it.at == 'floor' ? it.w / 2 : wide),
        dy = p.y - me.p.y;
      if (d < 1.6 && d < best && (it.at == 'floor' ? Math.abs(dy) < 2 : dy > -1 && dy < 7.6)) {
        best = d;
        near = i;
      }
    });
  }
  const say = near < 0 ? '' : SAY[objs[near].userData.k];
  if (say && hint?.text != say) {
    hint = { key: 'E', text: say };
  }
  if (say) {
    if (!G.ui.hint || G.ui.hint.den) {
      G.ui.hint = Object.assign(hint, { den: true });
    }
  } else if (G.ui?.hint?.den) {
    G.ui.hint = null;
  }
  if (near >= 0 && G.input?.useHit && G.canPlay()) {
    G.input.useHit = false;
    G.send('denuse', { id: G.me, i: near });
  }

  const el = document.getElementById('hud');
  el.classList.add('dn');
  el.classList.toggle('dn-armed', armed);
  const show = !G.screen;
  if (hud.hidden == show) {
    hud.hidden = !show;
  }
  if (decorate.hidden == G.den.mine) {
    decorate.hidden = !G.den.mine;
  }
  const key = decorate.querySelector('kbd'),
    name = G.input?.pad ? 'Y' : 'B';
  if (key.textContent != name) {
    key.textContent = name;
  }
  const c = G.online ? String(G.net?.code || '') : '';
  if (code.lastChild.textContent != c) {
    code.lastChild.textContent = c;
  }
  if (code.hidden == !!c) {
    code.hidden = !c;
  }
  if (deco) {
    edit.update(dt);
  }
}
export const back = () => edit.back();
export const faces = () => map?.faces || [];
export const theMap = () => map;
export { FACES, FLOORS };
