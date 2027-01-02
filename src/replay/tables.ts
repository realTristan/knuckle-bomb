// Sizes of the ring buffers and times of the replay, in seconds.

export const HZ = 20;
export const N = 220;
export const MAX = 10;
export const ZED = 48;
export const F = 8;
export const ZF = 6;
export const EVENTS = 700;
export const BEFORE = 1.8;
export const AFTER = 0.9;
export const LONGEST = 5.5;
export const DANCE = 3.4;
export const CHAIN = 4;
export const ON = ['match', 'duel', 'zombie'];
export const DANCES = ['flip', 'floss', 'groove', 'twist', 'disco'];
// modes it would show wrong or has nothing to show in: disguises and the boss are not recorded, a mission wants its retry
export const NOT = ['adventure', 'props', 'boss'];

export const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
