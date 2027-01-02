// Which show belongs to which weapon skin, by the skin's number: WHO[skin] = [show, colours, more].
// light() is the short version for things without a monke to move (zombies): colours and sound only.
// Careful: the number of a skin is its place in ALL (skins/index), so a new skin gets its line here under that number.
import { G } from './props.ts';
import { MOST, FAR } from './math.ts';
import { V, rr, pick } from '../../core.ts';

// ---------- what each skin does, by its number: [show, colours, more]
export const WHO: any[] = [
  null,
  ['balloon', ['#ff6fb5', '#ffc2e2', '#ffffff'], { gum: 1 }], // Bubblegum drip
  ['disco', ['#ee2f78', '#4be1ff', '#ffcb1f', '#7c3df0']], // Disco
  ['melt', ['#ff5a1e', '#ffcf3a', '#3a0d18'], { hot: 1 }], // Lava
  ['bubble', ['#a8ecff', '#4fc4f5']], // Aquarium
  ['hole', ['#4be1ff', '#7c3df0', '#ffd9f5'], { rocks: ['planet', 'moon', 'moon'] }], // Galaxy
  ['zap', ['#ffe52e', '#fff9c8']], // Thunder
  ['statue', ['#ffc21f', '#fff0a0'], { bits: 'a_coin' }], // Liquid gold
  ['ice', ['#a9ecff', '#ffffff'], { bits: ['a_shard'] }], // Ice crystal
  ['glitch', ['#ff3fa4', '#3dffe0', '#ffe23a'], { neon: 1 }], // Neon
  ['pixel', ['#35c46a', '#ffcb1f', '#ee2f78']], // Pixel
  ['glitch', ['#8ffaff', '#c9a8ff', '#ffb8f0'], { holo: 1 }], // Hologram
  ['glitch', ['#1ff4ff', '#ff2fd0', '#ffffff']], // Glitch
  ['snack', ['#e8273f', '#fff6f0'], { bits: ['a_cane', 'a_mint'] }], // Candy cane
  ['snack', ['#6b3a1f', '#a5673a'], { bits: ['a_choc', 'a_berry'], solid: '#7a4526' }], // Chocolate
  ['snack', ['#ff6fb5', '#f2b867'], { bits: ['a_donut'] }], // Donut
  ['snack', ['#ff4d5e', '#35a84a', '#1c1230'], { bits: ['a_melon', 'a_seed'] }], // Watermelon
  ['snack', ['#ffc94a', '#e0452a'], { bits: ['a_pizza', 'a_cheese'] }], // Pizza
  ['melt', ['#7be83a', '#c9ff7a', '#2f9a2a'], { bits: ['a_goo', 'a_goo', 'a_eye'] }], // Slime
  ['petals', ['#3fae3a', '#9be05a'], { bits: ['a_leaf', 'a_leaf', 'a_bloom'], big: 1.5 }], // Jungle vines
  ['petals', ['#ff9cc6', '#ffd9ea'], { bits: ['a_petal'], big: 3 }], // Cherry blossom
  ['slash', ['#8fd44a', '#eaffc2'], { bits: 'a_shoot' }], // Bamboo
  ['bees', ['#ffb21a', '#ffe08a']], // Honeycomb
  ['plank', ['#4fc4f5', '#eafaff'], { mark: 'b_lamp' }], // Wood and rope
  ['flat', ['#c99a5e', '#e8c795'], { bits: 'b_flap' }], // Cardboard
  ['bricks', ['#e8273f', '#ffcb1f', '#2f6df6']], // Toy bricks
  ['balloon', ['#ff4d6d', '#ffffff'], { bits: 'b_loon' }], // Balloon animal
  ['plush', ['#ffffff', '#ffcf5a']], // Plush
  ['melt', ['#ff2f8a', '#2fd6ff', '#ffe02e', '#7c3df0'], { paint: 1, bits: ['b_can', 'b_can2'] }], // Graffiti
  ['flat', ['#fff6e6', '#ffe11f'], { pow: 1, bits: 'b_bang' }], // Comic book
  ['crane', ['#fffaf0', '#e5263b']], // Origami
  ['ice', ['#8f9bff', '#ffb31a', '#ff1f4d', '#14a4f0', '#0aa57a'], { bits: ['a_shard'], glass: 1 }], // Stained glass
  ['slash', ['#ff8a1e', '#fff0c8'], { claws: 1, bits: 'b_tooth' }], // Tiger stripe
  ['shark', ['#2f8fe6', '#dff6ff']], // Shark
  ['zap', ['#ff7a1e', '#ffd24a'], { fire: 1 }], // Dragon scales
  ['bones', ['#fff0d2', '#3dffa2']], // Skeleton
  ['ghost', ['#7dffd0', '#effffb']], // Haunted ghost
  ['plank', ['#2f8fe6', '#ffffff'], { mark: 'c_flag' }], // Pirate
  ['slash', ['#ffffff', '#ffdf7a'], { bits: 'star' }], // Samurai
  ['robot', ['#c3cede', '#3dffe0'], { bits: ['c_nut', 'c_claw'] }], // Robot
  ['robot', ['#d9a04a', '#fff3d8'], { bits: ['c_cog', 'c_cogb'], steam: 1 }], // Steampunk
  ['robot', ['#b0603a', '#ffb45a'], { bits: ['c_nut', 'c_tap'], steam: 1 }], // Rusty junk
  ['robot', ['#2fa86a', '#7dffb0'], { bits: ['c_led', 'c_cap', 'c_bit'] }], // Circuit board
  ['rainbow', ['#ff4d5e', '#ff9a1f', '#ffe02e', '#35c46a', '#2f8df6', '#8c5cf0']], // Rainbow
  ['rainbow', ['#ffe27a', '#ffb347', '#ff7a4d', '#f04a78', '#a03aa0', '#5a2a9a'], { sun: 1 }], // Sunset
  ['petals', ['#3dffb0', '#a06bff', '#4be1ff'], { bits: ['c_glint'], big: 2.4, rise: 1 }], // Aurora
  ['zap', ['#ffe52e', '#8fd4ff'], { cloud: 1 }], // Storm cloud
  ['hole', ['#ff8a22', '#c23fb8', '#fffbe0'], { rocks: ['c_rock', 'c_rock', 'c_rock'] }], // Black hole
  ['ice', ['#d9fbff', '#ffffff'], { bits: ['c_gem'], gem: 1 }], // Diamond
  ['statue', ['#cfd9ee', '#ffffff'], { bits: 'c_drop' }], // Chrome
  ['robot', ['#c07a2c', '#ffd58a'], { bits: ['h_scrap', 'h_plate'], steam: 1 }], // Scrapyard
  ['melt', ['#c3d0e4', '#ffffff', '#5f6d87'], { bits: ['h_drop', 'h_blob'] }], // Quicksilver
  ['statue', ['#ffc21f', '#fff0a8'], { bits: 'h_coin' }], // Royal flush
  ['ice', ['#cfeeff', '#ffffff'], { bits: ['h_ice'] }], // Frostforge
  ['prism', ['#ff4d5e', '#ff9a1f', '#ffe02e', '#35c46a', '#2f8df6', '#8c5cf0']], // Prism
  ['tempest', ['#fff04a', '#7fd8ff', '#6a4cff']], // Stormcaller
  ['kong', ['#ff4a0a', '#ffd23a', '#241a30']], // Kong
  ['melt', ['#ff6a0a', '#ffd23a', '#231a28'], { hot: 1 }], // Molten
  ['statue', ['#ffc21f', '#fff0a8'], { bits: 'i_cup' }], // Trophy case
  ['rainbow', ['#ff1440', '#ff8a1e', '#1fb4ff', '#27d977']], // Mood ring
  ['bubble', ['#d4f6ff', '#3ed0f2']], // Fish tank
  ['ghost', ['#6dffb8', '#eefcff']], // Haunted
  ['flat', ['#1c52c8', '#f4f8ff'], { bits: 'i_ruler' }], // Blueprint
  ['statue', ['#ffc91f', '#ffe884'], { bits: 'i_star' }], // Gold finish
  // prestige
  ['ooze', ['#6fe016', '#c6ff4a', '#1f6a10']], // Biohazard
  ['gulp', ['#17e070', '#ffd21a', '#04503a']], // Viper
  ['lights', ['#ff1f38', '#ffffff', '#0b0910']], // Blackout
  ['hellpit', ['#ff6a0a', '#ffd23a', '#2a1218']], // Hellfire
  ['kraken', ['#12e8d8', '#ff4fd0', '#0b0a3a']], // Kraken
];

