// How far a slimmed down mesh is from the sculpture it stands for, as somebody sees it: drawn small from ten sides, the share
// of pixels where a colour is that is nowhere near there in the other one. Ragged eyes, parts poking through, lost teeth
const S=150,VIEWS=[[0,.1],[0,.6],[.8,.25],[1.57,.1],[2.4,.3],[3.14,.1],[-.8,.25],[-1.57,.1],[.4,-.5],[1,1.3]];
function draw(P,C,I,box,[a,b]){
 const Z=new Float32Array(S*S).fill(-1e9),col=new Uint8Array(S*S*3),ca=Math.cos(a),sa=Math.sin(a),cb=Math.cos(b),sb=Math.sin(b),n=P.length/3,X=new Float32Array(n*3),k=S*.48/box.r;
 for(let i=0;i<n;i++){const x=P[i*3]-box.m[0],y=P[i*3+1]-box.m[1],z=P[i*3+2]-box.m[2],u=x*ca-z*sa,w=x*sa+z*ca;X[i*3]=u*k+S/2;X[i*3+1]=S/2-(y*cb-w*sb)*k;X[i*3+2]=w*cb+y*sb}
 for(let t=0;t<I.length;t+=3){const A=I[t]*3,B=I[t+1]*3,D=I[t+2]*3,ax=X[A],ay=X[A+1],bx=X[B],by=X[B+1],dx=X[D],dy=X[D+1],ar=(bx-ax)*(dy-ay)-(by-ay)*(dx-ax);
  if(ar>=0)continue;
  const x0=Math.max(0,Math.ceil(Math.min(ax,bx,dx)-.5)),x1=Math.min(S-1,Math.floor(Math.max(ax,bx,dx)-.5)),y0=Math.max(0,Math.ceil(Math.min(ay,by,dy)-.5)),y1=Math.min(S-1,Math.floor(Math.max(ay,by,dy)-.5));
  for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){const px=x+.5,py=y+.5,u=((bx-px)*(dy-py)-(by-py)*(dx-px))/ar,v=((dx-px)*(ay-py)-(dy-py)*(ax-px))/ar,w=1-u-v;if(u<0||v<0||w<0)continue;
   const z=u*X[A+2]+v*X[B+2]+w*X[D+2],q=y*S+x;if(z<=Z[q])continue;Z[q]=z;for(let j=0;j<3;j++)col[q*3+j]=1+254*Math.sqrt(Math.min(1,Math.max(0,u*C[A+j]+v*C[B+j]+w*C[D+j])))}}
 return col;
}
const shots=(P,C,I,box)=>VIEWS.map(v=>draw(P,C,I,box,v));
function boxOf(P){const a=[1e9,1e9,1e9],b=[-1e9,-1e9,-1e9];for(let i=0;i<P.length;i++){const j=i%3;if(P[i]<a[j])a[j]=P[i];if(P[i]>b[j])b[j]=P[i]}return{m:a.map((v,j)=>(v+b[j])/2),r:Math.hypot(...a.map((v,j)=>b[j]-v))/2||1}}
// in thousandths
function apart(a,b){
 let n=0,bad=0;
 const one=(p,q)=>{for(let y=1;y<S-1;y++)for(let x=1;x<S-1;x++){const i=(y*S+x)*3;if(!p[i])continue;n++;let hit=false;
  for(let Y=-1;Y<2&&!hit;Y++)for(let X=-1;X<2;X++){const j=i+(Y*S+X)*3;if(!q[j])continue;if(Math.abs(p[i]-q[j])+Math.abs(p[i+1]-q[j+1])+Math.abs(p[i+2]-q[j+2])<78){hit=true;break}}
  if(!hit)bad++}};
 a.forEach((p,i)=>{one(p,b[i]);one(b[i],p)});
 return n?bad/n*1000:0;
}
module.exports={shots,boxOf,apart};
