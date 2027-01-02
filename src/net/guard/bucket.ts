// A token bucket: `rate` a second, at most `burst` saved up. Used for all rate limits of guard.ts and by watch.ts.

const now = () => performance.now() / 1000;

export class Bucket {
  /** tokens a second, most that can be saved up, tokens now, when last counted */
  declare rate: number;
  declare max: number;
  declare n: number;
  declare t: number;
  constructor(rate, burst) {
    this.rate = rate;
    this.max = this.n = burst;
    this.t = now();
  }
  take(k = 1) {
    const t = now();
    this.n = Math.min(this.max, this.n + (t - this.t) * this.rate);
    this.t = t;
    if (this.n < k) {
      return false;
    }
    this.n -= k;
    return true;
  }
}
