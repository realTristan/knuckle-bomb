// Pictures of the dances, trails and stamps, for cards. Pets and entrances are taken from their meshes, see locker.js
import { STAMPS, DRAWN, picKey } from './list.js';

const INK = '#1c1230';
const svg = html => `<svg viewBox="0 0 100 100" aria-hidden="true">${html}</svg>`;
// dances and trails are short loops of the real monke, taken by dev/extras.shot.js
const strip = (kind, i) => `<span class="ex-strip"><img src="art/ex/${kind}${i}.webp" alt="" width="3072" height="128" loading="lazy" draggable="false"></span>`;
const NONE = svg(`<circle cx="50" cy="50" r="26" fill="none" stroke="#8d7cc4" stroke-width="9"/><path d="M32 68L68 32" stroke="#8d7cc4" stroke-width="9" stroke-linecap="round"/>`);
const STAMP = STAMPS.map(s => s ? svg(`<g transform="translate(6 6) scale(.88)"><path d="${s[1]}" fill="${s[0]}" fill-rule="evenodd" stroke="${INK}" stroke-width="6" stroke-linejoin="round" paint-order="stroke"/></g>`) : NONE);
const DROP = svg(`<ellipse cx="50" cy="88" rx="30" ry="7" fill="${INK}" opacity=".4"/><path d="M39 10v44H24l26 30 26-30H61V10z" fill="#4be1ff" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>`);
export const drawnHtml = (kind, i) => kind == 'dance' || kind == 'trail' ? strip(kind, i) : kind == 'stamp' ? STAMP[i] : i ? '' : kind == 'entry' ? DROP : NONE;
// a picture for a card. pic(key) makes the ones taken from meshes
export function art(kind, i, pic, w) {
  if (!DRAWN.includes(kind) && i) return pic(picKey(kind, i), w, 1);
  const e = document.createElement('span');
  e.className = 'pic ex-art ex-' + kind;
  e.innerHTML = drawnHtml(kind, i);
  return e;
}
