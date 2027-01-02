// n = name, rank = when the reward road hands it out, 1 early to 100 late: how special it is, never how strong. two = one in each hand
export default {
  rifle: { n: 'Corn popper', g: 'Automatic', rank: 8 },
  burst: { n: 'Pencil pusher', g: 'Automatic', rank: 24 },
  pistol: { n: 'Quack pistol', g: 'Pistols', rank: 3 },
  duals: { n: 'Salt and pepper', g: 'Pistols', rank: 38, two: 1 },
  handcannon: { n: 'Pocket cannon', g: 'Pistols', rank: 52 },
  smg: { n: 'Stitcher', g: 'Automatic', rank: 15 },
  smgs: { n: 'Twin mixers', g: 'Automatic', rank: 66, two: 1 },
};