// prestige VI to X, by their numbers
Object.assign(WHO, {
  69: ['rewind', ['#e0a436', '#fff0c0', '#8a4a22']], // Clockwork
  70: ['warband', ['#d8202c', '#f2e2b4', '#2a2433']], // Warlord
  71: ['nova', ['#ff8a14', '#fff8d0', '#ff3da5', '#8a5ac8']], // Supernova
  72: ['reap', ['#6affc0', '#e8fff4', '#1a1e3a']], // Reaper
  73: ['judged', ['#ffc21f', '#fff6dc', '#ff4fb0']], // Ape god
});

// only for Zombies and Horror
Object.assign(WHO, {
  74: ['turned', ['#86d81e', '#eaff8a', '#7a1c90']], // Infected
  75: ['boarded', ['#ff9a14', '#ffe27a', '#6a4428']], // Last stand
  76: ['dragged', ['#6a58aa', '#eef8ff', '#0c0818']], // Nightmare
  77: ['moonrise', ['#ff2038', '#ff9a7a', '#1a0c20']], // Blood moon
});

export const endOf = (skin) => WHO[skin]?.[0] || null;

// the short of it, for what has no monke to move (a zombie): the colours and the sound of the show, just as capped
export const lit = [];

export function light(skin, p, size = 1) {
  const who = WHO[skin],
    now = performance.now();
  while (lit.length && now - lit[0] > 900) {
    lit.shift();
  }
  if (!who || lit.length >= (G.low ? 2 : MOST) || G.cam.position.distanceTo(p) > FAR) {
    return;
  }
  lit.push(now);
  const [name, cols] = who,
    at = V(p.x, p.y + 1.4 * size, p.z);
  G.audio?.play?.('end_' + name, { p: at, vol: 0.8 });
  G.fx?.ring?.(at, 3 * size, 0.4, cols[0]);
  for (let i = 14; i--;) {
    G.fx?.cube?.({
      p: V(at.x + rr(-0.4, 0.4), at.y + rr(-0.5, 0.5), at.z + rr(-0.4, 0.4)),
      v: V(rr(-6, 6), rr(3, 11), rr(-6, 6)),
      s: rr(0.12, 0.3) * size,
      c: pick(cols),
      life: rr(0.6, 1.2),
      g: 24,
    });
  }
  for (let i = 10; i--;) {
    const d = V(rr(-1, 1), rr(-0.3, 1), rr(-1, 1)).normalize();
    G.fx?.spark?.({
      p: at.clone(),
      v: d.multiplyScalar(rr(8, 15)),
      s: rr(1, 1.6),
      life: rr(0.2, 0.4),
      c: pick(cols),
      drag: 3,
      line: 1.1,
    });
  }
}

// the creator and beta tester skins (skins/s.ts)
Object.assign(WHO, {
  78: ['disco', ['#ff2338', '#35f0ff', '#ff3dc8', '#ffffff']], // On air
  79: ['balloon', ['#ff5fa8', '#ffb8d8', '#ffe14a'], { gum: 1 }], // Fan club
  80: ['robot', ['#aab2c4', '#35d8ff', '#ffc414'], { bits: ['c_nut', 'c_claw'] }], // Prototype
});
