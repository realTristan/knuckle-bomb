// Vehicles in a replay and the shots and blasts of the recorded events. Looks only.

import * as Ends from '../skins/ends.ts';
import { lerp, WEAPONS, clamp, skinOf } from '../core.ts';
import { G } from './ctx.ts';
import { RP } from './state.ts';
import { wrap } from './tables.ts';
import { sendOff } from './actors.ts';
import { tmp } from './camera.ts';

// the machines as they were, in place of the ones parked there now
export function machines(a, b, k, dt) {
  for (const v of G.vehicles?.list || []) {
    v.m.g.visible = false;
  }
  for (const c of RP.show.cars.values()) {
    c.g.visible = false;
  }
  for (const v of a.veh || []) {
    const key = v.i + v.kind,
      w = b.veh?.find((q) => q.i == v.i && q.kind == v.kind) || v;
    let c = RP.show.cars.get(key);
    if (!c) {
      RP.show.cars.set(key, (c = G.vehicles.ghost(v.kind)));
      G.scene.add(c.g);
    }
    const x = Math.hypot(w.x - v.x, w.z - v.z) > 8 ? 0 : k;
    c.g.position.set(lerp(v.x, w.x, x), lerp(v.y, w.y, x), lerp(v.z, w.z, x));
    c.g.rotation.y = v.yaw + wrap(w.yaw - v.yaw) * x + Math.PI;
    c.g.visible = true;
    if (c.rotor && v.by) {
      c.rotor.rotation.y += 30 * dt;
    }
  }
}
export function fire(e) {
  const d = e.d,
    r = RP.show.rigs.get(d.id);
  if (e.k == 'shot' && r) {
    const p = r.p;
    if (WEAPONS[d.w]?.two) {
      p.side = p.side ? 0 : 1;
    }
    p.w = d.w;
    r.m.anim.recoil(p.side);
    r.shot = 0.22;
    if (typeof d.x !== 'string') {
      try {
        G.weapons?.echo?.(p, d);
      } catch (err) {
        console.warn('replay', err);
      }
    }
  } else if (e.k == 'act' && r && r.dying < 0) {
    if (d.k == 'reload') {
      r.p.w = d.w;
      r.m.anim.reload(d.t);
    } else {
      G.audio?.play?.(d.w + '_charge', { p: r.p.p, vol: 0.8 });
    }
  } else if (e.k == 'hurt' && r) {
    r.m.anim.hit(0, 1, clamp((d.dmg || 0) / 26, 0.3, 1.6), d.head);
  } else if (e.k == 'die' && r && r.dying < 0) {
    r.dying = 0;
    r.dir = d.dir;
    r.end = sendOff(r, d);
    if (!r.end) {
      r.m.anim.die();
    }
    G.audio?.play?.('yell', { p: r.p.p });
  } else if (e.k == 'zdie' && Array.isArray(d.p)) {
    const by = RP.show.clip.cast.get(d.by),
      skin = by && Object.hasOwn(WEAPONS, d.w) ? skinOf(by.look, d.w) : 0;
    if (skin) {
      Ends.light(skin, tmp.fromArray(d.p));
    }
  } else if (e.k == 'boom' && Array.isArray(d.p)) {
    tmp.fromArray(d.p);
    G.fx?.explode?.(tmp, Math.min(d.r, 12));
    G.audio?.play?.('boom', { p: tmp });
  }
}
