// Small meshes for set S, the creator and beta tester skins, see gear_a.js. name: [() => parts, triangles, cell size]. Bake with: node gear.js s
const SET_S={
 // a red tally lamp on a black foot, sits on y 0
 s_lamp:[()=>[P(Cy([0,0,0],[0,.022,0],.06,.008),'#231d38',{cl:1}),P(Su(.003,El([0,.022,0],[.048,.062,.048]),Pl([0,1,0],.018)),'#ff2338',{e:1}),
   P(Sp([-.016,.066,.026],.011),'#ffffff',{e:1,nl:1}),P(To([0,.027,0],[0,1,0],.05,.008),'#d9dcea',{cl:1,m:1})],360,.007],
 // a studio microphone, points along +z
 s_mic:[()=>[P(Sp([0,0,.07],.046),'#c9ccda',{m:1,cl:1}),P(U(0,[.052,.07,.088].map(z=>To([0,0,z],[0,0,1],Math.sqrt(.046*.046-(z-.07)*(z-.07))+.001,.004))),'#3a3558',{nl:1}),
   P(To([0,0,.032],[0,0,1],.034,.01),'#ff2338',{cl:1}),P(Cp([0,0,.025],[0,0,-.085],.028,.018),'#231d38',{cl:1})],360,.006],
 // a battery pack strapped on with two bands of grey tape and loose red and blue wires, lies along z, sits on y 0
 s_pack:[()=>[P(Bx([0,.034,0],[.045,.032,.085],.012),'#2b2740',{cl:1}),P(Bx([0,.036,0],[.047,.026,.032],.008),'#ffc414',{cl:1}),
   P(U(0,[-.055,.055].map(z=>Bx([0,.036,z],[.052,.038,.015],.006))),'#b9bfcc',{m:1}),
   P(Tu(.006,[[-.018,.06,.082],[-.024,.085,.11],[-.006,.066,.14],[0,.012,.142]],.0085),'#ff3348',{cl:1}),
   P(Tu(.006,[[.018,.05,.082],[.03,.07,.105],[.022,.045,.128],[.012,.008,.128]],.0085),'#25b9ff',{cl:1}),
   P(Sp([0,.07,-.06],.011),'#7dff5a',{e:1})],520,.006],
 // a dial on a short neck, sits on y 0 and looks along +x
 s_gauge:[()=>[P(Cy([0,0,0],[0,.03,0],.022,.006),'#6b7388',{m:1}),P(Cy([-.018,.07,0],[.012,.07,0],.05,.008),'#aab2c4',{m:1,cl:1}),
   P(Cy([.008,.07,0],[.018,.07,0],.039,.003),'#fff8e8',{nl:1}),
   P(U(0,[-1,-.5,0,.5,1].map(a=>Cp([.019,.07+Math.cos(a*1.25)*.027,Math.sin(a*1.25)*.027],[.019,.07+Math.cos(a*1.25)*.034,Math.sin(a*1.25)*.034],.0032))),'#2b2740',{nl:1})],380,.005],
 // its needle, turns round x at the middle of the dial
 s_needle:[()=>[P(Xf(U(.003,Cp([0,0,0],[0,.031,0],.0065,.002),Sp([0,0,0],.009)),[.024,.07,0]),'#ff2338',{nl:1,e:1})],90,.004],
 // a bent wire aerial with a red lamp on top and a wrap of tape at its foot
 s_aerial:[()=>[P(Tu(.004,[[0,0,0],[0,.09,0],[.022,.115,0],[-.012,.14,0],[.004,.17,0],[0,.205,0]],.0075),'#d6dcea',{m:1}),
   P(Cy([0,0,0],[0,.035,0],.019,.005),'#b9bfcc',{m:1}),P(Sp([0,.218,0],.022),'#ff2338',{e:1}),P(Sp([-.007,.226,.015],.006),'#ffffff',{e:1,nl:1})],300,.005],
};
