// How somebody arrives: about a second of show around the spot, with a bang when it lands. It moves only the picture of a
// monke, never the player.
import { entry } from './models.js';
import { G } from '../core.js';

export const LONG = 1.25;
const clamp = k => k < 0 ? 0 : k > 1 ? 1 : k;
const ease = k => { k = clamp(k); return k * k * (3 - 2 * k); };
const SOUND = [null, ['whistle', 'piano', .36], ['rebuild', 'pop', .45], ['fling', 'land', .7], ['tap', 'pop', .25], ['jet', 'land', .4], ['swell', 'pop', .35]];
// k = 0..LONG seconds. off: where the monke is drawn from its real place, turned with its yaw, and whether it shows
const MOVE = [null,
  (o, t, off) => {
    const p = o.all, k = clamp(t / .36), out = ease((t - .45) / .6);
    p.position.y = (1 - k * k) * 11;
    const squash = t > .36 ? Math.sin(clamp((t - .36) / .25) * Math.PI) : 0;
    // it lands on the spot, then hops away behind and is gone
    p.scale.set(1 + squash * .25, 1 - squash * .35, 1 + squash * .25).multiplyScalar(1 - ease((t - .8) / .4));
    p.position.z = -out * 2.4; p.position.y += Math.sin(out * Math.PI) * 1.6; p.rotation.x = -out * 1.2;
    off.hide = t < .42; off.y = Math.sin(clamp((t - .42) / .35) * Math.PI) * 1.4;
  },
  (o, t, off) => {
    const open = ease((t - .45) / .35), shake = t < .45 ? Math.sin(t * 55) * .06 : 0;
    for (let i = 0; i < 4; i++) { o['w' + i].children[0].rotation.x = open * 1.55; o['w' + i].rotation.z = shake; }
    o.lid.position.y = 3.05 + Math.sin(clamp((t - .45) / .7) * Math.PI) * 2.6; o.lid.rotation.set(open * 2.4, 0, shake + open);
    o.lid.position.z = -open * 2;
    off.hide = t < .45; off.y = Math.sin(clamp((t - .45) / .35) * Math.PI) * .8;
  },
  (o, t, off) => {
    const k = clamp(t / .75), gone = ease((t - .75) / .45), sway = Math.sin(t * 7) * (1 - k);
    off.y = (1 - k) * (1 - k * .4) * 7; off.x = sway * .6;
    o.chute.position.set(off.x - gone * 1.5, 4.4 + off.y - gone * 3.4, -gone);
    o.chute.rotation.z = sway * .25 + gone * 1.1;
    o.chute.scale.setScalar(Math.max(.01, 1 - gone * gone));
  },
  (o, t, off) => {
    const open = ease((t - .15) / .25), walk = ease((t - .35) / .45), shut = ease((t - .8) / .2);
    o.leaf.rotation.y = open * 1.9 * (1 - shut);
    off.z = -1.6 + walk * 1.6; off.hide = t < .3; off.y = Math.abs(Math.sin(walk * Math.PI * 2)) * .25;
    },
  (o, t, off) => {
    const down = ease(t / .42), up = clamp((t - .6) / .6);
    o.all.position.set(0, (1 - down) * 9 + up * up * 16, -up * 1.5);
    o.all.rotation.set(-up * .3, t < .6 ? 0 : up * 6, t < .6 ? Math.sin(t * 40) * .02 : 0);
    o.fire.scale.set(1, t > .42 && t < .6 ? .2 : .8 + Math.sin(t * 70) * .3, 1);
    off.hide = t < .55; off.y = Math.sin(clamp((t - .55) / .4) * Math.PI) * 1.2; off.z = (ease((t - .55) / .3) - 1) * .4;
  },
  (o, t, off) => {
    const open = ease((t - .35) / .4), wig = t < .35 ? Math.sin(t * 40) * .05 : 0;
    for (let i = 0; i < 4; i++) { o['w' + i].children[0].children[0].rotation.x = open * 1.9; o['w' + i].rotation.z = wig; }
    o.lid.position.y = 4 + open * 3; o.lid.rotation.z = open * 5;
    off.hide = t < .38; off.y = Math.sin(clamp((t - .38) / .4) * Math.PI) * 1;
  },
];
// the moment of each one, through G.fx: looks and noise only, nothing is broken or hurt
const at_ = { x: 0, y: 0, z: 0 }, vel = { x: 0, y: 0, z: 0 };
const up = (p, h) => { at_.x = p.x; at_.y = p.y + h; at_.z = p.z; return at_; };
function shower(fx, p, n, colours, size, power) {
  for (let i = 0; i < n; i++) {
    vel.x = (Math.random() - .5) * power; vel.y = power * (.5 + Math.random() * .7); vel.z = (Math.random() - .5) * power;
    fx.cube?.({ p: up(p, 1), v: vel, s: size * (.6 + Math.random() * .8), c: colours[i % colours.length], life: .9 + Math.random() * .9, g: 20 });
  }
}
// 1 beside me, 0 far away: somebody else's arrival does not throw my view about
const near = p => clamp(1 - Math.hypot(G.cam.position.x - p.x, G.cam.position.z - p.z) / 30);
function slam(fx, p, radius, colour, shake) {
  fx.ring?.(up(p, .2), radius, .45, colour);
  fx.ring?.(up(p, .2), radius * .6, .3, '#ffffff');
  if (near(p) > 0) fx.shake?.(shake * near(p));
}
const BANG = [null,
  (fx, p) => { slam(fx, p, 7, '#ffcb1f', .35); shower(fx, p, 34, ['#fff9ee', '#15101f'], .22, 11); fx.confetti?.(up(p, 2), 40); },
  (fx, p) => { fx.explode?.(up(p, 1.5), 2.6, { c: '#d9a05a', c2: '#7a4a22' }); slam(fx, p, 6, '#d9a05a', .3); shower(fx, p, 30, ['#c98a4a', '#8a5a2a', '#ffcb1f'], .24, 13); },
  (fx, p) => { slam(fx, p, 6, '#4be1ff', .25); fx.confetti?.(up(p, 3), 90); shower(fx, p, 18, ['#ff3d7f', '#ffcb1f', '#4be1ff'], .14, 9); },
  (fx, p) => { slam(fx, p, 5, '#b58cff', .2); if (near(p) > .6) fx.flash?.('#d9c2ff', .18); fx.confetti?.(up(p, 2), 60); shower(fx, p, 24, ['#b58cff', '#fff6a0'], .14, 10); },
  (fx, p) => { fx.explode?.(up(p, 1), 3.4); slam(fx, p, 9, '#ff8a1e', .6); shower(fx, p, 30, ['#ff8a1e', '#ffcb1f', '#3a2d44'], .2, 15); },
  (fx, p) => { fx.explode?.(up(p, 1.5), 2.4, { c: '#ffe27a', c2: '#c98a12' }); slam(fx, p, 7, '#ffcb1f', .35); shower(fx, p, 50, ['#ffcb1f', '#ffe27a', '#fff6a0'], .22, 13); fx.confetti?.(up(p, 2), 40); },
];

