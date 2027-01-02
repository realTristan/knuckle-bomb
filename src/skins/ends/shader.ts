// The shader code that bends, paints, crumbles and cuts a monke's body during a show, and its uniforms. Every body
// material has it (shade), switched off until a show turns it on.
// Careful: the uniform names are written out in VERT, FRAG, uniforms() and in the Show methods, keep them together.
import * as THREE from 'three';
import { V } from '../../core.ts';

// ---------- bending and painting a monke, part of the shader of every body and idle unless eM says so
// eM: x how it bends (0 not, see bent), y 1 = painted or cut. eD: middle and how far. eE, eX: depends on the bend
// eS: colour and how much of it. eL: world plane, what lies under it is cut away. eV: colour of cut edges, and how wide that is
// eK: shine, rainbow, scan lines, size of the crumbs. eZ: how crumbled 0..1, glow, and from which height over how many metres. eN: bites
const VEC = { eD: 4, eE: 4, eX: 3, eS: 4, eL: 4, eV: 4, eK: 4, eZ: 4 };

export const KEYS = ['eM', 'eN', ...Object.keys(VEC)];

export function uniforms(u) {
  u.eM = { value: new THREE.Vector2() };
  for (const k in VEC) {
    u[k] = { value: VEC[k] == 3 ? V() : new THREE.Vector4() };
  }
  u.eN = { value: [0, 1, 2].map(() => new THREE.Vector4()) };
  plain(u);
}

export function plain(u) {
  u.eM.value.set(0, 0);
  for (const k in VEC) {
    u[k].value.set(0, 0, 0, 0);
  }
  u.eL.value.w = -1;
  u.eK.value.w = 0.2;
  u.eZ.value.w = 3;
  for (const v of u.eN.value) {
    v.set(0, 0, 0, 0);
  }
}

const VERT = `uniform vec2 eM;uniform vec4 eD,eE;uniform vec3 eX;varying vec3 vW;varying float vB;
vec3 bent(vec3 w){
  vec3 d=w-eD.xyz;float k=eD.w;
  // into a hole: what is nearest goes first, so the rest is drawn out long
  if(eM.x<1.5){float r=length(d),q=clamp(k*2.-r/eE.x,0.,1.);q*=q;float a=q*eE.y,c=cos(a),s=sin(a);d.xz=mat2(c,-s,s,c)*d.xz;return eD.xyz+d*(1.-q);}
  // slices that jump sideways
  if(eM.x<2.5){float h=fract(sin(floor(d.y*eE.x)*12.9898+eE.y*78.233)*43758.5453)-.5;vB=h;return w+eX*h*k;}
  // melts onto the floor
  if(eM.x<3.5){float h=max(d.y,0.),a=atan(d.z,d.x+.0001);d.xz*=1.+k*k*(eE.x*(1.-.6*h/eE.y)+.25*sin(a*5.+eE.z));d.y=.04+h*(1.-k)*(1.-.3*k*sin(a*3.+eE.z));return eD.xyz+d;}
  // blown up round
  if(eM.x<4.5)return eD.xyz+mix(d,d/(length(d)+.0001)*eE.x,k);
  // a stiff piece of it moves by eE and turns around eX
  float c=cos(eE.w),s=sin(eE.w);return eD.xyz+eE.xyz+d*c+cross(eX,d)*s+eX*dot(eX,d)*(1.-c);
}
`;

const FRAG = `uniform vec2 eM;uniform vec4 eS,eL,eV,eK,eZ,eN[3];varying vec3 vW;varying float vB;
`;

export const CUT = `void main() {
float eg=0.;
if(eM.y>.5){
  float d=dot(vW,eL.xyz)-eL.w;if(d<0.||fwidth(vB)>.0005)discard;if(d<eV.w)eg=1.;
  for(int i=0;i<3;i++)if(eN[i].w>0.){vec3 q=vW-eN[i].xyz;if(length(q)+.09*eN[i].w*abs(sin(atan(q.y,q.x+q.z)*6.))<eN[i].w)discard;}
  if(eZ.x>0.){vec3 c=floor(vW/eK.w);float h=.5*fract(sin(dot(c,vec3(127.1,311.7,74.7)))*43758.5453)+.5*(1.-clamp((vW.y-eZ.z)/eZ.w,0.,1.));if(h<eZ.x)discard;if(h<eZ.x+.05)eg=1.;}
  if(eK.z>0.&&fract(vW.y*7.-eK.y*2.)<.45*eK.z)discard;
}
`;

const PAINT = `if(eM.y>.5){
  vec3 q=eK.y>0.?clamp(abs(fract(vW.y*.3+eK.y+vec3(0.,.667,.333))*6.-3.)-1.,0.,1.):eS.rgb;
  diffuseColor.rgb=mix(diffuseColor.rgb,q*(.75+.45*dot(diffuseColor.rgb,vec3(.333))),eS.a);glo=max(glo,eK.x);
  diffuseColor.rgb=mix(diffuseColor.rgb,eV.rgb,eg);sk.a=max(max(sk.a*(1.-eS.a),eZ.y),eg);
}
#include <normal_fragment_maps>`;

// s: the shader of a toon or an ink material, after its own changes
export function shade(s) {
  s.vertexShader =
    VERT +
    s.vertexShader.replace(
      '#include <project_vertex>',
      `#include <project_vertex>
vB=0.;vW=(modelMatrix*vec4(transformed,1.)).xyz;
if(eM.x>.5){mvPosition=viewMatrix*vec4(bent(vW),1.);gl_Position=projectionMatrix*mvPosition;}`,
    );
  s.fragmentShader =
    FRAG + s.fragmentShader.replace('void main() {', CUT).replace('#include <normal_fragment_maps>', PAINT);
}
