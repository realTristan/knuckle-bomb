// What can stand in the hideout and how a room is written down. Plain data with no imports: road.js counts what was
// spent here, ui.js cleans the save, the net checks the numbers.
// The place of a piece in ITEMS is saved and sent: add at the end, never move one.
// w wide, d deep, h high, in metres. at: floor, rug (flat, under the others), wall, hang (from above)
//
// Careful: prices are read by road.ts to know the balance, so a price change changes what players have left.
const floor = (k, n, cost, w, d, h, o?) => ({ k, n, cost, w, d, h, at: 'floor', ...o });
const rug = (k, n, cost, w, d) => floor(k, n, cost, w, d, 0.08, { at: 'rug' });
const wall = (k, n, cost, w, h, o?) => floor(k, n, cost, w, 0.35, h, { at: 'wall', ...o });
const hang = (k, n, cost, w, h, o?) => floor(k, n, cost, w, w, h, { at: 'hang', ...o });
// cat 'trophy' is the second tab
export const ITEMS = [
  floor('sofa', 'Sofa', 150, 3.4, 1.5, 1.6),
  floor('armchair', 'Armchair', 90, 1.9, 1.5, 1.6),
  floor('beanbag', 'Beanbag', 50, 1.6, 1.6, 1),
  floor('table', 'Table', 60, 2, 1.4, 1),
  floor('stool', 'Stool', 30, 0.9, 0.9, 1),
  floor('bed', 'Bed', 160, 2.2, 3.4, 1.3),
  floor('hammock', 'Hammock', 110, 3.6, 1.4, 1.5),
  floor('shelf', 'Bookshelf', 100, 2.4, 0.8, 3),
  floor('lamp', 'Floor lamp', 50, 0.9, 0.9, 3),
  floor('lava', 'Lava lamp', 80, 0.9, 0.9, 2),
  floor('palm', 'Palm', 40, 1.2, 1.2, 3),
  floor('cactus', 'Cactus', 40, 1, 1, 2),
  floor('flowers', 'Flowers', 30, 0.9, 0.9, 1.4),
  floor('bonsai', 'Bonsai', 70, 1.4, 1, 1.5),
  floor('tv', 'Telly', 140, 2.6, 1, 2.2),
  floor('arcade', 'Arcade', 300, 1.5, 1.4, 3.2),
  floor('aquarium', 'Aquarium', 250, 2.8, 1.1, 2.3),
  floor('jukebox', 'Jukebox', 260, 1.8, 1, 2.8),
  floor('fridge', 'Banana fridge', 280, 1.6, 1.4, 3.3),
  floor('drums', 'Drum kit', 300, 2.8, 2.2, 2),
  floor('guitar', 'Guitar', 120, 1, 0.8, 2.2),
  floor('globe', 'Globe', 90, 1.1, 1.1, 1.9),
  floor('chest', 'Chest', 130, 1.8, 1.1, 1.2),
  floor('bag', 'Punching bag', 110, 1.3, 1.3, 3.2),
  floor('bath', 'Duck bath', 200, 2.8, 1.6, 1.2),
  floor('fire', 'Campfire', 120, 1.6, 1.6, 1),
  rug('rug', 'Round rug', 40, 3, 3),
  rug('bananarug', 'Banana rug', 80, 3.4, 2),
  rug('striperug', 'Stripy rug', 40, 4, 2.6),
  hang('disco', 'Disco ball', 220, 1.4, 2.2),
  hang('lantern', 'Lantern', 50, 1, 1.8),
  wall('neon', 'Neon sign', 150, 2.6, 1.4),
  wall('clock', 'Clock', 60, 1.3, 1.3),
  wall('flags', 'Flags', 40, 3, 0.9),
  wall('mirror', 'Mirror', 70, 1.4, 2.2),
  floor('cup', 'Cup', 0, 1.2, 1.2, 2.2, { wins: 1, cat: 'trophy' }),
  floor('throne', 'Throne', 0, 2, 1.6, 3.2, { wins: 10, cat: 'trophy' }),
  floor('goldnana', 'Golden banana', 0, 1.4, 1.4, 2.8, { rank: 3, cat: 'trophy' }),
  floor('fountain', 'Diamond fountain', 0, 2.2, 2.2, 2.4, { rank: 5, cat: 'trophy' }),
  wall('poster', 'Poster', 40, 1.5, 2, { cat: 'trophy', pick: 'skin' }),
  wall('mount', 'Gun on the wall', 60, 2.4, 1.2, { cat: 'trophy', pick: 'gun', max: 16 }),
  wall('medal', 'Gun medal', 0, 1.2, 1.6, { cat: 'trophy', pick: 'medal' }),
  wall('badge', 'Rank badge', 0, 1.5, 1.7, { cat: 'trophy', pick: 'badge' }),
  floor('stand', 'Monke stand', 80, 1.6, 1.6, 3.4, { cat: 'trophy', pick: 'monke', max: 6 }),
];
// [name, price, ...colours]. The first of each is free
export const WALLS = [
  ['Planks', 0],
  ['Cream', 60],
  ['Stripes', 80],
  ['Brick', 100],
  ['Logs', 100],
  ['Dots', 120],
  ['Leaves', 140],
  ['Night', 200],
];
// Floor styles and prices.
export const FLOORS = [
  ['Boards', 0],
  ['Checker', 60],
  ['Carpet', 80],
  ['Tiles', 100],
  ['Grass', 120],
  ['Gold', 400],
];
// Most pieces in one room.
export const MOST = 80;
// what is bought once: a piece by its number, a wall style at 1000 and on, a floor at 1100 and on
export const priceOf = (i) => {
  if (!Number.isInteger(i)) {
    return undefined;
  }
  if (i >= 1100) {
    return FLOORS[i - 1100]?.[1];
  }
  if (i >= 1000) {
    return WALLS[i - 1000]?.[1];
  }
  // what is earned by rank or wins has no price
  return ITEMS[i] && !ITEMS[i].rank && !ITEMS[i].wins ? ITEMS[i].cost : undefined;
};
// What a saved room has cost, for the balance.
export const spent = (den) => (Array.isArray(den?.own) ? den.own.reduce((n, i) => n + (priceOf(i) || 0), 0) : 0);

// a piece: [what, x, z, y, turn, a, b], places in half metres, turn in eighths, a and b say which poster, gun or monke
export const RANGE = [
  [0, ITEMS.length - 1],
  [-26, 30],
  [-22, 30],
  [0, 24],
  [0, 7],
  [0, 999],
  [0, 999],
];
// A layout list with everything invalid thrown out.
export function pieces(l) {
  const out = [],
    n = {};
  for (const e of Array.isArray(l) ? l : []) {
    if (out.length >= MOST) {
      break;
    }
    if (
      !Array.isArray(e) ||
      e.length != 7 ||
      !e.every((v, i) => Number.isInteger(v) && v >= RANGE[i][0] && v <= RANGE[i][1])
    ) {
      continue;
    }
    n[e[0]] = (n[e[0]] | 0) + 1;
    if (n[e[0]] <= (ITEMS[e[0]].max || MOST)) {
      out.push([...e]);
    }
  }
  return out;
}
const style = (v, l) => (Number.isInteger(v) && l[v] ? v : 0);
// A safe layout from anything: the save or the net.
export const look = (d?) => ({ w: style(d?.w, WALLS), f: style(d?.f, FLOORS), p: pieces(d?.p) });
// anything in, a good save out
export const clean = (d) => ({
  own: [...new Set(Array.isArray(d?.own) ? d.own : [])].filter((i) => priceOf(i) > 0),
  ...look(d),
});
