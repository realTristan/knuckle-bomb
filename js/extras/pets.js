// A small helper that follows, hops, cheers and dozes. It is only a picture: nothing hits it and it changes nothing.
import * as THREE from 'three';
import { pet, ball } from './models.js';

const BAT = 4, NAP = 6;
let snore = null, glass = null;
export function makePet(kind) {
  const g = new THREE.Group(), body = pet(kind), wings = [body.getObjectByName('wing1'), body.getObjectByName('wing-1')];
  snore ||= ball(.1);
  glass ||= new THREE.MeshBasicMaterial({ color: '#d6f4ff', transparent: true, opacity: .65, depthWrite: false });
  const bubble = new THREE.Mesh(snore, glass);
  bubble.position.set(.12, .55, .45); bubble.visible = false;
  g.add(body, bubble);
  let t = Math.random() * 9, hop = 0, cheer = 0, idle = 0, placed = false, y = 0;
  return {
    g, kind,
    cheer() { cheer = 1.3; idle = 0; },
    reset() { placed = false; cheer = idle = hop = 0; },
    // x, z: where it wants to be. base: the floor it should be on there. still: its friend does nothing
    update(dt, x, base, z, still, face) {
      const p = g.position;
      if (!placed || Math.hypot(x - p.x, z - p.z) > 14 || Math.abs(base - y) > 14) { p.set(x, base, z); y = base; g.rotation.y = face; placed = true; }
      t += dt;
      const dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz), go = d > .3;
      idle = still && !go && cheer <= 0 ? idle + dt : 0;
      if (go) {
        const step = Math.min(d, Math.min(20, d * 4) * dt);
        p.x += dx / d * step; p.z += dz / d * step;
        face = Math.atan2(dx, dz);
      }
      g.rotation.y += Math.atan2(Math.sin(face - g.rotation.y), Math.cos(face - g.rotation.y)) * Math.min(1, dt * 9);
      y += (base - y) * Math.min(1, dt * 7);
      const asleep = idle > NAP, fly = kind == BAT;
      // the hop goes on until its feet are down again
      if (go) hop += dt * 11; else if (hop % Math.PI > .15) hop += dt * 11; else hop = 0;
      let up = Math.abs(Math.sin(hop)) * (kind == 1 || kind == 5 ? .18 : .45), sq = 1 + (go ? (Math.abs(Math.sin(hop)) - .5) * .18 : Math.sin(t * 3) * .025);
      body.rotation.set(0, 0, kind == 1 && go ? Math.sin(hop) * .18 : 0);
      if (fly) up = asleep ? 0 : 1.5 + Math.sin(t * 3) * .18;
      if (asleep) { sq = .74 + Math.sin(t * 2) * .05; body.rotation.z = kind == 2 ? 0 : .22; }
      if (cheer > 0) {
        cheer -= dt;
        up += Math.abs(Math.sin(cheer * 9)) * .9;
        body.rotation.y = cheer * 9.66;
      }
      p.y = y + up;
      body.scale.set(2 - sq, sq, 2 - sq);
      if (wings[0]) for (let i = 0; i < 2; i++) wings[i].rotation.y = (i ? -1 : 1) * (asleep ? 1.35 : Math.sin(t * (go || cheer > 0 ? 18 : 11)) * .8);
      bubble.visible = asleep;
      if (asleep) bubble.scale.setScalar(.35 + (t % 2.4) / 2.4 * 1.1);
    },
  };
}
