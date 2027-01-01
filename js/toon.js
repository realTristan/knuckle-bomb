import * as THREE from 'three';
// one cel material for everything: vertex colour + aM(gloss, skinnable, unlit); skins are animated in the shader
const SKINGLSL=`
float h1(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
vec2 h2(vec2 p){return vec2(h1(p),h1(p+17.3));}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
vec3 hue(float h){return clamp(abs(fract(h+vec3(0.,.667,.333))*6.-3.)-1.,0.,1.);}
vec4 vor(vec2 p,float t){vec2 n=floor(p),f=fract(p);float a=8.,b=8.;vec2 id=n;for(int j=-1;j<2;j++)for(int i=-1;i<2;i++){vec2 g=vec2(float(i),float(j)),o=h2(n+g);o=.5+.4*sin(t+6.28*o);float d=length(g+o-f);if(d<a){b=a;a=d;id=n+g;}else if(d<b)b=d;}return vec4(a,b-a,id);}
float fish(vec2 q,float w){float b=length(q*vec2(1.,1.9))-.115;vec2 k=q+vec2(.15,0.);k.y+=sin(w)*.02;float tl=max(abs(k.y)-(-k.x+.02)*.9,max(-k.x-.085,k.x-.02));return min(b,tl);}
vec4 skinC(int s,vec3 p,vec3 base,float t,float heat,vec3 n,vec2 sc){vec2 q=vec2(p.z,p.y+p.x*.35);
 if(s==1){vec2 g=q*9.,c=floor(g);vec2 o=.5+.25*(h2(c)-.5);float d=length(fract(g)-o);return vec4(mix(vec3(.2,.9,.78),h1(c)>.5?vec3(1.,.95,.6):vec3(1.),step(d,.16+.05*sin(t*3.+h1(c)*6.))),.2);}
 if(s==2){vec2 g=vec2(p.z*7.,atan(p.y-.12,p.x)*3.2);vec2 c=floor(g),f=abs(fract(g)-.5);float k=h1(c+floor(t*3.+h1(c)*2.));vec3 o=hue(k+t*.1);o=mix(o,vec3(1.),step(.82,k)*.8);return vec4(mix(o*(.55+.6*k),vec3(.1,.05,.2),smoothstep(.41,.45,max(f.x,f.y))),.85);}
 if(s==3){vec2 m=q*4.+vec2(t*.22,sin(t*.3)*.2);vec4 v=vor(m,t*.5);float c=v.y+ns(m*3.)*.12;float w=.1+.12*heat+.03*sin(t*3.);vec3 hot=mix(vec3(1.,.16,.02),vec3(1.,.86,.25),smoothstep(w,w*.25,c));float e=smoothstep(w+.07,w,c);return vec4(mix(vec3(.13,.05,.1)+.05*h1(v.zw),hot,e),.35+.65*e);}
 if(s==4){vec3 o=mix(vec3(.02,.25,.62),vec3(.15,.8,.95),smoothstep(-.35,.45,q.y));float ca=vor(q*5.+t*.25,t).y;o+=.35*smoothstep(.09,.02,ca)*smoothstep(-.2,.4,q.y);for(int i=0;i<4;i++){float f=float(i),d=mod(f,2.)*2.-1.;vec2 c=vec2(mod(t*(.22+.06*f)+f*.83,3.4)-1.2,.12+.2*sin(f*2.3)+.05*sin(t*1.4+f));vec2 r=(q-vec2(c.x*d+ (d<0.?1.:0.),c.y))*vec2(d,1.);float k=fish(r,t*9.+f);vec3 fc=i==0?vec3(1.,.5,.08):i==1?vec3(1.,.85,.15):i==2?vec3(1.,.25,.55):vec3(.95);if(k<.016)o=vec3(.05,.06,.2);if(k<0.)o=mix(fc,vec3(1.),step(abs(r.x),.018));if(length(r-vec2(.065,.018))<.017)o=vec3(.03);}for(int i=0;i<7;i++){float f=float(i);vec2 b=vec2(fract(f*.37)*2.4-.8+.03*sin(t*3.+f),fract(t*.25+f*.29)*1.3-.6);float d=length(q-b);if(d<.03+.012*mod(f,3.))o=mix(o,vec3(.9,1.,1.),.75);}return vec4(o,.8);}
 if(s==5){vec2 u=sc*1.4+p.zy*1.5;float a=ns(u*1.3+t*.08)*.6+ns(u*3.1-t*.1)*.4;vec3 o=mix(vec3(.06,.02,.2),vec3(.5,.1,.75),smoothstep(.3,.7,a));o=mix(o,vec3(1.,.3,.6),smoothstep(.6,.85,a));o=mix(o,vec3(.1,.6,.95),smoothstep(.55,.8,ns(u*1.7+9.-t*.06))*.7);for(int i=0;i<3;i++){float f=float(i)+1.;vec2 g=u*(3.+2.5*f)+vec2(t*.15*f,f*7.);vec2 c=floor(g);float r=h1(c);vec2 d=abs(fract(g)-.5);float st=(.06*r)/(d.x*d.y*40.+.25*length(d)+.02);o+=step(.55,r)*smoothstep(.16,.7,st)*(.9+.5*sin(t*4.+r*40.));}return vec4(o,.92);}
 if(s==6){vec3 o=mix(vec3(.05,.07,.25),vec3(.14,.2,.55),ns(q*3.+t*.3));float fl=0.;for(int i=0;i<3;i++){float f=float(i),sd=floor(t*5.+f*.33);float y=(ns(vec2(q.x*4.+sd*3.1,sd+f*9.))-.5)*.7+(ns(vec2(q.x*14.,sd*2.+f))-.5)*.16+.1;float d=abs(q.y-y);float on=step(.35,h1(vec2(sd,f)));fl+=on*(smoothstep(.035,.012,d)*1.4+.02/(d+.05));}o+=vec3(.45,.75,1.)*fl;return vec4(o,.85);}
 if(s==7){float w=sin(q.x*7.+t*1.5+3.*ns(q*3.+t*.4))*.5+.5;vec3 o=mix(vec3(.86,.45,.05),vec3(1.,.83,.2),smoothstep(.25,.55,w));o=mix(o,vec3(1.,.98,.75),smoothstep(.78,.84,w));float sw=abs(fract(q.x*.35+q.y*.2-t*.35)-.5);o+=vec3(1.)*smoothstep(.04,.02,sw);return vec4(o,.5);}
 return vec4(base,0.);}
`;
const MOVE=`vec3 mv(vec3 p,vec3 n,float w,int s,float t){if(w<=0.)return p;
 if(s==1){p.y-=w*(.05+.05*sin(t*2.4+floor(p.z*6.)*2.1));p.x+=w*.015*sin(t*3.+p.z*8.);}
 if(s==3)p+=n*w*.018*(1.+sin(t*4.+p.z*6.));
 if(s==4){p.x+=w*.08*sin(t*2.6+p.y*7.+p.z*3.);p.z+=w*.05*cos(t*2.1+p.y*6.);}
 if(s==5)p+=n*w*.016*sin(t*3.+p.z*9.);
 if(s==6)p.x+=w*.02*sin(t*43.+p.z*9.)*step(.55,fract(t*1.7+p.z));
 if(s==7)p.y-=w*(.03+.04*sin(t*1.8+floor(p.z*5.)*1.7));return p;}\n`;
