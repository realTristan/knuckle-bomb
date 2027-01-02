// What a gun fires when it wears a skin. One line for each skin, by its name; README.md explains the fields.
// Looks only: damage, speed and hit tests never read this. Nobody sends it either, every screen works it out from skinOf().
import { ALL } from './index.js';

const LIST = {
  'Bubblegum drip': { pal: ['#ffc9e6', '#ff5fb0', '#b81f74'], m: 'a_gum', spin: 7, line: ['wave', { n: 1, amp: .1, w: .7 }], flash: 'a_gum',
    hit: [['ring', 1, .9], ['a_gum', 3, .1, 5, 'fall'], ['puff', 2, .2, 2, 'float']], shed: ['a_gum', .6, .07, 1.4, 'fall'] },
  Disco: { pal: ['#fdf3ff', '#ff3fa4', '#6a2bd9'], mix: ['#ff3fa4', '#4be1ff', '#ffcb1f', '#7dff6a'], m: 'ball', f: 't', spin: 9, line: ['ribbon', { n: 4, gap: .07, w: .45 }], flash: 'star',
    hit: [['star', 2, .2, 5, 'pop'], ['spark', 6, 1, 13, 'out']], shed: ['spark', 2, .5, 1.4, 'out'] },
  Lava: { fire: 1, pal: ['#ffd23a', '#ff5a14', '#4a1a22'], m: 'a_magma', f: 't', spin: 12, line: ['dash', { w: 1.2 }], flash: 'a_magma',
    hit: [['a_magma', 3, .11, 6, 'fall'], ['spark', 4, 1, 9, 'rain'], ['hot', 2, .3, 2, 'float']], shed: ['hot', 2, .15, 1.4, 'float'] },
  Aquarium: { pal: ['#d8f7ff', '#2fb4f0', '#0d5fa8'], m: ['fishA', 'fishB'], r: .24, path: 'wave', line: ['none'], flash: 'puff',
    hit: [['cube', 5, .1, 6, 'fall'], ['puff', 5, .13, 2.5, 'float'], ['fishB', .5, .16, 6, 'fall']], shed: ['puff', 3, .08, 1.4, 'float'] },
  Galaxy: { pal: ['#ffd7f6', '#a35cff', '#2c1470'], m: ['planet', 'moon', 'planet'], spin: 5, path: 'spiral', line: ['helix', { n: 2, amp: .13, w: .45 }], flash: 'star',
    hit: [['star', 3, .13, 5, 'float'], ['moon', 2, .09, 6, 'fall'], ['ring', 1, 1]], shed: ['star', 1.4, .06, 1.4, 'float'] },
  Thunder: { pal: ['#f4fdff', '#ffe14a', '#2f8dff'], m: 'arc', r: .34, spin: 20, line: ['bolt', { amp: .24, w: .8 }], flash: 'arc',
    hit: [['arc', 2, .36, 4, 'pop'], ['spark', 6, 1.1, 15, 'out']], shed: ['spark', 3, .7, 1.4, 'out'] },
  'Liquid gold': { pal: ['#fff3b0', '#ffb81f', '#a35a08'], m: 'a_coin', f: 'w', spin: 18, line: ['dash', { w: .9 }], flash: 'c_glint',
    hit: [['a_coin', 4, .11, 6, 'fall'], ['c_glint', 1, .17, 0, 'pop']], shed: ['a_coin', .7, .08, 1.4, 'fall'] },
  'Ice crystal': { pal: ['#f4fdff', '#8fe0ff', '#2f86d9'], m: 'a_shard', f: 'y', r: .23, spin: 8, line: ['dash', { w: .8 }], flash: 'a_flake',
    hit: [['a_shard', 3, .1, 7, 'fall'], ['a_flake', 2, .11, 3, 'sway'], ['puff', 2, .2, 2, 'float']], shed: ['a_flake', 1, .06, 1.4, 'sway'] },
  Neon: { pal: ['#fff0fc', '#ff3fd0', '#21d4ff'], mix: ['#ff3fd0', '#21d4ff', '#b6ff3a'], m: ['a_nheart', 'a_nbolt', 'a_nstar'], r: .21, spin: 4, line: ['ribbon', { n: 2, gap: .15, w: .5, full: 1 }], flash: 'a_nstar',
    hit: [['a_nstar', 1, .3, 0, 'pop'], ['a_nheart', 1, .12, 4, 'float'], ['ring', 1, 1.2]], shed: ['spark', 1.5, .5, 1.4, 'out'] },
  Pixel: { pal: ['#fff6b8', '#ffd21f', '#d8402f'], mix: ['#ffd21f', '#3ad86b', '#4b8bff', '#ff5a8a'], m: 'a_pnana', r: .23, f: 't', spin: 10, step: 1, path: 'stairs', line: ['none'], flash: 'a_pstar',
    hit: [['cube', 8, .11, 7, 'fall'], ['a_pstar', 1, .15, 7, 'fall']], shed: ['cube', 3, .08, 1.4, 'still'] },
  Hologram: { pal: ['#eafffb', '#3ff0e0', '#2b6cff'], m: 'a_hcube', f: 't', spin: 6, line: ['helix', { n: 1, amp: .16, w: .4, turns: 1.3 }], flash: 'a_hring',
    hit: [['a_hring', 1, .45, 0, 'pop'], ['a_hcube', 2, .1, 3, 'float']], shed: ['a_hring', .8, .16, 1.4, 'still'] },
  Glitch: { pal: ['#f2fff9', '#ff2f6a', '#16e0ff'], mix: ['#ff2f6a', '#16e0ff', '#38ff8a'], m: 'a_bits', r: .22, f: 't', spin: 30, step: 1, path: 'jump', line: ['tear', { amp: .2, w: .8 }], flash: 'a_bits',
    hit: [['a_bits', 2, .25, 7, 'jump'], ['cube', 4, .13, 9, 'jump']], shed: ['cube', 2, .1, 1.4, 'jump'] },
  'Candy cane': { pal: ['#ffffff', '#f0243c', '#a10f2a'], mix: ['#f0243c', '#ffffff'], m: 'a_cane', r: .24, f: 'e', spin: 22, line: ['helix', { n: 2, amp: .08, w: .5, turns: 3 }], flash: 'a_mint',
    hit: [['a_mint', 3, .12, 6, 'fall'], ['cube', 4, .07, 6, 'fall']], shed: ['a_mint', .6, .08, 1.4, 'fall'] },
  Chocolate: { pal: ['#ffe3bd', '#8a431d', '#4a1e0c'], m: 'a_choc', f: 't', spin: 11, line: ['wave', { n: 1, amp: .05, w: 1 }], flash: 'a_choc',
    hit: [['a_berry', 1, .11, 6, 'fall'], ['a_choc', 2, .09, 5, 'fall'], ['cube', 5, .08, 6, 'fall']], shed: ['cube', 1.6, .07, 1.4, 'fall'] },
  Donut: { pal: ['#ffd9ec', '#ff6fb5', '#b5652f'], mix: ['#ff6fb5', '#4be1ff', '#ffe14a', '#ffffff', '#7ddf6a'], m: 'a_donut', f: 'w', spin: 16, line: ['none'], flash: 'a_donut',
    hit: [['a_sprk', 9, .055, 7, 'fall', 1], ['a_donut', .6, .11, 5, 'fall']], shed: ['a_sprk', 4, .045, 1.4, 'fall', 1] },
  Watermelon: { pal: ['#ffc2c8', '#f5364f', '#1e9a3c'], m: 'a_melon', f: 'w', spin: 15, line: ['dash', { w: .8 }], flash: 'a_melon',
    hit: [['a_seed', 7, .05, 8, 'fall'], ['cube', 5, .1, 6, 'fall'], ['splat', .5, 1]], shed: ['a_seed', 2.4, .04, 1.4, 'fall'] },
  Pizza: { pal: ['#fff0b0', '#ffc23a', '#d8402a'], m: 'a_pizza', r: .24, f: 'd', spin: 20, line: ['wave', { n: 2, amp: .09, w: .5 }], flash: 'a_pizza',
    hit: [['a_cheese', 2, .11, 4, 'fall'], ['cube', 5, .09, 6, 'fall'], ['a_pizza', .5, .13, 5, 'fall']], shed: ['a_cheese', .8, .07, 1.4, 'fall'] },
  Slime: { pal: ['#d6ff9a', '#62e62a', '#1f8a1a'], m: ['a_goo', 'a_goo', 'a_eye'], f: 'y', spin: 4, path: 'hop', line: ['wave', { n: 1, amp: .07, w: 1.3 }], flash: 'a_goo',
    hit: [['a_goo', 4, .09, 5, 'fall'], ['a_eye', 1, .12, 6, 'fall'], ['splat', .7, 1.1]], shed: ['a_goo', 1.2, .06, 1.4, 'fall'] },
  'Jungle vines': { pal: ['#c9f27a', '#2fae3f', '#12642f'], m: 'a_leaf', f: 'y', r: .2, spin: 9, line: ['wave', { n: 2, amp: .12, w: .7, full: 1 }], flash: 'a_bloom',
    hit: [['a_leaf', 4, .13, 4, 'sway'], ['a_bloom', 1, .14, 0, 'pop']], shed: ['a_leaf', 1, .09, 1.4, 'sway'] },
  'Cherry blossom': { pal: ['#fff0f6', '#ff9fca', '#d94c8a'], m: 'a_petal', f: 'd', r: .16, spin: 12, path: 'spiral', line: ['dash', { w: .5 }], flash: 'a_petal',
    hit: [['a_petal', 8, .08, 4, 'sway'], ['a_twig', .4, .18, 4, 'fall']], shed: ['a_petal', 3, .07, 1.4, 'sway'] },
  Bamboo: { pal: ['#e8ffb0', '#7cc234', '#2f7a2a'], m: 'a_shoot', f: 'y', r: .25, spin: 3, line: ['dash', { w: .9 }], flash: 'a_shoot',
    hit: [['a_panda', .7, .16, 5, 'fall'], ['a_shoot', 2, .13, 6, 'fall'], ['cube', 3, .07, 6, 'fall']], shed: ['a_shoot', .6, .08, 1.4, 'fall'] },
  Honeycomb: { pal: ['#fff0a0', '#ffb31a', '#a85a08'], m: 'b_bee', r: .18, path: 'wave', line: ['wave', { n: 1, amp: .06, w: .8 }], flash: 'b_hdrip',
    hit: [['b_hdrip', 4, .09, 4, 'fall'], ['b_bee', 1, .11, 4, 'float'], ['splat', .5, .9]], shed: ['b_hdrip', 1.4, .06, 1.4, 'fall'] },
  'Wood and rope': { pal: ['#ffe2b0', '#c98a3f', '#6f3f1a'], m: 'b_peg', r: .27, spin: 10, line: ['helix', { n: 2, amp: .045, w: .5, turns: 6 }], flash: 'b_chip',
    hit: [['b_chip', 9, .055, 8, 'fall'], ['b_peg', .5, .18, 5, 'fall']], shed: ['b_chip', 1.5, .04, 1.4, 'fall'] },
  Cardboard: { pal: ['#fff0d2', '#d6a768', '#8a5a2c'], m: 'b_box', f: 't', spin: 7, line: ['dash', { w: 1.5 }], flash: 'b_flap',
    hit: [['b_flap', 2, .13, 4, 'sway'], ['b_tape', .6, .11, 6, 'fall'], ['cube', 3, .1, 6, 'fall']], shed: ['b_flap', .5, .07, 1.4, 'sway'] },
  'Toy bricks': { pal: ['#fff3c0', '#ff4a3d', '#1f5fd8'], mix: ['#ff4a3d', '#ffcb1f', '#2f7bff', '#35c46a', '#ff8a1e'], m: ['b_bka', 'b_bkb', 'b_bkc'], r: .16, f: 't', spin: 9, step: 1, line: ['tear', { amp: .07, w: .9 }], flash: 'b_bkb',
    hit: [['b_bka', 3, .1, 7, 'fall'], ['b_bkb', 2, .12, 7, 'fall'], ['b_bkc', 3, .1, 7, 'fall']], shed: ['b_bkc', 1, .07, 1.4, 'fall'] },
  'Balloon animal': { pal: ['#ffd0e6', '#ff4f8f', '#7b3ff2'], mix: ['#ff4f8f', '#3fa9ff', '#ffcb1f', '#3ad07a', '#a35cff'], m: 'b_loon', tint: 1, spin: 3, path: 'wild', line: ['wave', { n: 1, amp: .07, w: .3 }], flash: 'b_loon',
    hit: [['ring', 1, 1.3], ['cube', 7, .08, 9, 'sway'], ['b_loon', 1, .16, 9, 'wild', 1], ['b_hound', .4, .2, 3, 'float']], shed: ['puff', 1, .09, 1.4, 'float'] },
  Plush: { pal: ['#fff3e2', '#ff8fb8', '#8f5fd0'], m: 'b_needle', r: .3, spin: 6, line: ['wave', { n: 1, amp: .1, w: .45, full: 1 }], flash: 'b_fluff',
    hit: [['b_fluff', 5, .12, 3, 'sway'], ['b_button', 2, .09, 6, 'fall']], shed: ['b_fluff', 1, .07, 1.4, 'sway'] },
  Graffiti: { pal: ['#fdfdfd', '#ff3f8e', '#2a2440'], mix: ['#ff3f8e', '#28d7ff', '#c6ff2e', '#ff9a1f'], m: ['b_can', 'b_can2'], f: 't', spin: 13, line: ['none'], flash: 'puff',
    hit: [['puff', 7, .28, 5, 'still'], ['splat', 1, 1.5], ['b_can', .5, .13, 6, 'fall']], shed: ['puff', 5, .15, 1.4, 'still'] },
  'Comic book': { pal: ['#ffffff', '#ffe01f', '#e8203a'], m: 'b_bang', f: '-y', r: .22, line: ['ribbon', { n: 3, gap: .12, w: .55, ink: 1 }], flash: 'b_pow2',
    hit: [['b_pow', 1, .42, 0, 'pop'], ['b_bubble', .35, .2, 3, 'float'], ['cube', 3, .07, 7, 'fall']], shed: ['b_bang', .4, .08, 1.4, 'pop'] },
  Origami: { pal: ['#ffffff', '#ff5a4f', '#4a6bd8'], mix: ['#ff5a4f', '#ffffff', '#ffc94a', '#5fc9e8'], m: 'b_crane', r: .22, path: 'glide', line: ['dash', { w: .35 }], flash: 'b_pstar',
    hit: [['b_pstar', 3, .11, 4, 'sway'], ['b_cwing', 2, .1, 4, 'sway']], shed: ['b_cwing', .7, .07, 1.4, 'sway'] },
  'Stained glass': { pal: ['#fff3d0', '#ff2f5f', '#3b6bff'], mix: ['#ff2f5f', '#ffb31a', '#12c98f', '#3b6bff', '#b04bff'], m: 'b_fly', r: .23, path: 'wave', line: ['ribbon', { n: 3, gap: .05, w: .3 }], flash: 'b_glass',
    hit: [['b_glass', 8, .09, 8, 'fall', 1], ['b_fly', .5, .14, 3, 'float']], shed: ['b_glass', 1, .05, 1.4, 'fall', 1] },
  'Tiger stripe': { pal: ['#ffe2b8', '#ff8a1e', '#2a1a20'], m: 'b_paw', f: 'y', r: .24, line: ['ribbon', { n: 3, gap: .16, w: .8, slash: 1 }], flash: 'b_tear',
    hit: [['b_tear', 3, .2, 0, 'pop'], ['cube', 4, .08, 7, 'fall']], shed: ['cube', 1.2, .06, 1.4, 'sway'] },
  Shark: { pal: ['#eef8ff', '#3fa6d8', '#274a66'], m: 'b_shk', r: .27, path: 'wave', line: ['none'], flash: 'b_tooth',
    hit: [['b_tooth', 5, .07, 7, 'fall'], ['puff', 4, .2, 5, 'rain'], ['b_dorsal', .5, .17, 4, 'fall']], shed: ['puff', 3, .1, 1.4, 'rain'] },
  'Dragon scales': { fire: 1, pal: ['#ffe08a', '#ff4f1a', '#1f7a4a'], m: 'b_fire', r: .24, spin: 6, line: ['dash', { w: 1.3 }], flash: 'b_fire',
    hit: [['hot', 4, .35, 3, 'float'], ['b_smoke', 3, .15, 3, 'float'], ['b_fire', 1, .12, 6, 'fall']], shed: ['hot', 3, .17, 1.4, 'float'] },
  Skeleton: { pal: ['#fffaf0', '#e8d3a8', '#4d3f66'], m: 'b_bone', r: .24, f: 'e', spin: 24, line: ['dash', { w: .6 }], flash: 'b_skull',
    hit: [['b_bone', 3, .13, 6, 'fall'], ['b_skull', .7, .14, 5, 'fall'], ['b_hand', .4, .14, 5, 'fall']], shed: ['b_bone', .6, .07, 1.4, 'fall'] },
  'Haunted ghost': { pal: ['#f0fff8', '#7fe8cf', '#3d2b73'], m: 'c_ghost', r: .28, path: 'glide', line: ['wave', { n: 2, amp: .15, w: .4 }], flash: 'c_ghost',
    hit: [['c_ghost', 2, .2, 2, 'float'], ['puff', 3, .22, 2, 'float']], shed: ['puff', 2, .12, 1.4, 'float'] },
  Pirate: { fire: 1, pal: ['#fff0c0', '#ffb02e', '#37325a'], m: 'c_ball', r: .2, f: 't', spin: 8, line: ['none'], flash: 'c_puff',
    hit: [['a_coin', 3, .1, 7, 'fall'], ['c_puff', 2, .18, 3, 'float'], ['cube', 3, .1, 7, 'fall']], shed: ['puff', 3, .13, 1.4, 'float'] },
  Samurai: { pal: ['#ffffff', '#e0243f', '#2a2f55'], m: 'c_star', f: 'd', r: .21, spin: 34, line: ['ribbon', { n: 2, gap: .2, w: .35 }], flash: 'c_blade',
    hit: [['c_blade', 1, .45, 0, 'pop'], ['a_petal', 4, .07, 4, 'sway'], ['spark', 3, .9, 11, 'out']], shed: ['a_petal', .8, .06, 1.4, 'sway'] },
  Robot: { pal: ['#eaf6ff', '#ff8a1e', '#4a5a78'], m: 'c_claw', f: 'y', r: .25, spin: 9, line: ['ribbon', { n: 2, gap: .09, w: .5 }], flash: 'c_nut',
    hit: [['c_nut', 4, .075, 7, 'fall'], ['c_bot', .4, .16, 5, 'fall'], ['spark', 4, .8, 10, 'rain']], shed: ['c_nut', .7, .05, 1.4, 'fall'] },
  Steampunk: { pal: ['#ffe9b8', '#c9752f', '#5a3018'], m: 'c_cogb', f: 'w', spin: 20, line: ['none'], flash: 'c_cogb',
    hit: [['c_cogb', 3, .11, 7, 'fall'], ['c_puff', 2, .2, 3, 'float'], ['c_piston', .4, .12, 6, 'fall']], shed: ['puff', 3, .13, 1.4, 'float'] },
  'Rusty junk': { pal: ['#e6ecf8', '#c0592a', '#5a4038'], m: ['c_spring', 'c_tap', 'c_nut', 'c_spring'], f: 'y', r: .2, spin: 5, path: 'hop', line: ['tear', { amp: .1, w: .5 }], flash: 'c_sheet',
    hit: [['c_nut', 3, .07, 8, 'fall'], ['c_spring', 1, .12, 9, 'fall'], ['c_sheet', .6, .13, 5, 'sway']], shed: ['c_nut', .6, .05, 1.4, 'fall'] },
  'Circuit board': { pal: ['#eafff6', '#34f5c8', '#0c7a4f'], m: 'c_bit', f: 'x', r: .18, line: ['grid', { amp: .2, w: .7 }], flash: 'c_led',
    hit: [['c_led', 2, .1, 6, 'fall'], ['c_cap', 2, .1, 6, 'fall'], ['spark', 4, .8, 9, 'out']], shed: ['c_bit', 1, .05, 1.4, 'still'] },
  Rainbow: { pal: ['#fff8d0', '#ff5f6e', '#7a4bff'], mix: ['#ff4a4a', '#ff9f1f', '#ffe63a', '#3fdc6a', '#3fa4ff', '#a35cff'], m: 'c_comet', f: 'x', r: .3, path: 'arch', line: ['ribbon', { n: 6, gap: .05, w: .5, full: 1 }], flash: 'c_bow',
    hit: [['c_bow', .6, .42, 0, 'pop'], ['star', 2, .1, 6, 'fall'], ['cube', 5, .07, 8, 'fall']], shed: ['cube', 2, .05, 1.4, 'sway'] },
  Sunset: { pal: ['#fff09a', '#ff8a3a', '#e8327f'], mix: ['#ffe45c', '#ff9a3a', '#ff5a5f', '#e8327f'], m: 'c_sun', r: .22, line: ['ribbon', { n: 4, gap: .08, w: .7, tall: 1 }], flash: 'c_sun',
    hit: [['c_gull', 2, .17, 4, 'float'], ['c_palm', .5, .22, 0, 'pop'], ['ring', 1, 1.2]], shed: ['c_gull', .5, .09, 1.4, 'float'] },
  Aurora: { pal: ['#e8fff4', '#4affa8', '#8f5cff'], mix: ['#4affa8', '#3fd8ff', '#8f5cff'], m: 'c_glint', spin: 5, path: 'spiral', line: ['wave', { n: 3, amp: .2, w: .6, full: 1, tall: 1 }], flash: 'c_glint',
    hit: [['c_glint', 4, .1, 3, 'float'], ['c_fox', .35, .3, 3, 'float']], shed: ['c_glint', 1.4, .06, 1.4, 'float'] },
  'Storm cloud': { pal: ['#eef0ff', '#8b8cc8', '#3f3d78'], m: 'c_cloud', f: 'up', r: .24, line: ['none'], flash: 'c_cloud',
    hit: [['c_strike', 1, .55, 0, 'drop'], ['c_cloud', 1, .2, 2, 'float'], ['spark', 5, .6, 4, 'rain']], shed: ['spark', 5, .45, 1.4, 'rain'] },
  'Black hole': { pal: ['#ffe2b0', '#ff7a2f', '#1d1038'], m: 'c_hole', f: 'up', r: .26, spin: 14, line: ['helix', { n: 2, amp: .2, w: .6, in: 1 }], flash: 'c_halo',
    hit: [['c_rock', 6, .07, 6, 'in'], ['c_hole', .6, .34, 0, 'pop'], ['ring', 1, .9]], shed: ['c_rock', 1, .05, 1.4, 'still'] },
  Diamond: { pal: ['#ffffff', '#8fdcff', '#7a5cd8'], mix: ['#ffb3e6', '#8fdcff', '#c9ffd8', '#fff3a0'], m: 'c_gem', f: '-y', spin: 10, line: ['dash', { w: .55, full: 1 }], flash: 'c_glint',
    hit: [['c_glint', 3, .15, 3, 'pop'], ['c_gem', 2, .08, 7, 'fall'], ['spark', 5, .9, 14, 'out']], shed: ['c_glint', .8, .06, 1.4, 'pop'] },
  Chrome: { pal: ['#ffffff', '#a9c3e8', '#33415f'], m: ['c_drop', 'c_spike'], f: 'y', r: .17, spin: 2, path: 'wild', line: ['wave', { n: 1, amp: .04, w: 1.2 }], flash: 'c_spike',
    hit: [['c_drop', 6, .07, 7, 'fall'], ['c_spike', 1, .24, 0, 'pop']], shed: ['c_drop', 1.3, .045, 1.4, 'fall'] },
  Scrapyard: { pal: ['#ffe2b0', '#d98f3a', '#2f8a6e'], m: 'h_scrap', f: 'w', r: .2, spin: 14, line: ['dash', { w: .8 }], flash: 'h_spark',
    hit: [['h_scrap', 3, .08, 7, 'fall'], ['spark', 5, .8, 11, 'out']], shed: ['h_spark', .8, .05, 1.4, 'fall'] },
  Quicksilver: { pal: ['#ffffff', '#c3d0e4', '#4a5874'], m: 'h_drop', r: .22, path: 'wave', line: ['wave', { n: 1, amp: .08, w: 1 }], flash: 'h_blob',
    hit: [['h_drop', 6, .09, 6, 'fall'], ['h_ring', 1, .4, 0, 'pop'], ['splat', .5, 1]], shed: ['h_blob', 1.4, .05, 1.4, 'fall'] },
  'Royal flush': { pal: ['#fff0a8', '#ffc21f', '#a30f30'], mix: ['#ffc21f', '#b0102f', '#fffaf0'], m: 'h_coin', f: 'w', r: .22, spin: 22, line: ['ribbon', { n: 2, gap: .14, w: .6 }], flash: 'h_glint',
    hit: [['h_coin', 5, .11, 8, 'fall'], ['h_cards', .6, .16, 4, 'sway'], ['h_crown', .4, .13, 5, 'fall']], shed: ['h_coin', 1, .07, 1.4, 'fall'] },
  Frostforge: { pal: ['#f4fbff', '#5fd0ff', '#1a4fb8'], m: 'h_ice', f: 'y', r: .24, spin: 9, line: ['helix', { n: 2, amp: .13, w: .5 }], flash: 'h_puff',
    hit: [['h_ice', 4, .12, 7, 'fall'], ['h_puff', 3, .18, 3, 'float'], ['ring', 1, 1.2]], shed: ['h_puff', 2, .08, 1.4, 'float'] },
  Prism: { pal: ['#ffffff', '#8fd8ff', '#7a4bff'], mix: ['#ff4a6a', '#ff9f1f', '#ffe63a', '#3fdc6a', '#3fa4ff', '#a35cff'], m: 'h_jewel', r: .24, spin: 11, path: 'spiral', line: ['ribbon', { n: 6, gap: .045, w: .45, full: 1 }], flash: 'h_glint',
    hit: [['h_jewel', 5, .09, 8, 'fall'], ['h_rays', 1, .5, 0, 'pop'], ['ring', 1, 1.3], ['spark', 6, 1, 15, 'out']], shed: ['h_jewel', 1.6, .045, 1.4, 'float'] },
  Stormcaller: { pal: ['#f4f6ff', '#7fc8ff', '#3b2f90'], mix: ['#fff04a', '#7fd8ff', '#6a4cff'], m: 'h_orb', r: .26, spin: 18, line: ['bolt', { amp: .34, w: 1.1 }], flash: 'h_bolt',
    hit: [['h_bolt', 2, .5, 0, 'drop'], ['h_storm', 2, .22, 2, 'float'], ['spark', 9, 1.2, 16, 'out'], ['ring', 1, 1.3]], shed: ['h_bolt', 2.4, .09, 1.4, 'jump'] },
  Kong: { fire: 1, pal: ['#ffe27a', '#ff4a0a', '#241a30'], m: 'h_fist', r: .36, spin: 5, line: ['helix', { n: 3, amp: .17, w: .8 }], flash: 'h_ape',
    hit: [['h_ape', 1, .55, 0, 'pop'], ['h_fist', 3, .16, 8, 'fall'], ['hot', 4, .4, 3, 'float'], ['ring', 1, 1.7], ['splat', 1, 1.6]], shed: ['h_ember', 5, .09, 1.4, 'float'] },
  // set I
  Molten: { fire: 1, pal: ['#ffd23a', '#ff6a0a', '#34303f'], m: 'i_ember', r: .22, f: 't', spin: 12, line: ['dash', { w: 1.2 }], flash: 'i_ember',
    hit: [['i_ember', 6, .09, 7, 'fall'], ['hot', 2, .3, 2, 'float'], ['cube', 4, .1, 6, 'fall']], shed: ['i_ember', 2, .06, 1.4, 'float'] },
  'Trophy case': { pal: ['#fff3b0', '#ffc21f', '#8a1230'], m: 'i_cup', r: .22, f: 't', spin: 10, line: ['ribbon', { n: 2, gap: .1, w: .4 }], flash: 'i_star',
    hit: [['i_cup', .6, .13, 5, 'fall'], ['i_star', 3, .16, 3, 'pop'], ['cube', 5, .08, 7, 'fall']], shed: ['i_star', .8, .1, 1.4, 'pop'] },
  'Mood ring': { pal: ['#e6fbff', '#27d977', '#1b5fc4'], mix: ['#27d977', '#1fb4ff', '#ff8a1e', '#ff1440'], m: ['i_joy', 'i_meh', 'i_fear'], r: .24, f: 'up', line: ['wave', { n: 1, amp: .08, w: .7 }], flash: 'i_joy',
    hit: [['i_joy', .7, .16, 4, 'float'], ['i_fear', .7, .16, 5, 'fall'], ['ring', 1, 1.2]], shed: ['i_meh', .6, .08, 1.4, 'float'] },
  'Fish tank': { pal: ['#d4f6ff', '#3ed0f2', '#1160c8'], m: 'i_fish', r: .24, path: 'wave', line: ['none'], flash: 'i_bubble',
    hit: [['i_bubble', 5, .11, 3, 'float'], ['i_fish', .7, .14, 6, 'fall'], ['i_weed', .4, .13, 5, 'fall']], shed: ['i_bubble', 3, .06, 1.4, 'float'] },
  Haunted: { pal: ['#f4feff', '#6dffb8', '#4a3a66'], m: 'i_ghost', r: .26, f: 'up', path: 'glide', line: ['wave', { n: 2, amp: .14, w: .4 }], flash: 'i_ghost',
    hit: [['i_ghost', 2, .17, 2, 'float'], ['i_hand', .6, .16, 5, 'fall'], ['i_tomb', .4, .17, 4, 'fall']], shed: ['puff', 2, .1, 1.4, 'float'] },
  Blueprint: { pal: ['#f4f8ff', '#3f7fe0', '#1c3f8a'], m: 'i_pencil', r: .22, f: '-y', line: ['grid', { amp: .16, w: .6 }], flash: 'i_star',
    hit: [['i_ruler', .6, .13, 6, 'fall'], ['i_pencil', .7, .12, 7, 'fall'], ['cube', 5, .07, 7, 'fall']], shed: ['cube', 1.4, .05, 1.4, 'still'] },
  'Gold finish': { pal: ['#fff3b0', '#ffc21f', '#a35a08'], m: 'i_star', r: .22, f: 'w', spin: 16, line: ['dash', { w: .9, full: 1 }], flash: 'i_star',
    hit: [['i_star', 4, .14, 6, 'fall'], ['a_coin', 2, .09, 6, 'fall'], ['ring', 1, 1.1]], shed: ['i_star', 1, .07, 1.4, 'fall'] },
  // prestige
  Biohazard: { pal: ['#f4ffb8', '#8dff1f', '#2c7a00'], mix: ['#8dff1f', '#ffd814'], m: 'p_drip', r: .22, f: '-y', path: 'wave', line: ['wave', { n: 2, amp: .09, w: .8 }], flash: 'p_bub',
    hit: [['p_drip', 5, .11, 6, 'fall'], ['p_bub', 5, .14, 2.5, 'float'], ['splat', 1, 1.3], ['p_rat', .25, .17, 6, 'fall']], shed: ['p_bub', 2.6, .07, 1.4, 'float'] },
  Viper: { pal: ['#eaffd0', '#17e070', '#04503a'], mix: ['#17e070', '#ffd21a', '#5affd0'], m: 'p_head', r: .3, path: 'wave', line: ['helix', { n: 2, amp: .11, w: .7 }], flash: 'p_jaw',
    hit: [['p_head', 1, .22, 2, 'pop'], ['p_tail', 2, .14, 6, 'fall'], ['cube', 6, .07, 7, 'fall'], ['splat', .6, 1]], shed: ['cube', 2, .055, 1.4, 'sway'] },
  Blackout: { pal: ['#ffd0d6', '#ff1f38', '#14101c'], m: 'p_glint', r: .16, spin: 22, line: ['dash', { w: .45, full: 1 }], flash: 'p_ring',
    hit: [['p_ring', 1, .42, 0, 'pop'], ['p_blade', 2, .13, 7, 'fall'], ['spark', 6, 1, 16, 'out']], shed: ['p_glint', .8, .06, 1.4, 'pop'] },
  Hellfire: { fire: 1, pal: ['#fff2a0', '#ff5a0a', '#2a1218'], m: 'p_skull', r: .26, path: 'wave', line: ['ribbon', { n: 3, gap: .08, w: .8 }], flash: 'p_flame',
    hit: [['p_skull', .6, .19, 5, 'fall'], ['p_flame', 3, .18, 3, 'float'], ['p_chain', 2, .13, 7, 'fall'], ['hot', 3, .35, 3, 'float'], ['ring', 1, 1.2]], shed: ['p_flame', 3, .08, 1.4, 'float'] },
  Kraken: { pal: ['#e0fffa', '#12e8d8', '#0a2a90'], mix: ['#12e8d8', '#ff4fd0', '#1538c0'], m: 'p_tent', r: .27, f: 'y', spin: 11, line: ['wave', { n: 2, amp: .14, w: 1 }], flash: 'p_keye',
    hit: [['p_tent', 3, .17, 6, 'fall'], ['i_bubble', 5, .11, 3, 'float'], ['splat', 1, 1.5], ['p_keye', .35, .13, 5, 'fall']], shed: ['i_bubble', 2.6, .06, 1.4, 'float'] },
  // prestige
  Clockwork: { pal: ['#fff0c0', '#e0a436', '#5a3018'], m: ['q_cbig', 'q_csmall'], f: 'w', r: .24, spin: 13, step: 1, line: ['helix', { n: 2, amp: .13, w: .45, turns: 3 }], flash: 'q_cdial',
    hit: [['q_csmall', 4, .11, 7, 'fall'], ['q_chand', 2, .17, 5, 'sway'], ['q_cdial', 1, .34, 0, 'pop']], shed: ['q_csmall', 1.2, .06, 1.4, 'fall'] },
  Warlord: { pal: ['#fff0d0', '#ff4632', '#3a1414'], m: 'q_wskull', r: .25, path: 'hop', line: ['tear', { amp: .14, w: 1 }], flash: 'q_wspikes',
    hit: [['q_wtrophy', 2, .13, 7, 'fall'], ['q_wspikes', 3, .11, 8, 'fall'], ['cube', 6, .09, 7, 'fall'], ['splat', .7, 1.2]], shed: ['cube', 2.4, .06, 1.4, 'fall'] },
  Supernova: { fire: 1, pal: ['#fff3b0', '#ff7ae0', '#2a0f5e'], m: ['q_nsun', 'q_nplanet', 'q_nmoon'], r: .24, spin: 7, path: 'spiral', line: ['helix', { n: 3, amp: .15, w: .5 }], flash: 'q_nflare',
    hit: [['q_nflare', 3, .17, 4, 'pop'], ['q_nmoon', 2, .09, 7, 'fall'], ['spark', 8, 1.1, 15, 'out'], ['ring', 1, 1.4]], shed: ['q_ncomet', 2, .09, 1.4, 'out'] },
  Reaper: { pal: ['#e8fff4', '#6affc0', '#1a1e3a'], m: 'q_rsoul', r: .27, path: 'wave', line: ['wave', { n: 2, amp: .16, w: .6, full: 1 }], flash: 'q_rscythe',
    hit: [['q_rscythe', 1, .4, 0, 'pop'], ['q_rsoul', 3, .15, 2, 'float'], ['puff', 3, .24, 2, 'float']], shed: ['q_rsoul', 1.5, .07, 1.4, 'float'] },
  'Ape god': { pal: ['#fff6c0', '#ffc21f', '#b01c9a'], mix: ['#ffe27a', '#ff4fb0', '#ffffff'], m: 'q_amask', r: .34, line: ['ribbon', { n: 4, gap: .08, w: .6, full: 1 }], flash: 'q_ahalo',
    hit: [['q_apalm', 1, .55, 0, 'drop'], ['q_ahalo', 1, .5, 0, 'pop'], ['q_awing', 4, .19, 3, 'sway'], ['ring', 1, 1.8], ['spark', 8, 1.2, 16, 'out']], shed: ['q_awing', 2, .09, 1.4, 'sway'] },
  // only for Zombies and Horror
  Infected: { pal: ['#eaff8a', '#86d81e', '#7a1c90'], m: 'r_ipus', f: 'y', r: .22, spin: 4, path: 'hop', line: ['wave', { n: 1, amp: .08, w: 1.2 }], flash: 'r_ipus',
    hit: [['r_ipus', 4, .11, 5, 'fall'], ['r_iball', 1, .12, 6, 'fall'], ['splat', .7, 1.1]], shed: ['r_ipus', 1.2, .07, 1.4, 'fall'] },
  'Last stand': { pal: ['#fff2a0', '#ff9a14', '#5a3a28'], m: 'r_saw', r: .26, spin: 24, line: ['dash', { w: 1 }], flash: 'r_spark',
    hit: [['r_spark', 2, .25, 5, 'jump'], ['r_tag1', 1, .2, 6, 'fall'], ['spark', 7, 1, 13, 'out'], ['cube', 4, .09, 6, 'fall']], shed: ['spark', 2, .6, 1.4, 'out'] },
  Nightmare: { pal: ['#eef8ff', '#6a58aa', '#140c28'], m: 'r_eye1', r: .24, path: 'wave', line: ['ribbon', { n: 3, gap: .09, w: .6, full: 1 }], flash: 'r_eye1',
    hit: [['r_eye1', 3, .17, 1.5, 'float'], ['puff', 4, .24, 2, 'float']], shed: ['puff', 2, .1, 1.4, 'float'] },
  'Blood moon': { pal: ['#ffd0b0', '#ff2038', '#3a0818'], m: 'r_bat', r: .24, path: 'wave', line: ['helix', { n: 2, amp: .1, w: .45 }], flash: 'r_fmoon',
    hit: [['r_fmoon', 1, .3, 0, 'pop'], ['r_bat', 3, .17, 5, 'float'], ['ring', 1, 1.2]], shed: ['r_bat', .8, .09, 1.4, 'float'] },
};
// by number, like ALL. Classic and skins without a line fire what the gun always fired
export const AMMO = ALL.map(d => LIST[d.name] || null);
// every mesh a skin needs, to send for them before the first shot
export const meshesOf = s => { const e = AMMO[s]; return e ? [...new Set([e.m, e.flash, e.shed[0], ...e.hit.map(r => r[0])].flat())].filter(k => !DRAWN.has(k)) : []; };
// drawn with the normal pools of fx.js, all other names are meshes
export const DRAWN = new Set(['cube', 'spark', 'puff', 'hot', 'ring', 'splat']);

