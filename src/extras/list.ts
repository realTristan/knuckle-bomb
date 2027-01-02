// What you earn and wear besides guns and clothes. Plain facts, anything may import it.
// The place in a list is saved and sent: add at the end, never move one. 0 is what everybody has.
// [name, rank on the reward road, the prestige that gives it instead, the goal in src/trophies.ts that does]
// Used by road.ts, names of kinds all over, the locker and extras/.
export const LISTS = {
  dance: [
    ['Any', 0],
    ['Robot', 7],
    ['Chicken', 17],
    ['Squat kicks', 29],
    ['Lasso', 40],
    ['Air guitar', 52],
    ['Windmill', 65],
    ['Sprinkler', 78],
    ['Dab', 92],
  ],
  trail: [
    ['Plain', 0],
    ['Bubbles', 5],
    ['Paint', 22],
    ['Tiny ducks', 38],
    ['Stars', 55],
    ['Confetti', 71],
    ['Smoke rings', 89],
    ['Toxic cloud', 0, 1],
    ['Hellfire', 0, 4],
    ['War smoke', 0, 7],
    ['Lost souls', 0, 9],
    ['Guts', 0, 0, 3],
    ['Shadow hands', 0, 0, 9],
    // a fifth field: only that creator level gives it (src/creators.ts)
    ['Likes', 0, 0, 0, 3],
  ],
  entry: [
    ['Drop in', 0],
    ['Piano', 11],
    ['Crate', 32],
    ['Parachute', 45],
    ['Door', 63],
    ['Rocket', 83],
    ['Banana', 96],
    ['Blackout', 0, 3],
    ['Time rift', 0, 6],
    ['Wrath of the gods', 0, 10],
    ['Grave rise', 0, 0, 5],
    ['Dead channel', 0, 0, 11],
  ],
  pet: [
    ['None', 0],
    ['Attack duck', 9],
    ['Tin bot', 25],
    ['Blob', 49],
    ['Bat', 68],
    ['Hermit crab', 81],
    ['Guard balloon', 95],
    ['Viper', 0, 2],
    ['Baby kraken', 0, 5],
    ['Pocket sun', 0, 8],
    ['Crawling hand', 0, 0, 1],
    ['Cursed doll', 0, 0, 7],
    ['Paparazzi', 0, 0, 14],
    // a sixth field: a beta tester reward (beta.ts)
    ['Bug', 0, 0, 0, 0, 1],
  ],
};
/** The kinds. */
export const EXTRA = Object.keys(LISTS);
// the names anim.js knows the dances by
export const DANCE_KEYS = ['robot', 'chicken', 'kicks', 'lasso', 'guitar', 'windmill', 'sprinkler', 'dab'];
/** anim.js name of dance i. */
export const danceKey = (i) => DANCE_KEYS[i - 1] || null;
// drawn ones have no mesh to take a picture of
export const DRAWN = ['dance', 'trail'];
/** Picture key of one. */
export const picKey = (kind, i) => `ex:${kind}:${i}`;
// the look fields of a save or a look
export const wornBy = (d) => Object.fromEntries(EXTRA.map((k) => [k, d[k] | 0]));
// things that belong together: place in FITS, in SKINS, trail, dance
export const KITS = [
  ['Tin can', 17, 39, 6, 1],
  ['Kitchen', 6, 17, 3, 2],
  ['High seas', 7, 37, 6, 3],
  ['Jungle', 1, 19, 2, 4],
  ['Headliner', 10, 2, 5, 5],
  ['Spellbound', 11, 5, 4, 6],
  ['Deep end', 8, 33, 1, 7],
].map(([n, avatar, skin, trail, dance]) => ({ n, avatar, skin, trail, dance }));
