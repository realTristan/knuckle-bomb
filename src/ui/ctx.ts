// The four things every file of src/ui needs: the game, my own player (set each HUD frame), and the #hud and #menu
// roots. Set once in ui.ts init (me: ui/hud.ts and ui/start.ts). Imports see the live value, only the setters write.

import type { Game } from '../types/game.ts';
import type {} from '../types/ui.ts';
export let G: Game;
export let me;
export let hud;
export let menu;
export const setMe = (v: any) => {
  me = v;
};
export const setG = (v: Game) => {
  G = v;
};
export const setMenu = (v: any) => {
  menu = v;
};
export const setHud = (v: any) => {
  hud = v;
};
