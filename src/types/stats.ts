// The career numbers as they lie in the save (G.save.data.stats). Made and cleaned by src/stats.ts.
export interface SavedStats {
  secs: number;
  kills: number;
  deaths: number;
  far: number;
  zkills: number;
  zmost: number;
  esc: number;
  escw: number;
  /** highest Zombies wave held, per kind of bots */
  wave: Record<string, number>;
  /** the same in Hardcore */
  hwave: Record<string, number>;
  /** per mode: [games, won, best score] */
  modes: Record<string, [number, number, number]>;
}
