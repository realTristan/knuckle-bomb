// From the held trigger to the shot: cooldown, ammunition, charge and burst, what is sent to the others, reloading, and
// playing a shot that arrived from another page.
// fire() is called every frame the trigger is held, by update() for me and by the bots for themselves.
// Network: 'shot' {id,w,o,d,s,x} (fast guns are bundled to stay under ten messages a second) and 'act' for draw and reload.
// Careful: everything that arrives in remoteShot is untrusted; only the owner of a player may shoot in its name.
import { DEFS } from './defs.ts';
import { may, state, endless, tellAct, sight, tight, e1, e2, dir3, m1 } from './state.ts';
import { G, clamp, V, WEAPONS, rr, skinOf, arr, vec } from '../core.ts';
import { cdOf, clipOf, shot as shotUp, relOf } from '../upgrades.ts';
import { sound, newSeed, eyeOf, cube } from './util.ts';
import { aimOf, after } from './aiming.ts';
import { view, ejectAt, LOOKS } from './view.ts';
import { dye, ammoOf, ammo } from '../skins/ammo.ts';
import { muzzle, popShot } from './shots.ts';
import { GO } from './pulls.ts';

export function fire(p, d) {
  const w = p?.w,
    D = DEFS[w];
  if (!D || !d || !may(p)) {
    return false;
  }
  const k = state(p);
  if (k.last !== w) {
    k.last = w;
    k.cool = Math.max(k.cool, 0.2);
    k.left = k.pull = 0;
  }
  // pulling it again by hand may be faster than holding it
  if (D.tap && (k.want < G.time || (p.id === G.me && !p.firing))) {
    k.cool = Math.min(k.cool, D.tap * cdOf(p) - (G.time - k.fired));
  }
  if (k.rel[w] > 0 && k.want < G.time && p.id === G.me && !endless()) {
    sound('empty', p.p, { own: true, w });
  }
  k.want = G.time + 0.09;
  if (
    k.spin < (D.spin || 0) ||
    k.cool > 0 ||
    (k.rel[w] > 0 && !endless()) ||
    (w == 'boomerang' && k.out) ||
    (D.power && p.power !== w)
  ) {
    return false;
  }
  if (w == 'boombox' && G.audio?.beat > 0.3 && G.time - k.fired < 0.5) {
    return false;
  } // wait for the drum, one beat at most
  if (D.clip && !endless() && (p.ammo[w] ?? clipOf(p)) <= 0) {
    reload(p);
    return false;
  }
  // held back until it is let go, see loose
  if (D.charge) {
    if (!k.pull) {
      k.pull = G.time;
      D.aimStart?.(p, k);
      sound(w + '_charge', p.p, { own: p.id === G.me });
      tellAct(p, w, 'pull', D.charge.full + (D.charge.keep ?? 0.8));
    }
    return false;
  }
  if (D.burst) {
    k.left = D.burst[0];
  }
  return shoot(p, d);
}

// let go of a charged weapon: x = how full it is, .15 to 1
export function loose(p, k) {
  const D = DEFS[p.w];
  if (!D?.charge) {
    k.pull = 0;
    return;
  }
  const x = clamp((G.time - k.pull) / D.charge.full, 0.15, 1);
  k.pull = 0;
  if (x < 0.3 && !D.melee && p.id === G.me && G.fx) {
    G.fx.early = 0.9;
  } // a click only: the crosshair says to hold
  return may(p) && shoot(p, aimOf(p, V()), D.aimX ? D.aimX(p, k) : +x.toFixed(2));
}