const RAMP=(()=>{const t=new THREE.DataTexture(new Uint8Array([118,118,118,255,172,172,172,255,255,255,255,255,255,255,255,255]),4,1);t.minFilter=t.magFilter=THREE.NearestFilter;t.needsUpdate=true;return t})();
const TIME={value:0},HEAT={value:0};
function toon(o={}){const m=new THREE.MeshToonMaterial({vertexColors:true,gradientMap:RAMP,transparent:!!o.op,opacity:o.op??1});if(o.skin)m.defines={SKIN:''};const u=m.userData.u={uF:{value:0},uC:{value:new THREE.Color('#fff')},uS:{value:o.skin||0},uT:TIME,uH:HEAT};m.onBeforeCompile=s=>{Object.assign(s.uniforms,u);s.vertexShader='attribute vec4 aM;varying vec4 vM;varying vec3 vP;uniform int uS;uniform float uT;\n'+MOVE+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvM=aM;vP=position;\n#ifdef SKIN\ntransformed=mv(position,normal,aM.w,uS,uT);\n#endif')
 // baked meshes carry an alpha channel, and their colours are stored as square roots
 .replace('#include <color_vertex>','#include <color_vertex>\n#ifdef USE_COLOR_ALPHA\nvColor.rgb*=color.rgb;\n#endif');
 s.fragmentShader='varying vec4 vM;varying vec3 vP;uniform float uF,uT,uH;uniform vec3 uC;uniform int uS;\n#ifdef SKIN\n'+SKINGLSL+'\n#endif\n'+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\nvec4 sk=vec4(0.);\n#ifdef SKIN\nif(vM.y>.5){sk=skinC(uS,vP,diffuseColor.rgb,uT,vM.y<.8?9.:uH,vNormal,vViewPosition.xy/max(.1,vViewPosition.z));diffuseColor.rgb=sk.rgb;}\n#endif')
 .replace('#include <opaque_fragment>',`vec3 vd=normalize(vViewPosition);float ndv=dot(normal,vd);
 float rim=smoothstep(.66,.7,1.-ndv)*smoothstep(-.1,.25,normal.y);outgoingLight+=diffuseColor.rgb*rim*.55+vec3(rim*.06);
 float sp=max(dot(normal,normalize(vd+normalize(vec3(-.35,.8,.45)))),0.);outgoingLight+=vec3(1.)*smoothstep(.965,.972,sp)*vM.x*.75+vec3(1.)*smoothstep(.86,.875,sp)*vM.x*.14;
 outgoingLight=mix(outgoingLight,diffuseColor.rgb,max(vM.z,sk.a));outgoingLight=mix(outgoingLight,uC,uF);\n#include <opaque_fragment>`)};m.customProgramCacheKey=()=>'toon'+!!o.op;return m}
