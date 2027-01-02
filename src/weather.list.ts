// The weather of a match, see src/weather.ts. Plain facts, so anything may import it.
export const DRAWN = ['day', 'night', 'rain', 'sand', 'fog'];
export const SKIES = ['mix', ...DRAWN];
export const SKY_NAMES = { mix: 'Surprise', day: 'Day', night: 'Night', rain: 'Rain', sand: 'Sandstorm', fog: 'Fog' };
// how often 'mix' brings each
const ODDS = { day: 10, night: 3, rain: 3, sand: 2, fog: 2 };
// what makes sense on which map. A map may say itself with m.weather, and one that is not named has them all.
// Careful: sky and mansion draw stars of their own, so they have day only. The button in the menu has no map object to
// ask, so this table must say it (it offered rain there, and the match came out plain).
const ALLOWED = {
  sea: ['day', 'night', 'rain', 'fog'],
  space: ['day'],
  snow: ['day', 'night', 'rain', 'fog'],
  forest: ['day', 'rain', 'fog'],
  volcano: ['day', 'night'],
  sky: ['day'],
  mall: ['day', 'night'],
  kitchen: ['day', 'night'],
  studio: ['day', 'night'],
  ship: ['day', 'night', 'rain', 'fog'],
  mansion: ['day'],
  subway: ['day'],
};
// Zombies and Horror take everything that the place can have: no rain under a roof
const INSIDE = ['mall', 'kitchen', 'studio', 'subway'];
/** Which weather a map may have. */
export const allowed = (id, m, mode) => {
  if (mode == 'zombie' || mode == 'horror') {
    if (id == 'space') {
      return ['day', 'night'];
    }
    if (m?.roof || INSIDE.includes(id)) {
      return DRAWN.filter((k) => k != 'rain');
    }
    return DRAWN;
  }
  if (m?.stars) {
    return ['day'];
  }
  return m?.weather || ALLOWED[id] || DRAWN;
};
// not: what it must not be again
export function draw(id, m, mode, not) {
  const all = allowed(id, m, mode),
    l = all.length > 1 ? all.filter((k) => k != not) : all;
  let r = Math.random() * l.reduce((n, k) => n + ODDS[k], 0);
  return l.find((k) => (r -= ODDS[k]) < 0) || 'day';
}
// the next one that the picked map can have
export function nextSky(k, map, mode) {
  const l = map ? ['mix', ...allowed(map, null, mode)] : SKIES;
  return l[(l.indexOf(k) + 1) % l.length];
}

const line = 'stroke="#1c1230" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"';
const svg = (s) => `<svg viewBox="0 0 24 24" aria-hidden="true">${s}</svg>`;
const cloud = (y) =>
  `<path d="M7 ${y}h10a4 4 0 0 0 .5-8 6 6 0 0 0-11-1A4.5 4.500 0 0 0 7 ${y}z" fill="#dfe6f7" ${line}/>`;
const sun = `<path d="M12 1.500v3M12 19.500v3M1.500 12h3M19.500 12h3M4.500 4.500l2 2M17.500 17.500l2 2M19.500 4.500l-2 2M6.500 17.500l-2 2" fill="none" stroke="#ffc23d" stroke-width="2.400" stroke-linecap="round"/><circle cx="12" cy="12" r="5" fill="#ffd93d" ${line}/>`;
export const SKY_ICONS = {
  mix: svg(
    `<rect x="3.500" y="3.500" width="17" height="17" rx="5" fill="#ff6fa8" ${line}/><g fill="#fff6e6"><circle cx="8.500" cy="8.500" r="1.800"/><circle cx="12" cy="12" r="1.800"/><circle cx="15.500" cy="15.500" r="1.800"/></g>`,
  ),
  day: svg(sun),
  night: svg(`<path d="M15 3a9.500 9.500 0 1 0 6 14 8 8 0 0 1-6-14z" fill="#ffefb8" ${line}/>`),
  rain: svg(
    cloud(14) +
      '<path d="M8 17l-1.500 4M13 17l-1.500 4M18 17l-1.500 4" fill="none" stroke="#5fd0ff" stroke-width="2.400" stroke-linecap="round"/>',
  ),
  sand: svg(
    '<path d="M2 7h11a3 3 0 1 0-3-3M2 12h16a3 3 0 1 1-3 3M4 17h7a2.500 2.500 0 1 1-2.500 2.500" fill="none" stroke="#f2b45c" stroke-width="2.600" stroke-linecap="round"/>',
  ),
  fog: svg(
    cloud(13) + '<path d="M4 17h13M8 21h12" fill="none" stroke="#dfe6f7" stroke-width="2.400" stroke-linecap="round"/>',
  ),
};
