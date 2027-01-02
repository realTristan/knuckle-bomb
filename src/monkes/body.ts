// The record of one monke and its body: built on first sight, rebuilt when the character or outfit changes, the gun in
// its hands swapped when the weapon or skin changes. Called by draw.ts, events.ts, remote.ts through get().
// Careful: a fur outfit is a shader of its own and is shown as street clothes until it is built (furry, fitOf), and a
// weapon that is still loading is a stand in (gun.toy) that has to be swapped when it arrives.
import * as THREE from 'three';
import { V, FITS, CHARS, clamp, skinOf } from '../core.ts';
import { makeAnim } from '../anim.ts';
import * as Ends from '../skins/ends.ts';
import { G, camP, NEAR, CLEAR, M } from './common.ts';
import { downed } from '../status/traits.ts';
import { tags } from './tags.ts';
import { holdOf } from '../anim/holds.ts';
import { endShow, hatBack } from './events.ts';

// a fur takes a moment to build for the graphics card. Until then it is street clothes
const furry = (b) => fadeable(b.mat, b.mat.userData.u);
const box = new THREE.Box3(),
  dim = new THREE.Vector3();
const charOf = (p) => clamp(p.look.char | 0, 0, CHARS.length - 1),
  fitOf = (p) => {
    const f = clamp(p.look.fit | 0, 0, FITS.length - 1);
    return G.assets.furred(f, G.scene, furry) ? f : 0;
  };
// ---------- one monke ----------
function build(m, p) {
  m.char = charOf(p);
  m.fit = fitOf(p);
  const body = (m.body = G.assets.body(m.char, m.fit));
  m.g.add(body);
  m.anim = makeAnim(body);
  m.hat = body.hat || null;
  m.inks = [];
  body.traverse((o: THREE.SkinnedMesh<THREE.BufferGeometry, THREE.Material>) => {
    if (!o.isMesh) {
      return;
    }
    if (o.isSkinnedMesh) {
      o.boundingSphere = new THREE.Sphere(V(0, 1.6, 0), 2.8);
    }
    o.castShadow = false; // the world draws a round shadow under everybody
    if (o.material.side === THREE.BackSide) {
      m.inks.push(o);
    }
  });
  m.u = body.mat.userData.u;
  fadeable(body.mat, m.u);
  if (m.hat) {
    m.hatHome = { up: m.hat.parent, p: m.hat.position.clone(), q: m.hat.quaternion.clone(), s: m.hat.scale.clone() };
  }
  m.gunKey = '';
  m.lod = -1;
}
// Bodies thin out in a dot pattern when the camera gets into them. 0 is gone
const DOTS = `float near_(vec2 p){vec2 q=mod(floor(p),4.),r=floor(q*.5);q=mod(q,2.);
  return (4.*mod(q.x*2.+q.y*3.,4.)+mod(r.x*2.+r.y*3.,4.)+.5)/16.;}\n`;
