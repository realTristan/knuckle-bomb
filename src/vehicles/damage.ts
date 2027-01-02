// hurt() runs on the client that owns the shooter and sends 'hurt'; the host counts the health and sends 'die'.
// wreck() runs on every screen: each hurts the players it owns, the host also zombies and the blast.
import { G, V, rr, arr } from '../core.ts';
import type { HurtBy } from '../types/body.ts';
import { list, S, P, say, play, a1 } from './state.ts';
import { RESPAWN, COLOUR, TAU } from './kinds.ts';
import { unseat, popOut } from './riding.ts';

// ---------- damage ----------
// same side: a team mate, or anybody among the people in Zombies. Nothing of a ride lands on them
export const friend = (t, p) =>
  !!t &&
  !!p &&
  t !== p &&
  !t.zombie &&
  !t.extra &&
  (G.mode == 'zombie' || (!!G.variants?.foe && !G.variants.foe(t, p)));

// called by the client that owns the shooter
/** Damage a vehicle; called by the client that owns the shooter. A rider gets part of it through the rules. */
export function hurt(v, dmg, o: HurtBy = {}) {
  if (typeof v === 'number') {
    v = list.find((q) => q.i == v);
  }
  if (S.W.tough || !v || v.dead || !(dmg > 0) || G.phase != 'play') {
    return;
  }
  const by = typeof o.by === 'object' ? o.by?.id : o.by,
    rider = v.driver && v.driver !== by && P(v.driver);
  if (rider && by && friend(rider, P(by))) {
    return;
  }
  // rules lets a part through. Without a by every client does this for its own players
  if (rider && by) {
    G.rules?.hit?.(rider, dmg, { by, w: o.w || v.kind });
  }
  say('hurt', v, { hp: Math.round(Math.min(dmg, 400)), by: by ?? null });
}

/** A vehicle blows up, on every screen. */
export function wreck(v, d) {
  const p = v.p.clone(),
    rider = v.driver && P(v.driver),
    by = d.by ?? null,
    big = v.kind == 'mech',
    wide = big ? 12 : 6.5;
  p.y += 1.2;
  v.dead = true;
  v.hp = 0;
  v.backAt = S.now + RESPAWN;
  v.m.g.visible = false;
  // nobody wanted it: it just comes apart, and hurts no one
  if (d.soft) {
    G.fx?.explode?.(p, 3, { quiet: 1 });
    play('clank', p, 0.8, 0.5);
    for (let i = 0; i < 24; i++) {
      G.fx?.cube?.({
        p: p.clone(),
        v: V(rr(-6, 6), rr(4, 11), rr(-6, 6)),
        s: rr(0.2, 0.5),
        c: [COLOUR[v.kind], '#231a3a', '#9aa2b8'][i % 3],
        life: rr(0.8, 1.5),
      });
    }
    return;
  }
  // everybody hurts the players they own, so this needs no extra messages
  if (rider) {
    unseat(rider.id);
    if (G.mine(rider)) {
      popOut(rider, p.clone().setY(p.y + 1), V(rr(-3, 3), 17, rr(-3, 3)), v.yaw);
      G.rules?.hit?.(rider, 45, { by, w: v.kind, dir: V(0, 1, 0), knock: 0 });
    }
  }
  for (const t of G.players.values()) {
    if (!t.alive || t === rider || !G.mine(t)) {
      continue;
    }
    a1.copy(t.p).sub(v.p);
    const far = a1.length();
    if (far > wide) {
      continue;
    }
    a1.y = Math.max(a1.y, 0) + 2;
    G.rules?.hit?.(t, (big ? 130 : 70) * (1 - far / (wide + 2.5)), {
      by,
      w: v.kind,
      dir: a1.normalize().clone(),
      knock: big ? 34 : 14,
    });
  }
  if (G.isHost && G.mode == 'zombie') {
    for (const t of G.targets()) {
      const far = t.alive ? t.p.distanceTo(v.p) : 99;
      if (far < wide) {
        G.rules?.hit?.(t, (big ? 400 : 140) * (1 - far / (wide + 2.5)), {
          by,
          w: v.kind,
          dir: a1.copy(t.p).sub(v.p).setY(2).normalize().clone(),
          knock: 14,
        });
      }
    }
  }
  if (G.isHost) {
    if (G.weapons?.explode) {
      G.weapons.explode(p, 5.5, 0, null, 'rpg');
    } else {
      G.send('boom', { p: arr(p), r: 5.5, w: 'rpg', by: null, s: (Math.random() * 1e9) | 0 });
    }
  }
  // the core goes: one huge blast, a ring of holes, and bits of it everywhere
  if (big) {
    G.fx?.explode?.(p.clone().setY(p.y + 2), 11);
    G.fx?.flash?.('#ffe9a8', 0.5);
    play('mechdrop_land', p, 1.5, 0.7);
    if (G.isHost) {
      for (let i = 0; i < 5; i++) {
        G.weapons?.explode?.(
          a1.set(p.x + Math.cos((i * TAU) / 5) * 6, p.y, p.z + Math.sin((i * TAU) / 5) * 6),
          5.5,
          0,
          null,
          'rpg',
        );
      }
    }
  }
  for (let i = 0; i < (big ? 44 : 18); i++) {
    G.fx?.cube?.({
      p: p.clone(),
      v: V(rr(-11, 11), rr(6, 17), rr(-11, 11)),
      s: rr(0.2, 0.6),
      c: [COLOUR[v.kind], '#231a3a', '#9aa2b8'][i % 3],
      life: rr(1, 2),
    });
  }
}
