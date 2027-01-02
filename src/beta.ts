// The beta tester mark: who played while the game was a prototype. save.beta is the time (ms) of the first start, set once
// by cleanSave and never moved later.
// At the full release every account starts from zero, because until then everything lives in localStorage, where anybody
// can write themselves any amount of anything. This mark is the ONE thing that is carried over: whoever has it gets the
// beta tester rewards. It needs no guard before the release, since whoever edits it now was here for the beta anyway.
// The server reads it once, when an old save first moves over, and takes no more of them after a short window.
// What it gives: skin Prototype, outfit Crash test, pet Bug and title Beta tester, each marked beta in its list.
// How the change goes, step by step: docs/RELEASE.md. Careful: never drop or rename this field before that.

// the first version went out after this, so an earlier time is a broken clock
const OPENED = Date.UTC(2026, 0, 1);

/** The heading the rewards stand under in the locker, and the one line below it. */
export const HEAD = 'Beta tester',
  LINE = 'Yours to keep when the game is released';
/** The time of the first start: the one in the save, or now for somebody new. */
export const clean = (v: unknown, now = Date.now()) =>
  typeof v === 'number' && v >= OPENED && v <= now ? Math.floor(v) : now;
/** Is the beta tester skin, outfit, pet and title theirs? The one question, asked by road.ts (earned) and names.ts. */
export const has = (d) => typeof d?.beta === 'number' && d.beta >= OPENED;
/** Two saves of one player: the earlier start counts. */
export const merge = (me, d) => {
  me.beta = Math.min(clean(me.beta), clean(d.beta));
};