const inkMat=(w,skin)=>{const m=new THREE.MeshBasicMaterial({color:'#1c1230',side:1});if(skin)m.defines={SKIN:''};const u=m.userData.u={uS:{value:skin||0},uW:{value:w},uT:TIME};m.onBeforeCompile=s=>{Object.assign(s.uniforms,u);s.vertexShader='attribute vec4 aM;uniform int uS;uniform float uT,uW;\n'+MOVE+s.vertexShader.replace('#include <begin_vertex>',`\n#ifdef SKIN\nvec3 transformed=mv(position,normal,aM.w,uS,uT);\n#else\nvec3 transformed=vec3(position);\n#endif\ntransformed+=normal*uW;`)};m.customProgramCacheKey=()=>'ink';return m};
// moving 3D pieces that live around a skinned gun. A={z0,z1,c,r}
const GEAR={2:['ball','star','star'],4:['fishA','fishB','fishA'],5:['planet','moon'],6:['arc','arc','arc'],7:['wing','wing']};
function gearAt(s,i,o,t,A){const L=A.z1-A.z0,m=(A.z0+A.z1)/2,y=A.c,r=A.r;o.visible=true;o.scale.setScalar(1);o.rotation.set(0,0,0);
 if(s==2){if(!i){o.position.set(0,y+r+.42+.03*Math.sin(t*3),A.z0+L*.22);o.rotation.y=t*2.2}else{const a=t*1.6+i*3.14;o.position.set(Math.cos(a)*(r+.3),y+Math.sin(a)*(r+.3),m+(i-1.5)*L*.35);o.rotation.set(0,1.57,t*3)}}
 if(s==4){const a=-t*(.9+.2*i)+i*2.1;o.position.set(Math.cos(a)*(r+.34),y+.12+Math.sin(t*2+i*2)*.16,m+Math.sin(a)*(L*.36));o.rotation.y=Math.atan2(-Math.sin(a)*(r+.34),Math.cos(a)*L*.36)+3.14+Math.sin(t*11+i)*.22}
 if(s==5){const a=t*(i?2.6:.9)+i*2;if(!i)o.position.set(-.1,y+r+.42+.05*Math.sin(t*1.7),A.z0+L*.25);else o.position.set(-.1+Math.cos(a)*.46,y+r+.42+Math.sin(a)*.2,A.z0+L*.25+Math.sin(a)*.46);o.rotation.set(.35,t*1.2,.25)}
 if(s==6){const k=Math.floor(t*9+i*.37),h=Math.abs(Math.sin(k*78.233+i*37.7)*43758.5)%1,a=h*6.28;o.visible=h>.25;o.position.set(Math.cos(a)*(r+.1),y+Math.sin(a)*(r+.1),m+(i-1)*L*.3);o.rotation.set(0,0,a);o.scale.set(1,1,.7+h*.8)}
 if(s==7){const q=i?-1:1,f=Math.sin(t*5)*.38;o.position.set(q*(r*.62),y+r*.55,A.z0+L*.42);o.scale.x=q;o.rotation.z=q*(.45+f)}}
