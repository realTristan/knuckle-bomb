// What stands in the hideout and what it does: the pieces, their little movements, what happens when you press or
// shoot one, the slide, the shooting corner and the button that opens the decorator.
import * as THREE from 'three';
import { G, V, clamp } from '../core.js';
import { FACES, FLOORS, RANGE, SLIDE } from '../maps/den.js';
import { ITEMS } from './items.js';
import { make, free, screens, tend } from './models.js';
import * as edit from './tray.js';

const TAU = Math.PI * 2, REST = { play: 'rest' }, DANCE = { play: 'dance', dance: 'groove', beat: 0 };
// the word beside E
const SAY = { lamp: 'Light', lava: 'Light', tv: 'Channel', arcade: 'Play', aquarium: 'Feed', jukebox: 'Play', fridge: 'Open', drums: 'Drum', guitar: 'Strum', chest: 'Open', bag: 'Punch', bath: 'Squeak', disco: 'Spin', mount: 'Spin', stand: 'Dance' };
export const group = new THREE.Group();
export let objs = [];
let map = null, held = '', hud = null, decorate = null, code = null, hint = null, slid = false;

export const at = (o, p) => { o.position.set(p[1] / 2, p[3] / 2, p[2] / 2); o.rotation.y = p[4] * Math.PI / 4; };
export const levelOf = p => p[3] >= 10 ? 1 : 0;

export function init() {
  G.scene.add(group);
  edit.init();
  hud = document.createElement('div');
  hud.id = 'dn-hud';
  hud.hidden = true;
  hud.innerHTML = '<button class="btn yel" data-snd="open"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 10V8a3 3 0 0 1 6 0v3h6V8a3 3 0 0 1 6 0v2a2 2 0 0 0-2 2v5H5v-5a2 2 0 0 0-2-2zM6 17v3M18 17v3" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg><span>Decorate</span><kbd>B</kbd></button><div class="dn-code" hidden><span>Room code</span><b></b></div>';
  document.body.append(hud);
  decorate = hud.querySelector('button');
  decorate.onclick = () => edit.open();
  code = hud.querySelector('.dn-code');
  addEventListener('keydown', e => {
    if (e.code != 'KeyB' || e.repeat || e.ctrlKey || e.metaKey || e.altKey || G.mode != 'den' || e.target.matches?.('input')) return;
    if (G.screen == 'den') G.setScreen(null);
    else if (G.canPlay() && G.den.mine) edit.open();
  });
  G.on('shot', shot);
  G.on('slap', d => { if (G.den.on && Array.isArray(d.p)) objs.forEach((o, i) => { if (o.userData.use && Math.hypot(o.position.x - d.p[0], o.position.z - d.p[2]) < 1.9 && Math.abs(o.position.y - d.p[1]) < 3) use(i); }); });
  G.on('screen', ({ s }) => { if (s != 'den') edit.closed(); });
}

// a piece of the layout becomes a thing in the room. One that did not change stays as it is
function born(p) {
  const o = make(p[0], p[5], p[6]), parts = {};
  o.traverse(c => { if (c.name) (parts[c.name] ||= []).push(c); });
  Object.assign(o.userData, { key: p.join(), p, k: ITEMS[p[0]].k, use: ITEMS[p[0]].use, parts, on: true, t: -99, hit: {} });
  at(o, p);
  return o;
}
const drop = o => { group.remove(o); free(o); };

export function rebuild() {
  if (!map) return;
  const lay = G.den.lay, had = new Map();
  for (const o of objs) { const k = o.userData.key; had.has(k) ? had.get(k).push(o) : had.set(k, [o]); }
  objs = lay.p.map(p => had.get(p.join())?.pop() || born(p));
  for (const l of had.values()) l.forEach(drop);
  for (const o of objs) group.add(o);
  map.paint(lay.w, lay.f);
  solid();
  edit.changed();
}
// furniture is in the way: round posts of the map, one or a few in a row
function solid() {
  map.posts = map.posts.filter(p => !p.den);
  for (const p of G.den.lay.p) {
    const it = ITEMS[p[0]];
    if (it.at != 'floor') continue;
    const long = Math.max(it.w, it.d), short = Math.min(it.w, it.d), n = Math.max(1, Math.round(long / short)), r = short * .45;
    const a = p[4] * Math.PI / 4 + (it.w >= it.d ? 0 : Math.PI / 2), dx = Math.cos(a), dz = -Math.sin(a), y = p[3] / 2;
    for (let i = 0; i < n; i++) {
      const u = n > 1 ? (i / (n - 1) - .5) * (long - short) : 0;
      map.posts.push({ x: p[1] / 2 + dx * u, z: p[2] / 2 + dz * u, r, y, h: y + it.h * .85, den: true });
    }
  }
}

