// Variables of the UI that more than one file changes (which page is open, banner and toast timers, first-match
// tips). State that only one file touches stays a plain let in that file.
// Careful: nothing here is reset by itself between matches, see started() in ui/start.ts and reset() in ui.ts.

export const UI = {
  // ---------- moving between screens ----------
  keys: false,
  from: 'home',
  rankFrom: 'home',
  cur: null as any,
  botsOn: false,
  made: false,
  openedAt: 0,
  asking: false,
  note: '',
  title: '',
  // ---------- results ----------
  // the graphics card can drop the picture, mostly after sleep or a driver update
  overlay: undefined as any,
  // ---------- HUD ----------
  early: false,
  // a banner said while this match was being set up
  lbSig: '',
  lbT: 0,
  feed: [],
  bannerT: 0,
  toastT: 0,
  killer: null as any,
  tips: null as any,
  lastHp: 100,
  tabSig: '',
  looked: 0,
  rideOf: null as any,
  $clock: undefined as any,
  $low: undefined as any,
  $next: undefined as any,
  tipNow: '',
  tipNext: 0,
  // the end of a match is near: who is about to win and the half minute are said once, the last seconds are counted
  nearSaid: {} as Record<string, any>,
  nearSec: 0,
  // ---------- 1v1 ----------
  goT: 0,
  wasPhase: '',
  wasN: 0,
};
