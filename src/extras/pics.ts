// Pictures of the dances and trails, for cards. Pets and entrances are taken from their meshes, see locker.js
// Used by the locker cards and the reward road. Careful: the strips are files art/ex/<kind><i>.webp.
import { DRAWN, picKey } from './list.ts';

const INK = '#1c1230';
const svg = (html) => `<svg viewBox="0 0 100 100" aria-hidden="true">${html}</svg>`;
// dances and trails are short loops of the real monke, taken by dev/extras.shot.js
const strip = (kind, i) =>
  `<span class="ex-strip"><img src="art/ex/${kind}${i}.webp" alt="" width="3072" height="128" loading="lazy" draggable="false"></span>`;
const NONE = svg(
  `<circle cx="50" cy="50" r="26" fill="none" stroke="#8d7cc4" stroke-width="9"/><path d="M32 68L68 32" stroke="#8d7cc4" stroke-width="9" stroke-linecap="round"/>`,
);
const DROP = svg(
  `<ellipse cx="50" cy="88" rx="30" ry="7" fill="${INK}" opacity=".4"/><path d="M39 10v44H24l26 30 26-30H61V10z" fill="#4be1ff" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>`,
);
/** HTML of a drawn picture. */
export const drawnHtml = (kind, i) => {
  if (kind == 'dance' || kind == 'trail') {
    return strip(kind, i);
  }
  if (i) {
    return '';
  }
  return kind == 'entry' ? DROP : NONE;
};
// a picture for a card. pic(key) makes the ones taken from meshes
export function art(kind, i, pic?, w?) {
  if (!DRAWN.includes(kind) && i) {
    return pic(picKey(kind, i), w, 1);
  }
  const e = document.createElement('span');
  e.className = 'pic ex-art ex-' + kind;
  e.innerHTML = drawnHtml(kind, i);
  return e;
}
