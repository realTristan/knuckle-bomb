// The stand-in monkes of a replay, and start() / stop() of showing one.

import * as Ends from '../skins/ends.ts';
import { showMonke } from '../locker.ts';
import { V, WEAPONS, skinOf, tallOf, clamp } from '../core.ts';
import { paint } from '../names.ts';
import { G } from './ctx.ts';
import { RP } from './state.ts';
import { pose } from './pose.ts';

// ---------- playing ----------
function rig(actor) {
  const m = showMonke(actor.look);
  m.g.visible = false;
  G.scene.add(m.g);
  return {
    actor,
    m,
    w: null,
    gun: null,
    shot: 0,
    alive: false,
    dying: -1,
    popped: false,
    end: null,
    // what the guns read from a player. Its id is nobody's, so shots are only looks
    p: {
      id: '~' + actor.id,
      p: V(),
      v: V(),
      look: actor.look,
      yaw: 0,
      pitch: 0,
      w: null,
      side: 0,
      scale: 1,
      alive: true,
      move: 'ground',
      up: {},
      eye: 2.3,
      r: 0.62,
      h: 2.9,
      st: {},
    },
    state: {
      v: null,
      yaw: 0,
      pitch: 0,
      move: 'ground',
      fire: false,
      gun: null,
      scale: 1,
      steer: 0,
      fx: null,
      play: null,
    },
  };
}
export function arm(r, w) {
  if (r.w === w) {
    return;
  }
  r.w = w;
  const a = r.m.anim;
  a.hold.clear();
  a.hold2.clear();
  r.gun = null;
  if (!w || !Object.hasOwn(WEAPONS, w)) {
    return;
  }
  const o = (r.gun = G.assets.gun(w, skinOf(r.actor.look, w)));
  o.traverse((q) => {
    if (q.isMesh) {
      q.castShadow = false;
    }
  });
  a.hold.add(o);
  if (o.second) {
    a.hold2.add(o.second);
    o.second.position.set(0, 0, 0);
    o.second.rotation.set(0, 0, 0);
  }
}
export function start() {
  const clip = RP.best,
    rigs = new Map();
  for (const [id, a] of clip.cast) {
    rigs.set(id, rig(a));
  }
  G.monkes.endShows?.(); // the live ones hold the places a show needs
  RP.show = {
    clip,
    rigs,
    cars: new Map(),
    t: clip.frames[0].t,
    ev: 0,
    i: 0,
    dance: -1,
    clock: 0,
    yaw: 0,
    snap: true,
    cut: false,
    zeds: null,
    fakes: new Map(),
    at: performance.now(),
  };
  if (G.mode == 'zombie') {
    RP.show.zeds = G.zombies.list.splice(0);
  }
  G.input?.unlock?.();
  pose(RP.show.t, 0);
  const actor = clip.cast.get(clip.hero);
  RP.E.name.className = '';
  RP.E.name.removeAttribute('style');
  RP.E.name.textContent = actor.name;
  paint(RP.E.name, actor.look, '');
  RP.box.hidden = false;
  document.body.classList.add('rp-on');
}
export function stop() {
  if (!RP.show) {
    return;
  }
  for (const r of RP.show.rigs.values()) {
    endShow(r);
    r.m.drop();
  }
  Ends.begin();
  Ends.end();
  for (const c of RP.show.cars.values()) {
    G.scene.remove(c.g);
    c.mat.dispose();
  }
  for (const v of G.vehicles?.list || []) {
    v.m.g.visible = !v.dead;
  }
  G.weapons?.clear?.();
  if (RP.show.zeds) {
    G.zombies.list.length = 0;
    G.zombies.list.push(...RP.show.zeds);
  }
  G.cam.near = 0.08;
  G.cam.updateProjectionMatrix();
  RP.show = null;
  RP.done = true;
  G.slow = 1;
  RP.box.hidden = true;
  document.body.classList.remove('rp-on');
}
export function endShow(r) {
  r.end?.stop();
  r.end = null;
}
// the skin of the gun that did it has its own way of sending them off, as live (monkes.js)
export function sendOff(r, d) {
  const by = d.by !== d.id && RP.show.clip.cast.get(d.by),
    skin = by && Object.hasOwn(WEAPONS, d.w) ? skinOf(by.look, d.w) : 0,
    u = r.m.rig?.mat.userData.u;
  if (!skin || !u || !G.monkes.fadeable || !r.alive) {
    return null;
  }
  if (!u.uA) {
    G.monkes.fadeable(r.m.rig.mat, u);
    r.m.rig.mat.needsUpdate = true;
  }
  r.m.g.position.copy(r.p.p);
  const dir = d.dir ? { x: d.dir[0], z: d.dir[2] } : null;
  return Ends.play({ g: r.m.g, body: r.m.rig, anim: r.m.anim, u }, skin, {
    p: r.p.p,
    yaw: r.p.yaw,
    sc: r.p.scale,
    top: tallOf(r.actor.look),
    dir,
    force: clamp((d.f || 0) / 14, 0.3, 1.6),
    colour: G.monkes.colourOf(r.actor),
  });
}
