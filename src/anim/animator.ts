// makeAnim: one animator per body. It keeps the springs (squash, flinch, recoil), picks the pose from the state it is
// told, blends poses, then places hips, spine, head, arms, legs and the gun.
// It runs on every screen for every visible monke, so no allocation in update.
// Careful: revive() must reset whatever a new one shot or timer adds, or it carries into the next life.
import * as THREE from 'three';
import type { Animator } from '../types/core.ts';
import {
  V,
  Q,
  PI,
  cos,
  sin,
  cl,
  ss,
  mix,
  A,
  P,
  N,
  TAU,
  HD,
  HP,
  HR,
  AIM,
  CR,
  AIML,
  HA,
  HG,
  FT,
  UP,
} from './channels.ts';
import { NAMES, DANCES, EMOTES, EM_T, IX, RATE, POSES, BEAT } from './poses.ts';
import { holdOf, E, S, pH, qH, qC, qD, pC, pD, q3, qL, qG, gr, pG, hW, hQ, pL } from './holds.ts';
import { frame, qI, T, a1, a2, M_, limb, q2 } from './ik.ts';

// one per body, see anim.ts for how to drive it
export function makeAnim(body: any): Animator {
  const B = body.bones || body.userData?.bones,
    hold = new THREE.Group(),
    hold2 = new THREE.Group();
  body.add(hold, hold2);
  body.rotation.order = 'YXZ';
  // measure the rig once
  const rest: Record<string, any> = {};
  for (const k in B) {
    rest[k] = B[k].position.clone();
  }
  const sideOf = (n) => {
      const r = rest['arm' + n].x < 0 ? 0 : 1;
      return r;
    },
    L = [];
  for (const n of ['L', 'R']) {
    for (const leg of [0, 1]) {
      const i = sideOf(n),
        up = B[(leg ? 'leg' : 'arm') + n],
        mid = B[(leg ? 'shin' : 'fore') + n],
        end = B[(leg ? 'foot' : 'hand') + n],
        u = mid.position.clone(),
        w = end.position.clone(),
        al = u.length(),
        bl = w.length(),
        line = u.clone().add(w).normalize(),
        pole = u.clone().addScaledVector(line, -u.dot(line));
      const want = leg ? V(0, 0, 1) : V(i ? 0.35 : -0.35, -0.1, -1).normalize();
      if (pole.length() < 0.03 || pole.dot(want) < 0) {
        pole.copy(want);
      }
      pole.normalize();
      L[leg * 2 + i] = {
        up,
        mid,
        end,
        al,
        bl,
        ru: frame(Q(), u.clone().normalize(), pole).invert(),
        rw: frame(Q(), w.clone().normalize(), pole).invert(),
        u: u.clone(),
        w: w.clone(),
        dir: w.clone().normalize(),
      };
    }
  }
  const hipY = rest.hips.y,
    armLen = L[0].al + L[0].bl,
    W = new Float32Array(NAMES.length);
  W[0] = 1;
  const ankle = [2, 3].map((i) => rest.hips.clone().add(L[i].up.position).add(L[i].u).add(L[i].w)),
    shoulder = [0, 1].map((i) => L[i].up.position.clone());
  const shY = rest.hips.y + rest.chest.y + shoulder[0].y;
  // the skull is a ball around 2.16 m, the banana suit is taller and wider
  let high = 0;
  body.traverse((o) => {
    const g = o.isMesh && o.geometry;
    if (g) {
      if (!g.boundingBox) {
        g.computeBoundingBox();
      }
      if (o.isSkinnedMesh) {
        high = Math.max(high, g.boundingBox.max.y);
      }
    }
  });
  const tall = high > 3.9,
    bulk = tall ? 1.12 : 0.98,
    skull = V(0, 2.16 - rest.hips.y - rest.chest.y - rest.head.y, 0.05);
  // springs: squash, tilt, flinch x and z, recoil
  const a = {
    body,
    hold,
    hold2,
    gun: null,
    side: 0,
    shotT: 9,
    t: Math.random() * 9,
    pitch: 0,
    look: 0,
    lookTo: 0,
    lookT: 0,
    spd: 0,
    lx: 0,
    lz: 0,
    vy: 0,
    dx: 0,
    dz: 1,
    turn: 0,
    ph: 0,
    duty: 0.5,
    reach: 0.3,
    climbPh: 0,
    swimPh: 0,
    lean: 0,
    soaked: false,
    shakeT: 9,
    steer: 0,
    fireW: 0,
    rest: false,
    armed: false,
    heavy: false,
    landT: 9,
    landK: 1,
    slammed: false,
    floorHand: 0,
    danceK: 0,
    step: 0,
    dying: 0,
    dead: false,
    sq: 0,
    sv: 0,
    tilt: 0,
    tv: 0,
    fx: 0,
    fxv: 0,
    fz: 0,
    fzv: 0,
    rec: 0,
    rv: 0,
    nod: 0,
    nv: 0,
  } as unknown as Animator;
  a.floorHand = -(shY - 0.2);
  let prev = 'ground',
    pvy = 0,
    em = null,
    emT = 0,
    relT = 9,
    relD = 1,
    tossT = 9,
    flT = 9,
    spinT = 9,
    bubT = 0,
    bubW = 0,
    spawnT = 9,
    aimL = 0,
    calm = 9,
    beats = 0;
  const flP = V();
  const spring = (x, v, k, c, e) => {
    a[v] += (-a[x] * k - a[v] * c) * e;
    a[x] += a[v] * e;
  };
  // which pose stands for a state: the dance and the emote states have many
  const poseName = (n, s) => {
    if (n == 'dance') {
      return s.dance || DANCES[a.danceK];
    }
    return n == 'emote' ? em || a.lastEm : n;
  };
  const pole = V();
  a.pop = (k) => {
    a.sv += k;
  };
  a.hit = (x, z, power = 1, head = false) => {
    const th = a.yaw + PI,
      c = cos(th),
      s = sin(th),
      X = c * x - s * z,
      Z = s * x + c * z;
    a.fxv += X * 7 * power;
    a.fzv += Z * 7 * power;
    a.sv -= (head ? 9 : 5) * Math.min(1, power);
    a.tv += X * 7 * power + (Math.random() - 0.5) * 3;
    if (head) {
      a.nv -= 9 * (Z > 0 ? -1 : 1);
    }
  };
  a.recoil = (side = 0) => {
    const k = holdOf(a.gun).k;
    a.side = side;
    a.shotT = 0;
    a.rv += 20 * k;
    a.fzv -= 1.4 * k;
  };
  a.reload = (s) => {
    relT = 0;
    relD = s || 0.9;
  };
  a.toss = () => {
    tossT = 0;
  };
  a.fling = (p, parent) => {
    flP.copy(p);
    (parent || body).worldToLocal(flP);
    flT = 0;
    a.sv += 5;
  };
  a.emote = (n) => {
    if (typeof n === 'number') {
      n = EMOTES[((n % EMOTES.length) + EMOTES.length) % EMOTES.length];
    }
    if (!Object.hasOwn(EM_T, n)) {
      return;
    }
    em = n;
    emT = 0;
    if (n == 'flip') {
      a.sv += 8;
    }
  };
  a.stopEmote = () => {
    em = null;
  };
  a.emoting = () => em;
  a.spawn = () => {
    a.revive();
    spawnT = 0;
  };
  a.die = () => {
    a.dead = true;
    a.dying = 0;
    em = null;
  };
  a.revive = () => {
    a.dead = false;
    a.dying = 0;
    em = null;
    relT = tossT = flT = spinT = spawnT = 9;
    bubW = bubT = 0;
    a.sq = a.sv = a.tilt = a.tv = a.fx = a.fxv = a.fz = a.fzv = a.rec = a.rv = a.nod = a.nv = 0;
    W.fill(0);
    W[0] = 1;
    prev = 'ground';
  };
  a.update = (dt, s) => {
    const e = Math.min(dt, 0.033),
      sc = s.scale || 1,
      mv = s.move || 'ground';
    // a statue (wear_av.js) holds its last pose as long as it stands
    const still =
      body.statue && mv == 'ground' && a.spd < 0.4 && !em && !s.fire && !s.fx && s.play != 'victory' && s.play != 'sad';
    if (!still) {
      a.t += dt;
    }
    const t = a.t;
    a.yaw = s.yaw || 0;
    a.pitch = cl(s.pitch || 0, -1.4, 1.4);
    a.gun = s.gun || null;
    a.steer += ((s.steer || 0) - a.steer) * Math.min(1, dt * 9);
    a.heavy = sc > 1.5;
    a.rest = s.play == 'rest' || !a.gun;
    a.armed = !!a.gun;
    const th = a.yaw + PI,
      c = cos(th),
      sn = sin(th),
      vx = s.v ? s.v.x / sc : 0,
      vz = s.v ? s.v.z / sc : 0;
    a.vy = s.v ? s.v.y : 0;
    const lx = c * vx - sn * vz,
      lz = sn * vx + c * vz,
      sm = Math.min(1, dt * 14);
    a.lx += (lx - a.lx) * sm;
    a.lz += (lz - a.lz) * sm;
    const spd = (a.spd = Math.hypot(a.lx, a.lz));
    if (spd > 0.3) {
      const k = Math.min(1, dt * 12);
      a.dx += (a.lx / spd - a.dx) * k;
      a.dz += (a.lz / spd - a.dz) * k;
    }
    // hips turn into a strafe, backwards included
    const tt =
      cl(a.dz > -0.25 ? Math.atan2(a.dx, Math.max(0.25, a.dz)) : Math.atan2(-a.dx, Math.max(0.25, -a.dz)), -0.8, 0.8) *
      0.75;
    a.turn += (tt - a.turn) * Math.min(1, dt * 9);
    a.fireW += ((s.fire ? 1 : 0) - a.fireW) * Math.min(1, dt * (s.fire ? 20 : 3));
    // pick the pose
    calm = s.fire ? 0 : calm + dt;
    const onG = mv == 'ground',
      gal = onG && calm > 1.1 ? ss(spd, 8.6, 10.4) * ss(a.dz, 0.5, 0.9) : 0;
    if (onG && prev != 'ground' && prev != 'slide' && prev != 'ride' && prev != 'swim') {
      const v = Math.max(0, -pvy);
      a.slammed = prev == 'slam';
      if (v > 3 || a.slammed) {
        a.sv -= Math.min(14, v * 0.7) + (a.slammed ? 4 : 0);
        a.landT = 0;
        a.landK = cl(v / 16, 0.35, 1);
      }
    }
    if ((mv == 'air' || mv == 'jet') && (onGround(prev) || prev == 'swim') && a.vy > 3) {
      a.sq = Math.min(a.sq, -0.24);
      a.sv = Math.max(a.sv + 8, 8);
    } // crouch for a blink, then stretch
    if (mv != 'ground' && a.vy > 15 && pvy < 8) {
      spinT = 0;
      a.sv = Math.max(a.sv, 9);
    } // bounce pad: somersault
    // out of the water: shake it off like a wet dog
    if (mv == 'swim') {
      a.soaked = true;
    } else if (onG && a.soaked) {
      a.soaked = false;
      a.shakeT = 0;
    }
    a.shakeT += dt;
    pvy = a.vy;
    prev = mv;
    a.landT += dt;
    if (em && (emT += dt) > EM_T[em]) {
      em = null;
    }
    if (em && em != 'flip' && (spd > 2.5 || s.fire || !onG)) {
      em = null;
    } // a flip always lands
    let to = 0,
      mixR = 0;
    const fx = s.fx;
    if (fx == 'dance' && W[IX.dance] < 0.01) {
      a.danceK = (Math.random() * DANCES.length) | 0;
    }
    if (a.dead) {
      to = IX.dead;
    } else if (fx && IX[fx] !== undefined) {
      to = IX[fx];
    } else if (s.play && s.play != 'rest') {
      to = IX[s.play] || 0;
    } else if (em) {
      to = IX.emote;
    } else if (mv == 'ride') {
      to = IX.ride;
    } else if (mv == 'slide') {
      to = IX.slide;
    } else if (mv == 'climb') {
      to = IX.climb;
    } else if (mv == 'jet') {
      to = IX.jet;
    } else if (mv == 'slam') {
      to = IX.slam;
    } else if (mv == 'swim') {
      to = Math.hypot(spd, a.vy) > 2 ? IX.swim : IX.tread;
    } else if (mv == 'air') {
      to = a.vy > 1 ? IX.rise : IX.fall;
    } else if ((a.landT < 0.16 && spd < 7) || (a.slammed && a.landT < 0.3)) {
      to = IX.land;
    } else {
      to = IX.run;
      mixR = ss(spd, 0.25, 1.6);
    }
    // stride from real speed, so feet never skate
    a.step = 0;
    if (onG && to != IX.emote) {
      const k = ss(spd, 2, 11);
      a.duty = mix(0.62, 0.3, k);
      a.reach = mix(0.16, 0.48, ss(spd, 0.5, 8));
      if (gal > 0.5) {
        a.duty = 0.27;
        a.reach = 0.5;
      }
      const dist = (2 * a.reach) / a.duty,
        p0 = a.ph;
      a.ph = (a.ph + (spd * dt) / dist) % 1;
      if (spd > 1) {
        const f = (p0 * 2) | 0,
          g = (a.ph * 2) | 0;
        if (f != g) {
          a.step = g ? 1 : -1;
          if (a.heavy) {
            a.sv -= 5;
          }
        }
      }
    }
    if (mv == 'swim') {
      a.swimPh = (a.swimPh + (0.35 + Math.hypot(spd, a.vy) * 0.11) * dt) % 1;
    }
    // face down on the way forward, head first on the way down, on the back when it swims backwards
    let lean = 0;
    if (to == IX.swim) {
      lean =
        (a.dz < -0.3 ? -0.85 : cl(1.2 - Math.atan2(a.vy, spd), -0.15, 2.6) * Math.max(0.4, a.dz)) *
        ss(Math.hypot(spd, a.vy), 1.5, 5);
    }
    a.lean += (lean - a.lean) * Math.min(1, dt * 7);
    if (mv == 'climb') {
      a.climbPh = (a.climbPh + ((Math.hypot(a.vy, spd) + 0.4) * dt) / 1.5) % 1;
    }
    // idle glances
    if (!still && (a.lookT -= dt) < 0) {
      a.lookT = 0.8 + Math.random() * 2.4;
      a.lookTo = Math.random() < 0.45 ? 0 : (Math.random() - 0.5) * (a.rest ? 1.1 : 0.35);
    }
    a.look += (a.lookTo - a.look) * Math.min(1, dt * 7);
    let sum = 0;
    for (let i = 0; i < W.length; i++) {
      let g = 0;
      if (to == IX.run) {
        if (i == 0) {
          g = 1 - mixR;
        } else if (i == 1) {
          g = mixR * (1 - gal);
        } else if (i == 2) {
          g = mixR * gal;
        }
      } else {
        g = i == to ? 1 : 0;
      }
      W[i] += (g - W[i]) * Math.min(1, dt * (g > W[i] ? RATE[i] : RATE[to]));
      if (W[i] < 0.004 && !g) {
        W[i] = 0;
      }
      sum += W[i];
    }
    beats += dt * 2.3;
    if (s.beat !== undefined) {
      const d = ((((s.beat - beats) % 1) + 1.5) % 1) - 0.5;
      beats += d * Math.min(1, dt * 6);
    }
    A.fill(0);
    for (let i = 0; i < W.length; i++) {
      if (W[i]) {
        P.fill(0);
        const n = NAMES[i],
          k_ = poseName(n, s);
        if (k_) {
          // dances run on the beat, an emote from when it began, the rest on the clock of this monke
          const clock = n == 'emote' ? emT : t;
          POSES[k_](a, BEAT[k_] ? beats * BEAT[k_] : clock);
        }
        const w = W[i] / sum;
        for (let j = 0; j < N; j++) {
          A[j] += P[j] * w;
        }
      }
    }
    if (em) {
      a.lastEm = em;
    }
    // body: squash, tilt, tumbles, drop in, death swell
    spring('sq', 'sv', 230, 13, e);
    spring('tilt', 'tv', 120, 11, e);
    spring('fx', 'fxv', 150, 13, e);
    spring('fz', 'fzv', 150, 13, e);
    spring('rec', 'rv', 260, 22, e);
    spring('nod', 'nv', 170, 13, e);
    const q = cl(a.sq, -0.45, 0.45);
    body.scale.set(1 - q * 0.6, 1 + q, 1 - q * 0.6);
    body.position.set(0, 0, 0);
    body.rotation.set(0, 0, cl(-a.tilt * 0.5, -0.7, 0.7));
    bubW += ((to == IX.bubble ? 1 : 0) - bubW) * Math.min(1, dt * 7);
    if (bubW > 0.01) {
      const w = bubW,
        y = 1.35;
      // the tumble starts upright, and ends with the shortest way back
      if (to == IX.bubble) {
        bubT += dt;
      }
      const wrap = (x) => x - TAU * Math.round(x / TAU);
      E.set(wrap(bubT * 1.3) * w, wrap(bubT * 0.7) * w, sin(bubT * 0.9) * 0.8 * w);
      body.rotation.copy(E);
      S.set(0, y, 0).applyEuler(E);
      body.position.set(-S.x, y - S.y, -S.z);
    } else {
      bubT = 0;
    }
    let spin = 0;
    if ((spinT += dt) < 0.62) {
      spin = ss(spinT, 0, 0.62) * TAU;
    }
    if (em == 'flip') {
      const u = cl(emT / 0.8, 0, 1);
      spin = -ss(u, 0.05, 0.95) * TAU;
      body.position.y += sin(u * PI) * 1.5;
    }
    if (Math.abs(a.lean) > 0.01) {
      const y = 1.6; // the shoulders stay at the surface
      body.rotation.x += a.lean;
      body.position.y += y - y * cos(a.lean);
      body.position.z -= y * sin(a.lean);
    }
    if (a.shakeT < 0.75) {
      const k = ss(a.shakeT, 0, 0.1) * (1 - ss(a.shakeT, 0.4, 0.75));
      body.rotation.y += sin(a.shakeT * 46) * 0.3 * k;
      body.rotation.z += sin(a.shakeT * 46 + 1) * 0.07 * k;
      A[HD + 2] += sin(a.shakeT * 46 - 1.2) * 0.5 * k;
    }
    if (spin) {
      const y = 1.3;
      body.rotation.x += spin;
      body.position.y += y - y * cos(spin);
      body.position.z += -y * sin(spin);
    }
    if (spawnT < 0.3) {
      spawnT += dt;
      const k = 1 - cl(spawnT / 0.26, 0, 1);
      body.position.y += k * 7;
      body.scale.x *= 1 - k * 0.3;
      body.scale.z *= 1 - k * 0.3;
      body.scale.y *= 1 + k * 0.45;
      if (k <= 0) {
        spawnT = 9;
        a.sv -= 11;
        a.landT = 0;
        a.landK = 1;
        a.slammed = false;
      }
    }
    if (a.dead) {
      a.dying = Math.min(1, a.dying + dt / 0.1);
      const k = 1 + a.dying * 0.5;
      body.scale.set(k * 1.06, k * 0.96, k * 1.06);
    }
    // spine
    const fbx = cl(a.fz, -0.7, 0.7),
      fbz = cl(-a.fx, -0.7, 0.7);
    pH.set(rest.hips.x + A[HP], hipY + A[HP + 1] + Math.min(0, q) * 0.25, rest.hips.z + A[HP + 2]);
    qH.setFromEuler(E.set(A[HR] + fbx * 0.35, A[HR + 1], A[HR + 2] + fbz * 0.35));
    const aw = A[AIM] * (a.gun ? 1 : 0),
      aim = a.pitch + a.lean; // a body that lies down still aims where it looks
    qC.setFromEuler(
      E.set(A[CR] - aim * 0.3 * aw + fbx * 0.6 - a.rec * 0.1 * aw, A[CR + 1], A[CR + 2] + fbz * 0.6),
    ).premultiply(qH);
    qD.setFromEuler(E.set(A[HD] + a.nod + fbx * 0.3, A[HD + 1], A[HD + 2] + fbz * 0.4));
    B.hips.position.copy(pH);
    B.hips.quaternion.copy(qH);
    B.chest.quaternion.copy(qI.copy(qH).invert()).multiply(qC);
    B.head.quaternion.copy(qI.copy(qC).invert()).multiply(qD);
    pC.copy(rest.chest).applyQuaternion(qH).add(pH);
    if (B.tail) {
      const w = sin(t * (3 + spd * 0.7)) * (0.22 + Math.min(0.25, spd * 0.03));
      B.tail.rotation.set(cl(-a.vy * 0.03 + a.lz * 0.02, -0.5, 0.5), w, 0);
      B.tail2?.rotation.set(0, sin(t * (3 + spd * 0.7) - 1) * 0.4, 0);
    }
    body.live?.(dt, a); // ribbons, parrots and smoke, see wear.js
    pD.copy(rest.head).applyQuaternion(qC).add(pC);
    S.copy(skull).applyQuaternion(qD);
    pD.add(S);
    // gun: aimed from the chest, or carried in the right hand
    const H = holdOf(a.gun),
      gs = H.s,
      rel = relT < relD ? sin(PI * cl(relT / relD, 0, 1)) : 0;
    relT += dt;
    tossT += dt;
    const kR = H.two && a.side ? 0.2 : 1,
      kL = a.side ? 1 : 0.2;
    a.shotT += dt;
    const act = (a.swing ||= { x: 0, y: 0, z: 0, rx: 0, ry: 0, rz: 0 }); // each monke its own: swings keep notes on it
    act.x = act.y = act.z = act.rx = act.ry = act.rz = 0;
    H.act?.(a.shotT, act);
    S.set(H.p[0] + act.x, H.p[1] + act.y - rest.hips.y - rest.chest.y, H.p[2] + act.z - a.rec * 0.14 * kR - rel * 0.08);
    // Careful: long swung things were held across the holder's own face. At rest they lean out to his right
    const out = H.long ? cl((a.shotT - 0.5) * 3, 0, 1) : 0;
    S.x -= 0.2 * out;
    S.applyQuaternion(q3.setFromEuler(E.set(-aim * 0.55, 0, 0)));
    const up = -aim + rel * 0.5 + act.rx,
      hop = Math.max(0, a.rec) * 0.22;
    if (H.two) {
      qL.setFromEuler(E.set(up - hop * kL, -act.ry, -rel * 0.55 - act.rz));
    }
    qG.setFromEuler(E.set(up - hop * kR, act.ry - 0.35 * out, rel * 0.55 + act.rz + 0.55 * out));
    gr.set(H.r[0] * gs, H.r[1] * gs, H.r[2] * gs).applyQuaternion(qG);
    pG.copy(pC).add(S).sub(gr);
    pG.y += sin(a.ph * 2 * TAU) * 0.02 * ss(spd, 1, 8);
    aimL += ((H.one ? 0 : mix(A[AIML], 1, a.fireW * A[AIM])) - aimL) * Math.min(1, dt * 18);
    let wL = 0;
    for (let i = 0; i < 2; i++) {
      const o = HA + i * 3,
        fl = A[HG + i];
      S.copy(shoulder[i]).applyQuaternion(qC).add(pC);
      T.set(A[o], A[o + 1], A[o + 2]);
      if (fl < 1) {
        T.multiplyScalar(mix(armLen / 0.9, 1, fl));
      }
      a1.copy(T).applyQuaternion(qC);
      if (fl > 0) {
        a2.set(T.x + shoulder[i].x, T.y + shY, T.z).sub(S);
        a1.lerp(a2, fl);
      }
      a1.add(S);
      const w = aw * (i ? aimL * (1 - (H.two ? 0 : rel)) : 1);
      if (i) {
        wL = w;
      }
      if (w > 0.001) {
        const g = i ? H.l : H.r;
        gr.set(g[0] * gs, g[1] * gs, g[2] * gs)
          .applyQuaternion(qG)
          .add(pG);
        a1.lerp(gr, w);
      }
      if (i && rel > 0 && !H.two) {
        gr.set(0.2, -0.5, 0.1).add(S);
        a1.lerp(gr, rel * 0.8);
      }
      if (i && tossT < 0.42) {
        const u = tossT / 0.42,
          wu = sin(PI * Math.min(1, u * 1.15 + 0.12));
        if (u < 0.35) {
          gr.set(0.35, 0.35, -0.35);
        } else {
          gr.set(-0.1, mix(0.5, -0.2, (u - 0.35) / 0.65), 0.8);
        }
        gr.add(S);
        a1.lerp(gr, cl(wu * 1.4, 0, 1));
      }
      if (i && flT < 0.4) {
        const u = flT / 0.4,
          wu = u < 0.55 ? 1 : 1 - (u - 0.55) / 0.45;
        gr.copy(flP).sub(S);
        const d = gr.length();
        if (d > 1.35) {
          gr.multiplyScalar(1.35 / d);
        }
        gr.multiplyScalar(u < 0.3 ? 1 : 1 - (u - 0.3) * 1.1).add(S);
        a1.lerp(gr, wu);
      }
      if (w < 1) {
        // keep fists out of the big head, and out of the banana
        gr.subVectors(a1, pD);
        const d = gr.length();
        if (d < bulk && d > 0.01) {
          a2.copy(gr)
            .multiplyScalar(bulk / d)
            .add(pD);
          a1.lerp(a2, 1 - w);
        }
        if (tall && a1.y > 0.9 + A[HP + 1]) {
          const f = cl((1.02 - Math.hypot(a1.x - pC.x, a1.z - pC.z)) * (1 - w), 0, 1);
          gr.set(i ? 1 : -1, 0, 0.35).applyQuaternion(qC);
          a1.addScaledVector(gr, f);
        }
      }
      M_.copy(a1);
      pole.set(i ? 0.55 : -0.55, -0.55, -0.75).applyQuaternion(qC);
      gr.copy(M_);
      limb(L[i], qC, S, gr, pole, i && flT < 0.4 ? 1.5 : mix(1.5, 1.22, w));
      hW[i].copy(T);
      hQ[i].copy(q2);
      L[i].end.quaternion.identity();
    }
    flT += dt;
    for (let i = 0; i < 2; i++) {
      const l = L[i + 2],
        o = FT + i * 4;
      S.copy(l.up.position).applyQuaternion(qH).add(pH);
      gr.set(ankle[i].x + A[o], ankle[i].y + A[o + 1], ankle[i].z + A[o + 2]);
      pole.set(i ? 0.2 : -0.2, 0.1, 1).applyQuaternion(qH);
      limb(l, qH, S, gr, pole, 1.16);
      q3.setFromEuler(E.set(A[o + 3], (i ? 0.14 : -0.14) + A[HR + 1] * 0.4, 0));
      l.end.quaternion.copy(qI.copy(q2).invert()).multiply(q3);
    }
    // the gun follows the hand when it is not aimed
    if (a.gun) {
      if (aw < 0.999) {
        a1.copy(L[0].dir).applyQuaternion(hQ[0]);
        q3.setFromEuler(E.set(-Math.min(1, A[UP]) * 1.35, 0, 0)).premultiply(qC);
        qG.slerp(q3, 1 - aw);
        gr.set(H.r[0] * gs, H.r[1] * gs, H.r[2] * gs).applyQuaternion(qG);
        S.copy(hW[0]).addScaledVector(a1, 0.12).sub(gr);
        pG.lerp(S, 1 - aw);
        const st = ss(A[UP], 1, 1.9);
        if (st > 0) {
          S.set(-0.05, 0.12, -0.78).applyQuaternion(qC).add(pC);
          pG.lerp(S, st);
          q3.setFromEuler(E.set(-0.75, PI / 2, 0)).premultiply(qC);
          qG.slerp(q3, st);
        }
      }
      hold.position.copy(pG);
      hold.quaternion.copy(qG);
      hold.scale.setScalar(gs);
      if (H.two) {
        // the left one sits in the left hand, slung on the other side of the back
        a1.copy(L[1].dir).applyQuaternion(hQ[1]);
        q3.setFromEuler(E.set(-Math.min(1, A[UP]) * 1.35, 0, 0)).premultiply(qC);
        qL.slerp(q3, 1 - wL);
        gr.set(H.r[0] * gs, H.r[1] * gs, H.r[2] * gs).applyQuaternion(qL);
        pL.copy(hW[1])
          .addScaledVector(a1, 0.12 * (1 - wL))
          .sub(gr);
        const st = ss(A[UP], 1, 1.9) * (1 - aw);
        if (st > 0) {
          S.set(0.2, 0.3, -0.78).applyQuaternion(qC).add(pC);
          pL.lerp(S, st);
          q3.setFromEuler(E.set(-0.75, -PI / 2, 0)).premultiply(qC);
          qL.slerp(q3, st);
        }
        hold2.position.copy(pL);
        hold2.quaternion.copy(qL);
        hold2.scale.setScalar(gs);
      }
    }
  };
  const onGround = (m) => m == 'ground' || m == 'slide' || m == 'climb';
  return a;
}
