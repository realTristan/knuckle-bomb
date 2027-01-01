// The maps in the order the players see them. js/net/schema.js only lets these through.
// Every id has a file js/maps/<id>.js. The city comes with the page, the others are fetched when they are needed
export const NAMES = { city: 'City', sea: 'Sea battle', island: 'Villain island', space: 'Space station', snow: 'Snow base', temple: 'Jungle temple' };
export const MAPS = Object.keys(NAMES);

// Small drawn pictures, 96 by 60
const INK = '#1c1230', line = `stroke="${INK}" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"`;
const svg = (sky, s) => `<svg viewBox="0 0 96 60" aria-hidden="true"><rect width="96" height="60" fill="${sky}"/>${s}</svg>`;
const p = (d, c, more = '') => `<path d="${d}" fill="${c}" ${line} ${more}/>`;
const wave = (c, y) => p(`M-3 ${y}q8-6 16 0t16 0 16 0 16 0 16 0 16 0 16 0V64H-3z`, c);
export const PICS = {
  '': svg('#7c3df0', p('M30 21 48 12 66 21V42L48 52 30 42z', '#fff6e6') + p('M30 21 48 30 66 21M48 30V52', 'none') + `<g fill="${INK}"><ellipse cx="48" cy="21" rx="3.4" ry="2"/><circle cx="36" cy="31" r="2.2"/><circle cx="42" cy="42" r="2.2"/><circle cx="54" cy="42" r="2.2"/><circle cx="57" cy="37" r="2.2"/><circle cx="60" cy="31" r="2.2"/></g>`),
  city: svg('#7fd3f5', p('M-3 48H99V64H-3z', '#ffe7b8') + p('M10 26H28V50H10z', '#f5547f') + p('M34 12H56V50H34z', '#ffb52e') + p('M64 22H84V50H64z', '#23a99b') + p('M30 7H92M76 7V22', 'none') + `<path d="M15 32h8M15 40h8M39 19h12M39 28h12M39 37h12M69 29h10M69 38h10" stroke="#3b2b66" stroke-width="4"/>`),
  sea: svg('#8fdcf7', p('M46 8V40', 'none') + p('M48 10q16 8 1 22z', '#fff6e6') + p('M44 14q-15 8-1 18z', '#fff6e6') + p('M46 8l10-3-10-3z', INK) + p('M18 34H78L70 50H28z', '#a8623a') + `<circle cx="38" cy="42" r="2.5" fill="${INK}"/><circle cx="48" cy="42" r="2.5" fill="${INK}"/><circle cx="58" cy="42" r="2.5" fill="${INK}"/>` + wave('#1f8fe0', 51)),
  island: svg('#ff9e6b', p('M16 52 38 18H58L82 52z', '#5b4a7a') + p('M38 18H58L54 24 50 21 47 38 44 23z', '#ff5a1f') + p('M44 14q-8-8 3-11 12-2 9 6', '#fff6e6') + wave('#23b6c9', 52)),
  space: svg('#241a5c', `<g fill="#fff"><circle cx="12" cy="12" r="1.5"/><circle cx="80" cy="10" r="1.5"/><circle cx="88" cy="40" r="1.5"/><circle cx="22" cy="48" r="1.5"/></g>` + p('M4 24H26V36H4zM70 24H92V36H70z', '#3aa0ff') + p('M26 30H70', 'none') + `<circle cx="48" cy="30" r="15" fill="#dfe6f7" ${line}/><circle cx="48" cy="30" r="6" fill="#ff8a1e" ${line}/>`),
  snow: svg('#9ccdf5', p('M-4 54 22 16 42 40 62 10 100 54z', '#7f93c4') + p('M22 16 12 31 20 28 26 32 31 27zM62 10 50 28 59 25 66 30 76 26z', '#fff') + p('M30 44q16 12 30 0z', '#ff8a1e', 'transform="rotate(-24 46 44)"') + p('M-3 52H99V64H-3z', '#fff')),
  temple: svg('#ffd07a', p('M-3 50H99V64H-3z', '#3f9d4a') + p('M12 50V42H22V33H32V24H64V33H74V42H84V50z', '#9aa67c') + p('M40 24V14H56V24zM43 50V36H53V50z', '#7a8560') + p('M12 42q5 9 2 13M74 33q6 10 2 17', 'none')),
};
