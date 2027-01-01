// The city on its little island: where it all began, and the picture behind the menu.
import * as THREE from 'three';
import { G, V } from '../core.js';
import { Plan, Batch, building, planter, crateStack, container, palm, umbrella, pad, land, stripe, newMap, fix, spot, blockAt, mats, INK, YEL, CREAM, PINK, CYAN, WAIT } from '../world/build.js';

export { duel } from '../world/duel.js';
export function match() {
  const m = newMap('city', 44, 44, WAIT), P = [];
  const bank = building('bank', -5, -5, 10, 10, 25, '#ffb52e', '#3b2b66', { open: [['s', 3, 4], ['e', 3, 4], ['w', 3, 4], ['e', 4, 2, 1], ['w', 4, 2, 1], ['w', 4, 2, 2], ['e', 4, 2, 3], ['w', 4, 2, 4], ['e', 4, 2, 4]] });
  bank.fill(-3, 25, 0, 1, 2, 1, '#8d93a8');
  const arcade = building('arcade', -34, -34, 13, 10, 15, '#f5547f', CYAN, { open: [['s', 5, 3], ['e', 4, 3], ['w', 4, 2], ['w', 4, 2, 1], ['e', 4, 2, 1], ['w', 4, 2, 2]] });
  for (const i of [0, 2, 4, 7]) for (const k of [3, 5]) { arcade.fill(-32 + i, 0, -34 + k, 1, 1, 1, '#7c3df0'); arcade.set(-32 + i, 1, -34 + k, CYAN, { glass: 1 }); }
  // a monkey made of pixels on the roof
  ['00111111100', '01111111110', '11100100111', '11100100111', '01111111110', '00110001100', '00111111100', '00011111000'].forEach((r, j) => {
    for (let i = 0; i < 11; i++) if (r[i] == '1') arcade.set(-33 + i, 16 + 7 - j, -33, j % 2 ? '#35e07a' : '#4cf08c');
  });
  arcade.fill(-32, 15, -33, 1, 2, 1, '#8d93a8'); arcade.fill(-24, 15, -33, 1, 2, 1, '#8d93a8'); arcade.fill(-30, 15, -33, 1, 1, 1, '#8d93a8'); arcade.fill(-29, 15, -33, 5, 1, 1, '#8d93a8');
  for (let k = -30; k < -27; k++) arcade.del(-22, 15, k);
  const hotel = building('hotel', 20, -34, 13, 13, 20, '#ffe9c9', '#2f9fd0', { open: [['s', 5, 3], ['w', 5, 3], ['e', 5, 3, 1], ['w', 5, 2, 1], ['e', 5, 2, 2], ['s', 1, 0, 2], ['w', 4, 3, 3], ['e', 5, 3, 3]] });
  hotel.fill(24, 19, -30, 5, 1, 5, '#37d3f5', { glass: 1 });
  for (const [i, k] of [[23, -31], [29, -31], [23, -25], [29, -25]]) hotel.set(i, 20, k, PINK);
  const garage = building('garage', -34, 20, 13, 10, 10, '#ff7f3d', '#3b2b66', { flip: 1, open: [['n', 4, 5], ['e', 3, 4], ['w', 4, 2], ['e', 4, 2, 1], ['w', 4, 2, 1]] });
  for (let i = 0; i < 5; i++) for (const q of [0, 4]) garage.set(-30 + q, 9, 23 + Math.min(i, 3), CREAM);
  const site = building('site', 21, 21, 10, 10, 20, '#23a99b', CYAN, { frame: 1, floor: '#d9a866', band: '#23a99b', open: [['n', 1, 8], ['s', 1, 8], ['w', 1, 8], ['e', 1, 8]] });
  for (const [x, z] of [[27, 24], [28, 24], [28, 25], [27, 25], [29, 25]]) site.del(x, 19, z);
  for (let i = 22; i < 30; i++) { if (i % 4) site.del(i, 20, 21); if (i % 3) site.del(i, 20, 30); site.del(21, 20, i); }
  const arch = building('arch', -34, -5, 10, 10, 15, '#8c5cf0', '#ffe27a', { open: [['w', 3, 5], ['e', 3, 5], ['e', 4, 2, 1], ['w', 4, 2, 1], ['e', 4, 2, 2], ['w', 4, 2, 2]] });
  const diner = building('diner', 27, -14, 10, 9, 5, '#35b7d8', '#fff3b0', { open: [['w', 3, 3], ['s', 6, 3], ['n', 4, 2]] });
  for (let k = 0; k < 6; k++) diner.set(34, 0, -12 + k, k % 2 ? PINK : CREAM);
  for (const [x, z] of [[29, -11], [29, -8]]) { diner.set(x, 0, z, CREAM); diner.set(x + 2, 0, z, CREAM); }
  const bridge = new Plan('bridge');
  bridge.fill(-21, 14, -30, 41, 1, 3, i => i % 2 ? '#a86d46' : '#c08050');
  for (const x of [-10, 9]) bridge.fill(x, 0, -29, 1, 14, 1, (i, j) => j % 3 ? '#8d5a3a' : YEL);

  // the ring between the bank and the corners: things to climb on and hide behind, never a long walk
  const tank = new Plan('tower');
  for (const [x, z] of [[-18, -18], [-14, -18], [-18, -14], [-14, -14]]) tank.fill(x, 0, z, 1, 9, 1, (i, j) => j % 4 ? '#8d93a8' : '#6d7390');
  tank.fill(-18, 4, -18, 5, 1, 5, (i, j, k) => i % 4 && k % 4 ? null : '#6d7390');
  tank.fill(-19, 9, -19, 7, 1, 7, '#8d5a3a');
  tank.fill(-18, 10, -18, 5, 4, 5, (i, j, k) => i % 4 == 0 && k % 4 == 0 ? null : j == 2 ? CREAM : j == 3 ? '#d9304f' : '#f5547f');
  tank.fill(-17, 14, -17, 3, 1, 3, '#d9304f');
  const board = new Plan('board');
  for (const x of [13, 18, 23]) board.fill(x, 0, 14, 1, 4, 1, '#8d93a8');
  board.fill(12, 4, 14, 13, 6, 1, (i, j) => i == 0 || i == 12 || j == 0 || j == 5 ? CREAM : ['#7c3df0', '#8c50f4'][(i + j) % 2]);
  board.fill(12, 4, 15, 13, 1, 1, '#8d5a3a');
  const yard = new Plan('yard');
  const can = (x, y, z, c, d, long) => yard.fill(x, y, z, long ? 6 : 3, 3, long ? 3 : 6, (i, j, k) => (long ? i : k) % 2 ? c : d);
  can(12, 0, -19, '#2f6df6', '#4a82f8'); can(16, 0, -19, '#ff8a1e', '#ffa047'); can(12, 3, -18, '#35c46a', '#52d883', 1);
  const kiosk = new Plan('kiosk');
  kiosk.fill(-18, 0, 13, 5, 1, 4, CREAM); for (const x of [-18, -14]) for (const z of [13, 16]) kiosk.fill(x, 1, z, 1, 3, 1, '#d9a866');
  kiosk.fill(-18, 1, 16, 5, 3, 1, '#ffb52e'); kiosk.fill(-16, 1, 13, 1, 1, 3, '#ffb52e'); kiosk.fill(-19, 4, 12, 7, 1, 6, i => i % 2 ? '#ee2f78' : CREAM);

  const street = new Plan('street');
  street.ramp(20, -2, 4, 4, 'w', 2, i => stripe(i)); street.ramp(-2, -24, 4, 4, 's', 2, i => stripe(i)); street.ramp(-20, -2, 4, 4, 'e', 2, i => stripe(i));
  for (const [x, z, w, d] of [[6, 12, 3, 1], [-9, -13, 3, 1], [6, -13, 3, 1], [12, 6, 1, 3], [12, -9, 1, 3], [-13, 7, 1, 3], [-13, -10, 1, 3], [-41, -29, 1, 4], [41, 17, 1, 4], [-41, 3, 1, 4], [17, 37, 4, 1]]) planter(street, x, z, w, d);
  for (const [x, z] of [[9, -35], [-14, 34], [37, -19], [-40, -15], [13, 31], [32, 36], [-10, -39], [-25, 12], [38, 1], [-41, 33], [30, -43]]) crateStack(street, x, z);
  container(street, 37, -29, '#2f6df6', '#4a82f8'); container(street, -41, 10, '#ff8a1e', '#ffa047'); container(street, 7, 36, '#7c3df0', '#9160f5'); container(street, -22, -41, '#23a99b', '#3fc0b2');
  for (let i = 0; i < 4; i++) { street.set(8 + i, 0, 20, stripe(i)); street.set(33 + i, 0, 27, stripe(i)); street.set(35, 0, 5 + i, stripe(i)); street.set(-26 + i, 0, -18, stripe(i)); }
  // low walls on the beach
  for (const [x, z, w, d] of [[-30, 38, 6, 1], [25, -40, 6, 1], [-39, -40, 1, 5], [39, 33, 1, 5]]) street.fill(x, 0, z, w, 2, d, (i, j) => j ? CREAM : '#e0a86a');
  // the bus
  street.fill(-11, 0, 17, 3, 3, 8, (i, j, k) => j == 2 ? CREAM : PINK);
  for (let k = 0; k < 8; k++) for (let i = 0; i < 3; i++) if ((i != 1 || k == 0 || k == 7) && (k % 7 == 0 || k % 2)) street.set(-11 + i, 1, 17 + k, '#3b2b66', { glass: 1 });
  P.push(bank, arcade, hotel, garage, site, arch, diner, bridge, tank, board, yard, kiosk, street);

  // crane, standing on its own feet so it survives everything
  const MX = 33, MZ = 9, JY = 32;
  fix(m, MX, 0, MZ, 2, JY, 2); fix(m, -4, JY, MZ, 44, 1, 1);
  const FZ = 30;
  fix(m, -3, 0, FZ - 3, 6, 1, 6); fix(m, -4, 0, FZ - 2, 8, 1, 4); fix(m, -2, 0, FZ - 4, 4, 1, 8); fix(m, -1, 1, FZ - 1, 2, 3, 2);
  m.plans = P;

  const b = new Batch(), g = new Batch();
  land(g, 49, 49);
  const flat = (c, w, d, x, z, y) => g.box(c, w, .04, d, x, y - .02, z, 0);
  const road = '#4d4463';
  flat(road, 86, 7, -4.3, 0, .03); flat(road, 7, 94, 0, 0, .035);
  for (const [x, z, w, d] of [[-27.5, -29, 17, 14], [26.5, -27.5, 17, 17], [-27.5, 25, 17, 14], [26, 26, 14, 14], [32, -9.5, 14, 13]]) flat('#f8e8d2', w, d, x, z, .045);
  flat('#e6c7a4', 5, 92, 41, 0, .04);
  for (let i = -11; i < 12; i++) { if (Math.abs(i) < 4) continue; if (i < 10) flat(CREAM, 1.9, .32, i * 4, 0, .05); if (i < 5 || i > 9) flat(CREAM, .32, 1.9, 0, i * 4, .05); }
  for (let i = 0; i < 6; i++) { flat(CREAM, .65, 2.4, -2.9 + i * 1.16, 14.6, .055); flat(CREAM, .65, 2.4, -2.9 + i * 1.16, -14.6, .055); flat(CREAM, 2.4, .65, 14.6, -2.9 + i * 1.16, .055); flat(CREAM, 2.4, .65, -14.6, -2.9 + i * 1.16, .055); }
  g.cyl('#e9cfae', 12.5, 12.5, .04, 0, .045, 0, 0, 56); g.cyl(CREAM, 12, 12, .04, 0, .06, 0, 0, 56); g.cyl('#ffe7b8', 9.4, 9.4, .04, 0, .075, 0, 0, 56);
  g.cyl('#e9cfae', 8.5, 8.5, .04, 0, .05, FZ, 0, 48); g.cyl(CREAM, 8, 8, .04, 0, .065, FZ, 0, 48);

  for (const [x, z, h, l] of [[-40, -21, 6.5, 1], [-41, 28, 7, 2], [-15, -40, 6, 3], [14, -41, 7, 5], [41, -35, 6, 4], [42, -3, 6.5, 2], [42, 12, 7.2, 1], [41, 27, 6, 3], [36, 40, 7, 0], [4, 41, 6, 4], [-24, 37, 6.6, 5], [-9.5, 9, 6, 2], [9.5, -9, 6.5, 0], [19, -11, 5.6, 3], [-37.5, -8, 5.8, 4], [-6, 37, 5.5, 1], [-22, -9, 6.3, 2], [20, 12, 6.2, 5], [-20, 20, 5.7, 3], [-38, 42, 6.8, 1]]) palm(b, m, x, z, h, l);
  for (const [x, z, c] of [[39, -12, PINK], [38.5, 9.6, '#2f6df6'], [37, 31, '#ff8a1e'], [-41, 20, '#35c46a']]) umbrella(b, m, x, z, c);
  for (const [x, z] of [[9, 9], [-9, -9], [23.5, -7], [-37.5, 24], [-37.5, -36], [17, 33], [36, 21]]) pad(b, m, x, 0, z);
  pad(b, m, -16, 0, 27.5, 30); pad(b, m, 14, 0, -25, 30);
  // fountain
  b.cyl('#fff0d8', 3.9, 4.1, 1, 0, .5, FZ, .07, 28); b.cyl('#4be1ff', 3.5, 3.5, .04, 0, 1.01, FZ, 0, 28);
  b.cyl('#fff0d8', .6, .9, 2.2, 0, 2, FZ, .06, 14); b.cyl('#fff0d8', 1.7, .7, .6, 0, 3, FZ, .06, 20); b.cyl('#7deaff', 1.5, 1.5, .05, 0, 3.3, FZ, 0, 20);
  b.add(new THREE.SphereGeometry(.55, 12, 8), YEL, b.at(0, 3.9, FZ), .05);
  // crane
  for (let y = 0; y < JY; y += 2) b.box(stripe(y / 2), 1.5, 2, 1.5, MX + 1, y + 1, MZ + 1, .06);
  for (let x = 0; x < 22; x++) b.box(stripe(x), 2, .9, .9, -3 + x * 2, JY + .5, MZ + .5, .05);
  b.box(PINK, 3, 2.2, 2.2, 38.4, JY - .5, MZ + .5, .07); b.box(CYAN, 1.9, 2, 1.9, MX + 1, JY - 1.4, MZ + 1, .07);
  b.cyl('#7b7390', 2.2, 2.5, .5, MX + 1, .25, MZ + 1, .05, 8);
  // helipad lights and lamp posts
  for (const [x, z] of [[-5, 14], [14, 4.6], [-15, 5.4], [5, -16], [25, 5], [-24, -7.5], [5, 23], [-5.5, -34]]) { b.cyl(INK, .09, .12, 4.4, x, 2.2, z, 0, 7); b.add(new THREE.SphereGeometry(.34, 10, 8), '#fff3b0', b.at(x, 4.6, z), .05); m.posts.push({ x, z, r: .12, h: 4.4 }); }
  m.root.add(g.mesh(mats.ground), b.mesh(mats.decor, true));
  const wb = new Batch(); wb.cyl(INK, .07, .07, 9, 0, -4.5, 0, 0, 6).add(new THREE.SphereGeometry(1.7, 18, 14), '#3a2f5c', wb.at(0, -10.4, 0), .07);
  m.ball = wb.mesh(mats.decor); m.ball.position.set(3.5, JY, MZ + .5); m.root.add(m.ball);

  m.labels.push({ t: 'BANK', x: 0, y: 4.5, z: 5.04, w: 5 }, { t: 'ARCADE', c: PINK, x: -27.5, y: 4.5, z: -23.96, w: 6.4 }, { t: 'HOTEL', c: '#7deaff', x: 26.5, y: 4.5, z: -20.96, w: 6 },
    { t: 'GARAGE', c: '#ff9a3c', x: -27.5, y: 4.5, z: 19.96, w: 7, ry: Math.PI }, { t: 'BANK', x: 5.04, y: 4.5, z: 0, w: 5, ry: Math.PI / 2 }, { t: 'BANK', x: -5.04, y: 4.5, z: 0, w: 5, ry: -Math.PI / 2 },
    { t: 'DINER', c: '#ffe27a', x: 26.96, y: 4.5, z: -9.5, w: 5, ry: -Math.PI / 2 }, { t: 'BANANAS', x: 18.5, y: 7, z: 13.96, w: 10, ry: Math.PI }, { t: 'BANANAS', x: 18.5, y: 7, z: 15.04, w: 10 });
  m.after = banana;
  m.spawns = [[-35.5, -41], [-5, -41], [12, -41], [41, -41], [41, -16], [40, 5.5], [34, 41], [6, 33.5], [-18, 41], [-41, 39], [-42, 18], [-41, -2], [-41, -10], [41, 39]].map(p => spot(p[0], 0, p[1]));
  m.crates = [[3, 25, .5], [30.5, 20, -27.5], [-20, 0, -23], [-27, 15, 1], [-26.5, 5, 25], [25, 20, 27], [0, 15, -28.5], [41, 0, 9], [0, 0, 37], [14, 0, 11], [32, 5, -10]].map(p => V(...p));
  m.spots = { buggy: spot(-27.5, 0, 24, 0), buggy2: spot(33, 0, -2.2, Math.PI / 2), tank: spot(20, 0, -38.5, Math.PI), chopper: spot(-26.5, 10, 25, -Math.PI / 2), banana: V(0, 0, 0),
    power: [[18.5, 33, 9.5], [-15.5, 15, -15.5], [0, 15, -28.5], [-27.5, 15, -26], [24, 20, 28], [13.5, 6, -16.5], [18.5, 10, 14.5], [-15.5, 5, 15], [-9.5, 3, 21], [0, 1, 26.5], [-41, 0, 24], [42, 0, -23], [-38, 0, -31], [32, 0, 33]].map(p => V(...p)) };
  return m;
}
// the big banana on the roof of the bank
function banana(m) {
  if (!G.assets?.geo?.banana) return;
  const o = G.assets.mesh('banana'), s = new THREE.Box3().setFromBufferAttribute(G.assets.geo.banana.attributes.position), z = s.getSize(V());
  o.scale.setScalar(6.5 / Math.max(z.x, z.y, z.z)); const c = s.getCenter(V());
  const q = new THREE.Group(); o.position.copy(c).multiplyScalar(-o.scale.x); q.add(o); q.position.set(-2.5, 28.6, .5);
  o.castShadow = true; m.root.add(q); m.signs.push({ hold: [blockAt(m, -2.5, 26.5, .5)], on: true, want: true, obj: q });
}