export function build() {
  clear();
  map = G.world.map;
  if (map?.id != 'den') { map = null; return; }
  map.posts = map.posts.filter(p => !p.den);
  held = '';
  slid = false;
  rebuild();
}
export function clear() {
  edit.closed();
  objs.forEach(drop);
  objs = [];
  map = null;
  if (hud) hud.hidden = true;
  if (hint && G.ui?.hint === hint) G.ui.hint = null;
  hint = null;
  document.getElementById('hud')?.classList.remove('dn', 'dn-armed');
}

// ---------- pressing, shooting ----------
const play = (n, o, pitch = 1, vol = .8) => G.audio?.play?.(n, { p: o.position, pitch, vol });
const later = (ms, f) => setTimeout(() => { if (map) f(); }, ms);
function tune(o, notes, n, gap) { notes.forEach((k, i) => later(i * gap, () => play(n, o, 2 ** (k / 12), .6))); }

export function use(i) {
  const o = objs[i], u = o?.userData;
  if (!u?.use || G.time - u.t < .35) return;
  u.t = G.time;
  u.n = (u.n | 0) + 1;
  switch (u.k) {
    case 'lamp': case 'lava': case 'disco': u.on = !u.on; play(u.k == 'disco' ? 'disco' : 'tap', o, u.on ? 1.4 : .8); break;
    case 'tv': screens.tv.color.setHSL(u.n * .23 % 1, .8, .65); play('tap', o, 1.8); break;
    case 'arcade': play('coin', o); tune(o, [0, 4, 7, 12, 7, 12], 'coin', 110); break;
    case 'aquarium': play('splash', o, 1.5, .5); break;
    case 'jukebox': tune(o, [[0, 4, 7, 4, 9, 7, 4, 0], [0, 0, 7, 7, 9, 9, 7, 5], [7, 5, 4, 2, 0, 4, 7, 12]][u.n % 3], 'piano', 260); break;
    case 'fridge': case 'chest': u.open = G.time + 2.2; play(u.k == 'fridge' ? 'tap' : 'crate', o, 1.2); break;
    case 'drums': {
      const hit = (n, s, pitch, t) => later(t, () => { u.hit[n] = G.time; play(s, o, pitch, .55); });
      if (u.n % 2) { hit('kick', 'boom', 2.2, 0); hit('snare', 'tap', 1.6, 170); hit('kick', 'boom', 2.2, 340); hit('tomL', 'tap', .8, 470); hit('tomR', 'tap', .65, 570); hit('crashR', 'splash', 2.4, 700); }
      else { hit('floor', 'boom', 1.8, 0); hit('snare', 'tap', 1.6, 130); hit('snare', 'tap', 1.6, 250); hit('crashL', 'splash', 2.6, 400); hit('kick', 'boom', 2.2, 400); }
      break;
    }
    case 'guitar': tune(o, [[0, 4, 7, 12], [-3, 0, 4, 9], [-5, -1, 2, 7]][u.n % 3], 'piano', 55); break;
    case 'bag': play('hit', o, .7); break;
    case 'bath': play('whistle', o, 2.1, .5); play('splash', o, 1.8, .35); break;
    case 'mount': play('tap', o, .7); break;
    case 'stand': u.dance = !u.dance; play('tap', o, 1.5); break;
  }
}
// a ray against a ball: how far along, or -1
const ro = V(), rd = V(), to = V();
function along(x, y, z, r) {
  to.set(x, y, z).sub(ro);
  const t = to.dot(rd);
  return t > 0 && to.lengthSq() - t * t < r * r ? t : -1;
}
// everybody sees the same shot, so everybody's room does the same
function shot(d) {
  if (!map || !G.den.on || !Array.isArray(d.o) || !Array.isArray(d.d)) return;
  ro.fromArray(d.o); rd.fromArray(d.d).normalize();
  for (const t of map.targets) if (along(t.x, t.y, t.z, t.r) >= 0 && G.time > t.down) { t.down = G.time + 2.2; G.audio?.play?.('hit', { p: t.o.position, pitch: 1.3 }); }
  let best = -1, near = 40;
  objs.forEach((o, i) => {
    if (!o.userData.use) return;
    const it = ITEMS[o.userData.p[0]], p = o.position;
    const t = along(p.x, p.y + (it.at == 'floor' ? it.h / 2 : it.at == 'hang' ? -it.h * .7 : 0), p.z, Math.min(it.w, it.h) * .45);
    if (t >= 0 && t < near) { near = t; best = i; }
  });
  if (best >= 0) use(best);
}