export function shoot(p, d, x?) {
  const w = p.w,
    D = DEFS[w],
    k = state(p);
  if (D.clip && !endless()) {
    p.ammo[w] = (p.ammo[w] ?? clipOf(p)) - 1;
  }
  shotUp(p, w);
  k.cool = Math.max(k.cool, -0.03) + (D.burst && --k.left > 0 && p.ammo[w] !== 0 ? D.burst[1] : D.cd * cdOf(p));
  k.fired = G.time;
  if (p.ammo[w] === 0) {
    k.left = 0;
  }
  if (WEAPONS[w].two) {
    p.side = p.side ? 0 : 1;
  }
  const self = p.id === G.me,
    seed = newSeed(),
    o = eyeOf(p, V());
  d = d.clone().normalize();
  if (self) {
    view.kick(D, 1 - Number(sight.zoom) * 0.35, p.side && WEAPONS[w].two ? 1 : 0);
    G.fx?.shake?.(D.shake);
    G.fx?.punch?.(D.punch);
    if (G.fx) {
      G.fx.spread = Math.min(40, (G.fx.spread || 0) + D.kick * 0.6 * tight(p));
    }
    if (D.kick > 10) {
      G.input?.rumble?.(Math.min(1, D.kick / 22), 90);
    }
    let picked;
    if (w == 'minigun') {
      picked = [1, '#e0ac3c'];
    } else if (w == 'shotgun') {
      picked = [2, '#ee2f78'];
    } else {
      picked = D.shells || [0];
    }
    const [shells, c] = picked;
    for (let i = shells; i--;) {
      const q = rr(1.5, 3);
      cube(ejectAt(e1), {
        v: e2.set(Math.cos(p.yaw) * q + p.v.x, rr(2, 3.5) + p.v.y, -Math.sin(p.yaw) * q + p.v.z),
        s: 0.055,
        c,
        life: 0.9,
        g: 14,
      });
    }
  }
  sound(w, p.p, { own: self, skin: skinOf(p.look, w) });
  bang(p, w, o, d, seed, true, x);
  // others see the same thing. Fast guns are bundled to stay under ten messages a second
  const say: { id: string; w: string; o: number[]; d: number[]; s: number; x?: any } = {
    id: p.id,
    w,
    o: arr(o),
    d: dir3(d),
    s: seed,
  };
  if (x != null) {
    say.x = x;
  }
  if (D.batch) {
    k.batch++;
    k.rest = say;
    if (G.time - k.sent >= 0.11) {
      tell(k);
    }
  } else {
    G.send('shot', say);
  }
  if (D.power) {
    p.power = null;
    k.back = 0.55;
  } else if (D.clip && p.ammo[w] <= 0 && !endless() && !G.horror?.on) {
    k.rel[w] = relOf(p) + D.cd * 0.6;
    tellAct(p, w, 'reload', k.rel[w]);
    if (self) {
      after(p, Math.min(0.25, D.cd * 0.6), (p) => {
        if (p.w === w && k.rel[w] > 0) {
          sound('reload', p.p, { own: true, vol: 0.8, w });
        }
      });
    }
  }
  return true;
}

// Everything one pull of the trigger does, in the colours of the skin
export function bang(p, w, o, d, seed, mine, x) {
  const was = dye(ammoOf(skinOf(p.look, w), w)),
    fl = LOOKS[w].fl;
  if (p.id === G.me) {
    tint();
  }
  if (fl) {
    if (p.id !== G.me) {
      G.fx?.muzzle?.(muzzle(p, m1), d, fl);
    } else if (Math.random() < DEFS[w].cd * 5) {
      G.fx?.spit?.(muzzle(p, m1), d, fl, true);
    }
  }
  GO[w](p, o, d, seed, mine, x);
  dye(was);
}

// the flash in front of my own gun is part of the view model, two materials on cones
let cones = null;

let tinted = null;

function tint() {
  // looked for once: a view model without cones was once walked through at every shot
  if (!cones) {
    const model = G.cam.getObjectByName('viewmodel');
    if (!model) {
      return;
    }
    cones = ((l) => {
      model.traverse((o: any) => {
        if (o.geometry?.type == 'ConeGeometry' && o.material.isMeshBasicMaterial && !l.includes(o.material)) {
          l.push(o.material);
        }
      });
      return l;
    })([]);
  }
  if (!cones.length) {
    return;
  }
  const e = ammo();
  if (e === tinted) {
    return;
  }
  tinted = e;
  cones.forEach((m, i) => {
    let picked2;
    if (e) {
      picked2 = e.pal[i ? 1 : 0];
    } else if (i) {
      picked2 = '#ff9a1f';
    } else {
      picked2 = '#fff3a0';
    }
    return m.color.set(picked2);
  });
}

export function tell(k) {
  const q = k.rest;
  k.rest = null;
  q.x = q.w == 'flame' ? k.mark : Math.min(k.batch, 4);
  G.send('shot', q);
  k.batch = k.mark = 0;
  k.sent = G.time;
}

export function reload(p) {
  const D = DEFS[p?.w];
  if (!D?.clip || G.horror?.on) {
    return;
  } // a gun found in Horror has only what is in it
  if (G.zombies?.dry?.(p)) {
    return;
  }
  const k = state(p);
  if (k.rel[p.w] > 0 || (p.ammo[p.w] ?? clipOf(p)) >= clipOf(p)) {
    return;
  }
  k.rel[p.w] = relOf(p);
  k.left = k.pull = 0;
  tellAct(p, p.w, 'reload', k.rel[p.w]);
  if (p.id === G.me) {
    sound('reload', p.p, { own: true, vol: 0.8, w: p.w });
  }
}

export function remoteShot(d, from) {
  const p = G.players.get(d.id);
  if (!p || G.mine(p) || (p.owner !== from && from !== G.me)) {
    return;
  }
  if (!Object.hasOwn(DEFS, d.w) || !Array.isArray(d.o) || !Array.isArray(d.d)) {
    return;
  }
  if (typeof d.x === 'string') {
    return popShot(d.w, d.x, d.s);
  }
  const o = vec(d.o),
    q = vec(d.d);
  if (!p.alive || !isFinite(o.x + o.y + o.z + q.x + q.y + q.z) || q.lengthSq() < 0.01) {
    return;
  }
  q.normalize();
  if (WEAPONS[d.w].two) {
    p.side = p.side ? 0 : 1;
  }
  sound(d.w, p.p, { skin: skinOf(p.look, d.w) });
  bang(p, d.w, o, q, d.s | 0, false, d.x);
}
