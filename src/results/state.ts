// State of the results screen that several files change. RS.seen marks which result was already animated, so coming
// back from another page does not replay it. Cleared on 'started'.

export const RS = {
  stage: null as any,
  rows: [],
  held: null as any,
  seen: null as any,
  total: 0,
};
