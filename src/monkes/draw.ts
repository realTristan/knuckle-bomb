// One monke, once a frame: where it stands and how it is turned (drawOne), which pose and what the gun does (animate),
// what is drawn around it (effects), its name and health (drawTag). pop and show run instead while it dies.
// Order in drawOne matters: every branch that tips or stretches the body must put rotation and scale back when it ends.
// A new status effect shows up here (fxOf for the pose, effects for the tint or shell), and in status/traits.ts so
// the replay and photo mode know it. The replay draws its stand-ins through the same effects().
import * as THREE from 'three';
import { clamp, rr } from '../core.ts';
import { feed } from '../skins/i.live.ts';
import { MORE } from '../guns/index.ts';
import { STYLES, styleOf, titleOf } from '../names.ts';
import { danceKey } from '../extras/list.ts';
import { on, B, G, play, WHITE, camP, C, camF, A, ICE, HOT, Q, X, TEAM, E, topOf } from './common.ts';
import { closeness } from './body.ts';
import { wideOf, tallOf } from '../weapons/util.ts';
import { tags } from './tags.ts';
import { put, flames, rings, ices, bubbles } from './shared.ts';
import { burst, pay, endShow, revive } from './events.ts';
import { downed, unseen } from '../status/traits.ts';
import { heard } from './remote.ts';