// They can also be bent, painted and cut for the shows in skins/ends.js
export function fadeable(mat, u, key = 'monke') {
  const old = mat.onBeforeCompile;
  u.uA = { value: 1 };
  Ends.uniforms(u);
  mat.onBeforeCompile = (s) => {
    old(s);
    Ends.shade(s);
    s.fragmentShader =
      'uniform float uA;\n' +
      DOTS +
      s.fragmentShader.replace('void main() {', 'void main() {\nif(uA<.99&&near_(gl_FragCoord.xy)>=uA)discard;');
  };
  mat.customProgramCacheKey = () => key;
}
// how much of a body to draw, from the distance between the camera and its middle line
export function closeness(m, sc) {
  const y = clamp(camP.y, m.vis.y + 0.5 * sc, m.vis.y + 2.5 * sc);
  const d = Math.hypot(camP.x - m.vis.x, camP.y - y, camP.z - m.vis.z) - (sc - 1) * 0.9;
  const k = clamp((d - NEAR) / (CLEAR - NEAR), 0, 1),
    me = G.self();
  // lying on the ground, whoever lifts me would fill the whole screen: see through him, but see him
  return me && me.id !== m.id && d < 3 && downed(me) ? Math.min(k, 0.45) : k;
}
function strip(m) {
  if (!m.body) {
    return;
  }
  endShow(m);
  hatBack(m);
  m.g.remove(m.body);
  m.body.dispose();
  m.body = null;
}
function gun(m, p) {
  // a stand in makes way when the real one has arrived
  if (m.gunW == p.w && m.gunS == skinOf(p.look, p.w) && m.gunKey && !(m.gun?.toy && G.assets.has(p.w))) {
    return;
  }
  m.gunW = p.w;
  m.gunS = skinOf(p.look, p.w);
  m.gunKey = 'x';
  m.anim.hold.clear();
  m.anim.hold2.clear();
  m.gun = null;
  if (!p.w) {
    return;
  }
  const o = (m.gun = G.assets.gun(p.w, m.gunS));
  o.traverse((q: THREE.Mesh<THREE.BufferGeometry, THREE.Material>) => {
    if (q.isMesh) {
      q.castShadow = false;
    }
  });
  m.gunInk = [];
  m.gear = [];
  for (const c of o.children) {
    if (c === o.second || c === o.body || c === o.spin || o.moving.includes(c)) {
      c.traverse((q: THREE.Mesh<THREE.BufferGeometry, THREE.Material>) => {
        if (q.isMesh && q.material.side === THREE.BackSide) {
          m.gunInk.push(q);
        }
      });
    } else {
      m.gear.push(c);
    }
  }
  m.anim.hold.add(o);
  // a small thing to throw vanished inside the fist: nobody could tell that a meteor was coming. Bigger, and on top
  const H = holdOf(p.w);
  if (H.toss) {
    const size = box.setFromObject(o).getSize(dim),
      grow = clamp(0.65 / (Math.max(size.x, size.y, size.z) * H.s || 1), 1, 2.2);
    o.scale.multiplyScalar(grow);
    o.position.y += 0.16;
  }
  if (o.second) {
    m.anim.hold2.add(o.second);
    o.second.position.set(0, 0, 0);
    o.second.rotation.set(0, 0, 0);
  }
  m.anim.pop(3);
}
// the record of a player, made or brought up to date. Safe to call every frame
export function get(p) {
  let m = M.get(p.id);
  if (!m) {
    m = {
      id: p.id,
      g: new THREE.Group(),
      body: null,
      slot: -1,
      name: null,
      buf: [],
      off: null,
      gunKey: '',
      gun: null,
      gunInk: [],
      gear: [],
      fl: 0,
      dying: 0,
      popped: false,
      paid: false,
      end: null,
      by: null,
      head: false,
      hot: [9, 9],
      dir: V(),
      force: 1,
      at: V(),
      shot: 0,
      spin: 0,
      d: 0,
      see: 1,
      near: 1,
      step: 0,
      lastY: 0,
      seen: true,
      lag: 1,
      was: { ice: false, bubble: false },
      lod: -1,
      hatG: new THREE.Group(),
      hatT: 9,
      hatV: V(),
      hatW: V(),
      hatS: 1,
      vis: V(),
      fresh: true,
    };
    G.scene.add(m.g);
    M.set(p.id, m);
  }
  if (m.body && !m.dying && (m.char != charOf(p) || m.fit != fitOf(p))) {
    strip(m);
  }
  if (!m.body) {
    build(m, p);
  }
  gun(m, p);
  return m;
}
// when a player is gone: frees body, name tag and hat
export function drop(id) {
  const m = M.get(id);
  if (!m) {
    return;
  }
  strip(m);
  G.scene.remove(m.g, m.hatG);
  if (m.slot >= 0) {
    tags.free(m.slot);
  }
  M.delete(id);
}
