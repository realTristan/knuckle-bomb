// Every screen: words, sounds and rings for a step, the crown on the leader, beams on plunger holders.
import * as THREE from 'three';
import { PAL } from '../../core.ts';
import { crownMesh } from '../tower.ts';
import {
  el,
  G,
  X,
  HOOK,
  gunName,
  A,
  oneOf,
  OOPS,
  stepOf,
  LEADS,
  king,
  bestStep,
  setKing,
  kit,
  setKit,
} from './state.ts';
import { leader } from './steps.ts';

// ---------- every page ----------
function bump(c) {
  if (!el) {
    return;
  }
  el.box.classList.remove('up', 'down');
  void el.box.offsetWidth;
  el.box.classList.add(c);
}
// the line under the new gun's name, by how the step up was earned
const WHY_UP: Record<string, string> = {
  leader: 'Leader down, two up',
  double: 'Catching up, two up',
  pity: 'A free one',
};
// how the leader is called on my screen
export function nameOf(p) {
  if (!p) {
    return '';
  }
  return p.id == G.me ? 'You' : p.name;
}
// Words and sparks when my gun goes up
export function mineUp(p, n, k) {
  bump('up');
  X.sound('levelup');
  if (n < HOOK) {
    X.say(gunName(n), WHY_UP[k] || '');
  }
  A.copy(p.p).y += 0.3;
  G.fx?.ring?.(A, 3, 0.35, PAL.yel, 1);
  A.y += 2.5;
  G.fx?.confetti?.(A, 14);
  G.fx?.punch?.(0.25);
}
// The same when it goes down
export function mineDown(k) {
  bump('down');
  G.ui?.toast?.(oneOf(OOPS[k] || OOPS.fall), PAL.pink);
  X.sound('boing');
  X.sound('lose');
  G.fx?.shake?.(0.35);
}
// the last gun is everybody's business
export function hooked(p) {
  X.say('Golden plunger', p.id == G.me ? 'One hook wins' : 'Stop ' + p.name);
  G.audio?.play?.('siren', { own: 1 });
  A.copy(p.p).y += 1;
  G.fx?.ring?.(A, 9, 0.6, PAL.yel, 1);
}
// The fireworks for the winner
export function won(p) {
  X.say(p.id == G.me ? 'You win' : p.name + ' wins', 'Plunged');
  for (let i = 0; i < 5; i++) {
    A.set(p.p.x + Math.cos(i * 1.26) * 5, p.p.y + 2 + (i % 3) * 2, p.p.z + Math.sin(i * 1.26) * 5);
    G.fx?.explode?.(A, 3.5);
    G.fx?.confetti?.(A, 40);
  }
  G.fx?.shake?.(0.6);
  X.sound('crown');
}
// Moves the crown when somebody clearly leads
export function newLeader() {
  const p = leader();
  if (!p || stepOf(p.id) < LEADS || p.id == king || stepOf(p.id) <= bestStep(p.id)) {
    return;
  }
  setKing(p.id);
  // the crown and the row under the guns say who
  X.sound('crown');
}

// a crown over the one in front, a beam on whoever holds the plunger
export function make() {
  if (kit) {
    return kit;
  }
  const geo = new THREE.CylinderGeometry(0.6, 0.6, 40, 12, 1, true).translate(0, 25, 0);
  const mat = new THREE.MeshBasicMaterial({
    color: PAL.yel,
    transparent: true,
    opacity: 0.25,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const beams = [0, 1, 2].map(() => {
    const m = new THREE.Mesh(geo, mat);
    m.userData.shared = true;
    return m;
  });
  const crown = crownMesh();
  crown.scale.setScalar(0.55);
  return setKit({ beams, crown });
}
// Puts the crown and the plunger beams each frame
export function marks() {
  let n = 0;
  for (const p of G.players.values()) {
    if (p.id == G.me || !p.alive || p.dummy || stepOf(p.id) != HOOK || n >= kit.beams.length) {
      continue;
    }
    const m = kit.beams[n++];
    m.visible = true;
    m.position.copy(p.p);
  }
  for (; n < kit.beams.length; n++) {
    kit.beams[n].visible = false;
  }
  const p = king && king != G.me && G.players.get(king);
  kit.crown.visible = !!p && p.alive;
  if (!kit.crown.visible) {
    return;
  }
  kit.crown.position.set(p.p.x, p.p.y + 4.3 * p.scale, p.p.z);
  kit.crown.rotation.y = G.time * 2;
}
