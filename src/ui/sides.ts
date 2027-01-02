// 2v2 and 3v3 lobby: who is with whom. The same order of business as sort() in variants/shared/teams.ts: own picks
// first while their side has room, then whoever is left goes to the smaller side. Each picks only their own side.

import * as options from '../options.ts';
import { G } from './ctx.ts';
import { el } from './dom.ts';

/** the side of everybody in the lobby, null for other modes */
export function lobbySides(r): Map<string, number> | null {
  const size = options.KINDS[r?.opts?.kind]?.size;
  if (!size || r.random) {
    return null;
  }
  const out = new Map<string, number>(),
    n = [0, 0],
    put = (p, t) => {
      out.set(p.id, t);
      n[t]++;
    };
  for (const p of r.people) {
    if (p.side >= 0 && n[p.side] < size) {
      put(p, p.side);
    }
  }
  for (const p of r.people) {
    if (!out.has(p.id)) {
      put(p, +(n[0] > n[1]));
    }
  }
  return out;
}

const NAMES = ['Blue', 'Orange'];
/** the colour tag behind a name: my own is a button that changes sides */
export function sideTag(p, t: number) {
  const b = el(p.me ? 'button' : 'span', 'sidetag', NAMES[t]);
  b.style.background = G.variants.TEAMC[t];
  if (p.me) {
    b.setAttribute('type', 'button');
    b.dataset.snd = 'equip';
    b.dataset.tip = 'Change sides';
    b.insertAdjacentHTML('beforeend', '<i aria-hidden="true">&#8644;</i>');
    b.onclick = () => G.net.setSide(1 - t);
  }
  return b;
}
