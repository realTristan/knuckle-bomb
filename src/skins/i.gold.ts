// Weapon mastery, the plain facts: when a badge comes, and the one skin the last one gives. No screen, so anything may import it.
// d.mastery = { gun: splats with it }, zombies count a quarter
import { ALL } from './index.ts';

export const AT = [10, 50, 150, 400, 1000];
export const GOLD = ALL.findIndex((s) => s.mastery);
export const splatsOf = (d, k) => Math.floor(d.mastery?.[k] || 0);
export const levelOf = (d, k) => AT.filter((a) => splatsOf(d, k) >= a).length;
export const goldOf = (d, k) => splatsOf(d, k) >= AT[AT.length - 1];
