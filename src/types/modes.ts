// The shapes of the special matches (src/variants.ts and src/variants/). G.variants is the front every other part asks;
// it is set up once in variants.ts init(). Change a name here when you change it there.
import type { Vector3 } from 'three';
import type { MISSIONS } from '../adventure/missions.ts';

/** An adventure mission from the table, with the switches that only some of them carry. */
export type Mission = (typeof MISSIONS)[number] & { posts?: boolean; low?: number; items?: boolean };

/** One thing the boss is doing, made from the host's `batk` message and acted out on every page. */
export interface BossAttack {
  k: string;
  at: number;
  done: Record<string, number>;
  t: number;
  p: Vector3;
  q: Vector3;
  tick: number;
  seed?: number;
  marks?: { x: number; z: number; y: number; t: number; hit: boolean }[];
  b?: string;
  by?: string;
  i?: number;
  bang?: boolean;
  got?: boolean;
  thrown?: boolean;
}

/** Kart chaos: the `kgo` message that fires an item. */
export interface KartShot {
  a: string;
  k: string;
  i: number;
  b?: string;
  p?: number[];
}
