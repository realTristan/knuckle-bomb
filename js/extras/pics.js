// Drawn pictures of the dances, trails and stamps, for cards. Pets and entrances are taken from their meshes, see locker.js
import { STAMPS, DRAWN, picKey } from './list.js';

const INK = '#1c1230';
const svg = html => `<svg viewBox="0 0 100 100" aria-hidden="true">${html}</svg>`;
// a little monke: arms and legs as lines from shoulder and hip, then body and head
function monke(lean, arms, legs, head = [0, 0]) {
  const line = (d, c, w) => `<path d="${d}" fill="none" stroke="${INK}" stroke-width="${w + 5}" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const hx = 50 + lean + head[0], hy = 29 + head[1];
  return svg(`<ellipse cx="50" cy="93" rx="26" ry="5" fill="${INK}" opacity=".35"/>` + legs.map(d => line('M50 68' + d, '#8a4f22', 8)).join('') + line(`M${50 + lean * .6} 50L50 68`, '#ff3d7f', 17)
    + arms.map(d => line(`M${50 + lean * .6} 50` + d, '#a8642c', 7)).join('')
    + `<g stroke="${INK}" stroke-width="2.500"><circle cx="${hx - 16}" cy="${hy - 2}" r="7" fill="#a8642c"/><circle cx="${hx + 16}" cy="${hy - 2}" r="7" fill="#a8642c"/><circle cx="${hx}" cy="${hy}" r="16" fill="#a8642c"/><ellipse cx="${hx}" cy="${hy + 6}" rx="11" ry="8.500" fill="#f2c489"/></g>`
    + `<g fill="${INK}"><circle cx="${hx - 6}" cy="${hy - 4}" r="3"/><circle cx="${hx + 6}" cy="${hy - 4}" r="3"/></g>`);
}
const DANCE = [
  monke(0, ['L34 52L28 38', 'L66 52L72 68'], ['L38 78L38 90', 'L62 78L62 90']),
  monke(0, ['L30 50L20 60', 'L70 50L72 30'], ['L40 79L40 90', 'L60 79L60 90']),
  monke(2, ['L28 58L40 50', 'L72 58L60 50'], ['L34 72L38 90', 'L66 72L72 86'], [2, 4]),
  monke(0, ['L40 58L62 56', 'L60 58L38 56'], ['L32 76L40 88', 'L68 76L88 78'], [0, 5]),
  monke(-3, ['L70 40L68 16', 'L36 58L46 64'], ['L30 74L28 90', 'L70 74L72 90']),
  monke(-6, ['L62 60L44 62', 'L30 48L16 38'], ['L34 76L24 90', 'L64 76L72 90'], [-3, 3]),
  monke(0, ['L30 36L18 18', 'L70 60L84 76'], ['L34 78L28 90', 'L66 78L72 90']),
  monke(3, ['L34 38L46 24', 'L70 50L92 48'], ['L38 78L36 90', 'L62 78L64 90']),
  monke(8, ['L72 38L90 20', 'L52 38L32 32'], ['L38 78L32 90', 'L62 78L66 90'], [-3, 6]),
];
const puffs = f => svg([[24, 78, .6], [46, 60, .85], [72, 34, 1.15]].map(([x, y, s], i) => `<g transform="translate(${x} ${y}) scale(${s})" stroke="${INK}" stroke-width="2.800" stroke-linejoin="round">${f(i)}</g>`).join(''));
const MANY = ['#ff3d7f', '#4be1ff', '#ffcb1f', '#7cf08a'];
const TRAIL = [
  puffs(() => '<path d="M-12 4a9 9 0 0 1 6-17 12 12 0 0 1 21 3 9 9 0 0 1-2 18c-6 5-18 4-25-4z" fill="#ffb01f"/>'),
  puffs(i => `<circle r="18" fill="#a8ecff" fill-opacity=".45"/><path d="M-10-4a11 11 0 0 1 8-8" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"/>`),
  puffs(i => `<path d="M0-16c7 0 4 8 10 8s10-3 8 5-9 2-8 8 5 13-3 12-5-8-10-6-9 8-12 2 5-9 2-13-9-9-1-11 7 5 9 1-2-6 5-6z" fill="${MANY[i]}"/>`),
  puffs(() => '<ellipse cy="6" rx="17" ry="12" fill="#ffd21f"/><circle cx="7" cy="-9" r="10" fill="#ffd21f"/><path d="M15-11l11 3-10 5z" fill="#ff8a1e"/><circle cx="9" cy="-11" r="2.500" fill="#1c1230" stroke="none"/>'),
  puffs(() => '<path d="M0-19l6 12 13 2-10 9 3 14-12-7-12 7 3-14-10-9 13-2z" fill="#ffcb1f"/>'),
  svg([[20, 80], [36, 62], [28, 40], [52, 70], [56, 48], [48, 24], [72, 54], [70, 30], [86, 14], [84, 74]].map(([x, y], i) => `<rect x="-7" y="-4.500" width="14" height="9" rx="2" transform="translate(${x} ${y}) rotate(${i * 47})" fill="${MANY[i % 4]}" stroke="${INK}" stroke-width="2"/>`).join('')),
  puffs(i => `<ellipse rx="18" ry="13" fill="none" stroke="${INK}" stroke-width="12"/><ellipse rx="18" ry="13" fill="none" stroke="${MANY[i]}" stroke-width="6.500"/>`),
];
const NONE = svg(`<circle cx="50" cy="50" r="26" fill="none" stroke="#8d7cc4" stroke-width="9"/><path d="M32 68L68 32" stroke="#8d7cc4" stroke-width="9" stroke-linecap="round"/>`);
const STAMP = STAMPS.map(s => s ? svg(`<g transform="translate(6 6) scale(.88)"><path d="${s[1]}" fill="${s[0]}" fill-rule="evenodd" stroke="${INK}" stroke-width="6" stroke-linejoin="round" paint-order="stroke"/></g>`) : NONE);
const DROP = svg(`<ellipse cx="50" cy="88" rx="30" ry="7" fill="${INK}" opacity=".4"/><path d="M39 10v44H24l26 30 26-30H61V10z" fill="#4be1ff" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>`);
export const drawnHtml = (kind, i) => kind == 'dance' ? DANCE[i] : kind == 'trail' ? TRAIL[i] : kind == 'stamp' ? STAMP[i] : i ? '' : kind == 'entry' ? DROP : NONE;
// a picture for a card. pic(key) makes the ones taken from meshes
export function art(kind, i, pic, w) {
  if (!DRAWN.includes(kind) && i) return pic(picKey(kind, i), w, 1);
  const e = document.createElement('span');
  e.className = 'pic ex-art';
  e.innerHTML = drawnHtml(kind, i);
  return e;
}
