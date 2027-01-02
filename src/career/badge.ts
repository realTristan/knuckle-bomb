// The rank badge: a knuckle fist that gets richer with every rank, in the frame of a prestige. Read src/career.ts first.
// Pure drawing, no state and no game: give it a rank (0..7, see ranks.ts), a step (1..3) and a prestige (0..10) and it
// returns the SVG as text. Used by nearly every screen that shows a player.
//
// Careful: rank and prestige of other players come over the network, badge() clamps the prestige, the rank must be valid.
import { RANKS } from '../ranks.ts';
import { PRESTIGE, ROMAN, MOST } from '../prestige.ts';
import { strokes } from '../numeral.ts';

// ---------- the badge: a knuckle fist that gets richer with every rank ----------
const INK = '#1c1230';
const CROWN = 'M15 17V6l5 4 4-7 4 7 5-4v11z',
  WINGS = 'M11 17 1 12l3 9-3 4 4 3-1 6 9-3zM37 17l10-5-3 9 3 4-4 3 1 6-9-3z';
const STAR = Array.from({ length: 20 }, (_, i) => {
  const r = i % 2 ? 18 : 24,
    a = (i * Math.PI) / 10;
  return `${(24 + Math.sin(a) * r).toFixed(1)} ${(24 - Math.cos(a) * r).toFixed(1)}`;
}).join(' ');
// ---------- the frame of a prestige: richer in three stages, everything at X ----------
const points = (n, out, inner, turn = 0) =>
  Array.from({ length: n * 2 }, (_, i) => {
    const r = i % 2 ? inner : out,
      a = (i / n + turn) * Math.PI;
    return `${(24 + Math.sin(a) * r).toFixed(1)} ${(26 - Math.cos(a) * r).toFixed(1)}`;
  }).join(' ');
const BURST = points(18, 25, 19),
  SPIKES = points(8, 25.5, 15, 0.125);
const FEATHERS =
  'M10 15-.5 9 2 17-1 20 2.500 24-.5 29 4 31.500 3 38 13 34zM38 15l10.500-6L46 17l3 3-3.500 4 3 5-4.500 2.500 1 6.500-10-4z';
const gem = (x, y, c, r = 3) =>
  `<path d="M${x} ${y - r}l${r} ${r}-${r} ${r}-${r}-${r}z" fill="${c}" stroke-width="1.100"/>`;
function frame(pr) {
  const [a, b, d] = PRESTIGE[pr].c,
    gold = '#ffcb1f',
    stage = pr == MOST ? 4 : Math.ceil(pr / 3);
  let s = '';
  if (stage == 4) {
    s += `<polygon points="${BURST}" fill="${gold}"/><path d="${FEATHERS}" fill="#fff6d6"/>`;
  }
  if (stage == 3) {
    s += `<polygon points="${SPIKES}" fill="${a}"/>`;
  }
  if (stage == 2 || stage == 3) {
    s += `<path d="${WINGS}" fill="${stage == 3 ? b : a}" transform="translate(24 26) scale(1.04) translate(-24 -22)"/>`;
  }
  s += `<path d="M13 7H35L44 17V35L24 48.500 4 35V17z" fill="${pr == MOST || pr == 8 ? b : a}"/>`;
  s += `<path d="M15 10.500H33L40.500 19V33L24 44.500 7.500 33V19z" fill="${d}"/><path d="M16 12.500H32L38.500 20V32L24 42 9.500 32V20z" fill="none" stroke="${pr == MOST ? gold : b}" stroke-width="1.300"/>`;
  // one, two or three gems in each stage
  const n = pr == MOST ? 3 : ((pr - 1) % 3) + 1,
    light = stage > 1 ? '#fff' : a,
    jewel = pr == MOST ? gold : light;
  if (n > 1) {
    s += gem(5, 26, jewel) + gem(43, 26, jewel);
  }
  if (n != 2) {
    s += gem(24, 45.5, jewel, 3.5);
  }
  return s;
}
// the numeral on a small plate at the top
function plate(pr) {
  const [a] = PRESTIGE[pr].c,
    { d, w } = strokes(pr),
    half = w / 2 + 5;
  return (
    `<path d="M${24 - half} -.200H${24 + half}L${27 + half} 6.800 ${24 + half} 13.800H${24 - half}L${21 - half} 6.800z" fill="${INK}" stroke="${pr == MOST ? '#ffcb1f' : a}" stroke-width="1.500"/>` +
    `<path d="${d}" transform="translate(${24 - w / 2} 3.100) scale(1 .74)" fill="none" stroke="#fff" stroke-width="2.100" stroke-linecap="round"/>`
  );
}
/** The rank in words, for tips and screen readers. */
export const rankLabel = (i, step = 0, pr = 0) =>
  (pr ? `Prestige ${ROMAN[pr]}, ` : '') + RANKS[i].name + (step ? ' ' + ['I', 'II', 'III'][step - 1] : '');
/** The badge as an SVG string. */
export function badge(i, step = 0, pr = 0) {
  pr = Math.max(0, Math.min(MOST, pr | 0));
  const { c, dark } = RANKS[i],
    gold = i == 7 ? '#ffcb1f' : c;
  let s = '';
  if (i >= 6) {
    s += `<polygon points="${STAR}" fill="${gold}"/>`;
  }
  if (i >= 4) {
    s += `<path d="${WINGS}" fill="${c}"/>`;
  }
  s += i
    ? `<path d="M24 5 41 12v17L24 45 7 29V12z" fill="${dark}"/>`
    : `<circle cx="24" cy="25" r="19" fill="${dark}"/>`;
  // four knuckles, the hand and the thumb across it
  s += [0, 1, 2, 3]
    .map(
      (k) =>
        `<rect x="${13 + k * 5.5}" y="${k == 1 || k == 2 ? 16 : 18}" width="5.5" height="12" rx="2.7" fill="${c}"/>`,
    )
    .join('');
  s += `<rect x="13" y="23" width="22" height="13" rx="5" fill="${c}"/><rect x="11" y="27.500" width="17" height="5.500" rx="2.700" fill="${c}"/>`;
  if (i >= 2) {
    s += `<rect x="17" y="35" width="14" height="5" rx="1.500" fill="${i >= 3 ? gold : '#fff'}"/>`;
  }
  if (i >= 3) {
    s += `<path d="${CROWN}" fill="#ffcb1f"${i == 7 ? ' transform="translate(-7.2 -3) scale(1.3)"' : ''}/>`;
  }
  if (i >= 5) {
    s += '<path d="M31 27.500 35 31.500 31 35.500 27 31.500z" fill="#fff"/>';
  }
  if (pr) {
    s = frame(pr) + `<g transform="translate(24 27.500) scale(.66) translate(-24 -25)">${s}</g>`;
  }
  if (step) {
    const w = step * 5 + 3,
      x = 24 - w / 2;
    s += `<rect x="${x - 1}" y="36" width="${w + 2}" height="12" rx="3" fill="${INK}"/><path d="${Array.from({ length: step }, (_, k) => `M${x + 4 + k * 5} 39v6`).join('')}M${x + 2} 39h${w - 4}M${x + 2} 45h${w - 4}" fill="none" stroke="#fff" stroke-width="1.800"/>`;
  }
  if (pr) {
    s += plate(pr);
  }
  return `<svg class="bdg" viewBox="-1 -1 50 50" stroke="${INK}" stroke-width="1.600" stroke-linejoin="round" role="img" aria-label="${rankLabel(i, step, pr)}">${s}</svg>`;
}
