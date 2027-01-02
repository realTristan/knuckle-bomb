// Helpers shared by the sculpts of the kinds with faces of their own (chief, mole, bride, baby, mirror, porter, sleeper,
// digger, sparky, glow, tin, magnet, ghost). The idea is the one of a.js: one surface, cut into pieces of different stuff
const ZK=(()=>{
const two=f=>[-1,1].map(f),ball=(p,r)=>El(p,[r,r,r]),all=[-9,-9,-9,9,9,9];
const where=g=>mk(g,all);
const slab=(lo,hi)=>where((x,y,z)=>Math.max(lo-y,y-hi));
// one side of a plane through a, away from n
const half=(a,n)=>{const l=Math.hypot(...n);return where((x,y,z)=>((x-a[0])*n[0]+(y-a[1])*n[1]+(z-a[2])*n[2])/l)};
// an oval on the front (or, with a negative z0 and back=1, on the back)
const oval=(cx,cy,rx,ry,z0=0,back=0)=>where((x,y,z)=>Math.max((Math.hypot((x-cx)/rx,(y-cy)/ry)-1)*Math.min(rx,ry),back?z-z0:z0-z));
// list: [region, colour, lift, how], a later one wins over an earlier one
const cut=(S,list,base,how={r:.8})=>[P(Su(0,S,list.map(q=>q[0])),base,how),...list.map(([g,c,lift=.02,o={r:.8}],i)=>P(In(0,Of(S,lift<0?Math.min(lift,-.016):Math.max(lift,.018)),Su(0,g,list.slice(i+1).map(q=>q[0]))),c,o))];
// how far forward a shape reaches at x,y
const front=(f,x,y,from=1.8)=>{let z=from;while(z>-1&&f.d(x,y,z)>0)z-=.006;return z};
const back=(f,x,y)=>{let z=-1.8;while(z<1&&f.d(x,y,z)>0)z+=.006;return z};
// a big dead eye: white, pupil, a heavy lid. lid: how far down it hangs (-1 none .. 1 half shut), slant: angry if towards the nose
const eye=(x,y,z,r,o={})=>{const{lid=.5,slant=0,pupil=.34,px=0,py=0,white='#f6f2e4',iris='#2a1a3a',skin='#8e7cb4',glow,low=-1}=o,L=[];
 L.push(P(ball([x,y,z],r),white,{r:.15,cl:1,cs:.55,lk:1}));
 L.push(P(ball([x+px*r,y+py*r,z+r*.9],r*pupil),iris,glow?{e:1,nl:1,cell:.028,lk:1}:{r:.2,cl:1,nl:1,cs:.4,lk:1}));
 if(lid>-1)L.push(P(In(0,ball([x,y,z],r*1.13),half([x,y+r*(1-lid),z],[slant,-1,-.18])),skin,{r:.7,cs:.6}));
 if(low>-1)L.push(P(In(0,ball([x,y,z],r*1.11),half([x,y-r*(1-low),z],[-slant*.5,1,-.18])),skin,{r:.7,cs:.6}));
 return L;};
// teeth in a row: [x, y, z, half width, half height, roll]
const teeth=(list,c='#fff1c9',o={})=>P(U(0,list.map(([x,y,z,w,h,rz=0,ry=x*1.6])=>Xf(Bx([0,0,0],[w,h,.04],Math.min(w,h)*.75),[x,y,z],[0,ry,rz]))),c,{r:.3,cl:.5,cs:.55,...o});
// cones: [from, to, r0, r1]
const spikes=(list,k=0)=>U(k,list.map(([a,b,r0,r1=.012])=>Cp(a,b,r0,r1)));
// a smooth tapering tube through points
const tube=(pts,rs,k=.03)=>Tu(k,pts,rs);
// a short thick thread, for stitches
const stitch=(S,pts,c='#241a38',r=.022)=>{const q=pts.map(([x,y])=>[x,y,front(S,x,y)+r*.4]),L=[Tu(0,q,r)];for(let i=0;i<q.length-1;i++){const[a,b]=[q[i],q[i+1]],m=a.map((v,j)=>(v+b[j])/2),dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy)||1,n=[-dy/l*.055,dx/l*.055];L.push(Cp([m[0]-n[0],m[1]-n[1],front(S,m[0]-n[0],m[1]-n[1])+r*.4],[m[0]+n[0],m[1]+n[1],front(S,m[0]+n[0],m[1]+n[1])+r*.4],r))}return P(U(0,L),c,{r:.6,nl:1,cs:.5})};
// a dark hole: taken out of the shells of S in list and set back a little below their skin (clean_holes.md)
const hole=(list,S,R,c,lift=-.016)=>{for(const q of list)q.f=Su(0,q.f,R);return P(In(0,Of(S,lift),R),c,{r:.8,nl:1,cs:.6})};
// the region of a mouth on top of a jaw
const topOval=(cz,rx,rz,y0)=>where((x,y,z)=>Math.max((Math.hypot(x/rx,(z-cz)/rz)-1)*Math.min(rx,rz),y0-y));
return{hole,topOval,two,ball,where,slab,half,oval,cut,front,back,eye,teeth,spikes,tube,stitch};
})();
