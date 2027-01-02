// What everybody sees and hears of a slam or a slap, and the puffs of dust under feet.
import { G, V, rr } from '../core.ts';
import { surface, splash } from '../world/water.ts';

// what everybody sees and hears: r is how far it really reaches
export function slamLook(p, k, r, id) {
  G.audio?.play?.('slam', { p, own: id == G.me, vol: 0.6 + 0.4 * k });
  const sea = surface();
  if (sea - p.y > 1) {
    splash(p.x, p.z, 0.6 + k * 0.5);
    G.fx?.ring?.(p.setY(sea + 0.1), r, 0.5, '#ffffff', true);
    return;
  } // a cannonball
  const me = G.self();
  if (id != G.me && me?.alive) {
    const n = 1 - me.p.distanceTo(p) / (r * 3);
    if (n > 0) {
      G.fx?.shake?.(0.35 * n);
    }
  }
  p.y += 0.12;
  G.fx?.ring?.(p, r, 0.4, '#fff6e6', true);
  G.fx?.ring?.(p, r * 0.6, 0.7, '#54506a', true); // the cracked floor
  dust(p, 10, 6 + 4 * k);
  // bits of the floor fly up in a circle
  for (let i = 0, n = Math.round(8 + 12 * k); i < n; i++) {
    const q = (i / n) * 6.28,
      c = Math.cos(q),
      t = Math.sin(q),
      R = 1 + k;
    G.fx?.cube?.({
      p: V(p.x + c * R, p.y + 0.1, p.z + t * R),
      v: V(c * rr(3, 7), rr(5, 7 + 5 * k), t * rr(3, 7)),
      s: rr(0.14, 0.2 + 0.22 * k),
      c: ['#8d8799', '#b3a9b8', '#54506a'][i % 3],
      life: rr(0.6, 1),
      g: 26,
    });
  }
}

/** Puff where a hand slapped a surface. */
export function slapLook(p) {
  dust(p, 5, 3);
}

/** n puffs of dust spreading from p. */
export function dust(p, n, speed) {
  if (!G.fx?.puff) {
    return;
  }
  for (let i = 0; i < n; i++) {
    const q = (i / n) * 6.28 + rr(-0.3, 0.3);
    G.fx.puff({
      p: V(p.x + Math.cos(q) * 0.4, p.y + 0.15, p.z + Math.sin(q) * 0.4),
      v: V(Math.cos(q) * speed, rr(0.5, 1.8), Math.sin(q) * speed),
      drag: 4,
      s: rr(0.18, 0.36),
      grow: 0.06,
      c: '#fff6e8',
      c2: '#c9b199',
      op: 0.75,
      life: 0.4,
    });
  }
}
