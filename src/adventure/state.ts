// What the map screen and the mission share. bots: how many monkes src/bots.ts fills in for the mission that starts next
//
// Written by view.ts (which mission) and variants/adventure.ts (running, result). Reset before a new mission.
export const facts = { name: 'Adventure', time: 3600, bots: 0 };
export const state = { running: false, result: null, n: 1 };
