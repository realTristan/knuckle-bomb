// Horror, the look: the monster as everybody else sees it. Puts the head and hands of its kind (beast.ts) on the monke,
// and moves them: breathing, lunge, swipe, scream. Called every frame by look.ts update.
// Careful: undress() must undo all that makeBeast and monster() change on the body, it is a player's own monke.
import { L, S, FUR, A, K, Q, E, PV, SV } from './shared.ts';
import { makeSet, takeOff, HEADS, putOn, PAW } from '../beast.ts';
import { MONSTERS } from '../monsters.ts';
import { clamp } from '../../core.ts';
import * as THREE from 'three';
import { pose } from '../../guns/melee.ts';

// ---------- the monster ----------
// The monke it was, gone dark, with a sculpted head over its own, something on its back and, for three of them, long hands
// made the first time somebody is it
function wardrobe(kind) {
  let w = L.beast.made[kind];
  if (w) {
    return w;
  }
  w = L.beast.made[kind] = makeSet(kind);
  for (const o of [w.head, w.back, ...w.hands]) {
    o.traverse((q) => {
      q.frustumCulled = false;
    });
  }
  return w;
}
// The models of one monster kind, made once.
export const makeBeast = () => ({ made: {}, on: null, body: null, shut: 0, jaw: 0 });
// Take the monster parts off a player again.
export function undress() {
  if (!L.beast.body) {
    return;
  }
  takeOff(L.beast.on, L.beast.body);
  if (L.beast.body.hat) {
    L.beast.body.hat.visible = true;
  }
  if (L.beast.body.jet) {
    L.beast.body.jet.visible = true;
  }
  L.beast.body = L.beast.on = null;
}
// how far the mouth of the monster should be open: 0 closed, 1 as far as it goes
function jawTarget(kind, t, dazed, yell, biting) {
  if (dazed) {
    return 0.22 + Math.sin(t * 38) * 0.18;
  }
  if (yell) {
    return 0.95 + Math.sin(t * 50) * 0.05;
  }
  if (biting) {
    return 0.8;
  }
  if (kind == 'puppet') {
    return Math.sin(t * 2.3) > 0.8 ? 0.5 + Math.sin(t * 22) * 0.4 : 0.06;
  }
  return 0.1 + Math.sin(t * 2.3) * 0.06;
}
// how the head is held to one side
function tilt(kind, D, t) {
  if (kind == 'stalk') {
    return D.watched ? 0.45 : Math.sin(t * 0.8) * 0.12;
  }
  return kind == 'puppet' ? Math.sin(Math.floor(t * 3) * 2.4) * 0.2 : 0;
}

// Every frame: dress and animate whoever is the monster.
export function monster(dt) {
  const D = S(),
    m = D.phase != 'wait' && L.G.monkes.get(D.monster),
    p = L.G.players.get(D.monster);
  if (!m?.body || !p) {
    return undress();
  }
  const kind = D.kind,
    w = wardrobe(kind),
    head = w.head;
  // the body is built again when its clothes change, and the one it is may still change its mind
  if (L.beast.body !== m.body || L.beast.on !== w || (!w.own && L.G.assets.has(`${HEADS[kind].pre}_body`))) {
    undress();
    L.beast.body = m.body;
    L.beast.on = w;
    putOn(w, m.body);
  }
  // no funny hats on a monster, and no jetpack through its spikes and bones
  if (m.body.hat) {
    m.body.hat.visible = false;
  }
  if (m.body.jet) {
    m.body.jet.visible = false;
  }
  if (!m.g.visible) {
    return;
  }
  // a body of its own has its own colours. Until it is here, the monke goes dark
  if (w.own) {
    w.own[1].visible = m.d <= 50 && m.near > 0.99;
  } // no outline far off, or in my face
  else if (!(m.fl > 0.05)) {
    m.u.uC.value.copy(FUR.set(MONSTERS[kind].fur));
    m.u.uF.value = 0.93;
  }
  const speed = Math.hypot(p.v.x, p.v.z),
    shut = D.blind > L.G.time,
    swipe = clamp((L.G.time - D.swipe) / 0.35, 0, 1),
    hit = Math.sin(swipe * Math.PI);
  w.back.rotation.set(Math.sin(L.t * 9) * 0.03 * Math.min(1, speed / 8), 0, Math.sin(L.t * 1.7) * 0.03);
  for (const o of w.hands) {
    const h = o.side == D.side ? hit : 0;
    o.scale.setScalar((PAW + h * 0.25) / o.parent.scale.x);
    o.rotation.set(-h * 0.9 + Math.sin(L.t * 7 + o.side) * 0.12 * Math.min(1, speed / 6), 0, o.side * (0.7 - h * 0.5));
  }
  act(D, kind, m.body, head);
  // it breathes, gapes with the saw, a lunge, a swipe or a scream, and its teeth chatter while it is dazed
  const yell = since(D, 'scream') < 1.4 || (kind == 'howl' && swipe < 0.35);
  const biting = p.firing || D.dash > L.G.time || hit > 0.05;
  const jaw = jawTarget(kind, L.t, shut, yell, biting);
  L.beast.jaw += (jaw - L.beast.jaw) * Math.min(1, dt * (shut ? 60 : 14));
  head.open(L.beast.jaw);
  // it blinks now and then, and does not look at all after a flash
  L.beast.shut += ((shut || L.t % 4.3 < 0.12 ? 1 : 0) - L.beast.shut) * Math.min(1, dt * 30);
  head.blink(L.beast.shut);
  // the Stalker holds its head on one side while it is looked at
  head.rotation.z = tilt(kind, D, L.t);
  onNeck(head, head.userData.ahead);
  head.updateWorldMatrix(true, false);
  for (const e of head.eyeAt) {
    L.glows.put(
      A.copy(e).applyMatrix4(head.matrixWorld),
      K.set(head.glow),
      shut ? 0.5 : ({ stalk: 0.55, saw: 1.4 }[kind] || 0.75) + Math.sin(L.t * 7) * 0.12,
      shut ? 0.2 : 0.7,
    );
  }
}

