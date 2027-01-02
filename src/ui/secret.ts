// The "Secret code" box on the home page that unlocks everything (only a fingerprint of the code is in the source).

import { $, C, H } from './dom.ts';
import { G } from './ctx.ts';

// ---------- the secret code opens everything. Only its fingerprint is written here ----------
const print = (t) => {
  let x = 0x811c9dc5,
    y = 0x1000193;
  for (const c of new TextEncoder().encode(t)) {
    x = Math.imul(x ^ c, 0x01000193) >>> 0;
    y = Math.imul(y + c, 0x9e3779b1) >>> 0;
    y = (y ^ (y >>> 15)) >>> 0;
  }
  return x.toString(16) + '-' + y.toString(16);
};
let secretT = 0;
// the box as it is when nothing was typed: shut, behind its button, unless it stays open for another try
export function secretRest(open?) {
  const f = $('.secret'),
    i = $('input', f);
  clearTimeout(secretT);
  C(f, 'yes', false);
  C(f, 'no', false);
  i.disabled = false;
  i.placeholder = 'Secret code';
  H(f, !!G.save.data.all || open !== true);
  H($('.codeask'), !!G.save.data.all || open === true);
  H($('.allopen'), !G.save.data.all);
}
export function secret(f) {
  const i = $('input', f),
    t = i.value.trim().toLowerCase(),
    yes = print(t) == '8dd5fbf2-1a1d8fc8';
  if (!t) {
    return i.focus();
  }
  i.value = '';
  clearTimeout(secretT);
  if (yes) {
    G.save.data.all = true;
    G.save.write();
    G.local('purse');
  }
  i.placeholder = yes ? 'All unlocked' : 'Wrong code';
  H(f, false);
  C(f, 'yes', yes);
  C(f, 'no', !yes);
  i.disabled = yes;
  G.audio?.ui?.(yes ? 'equip' : 'error');
  secretT = setTimeout(() => secretRest(!yes), yes ? 2600 : 1400);
}