// cartoon smoke and fire: lumpy puffs with flat colour bands. Each band is drawn for every puff before the next, so puffs merge into one bold shape.
const FXTEX=(()=>{const N=256,A=N*2,d=new Uint8Array(A*A*4);let s=5;const r=()=>(s=s*16807%2147483647)/2147483647;const G=Float32Array.from({length:4096},r);const vn=(x,y)=>{const i=Math.floor(x),j=Math.floor(y);let u=x-i,v=y-j;u=u*u*(3-2*u);v=v*v*(3-2*v);const q=(a,b)=>G[(a&63)+(b&63)*64];return(q(i,j)*(1-u)+q(i+1,j)*u)*(1-v)+(q(i,j+1)*(1-u)+q(i+1,j+1)*u)*v};
 for(let t=0;t<4;t++){const n=5+t%3,o=r()*6.28,L=[[0,0,.5]];for(let i=0;i<n;i++){const a=o+i/n*6.28+(r()-.5)*.45,R=.24+r()*.17,c=.9-R-r()*.1;L.push([Math.cos(a)*c,Math.sin(a)*c,R])}
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){const u=x/N*2-1,v=y/N*2-1;let m=9,g=0;for(const l of L){const e=Math.hypot(u-l[0],v-l[1])-l[2];if(e<m){m=e;g=((v-l[1])*.85-(u-l[0])*.5)/l[2]}}const i=((t&1)*N+x+((t>>1)*N+y)*A)*4;d[i]=Math.max(0,Math.min(255,128-m*240));d[i+1]=Math.max(0,Math.min(255,128+(g*.5+(v*.85-u*.5)*.75)*100));d[i+2]=Math.max(0,Math.min(255,(vn(x/N*5+t*9,y/N*5)*.7+vn(x/N*11+t*9,y/N*11+20)*.3-.18)*1.55*255));d[i+3]=255}}
 const T_=new THREE.DataTexture(d,A,A);T_.minFilter=THREE.LinearFilter;T_.magFilter=THREE.LinearFilter;T_.needsUpdate=true;return T_})();
