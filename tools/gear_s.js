// Small meshes for set S, the creator skins, see gear_a.js. name: [() => parts, triangles, cell size]. Bake with: node gear.js s
const SET_S={
 // a red tally lamp on a black foot, sits on y 0
 s_lamp:[()=>[P(Cy([0,0,0],[0,.022,0],.06,.008),'#231d38',{cl:1}),P(Su(.003,El([0,.022,0],[.048,.062,.048]),Pl([0,1,0],.018)),'#ff2338',{e:1}),
   P(Sp([-.016,.066,.026],.011),'#ffffff',{e:1,nl:1}),P(To([0,.027,0],[0,1,0],.05,.008),'#d9dcea',{cl:1,m:1})],360,.007],
 // a studio microphone, points along +z
 s_mic:[()=>[P(Sp([0,0,.07],.046),'#c9ccda',{m:1,cl:1}),P(U(0,[.052,.07,.088].map(z=>To([0,0,z],[0,0,1],Math.sqrt(.046*.046-(z-.07)*(z-.07))+.001,.004))),'#3a3558',{nl:1}),
   P(To([0,0,.032],[0,0,1],.034,.01),'#ff2338',{cl:1}),P(Cp([0,0,.025],[0,0,-.085],.028,.018),'#231d38',{cl:1})],360,.006],
};
