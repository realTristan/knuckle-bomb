// Keyboard, mouse, gamepad and touch. Fills G.input once a frame, everybody else only reads G.input.
// lookX and lookY are radians for this frame, already scaled by the settings. + = right, + = up.
// This file is only the front door, the code is in input/:
//   tables, state      what keys count as what, and what is held right now
//   setup              init: G.input and all the listeners
//   frame              update: turns what is held into G.input
//   pointerlock        grabbing the mouse, and the pause screen when it is lost
//   keyboard, mouse, gamepad, weapons
//   touch-icons, touch-buttons, touch-build    the buttons for fingers
// Which key does which is keys.ts, not here. Runs on every screen, nothing of it is sent.
export { init } from './input/setup.ts';
export { update, reset } from './input/frame.ts';
export { touchIcon } from './input/touch-icons.ts';
