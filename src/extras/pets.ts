// A small helper that follows, hops, cheers, dozes and goes after people. It is only a picture: nothing hits it and it changes nothing.
// Used by game.ts and extras/locker.ts. The caller calls update() and moves it with the owner. Pet numbers are places
// in LISTS.pet. Careful: a pet is pooled, reset() must clear all it remembers.
import * as THREE from 'three';
import { G } from '../core.ts';
import { pet, ball, PET_PACKS } from './models.ts';
import { here, need } from '../things.ts';

const DUCK = 1,
  BOT = 2,
  BLOB = 3,
  BAT = 4,
  CRAB = 5,
  BALLOON = 6,
  VIPER = 7,
  KRAKEN = 8,
  SUN = 9,
  HAND = 10,
  DOLL = 11,
  NAP = 6,
  CHARGE = 2.2;
// how high the ones that float are
const FLOAT = { [KRAKEN]: 0.3, [SUN]: 0.55, 12: 1.15, 13: 0.4 };
// what each one does when it gets there: how far off it stops, how often it strikes, its noise, its colours
const ATTACKS = [
  null,
  { at: 0.8, every: 0.22, sound: 'duck_quack', colours: ['#ffd21f', '#fff6e6'] },
  { at: 3.5, every: 0.3, sound: 'tap', colours: ['#4be1ff', '#fff'] },
  { at: 0.9, every: 0.55, sound: 'bubble', colours: ['#7cf08a', '#c9ff6a'] },
  { at: 1.1, every: 0.18, sound: 'tap', colours: ['#b58cff', '#ff6aa5'] },
  { at: 0.7, every: 0.2, sound: 'tap', colours: ['#ff8a1e', '#ffcb1f'] },
  { at: 0.5, every: 0.5, sound: 'pop', colours: ['#ff3d7f', '#4be1ff'] },
  { at: 1.5, every: 0.31, sound: 'ex_bite', call: 'ex_hiss', colours: ['#a8ff3d', '#ffd23a'] },
  { at: 1.5, every: 0.4, sound: 'ex_ink', call: 'ex_ink', colours: ['#2a1060', '#3df5ff'] },
  { at: 4.5, every: 0.45, sound: 'ex_flare', call: 'ex_flare', colours: ['#ffd21f', '#ff6a10'] },
  { at: 1, every: 0.53, sound: 'ex_slap', call: 'ex_thumb', colours: ['#a8ff3d', '#8a4aa8'] },
  { at: 0.9, every: 0.3, sound: 'ex_knife', call: 'ex_doll', colours: ['#dfe6f4', '#5ac8ff'] },
  // Paparazzi takes pictures of them
  { at: 2.2, every: 0.55, sound: 'tap', call: 'pop', colours: ['#fff6c8', '#4be1ff'] },
  // Bug buzzes them into pixels
  { at: 1.1, every: 0.28, sound: 'tap', call: 'pop', colours: ['#3df5ff', '#ff3dc8'] },
];
const from = new THREE.Vector3(),
  hit = new THREE.Vector3(),
  vel = new THREE.Vector3();
function strike(kind, p, foe) {
  const A = ATTACKS[kind];
  hit.set(foe.p.x, foe.p.y + (kind == CRAB ? 0.3 : 2), foe.p.z);
  for (let i = 0; i < 5; i++) {
    vel.set(Math.random() * 10 - 5, Math.random() * 7, Math.random() * 10 - 5);
    G.fx?.cube?.({ p: hit, v: vel, s: 0.09 + Math.random() * 0.08, c: A.colours[i & 1], life: 0.5, g: 20 });
  }
  if (kind == BOT) {
    G.fx?.tracer?.(from.set(p.x, p.y + 0.55, p.z), hit, A.colours[0], 1.2);
  }
  if (kind == BLOB || kind == BALLOON) {
    G.fx?.ring?.(hit, 1.4, 0.25, A.colours[0], 0);
  }
  // the prestige ones: venom, ink and a beam of the sun
  if (kind == HAND) {
    G.fx?.ring?.(hit, 1.7, 0.2, A.colours[0], 0);
  }
  if (kind == DOLL) {
    G.fx?.tracer?.(
      from.set(hit.x - 0.7, hit.y + 0.7, hit.z),
      vel.set(hit.x + 0.7, hit.y - 0.7, hit.z),
      A.colours[0],
      0.9,
    );
  }
  if (kind == VIPER) {
    G.fx?.ring?.(hit, 1.6, 0.2, A.colours[0], 0);
    G.fx?.confetti?.(hit, 8);
  }
  if (kind == KRAKEN) {
    G.fx?.explode?.(hit, 1.1, { c: '#5a3dff', c2: '#160a3a' });
    G.fx?.ring?.(hit, 2.4, 0.3, '#3df5ff', 0);
  }
  if (kind == SUN) {
    from.set(p.x, p.y + 0.92, p.z);
    G.fx?.tracer?.(from, hit, '#ff8a14', 3.2);
    G.fx?.tracer?.(from, hit, '#fff6a8', 1.4);
    G.fx?.explode?.(hit, 1.3);
  }
  G.audio?.play?.(A.sound, { p: hit, vol: 0.45, pitch: 1.2 + Math.random() * 0.4 });
}
let snore = null,
  glass = null;
