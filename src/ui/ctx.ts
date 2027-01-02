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
