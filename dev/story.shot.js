<<<<<<< HEAD
// The pictures of the Adventure: node dev/story.shot.js folder [map ...]   every panel of js/adventure/missions.js, and the tile
const run = require('./run.js'),
  fs = require('fs'),
  [out, ...want] = process.argv.slice(2);
=======
// The pictures of the Adventure: node dev/story.shot.js folder [map ...]   every panel of js/adventure/missions.js. The tile is in art.shot.js
const run = require('./run.js'), fs = require('fs'), [out, ...want] = process.argv.slice(2);
>>>>>>> claude/pics

// Every panel has a shot of its own, like a comic. x goes right, y up, z to the camera; a monke is about 3.2 high.
// eye, look: the camera. a: who is in it, in the order of missions.js. x: more things, [name, place, how].
// how: ry turns (0 faces the camera), rx rz tip over, s size, em emote, move / v / play / pitch / gun as in js/anim.js, jet flames
const at = (p, how) => ({ p, ...how });
// a rider in a buggy that stands at x, z and is turned ry
const seat = (x, z, ry, how) =>
  at([x - 0.55 * Math.sin(ry), 0.6, z - 0.55 * Math.cos(ry)], { ry, move: 'ride', ...how });
const air = (vy) => ({ move: 'air', v: [0, vy, 0] }),
  run_ = (v) => ({ v: [0, 0, v] });