const motion = { act: 9, k: -1, t: 0, dt: 0, fire: false, charge: 0, first: false };
// what moves the parts of a gun
/** what is told to the animator every frame, see anim.ts. One object, reused for every monke */
const state: Record<string, any> = {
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
};
const CRAWL = new THREE.Vector3(0, 5, 0);
// how coarse: 0 close, 3 far away
const levelFor = (d, rank) => {
  if (d > 30) {
    return d > 50 ? 3 : 2;
  }
  return d > 16 || rank > 3 ? 1 : 0;
};
// detail by distance. rank 0 is the closest monke
export function detail(m, rank) {
  const l = levelFor(m.d, rank),
    lod = l + (rank ? 10 : 0) + (m.near < 0.99 ? 20 : 0);
  if (lod == m.lod && m.lodGun == m.gun) {
    return;
  }
  m.lod = lod;
  m.lodGun = m.gun;
  for (const o of m.inks) {
    o.visible = l < 3 && m.near > 0.99;
  } // the outline cannot fade and would fill the view
  for (const o of m.gunInk) {
    o.visible = l < 1;
  }
  for (const o of m.gear) {
    o.visible = !rank && l < 1;
  }
}
function tint(m, c, k) {
  m.u.uF.value = k;
  if (k) {
    m.u.uC.value.copy(c);
  }
}
function ended(m, p, k, sc) {
  const a = on(p, k);
  if (m.was[k] && !a) {
    B.copy(m.vis).y += 1.4 * sc;
    if (k == 'ice') {
      G.fx?.ice?.(B);
    } else {
      G.fx?.bubblepop?.(B, 1.6 * sc);
    }
    play(k, { p: B, vol: 0.7 });
    m.anim.pop(8);
  }
  m.was[k] = a;
  return a;
}
function pop(m, p, dt, sc) {
  if (m.popped) {
    m.g.visible = false;
    return;
  }
  if (m.end) {
    return show(m, p, dt, sc);
  }
  m.dying += dt;
  const k = Math.min(1, m.dying / 0.1);
  m.at.y += dt * 3;
  m.at.addScaledVector(m.dir, dt * 9 * m.force);
  m.g.position.copy(m.at);
  m.vis.copy(m.at);
  m.near = m.u.uA.value = closeness(m, sc);
  m.g.scale.setScalar(sc);
  Object.assign(state, { v: p.v, move: 'air', gun: p.w, scale: sc, fx: null, play: null, fire: false });
  m.anim.update(dt, state);
  tint(m, WHITE, k * 0.75);
  if (k >= 1) {
    burst(m, p);
  }
}
function show(m, p, dt, sc) {
  // the last hit of a duel is in slow motion, but a show has to be over before everybody is back
  const e = dt && Math.max(dt, 0.6 * G.raw);
  m.dying += e;
  m.vis.copy(m.g.position);
  m.d = camP.distanceTo(m.vis);
  m.near = closeness(m, sc);
  tint(m, WHITE, Math.max(0, 0.8 - m.dying * 7));
  if (m.dying > 0.1) {
    pay(m, p);
  }
  if (!m.end.step(e, m.near)) {
    endShow(m);
  }
}
// the snapshot says how somebody moves. Without one it is read off jet and ground
const moveOf = (p, ride) => {
  if (ride) {
    return 'ride';
  }
  if (p.move && p.move != 'ride') {
    return p.move;
  }
  if (p.jet) {
    return 'jet';
  }
  return p.ground ? 'ground' : 'air';
};
// the state that takes over the pose, the strongest first
export const fxOf = (p, ice, bub) => {
  if (ice) {
    return 'ice';
  }
  if (bub) {
    return 'bubble';
  }
  if (on(p, 'dance')) {
    return 'dance';
  }
  return p.stun > 0.3 ? 'stun' : null;
};
// how far a reload is, 0 to 1, or -1. Mine from the weapons, others from what their owner told
const reloadOf = (m, p) => {
  if (G.mine(p)) {
    return G.weapons?.reloading?.(p) ?? -1;
  }
  return m.reload ? clamp((G.time - m.reload.at) / m.reload.len, 0, 1) : -1;
};
export function layDown(g, sc) {
  g.rotation.order = 'YXZ';
  g.rotation.x = -Math.PI / 2;
  g.position.y += 0.45 * sc;
}
// head over heels around the same middle, k 0 to 1
export function turnOver(g, sc, k) {
  g.rotation.order = 'YXZ';
  g.rotation.x = Math.PI * k;
  g.position.y += 1.45 * sc * (1 - Math.cos(Math.PI * k));
}
// each player, each frame
export function drawOne(m, p, dt, raw) {
  const ride = G.vehicles?.of?.(p.id) || null,
    me = p.id === G.me,
    sc = (p.scale || 1) * (G.mode == 'horror' ? p.loom || 1 : 1);
  // back, and the 'spawn' that says so never came (a guest who joined mid respawn, a host change)
  if (m.popped && p.alive) {
    revive(m);
  }
  if (m.dying) {
    return pop(m, p, dt, sc);
  }
  if (!p.alive) {
    m.g.visible = false;
    return;
  }
  // glide over small corrections when something else moves p
  if (m.fresh || G.mine(p) || m.buf.length || m.vis.distanceToSquared(p.p) > 30) {
    m.vis.copy(p.p);
  } else {
    m.vis.lerp(p.p, 1 - Math.exp(-raw * 22));
  }
  // a ledge lifts the body at once, the picture follows smoothly
  const rise = p.p.y - m.lastY;
  if (m.fresh || !p.ground || ride) {
    m.step *= Math.exp(-raw * 30);
  } else if (Math.abs(rise) < 1.6) {
    m.step -= rise - clamp(rise, -raw * 13, raw * 13);
  }
  m.lastY = p.p.y;
  m.step = clamp(m.step * Math.exp(-raw * 14), -1.3, 1.3);
  m.vis.y += m.step;
  m.fresh = false;
  m.g.visible = (!me || !!ride || !!p.third) && !ride?.hideRider && !G.horror?.in?.(p.id);
  m.d = camP.distanceTo(m.vis);
  // ice and bubbles burst when they end
  const ice = ended(m, p, 'ice', sc),
    bub = ended(m, p, 'bubble', sc),
    burn = on(p, 'burn');
  if (!m.g.visible) {
    return;
  }
  m.g.position.copy(m.vis);
  const yaw = Number.isFinite(ride?.seatYaw) ? ride.seatYaw : p.yaw;
  m.g.rotation.y = yaw + Math.PI;
  // down in Zombies: flat on the back, until somebody lifts them
  const flat = downed(p);
  if (G.mode == 'zombie') {
    m.g.rotation.order = 'YXZ';
    m.g.rotation.x = 0;
    if (flat) {
      layDown(m.g, sc);
    }
  }
  // falling up (guns/h.js)
  m.flip = (m.flip || 0) + ((on(p, 'lift') ? 1 : 0) - (m.flip || 0)) * Math.min(1, dt * 9);
  if (m.flip > 0.005) {
    turnOver(m.g, sc, m.flip);
    m.flipped = true;
  } else if (m.flipped) {
    m.flipped = false;
    m.g.rotation.x = 0;
  }
  m.g.scale.setScalar(sc);
  if (G.mode == 'horror' && p.thin) {
    const wide = wideOf(p);
    m.g.scale.set(wide, tallOf(p), wide);
  } // monsters are pulled long or wide
  m.near = Math.min(me && !ride ? 1 : closeness(m, sc), G.powers?.haze(p) ?? 1);
  m.u.uA.value = m.near;
  if (m.near <= 0) {
    m.g.visible = false;
  }
  // just arriving: out of the crate, down from the parachute
  const come = G.extras?.off(p.id);
  if (come) {
    const s = Math.sin(m.g.rotation.y),
      c = Math.cos(m.g.rotation.y);
    m.g.position.x += (come.x * c + come.z * s) * sc;
    m.g.position.y += come.y * sc;
    m.g.position.z += (come.z * c - come.x * s) * sc;
    m.g.rotation.y += come.turn;
    if (come.hide) {
      m.g.visible = false;
    }
    // some are pulled long and thin, or tip over
    m.g.scale.x *= come.thin;
    m.g.scale.z *= come.thin;
    m.g.scale.y *= come.tall;
  }
  if (come?.lean) {
    m.g.rotation.order = 'YXZ';
    m.g.rotation.x = come.lean;
    m.leaned = true;
  } else if (m.leaned) {
    m.leaned = false;
    m.g.rotation.x = 0;
  }
  B.copy(m.vis).y += 1.5 * sc;
  const ahead = C.subVectors(B, camP).dot(camF);
  m.seen = m.d < 9 || ahead > m.d * 0.4;
  m.shot -= dt;
  m.fl = Math.max(0, m.fl - raw * 9);
  let move = moveOf(p, ride);
  if (!me && dt) {
    heard(m, p, move, raw);
  }
  // src/player.ts calls a run along a wall 'climb' too. Only a run is this fast: legs going, gun up, leaning off the wall
  let lean = 0;
  if (move == 'climb' && Math.hypot(p.v.x, p.v.z) > 6.8) {
    move = 'ground';
    const wall = (s) => G.world?.solid?.(p.p.x + Math.cos(yaw) * s, p.p.y + 1.2 * sc, p.p.z - Math.sin(yaw) * s);
    if (m.seen) {
      if (wall(1)) {
        lean = -0.32;
      } else if (wall(-1)) {
        lean = 0.32;
      }
    }
  }
  m.lean = (m.lean || 0) + (lean - (m.lean || 0)) * Math.min(1, raw * 12);
  m.g.rotation.z = m.lean;
  // the arm that grabs walls. Bots and remote players bring p.grab too
  if (p.grab && !m.grab && move == 'air' && m.seen && !me) {
    m.g.updateWorldMatrix(true, true);
    m.anim.fling(A.copy(p.grab));
  }
  m.grab = !!p.grab;
  if (m.seen) {
    animate(m, p, { ride, yaw, move, sc, ice, bub, come, flat, dt });
  }
  effects(m, p, { move, sc, ice, bub, burn, dt });
}
// runs only while the monke can be seen: the pose, the gun and its moving parts, footsteps
function animate(m, p, { ride, yaw, move, sc, ice, bub, come, flat, dt }) {
  const me = p.id === G.me;
  state.v = p.v;
  state.yaw = yaw;
  state.pitch = p.pitch;
  state.move = move;
  state.scale = sc;
  state.gun = ride ? null : p.w;
  state.fire = !!p.firing || m.shot > 0;
  state.steer = ride ? (ride.steer ?? p.steer ?? 0) : 0;
  state.fx = fxOf(p, ice, bub);
  state.play = null;
  state.dance = null;
  state.beat = G.audio?.beat;
  if (G.phase == 'results') {
    // three on the podium are happy, the rest are not
    const at = G.rules?.results?.ranks?.findIndex((r) => r.id == p.id) ?? -1;
    state.fx = null;
    if (move == 'ground' && Math.hypot(p.v.x, p.v.z) < 2) {
      state.play = at >= 0 && at < 3 ? 'victory' : 'sad';
    }
    // the winner does the dance they brought
    if (at == 0 && state.play == 'victory' && (state.dance = danceKey(p.look.dance))) {
      state.play = 'dance';
    }
  }
  // crawling: he climbs along the air
  if (come?.crawl) {
    state.move = 'climb';
    state.v = CRAWL;
    state.gun = null;
    state.pitch = come.look;
  }
  // some arrive down on one knee
  if (come?.kneel) {
    state.play = 'dance';
    state.dance = 'kneel';
    state.fx = null;
    state.gun = null;
  }
  m.anim.hold.visible = m.anim.hold2.visible = !ride && !flat && m.near > 0.5;
  m.body.still = m.d > (G.low ? 14 : 45);
  // first seen while time stands (photo mode): never posed since the spawn, he would hang up in the air in his drop in
  if (!dt && !m.posed) {
    m.anim.revive();
    for (let i = 0; i < 30; i++) {
      m.anim.update(1 / 30, state);
    }
  }
  m.posed = true;
  m.anim.update(dt, state);
  // what the owner of somebody else told (see onAct). My own reloads I know for myself
  const R = m.reload,
    D = m.pull;
  if (R && (R.w !== p.w || G.time > R.at + R.len)) {
    m.reload = null;
  }
  if (D && (D.w !== p.w || !p.alive || G.time > D.at + D.len + 0.3)) {
    m.pull = null;
  }
  const rel = reloadOf(m, p);
  if (rel >= 0 && !m.rel) {
    m.anim.reload((G.mine(p) ? G.weapons.defs[p.w]?.rel || 1 : m.reload.len) * (1 - rel));
  }
  m.rel = rel >= 0;
  const charge = m.pull ? clamp((G.time - m.pull.at) / m.pull.full, 0, 1) : 0;
  if (m.gun && m.d < 40) {
    if (m.gun.spin) {
      m.spin += ((state.fire ? 34 : 0) - m.spin) * Math.min(1, dt * 7);
      m.gun.spin.rotation.z += m.spin * dt;
    }
    const mv = m.gun.moving.length && MORE[p.w]?.move;
    if (mv) {
      motion.t = G.time;
      motion.dt = dt;
      motion.fire = state.fire;
      motion.k = rel;
      motion.first = false;
      motion.charge = charge;
      m.hot[0] += dt;
      m.hot[1] += dt;
      motion.act = m.hot[0];
      mv(m.gun.parts, motion);
      if (m.gun.second) {
        motion.act = m.hot[1];
        mv(m.gun.second.parts, motion);
      }
    }
    if (m.gun.live) {
      feed(m.gun, p, rel, state.fire);
    }
    if (m.gear[0]?.visible) {
      m.gun.animate?.(G.time);
    }
  }
  if (m.anim.step && dt && sc > 1.5) {
    play('land', { p: m.vis, vol: me ? 0.5 : 0.8, own: me });
    G.fx?.shake?.(0.22 * clamp(1 - m.d / 30, 0, 1));
  } else if (m.anim.step && dt && !me && m.d < 24 && m.anim.spd > 5) {
    play('step', { p: m.vis, vol: 0.35 });
  }
}
// everything around a body that is drawn: flash and tint, jet flames, team ring, ice and bubble shells, trails
export function effects(m, p, { move, sc, ice, bub, burn, dt, side = sideOf(p) }) {
  // nothing beside an invisible body: ring, shells, flames, trails would all give him away
  const bare = unseen(p);
  if (m.fl > 0.02) {
    tint(m, WHITE, m.fl * 0.85);
  } else if (ice) {
    tint(m, ICE, 0.45);
  } else if (burn) {
    tint(m, HOT, 0.3 + 0.2 * Math.sin(G.time * 31));
  } else if (p.safe > G.time) {
    tint(m, WHITE, 0.25 + 0.2 * Math.sin(G.time * 22));
  } else {
    tint(m, WHITE, 0);
  }

  if (!bare && move == 'jet' && m.seen && m.near > 0.5) {
    const ch = m.body.bones.chest,
      r = m.body.rest.chest;
    ch.updateWorldMatrix(true, false);
    ch.getWorldQuaternion(Q);
    for (let i = -1; i < 2; i += 2) {
      // flames hang from the two nozzles on the back
      A.set(i * 0.28, 0.64 - r.y, -0.62 - r.z).applyMatrix4(ch.matrixWorld);
      put(flames, X.compose(A, Q, C.set(sc, sc * rr(0.7, 1.3), sc)));
    }
    G.fx?.trail?.('jet', A);
  }
  if (bare) {
    return;
  }
  if (side >= 0 && p.alive) {
    A.copy(m.vis).y += 0.06;
    put(rings, X.compose(A, Q.identity(), C.setScalar(sc)));
    rings.setColorAt(rings.count - 1, TEAM[side]);
    rings.instanceColor.needsUpdate = true;
  }
  if (ice && m.near > 0) {
    put(ices, X.compose(m.vis, Q.setFromEuler(E.set(0, p.yaw, 0)), C.setScalar(sc)));
  }
  if (bub) {
    const w = Math.sin(G.time * 6) * 0.04;
    B.copy(m.vis).y += 1.5 * sc;
    put(bubbles, X.compose(B, Q.identity(), C.set(sc * (1 + w), sc * (1 - w), sc * (1 + w))));
  }
  if (!dt) {
    return;
  }
  if (burn) {
    A.copy(m.vis).y += rr(0.4, 2.4) * sc;
    G.fx?.trail?.('flame', A);
  }
  if (move == 'slide') {
    G.fx?.trail?.('slide', m.vis, p.v);
  }
  if (p.golden) {
    A.copy(m.vis).y += 3.4 * sc;
    G.fx?.trail?.('golden', A);
  }
}
export const sideOf = (p) => (G.variants.sides ? G.variants.team(p) : -1);
// after drawOne: name and health, hidden behind walls
export function drawTag(m, p) {
  const title = titleOf(p.look.title);
  const cre = p.look.cre > 0 && !p.bot;
  if (m.name !== p.name || m.title !== title || m.cre !== cre || m.slot < 0) {
    m.cre = cre;
    m.name = p.name;
    m.title = title;
    m.slot = tags.take(p.name, title, m.slot, cre);
  }
  const hp = clamp(p.hp / (p.maxHp || 100), 0, 1);
  m.lag = hp > m.lag ? hp : m.lag + (hp - m.lag) * Math.min(1, G.raw * 4);
  // dummies stand in rows: only near ones and hurt ones are named, or the names lie over each other
  const far = p.dummy && hp >= 1 ? 16 : 42,
    // 2v2 and 3v3: the names of team mates are read through walls, at any distance
    mate = !!G.variant?.rounds && !!G.self() && !G.variants.foe(G.self(), p);
  m.see +=
    ((mate || (m.clear && m.d < (G.horror?.on ? G.horror.tag(p) : far) && !G.powers?.hidden(p)) ? 1 : 0) - m.see) *
    Math.min(1, G.raw * 9);
  if (p.id === G.me || !m.g.visible || m.dying || m.slot < 0 || m.see < 0.03 || G.photo?.on || G.screen == 'results') {
    return;
  }
  const y = topOf(p) * (p.scale || 1) + 0.25 + (p.crown ? 1.15 : 0) + (p.golden ? 1 : 0);
  tags.put(
    m.vis.x,
    m.vis.y + y,
    m.vis.z,
    m.slot,
    hp,
    m.lag,
    m.see,
    G.variants.sides && G.variants.team(p) >= 0 ? STYLES.length + G.variants.team(p) : styleOf(p.look.tag),
  );
}