// ---------- every frame ----------
function move(o, dt) {
  const u = o.userData, P = u.parts, t = G.time, age = t - u.t, part = n => P[n]?.[0];
  switch (u.k) {
    case 'lamp': part('glow').visible = part('halo').visible = u.on; break;
    case 'lava': part('glow').visible = u.on; for (let i = 0; i < 3; i++) { const q = part('blob' + i); q.visible = u.on; q.position.y = .72 + (Math.sin(t * (.5 + i * .17) + i * 2) + 1) * .42; } break;
    case 'palm': case 'flowers': case 'lantern': part('sway').rotation.z = Math.sin(t * 1.3 + o.position.x) * .05; break;
    case 'hammock': part('swing').rotation.x = Math.sin(t * 1.5) * .09; break;
    case 'tv': part('show').position.x = Math.sin(t * .9) * .55; break;
    case 'arcade': { const q = part('hero'), f = part('foe'); q.position.x = Math.sin(t * (age < 2 ? 7 : 2)) * .33; f.position.set(Math.sin(t * .7) * .36, 2.58 - (t * .6 % 1) * .45, .17); break; }
    case 'aquarium': for (let i = 0; i < 4; i++) {
      const q = part('fish' + i), s = .45 + i * .13 + (age < 3 ? 1.6 : 0), a = t * s + i * 2;
      q.position.x = Math.sin(a) * .92;
      q.position.y = age < 3 ? 1.85 + Math.sin(a * 2) * .1 : 1.28 + i * .2 + Math.sin(t + i) * .06;
      q.rotation.y = Math.cos(a) > 0 ? 0 : Math.PI;
    } break;
    case 'jukebox': part('disc').rotation.z -= dt * (age < 2.5 ? 9 : .8); break;
    case 'fridge': { const q = part('door'); q.rotation.y += ((t < u.open ? -1.9 : 0) - q.rotation.y) * Math.min(1, dt * 8); break; }
    case 'chest': { const q = part('lid'); q.rotation.x += ((t < u.open ? -1.8 : 0) - q.rotation.x) * Math.min(1, dt * 8); break; }
    case 'drums': for (const n in u.hit) { const q = part(n), a = t - u.hit[n]; if (a < .8) { q.rotation.z = n.startsWith('crash') ? Math.sin(a * 26) * .3 * (1 - a / .8) : 0; q.scale.setScalar(1 + Math.max(0, .16 - a) * 1.4); } else { q.rotation.z = 0; q.scale.setScalar(1); delete u.hit[n]; } } break;
    case 'guitar': o.rotation.z = age < 1 ? Math.sin(age * 40) * .04 * (1 - age) : 0; break;
    case 'globe': part('spin').rotation.y += dt * .35; break;
    case 'bag': part('swing').rotation.x = age < 2.5 ? -Math.sin(age * 5) * .5 * (1 - age / 2.5) : 0; break;
    case 'bath': { const q = part('duck'); q.position.y = 1.02 + Math.sin(t * 2.2) * .03 + (age < .5 ? Math.sin(age * TAU) * .3 : 0); q.rotation.y = Math.sin(t * .5) * .7; break; }
    case 'fire': for (let i = 0; i < 3; i++) { const q = part('flame' + i); q.scale.set(1, 1 + Math.sin(t * (9 + i * 3) + i) * .2, 1); q.rotation.y = t * (2 + i); } break;
    case 'disco': {
      const s = part('spin');
      if (u.on) s.rotation.y += dt * 1.2;
      for (let i = 0; i < 6; i++) { const q = part('dot' + i), a = i * TAU / 6 + t * (i % 2 ? .9 : -.6), r = 1.6 + i % 3; q.visible = u.on; q.position.set(Math.cos(a) * r, levelOf(u.p) * 5 + .06 - o.position.y + i * .004, Math.sin(a) * r); }
      break;
    }
    case 'clock': { const d = new Date(), m = d.getMinutes(); part('min').rotation.z = -m / 60 * TAU; part('hour').rotation.z = -(d.getHours() % 12 + m / 60) / 12 * TAU; break; }
    case 'neon': for (const q of P.spark) q.scale.setScalar(.7 + Math.abs(Math.sin(t * 3 + q.position.x * 5)) * .7); break;
    case 'goldnana': part('spin').rotation.y += dt; for (let i = 0; i < 3; i++) part('twinkle' + i).scale.setScalar(Math.max(0, Math.sin(t * 3 + i * 2.1))); break;
    case 'fountain': part('spin').rotation.y += dt * .8; for (let i = 0; i < 8; i++) { const h = (t * .8 + i / 8) % 1, a = i * TAU / 8; part('drop' + i).position.set(Math.cos(a) * h * .75, 1.6 + h * 1.2 - h * h * 2.3, Math.sin(a) * h * .75); } break;
    case 'mount': case 'medal': { u.gun?.animate?.(t); const q = part('gun'); if (u.k == 'mount' && q) q.rotation.z = age < .8 ? age / .8 * TAU : 0; break; }
    case 'stand': u.monke?.tick(dt, u.dance ? DANCE : REST); DANCE.beat = G.audio?.beat; break;
  }
}
const inside = (a, p) => p.x > a.x0 && p.x < a.x1 && p.z > a.z0 && p.z < a.z1;

