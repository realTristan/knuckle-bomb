// One fight from start() to stop(), and the sign pointing at a friend who is down.
import { makeMark } from '../mark.ts';
import {
  X,
  setXState,
  G,
  setGState,
  M,
  S,
  setSState,
  PI,
  PARTS,
  BIG_EVERY,
  setFlushT,
  parts,
  targets,
  minis,
  atks,
  ARMOUR,
  MINIS,
  down,
  pending,
  setHud,
  P,
  floorOf,
  A,
} from './state.ts';
import { build } from './model.ts';
import { thing, struck, mine, clink } from './targets.ts';
import { pose } from './show.ts';
import { HEART, MECH } from './hud.ts';

// ---------- one fight ----------
export function start(x) {
  setXState(x);
  setGState(x.G);
  if (!M) {
    build();
  }
  const b = G.world.bounds,
    z = -Math.max(0, b.z - 12);
  setSState({
    x: 0,
    z,
    yaw: PI,
    f: PARTS.map(() => 1),
    max: 0,
    lives: 8,
    tx: 0,
    tz: z,
    tyaw: PI,
    began: G.time,
    deadAt: 0,
    stag: 0,
    busy: 0,
    cd: 5,
    shotCd: 4,
    prey: null,
    preyT: 0,
    step: 0,
    stepT: 1,
    sendT: 0,
    walk: 0,
    moving: 0,
    phase: 1,
    paid: false,
    look: null,
    arm: 0,
    leg: 0,
    gun: 0,
    y: 0,
    floor: floorOf(G.world.spawns),
    crouch: 0,
    sized: false,
    big: BIG_EVERY,
    bigs: 0,
    wreck: [],
    wreckT: 0,
    fires: [],
    burnT: 0,
    strikes: new Map(),
    cool: 0,
    word: '',
    wordT: 0,
    boomed: false,
  });
  setFlushT(0);
  X.layer.add(M.root, M.fx);
  M.root.rotation.set(0, 0, 0);
  M.root.visible = true;
  M.head.position.set(0, 4.25, 0);
  M.armL.position.set(3, 3.1, 0);
  M.armR.position.set(-3, 3.1, 0);
  for (const q of parts) {
    q.parent.add(q.o);
    q.o.position.copy(q.home);
    q.o.rotation.set(0, 0, 0);
    q.o.scale.setScalar(1);
    q.o.visible = true;
    q.off = 0;
  }
  targets.length = minis.length = atks.length = 0;
  PARTS.forEach((q, i) =>
    targets.push(
      thing('boss' + i, 'Mech', q.r, false, function (dmg, o) {
        struck(i, this, dmg, o);
      }),
    ),
  );
  ARMOUR.forEach(([, , r], i) =>
    targets.push(
      thing('plate' + i, 'Mech', r, true, function (dmg, o) {
        if (dmg > 0 && mine(o)) {
          clink(this);
        }
      }),
    ),
  );
  for (let i = 0; i < MINIS; i++) {
    const t = thing('mini' + i, 'Helper', 0.95, false, function (dmg, o) {
      struck(10 + i, this, dmg, o);
    });
    t.ghost = false;
    targets.push(t);
    minis.push({ x: 0, z: 0, tx: 0, tz: 0, yaw: 0, hp: 0, was: false, t, bite: 0 });
  }
  for (const q of targets) {
    G.extra.push(q);
  }
  down.clear();
  pending.clear();
  for (const o of [
    ...M.rings,
    ...M.marks,
    ...M.rockets,
    ...M.balls,
    ...M.minis,
    ...M.downs,
    ...M.fires,
    M.beam,
    M.beamIn,
    M.line,
  ]) {
    o.visible = false;
  }
  X.say('Boss raid', 'Shoot it apart');
  pose(0);
}
// Ends the fight and takes everything out again
export function stop() {
  if (!G) {
    return;
  }
  for (const q of targets) {
    q.alive = false;
    const i = G.extra.indexOf(q);
    if (i >= 0) {
      G.extra.splice(i, 1);
    }
  }
  targets.length = atks.length = 0;
  down.clear();
  pending.clear();
  // what is built stays for the next fight, so it is taken out before the layer is thrown away
  M?.root.removeFromParent();
  M?.fx.removeFromParent();
  for (const q of parts) {
    q.o.removeFromParent();
  }
  setSState(null);
  setHud(null);
  sign?.remove();
  sign = null;
  where?.remove();
  where = null;
}
// where the mech is, while it is not on my screen or far off (buildings stand in between)
let where = null;
export function mechSign() {
  where ||= makeMark(MECH, '#ff3048');
  if (S.deadAt) {
    where.off();
    return;
  }
  where.at(A.set(S.x, S.floor + 10, S.z), 0, true);
}

// the way to the nearest friend who is down and needs somebody
let sign = null;
// Points at the nearest downed friend
export function friendSign() {
  const me = G.self();
  let at = null,
    near = 1e9;
  if (me?.alive && !S.deadAt) {
    for (const [id, d] of down) {
      const p = P(id),
        l = Math.hypot(d.x - me.p.x, d.z - me.p.z);
      if (!d.up && id !== me.id && p && !p.alive && !p.bot && l < near) {
        near = l;
        at = d;
      }
    }
  }
  sign ||= makeMark(HEART, '#ff4d7e');
  if (at && near > 2) {
    sign.at(at, 2);
  } else {
    sign.off();
  }
}