const SHOTS = {
  '1a0': {
    eye: [0.2, 1, 8],
    look: [0, 2.5, 0],
    fov: 40,
    roll: 0.05,
    a: [at([-1.7, 0, 0.8]), at([1.2, 0, -0.3], { ry: -0.25, em: 'flex' })],
  },
  '1a1': {
    eye: [0.1, 2.1, 6.2],
    look: [0, 2.3, 0],
    fov: 32,
    roll: -0.09,
    a: [at([-0.7, 0, 0.5], { ry: 0.2, em: 'point' })],
  },
  '1a2': {
    eye: [0.3, 2.6, 9],
    look: [0, 2.4, 0],
    fov: 38,
    roll: 0.04,
    a: [
      at([-1.8, 0, 1], { ry: 0.45, em: 'point' }),
      at([0.6, 0, -1.2], { ry: -0.2, gun: 'shotgun' }),
      at([2.5, 0, -1.8], { ry: -0.35, gun: 'sniper' }),
    ],
  },
  '1b0': {
    eye: [-0.2, 2.2, 7.5],
    look: [0, 2.2, 0],
    fov: 36,
    roll: -0.1,
    a: [at([-1.8, 0, -2.5], { play: 'victory' }), at([1.2, 0.3, 1.6], { ry: -0.2, ...air(-9) })],
  },
  // a trail that runs away into the picture
  '2a0': {
    eye: [0.3, 3.2, 7.8],
    look: [-0.2, 1.3, 0],
    fov: 40,
    roll: 0,
    a: [at([-1.2, 0.45, 2.6], { ry: 0.4 }), at([1.1, 0, -0.3], { ry: -0.7, pitch: -0.9 })],
    x: [
      ['banana', [-1.9, 0.45, 0.3], { ry: 1.1 }],
      ['banana', [-1.5, 0.45, -2.2], { ry: -0.3 }],
      ['banana', [-2.6, 0.45, -4.8], { ry: 0.8 }],
    ],
  },
  '2b0': {
    eye: [0.4, 2.5, 5.6],
    look: [0, 2.3, 0],
    fov: 30,
    roll: 0.1,
    a: [at([-0.5, 0, 0], { ry: 0.55, pitch: -0.35 }), at([0.6, 2.05, 1], { ry: 0.3, s: 0.75 })],
  },
  '3a0': {
    eye: [0, 1.2, 9],
    look: [0, 2.7, 0],
    fov: 42,
    roll: -0.04,
    a: [at([-2.4, 0, -0.3], { ry: 0.25 }), at([1.5, 0, 1.5], { ry: -0.3, em: 'flex' })],
    x: [
      ['statue', [-3.8, 0, -5]],
      ['statue', [-1, 0, -7]],
      ['statue', [2.2, 0, -8]],
      ['statue', [5, 0, -6]],
    ],
  },
  '3a1': {
    eye: [-0.2, 2.4, 8],
    look: [0, 2.2, 0],
    fov: 36,
    roll: 0.08,
    a: [at([-1.2, 0, 1.2], { ry: 0.75, gun: 'bat' }), at([1.4, 0, -0.4], { ry: -0.3, rz: 0.12 })],
  },
  '3b0': {
    eye: [0, 1.4, 6.8],
    look: [0, 2.7, 0],
    fov: 38,
    roll: 0.13,
    a: [at([-0.8, 0, 0.8], { ry: 0.15, em: 'point' }), at([1.9, 0.4, -1.6], { ry: -0.5, ...air(6) })],
  },
  // from far below
<<<<<<< HEAD
  '4a0': {
    eye: [0.2, 0.7, 7.8],
    look: [0, 3.2, 0],
    fov: 40,
    roll: -0.06,
    a: [at([-1.5, 1.2, 0], { ry: 0.2, gun: 'sniper' }), at([1.5, 1.2, -0.4], { ry: -0.25, gun: 'rpg' })],
    x: [
      ['crate', [-1.5, 0, 0], { s: 1 }],
      ['crate', [1.5, 0, -0.4], { s: 1, ry: 0.4 }],
    ],
  },
  '4a1': {
    eye: [0.5, 0.8, 7],
    look: [0, 3.1, 0],
    fov: 40,
    roll: -0.12,
    a: [at([-0.7, 1.4, 0], { ry: 0.4, rz: -0.15, move: 'jet', v: [0, 6, 0], jet: true })],
    x: [['nut', [2.4, 0, -2.5], { ry: -0.6, pitch: 0.9, gun: 'shotgun', play: 'rest' }]],
  },
  '4b0': {
    eye: [-0.4, 1.4, 8],
    look: [0, 3, -1],
    fov: 44,
    roll: 0.06,
    a: [
      at([-1.5, 0.2, 1.5], { ry: 0.5, pitch: 0.9, ...air(-7) }),
      at([2.3, 4, -4], { ry: -0.5, move: 'jet', v: [0, 6, 0], jet: true }),
    ],
  },
=======
  '4a0': { eye: [.2, .7, 7.8], look: [0, 3.2, 0], fov: 40, roll: -.06, a: [at([-1.5, 1.2, 0], { ry: .2, gun: 'sniper' }), at([1.5, 1.2, -.4], { ry: -.25, gun: 'rpg' })],
    x: [['crate', [-1.5, 0, 0], { s: 1 }], ['crate', [1.5, 0, -.4], { s: 1, ry: .4 }]] },
  '4a1': { skip: 12, eye: [.5, .8, 7], look: [0, 3.1, 0], fov: 40, roll: -.12, a: [at([-.7, 1.4, 0], { ry: .4, rz: -.15, move: 'jet', v: [0, 6, 0], jet: true })],
    x: [['nut', [2.4, 0, -2.5], { ry: -.6, pitch: .9, gun: 'shotgun', play: 'rest' }]] },
  '4b0': { eye: [-.4, 1.4, 8], look: [0, 3, -1], fov: 44, roll: .06, a: [at([-1.5, .2, 1.5], { ry: .5, pitch: .9, ...air(-7) }), at([2.3, 4, -4], { ry: -.5, move: 'jet', v: [0, 6, 0], jet: true })] },
>>>>>>> claude/pics
  // the good stuff
  '5a0': {
    eye: [0, 1.3, 8],
    look: [0, 2.2, 0],
    fov: 36,
    roll: 0.05,
    a: [at([-1.6, 0, 0], { ry: 0.3, gun: 'minigun' }), at([1.6, 0, -0.3], { ry: -0.3, gun: 'rpg' })],
    x: [
      ['crate', [0, 0, 1.4], { s: 0.9, ry: 0.3 }],
      ['crate', [0.5, 0, -1.6], { s: 1.3, ry: -0.4 }],
    ],
  },
  '5a1': {
    eye: [0.2, 2.6, 6.2],
    look: [0.2, 2.4, 0],
    fov: 32,
    roll: -0.1,
    a: [at([-1.4, 0, -1.2], { ry: 0.35, em: 'laugh' }), at([0.8, 0, 1], { ry: -0.2, em: 'point' })],
  },
  // over the shoulder, up at the two big ones
  '5a2': {
    eye: [-0.3, 1.6, 8.5],
    look: [0.3, 3, -1],
    fov: 44,
    roll: -0.05,
    a: [
      at([-1.5, 0, 2.6], { ry: 2.15, gun: 'rpg' }),
      at([0.4, 0, -2], { ry: -0.15, s: 1.5, em: 'flex' }),
      at([3.2, 0, -2.6], { ry: -0.4, s: 1.5, em: 'point' }),
    ],
  },
  '5b0': {
    eye: [0.3, 4.4, 8.5],
    look: [0.3, 1, 0],
    fov: 40,
    roll: 0.05,
    a: [
      at([-1.8, 0, -1.6], { ry: 0.25, em: 'flex' }),
      at([0.3, 0.7, 0.9], { rz: 1.4, ...air(-3) }),
      at([1, 0.7, -0.4], { rz: -1.4, ...air(-3) }),
    ],
    x: [
      ['stars', [-1.9, 1.9, 0.9]],
      ['stars', [3.3, 1.9, -0.4]],
    ],
  },
  // the shipment, what is left of it
<<<<<<< HEAD
  '6a0': {
    eye: [0.3, 3.8, 8.5],
    look: [0, 1.2, -0.5],
    fov: 42,
    roll: 0.03,
    a: [at([-1.4, 0, 0.3], { ry: 0.4, play: 'sad' }), at([1.5, -0.5, 0.3], { s: 1.2, rz: 0.35, ry: 0.3 })],
    x: [
      ['crate', [3, -0.7, -1.8], { rz: -0.5, ry: 0.8 }],
      ['crate', [0.2, -0.9, -3], { rx: 0.5 }],
    ],
  },
  '6a1': {
    eye: [0, 1.2, 7.8],
    look: [0, 3, 0],
    fov: 38,
    roll: -0.08,
    a: [at([-0.7, 1.2, 0], { ry: 0.15, em: 'flex' }), at([-0.7, 0, 0], { s: 1 })],
    x: [
      ['crate', [1, 0, -0.3], { s: 1.2, ry: 0.5 }],
      ['crate', [1.1, 1.44, -0.3], { s: 0.8, ry: -0.3 }],
      ['banana', [-1.9, 0.45, 1.2], { ry: 0.6 }],
    ],
  },
  '6b0': {
    eye: [0.4, 1.1, 7.2],
    look: [0, 3.05, 0],
    fov: 40,
    roll: -0.1,
    a: [at([-1.2, 0, 1], { ry: 0.6, s: 1.35, em: 'point' }), at([1.5, 0, -0.2], { ry: -0.6, s: 0.9, play: 'sad' })],
  },
=======
  '6a0': { skip: 10, eye: [.3, 3.8, 8.5], look: [0, 1.2, -.5], fov: 42, roll: .03, a: [at([-1.4, 0, .3], { ry: .4, play: 'sad' }), at([1.5, -.5, .3], { s: 1.2, rz: .35, ry: .3 })],
    x: [['crate', [3, -.7, -1.8], { rz: -.5, ry: .8 }], ['crate', [.2, -.9, -3], { rx: .5 }]] },
  '6a1': { skip: 10, eye: [0, 1.2, 7.8], look: [0, 3, 0], fov: 38, roll: -.08, a: [at([-.7, 1.2, 0], { ry: .15, em: 'flex' }), at([-.7, 0, 0], { s: 1 })],
    x: [['crate', [1, 0, -.3], { s: 1.2, ry: .5 }], ['crate', [1.1, 1.44, -.3], { s: .8, ry: -.3 }], ['banana', [-1.9, .45, 1.2], { ry: .6 }]] },
  '6b0': { eye: [.4, 1.1, 7.2], look: [0, 3.05, 0], fov: 40, roll: -.1, a: [at([-1.2, 0, 1], { ry: .6, s: 1.35, em: 'point' }), at([1.5, 0, -.2], { ry: -.6, s: .9, play: 'sad' })] },
>>>>>>> claude/pics
  // from above, the way down goes through the hoops
  '7a0': {
    eye: [1, 14, 6.5],
    look: [0, 7.6, 0],
    fov: 42,
    roll: 0.2,
    a: [at([0, 7, 0], { ry: 0.2, rz: 0.5, pitch: 0.5, ...air(-14) })],
    x: [
      ['hoop', [-0.9, 3.4, -1.4], { rx: Math.PI / 2 }],
      ['hoop', [-2, 0.4, -3], { rx: Math.PI / 2 }],
    ],
  },
  '7b0': {
    eye: [0.3, 1.2, 6],
    look: [0, 2.5, 0],
    fov: 36,
    roll: 0.12,
    a: [at([0, 0, 0], { ry: -0.2, play: 'victory' })],
    x: [
      ['hoop', [0, 0.15, 0], { rx: Math.PI / 2, s: 0.8 }],
      ['confetti', [0, 2.5, 0]],
    ],
  },
  '8a0': {
    eye: [0, 3.4, 9],
    look: [-0.2, 2.5, 0],
    fov: 38,
    roll: -0.05,
    a: [seat(-0.9, 0, -0.6, { em: null }), at([-0.9, 0, 0], { ry: -0.6 })],
  },
  '8a1': {
    eye: [-0.3, 1.3, 8.2],
    look: [0, 2.5, 0],
    fov: 40,
    roll: 0.1,
    a: [at([-2, 0.9, 1], { ry: 0.9, rz: -0.25, ...air(6) }), at([1, 0, -0.4], { ry: -0.5 })],
  },
  '8b0': {
    eye: [0.3, 2, 8],
    look: [0, 2.2, 0],
    fov: 42,
    roll: 0.14,
    a: [seat(-1.3, -0.8, 0.35), at([0.6, 0.8, 1.4], { ry: -0.4, rz: -0.7, ...air(-10) })],
    x: [['buggy', [-1.3, 0, -0.8], { ry: 0.35 }]],
  },
  // one up on a roof, one higher
  '9a0': {
    eye: [0.2, 1, 8],
    look: [0, 3.3, 0],
    fov: 44,
    roll: 0.06,
    a: [at([-1.6, 1.2, 0], { ry: 0.15, gun: 'sniper' }), at([1.8, 2.4, -1.5], { ry: -0.2, gun: 'sniper' })],
    x: [
      ['crate', [-1.6, 0, 0]],
      ['crate', [1.8, 0, -1.5]],
      ['crate', [1.8, 1.2, -1.5], { ry: 0.2 }],
    ],
  },
  '9a1': {
    eye: [0.9, 2.15, 5.2],
    look: [-0.1, 2.15, 0],
    fov: 32,
    roll: -0.08,
    a: [at([-0.3, 0, 0], { ry: 0.55, gun: 'sniper' })],
  },
  '9b0': {
    eye: [-0.2, 2.6, 7.5],
    look: [0, 1.6, -0.3],
    fov: 40,
    roll: -0.1,
    a: [at([-1.2, -0.1, 0.8], { ry: 0.4, move: 'ride' }), at([0.4, 0.7, -1.6], { rz: -1.4, play: 'sad' })],
    x: [['stars', [-1.2, 3.1, 0.8]]],
  },
  '10a0': {
    eye: [0, 1.4, 8],
    look: [0, 2.4, 0],
    fov: 40,
    roll: 0.08,
    a: [at([-1.3, 0, 0.6], { ry: 0.3, em: 'point' }), at([2, 0, -1.2])],
    x: [['statue', [2.9, 0.8, 1], { rz: 1.45, s: 0.75 }]],
  },
  // nose to nose
  '10a1': {
    eye: [0, 1.5, 7.5],
    look: [0, 2.5, 0],
    fov: 38,
    roll: -0.05,
    a: [at([-1.7, 0, 0.3], { ry: 1.1, em: 'flex' }), at([1.6, 0, 0], { ry: -1.1, em: 'point' })],
  },
  '10b0': {
    eye: [0.5, 3, 10.5],
    look: [0, 5, 0],
    fov: 42,
    roll: 0.12,
    a: [at([-0.4, 2, 0], { ry: 0.25, rz: 0.15, ...air(-9) }), at([-0.4, 3.4, -0.7], { s: 0.8 })],
  },
  '11a0': {
    eye: [-0.1, 2.2, 8],
    look: [0, 2.3, 0],
    fov: 34,
    roll: 0,
    a: [at([-1.4, 0, 0.3], { ry: 0.9, em: 'point' }), at([1.4, 0, 0], { ry: -0.15, s: 1.1 })],
  },
  '11a1': {
    eye: [0.4, 1.5, 6],
    look: [-0.1, 2.3, 0],
    fov: 36,
    roll: -0.14,
    a: [at([-0.8, 0, 1], { ry: 0.5, gun: 'bat' }), at([2, 0, -2.5], { rz: 0.12 })],
  },
  '11b0': {
    eye: [0, 3.2, 7.8],
    look: [0, 1.6, 0],
    fov: 40,
    roll: 0.07,
    a: [at([-1.9, 0, -1.4], { ry: 0.3, play: 'victory' }), at([1.1, -0.2, 1], { ry: -0.3, play: 'sad' })],
    x: [['sign', [0.3, -0.5, -2.4], { rz: -0.75 }]],
  },
  '12a0': {
    eye: [0.1, 2.2, 7],
    look: [0, 2.3, 0],
    fov: 36,
    roll: 0.04,
    a: [at([-1.2, 0, 0], { s: 1.1 }), at([1.3, 0, 0.5], { ry: -0.9, pitch: 0.1 })],
  },
  // they come running
<<<<<<< HEAD
  '12a1': {
    eye: [0, 0.8, 8.2],
    look: [0, 2.5, 0],
    fov: 42,
    roll: -0.1,
    a: [
      at([-2, 0, 0.9], { ry: 0.15, ...run_(7) }),
      at([0.4, 0, -0.6], { gun: 'shotgun', ...run_(6) }),
      at([2.5, 0, -1.2], { ry: -0.15, gun: 'rpg', ...run_(6) }),
    ],
  },
  '12b0': {
    eye: [0.2, 1.4, 7],
    look: [0, 2.3, 0],
    fov: 40,
    roll: 0.07,
    a: [at([-1.3, 0, -1.4], { s: 1.2 }), at([0.8, 0, 1], { ry: 0.15, gun: 'minigun' })],
  },
  '13a0': {
    eye: [0, 2, 8.5],
    look: [0, 2.4, 0],
    fov: 36,
    roll: -0.03,
    a: [at([-1.5, 0, 0.8], { ry: 0.35, em: 'laugh' }), at([1.5, 0, -0.5], { s: 1.3, ry: -0.2 })],
  },
  '13a1': {
    eye: [-0.6, 2.6, 7.5],
    look: [0.1, 2.2, 0],
    fov: 38,
    roll: -0.08,
    a: [at([-1.6, 0, 0.8], { ry: 1.15, gun: 'rpg' }), at([2.3, 0, -0.4], { ry: -0.8 })],
  },
=======
  '12a1': { skip: 12, eye: [0, .8, 8.2], look: [0, 2.5, 0], fov: 42, roll: -.1, a: [at([-2, 0, .9], { ry: .15, ...run_(7) }), at([.4, 0, -.6], { gun: 'shotgun', ...run_(6) }), at([2.5, 0, -1.2], { ry: -.15, gun: 'rpg', ...run_(6) })] },
  '12b0': { eye: [.2, 1.4, 7], look: [0, 2.3, 0], fov: 40, roll: .07, a: [at([-1.3, 0, -1.4], { s: 1.2 }), at([.8, 0, 1], { ry: .15, gun: 'minigun' })] },
  '13a0': { eye: [0, 2, 8.5], look: [0, 2.4, 0], fov: 36, roll: -.03, a: [at([-1.5, 0, .8], { ry: .35, em: 'laugh' }), at([1.5, 0, -.5], { s: 1.3, ry: -.2 })] },
  '13a1': { eye: [-.6, 2.6, 7.5], look: [.1, 2.2, 0], fov: 38, roll: -.08, a: [at([-1.6, 0, .8], { ry: 1.15, gun: 'rpg' }), at([2.3, 0, -.4], { ry: -.8 })] },
>>>>>>> claude/pics
  // the plans, out of the broken wall
  '13b0': {
    eye: [0.2, 2.6, 6.6],
    look: [0, 2.1, 0],
    fov: 36,
    roll: 0.08,
    a: [at([-0.9, 0, 0], { ry: 0.35, pitch: -0.5 }), at([0.95, 1.75, 1.1], { ry: -0.25, rz: -0.1 })],
    x: [
      ['rubble', [1.2, 0, -2]],
      ['wall', [-2.8, 0, -3], { ry: 0.25 }],
    ],
  },
  '14a0': {
    eye: [0, 0.7, 7.5],
    look: [0, 2.8, 0],
    fov: 44,
    roll: -0.1,
    a: [at([-0.9, 0, 0.6], { ry: 0.15, play: 'victory' }), at([2.1, 0, -1])],
  },
  '14a1': {
    eye: [0.6, 1.2, 6.8],
    look: [0, 2.8, 0],
    fov: 40,
    roll: 0.16,
    a: [at([-0.6, 0.7, 0], { ry: -0.4, rz: 0.1, gun: 'rpg', ...air(2) })],
  },
  // he runs for it, the jetpack right behind
  '14b0': {
    eye: [0.2, 1.8, 8.5],
    look: [0, 2.5, 0],
    fov: 42,
    roll: -0.13,
    a: [
      at([-1.2, 0, 1.8], { ry: -0.35, ...run_(8) }),
      at([2, 1.4, -3], { ry: -0.45, move: 'jet', v: [0, 4, 6], jet: true }),
    ],
  },
  '15a0': {
    eye: [0.1, 0.8, 9],
    look: [0, 3.3, 0],
    fov: 44,
    roll: 0.07,
    a: [at([-2.4, 0, 1]), at([1, 0, -0.5], { ry: -0.2, s: 1.8, em: 'flex' })],
  },
  '15a1': {
    eye: [0.2, 2.4, 7],
    look: [0, 2.5, 0],
    fov: 38,
    roll: -0.07,
    a: [at([-1.3, 0.55, 0], { ry: 0.35, move: 'ride' }), at([1.3, 0.55, -0.1], { ry: -0.35, move: 'ride' })],
    x: [
      ['crate', [-1.3, 0, -0.4]],
      ['crate', [1.3, 0, -0.5]],
      ['crate', [0, 0, 1.2], { s: 0.6, ry: 0.5 }],
      ['goldban', [0, 0.9, 1.2], { s: 0.8 }],
    ],
  },
  // past his back, down at the little one
<<<<<<< HEAD
  '15a2': {
    eye: [0.4, 3.4, 8],
    look: [-0.1, 2.2, 0],
    fov: 40,
    roll: 0.09,
    a: [at([-1, 0, -1], { ry: 0.45, em: 'point' }), at([1.7, 0, 2.8], { ry: 3.6, s: 1.3 })],
  },
  '15b0': {
    eye: [0, 2.2, 7.5],
    look: [0, 2, 0],
    fov: 38,
    roll: 0.05,
    a: [at([-1.2, -0.3, 0.4], { ry: 0.5, play: 'sad' }), at([1.6, 0, 0], { ry: -0.7 })],
    x: [['goldban', [0.2, 1, 1], { s: 1.1 }]],
  },
  '15b1': {
    eye: [0.1, 2.4, 6.8],
    look: [0, 2.3, 0],
    fov: 38,
    roll: -0.1,
    a: [
      at([-1.3, 0, 1.3], { ry: 0.75, em: 'point' }),
      at([1.7, -0.3, -0.6], { ry: -0.5, play: 'sad' }),
      at([0.3, 2.5, 1], { rz: 0.8 }),
    ],
  },
  '15b2': {
    eye: [0, 2.8, 10.5],
    look: [0, 2.2, 0],
    fov: 40,
    roll: -0.05,
    a: [
      at([-3, 0, -0.2], { ry: 0.3, em: 'floss' }),
      at([-1, 0, 0.4], { play: 'victory' }),
      at([1.1, 0, 0.9], { em: 'disco' }),
      at([3, 0, -0.2], { ry: -0.3, em: 'clap' }),
    ],
    x: [['confetti', [0, 3.2, 0], { s: 1.8 }]],
  },
  tile: { eye: [0.6, 2.2, 10.5], look: [0, 1.5, 0], fov: 30, roll: 0, a: [at([0, 0, 0], { ry: 0.25, em: 'flex' })] },
=======
  '15a2': { eye: [.4, 3.4, 8], look: [-.1, 2.2, 0], fov: 40, roll: .09, a: [at([-1, 0, -1], { ry: .45, em: 'point' }), at([1.7, 0, 2.8], { ry: 3.6, s: 1.3 })] },
  '15b0': { eye: [0, 2.2, 7.5], look: [0, 2, 0], fov: 38, roll: .05, a: [at([-1.2, -.3, .4], { ry: .5, play: 'sad' }), at([1.6, 0, 0], { ry: -.7 })],
    x: [['goldban', [.2, 1, 1], { s: 1.1 }]] },
  '15b1': { eye: [.1, 2.4, 6.8], look: [0, 2.3, 0], fov: 38, roll: -.1, a: [at([-1.3, 0, 1.3], { ry: .75, em: 'point' }), at([1.7, -.3, -.6], { ry: -.5, play: 'sad' }), at([.3, 2.5, 1], { rz: .8 })] },
  '15b2': { eye: [0, 2.8, 10.5], look: [0, 2.2, 0], fov: 40, roll: -.05, a: [at([-3, 0, -.2], { ry: .3, em: 'floss' }), at([-1, 0, .4], { play: 'victory' }), at([1.1, 0, .9], { em: 'disco' }), at([3, 0, -.2], { ry: -.3, em: 'clap' })],
    x: [['confetti', [0, 3.2, 0], { s: 1.8 }]] },
>>>>>>> claude/pics
};
// where the light is poor
const LIFT = { volcano: 1.9, lair: 1.6, ship: 1.7, moon: 1.35, temple: 1.15 };

