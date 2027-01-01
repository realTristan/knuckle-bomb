// What you earn and wear besides guns and clothes. Plain facts, anything may import it.
// The place in a list is saved and sent: add at the end, never move one. 0 is what everybody has.
// [name, rank on the reward road]
export const LISTS = {
  dance: [['Any', 0], ['Robot', 7], ['Chicken', 17], ['Squat kicks', 29], ['Lasso', 40], ['Air guitar', 52], ['Windmill', 65], ['Sprinkler', 78], ['Dab', 92]],
  trail: [['Plain', 0], ['Bubbles', 5], ['Paint', 22], ['Tiny ducks', 38], ['Stars', 55], ['Confetti', 71], ['Smoke rings', 89]],
  stamp: [['None', 0], ['Splat', 3], ['Paw', 14], ['Boot', 24], ['Banana', 34], ['Kiss', 47], ['Boom', 59], ['Skull', 74], ['Crown', 87]],
  entry: [['Drop in', 0], ['Piano', 11], ['Crate', 32], ['Parachute', 45], ['Door', 63], ['Rocket', 83], ['Banana', 96]],
  pet: [['None', 0], ['Attack duck', 9], ['Tin bot', 25], ['Blob', 49], ['Bat', 68], ['Hermit crab', 81], ['Guard balloon', 95]],
};
export const EXTRA = Object.keys(LISTS);
// the names anim.js knows the dances by
export const DANCE_KEYS = ['robot', 'chicken', 'kicks', 'lasso', 'guitar', 'windmill', 'sprinkler', 'dab'];
export const danceKey = i => DANCE_KEYS[i - 1] || null;
// drawn ones have no mesh to take a picture of
export const DRAWN = ['dance', 'trail', 'stamp'];
export const picKey = (kind, i) => `ex:${kind}:${i}`;
// the look fields of a save or a look
export const wornBy = d => Object.fromEntries(EXTRA.map(k => [k, d[k] | 0]));
// things that belong together: place in FITS, in SKINS, trail, dance
export const KITS = [
  ['Tin can', 17, 39, 6, 1], ['Kitchen', 6, 17, 3, 2], ['High seas', 7, 37, 6, 3], ['Jungle', 1, 19, 2, 4],
  ['Headliner', 10, 2, 5, 5], ['Spellbound', 11, 5, 4, 6], ['Deep end', 8, 33, 1, 7],
].map(([n, avatar, skin, trail, dance]) => ({ n, avatar, skin, trail, dance }));
// splat stamps, drawn in a box of 100. Used for the mark on the floor and for its card
export const STAMPS = [null,
  ['#7cf08a', 'M50 8c8 0 4 18 13 20s19-13 25-5-14 14-11 22 21 6 18 15-18 0-22 8 8 20-1 23-10-13-19-12-9 18-18 14 2-17-6-22-21 5-23-4 17-9 17-18-18-16-11-22 17 7 25 3 5-22 13-22z'],
  ['#ff6aa5', 'M50 46c14 0 28 20 26 32s-16 8-26 8-24 4-26-8 12-32 26-32zM20 34c7-2 13 5 14 13s-3 13-9 14-12-5-13-12 2-13 8-15zM38 10c7-1 11 7 11 15s-4 13-9 13-11-6-11-14 3-13 9-14zM64 10c6 1 10 6 9 14s-6 14-11 14-10-5-10-13 5-16 12-15zM82 34c6 2 9 8 8 15s-7 13-13 12-10-6-9-14 7-15 14-13z'],
  ['#ffb01f', 'M36 6c14-6 32 0 33 16s-6 22-5 34c0 8-8 11-18 11s-18-2-18-10c1-10-3-16-3-28s4-19 11-23zM30 74c10 4 24 4 34 1 4 10-1 20-17 20S28 85 30 74z'],
  ['#ffcb1f', 'M70 6l11 1-2 14c14 24 6 57-20 68-19 8-38 2-46-7-3-4 0-9 6-8 22 5 44-8 50-26 4-12 2-22-2-28z'],
  ['#ff3d5f', 'M8 50c10-6 18-22 30-20 6 1 8 6 12 6s6-5 12-6c12-2 20 14 30 20-8 14-24 30-42 30S16 64 8 50zM16 50c14 0 20 5 34 5s20-5 34-5c-10-4-20 2-34 1s-24-5-34-1z'],
  ['#ff8a1e', 'M50 4l9 24 22-14-6 26 22 8-21 11 14 22-26-5-2 22-14-18-18 16 1-25-26 2 19-17L5 40l25-5-7-24 20 15z'],
  ['#fff6e6', 'M50 6c24 0 40 16 40 36 0 13-7 22-15 26v18c0 5-5 8-9 6l-6-6-6 8h-8l-6-8-6 6c-4 2-9-1-9-6V68c-8-4-15-13-15-26C10 22 26 6 50 6zM32 34a11 11 0 1 0 1 0zM68 34a11 11 0 1 0 1 0zM50 56l-6 12h12z'],
  ['#ffcb1f', 'M10 76V24l21 22 19-34 19 34 21-22v52zM12 82h76v10H12z'],
];