// ---------- the skin that is being fired right now
// Weapons set it around everything they do for one shot, and fx.js reads it. So the packs get the colours without knowing about skins.
// These keep their own colours, because the colour says what they do to you. Their crumbs are still those of the skin
const KEEP = new Set(['freeze', 'flame', 'blackhole', 'lift']), OWN = 1000;
let now = 0, e = null, pal = null;
// takes a number made by ammoOf, 0 = none, and gives back the one before, to put back afterwards
export function dye(n) {
  const was = now;
  if (n !== was) { now = n; e = n ? AMMO[n % OWN] : null; pal = n < OWN ? e : null; }
  return was;
}
export const dyeing = () => now;
export const ammoOf = (s, w) => AMMO[s] ? s + (KEEP.has(w) ? OWN : 0) : 0;
// its line in LIST, or null. loud: also for weapons that keep their colours
export const ammo = loud => loud ? e : pal;

// the colour of an effect in the colours of the skin. Light stays light and dark stays dark, ink stays ink
const C = [0, 0, 0], read = c => { const n = parseInt(c.length == 4 ? c.replace(/\w/g, '$&$&').slice(1) : c.slice(1), 16); C[0] = n >> 16; C[1] = n >> 8 & 255; C[2] = n & 255; };
const hex = () => '#' + C.map(v => Math.round(v).toString(16).padStart(2, '0')).join('');
function match(c, p) {
  read(c);
  const hi = Math.max(...C), lo = Math.min(...C), l = (hi + lo) / 510;
  if (l < .2) return c;
  if (l > .9) return p.pal[0];
  if (hi - lo < 46) { const a = [...C]; read(p.pal[1]); a.forEach((v, i) => { C[i] = v + (C[i] - v) * .4; }); return hex(); }
  // several colours at once stay several colours
  if (p.mix && l < .75) return p.mix[(C[0] * 3 + C[1] * 5 + C[2] * 7) % p.mix.length];
  return p.pal[l > .7 ? 0 : l > .36 ? 1 : 2];
}
export function dyed(c) {
  if (!pal || typeof c != 'string' || c[0] != '#') return c;
  const m = pal.seen ||= new Map();
  let k = m.get(c);
  if (!k) { if (m.size > 200) m.clear(); m.set(c, k = match(c, pal)); }
  return k;
}