run({ w: 960, h: 720, url: '?skip=audio' }, async (p) => {
  await p.evaluate(() => {
    G.save.data.set.quality = 'high';
    G.save.data.set.sky = 'day';
  });
  const maps = { lair: 'mansion', moon: 'space' };
<<<<<<< HEAD
  const list = await p.evaluate(async () =>
    (await import('/js/adventure/missions.js')).MISSIONS.flatMap((m, i) =>
      [
        ['a', m.intro],
        ['b', m.outro],
      ].flatMap(([s, l]) => l.map(([bg, who], k) => [`${i + 1}${s}${k}`, bg, who])),
    ),
  );
  list.push(['tile', 'city', ['*baron:grin']]);
  for (const bg of [...new Set(list.map((l) => l[1]))].filter((b) => !want.length || want.includes(b))) {
    await p.evaluate(async (map) => {
=======
  const list = await p.evaluate(async () => (await import('/js/adventure/missions.js')).MISSIONS.flatMap((m, i) => [['a', m.intro], ['b', m.outro]].flatMap(([s, l]) => l.map(([bg, who], k) => [`${i + 1}${s}${k}`, bg, who]))));
  for (const bg of [...new Set(list.map(l => l[1]))].filter(b => !want.length || want.includes(b))) {
    await p.evaluate(async map => {
>>>>>>> claude/pics
      if (G.mode != 'menu') G.leave();
      G.save.data.set.mode = 'match';
      G.save.data.set.kind = '';
      await G.maps.go('match', map);
      await new Promise((f) => setTimeout(f, 2500));
      G.rules.hit = () => {};
<<<<<<< HEAD
      for (const q of [...G.players.values()])
        if (q.id != G.me) {
          G.players.delete(q.id);
          G.local('gone', { id: q.id });
        }
=======
      // no parked car or helicopter in the way
      G.vehicles.clear(1e9);
      for (const q of [...G.players.values()]) if (q.id != G.me) { G.players.delete(q.id); G.local('gone', { id: q.id }); }
>>>>>>> claude/pics
      window.spots = null;
    }, maps[bg] || bg);
    for (const [id, , who] of list.filter((l) => l[1] == bg)) {
      if (!SHOTS[id]) {
        console.log('no shot for panel', id);
        continue;
      }
      const d = await p.evaluate(
        async ([who, bg, S, lift]) => {
          const T = await import('three'),
            A = await import('/js/adventure/models.js'),
            { slab } = await import('/js/extras/models.js'),
            W = G.world,
            deep = W.map.deep || 0;
          const wait = (ms) => new Promise((f) => setTimeout(f, ms)),
            P = { hero: 1, baron: 1, nut: 1, bolt: 1 };
          const guns = [...S.a, ...(S.x || []).map((x) => x[2] || {})].map((q) => q.gun).filter(Boolean);
          for (const k of ['banana', 'goldban', 'crate', 'star', 'buggyB', 'buggyW', ...guns]) {
            G.assets.want(k);
            for (let i = 0; !G.assets.has(k) && i < 300; i++) await wait(100);
          }

          // ---------- the things ----------
          const group = (...l) => {
            const g = new T.Group();
            g.add(...l);
            return g;
          };
          const B = (k, x, y, z, gold) => {
            const b = A.banana(gold);
            b.scale.setScalar(k);
            b.position.set(x, y, z);
            return b;
          };
          const ball = (r, c, x, y, z) => [new T.SphereGeometry(r, 20, 14).scale(1, 1.25, 1).translate(x, y, z), c],
            rope = (x, y, z) => [
              new T.CylinderGeometry(0.025, 0.025, Math.hypot(x, y))
                .translate(0, Math.hypot(x, y) / 2, 0)
                .rotateZ(-Math.atan2(x, y))
                .translate(0, 0, z),
              '#1c1230',
            ];
          const brick = (i) => ['#f5547f', '#ffb52e', '#e8457a'][i % 3],
            disc = (r, c, x, y, z) => [
              new T.CylinderGeometry(r, r, 0.03, 24).rotateX(Math.PI / 2).translate(x, y, z),
              c,
            ];
          const bits = (n, f) =>
            Array.from({ length: n }, (_, i) => f(i, (n) => (Math.sin(i * 91.7 + n * 47.3) * 43758.5) % 1));
          const THING = {
            banana: () => group(B(1.3, 0, 0, 0)),
            goldban: () => group(B(1, 0, 0, 0, true)),
            // bananas lying on their sides, heaped up
            pile: () => {
              const g = new T.Group();
              for (let l = 0, n = 5; n; n--, l++)
                for (let i = 0; i < n; i++)
                  for (let j = 0; j < (n > 2 ? 2 : 1); j++) {
                    const b = B(
                      0.9,
                      (i - (n - 1) / 2) * 0.68,
                      0.18 + l * 0.34,
                      j * 0.7 - (n > 2 ? 0.35 : 0),
                      n < 3 && !i,
                    );
                    b.rotation.order = 'YXZ';
                    b.rotation.set(n < 3 && !i ? 0 : Math.PI / 2, (((i * 7 + l * 3 + j) % 5) - 2) * 0.55, 0);
                    g.add(b);
                  }
              return g;
            },
            gold: () => {
              const g = A.plinth();
              g.add(B(1.3, 0, 1.45, 0, true));
              return g;
            },
            statue: () => A.statue(),
            crate: () => {
              const c = A.crate();
              c.position.y = 0.6;
              return group(c);
            },
            balloons: () =>
              A.sculpt([
                ball(0.62, '#ee2f78', -0.75, 4.6, 0),
                ball(0.62, '#4be1ff', 0.1, 5.2, -0.1),
                ball(0.62, '#ffcb1f', 0.85, 4.5, 0),
                rope(-0.75, 4, 0),
                rope(0.1, 4.5, 0),
                rope(0.85, 3.9, 0),
              ]),
            sign: () =>
              A.sculpt(
                [
                  [new T.CylinderGeometry(0.1, 0.1, 2.2).translate(0, 1.1, 0), '#8d7f99'],
                  [new T.CylinderGeometry(0.95, 0.95, 0.12, 28).rotateX(Math.PI / 2).translate(0, 2.7, 0), '#ee2f78'],
                  [
                    new T.CylinderGeometry(0.74, 0.74, 0.16, 28).rotateX(Math.PI / 2).translate(0, 2.7, 0.01),
                    '#fff6e6',
                  ],
                  [slab(0.85, 0.24, 0.1, 0.04).translate(0.02, 2.78, 0.1), '#3a2a55'],
                  [slab(0.24, 0.42, 0.1, 0.04).translate(-0.24, 2.55, 0.1), '#3a2a55'],
                  [slab(1.6, 0.17, 0.08, 0.04).rotateZ(-0.8).translate(0, 2.7, 0.2), '#ee2f78'],
                ],
                0.035,
              ),
            wall: () =>
              A.sculpt(
                [0, 1, 2, 3].flatMap((j) =>
                  [0, 1, 2].map((i) => [
                    slab(0.86, 0.62, 0.7, 0.1).translate((i - 1) * 0.9 + (j % 2 ? 0.2 : -0.2), 0.33 + j * 0.66, 0),
                    brick(i + j * 2),
                  ]),
                ),
                0.035,
              ),
            rubble: () =>
              A.sculpt(
                bits(11, (i, r) => [
                  slab(0.86, 0.5, 0.6, 0.1)
                    .rotateZ(r(1) * 1.2)
                    .rotateY(r(2) * 3)
                    .translate(r(3) * 2.4, 0.25 + (i % 3) * 0.22, r(4) * 1.4),
                  brick(i),
                ]),
                0.035,
              ),
            // the drawing of a base on the moon
            map: () =>
              A.sculpt(
                [
                  [slab(1.9, 1.35, 0.07, 0.03), '#2f6fd6'],
                  ...[-1, 1].map((i) => [
                    new T.CylinderGeometry(0.1, 0.1, 1.5, 14).translate(i * 0.98, 0, 0),
                    '#cfe6ff',
                  ]),
                  disc(0.45, '#fff6e6', -0.25, -0.05, 0.05),
                  disc(0.1, '#9fb8e8', -0.42, 0.08, 0.07),
                  disc(0.07, '#9fb8e8', -0.1, -0.24, 0.07),
                  disc(0.05, '#9fb8e8', -0.38, -0.26, 0.07),
                  disc(0.19, '#ff3d6e', 0.02, 0.36, 0.08),
                  [slab(0.44, 0.1, 0.05, 0.02).translate(0.02, 0.32, 0.11), '#fff6e6'],
                  ...[0, 1, 2, 3].map((i) => disc(0.04, '#ffcb1f', 0.22 + i * 0.17, 0.24 - i * i * 0.055, 0.06)),
                  [slab(0.3, 0.07, 0.03, 0.02).rotateZ(0.78).translate(0.66, -0.38, 0.06), '#ff3d6e'],
                  [slab(0.3, 0.07, 0.03, 0.02).rotateZ(-0.78).translate(0.66, -0.38, 0.06), '#ff3d6e'],
                ],
                0.025,
              ),
            buggy: () => {
              const body = group(G.assets.mesh('buggyB'));
              body.scale.setScalar(1.25);
              [
                [1.18, 0.68, -1.2],
                [-1.18, 0.68, -1.2],
                [1.18, 0.62, 1.35],
                [-1.18, 0.62, 1.35],
              ].forEach(([x, y, z], i) => {
                const w = G.assets.mesh('buggyW'),
                  hub = group(w);
                hub.position.set(x, y, z);
                hub.scale.setScalar(i > 1 ? 0.91 : 1);
                if (x < 0) w.scale.x = -1;
                body.add(hub);
              });
              return group(body);
            },
            hoop: () => A.hoop(2.2),
            stars: () => {
              const g = new T.Group();
              for (let i = 0; i < 4; i++) {
                const s = G.assets.mesh('star');
                s.scale.setScalar(2.4);
                s.position.set(Math.cos(i * 1.57 + 0.4) * 0.8, Math.sin(i * 2) * 0.14, Math.sin(i * 1.57 + 0.4) * 0.5);
                s.rotation.z = i;
                g.add(s);
              }
              return g;
            },
            confetti: () =>
              A.sculpt(
                bits(34, (i, r) => [
                  new T.BoxGeometry(0.16, 0.09, 0.03)
                    .rotateZ(r(1) * 6)
                    .rotateY(r(2) * 3)
                    .translate(r(3) * 2.6, r(4) * 1.8, r(5)),
                  ['#ee2f78', '#4be1ff', '#ffcb1f', '#7cf08a'][i % 4],
                ]),
                0.012,
              ),
          };
          const flame = () =>
            A.sculpt(
              [-0.42, 0.42].flatMap((x) => [
                [new T.ConeGeometry(0.23, 0.95, 12).rotateX(Math.PI).translate(x, 0.2, -0.66), '#ff6a1e'],
                [new T.ConeGeometry(0.13, 0.6, 10).rotateX(Math.PI).translate(x, 0.3, -0.55), '#ffe35a'],
              ]),
              0.02,
            );

          // ---------- put everybody on the stage ----------
          const stage = new T.Group(),
            folk = [],
            seen = [];
          const add = (name, q = {}) => {
            const o = P[name] ? A.monke(name) : THING[name]?.();
            if (!o) return;
            o.position.fromArray(q.p || [0, 0, 0]);
            o.rotation.order = 'YXZ';
            o.rotation.set(q.rx || 0, q.ry || 0, q.rz || 0);
            o.scale.setScalar((q.s || 1) * (name == 'baron' ? 1.2 : 1));
            stage.add(o);
            if (q.jet) o.add(flame());
            if (P[name]) {
              folk.push([o.userData, q]);
              seen.push([o, [2.35, 1.4]]);
            }
            return o;
          };
          who.forEach((w, i) => add(w.replace('*', '').split(':')[0], S.a[i]));
          for (const [name, place, how] of S.x || []) add(name, { ...how, p: place });

          // ---------- where on the map: flat and open in front, something to look at behind ----------
          const roofed = /lair|mall/.test(bg);
          if (!window.spots) {
            const sun = W.env.sun.position.clone().sub(W.env.sun.target.position).setY(0).normalize(),
              all = [];
            for (let x = -W.bounds.x + 9; x < W.bounds.x - 9; x += 3)
              for (let z = -W.bounds.z + 9; z < W.bounds.z - 9; z += 3) {
                const y = W.ground(x, z, deep ? 14 : 4);
                // nobody tells his story under water
                if (!isFinite(y) || y < (deep ? deep + 0.4 : -1)) continue;
                const open = ['none', 'bound'].includes(W.ray(G.V(x, y + 1, z), G.V(0, 1, 0), 60)?.kind ?? 'none');
                for (let a = 0; a < 6.2; a += 0.785) {
                  let n = open || roofed ? 0 : -60;
                  // no fountain, pillar or lamp post on the stage or before the camera
                  for (const q of W.map.posts || []) {
                    if (q.h < y + 0.5 || q.y > y + 4) continue;
                    const f = Math.max(-3, Math.min(9, (q.x - x) * Math.sin(a) + (q.z - z) * Math.cos(a)));
                    if (Math.hypot(q.x - x - f * Math.sin(a), q.z - z - f * Math.cos(a)) < q.r + 3) n -= 40;
                  }
                  for (let u = -4.5; u <= 4.5; u += 1.5)
                    for (let w = -2; w <= 9; w += 1.5) {
                      const X = x + u * Math.cos(a) + w * Math.sin(a),
                        Z = z - u * Math.sin(a) + w * Math.cos(a),
                        g = W.ground(X, Z, y + 5);
                      if (Math.abs(g - y) < 0.35) n++;
                      else n -= 4;
                    }
                  for (let u = -12; u <= 12; u += 3) {
                    const h = W.ray(
                      G.V(x + u * Math.cos(a), y + 4, z - u * Math.sin(a)),
                      G.V(-Math.sin(a), 0.05, -Math.cos(a)),
                      60,
                    );
                    if (h?.kind == 'block' && h.t > 7) n += 2.5 - h.t / 30;
                  }
                  // the sun on their faces, not behind their heads
                  n += 5 * (sun.x * Math.sin(a) + sun.z * Math.cos(a));
                  all.push({ n, x, y, z, a });
                }
              }
            window.spots = all.sort((a, b) => b.n - a.n);
          }
          // the best of them from which nothing of the map is between the camera and anybody
          const things = [];
          G.scene.traverseVisible((o) => {
            if (o.isMesh && !o.isSkinnedMesh && o.frustumCulled && ![o.material].flat()[0].transparent) things.push(o);
          });
          G.scene.add(stage);
          const ray = new T.Raycaster(),
            eye = G.V(),
            to = G.V();
          const stand = (q) => {
            stage.position.set(q.x, q.y, q.z);
            stage.rotation.y = q.a;
            stage.updateMatrixWorld(true);
          };
          let best = null,
            fewest = 1e9;
          for (const q of window.spots.slice(0, 60)) {
            stand(q);
            stage.localToWorld(eye.fromArray(S.eye));
            let bad = W.solid(eye.x, eye.y, eye.z) ? 20 : 0;
            for (const [o, heights] of seen)
              for (const h of heights) {
                o.localToWorld(to.set(0, h, 0)).sub(eye);
                const l = to.length();
                ray.set(eye, to.normalize());
                ray.far = l - 1;
                if (ray.intersectObjects(things, false).length) bad++;
              }
            if (bad < fewest) {
              fewest = bad;
              best = q;
            }
            if (!bad) break;
          }
          stand(best || { x: 0, y: 0, z: 0, a: 0 });
          await wait(1800);

          // ---------- poses ----------
          for (const [u, q] of folk) {
            if (q.gun) {
              const g = G.assets.gun(q.gun, 0, G.scene);
              g.animate?.(0);
              u.anim.hold.add(g);
            }
            const s = {
              move: q.move || 'ground',
              v: G.V(...(q.v || [0, 0, 0])),
              play: q.play || null,
              gun: q.gun || null,
              pitch: q.pitch || 0,
            };
            for (let i = 0; i < 30; i++) u.act(1 / 30, s);
            if (q.em) {
              u.anim.emote(q.em);
              for (let i = 0; i < 16; i++) u.act(1 / 30, s);
            }
          }
<<<<<<< HEAD
=======
          window.spots = all.sort((a, b) => b.n - a.n);
        }
        // the best of them from which nothing of the map is between the camera and anybody
        const things = [];
        G.scene.traverseVisible(o => { if (o.isMesh && !o.isSkinnedMesh && (o.frustumCulled || o.isInstancedMesh) && ![o.material].flat()[0].transparent) things.push(o); });
        G.scene.add(stage);
        const ray = new T.Raycaster(), eye = G.V(), to = G.V();
        const stand = q => { stage.position.set(q.x, q.y, q.z); stage.rotation.y = q.a; stage.updateMatrixWorld(true); };
        let best = null, fewest = 1e9;
        for (const q of window.spots.slice(S.skip || 0, 200)) {
          stand(q);
          stage.localToWorld(eye.fromArray(S.eye));
          let bad = W.solid(eye.x, eye.y, eye.z) ? 20 : 0;
          for (const [o, heights] of seen) for (const h of heights) {
            o.localToWorld(to.set(0, h, 0)).sub(eye);
            const l = to.length();
            ray.set(eye, to.normalize()); ray.far = l - 1;
            if (ray.intersectObjects(things, false).length) bad++;
          }
          if (bad < fewest) { fewest = bad; best = q; }
          if (!bad) break;
        }
        stand(best || { x: 0, y: 0, z: 0, a: 0 });
        await wait(1800);
>>>>>>> claude/pics

          // ---------- the picture ----------
          const cam = G.cam.clone();
          cam.fov = S.fov;
          cam.near = 0.1;
          cam.updateProjectionMatrix();
          const me = G.self(),
            env = W.env;
          return new Promise((done) => {
            let n = 0;
            const f = () => {
              // I wait high up behind the camera: sunk under the floor the view would count as under water and turn all blue
              for (const q of G.players.values()) stage.localToWorld(q.p.set(0, 40, S.eye[2] + 12));
              me.v.set(0, 0, 0);
              G.ui.cam = 0;
              if (n++ < 30) return requestAnimationFrame(f);
              for (const o of G.scene.children) if (o.renderOrder == 12) o.visible = false;
              stage.localToWorld(cam.position.fromArray(S.eye));
              cam.lookAt(stage.localToWorld(to.fromArray(S.look)));
              cam.rotateZ(S.roll);
              cam.updateMatrixWorld();
              const was = env.hemi.intensity;
              env.hemi.intensity = was * lift;
              // twice: the first one picks how fine each mesh is drawn for this camera
              G.gl.render(G.scene, cam);
              G.gl.render(G.scene, cam);
              const png = G.gl.domElement.toDataURL('image/webp', 0.82);
              env.hemi.intensity = was;
              G.scene.remove(stage);
              done(png);
            };
            f();
          });
        },
        [who, bg, SHOTS[id], LIFT[bg] || 1],
      );
      fs.writeFileSync(`${out}/${id}.webp`, Buffer.from(d.split(',')[1], 'base64'));
    }
  }
});