// how high the small ones are at the top of a go at somebody. beat: 0 to 1, how far into the peck or pounce
function diveHeight(kind: number, beat: number) {
  if (kind == BAT) {
    return 2.2;
  }
  if (kind == CRAB) {
    return 0.05;
  }
  if (kind == BALLOON) {
    return 1.8 + beat * 1.2;
  }
  return kind == BLOB ? beat * 2 : 0.5 + beat;
}
/** One pet of kind i. */
export function makePet(kind) {
  const g = new THREE.Group(),
    body = pet(kind),
    wings = [body.getObjectByName('wing1'), body.getObjectByName('wing-1')];
  snore ||= ball(0.1);
  glass ||= new THREE.MeshBasicMaterial({ color: '#d6f4ff', transparent: true, opacity: 0.65, depthWrite: false });
  const bubble = new THREE.Mesh(snore, glass);
  bubble.position.set(0.12, 0.55, 0.45);
  bubble.visible = false;
  g.add(body, bubble);
  let t = Math.random() * 9,
    hop = 0,
    cheer = 0,
    idle = 0,
    placed = false,
    y = 0,
    foe = null,
    charge = 0,
    next = 0,
    taunt = 0;
  const own = body.userData.own,
    noise = (n) => G.audio?.play?.(n, { p: g.position, vol: 0.3 });
  return {
    g,
    kind,
    // its friend is looking its way (game.js, the locker)
    seen: false,
    cheer() {
      cheer = 1.3;
      idle = 0;
      if (kind < VIPER) {
        return;
      }
      const p = { x: g.position.x, y: g.position.y + 1, z: g.position.z };
      G.fx?.ring?.(p, kind == SUN ? 4 : 2.4, 0.35, ATTACKS[kind].colours[0], 0);
      if (kind != DOLL) {
        G.fx?.confetti?.(p, 24);
      }
      G.audio?.play?.(ATTACKS[kind].call, { p, vol: 0.5 });
    },
    // go for somebody: anything with a place p
    attack(who) {
      foe = who;
      charge = CHARGE;
      next = 0;
      idle = cheer = 0;
    },
    get busy() {
      return charge > 0;
    },
    reset() {
      placed = false;
      cheer = idle = hop = charge = taunt = 0;
      foe = null;
    },
    // x, z: where it wants to be. base: the floor it should be on there. still: its friend does nothing
    update(dt, x, base, z, still, face) {
      const p = g.position;
      if (!placed || Math.hypot(x - p.x, z - p.z) > 14 || Math.abs(base - y) > 14) {
        p.set(x, base, z);
        y = base;
        g.rotation.y = face;
        placed = true;
      }
      t += dt;
      let near = false;
      if (charge > 0) {
        charge -= dt;
        const A = ATTACKS[kind],
          fx = foe.p.x - p.x,
          fz = foe.p.z - p.z,
          far = Math.hypot(fx, fz);
        near = far < A.at + 0.2;
        // it stops just short, and the bat goes round their head
        const round = kind == BAT && near ? t * 9 : null;
        if (round == null) {
          x = foe.p.x - (fx / (far || 1)) * A.at;
          z = foe.p.z - (fz / (far || 1)) * A.at;
        } else {
          x = foe.p.x + Math.cos(round) * 1.1;
          z = foe.p.z + Math.sin(round) * 1.1;
        }
        base = foe.p.y;
        face = Math.atan2(fx, fz);
        if (near && (next -= dt) <= 0) {
          next = A.every;
          strike(kind, p, foe);
        }
        if (charge <= 0 || foe.alive === false) {
          charge = 0;
          foe = null;
          if (own) {
            taunt = 1.7;
            noise('ex_tut');
          } else {
            cheer = 1;
          }
        }
      }
      const dx = x - p.x,
        dz = z - p.z,
        d = Math.hypot(dx, dz);
      // the doll does not move a hair while it is watched, unless it is left far behind
      const go = d > 0.3 && !(kind == DOLL && this.seen && charge <= 0 && d < 7);
      taunt = go || charge > 0 ? 0 : taunt - dt;
      idle = still && !go && cheer <= 0 ? idle + dt : 0;
      if (go) {
        const step = Math.min(d, Math.min(20, charge > 0 ? 8 + d * 4 : d * 4) * dt);
        p.x += (dx / d) * step;
        p.z += (dz / d) * step;
        face = Math.atan2(dx, dz);
      }
      if (!(kind == DOLL && this.seen && !go && charge <= 0)) {
        g.rotation.y += Math.atan2(Math.sin(face - g.rotation.y), Math.cos(face - g.rotation.y)) * Math.min(1, dt * 9);
      }
      y += (base - y) * Math.min(1, dt * (charge > 0 ? 12 : 7));
      const asleep = idle > NAP,
        fly = kind == BAT;
      // the hop goes on until its feet are down again
      if (go) {
        hop += dt * 11;
      } else if (hop % Math.PI > 0.15) {
        hop += dt * 11;
      } else {
        hop = 0;
      }
      let up = Math.abs(Math.sin(hop)) * (kind == 1 || kind == 5 ? 0.18 : 0.45),
        sq = 1 + (go ? (Math.abs(Math.sin(hop)) - 0.5) * 0.18 : Math.sin(t * 3) * 0.025);
      body.rotation.set(0, 0, kind == 1 && go ? Math.sin(hop) * 0.18 : 0);
      if (fly) {
        up = asleep ? 0 : 1.5 + Math.sin(t * 3) * 0.18;
      }
      // in the fight: pecks, pounces and bonks
      if (near && !asleep) {
        const beat = Math.abs(Math.sin(t * 14));
        up = diveHeight(kind, beat);
        body.rotation.x = kind == DUCK ? beat * 0.6 : 0;
      }
      // the grand ones move their own parts
      const move = body.userData.move;
      if (move) {
        const float = FLOAT[kind];
        up = 0;
        if (float != null) {
          up = asleep ? 0.05 : float + Math.sin(t * 2.4) * 0.13 + (near ? 0.5 : 0);
        }
        sq = 1 + Math.sin(t * 2.6) * 0.012;
        body.rotation.set(0, 0, 0);
        move(t, { go, near, cheer, asleep, taunt, idle, dt, seen: this.seen, play: noise });
        // its mesh may still be on the way
        const pack = body.userData.pack || 'pres';
        body.visible = here(pack) || !need(pack);
      } else {
        body.visible = here(...PET_PACKS) || !need(...PET_PACKS);
      }
      if (asleep && !move) {
        sq = 0.74 + Math.sin(t * 2) * 0.05;
        body.rotation.z = kind == 2 ? 0 : 0.22;
      }
      if (cheer > 0) {
        cheer -= dt;
        if (!own) {
          up += Math.abs(Math.sin(cheer * 9)) * (kind == VIPER ? 0.25 : 0.9);
        }
        if (!own) {
          body.rotation.y = kind == VIPER ? Math.sin(cheer * 8) * 0.6 : cheer * 9.66;
        }
      }
      p.y = y + up;
      body.scale.set(2 - sq, sq, 2 - sq);
      if (wings[0]) {
        for (let i = 0; i < 2; i++) {
          wings[i].rotation.y = (i ? -1 : 1) * (asleep ? 1.35 : Math.sin(t * (go || cheer > 0 ? 18 : 11)) * 0.8);
        }
      }
      bubble.position.y = move ? 1.6 : 0.55;
      bubble.visible = asleep && !own;
      if (asleep) {
        bubble.scale.setScalar(0.35 + ((t % 2.4) / 2.4) * 1.1);
      }
    },
  };
}
