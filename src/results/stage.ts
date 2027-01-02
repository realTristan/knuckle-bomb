// The 3D podium with the monkes (and the escape ride in Zombies). build() adds to the scene and the camera setup,
// drop() takes all of it out again and must undo every change.

import * as THREE from 'three';
import { showMonke } from '../locker.ts';
import { danceKey } from '../extras/list.ts';
import { el, $ } from '../ui/dom.ts';
import { G, root } from './ctx.ts';
import { RS } from './state.ts';
import { CHEER, SAD, SPOTS } from './tables.ts';
import { spot } from './frame.ts';

// ---------- the stage ----------
// who stands up there, and who looks sorry for themselves
function cast(esc) {
  const w = G.rules.results,
    k = w?.kind;
  if (G.mode == 'zombie') {
    if (!esc) {
      return RS.rows.slice(0, 3).map((p) => [p, true]);
    }
    return RS.rows
      .map((p) => [p, !esc.got.includes(p.id)])
      .sort((a, b) => a[1] - b[1])
      .slice(0, 4);
  }
  if (G.mode == 'duel' && !G.cup?.on) {
    return RS.rows.slice(0, 2).map((p, i) => [p, i > 0 && w?.winner != null]);
  }
  if (k && G.variants.sides && k.team >= 0) {
    return RS.rows
      .filter((p) => G.variants.team(p.id) == k.team)
      .slice(0, 4)
      .map((p) => [p, false]);
  }
  if (k && !G.variants.sides) {
    return RS.rows.slice(0, 3).map((p) => [p, !k.win.includes(p.id)]);
  }
  return RS.rows.slice(0, 3).map((p) => [p, false]);
}
export function build(esc) {
  drop();
  let who = cast(esc);
  if (!who.length) {
    who = RS.rows.slice(0, 3).map((p) => [p, false]);
  }
  const g = new THREE.Group(),
    own = [],
    spots = SPOTS[who.length] || SPOTS[3];
  const disc = (r, h, color, x, y, z) => {
    const q = new THREE.CylinderGeometry(r, r * 1.04, h, 24),
      m = new THREE.Mesh(q, new THREE.MeshLambertMaterial({ color }));
    const ink = new THREE.Mesh(
      new THREE.CylinderGeometry(r + 0.07, r * 1.04 + 0.07, h + 0.1, 24),
      new THREE.MeshBasicMaterial({ color: '#1c1230', side: THREE.BackSide }),
    );
    m.position.set(x, y, z);
    m.add(ink);
    g.add(m);
    own.push(m, ink);
    return m;
  };
  disc(3.6, 0.5, '#7c3df0', 0, -0.26, 0).scale.z = 0.65;
  const list = who.map(([p, sorry], i) => {
    const [x, z, h, c] = spots[i];
    disc(1, h, c, x, h / 2, z);
    disc(0.9, 0.1, '#fff6e6', x, h + 0.05, z);
    const m = showMonke(p.look),
      dance = !sorry && danceKey(p.look?.dance);
    m.g.position.set(x, h + 0.1, z);
    m.g.rotation.y = -x * 0.09;
    g.add(m.g);
    // plain white on a solid plate: a painted name would eat it
    const tag = el('b');
    tag.append(el('span', '', p.id == G.me ? 'You' : p.name));
    // those behind land first, the winner last
    return Object.assign(m, {
      at: 0.75 - i * 0.15,
      x,
      z,
      y: h + 0.1,
      i,
      sorry,
      tag,
      landed: false,
      s: moodOf(sorry, dance, i),
    });
  });
  $('.rs-tags', root).replaceChildren(...list.map((m) => m.tag));
  // somebody got away: the ride hangs behind them
  const car = esc ? G.escape.model?.() : null;
  if (car) {
    car.g.rotation.y = 1.25;
    car.box = new THREE.Box3().setFromObject(car.g);
    car.g.position.set(3.8, 0.2, -14);
    car.g.scale.setScalar(0.85);
    g.add(car.g);
  }
  const at = spot();
  g.position.set(at.x, at.y, at.z);
  g.rotation.y = at.a;
  G.scene.add(g);
  // the first person gun hangs on the camera, and this is not the moment for it
  const hid = G.cam.children.filter((c) => c.visible && !c.isLight);
  RS.stage = {
    g,
    who: list,
    own,
    hid,
    car,
    at,
    near: G.cam.near,
    light: G.world.env?.hemi.intensity,
    apart: [3, 3, 2.3, 1.65][who.length - 1] || 2.3,
    fog: G.scene.fog && [G.scene.fog.near, G.scene.fog.far],
    t: 0,
    next: 1,
    cheer: list.some((m) => !m.sorry),
    look: 0,
    box: null,
  };
}
export function drop() {
  G.rsHold = false;
  if (!RS.stage) {
    return;
  }
  for (const m of RS.stage.who) {
    m.drop();
  }
  for (const c of RS.stage.hid) {
    c.visible = true;
  }
  for (const m of RS.stage.own) {
    m.geometry.dispose();
    m.material.dispose();
  }
  RS.stage.car?.drop();
  RS.stage.g.removeFromParent();
  if (RS.stage.fog) {
    [G.scene.fog.near, G.scene.fog.far] = RS.stage.fog;
  }
  G.cam.near = RS.stage.near;
  if (G.world.env) {
    G.world.env.hemi.intensity = RS.stage.light;
  }
  G.world.env?.sky.scale.setScalar(1);
  RS.stage = null;
  $('.rs-tags', root).replaceChildren();
  if (G.cam.view) {
    G.cam.clearViewOffset();
    G.cam.updateProjectionMatrix();
  }
}

// what a monke on the stage does: look sorry, its own dance, or one of the four
function moodOf(sorry, dance, i) {
  if (sorry) {
    return { ...SAD };
  }
  return dance ? { play: 'dance', dance } : { ...CHEER[i] };
}
