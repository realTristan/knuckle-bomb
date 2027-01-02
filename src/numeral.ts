// Roman numerals as drawn strokes, for the prestige badges and the prestige page (prestigeui.ts).
import { ROMAN } from './prestige.ts';
const WIDE = { I: 2.2, V: 6.4, X: 6.4 },
  GAP = 2.2;
// the path and how wide it is, 10 high with its top left corner at 0
export function strokes(n) {
  let x = 0,
    d = '';
  for (const g of ROMAN[n]) {
    const w = WIDE[g],
      at = (v) => +(x + v).toFixed(1);
    if (g == 'I') {
      d += `M${at(1.1)} 0v10`;
    } else if (g == 'V') {
      d += `M${at(0)} 0L${at(3.2)} 10L${at(6.4)} 0`;
    } else {
      d += `M${at(0)} 0L${at(6.4)} 10M${at(6.4)} 0L${at(0)} 10`;
    }
    x += w + GAP;
  }
  const w = +(x - GAP).toFixed(1);
  // the bars top and bottom, as on the steps of a rank
  return { d: d + `M-1.2 0H${w + 1.2}M-1.2 10H${w + 1.2}`, w };
}
// a big one on its own, in the colour c
export function numeral(n, c = '#fff') {
  const { d, w } = strokes(n);
  return `<svg class="pr-num" viewBox="-3.5 -2.500 ${w + 7} 15" fill="none" stroke-linecap="round" stroke-linejoin="round" role="img" aria-label="${ROMAN[n]}"><path d="${d}" stroke="#1c1230" stroke-width="3.800"/><path d="${d}" stroke="${c}" stroke-width="1.900"/></svg>`;
}
