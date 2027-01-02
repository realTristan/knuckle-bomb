// Team match: numbers and state. The team score lives in X.score (the kit); here the meters, the frenzy and callouts.
import { V } from '../../core.ts';

export const GOAL = 500,
  NEAR = 10,
  BEHIND = 60,
  CAUGHT = 35;
export const FILL = 14,
  DRAIN = 4,
  FRENZY = 12,
  RUSH_TIME = 60,
  RUSH_AT = 0.8,
  WIPE = 20,
  WIPE_EVERY = 20;
// what everybody in a frenzy finds on Q
export const GIFTS = ['airstrike', 'bigboy', 'meteor', 'tornado'];
export let X,
  G,
  hud = null,
  low = -1,
  rush = false,
  lead = -1,
  wipeT = 0,
  sparkT = 0;
export const setLow = (v: any) => (low = v);
export const setLead = (v: any) => (lead = v);
export const setRush = (v: any) => (rush = v);
export const setWipeT = (v: any) => (wipeT = v);
export const setSparkT = (v: any) => (sparkT = v);
export const setHud = (v: any) => (hud = v);
export const setXState = (v: any) => (X = v);
export const setGState = (v: any) => (G = v);
export const meter = [0, 0],
  until = [0, 0],
  spot = V();

// A team's score
export const total = (t) => X.score[t] | 0;
// My team, 0 while I have none
export const mineTeam = () => {
  const me = G.self(),
    t = me ? X.team(me) : -1;
  return t < 0 ? 0 : t;
};
// Whether a message is from the host
export const fromHost = (from) => from === G.me || G.net?.hostId == null || from === G.net.hostId;
// The team is in a frenzy
export const wild = (t) => until[t] > G.time;
// what a banana is worth to the team right now: 1, 2 or 3
export const worth = (t) => 1 + (rush ? 1 : 0) + (wild(t) ? 1 : 0);
// Whether a teammate was close, for the assist bonus
export function friendNear(k) {
  for (const p of G.players.values()) {
    if (p !== k && p.alive && !p.dummy && X.team(p) === X.team(k) && p.p.distanceTo(k.p) < NEAR) {
      return true;
    }
  }
  return false;
}
