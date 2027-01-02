// Every drawn icon that is used in more than one place, one of each, all on a 24 box: icon(name, class).
// Bodies without a fill of their own take the colour of the place they are in (currentColor), their second tone and
// light spot are laid over it. Always hidden from screen readers: where an icon stands alone, its button or box
// carries the name. SHAPE is shared with the touch buttons (input.ts) and upgrade cards.

const INK = '#1c1230',
  W = '#fff';

// outlined game icons: ink line, two tones, a light spot
const out = (s, w = 1.7) =>
  `<g stroke="${INK}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round">${s}</g>`;
const shade = (d) => `<path d="${d}" fill="${INK}" fill-opacity=".24" stroke="none"/>`;
const light = (d, w = 1.5) => `<path d="${d}" fill="none" stroke="${W}" stroke-opacity=".8" stroke-width="${w}"/>`;
// flat signs for buttons
const line = (d, w) =>
  `<path d="${d}" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;

// the shapes that the line icons (touch buttons, upgrade cards) share with the solid ones
export const SHAPE = {
  bolt: 'M13.5 1.5 4 13.5h6L8.5 22.5 20 9.5h-6.5L16 1.5z',
  heart:
    'M12 21.5C5.5 17 2 13 2 8.5 2 5.3 4.3 3 7.2 3c2.1 0 3.800 1.100 4.800 2.900C13 4.100 14.700 3 16.800 3 19.700 3 22 5.300 22 8.500c0 4.500-3.5 8.500-10 13z',
  star: 'M12 1.800 15 8.200 22 9.100 16.900 13.900 18.200 20.900 12 17.500 5.800 20.900 7.100 13.900 2 9.100 9 8.200z',
  shield: 'M12 1.800 20.500 4.8v6.700c0 5.3-3.500 8.800-8.500 10.8-5-2-8.500-5.500-8.500-10.8V4.8z',
};

// one banana: curved, tapered, a stem, a brown tip, a light line. `mark` is the band of a team
const banana = (mark?) =>
  out(
    '<path d="M13.600 5.600 14.200 1.600 17.400 1.900 16.900 5.200z" fill="#a8741f"/>' +
      '<path d="M13.600 5.200 17 4.800C21 8 22.800 12.500 20.800 16.800 18 22.700 9 24 2.800 19.800L3.400 17.600C8.500 18 12 16.300 13.600 13 14.800 10.500 14.600 7.5 13.600 5.200z" fill="#ffcb1f"/>' +
      '<path d="M20.800 14C20 20 11 23.500 3.5 20 10 21.500 18 19.500 20.800 14z" fill="#e8930c" stroke="none"/>' +
      (mark
        ? `<path d="M16.800 8.500C19.500 14 15 19.500 7.5 19.600" fill="none" stroke="${mark}" stroke-width="3"/>`
        : '<path d="M16.600 8.200C18.600 12 17.200 15.800 13 18" fill="none" stroke="#fff3a6" stroke-width="1.700"/>') +
      '<path d="M3.400 17.600 1.800 18.200 1.500 20 2.800 20.300z" fill="#6b4320" stroke-width="1.500"/>',
  );

// one arrow, turned for the four ways
const arrow = (turn) => {
  const a = out(
    '<path d="M12 2 21.500 12.500H16V21.500H8V12.500H2.500z"/>' +
      shade('M12 3.5 20 11.800H15V20.700H12z') +
      light('M6.300 10.800 11 5.700'),
  );
  return turn ? `<g transform="rotate(${turn} 12 12)">${a}</g>` : a;
};

const MOUSE = (left?, right?, wheel?) =>
  out(
    '<rect x="4.5" y="2" width="15" height="20.5" rx="7.5" fill="#fff"/>' +
      (left ? '<path d="M4.500 10.500v-1A7.500 7.500 0 0 1 12 2v8.500z" fill="#ee2f78"/>' : '') +
      (right ? '<path d="M19.500 10.500v-1A7.500 7.500 0 0 0 12 2v8.500z" fill="#ee2f78"/>' : '') +
      '<path d="M4.800 10.700h14.4M12 2.5v8" fill="none"/>' +
      `<rect x="${wheel ? 9.5 : 10.3}" y="${wheel ? 3.8 : 4.8}" width="${wheel ? 5 : 3.4}" height="${wheel ? 8.4 : 5.4}" rx="${wheel ? 2.5 : 1.7}" fill="${wheel ? '#ee2f78' : '#ffcb1f'}" stroke-width="1.400"/>`,
    1.8,
  );

const BODY = {
  // ---------- things ----------
  banana: banana(),
  crown: out(
    '<path d="M3.5 18 2.5 7.5 8 11 12 4.5 16 11 21.500 7.5 20.500 18z" fill="#ffcb1f"/><path d="M3.500 17h17v4.500h-17z" fill="#f29a0c"/>' +
      '<circle cx="2.800" cy="6.8" r="1.5" fill="#ffcb1f"/><circle cx="12" cy="3.6" r="1.7" fill="#ffcb1f"/><circle cx="21.200" cy="6.8" r="1.5" fill="#ffcb1f"/>' +
      '<path d="M12 11.5 14 14 12 16.500 10 14z" fill="#ee2f78" stroke-width="1.200"/>' +
      light('M5.300 11.800 5.700 15', 1.4),
  ),
  heart: out(
    `<path d="${SHAPE.heart}"/>` +
      shade(
        'M21.200 8.500c0 4.200-3.400 7.900-9.200 12.100-2-1.400-3.7-2.8-5-4.200 6 1.500 12.500-2.5 13-10 .8.6 1.2 1.200 1.200 2.100z',
      ) +
      light('M5 8.800C5 7 6.2 5.800 8 5.700', 1.8),
  ),
  flame: out(
    '<path d="M13.500 1.500c.5 5 6.500 7.500 6.500 13.500 0 4.500-3.500 7.500-8 7.500s-8-3-8-7.500c0-3 1.500-5 3-6.500 0 2 1 3.200 2.2 3.5C8.5 7.500 10 4 13.500 1.500z"/>' +
      '<path d="M12.500 11c.5 2.500 3.500 4 3.500 6.500a4 4 0 0 1-8 0c0-2.5 2.500-3.500 4.500-6.500z" fill="#fff" fill-opacity=".6" stroke="none"/>',
  ),
  bolt: out(
    `<path d="${SHAPE.bolt}"/>` + shade('M19 10 9.500 21l1.700-8.300L14 10z') + light('M12.500 4.500 7 11.500', 1.4),
  ),
  star: out(
    `<path d="${SHAPE.star}"/>` +
      shade('M12 3.500 14.600 9l6 .8-4.4 4.2 1.100 5.800L12 16.800z') +
      light('M7.500 10.200 10 9.800 11 7.500', 1.4),
  ),
  shield: out(
    `<path d="${SHAPE.shield}"/>` + shade('M12 3 19.600 5.6v5.9c0 4.6-3 7.8-7.6 9.7z') + light('M6 11V6.800L9.5 5.500'),
  ),
  clock: out(
    '<circle cx="12" cy="13" r="9.5"/><path d="M10 1.800h4v2h-4z"/><circle cx="12" cy="13" r="6.5" fill="#fff6e6"/><path d="M12 9v4.5l3 1.8" fill="none" stroke-width="2"/>',
  ),
  car: out(
    '<path d="M2 17.500v-5l3-1.200L8 5.800h8l3.500 5.500 2.500 1.200v5z"/><path d="M9 7.5h6l2.300 4H6.8z" fill="#bfe9ff" stroke-width="1.300"/>' +
      shade('M2.800 15h18.4v2H2.800z') +
      '<circle cx="7" cy="18" r="3" fill="#3a2a66"/><circle cx="17" cy="18" r="3" fill="#3a2a66"/><circle cx="7" cy="18" r="1" fill="#fff" stroke="none"/><circle cx="17" cy="18" r="1" fill="#fff" stroke="none"/>',
  ),
  // ---------- the way out of Zombies ----------
  rotor: out(
    '<path d="M2 5.500h9v3H2zM13 5.500h9v3h-9z" fill="#b9bfd4"/><path d="M10.500 8h3v5h-3z" fill="#8d93a8"/><path d="M5 20c0-5 3-7.500 7-7.500s7 2.500 7 7.500z" fill="#e0525f"/><circle cx="12" cy="7" r="2.600" fill="#ffcb1f"/>' +
      light('M8 17.500c.5-1.500 1.500-2.500 2.800-2.800'),
  ),
  cartwheel: out(
    '<circle cx="12" cy="12" r="10" fill="#6a4fae"/><circle cx="12" cy="12" r="6.500" fill="#b9bfd4"/><circle cx="12" cy="12" r="2.500" fill="#ffcb1f"/>' +
      light('M6 9.500C7 7.500 8.500 6.500 10.500 6'),
  ),
  fuel: out(
    '<path d="M4 8 8 4h9l3 3v14.500H4z" fill="#e0525f"/><path d="M13 1.500h5V4h-5z" fill="#ffcb1f"/><path d="M12 10c3 3.500 3.500 5 3.500 6.200a3.500 3.500 0 0 1-7 0C8.500 15 9 13.500 12 10z" fill="#ffcb1f"/>' +
      light('M6 9.500 8.500 7'),
  ),
  battery: out(
    '<path d="M5 3.500h4V7H5zM15 3.500h4V7h-4z" fill="#b9bfd4"/><path d="M2 7h20v14H2z" fill="#2fa08f"/><path d="M5 14h5M7.500 11.500v5M14 14h5" fill="none" stroke="#fff" stroke-width="2.200"/>',
  ),
  exit: out(
    '<path d="M3 3h11v18H3z" fill="#6a4fae"/><path d="M10 9.500h6V5.500L23 12l-7 6.500v-4h-6z" fill="#8dff3c"/>',
  ),
  // ---------- power ups ----------
  jump: out(
    '<path d="M12 1.500 21 10.500l-3.200 3.200L12 8l-5.800 5.700L3 10.500z"/><path d="M12 10.500 21 19.500l-3.200 3.200L12 17l-5.800 5.700L3 19.500z"/>' +
      light('M6 10.500 11.5 5M6 19.500 11.5 14', 1.3),
  ),
  rage: out(
    '<path d="M4 9 5.500 2 8 8zM9.500 7.5 12 1l2.500 6.500zM16 8l2.500-6L20 9z" fill="#ffcb1f"/>' +
      '<path d="M3.500 11.500a2.200 2.200 0 0 1 4.300-.8 2.200 2.200 0 0 1 4.3-.4 2.200 2.200 0 0 1 4.300 .2 2.2 2.2 0 0 1 4.100 1V17c0 2.5-2 3.5-3 4v1.5H7V20c-2.500-1-4-2.500-4-5z"/>' +
      '<path d="M7.800 11v4M12.100 10.500V15M16.4 11v4" fill="none" stroke-width="1.300"/><rect x="3" y="14.500" width="11" height="4" rx="2"/>' +
      light('M4.800 11.800 6 10.500', 1.2),
    1.5,
  ),
  disguise: out(
    '<path d="M6 9.5 7.8 3c1-1.500 2.800 0 4.200 0s3.200-1.500 4.200 0L18 9.500z"/><path d="M6.5 7h11v2h-11z" fill="#ee2f78" stroke="none"/><path d="M1.5 9.500h21v2.8h-21z"/>' +
      '<circle cx="7.200" cy="17.500" r="4"/><circle cx="16.800" cy="17.500" r="4"/><path d="M11 17h2" fill="none"/>' +
      light('M5 16.500 6.5 15M14.600 16.500 16 15', 1.3),
  ),
  heal: out(
    '<path d="M8.500 2.500h7v6h6v7h-6v6h-7v-6h-6v-7h6z"/>' +
      shade('M15 15h5.700V12H12v9h3z') +
      light('M10 7V4.200h3M4 12.500V10h3'),
  ),
  // ---------- the kinds on the reward road ----------
  gun: out(
    '<path d="M5 12.500h7.5L11 21.500H5z" fill="#6a4fae"/><path d="M12 13c3 0 3.500 4.500-.3 4.500" fill="none"/>' +
      '<path d="M2 8.500C2 6.5 3.500 5.500 5.500 5.500h10v8H4c-1.300 0-2-.8-2-2z"/><path d="M15 7h5v5h-5z"/><path d="M19 5.500h3.500v8H19z" fill="#ffcb1f"/><path d="M6 3h4v2.500H6z" fill="#ffcb1f"/>' +
      shade('M2.800 11h12v1.8H4c-.8 0-1.200-.6-1.200-1.8z') +
      light('M4.8 8h7', 1.6),
  ),
  skin: out(
    '<path d="M12 1.500C16.500 8 19.500 11.500 19.500 15.200a7.5 7.300 0 0 1-15 0C4.500 11.500 7.5 8 12 1.5z"/>' +
      shade(
        'M18.700 15.200c0 4-3 6.500-6.700 6.5-2.2 0-4-.8-5.200-2.2 5.5 2 11.700-2 10.2-9 1.100 1.800 1.700 3.300 1.700 4.7z',
      ) +
      light('M8 15c0-2 1-3.500 2.5-5.600', 1.9),
  ),
  avatar: out(
    '<path d="M8.500 2.500 2 6l2.200 6 2.8-1v10.500h10V11l2.800 1L22 6l-6.5-3.500c-.5 3.800-6.500 3.800-7 0z"/>' +
      shade('M13.500 11h2.800v9.7h-2.8z') +
      '<path d="M9 2.8c.6 4 5.400 4 6 0" fill="none" stroke="#fff" stroke-width="1.3"/>' +
      light('M4.500 7 7.500 5.300'),
  ),
  tag: out(
    '<path d="M2 12 8 4.500h12.5c.8 0 1.5.7 1.5 1.500v12c0 .8-.7 1.5-1.5 1.5H8z"/>' +
      shade('M3.5 13.500 8.3 19h12.900v-3H9z') +
      '<circle cx="7.300" cy="12" r="1.9" fill="#fff" stroke-width="1.300"/>' +
      '<path d="M11.500 9.500h7M11.500 14h5" fill="none" stroke="#fff" stroke-width="2.200"/>',
  ),
  dance:
    out(
      '<path d="M13 9.5 10.500 14.5 6 21.500M11 14.5l5.500 2.800.8 4.700M12.500 10 7 10.800 4 6.800M12.5 10l5 .3L20.500 5" fill="none" stroke-width="5.2"/>',
    ) +
    line(
      'M13 9.5 10.500 14.500 6 21.500M11 14.5l5.500 2.8.8 4.7M12.500 10 7 10.800 4 6.800M12.5 10l5 .3L20.500 5',
      2.4,
    ).replace('currentColor', 'var(--c,#ff6aa5)') +
    out('<circle cx="14" cy="5" r="3.8"/>' + light('M12.200 4.500 13.5 3', 1.2)),
  trail:
    out(
      '<path d="M2 20.500 9.500 9l5.500 5.500z"/><path d="M2 12.500 9 7.5M11.500 22l5-6.500" fill="none" stroke-width="3.600"/>',
    ) +
    line('M2 12.500 9 7.5M11.500 22l5-6.500', 1.3) +
    out(`<path d="${SHAPE.star}" transform="translate(7.2 .2) scale(.68)" stroke-width="2.400"/>`) +
    light('M13 8.500l2-.3.8-1.700', 1.1),
  // coming in under a parachute
  entry: out(
    '<path d="M4.500 10 10 17M19.500 10 14 17M12 10v6" fill="none" stroke-width="1.400"/><path d="M2 10.500C2 5 6.500 2 12 2s10 3 10 8.5c-2-2-4.5-2-6.500 0-2-2-5-2-7 0-2-2-4.5-2-6.500 0z"/>' +
      '<path d="M8.500 10C8.8 5 10 2.500 12 2.200c2 .3 3.2 2.800 3.5 7.8-2-1.6-5-1.6-7 0z" fill="#fff" stroke-width="1.200"/><rect x="7.500" y="15.500" width="9" height="7" rx="1.5" fill="#c9853f"/>' +
      '<path d="M12 16v6" fill="none" stroke-width="1.300"/>' +
      light('M4.800 7C5.5 5.5 6.5 4.700 8 4.200', 1.3),
  ),
  pet: out(
    '<path d="M12 11.500c3.5 0 7 5 6 8s-3.800 1.500-6 1.500-5 1.500-6-1.5 2.5-8 6-8z"/><ellipse cx="4.300" cy="10.500" rx="2.4" ry="3" transform="rotate(-20 4.3 10.5)"/><ellipse cx="9" cy="5.300" rx="2.500" ry="3.200"/>' +
      '<ellipse cx="15.500" cy="5.300" rx="2.500" ry="3.200"/><ellipse cx="19.800" cy="10.500" rx="2.4" ry="3" transform="rotate(20 19.8 10.5)"/>' +
      light('M9 16.500c.6-1.5 1.600-2.500 2.8-2.8M8.200 4.500l.8-1', 1.3),
    1.5,
  ),
  // ---------- ways and mice ----------
  up: arrow(0),
  right: arrow(90),
  down: arrow(180),
  left: arrow(270),
  mouse: MOUSE(),
  lmb: MOUSE(1),
  rmb: MOUSE(0, 1),
  wheel: MOUSE(0, 0, 1),
  // ---------- flat signs ----------
  lock:
    line('M7.500 11V8a4.500 4.500 0 0 1 9 0v3', 3) +
    '<path fill-rule="evenodd" d="M7 10h10a3 3 0 0 1 3 3v6a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3v-6a3 3 0 0 1 3-3zM12 13a2 2 0 0 0-1.100 3.700V19h2.2v-2.3A2 2 0 0 0 12 13z"/>',
  tick: line('M4 13l5 5L20 6', 4),
  cross: line('M6 6l12 12M18 6L6 18', 4),
  plus: line('M12 4v16M4 12h16', 4.5),
  prev: line('M15 5l-8 7 8 7', 4),
  next: line('M9 5l8 7-8 7', 4),
  head:
    '<circle cx="12" cy="12" r="8" fill="none" stroke="currentColor" stroke-width="3"/>' +
    line('M12 1v6M12 17v6M1 12h6M17 12h6', 3),
  dice: '<rect x="2.500" y="2.500" width="19" height="19" rx="5"/><g fill="var(--hole,#fff)"><circle cx="8" cy="8" r="2"/><circle cx="16" cy="8" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="8" cy="16" r="2"/><circle cx="16" cy="16" r="2"/></g>',
  block:
    '<circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="3.400"/>' + line('M6 6l12 12', 3.4),
  dials:
    line('M3 7h6M17 7h4M3 17h3M14 17h7', 3) +
    '<circle cx="13" cy="7" r="3" fill="none" stroke="currentColor" stroke-width="3"/><circle cx="10" cy="17" r="3" fill="none" stroke="currentColor" stroke-width="3"/>',
  copy: '<rect x="8" y="8" width="13" height="13" rx="3"/>' + line('M16 4.500H6A2 2 0 0 0 4 6.500V16', 3),
  gear: '<path fill-rule="evenodd" d="M10 1h4l.6 3 2 .9 2.600-1.700 2.800 2.800L20.300 8.600l.9 2 2.800.5v4l-2.900.6-.9 2 1.700 2.500-2.800 2.800-2.600-1.700-2 .9-.5 2.800h-4l-.6-2.900-2-.9-2.500 1.700-2.800-2.800 1.700-2.600-.9-2L0 15v-4l2.900-.6.9-2L2.100 5.900l2.800-2.8 2.600 1.700 2-.9zM12 8.500a3.500 3.500 0 1 0 0 7 3.500 3.500 0 0 0 0-7z"/>',
  inf: line('M8 8a4 4 0 1 0 0 8c4 0 4-8 8-8a4 4 0 1 1 0 8c-4 0-4-8-8-8z', 3),
};

const wrap = (body, cls, color) =>
  `<svg${cls ? ` class="${cls}"` : ''} viewBox="0 0 24 24" fill="${color}" aria-hidden="true">${body}</svg>`;
// cls '' leaves the size to the CSS of the place. color 'inherit' lets the CSS of a parent set the fill
export const icon = (name, cls = 'ico', color = 'currentColor') => wrap(BODY[name], cls, color);
export const hasIcon = (name) => name in BODY;
// the banana with a team's band, for the heist
export const teamBanana = (team, cls = '') => wrap(banana(team), cls, 'currentColor');
// the bare drawing, for a picture with a box of its own (the stickers)
export const iconBody = (name) => BODY[name];
