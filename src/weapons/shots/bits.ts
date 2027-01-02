// Small things several behaviours share: crumbs, pops, the rope or spring back to the hands, the opening of a black hole
// and the turn of a boomerang.
import { sound, burst, cube, puff, spark } from '../util.ts';
import { G, rr } from '../../core.ts';
import { live, muzzle } from './flight.ts';
import { owner } from './hit.ts';
import { d2, d3, q1, Z } from './scratch.ts';

export function openHole(s) {
  s.state = 1;
  s.t0 = s.t;
  s.v.set(0, 0, 0);
  s.tick = 0;
  sound('blackhole_open', s.p);
  G.fx?.ring?.(s.p, 7, 0.5, '#a35cff', 0);
}

// the owner's client keeps telling where its black hole is
export function syncHole(by, p) {
  const s = live.find((s) => s.type == 'blackhole' && s.by === by && !s.mine);
  if (s) {
    s.p.copy(p);
    if (!s.state) {
      openHole(s);
    }
  }
}

export function turn(s) {
  if (!s.back) {
    s.back = true;
    s.hit.length = 0;
  }
}

export const crumbs = (s, n = 8) =>
  burst(cube, s.p, n, 5, 6, (i) => ({ c: i % 2 ? '#e8a94f' : '#8a4a22', s: rr(0.05, 0.14), life: 0.6 }));

export const popBee = (s) => {
  puff(s.p, { s: 0.25, c: '#ffe27a', c2: '#e8a01c', life: 0.25 });
  burst(spark, s.p, 3, 6, 5, () => ({ c: '#ffcb1f', life: 0.16 }));
};

export function popBubble(s) {
  sound('pop', s.p, { vol: 0.5, pitch: 1.5 });
  G.fx?.bubblepop?.(s.p, 0.9);
}

export function bonk(p) {
  G.fx?.crumbs?.(p, 1);
  sound('hit', p, { pitch: 0.7 });
  G.fx?.ring?.(p, 2, 0.22, '#fff', 0);
  puff(p, { s: 0.5, heat: 1.6, life: 0.14 });
  burst(spark, p, 9, 13, 10, () => ({ s: 1.1, line: 1 }));
}

// stretch the rope or spring between the hands and the thing
export function rope(s) {
  const r = s.g.rope,
    o = owner(s);
  if (!o) {
    return;
  }
  muzzle(o, d2);
  d3.copy(s.g.position).sub(d2);
  const l = d3.length();
  r.visible = l > 0.1;
  r.position.copy(d2);
  r.quaternion.copy(q1.setFromUnitVectors(Z, d3.divideScalar(l || 1)));
  r.scale.set(1, 1, l);
}