export function update(dt) {
  if (!map) return;
  const t = G.time, me = G.self(), deco = G.screen == 'den';
  // shared screens and tubes
  screens.arcade.color.setHSL(t * .35 % 1, .85, .6);
  screens.neon.color.setHSL(.13 + Math.sin(t * .7) * .08, 1, Math.sin(t * 23) > .96 ? .4 : .62);
  screens.disco.color.setHSL(t * .8 % 1, .9, .75);
  tend();
  for (let i = 0; i < objs.length; i++) {
    const o = objs[i], u = o.userData;
    // its gun came from a file that was not there yet
    if (u.toy && G.assets.has(u.toy)) { const n = born(u.p); drop(o); group.add(objs[i] = n); continue; }
    move(o, dt);
  }
  for (const q of map.targets) q.o.rotation.x += ((t < q.down ? 1.45 : 0) - q.o.rotation.x) * Math.min(1, dt * 10);

  // a gun only in the shooting corner
  const armed = !!me && !deco && inside(RANGE, me.p) && me.p.y < 2;
  if (me) {
    if (!armed && me.w) { held = me.w; me.w = ''; }
    else if (armed && !me.w) me.w = me.load.includes(held) ? held : me.load[0];
  }
  // down the slide
  if (me && inside(SLIDE, me.p) && me.ground && Math.abs(me.p.y - (SLIDE.z1 - me.p.z) * .5) < .5 && me.p.y > .2) {
    me.v.z = Math.max(me.v.z, 12);
    if (!slid) G.audio?.play?.('slide', { p: me.p });
    slid = true;
  } else if (me && (me.p.y < .1 || !inside(SLIDE, me.p))) slid = false;

  // what E does
  let near = -1, best = 1e9;
  if (me?.alive && !deco) objs.forEach((o, i) => {
    const u = o.userData;
    if (!u.use) return;
    const it = ITEMS[u.p[0]], p = o.position, d = Math.hypot(p.x - me.p.x, p.z - me.p.z) - (it.at == 'floor' ? it.w / 2 : 0), dy = p.y - me.p.y;
    if (d < 1.6 && d < best && (it.at == 'floor' ? Math.abs(dy) < 2 : dy > -1 && dy < 7.6)) { best = d; near = i; }
  });
  const word = near < 0 ? '' : SAY[objs[near].userData.k];
  if (word && hint?.text != word) hint = { key: 'E', text: word };
  if (word) { if (!G.ui.hint || G.ui.hint.den) G.ui.hint = Object.assign(hint, { den: true }); }
  else if (G.ui?.hint?.den) G.ui.hint = null;
  if (near >= 0 && G.input?.useHit && G.canPlay()) { G.input.useHit = false; G.send('denuse', { id: G.me, i: near }); }

  const el = document.getElementById('hud');
  el.classList.add('dn');
  el.classList.toggle('dn-armed', armed);
  const show = !G.screen;
  if (hud.hidden == show) hud.hidden = !show;
  if (decorate.hidden == G.den.mine) decorate.hidden = !G.den.mine;
  const c = G.online ? String(G.net?.code || '') : '';
  if (code.lastChild.textContent != c) code.lastChild.textContent = c;
  if (code.hidden == !!c) code.hidden = !c;
  if (deco) edit.update(dt);
}
export const back = () => edit.back();
export const faces = () => map?.faces || [];
export const theMap = () => map;
export { FACES, FLOORS };
