// State of the replay that several files change. reset() in replay.ts clears it between matches.

export const RP = {
  T: 0,
  next: 0,
  head: 0,
  filled: 0,
  best: null as any,
  pending: null as any,
  show: null as any,
  done: false,
  age: 0,
  box: undefined as any,
  E: {} as Record<string, any>,
};
