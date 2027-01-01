// Small meshes for set A. name: [() => parts, triangles, cell size]. Everything from forge.js is there: P(shape, colour, {cl:1 shiny, m:1 metal, e:1 glows})
const SET_A={
 a_donut:[()=>{const r=To([0,0,0],[0,0,1],.115,.062),top=In(.02,Of(r,.014),mk((x,y,z)=>.004-z+.014*Math.sin(Math.atan2(y,x)*7),[-9,-9,-9,9,9,9]));
  return[P(r,'#e9a650',{r:.6}),P(top,'#ff6fb5',{cl:1}),P(U(0,ring(9,(a,i)=>{const q=a+rnd(i)*.4,R=.115+(rnd(i+5)-.5)*.06,b=rnd(i+9)*6.3;return Cp([Math.cos(q)*R-Math.cos(b)*.014,Math.sin(q)*R-Math.sin(b)*.014,.078],[Math.cos(q)*R+Math.cos(b)*.014,Math.sin(q)*R+Math.sin(b)*.014,.078],.009)})),'#fff',{cf:(x,y)=>['#ffe14a','#4be1ff','#ffffff','#7c3df0'][Math.floor(rnd(Math.round(Math.atan2(y,x)*1.43))*4)]})]},520,.013],
};
