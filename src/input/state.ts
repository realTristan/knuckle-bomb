// What is held and pressed right now, shared by the input files.
// down: held keys by e.code / 'Mouse0'..; tap: pressed since the last frame; pad and touch: sticks and buttons.
// Careful: clear() must let go of everything, or a key sticks after a menu, alt tab or lost focus. A new held flag goes there.

/** Module variables that more than one file assigns. Read and write them through S. */
export const S = {
  zoomed: false as boolean, // V on a trackpad and the touch button switch it on and off
  held0: null as any,
  peek: false as boolean, // what pad A holds down in a menu, and the scores a finger opened
  mx: 0 as number,
  my: 0 as number, // mouse pixels since the last frame
  edgeX: 0 as number,
  edgeY: 0 as number, // steering by mouse position when the lock is refused
  refused: false as boolean,
  everLocked: false as boolean,
  fails: 0 as number,
  trying: false as boolean,
  leaving: false as boolean,
  retry: 0 as number,
  escAt: -1e4 as number,
  lockedAt: -1e4 as number,
  device: 'mouse' as string, // what turned the view last: mouse, keys, pad or touch
  zoomW: '' as string,
  keyX: 0 as number,
  keyY: 0 as number, // turning speed of the arrow keys, they speed up softly
  wheel: 0 as number,
  wheelAt: 0 as number,
  wheelSeen: 0 as number,
  wheelWas: 0 as number,
  ctrlAt: -9e9 as number,
  canvas: undefined as any,
  lit: false as boolean,
};

export const down: Record<string, any> = {}; // e.code or Mouse0 to Mouse4 -> held

export const tap: Record<string, any> = {}; // pressed since the last frame

export const pad = { x: 0, y: 0, lx: 0, ly: 0, was: [] as boolean[], on: false, i: -1, push: 0 };

export const touch = {
  x: 0,
  y: 0,
  el: null,
  jump: false,
  slide: false,
  fire: false,
  alt: false,
  use: false,
  free: null,
  fireEl: null as HTMLElement,
};

// let go of everything, so nothing sticks after a menu, alt tab or lost focus
/** Let go of every key, button and stick. Called on menus, blur and screen changes. */
export function clear() {
  for (const k in down) {
    down[k] = false;
  }
  for (const k in tap) {
    tap[k] = false;
  }
  S.zoomed = S.peek = false;
  touch.x = touch.y = S.mx = S.my = S.edgeX = S.edgeY = S.wheel = S.keyX = S.keyY = 0;
  touch.jump = touch.slide = touch.fire = touch.alt = touch.use = false;
}