// fx: gives G.fx, left out where there is no world to throw things into (the locker)
export function makeEntries(scene, fx) {
  const free = [], on = [];
  function make(i) {
    const root = entry(i), o = { root };
    root.traverse(c => { if (c.name) o[c.name] ||= c; });
    return { i, o, root, t: 0, id: null, off: { x: 0, y: 0, z: 0, hide: false }, sound: null, at: { x: 0, y: 0, z: 0 } };
  }
  function done(n) {
    const e = on.splice(n, 1)[0];
    scene.remove(e.root);
    (free[e.i] ||= []).push(e);
  }
  return {
    // face: which way the one arriving looks, as a mesh is turned. sound(name, place) may be left out
    play(i, id, x, y, z, face, sound, size = 1) {
      if (!MOVE[i]) return;
      for (let n = on.length; n--;) if (on[n].id === id) done(n);
      const e = free[i]?.pop() || make(i);
      e.id = id; e.t = 0; e.sound = sound; e.size = size;
      e.at.x = x; e.at.y = y; e.at.z = z;
      e.root.position.set(x, y, z); e.root.rotation.set(0, face, 0);
      on.push(e);
      this.step(e, 0);
      scene.add(e.root);
      sound?.(SOUND[i][0], e.at);
    },
    step(e, t) {
      const off = e.off;
      off.x = off.y = off.z = 0; off.hide = false;
      // the door stands behind the spot, so its place is set each time
      MOVE[e.i](e.o, t, off);
      if (e.i == 4) e.root.position.set(e.at.x - Math.sin(e.root.rotation.y) * .9, e.at.y, e.at.z - Math.cos(e.root.rotation.y) * .9);
      // everything goes small before it is taken away
      e.root.scale.setScalar(e.size * (e.i == 1 || e.i == 3 ? 1 : Math.max(.01, Math.min(1, (LONG - t) / .22))));
    },
    update(dt) {
      for (let n = on.length; n--;) {
        const e = on[n], was = e.t, at = SOUND[e.i][2];
        e.t += dt;
        if (was < at && e.t >= at) {
          e.sound?.(SOUND[e.i][1], e.at);
          if (fx?.()) BANG[e.i](fx(), e.at);
        }
        if (e.t >= LONG) { done(n); continue; }
        this.step(e, e.t);
      }
    },
    drop(id) { for (let n = on.length; n--;) if (on[n].id === id) done(n); },
    off(id) { for (const e of on) if (e.id === id) return e.off; return null; },
    clear() { for (let n = on.length; n--;) done(n); },
  };
}
