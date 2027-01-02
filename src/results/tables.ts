// Constants and HTML of the results screen. No imports: ui/markup.ts reads HTML while loading.

export const HTML = `
<section class="screen results" data-s="results" hidden>
  <div class="rs-tags" aria-hidden="true"></div>
  <div class="rs-head"><h1 class="wintitle"></h1></div>
  <div class="rs-l"><div class="rlist rs-card"><h3 class="lbn">Leaderboard</h3><ol class="ranks"></ol><div class="blk" role="status" hidden></div></div></div>
  <div class="rs-r"><div class="earn rs-card"><div class="mine"></div><div class="rankbox" hidden></div><div class="news"></div></div></div>
  <div class="rfoot"><p class="nextin"></p><div class="row"><button class="btn white" data-act="leave" data-snd="back">Menu</button><button class="btn yel big" data-act="again" data-snd="start">Again</button></div></div>
</section>`;

// when each part comes, in seconds: the monkes land, the headline, the cards and the counting, the stamp
export const HEAD = 1;
export const CARDS = 1.5;
export const STAMP = 2.8;
export const DONE = 3.2;
export const TAN = Math.tan((17 * Math.PI) / 180);
// one frame for every kind of a game: metres across and up, and what the camera looks at over the floor of the stage
export const ACROSS = 6.8;
export const HIGH = 6.1;
export const MID = 1.9;
// place on the stage by how many stand there: [x, z, height of the step, colour], the winner first
const GOLD = '#ffcb1f';
const PINK = '#ee2f78';
const BLUE = '#2f6df6';
const TEAL = '#2fbf9f';
export const SPOTS = {
  1: [[0, 0.6, 0.8, GOLD]],
  2: [
    [-1.5, 0.7, 0.8, GOLD],
    [1.5, 0, 0.55, BLUE],
  ],
  3: [
    [0, 0.9, 0.85, GOLD],
    [-2.3, -0.1, 0.65, PINK],
    [2.3, -0.3, 0.55, BLUE],
  ],
  4: [
    [-0.85, 0.7, 0.85, GOLD],
    [0.85, 0.5, 0.65, PINK],
    [-2.5, -0.4, 0.55, BLUE],
    [2.5, -0.6, 0.55, TEAL],
  ],
};
// everybody celebrates in their own way, unless they brought a dance
export const CHEER = [
  { play: 'victory' },
  { play: 'dance', dance: 'floss' },
  { play: 'dance', dance: 'twist' },
  { play: 'dance', dance: 'disco' },
];
export const SAD = { play: 'sad' };

export const nth = (n) => n + (['th', 'st', 'nd', 'rd'][n % 100 > 10 && n % 100 < 14 ? 0 : n % 10] || 'th');
