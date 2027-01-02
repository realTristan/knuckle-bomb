// Hideout: somebody used a thing (denuse). Runs on every screen, so all hear the same. One branch for each kind of thing.
// A new usable piece needs a branch here and its marker in items.ts.
import { objs } from '../room.ts';
import { G } from '../../core.ts';
import { ITEMS } from '../items.ts';
import { play, burst, SOFT, party, word, BOOKS, LEAVES, PETALS, tune, later } from './air.ts';
import { screens } from '../models.ts';

// by: who pressed it, so only that one is thrown about. Nobody for a shot or a slap
export function use(i, by?) {
  const o = objs[i],
    u = o?.userData;
  if (!u || (G.time - u.t < 0.35 && G.time >= u.t)) {
    return;
  }
  u.t = G.time;
  u.n = (u.n | 0) + 1;
  const me = by === G.me ? G.self() : null,
    h = ITEMS[u.p[0]].h;
  switch (u.k) {
    case 'sofa':
    case 'armchair':
    case 'beanbag':
    case 'bed':
    case 'hammock':
    case 'throne':
      play('jump', o, 0.8);
      burst(o, ['#fff6e6'], h, 10);
      if (me) {
        me.v.y = SOFT[u.k];
      }
      if (u.k == 'throne') {
        play('win', o);
        party(o, h + 1);
        word(o, 'All hail', h + 1);
      }
      break;
    case 'table':
      play('hit', o, 1.4);
      burst(o, ['#fff6e6', '#4be1ff'], h);
      break;
    case 'stool':
      play('hit', o, 1.8);
      party(o, h, 10);
      break;
    case 'shelf':
      play('hit', o, 0.8);
      burst(o, BOOKS, 2, 22);
      break;
    case 'palm':
      play('tap', o, 0.7);
      burst(o, LEAVES, 2.6);
      burst(o, ['#ffcb1f'], 2.6, 3);
      break;
    case 'bonsai':
      play('tap', o, 2);
      burst(o, LEAVES, 1.2, 10);
      break;
    case 'flowers':
      play('tap', o, 2.4);
      burst(o, PETALS, 1.2);
      word(o, 'Ahh', 2, '#ff9ccb');
      break;
    case 'cactus':
      play('yell', o, 1.4);
      word(o, 'Ow!', 2.4, '#ff6a8a');
      if (me) {
        const x = me.p.x - o.position.x,
          z = me.p.z - o.position.z,
          l = Math.hypot(x, z) || 1;
        me.v.x = (x / l) * 12;
        me.v.z = (z / l) * 12;
        me.v.y = 9;
      }
      break;
    case 'globe':
      play('slide', o, 1.6, 0.5);
      break;
    case 'fire':
      play('boom', o, 1.8, 0.35);
      burst(o, ['#ff9a1f', '#ffcb1f', '#ff4d2e'], 0.8, 20);
      break;
    case 'rug':
    case 'striperug':
      play('land', o);
      burst(o, ['#e8dcc8'], 0.1, 12);
      break;
    case 'bananarug':
      play('slide', o, 1.4);
      word(o, 'Whoops!', 1);
      if (me) {
        me.v.x = -Math.sin(me.yaw) * 16;
        me.v.z = -Math.cos(me.yaw) * 16;
        me.v.y = 7;
      }
      break;
    case 'lantern':
      play('tap', o, 1.2);
      break;
    case 'neon':
      play('hit', o, 2.4, 0.5);
      party(o, 0, 12);
      break;
    case 'clock':
      tune(o, [24, 20, 24, 20], 'toast', 180);
      word(o, 'Cuckoo!', 0.8);
      break;
    case 'flags':
      play('whistle', o, 1.3, 0.5);
      party(o, 0);
      break;
    case 'mirror':
      play('bubble', o, 1.5);
      G.fx?.flash?.('#dff6ff', 0.25);
      word(o, 'Looking good', 1);
      break;
    case 'poster':
    case 'medal':
    case 'badge':
      play('coin', o, 1.3);
      party(o, 0, 16);
      break;
    case 'cup':
      play('win', o);
      party(o, h, 60);
      word(o, 'Champion!', h + 0.6);
      break;
    case 'goldnana':
      tune(o, [12, 19, 24, 31], 'toast', 90);
      burst(o, ['#ffcb1f', '#fff3a0'], h, 30);
      break;
    case 'fountain':
      play('splash', o, 1.2);
      burst(o, ['#4be1ff', '#dff6ff'], h, 30);
      break;
    case 'lamp':
    case 'lava':
    case 'disco':
      u.on = !u.on;
      play(u.k == 'disco' ? 'disco' : 'tap', o, u.on ? 1.4 : 0.8);
      if (u.k == 'disco' && u.on) {
        party(o, -1.5, 50);
      }
      break;
    case 'tv':
      screens.tv.color.setHSL((u.n * 0.23) % 1, 0.8, 0.65);
      play('tap', o, 1.8);
      break;
    case 'arcade':
      play('coin', o);
      tune(o, [12, 16, 19, 24, 19, 24], 'toast', 110);
      word(o, `Score ${u.n * 370 + 1200}`, 3.6, '#4be1ff');
      break;
    case 'aquarium':
      play('splash', o, 1.5, 0.5);
      break;
    case 'jukebox':
      tune(
        o,
        [
          [0, 4, 7, 4, 9, 7, 4, 0],
          [0, 0, 7, 7, 9, 9, 7, 5],
          [7, 5, 4, 2, 0, 4, 7, 12],
        ][u.n % 3],
        'toast',
        260,
      );
      break;
    case 'fridge':
    case 'chest':
      u.open = G.time + 2.2;
      play(u.k == 'fridge' ? 'tap' : 'crate', o, 1.2);
      break;
    case 'drums': {
      const hit = (n, s, pitch, t) =>
        later(t, () => {
          u.hit[n] = G.time;
          play(s, o, pitch, 0.55);
        });
      if (u.n % 2) {
        hit('kick', 'boom', 2.2, 0);
        hit('snare', 'tap', 1.6, 170);
        hit('kick', 'boom', 2.2, 340);
        hit('tomL', 'tap', 0.8, 470);
        hit('tomR', 'tap', 0.65, 570);
        hit('crashR', 'splash', 2.4, 700);
      } else {
        hit('floor', 'boom', 1.8, 0);
        hit('snare', 'tap', 1.6, 130);
        hit('snare', 'tap', 1.6, 250);
        hit('crashL', 'splash', 2.6, 400);
        hit('kick', 'boom', 2.2, 400);
      }
      break;
    }
    case 'guitar':
      tune(
        o,
        [
          [0, 4, 7, 12],
          [-3, 0, 4, 9],
          [-5, -1, 2, 7],
        ][u.n % 3],
        'toast',
        70,
      );
      break;
    case 'bag':
      play('hit', o, 0.7);
      word(o, u.n % 5 ? 'Pow!' : 'KAPOW!', 2.6);
      if (!(u.n % 5)) {
        party(o, 2);
      }
      break;
    case 'bath':
      play('whistle', o, 2.1, 0.5);
      play('splash', o, 1.8, 0.35);
      break;
    case 'mount':
      play('tap', o, 0.7);
      break;
    case 'stand':
      u.dance = !u.dance;
      play('tap', o, 1.5);
      break;
  }
}
