// The handlers of the game events that change how a monke looks: hurt, act (reload, draw), die, spawn, and the hat.
// They run on every screen, because the events are sent with G.send by whoever owns the player.
// Careful: a death runs as a pop or as the show of the killer's skin (skins/ends.ts). onSpawn may come before either is
// over and must then finish it: pay out, stop the show, put the hat back.
import { WEAPONS, clamp, rr, skinOf } from '../core.ts';
import * as Ends from '../skins/ends.ts';
import { M, G, play, topOf, colourOf, A } from './common.ts';
import { get } from './body.ts';

// ---------- events ----------
export function flash(id, k = 1) {
  const m = M.get(id);
  if (m) {
    m.fl = Math.max(m.fl, k);
  }
}
export function onHurt(d) {
  const p = G.players.get(d.id),
    m = M.get(d.id);
  if (!m || !p) {
    return;
  }
  m.fl = 1;
  const by = G.players.get(d.by);
  const x = by && by !== p ? p.p.x - by.p.x : 0,
    z = by && by !== p ? p.p.z - by.p.z : 0;
  const l = Math.hypot(x, z) || 1;
  m.anim.hit(x / l, z / l, clamp((d.dmg || 0) / 26, 0.3, 1.6), d.head);
}
// somebody starts to reload, or to draw a bow, a sling or the like
export function onAct(d) {
  const p = G.players.get(d.id),
    m = M.get(d.id);
  if (!p || !m || !p.alive || p.w !== d.w) {
    return;
  }
  const draw = d.k === 'pull',
    full = G.weapons?.defs?.[d.w]?.charge?.full;
  if (draw && full) {
    m.pull = { w: d.w, at: G.time, len: d.t, full };
  } else if (!draw && !G.mine(p) && d.t > 0) {
    m.reload = { w: d.w, at: G.time, len: d.t };
  }
  // my own I have heard already
  if (draw ? !G.mine(p) : d.id !== G.me) {
    play(draw ? d.w + '_charge' : 'reload', { p: m.vis, vol: draw ? 0.8 : 0.45, w: d.w });
  }
}
export function onDie(d) {
  const p = G.players.get(d.id);
  if (!p) {
    return;
  }
  const m = get(p);
  if (m.dying) {
    return;
  }
  m.dying = 0.0001;
  m.was.ice = m.was.bubble = false;
  m.popped = m.paid = false;
  m.by = d.by;
  m.head = d.head;
  if (d.dir) {
    m.dir.fromArray(d.dir).clampLength(0, 1);
  } else {
    m.dir.set(0, 0, 0);
  }
  m.force = clamp((d.f || 0) / 14, 0.3, 1.6);
  if (d.p) {
    m.at.fromArray(d.p);
  } else {
    m.at.copy(p.p);
  }
  m.g.position.copy(m.at);
  m.g.rotation.y = p.yaw + Math.PI;
  m.g.rotation.z = m.lean = 0;
  m.g.visible = true;
  // the skin of the gun that did it may have a way of its own. Everybody works it out from the killer's look
  const by = d.by !== d.id && Object.hasOwn(WEAPONS, d.w) && G.players.get(d.by),
    skin = by ? skinOf(by.look, d.w) : 0;
  m.end = skin
    ? Ends.play(m, skin, {
        p: m.at,
        yaw: p.yaw,
        sc: p.scale || 1,
        top: topOf(p),
        dir: m.dir,
        force: m.force,
        colour: colourOf(p),
      })
    : null;
  if (!m.end) {
    m.anim.die();
    play('swell', { p: m.at });
  }
  play('yell', { p: m.at });
  if (d.by === G.me || d.id === G.me) {
    G.hitstop?.(0.075);
  }
}
// what it is worth flies to whoever did it
export function pay(m, p) {
  if (m.paid) {
    return;
  }
  m.paid = true;
  A.copy(m.at).y += 1.3 * (p.scale || 1);
  if (m.by && m.by !== m.id && G.players.has(m.by)) {
    G.fx?.banana?.(A, 5 + (m.head ? 3 : 0), m.by);
  }
}
// also when a round ends: G.monkes.endShows
export function endShow(m) {
  if (!m.end) {
    return;
  }
  m.end.stop();
  m.end = null;
  m.popped = true;
  m.g.visible = false;
}
export function burst(m, p) {
  m.popped = true;
  m.g.visible = false;
  A.copy(m.at).y += 1.3 * (p.scale || 1);
  G.fx?.monkepop?.(A, colourOf(p), m.dir, G.players.get(m.by)?.multi || 1);
  play('pop', { p: A });
  pay(m, p);
  if (m.hat) {
    hatOff(m);
  }
}
// the hat flies off and bounces about until its monke is back
function hatOff(m) {
  const h = m.hat;
  if (h.parent === m.hatG) {
    return;
  }
  m.g.updateWorldMatrix(true, true);
  const g = h.geometry || h.children[0]?.geometry;
  if (g) {
    if (!g.boundingSphere) {
      g.computeBoundingSphere();
    }
    A.copy(g.boundingSphere.center);
  } else {
    A.set(0, 0.6, 0);
  }
  m.hatG.position.copy(A).applyMatrix4(h.matrixWorld);
  m.hatG.quaternion.identity();
  m.hatG.rotation.set(0, m.g.rotation.y, 0);
  m.hatS = Math.min(2.4, m.g.scale.x);
  m.hatG.scale.setScalar(m.hatS);
  h.position.copy(A).negate();
  h.quaternion.identity();
  h.scale.setScalar(1);
  m.hatG.add(h);
  G.scene.add(m.hatG);
  m.hatT = 0;
  m.hatV.set(rr(-3, 3) + m.dir.x * 4, rr(11, 15), rr(-3, 3) + m.dir.z * 4);
  m.hatW.set(rr(-9, 9), rr(-5, 5), rr(-9, 9));
}
export function hatBack(m) {
  m.hatT = 9;
  if (!m.hat || m.hat.parent !== m.hatG) {
    return;
  }
  const o = m.hatHome;
  o.up.add(m.hat);
  m.hat.position.copy(o.p);
  m.hat.quaternion.copy(o.q);
  m.hat.scale.copy(o.s);
  G.scene.remove(m.hatG);
}
// the flying hat, every frame
export function tickHat(m, dt) {
  if (m.hatT > 3.2) {
    return;
  }
  if ((m.hatT += dt) > 3.2) {
    G.scene.remove(m.hatG);
    return;
  }
  const p = m.hatG.position,
    v = m.hatV,
    fl = (G.world?.ground?.(p.x, p.z, p.y + 0.3) ?? 0) + 0.35;
  v.y -= 22 * dt;
  p.addScaledVector(v, dt);
  if (p.y < fl && v.y < 0) {
    p.y = fl;
    v.y *= -0.5;
    v.x *= 0.6;
    v.z *= 0.6;
    m.hatW.multiplyScalar(0.5);
    if (v.y > 1.5) {
      play('tap', { p });
    }
  }
  m.hatG.rotation.x += m.hatW.x * dt;
  m.hatG.rotation.z += m.hatW.z * dt;
  if (m.hatT > 2.8) {
    m.hatG.scale.setScalar(m.hatS * Math.max(0.01, (3.2 - m.hatT) / 0.4));
  }
}
export function onSpawn(d) {
  const p = G.players.get(d.id);
  if (!p) {
    return;
  }
  const m = get(p);
  // came back before the pop or the show had its moment
  if (m.end) {
    m.end.puffs(m.end.c, 7, '#ffffff', '#d9def2');
    pay(m, p);
    endShow(m);
  } else if (m.dying && !m.popped) {
    burst(m, p);
  }
  revive(m);
}
// everything a death changed, put back
export function revive(m) {
  hatBack(m);
  m.dying = 0;
  m.popped = false;
  m.fl = 0;
  m.lag = 1;
  m.fresh = true;
  m.buf.length = 0;
  m.off = null;
  m.anim.spawn();
  m.posed = false;
}
