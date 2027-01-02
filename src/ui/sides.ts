// 2v2 and 3v3 lobby: who is with whom (variants/shared/sides.ts). Each picks only their own side.

import * as options from '../options.ts';
import { sidesFor } from '../variants/shared/sides.ts';
import { G } from './ctx.ts';
import { el } from './dom.ts';

/** the side of everybody in the lobby, null for other modes */
export function lobbySides(r): Map<string, number> | null {
  const size = options.KINDS[r?.opts?.kind]?.size;
  return size && !r.random ? sidesFor(r.people, size) : null;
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
