// The maps in the order the players see them. js/net/schema.js only lets these through.
// Every id has a file js/maps/<id>.js. The city comes with the page, the others are fetched when they are needed
export const NAMES = { city: 'City', sea: 'Splash bay', island: 'Villain island', space: 'Space station', snow: 'Snow base', temple: 'Jungle temple', forest: 'Whisper Woods' };
export const MAPS = Object.keys(NAMES);
// Made for the mode Horror. A host can pick it for any match, but the random draw of the others is out of DRAW
export const HORROR = 'forest', DRAW = MAPS.filter(id => id != HORROR);

// Small drawn pictures, 96 by 60
const INK = '#1c1230', line = `stroke="${INK}" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"`;
const svg = (sky, s) => `<svg viewBox="0 0 96 60" aria-hidden="true"><rect width="96" height="60" fill="${sky}"/>${s}</svg>`;
const p = (d, c, more = '') => `<path d="${d}" fill="${c}" ${line} ${more}/>`;
const wave = (c, y) => p(`M-3 ${y}q8-6 16 0t16 0 16 0 16 0 16 0 16 0 16 0V64H-3z`, c);
export const PICS = {
  '': svg('#7c3df0', p('M30 21 48 12 66 21V42L48 52 30 42z', '#fff6e6') + p('M30 21 48 30 66 21M48 30V52', 'none') + `<g fill="${INK}"><ellipse cx="48" cy="21" rx="3.4" ry="2"/><circle cx="36" cy="31" r="2.2"/><circle cx="42" cy="42" r="2.2"/><circle cx="54" cy="42" r="2.2"/><circle cx="57" cy="37" r="2.2"/><circle cx="60" cy="31" r="2.2"/></g>`),
  city: svg('#7fd3f5', p('M-3 48H99V64H-3z', '#ffe7b8') + p('M10 26H28V50H10z', '#f5547f') + p('M34 12H56V50H34z', '#ffb52e') + p('M64 22H84V50H64z', '#23a99b') + p('M30 7H92M76 7V22', 'none') + `<path d="M15 32h8M15 40h8M39 19h12M39 28h12M39 37h12M69 29h10M69 38h10" stroke="#3b2b66" stroke-width="4"/>`),
  sea: svg('#8fdcf7', wave('#2fc4e0', 40) + p('M30 42q18-15 36 0z', '#fbe3ae') + p('M47 35q3-12-1-21', 'none') + p('M46 15q-13-5-17 5q10-4 17-5q12-7 18 4q-10-4-18-4q-6 4-7 12q-2-9 7-12z', '#35c46a') + p('M70 44q-3-12 2-17q7-4 9 3l-6 1q-2 5 3 8q9-2 9 5z', '#ff6fa8') + p('M8 36H28L25 44H12z', '#a8623a') + p('M18 35V20l9 12z', '#fff6e6') + wave('#1f8fe0', 51)),
  island: svg('#ff9e6b', p('M16 52 38 18H58L82 52z', '#5b4a7a') + p('M38 18H58L54 24 50 21 47 38 44 23z', '#ff5a1f') + p('M44 14q-8-8 3-11 12-2 9 6', '#fff6e6') + wave('#23b6c9', 52)),
  space: svg('#241a5c', `<g fill="#fff"><circle cx="12" cy="12" r="1.5"/><circle cx="80" cy="10" r="1.5"/><circle cx="88" cy="40" r="1.5"/><circle cx="22" cy="48" r="1.5"/></g>` + p('M4 24H26V36H4zM70 24H92V36H70z', '#3aa0ff') + p('M26 30H70', 'none') + `<circle cx="48" cy="30" r="15" fill="#dfe6f7" ${line}/><circle cx="48" cy="30" r="6" fill="#ff8a1e" ${line}/>`),
  snow: svg('#9ccdf5', p('M-4 54 22 16 42 40 62 10 100 54z', '#7f93c4') + p('M22 16 12 31 20 28 26 32 31 27zM62 10 50 28 59 25 66 30 76 26z', '#fff') + p('M30 44q16 12 30 0z', '#ff8a1e', 'transform="rotate(-24 46 44)"') + p('M-3 52H99V64H-3z', '#fff')),
  temple: svg('#ffd07a', p('M-3 50H99V64H-3z', '#3f9d4a') + p('M12 50V42H22V33H32V24H64V33H74V42H84V50z', '#9aa67c') + p('M40 24V14H56V24zM43 50V36H53V50z', '#7a8560') + p('M12 42q5 9 2 13M74 33q6 10 2 17', 'none')),
  forest: svg('#1d2b5e', `<circle cx="62" cy="22" r="15" fill="#ffefb8" ${line}/><g fill="#e5cf8e"><circle cx="57" cy="17" r="3"/><circle cx="68" cy="27" r="2.4"/></g>` + p('M-3 46q20-7 50-3t52-2V64H-3z', '#3d5f78') + p('M12 64 15 33 5 21 16 27 17 8 21 27 32 17 23 34 27 64z', '#6b4d78') + p('M76 64 79 30 70 20 80 24 82 4 86 25 97 14 88 33 91 64z', '#6b4d78') + p('M37 64q-1-14 12-14t12 14z', '#2f6b5c') + `<g fill="#ffe14a"><ellipse cx="44" cy="57" rx="3" ry="3.6"/><ellipse cx="54" cy="57" rx="3" ry="3.6"/></g><g fill="${INK}"><ellipse cx="44.6" cy="57" rx="1" ry="2.8"/><ellipse cx="53.4" cy="57" rx="1" ry="2.8"/></g>`),
};
