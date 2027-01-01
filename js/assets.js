import * as THREE from 'three';
import{toon,inkMat,GEAR,gearAt}from'./toon.js';
import{G}from'./core.js';
const geo={},ink={};let A;
const INK=inkMat(.024),BODY=toon(),guns=[...Array(8)].map(()=>null);
// one material pair per weapon skin, shared by everyone wearing it
const gunMat=s=>guns[s]||(guns[s]={m:toon({skin:s}),i:inkMat(.02,s)});
const LIMIT=new THREE.Sphere(new THREE.Vector3(0,1.6,0),3);
// skinned cel mesh plus skinned outline on one skeleton
function rigged(k,skin,limit){const g=new THREE.Group(),bones={},rest={},list=A._R[k].bones.map(b=>{const o=new THREE.Bone();o.name=b.n;o.position.fromArray(b.p);bones[b.n]=o;rest[b.n]=o.position.clone();if(b.parent){rest[b.n].add(rest[b.parent]);bones[b.parent].add(o)}else g.add(o);return o});
 g.updateMatrixWorld(true);const sk=new THREE.Skeleton(list),mat=toon({skin}),im=inks[skin]||(inks[skin]=inkMat(.024,skin));
 const add=(q,m)=>{const o=new THREE.SkinnedMesh(q,m);if(limit)o.boundingSphere=limit.clone();else o.frustumCulled=false;g.add(o);o.bind(sk,new THREE.Matrix4());return o};
 g.mesh=add(geo[k],mat);g.mesh.castShadow=g.mesh.receiveShadow=true;g.line=add(ink[k],im);
 return Object.assign(g,{bones,rest,mat,inkMat:im,skeleton:sk,dispose(){mat.dispose();sk.dispose()}})}
const inks={};
export const assets={geo,ink,BODY,INK,gunMat,
 has:k=>!!geo[k],grips:{},
 // cel shaded mesh with an ink outline child. Give it its own toon() material only if it must flash or tint.
 mesh(k,m=BODY,i=INK){const o=new THREE.Mesh(geo[k],m);o.castShadow=true;o.receiveShadow=true;o.add(new THREE.Mesh(ink[k],i));return o},
 swap(o,k){o.geometry=geo[k];o.children[0].geometry=ink[k]},
 // weapon with a skin, as a Group. Barrel points along +z. call g.animate(t) each frame for its moving pieces
 gun(k,s=0){const g=new THREE.Group(),M=gunMat(s),key=geo[k+(s||'')]?k+(s||''):k,m=assets.mesh(key,M.m,M.i);g.add(m);g.body=m;if(k=='minigun'&&geo.barrels){const b=new THREE.Group(),q=assets.mesh('barrels');b.position.y=.12;q.position.y=-.12;b.add(q);g.add(b);g.spin=b}
  const box=A._A[k],L=box?(GEAR[s]||[]).filter(n=>geo[n]).map(n=>{const o=assets.mesh(n,M.m,M.i);o.castShadow=false;g.add(o);return o}):[];g.animate=t=>L.forEach((o,i)=>gearAt(s,i,o,t,box));g.animate(0);return g},
 // Rigged monke facing +z, so L is the +x side. Bones have zero rotation at rest.
 // Returns a Group with .bones{name}, .mesh, .hat (on the head) and .jet (on the chest), .mat (own flash uniforms: mat.userData.u), .dispose()
 body(char=0,fit=0){const lava=fit==5,f=lava?0:fit,g=rigged(`m${char}_${f}`,lava?3:0,LIMIT);
  const on=(k,b)=>{if(!geo[k])return null;const o=assets.mesh(k,g.mat,g.inkMat),r=g.rest[b];o.position.set(-r.x,-r.y,-r.z);g.bones[b].add(o);return o};
  g.hat=on(`t${char}_${f}`,'head');g.jet=on('jet','chest');return g},
 // First person forearm pointing along +z, palm down. L has its thumb on -x. Bones fore, hand, grip, tip, thumb. setGrip(0 open .. 1 fist)
 arm(side='R',char=0,fit=0){const s=fit==2||fit==3?'_'+fit:char||'',g=rigged(`arm${side}r${s}`,fit==5?3:0),q=side=='L'?-1:1,b=g.bones;
  g.setGrip=k=>{b.grip.rotation.x=1.6*k;b.tip.rotation.x=1.75*k;b.thumb.rotation.set(.5*k,-.75*q*k,0);g.grip=k};g.setGrip(.25);return g},
 async load(progress){await import('./assets.data.js');A=window.ASSETS;assets.grips=A._G||{};const b=atob(window.BIN),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);window.BIN=null;const buf=await new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();const un=(s,X)=>new X(buf.slice(s[0],s[0]+s[1]));const ks=Object.keys(A).filter(k=>k[0]!='_');let n=0;
  for(const k of ks){const a=A[k],g=new THREE.BufferGeometry(),p=un(a.p,Int16Array),P=new Float32Array(a.n*3),c=un(a.c,Uint8Array),C=new Float32Array(a.n*3);for(let i=0;i<a.n;i++)for(let j=0;j<3;j++){P[i*3+j]=p[i*4+j]/32767*a.mx;C[i*3+j]=(c[i*4+j]/255)**2}
   g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('normal',new THREE.BufferAttribute(un(a.N,Int8Array),4,true));g.setAttribute('color',new THREE.BufferAttribute(C,3));g.setAttribute('aM',new THREE.BufferAttribute(un(a.m,Uint8Array),4,true));g.setIndex(new THREE.BufferAttribute(un(a.i,a.w?Uint32Array:Uint16Array).subarray(0,a.t),1));g.computeBoundingSphere();if(a.si){g.setAttribute('skinIndex',new THREE.BufferAttribute(un(a.si,Uint8Array),4));g.setAttribute('skinWeight',new THREE.BufferAttribute(un(a.sw,Uint8Array),4,true))}geo[k]=g;
   const q=new THREE.BufferGeometry();q.setAttribute('position',g.attributes.position);q.setAttribute('normal',g.attributes.normal);q.setAttribute('aM',g.attributes.aM);if(a.si)for(const n of['skinIndex','skinWeight'])q.setAttribute(n,g.attributes[n]);q.setIndex(g.index);q.setDrawRange(0,a.k);q.boundingSphere=g.boundingSphere;ink[k]=q;if(++n%8==0){progress?.(n/ks.length);await new Promise(r=>setTimeout(r))}}progress?.(1)}};
G.assets=assets;
