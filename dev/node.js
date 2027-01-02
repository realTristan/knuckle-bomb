// The world without a browser or a picture: enough to build maps, walk on them and break them in a second.
// const{G,world,nav}=await require('./node.js')()
const { register } = require('module'),
  path = require('path'),
  { pathToFileURL } = require('url'),
  R = path.join(__dirname, '..');
register(
  'data:text/javascript,' +
    encodeURIComponent(`const T=${JSON.stringify(pathToFileURL(R + '/lib/three.module.min.js').href)};
export const resolve=(s,c,n)=>s==='three'?{url:T,format:'module',shortCircuit:true}:n(s,c);
export const load=async(u,c,n)=>u.startsWith('file:')&&/\\/src\\/.*\\.ts$/.test(u)?n(u,{...c,format:'module-typescript'}):u.startsWith('file:')&&/\\/(js|lib|src)\\//.test(u)?{format:'module',shortCircuit:true,source:(await import('fs')).readFileSync(new URL(u))}:n(u,c);`),
);
const any = () =>
  new Proxy(function () {}, {
    get: (t, k) => (k === Symbol.toPrimitive ? () => 0 : k === 'then' ? undefined : any()),
    apply: () => any(),
    set: () => true,
  });
module.exports = async () => {
  const el = () => ({
    style: {},
    append() {},
    setAttribute() {},
    // built from innerHTML in the game (maps.ts takes its parts apart at import): as many empty ones as anyone asks for
    get firstChild() {
      return el();
    },
    get lastChild() {
      return el();
    },
    get childNodes() {
      return [el(), el(), el(), el(), el()];
    },
    get children() {
      return [el(), el(), el(), el(), el()];
    },
    getContext: () => any(),
    addEventListener() {},
    classList: { add() {}, remove() {} },
  });
  Object.assign(globalThis, {
    document: { createElement: el, body: { append() {} }, querySelector: () => null, addEventListener() {} },
    window: globalThis,
    matchMedia: () => ({ matches: false }),
    localStorage: { getItem: () => null, setItem() {} },
    location: { search: '' },
    addEventListener() {},
  });
  const im = (f) => import(pathToFileURL(path.join(R, 'src', f.replace(/\.js$/, '.ts'))).href),
    THREE = await import(pathToFileURL(R + '/lib/three.module.min.js').href),
    { G } = await im('core.js');
  await im('maps.js');
  const world = await im('world.js'),
    nav = await im('bots/nav.js'),
    rules = {
      hits: [],
      hit(p, n, o) {
        this.hits.push([p.id, n, o?.w]);
      },
    };
  G.scene = new THREE.Scene();
  G.cam = new THREE.PerspectiveCamera();
  G.gl = { getRenderTarget: () => null, setRenderTarget() {}, render() {} };
  G.rules = rules;
  world.init(G);
  return {
    G,
    THREE,
    world,
    makeNav: nav.makeNav,
    build(id, mode = 'match') {
      G.mapId = id;
      G.mode = mode;
      world.reset(G, mode);
      return G.world.map;
    },
  };
};