function FX(n){const g=new THREE.InstancedBufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));g.setIndex([0,1,2,0,2,3]);const at=[['iA',4],['iB',4],['iC',4],['iD',4]].map(([k,z])=>{const a=new THREE.InstancedBufferAttribute(new Float32Array(n*z),z);a.setUsage(35048);g.setAttribute(k,a);return a});const M=new THREE.Group();
 for(let p=0;p<4;p++){const m=new THREE.ShaderMaterial({defines:{PASS:p},uniforms:{t:{value:FXTEX}},transparent:true,depthWrite:false,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor,
 vertexShader:`attribute vec4 iA,iB,iC,iD;varying vec2 U;varying vec4 B,D,C;varying float Z;void main(){vec4 m=modelViewMatrix*vec4(iA.xyz,1.);m.xyz*=max(.3,1.-iA.w*.45/max(.01,length(m.xyz)));float c=cos(iB.x),s=sin(iB.x);m.xy+=mat2(c,s,-s,c)*position.xy*iA.w;float q=mod(iB.z,4.);U=(position.xy*.49+.5+vec2(mod(floor(q),2.),floor(q/2.)))*.5;B=iB;C=iC;D=iD;Z=-m.z;gl_Position=projectionMatrix*m;
 if(PASS>1&&iB.w*(1.2-iB.y*1.7)<.15||PASS==0&&iC.w<=0.)gl_Position=vec4(2.,2.,2.,1.);}`,
 fragmentShader:`uniform sampler2D t;varying vec2 U;varying vec4 B,D,C;varying float Z;float st(float e,float x){float w=max(fwidth(x),.004);return smoothstep(e-w,e+w,x);}void main(){vec3 k=texture2D(t,U).rgb;float r=(k.r-.502)*1.0625,age=B.y;
 float hole=1.-st(k.b,clamp((age-.42)*1.9,0.,1.)*1.05-.02);float h=B.w*(1.2-age*1.7)+(k.b-.5)*.35;float near=smoothstep(.5,2.6,Z);float a;vec3 c;
 #if PASS==0
 a=st(0.,r)*hole*C.w*(1.-smoothstep(.45,.75,age));c=mix(D.rgb*.42,vec3(.36,.05,.09),step(.4,B.w));
 #elif PASS==1
 a=st(.045*C.w,r)*hole*D.a*(1.-smoothstep(.55,1.,age)*.85);c=mix(mix(D.rgb,C.rgb,.25),C.rgb,st(.34,k.g));c=mix(c,vec3(1.,.27,.07),st(.3,h));
 #elif PASS==2
 a=st(.13+max(0.,1.-h)*.34,r)*st(.3,h)*hole;c=vec3(1.,.62,.08);
 #else
 a=st(.27+max(0.,1.1-h)*.42,r)*st(.45,h)*hole;c=vec3(1.,.94,.55);
 #endif
 a*=near;if(a<.004)discard;gl_FragColor=vec4(c*a,a);}`});const q=new THREE.Mesh(g,m);q.frustumCulled=false;q.renderOrder=5+p;M.add(q)}
 const col={};const rgb=c=>col[c]||(col[c]=(()=>{const q=new THREE.Color(c).convertLinearToSRGB();return[q.r,q.g,q.b]})());
 return{m:M,write(L,cam){const p=cam.position;for(const o of L)o._d=(o.p.x-p.x)**2+(o.p.y-p.y)**2+(o.p.z-p.z)**2;L.sort((a,b)=>b._d-a._d);const k=Math.min(n,L.length),[A,B,C,D]=at.map(a=>a.array);for(let i=0;i<k;i++){const o=L[i],l=rgb(o.cl||'#b9aebc'),d=rgb(o.cd||'#4a3f55');A.set([o.p.x,o.p.y,o.p.z,o.sz],i*4);B.set([o.rot||0,o.age||0,o.seed||0,o.heat||0],i*4);C.set([l[0],l[1],l[2],o.ink??1],i*4);D.set([d[0],d[1],d[2],o.op??.85],i*4)}g.instanceCount=k;at.forEach(a=>a.needsUpdate=true)}}}

export{SKINGLSL,RAMP,TIME,HEAT,toon,inkMat,GEAR,gearAt,FXTEX,FX};