// ---------- what a monster does with its body ----------
// seconds since it last did k
export const since = (D, k) => L.G.time - (D.used[D.monster + k] - L.G.horror.WAIT[k]);
// [seconds, how far the arm is up (radians), how far in]
const SLASH = [
  [0, 0, 0],
  [0.09, 2.5, -0.55],
  [0.2, 1, 0.65],
  [0.3, 0.4, 0.9],
  [0.5, 0, 0],
];
const GRAB = [
  [0, 0, 0],
  [0.07, 1.1, -0.9],
  [0.18, 1.5, 0.45],
  [0.45, 0, 0],
];
const HIGH = [
  [0, 0, 0],
  [0.14, 2.1, -0.7],
  [0.7, 2.3, -0.8],
  [1, 0, 0],
];
const ARMS = [
  ['armR', -1],
  ['armL', 1],
];
// turns a bone on top of what src/anim.ts has just set. Put back first, if nothing else has since
function twist(b, rx, ry) {
  const u = b.userData;
  if (u.last && b.quaternion.equals(u.last)) {
    b.quaternion.copy(u.base);
  }
  (u.base ||= new THREE.Quaternion()).copy(b.quaternion);
  b.quaternion.premultiply(Q.setFromEuler(E.set(rx, ry, 0, 'YXZ')));
  (u.last ||= new THREE.Quaternion()).copy(b.quaternion);
}
// the ability it used last, that is shown with both hands up
export const casting = (D) =>
  Math.min(
    ...['scream', 'step', 'string', 'puppet'].map((k) => {
      const s = since(D, k);
      return s >= 0 ? s : 99;
    }),
  );
function act(D, kind, body, head) {
  const s = L.G.time - D.swipe,
    B_ = body.bones,
    cast = casting(D),
    dash = D.dash > L.G.time;
  let lean = 0;
  for (const [n, side] of ARMS) {
    let up = 0,
      inward = 0;
    if (kind == 'howl') {
      if (s >= 0 && s < 0.45) {
        [up, inward] = pose(GRAB, s);
      }
    } else if (kind != 'saw' && side == D.side && s >= 0 && s < 0.5) {
      [up, inward] = pose(SLASH, s);
    }
    if (kind != 'saw' && cast < 1) {
      [up, inward] = pose(HIGH, cast);
    }
    if (B_[n]) {
      twist(B_[n], -up, -side * inward);
    }
  }
  const bite = kind == 'howl' && s >= 0 && s < 0.4 ? Math.sin((s / 0.4) * Math.PI) : 0;
  if (bite) {
    lean = bite * 0.55;
  } else if (s >= 0 && s < 0.4 && kind != 'saw') {
    lean = Math.sin((s / 0.4) * Math.PI) * 0.25;
  }
  if (dash) {
    lean = 0.6;
  }
  // the scream: chest out, head thrown back
  const yell = kind == 'howl' && cast < 1.2 ? Math.sin(Math.min(1, cast / 1.2) * Math.PI) : 0;
  twist(B_.chest, lean - yell * 0.35, 0);
  // the bite: the whole head goes for them
  head.rotation.x = -yell * 0.4;
  onNeck(head, bite * 0.6);
}
// the head turns about its neck, not about its feet, so it never comes off
function onNeck(head, ahead = 0) {
  PV.set(0, 1.92, 0.08).multiply(head.scale);
  head.position.copy(head.userData.home).add(PV).sub(SV.copy(PV).applyQuaternion(head.quaternion));
  head.position.z += ahead;
  head.userData.ahead = ahead;
}
