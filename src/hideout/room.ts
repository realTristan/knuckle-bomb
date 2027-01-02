// The hideout as a place: builds the room from the layout (G.den.lay), makes its furniture solid and runs it every frame.
// hideout/index.ts loads this file only when somebody goes in, and calls init, build, rebuild, use, update and clear.
// The decorator (tray.ts) reads objs, group, theMap and levelOf here.
//   room/use.ts   what happens when somebody presses E on a thing (every screen)
//   room/walk.ts  what bodies and shots do with the furniture     room/air.ts  sounds, bursts and words
// Every screen builds its own room from the same numbers; only the owner changes them.
//
// Careful: rebuild() keeps the objects that did not move (by userData.key), so a thing that changes its looks needs a new key.
// Everything added to the scene or the page here has to go again in clear().
import { actionOf } from '../keys.ts';
import * as THREE from 'three';
import { G } from '../core.ts';
import * as edit from './tray.ts';
import { R, SOFT, SAY } from './room/air.ts';
import { shot, move, inside, noGun } from './room/walk.ts';
import { use } from './room/use.ts';
import { make, free, screens, tend } from './models.ts';
import { ITEMS } from './items.ts';
import { RANGE, SLIDE } from '../maps/den.ts';

export const TAU = Math.PI * 2,
  REST = { play: 'rest' },
  DANCE = { play: 'dance', dance: 'groove', beat: 0 };
export const group = new THREE.Group();
export let objs = [];

// Move an object to a place of the layout.
export const at = (o, p) => {
  o.position.set(p[1] / 2, p[3] / 2, p[2] / 2);
  o.rotation.y = (p[4] * Math.PI) / 4;
};
// 0 ground floor, 1 upstairs.
export const levelOf = (p) => (p[3] >= 10 ? 1 : 0);

// Once: the scene parts, the Decorate button, key B.
export function init() {
  G.scene.add(group);
  edit.init();
  R.hud = document.createElement('div');
  R.hud.id = 'dn-hud';
  R.hud.hidden = true;
  R.hud.innerHTML =
    '<button class="btn yel" data-snd="open"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 10V8a3 3 0 0 1 6 0v3h6V8a3 3 0 0 1 6 0v2a2 2 0 0 0-2 2v5H5v-5a2 2 0 0 0-2-2zM6 17v3M18 17v3" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg><span>Decorate</span><kbd>B</kbd></button><div class="dn-code" hidden><span>Room code</span><b></b></div>';
  document.body.append(R.hud);
  R.decorate = R.hud.querySelector('button');
  R.decorate.onclick = () => edit.open();
  R.code = R.hud.querySelector('.dn-code');
  addEventListener('keydown', (e) => {
    if (
      e.code != 'KeyB' ||
      !!actionOf('KeyB') ||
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
    R.gunAsked = G.mode == 'den';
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

// The layout changed: keep what did not move, make the rest.
export function rebuild() {
  if (!R.map) {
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
  R.map.paint(lay.w, lay.f);
  solid();
  edit.changed();
}
// furniture is in the way: round posts of the map, one or a few in a row
function solid() {
  R.map.posts = R.map.posts.filter((p) => !p.den);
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
      R.map.posts.push({ x: p[1] / 2 + dx * u, z: p[2] / 2 + dz * u, r, y, h: y + it.h * 0.85, den: true });
    }
  }
}

// Enter the hideout.
export function build() {
  clear();
  R.map = G.world.map;
  if (R.map?.id != 'den') {
    R.map = null;
    return;
  }
  R.map.posts = R.map.posts.filter((p) => !p.den);
  R.held = '';
  R.slid = false;
  rebuild();
}
// Leave: take everything out of scene and page.
export function clear() {
  edit.closed();
  objs.forEach(drop);
  objs = [];
  R.map = null;
  if (R.hud) {
    R.hud.hidden = true;
  }
  if (R.hint && G.ui?.hint === R.hint) {
    G.ui.hint = null;
  }
  R.hint = null;
  document.getElementById('hud')?.classList.remove('dn', 'dn-armed');
}

// Every frame.
export function update(dt) {
  if (!R.map) {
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
  for (const q of R.map.targets) {
    q.o.rotation.x += ((t < q.down ? 1.45 : 0) - q.o.rotation.x) * Math.min(1, dt * 10);
  }

  // a gun only in the shooting corner
  const armed = !!me && !deco && inside(RANGE, me.p) && me.p.y < 2;
  // trying to shoot anywhere else says where that works
  if (me && !armed && !deco && G.canPlay() && (G.input?.fireHit || R.gunAsked)) {
    noGun();
  }
  R.gunAsked = false;
  if (me) {
    if (!armed && me.w) {
      R.held = me.w;
      me.w = '';
    } else if (armed && !me.w) {
      me.w = me.load.includes(R.held) ? R.held : me.load[0];
    }
  }
  // down the slide
  if (me && inside(SLIDE, me.p) && me.ground && Math.abs(me.p.y - (SLIDE.z1 - me.p.z) * 0.5) < 0.5 && me.p.y > 0.2) {
    me.v.z = Math.max(me.v.z, 12);
    if (!R.slid) {
      G.audio?.play?.('slide', { p: me.p });
    }
    R.slid = true;
  } else if (me && (me.p.y < 0.1 || !inside(SLIDE, me.p))) {
    R.slid = false;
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
  if (say && R.hint?.text != say) {
    R.hint = { key: 'E', text: say };
  }
  if (say) {
    if (!G.ui.hint || (G.ui.hint as any).den) {
      G.ui.hint = Object.assign(R.hint, { den: true });
    }
  } else if ((G.ui?.hint as any)?.den) {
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
  if (R.hud.hidden == show) {
    R.hud.hidden = !show;
  }
  if (R.decorate.hidden == G.den.mine) {
    R.decorate.hidden = !G.den.mine;
  }
  const key = R.decorate.querySelector('kbd'),
    name = G.input?.pad ? 'Y' : 'B';
  if (key.textContent != name) {
    key.textContent = name;
  }
  const c = G.online ? String(G.net?.code || '') : '';
  if (R.code.lastChild.textContent != c) {
    R.code.lastChild.textContent = c;
  }
  if (R.code.hidden == !!c) {
    R.code.hidden = !c;
  }
  if (deco) {
    edit.update(dt);
  }
}
// Esc or E while decorating.
export const back = () => edit.back();
// The walls of the house that things can hang on.
export const faces = () => R.map?.faces || [];
// The den map, if built.
export const theMap = () => R.map;
export { FACES, FLOORS } from '../maps/den.ts';
export { use } from './room/use.ts';
