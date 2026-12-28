// 화면: 게임 상태(game)를 읽어 3D로 그린다. 규칙은 전혀 바꾸지 않는다.
import * as T from 'three';
import { RoundedBoxGeometry } from '../vendor/RoundedBoxGeometry.js';
import * as L from './level.js';
import { isTouch } from './input.js';
import { mat, part, makePig, makeRabbit, makeMole, makeCarrot, makeStrawberry, makeCake, animate } from './characters.js';
import { allBerries } from './sim.js';

const EAT = [7, 0, 6, 1, 5, 2];                   // 먹는 순서 (카메라 쪽 조각부터)
const FEAST = Object.fromEntries([['pig', -1], ['rabbit', 1]].map(([w, s]) => [w, { x: s * 2.15, y: L.H + .1, z: L.ARENA.z + .5, vx: 0, vy: 0, vz: 0, yaw: -s * .75, ride: 'isE', dead: 0, inv: 0, slam: 0, emoteT: 0, throwT: 0 }]));

const V = (x, y, z) => new T.Vector3(x, y, z), C = c => new T.Color(c);
const sph = new T.SphereGeometry(1, 24, 16), cyl = new T.CylinderGeometry(1, 1, 1, 32), cone = new T.ConeGeometry(1, 1, 24), box = new T.BoxGeometry(1, 1, 1);
const rbox = (x, y, z, r = .2) => new RoundedBoxGeometry(x, y, z, 4, Math.min(r, x / 2.01, y / 2.01, z / 2.01));
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, rr = (a, b) => a + rnd() * (b - a);

function canvasTex(size, draw, rep) {
  const c = document.createElement('canvas'); c.width = c.height = size; draw(c.getContext('2d'), size);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4;
  if (rep) { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(...rep); } return t;
}
const speckle = (base, cols, n, r) => (g, s) => {
  g.fillStyle = base; g.fillRect(0, 0, s, s);
  for (let i = 0; i < n; i++) { g.fillStyle = cols[i % cols.length]; g.globalAlpha = .35; g.beginPath(); g.arc(rnd() * s, rnd() * s, rr(.3, 1) * r, 0, 7); g.fill(); } g.globalAlpha = 1;
};
function heartShape(s = 1) {
  const h = new T.Shape(); h.moveTo(0, -.9 * s);
  h.bezierCurveTo(-1.5 * s, .1 * s, -.9 * s, 1.15 * s, 0, .45 * s); h.bezierCurveTo(.9 * s, 1.15 * s, 1.5 * s, .1 * s, 0, -.9 * s); return h;
}
const heartGeo = new T.ExtrudeGeometry(heartShape(), { depth: .3, bevelEnabled: true, bevelSize: .1, bevelThickness: .1, bevelSegments: 3, curveSegments: 14 }); heartGeo.center();

export class View {
  constructor(canvas) {
    this.r = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.r.shadowMap.enabled = true; this.r.toneMapping = T.NeutralToneMapping; this.r.toneMappingExposure = 1.08;
    this.ratio = Math.min(devicePixelRatio, 1.5); this.slow = 0;
    this.scene = new T.Scene(); this.scene.fog = new T.Fog('#ffd9c9', 45, 150);
    this.cams = { pig: this.cam(), rabbit: this.cam(), menu: this.cam() };
    this.t = 0; this.shake = 0; this.helmets = [];
    this.lights(); this.sky(); this.islands(); this.gadgets(); this.river(); this.arena(); this.scenery(); this.effects();
    this.ch = { pig: makePig(), rabbit: makeRabbit() };
    for (const w in this.ch) this.scene.add(this.ch[w].root);
    this.blob = {}; const ringC = { pig: '#ff5c86', rabbit: '#3f8fe8' };
    for (const w in this.ch) {
      const m = new T.Mesh(new T.RingGeometry(.42, .55, 32).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: ringC[w], transparent: true, opacity: .8, depthWrite: false }));
      const d = new T.Mesh(new T.CircleGeometry(.42, 24).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: '#3a2030', transparent: true, opacity: .35, depthWrite: false })); m.add(d);
      this.scene.add(m); this.blob[w] = m;
    }
    this.resize(); addEventListener('resize', () => this.resize());
  }
  cam() { const c = new T.PerspectiveCamera(55, 1, .1, 400); c.position.set(0, 9, 18); c.look = V(0, 1, 0); return c; }
  resize() { this.r.setPixelRatio(this.ratio); this.r.setSize(innerWidth, innerHeight, false); }
  bind(game) { this.game = game; for (const w in this.cams) this.cams[w].fresh = true; for (const m of this.shotPool) m.visible = false; }
  mesh(geo, m, p, s = 1, r) { return part(this.scene, geo, m, p, s, r); }
  group(x, y, z) { const g = new T.Group(); g.position.set(x, y, z); this.scene.add(g); return g; }

  lights() {
    this.scene.add(new T.HemisphereLight('#fff1f4', '#b99a86', 1.9));
    const s = this.sun = new T.DirectionalLight('#ffe6bd', 2.7); s.castShadow = true; s.shadow.mapSize.setScalar(isTouch ? 1024 : 2048);
    Object.assign(s.shadow.camera, { left: -26, right: 26, top: 30, bottom: -26, near: 1, far: 100 }); s.shadow.bias = -.0004; s.shadow.normalBias = .035; s.shadow.radius = 3;
    this.scene.add(s, s.target);
  }
  sky() {
    const m = new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false,
      vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `varying vec3 d;void main(){float h=normalize(d).y;vec3 c=mix(vec3(1.,.80,.72),vec3(.55,.80,.98),smoothstep(-.05,.5,h));c=mix(vec3(1.,.90,.78),c,smoothstep(-.35,.08,h));gl_FragColor=vec4(c,1.);}` });
    this.dome = new T.Mesh(new T.SphereGeometry(300, 24, 16), m); this.dome.renderOrder = -1; this.scene.add(this.dome);
  }
  islands() {
    const grass = canvasTex(256, speckle('#8fd45f', ['#a5e276', '#7cc64f', '#b8ea86'], 500, 7), [.12, .12]);
    const dirt = canvasTex(256, speckle('#a9714b', ['#c08a60', '#8d5a3a', '#d6a57a'], 160, 12), [.15, .15]);
    this.M = { grass: mat('#fff', { map: grass, roughness: .95 }), dirt: mat('#fff', { map: dirt, roughness: 1 }), hedge: mat('#4fa548', { roughness: 1 }), wood: mat('#c08a55'), woodD: mat('#8e5f38'), cream: mat('#fff3df'), pink: mat('#ff8fb0'), red: mat('#f04848'), gold: mat('#ffc83d', { roughness: .35 }) };
    const world = (geo, x, z) => { const p = geo.attributes.position, n = geo.attributes.normal, u = geo.attributes.uv; for (let i = 0; i < p.count; i++) Math.abs(n.getY(i)) > .5 ? u.setXY(i, p.getX(i) + x, p.getZ(i) + z) : u.setXY(i, (Math.abs(n.getX(i)) > .5 ? p.getZ(i) + z : p.getX(i) + x), p.getY(i)); return geo; };
    const tufts = [], flowers = [];
    for (const i of L.ISLANDS) {
      const w = i.hx * 2, d = i.z0 - i.z1, z = (i.z0 + i.z1) / 2;
      this.mesh(world(rbox(w - .1, 9, d - .06, .25), 0, z), this.M.dirt, [0, i.top - 4.75, z]);
      this.mesh(world(rbox(w + .3, .9, d + .1, .3), 0, z), this.M.grass, [0, i.top - .45, z]);
      for (let k = 0; k < w * d / 40; k++) { const r = rr(1.8, 3.2), len = rr(4, 9); this.mesh(cone, this.M.dirt, [rr(-1, 1) * (i.hx - r), i.top - 9 - len / 2, z + rr(-1, 1) * (d / 2 - r)], [r, -len, r]).castShadow = false; }
      for (let k = 0; k < w * d * .9; k++) { const x = rr(-.96, .96) * i.hx, zz = z + rr(-.48, .48) * d; if (i.id === 'E' && Math.hypot(x, zz - L.ARENA.z) < 11.5) continue; (k % 9 ? tufts : flowers).push([x, i.top, zz]); }
    }
    const inst = (geo, m, list, fn) => { const o = new T.InstancedMesh(geo, m, list.length), d = new T.Object3D(); list.forEach((p, i) => { d.position.set(...p); d.rotation.set(0, rnd() * 6, 0); d.scale.setScalar(1); const c = fn(d, i, p); d.updateMatrix(); o.setMatrixAt(i, d.matrix); if (c) o.setColorAt(i, C(c)); }); o.receiveShadow = true; this.scene.add(o); return o; };
    inst(new T.ConeGeometry(.07, .34, 4).translate(0, .15, 0), mat('#fff', { roughness: 1 }), tufts, d => { d.scale.set(rr(.8, 1.6), rr(.6, 1.3), rr(.8, 1.6)); d.rotation.x = rr(-.3, .3); return ['#7cc94f', '#9be06a', '#69b846'][rnd() * 3 | 0]; });
    inst(new T.ConeGeometry(.025, .4, 4).translate(0, .2, 0), mat('#5ca848'), flowers, () => {});
    const petals = flowers.flatMap(f => [0, 1, 2, 3, 4].map(k => [f[0] + Math.cos(k * 1.257) * .1, f[1] + .42, f[2] + Math.sin(k * 1.257) * .1, k]));
    const cols = ['#ffffff', '#ffd0df', '#ffe58a', '#c9d6ff']; inst(new T.SphereGeometry(.075, 8, 6), mat('#fff'), petals.map(p => p.slice(0, 3)), (d, i) => { d.scale.set(1, .5, 1); return cols[(i / 5 | 0) % 4]; });
    inst(new T.SphereGeometry(.06, 8, 6), mat('#ffb52e'), flowers.map(f => [f[0], f[1] + .45, f[2]]), () => {});
    // 생울타리
    const leaves = []; for (const h of L.HEDGES) { const n = Math.ceil(Math.max(h[2], h[3]) * 2 / .7); for (let k = 0; k <= n; k++) { const f = k / n * 2 - 1; leaves.push([h[0] + (h[2] > h[3] ? f * h[2] : 0), h[4] + .55, h[1] + (h[3] > h[2] ? f * h[3] : 0)]); } }
    inst(new T.IcosahedronGeometry(.62, 2), mat('#fff', { roughness: 1 }), leaves, d => { d.scale.set(rr(.75, .95), rr(.95, 1.2), rr(.75, .95)); return ['#4fa548', '#5bb350', '#459a43'][rnd() * 3 | 0]; }).castShadow = true;
  }
  gadgets() {
    const M = this.M;
    // 통나무 (막대과자)
    this.mesh(rbox(L.LOG.hx * 2, 1, 1, .42), M.wood, [0, .5, L.LOG.z]); for (let i = -4; i <= 4; i++) this.mesh(rbox(.9, 1.06, 1.06, .44), mat(i % 2 ? '#ff9db8' : '#fff'), [i * 2, .5, L.LOG.z]);
    // 시소
    const s = this.seesaw = this.group(0, L.SEESAW.top - .15, L.SEESAW.z); part(s, rbox(8, .3, 2.2, .12), M.wood, [0, 0, 0], 1);
    const padG = new T.CylinderGeometry(.9, .9, .06, 32); part(s, padG, mat('#ff6f94'), [-3.2, .16, 0], 1); part(s, padG, mat('#5aa5f5'), [3.2, .16, 0], 1);
    this.mesh(cyl, M.red, [0, .32, L.SEESAW.z], [.42, 2, .42], [Math.PI / 2, 0, 0]);
    // 꽃 승강기
    this.lift = this.group(L.LIFT.x, 0, L.LIFT.z); part(this.lift, cyl, M.gold, [0, -.25, 0], [1.5, .5, 1.5]); this.petal = mat('#ff9fc0');
    for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2; part(this.lift, sph, this.petal, [Math.cos(a) * 1.55, -.28, Math.sin(a) * 1.55], [.62, .2, .5], [0, -a, 0]); }
    this.stem = this.mesh(cyl, mat('#58a845'), [L.LIFT.x, 0, L.LIFT.z], [.22, 1, .22]);
    // 종
    this.bell = this.group(L.BELL.x, L.BELL.y, L.BELL.z); this.mesh(cyl, M.woodD, [L.BELL.x - .9, L.H + 1.8, L.BELL.z], [.1, 3.7, .1]); this.mesh(rbox(1.4, .18, .18, .08), M.woodD, [L.BELL.x - .4, L.H + 3.6, L.BELL.z]);
    part(this.bell, new T.LatheGeometry([[0, .75], [.22, .72], [.38, .5], [.44, 0], [.62, -.3], [.58, -.32], [0, -.2]].map(p => new T.Vector2(...p)), 28), M.gold, [0, 0, 0], 1); part(this.bell, sph, M.red, [0, -.36, 0], .16);
    // 저울
    this.plates = L.PLATES.map(q => { const g = this.group(q.x, L.H, q.z); part(g, cyl, M.cream, [0, .03, 0], [1.7, .1, 1.7]); const top = part(g, cyl, mat('#ff7a9c', { emissive: '#ff3d70', emissiveIntensity: 0 }), [0, .14, 0], [1.4, .16, 1.4]); const k = part(top, heartGeo, M.cream, [0, .6, 0], [.4, .35, .3], [-Math.PI / 2, 0, 0]); k.scale.set(.45, .45, .4); return top; });
    // 잎사귀
    this.leaf = L.LEAVES.map(z => { const g = this.group(L.LEAF_X, -4, z), m = mat('#66c45a'); part(g, new T.CylinderGeometry(1.42, 1.25, .28, 28, 1, false, .22, Math.PI * 2 - .44), m, [0, .06, 0], 1); for (let i = 1; i < 6; i++) part(g, box, mat('#8ddb78'), [Math.sin(i * 1.05) * .65, .21, Math.cos(i * 1.05) * .65], [.05, .02, 1.2], [0, i * 1.05, 0]).castShadow = false; part(g, cyl, mat('#4c9a43'), [0, -5, 0], [.12, 10, .12]); return g; });
    // 흙벽과 과녁
    this.mesh(rbox(1.2, 11, 23.8, .3), M.dirt, [L.SPOT_X - .6, 5, -60]); this.mesh(rbox(1.5, .6, 24, .25), M.grass, [L.SPOT_X - .6, 10.5, -60]);
    this.spots = L.SPOTS.map(q => { const g = this.group(L.SPOT_X + .05, q.top - .3, q.z); [['#ff5d5d', .85], ['#fff', .62], ['#ff5d5d', .38]].forEach(([c, r], i) => part(g, cyl, mat(c), [i * .03, 0, 0], [r, .08, r], [0, 0, Math.PI / 2]));
      return g; });
    this.bigC = L.SPOTS.map(q => { const g = this.group(L.SPOT_X + 1.9, q.top - .42, q.z), m = mat('#ff8a2b'); part(g, new T.CylinderGeometry(.8, .42, 3.4, 20), m, [-.1, 0, 0], [.52, 1, 1.05], [0, 0, -Math.PI / 2]); for (let i = 0; i < 4; i++) part(g, new T.TorusGeometry(.62, .03, 6, 20), mat('#e57212'), [-1.1 + i * .75, 0, 0], [1.02 + i * .1, .62 + i * .05, 1], [0, Math.PI / 2, 0]).scale.set(1 + i * .13, .56 + i * .05, 1); for (const k of [-1, 0, 1]) part(g, cone, mat('#5fb84a'), [2, .1, k * .3], [.16, 1, .16], [k * .5, 0, -1.3]); return g; });
    // 하트 문
    this.gate = this.group(0, L.H, L.GATE_Z); for (let i = -6; i <= 6; i++) { part(this.gate, rbox(1.36, 7.4 + (i % 2 ? 0 : .6), .8, .3), mat(i % 2 ? '#ffc2d1' : '#fff3e6'), [i * 1.41, 3.6, 0], 1); }
    this.gateHeart = part(this.gate, heartGeo, mat('#ff4d78', { emissive: '#ff2d60', emissiveIntensity: .2 }), [0, 4, .7], 1.5);
    this.pads = {}; for (const w of ['pig', 'rabbit']) { const q = L.PADS[w], g = this.group(q.x, L.H, q.z), c = w === 'pig' ? '#ff6f94' : '#5aa5f5'; part(g, cyl, M.cream, [0, .04, 0], [1.75, .1, 1.75]); const h = part(g, heartGeo, mat(c, { emissive: c, emissiveIntensity: .1 }), [0, .1, 0], [1, 1, .3], [-Math.PI / 2, 0, 0]); this.pads[w] = h; }
    // 딸기
    this.berry = L.BERRIES.map(b => { const g = this.group(...b); g.add(makeStrawberry(1.1)); return g; });
    this.heals = L.HEALS.map(b => { const g = this.group(...b), k = makeStrawberry(1.5); g.add(k); part(g, heartGeo, mat('#ff4d78', { emissive: '#ff2d60', emissiveIntensity: .6 }), [0, 1.45, 0], .55); part(g, cyl, mat('#fff6ea'), [0, -.96, 0], [1, .06, 1]); return g; });
    this.cake = makeCake(); this.cake.root.position.set(L.ARENA.x, L.H + .1, L.ARENA.z); this.cake.root.visible = false; this.scene.add(this.cake.root); this.feastT = 0;
    // 조준 표시
    this.aim = new T.Mesh(new T.TorusGeometry(1.05, .07, 8, 40), new T.MeshBasicMaterial({ color: '#fff04d', depthTest: false, transparent: true })); this.aim.renderOrder = 5; this.scene.add(this.aim);
    this.shotPool = Array.from({ length: 8 }, () => { const c = makeCarrot(); c.visible = false; this.scene.add(c); return c; });
  }
  river() {
    this.milk = new T.ShaderMaterial({ uniforms: { t: { value: 0 }, fogColor: { value: C('#ffd9c9') } }, transparent: true,
      vertexShader: 'varying vec3 w;varying float d;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;vec4 v=viewMatrix*p;d=-v.z;gl_Position=projectionMatrix*v;}',
      fragmentShader: `uniform float t;uniform vec3 fogColor;varying vec3 w;varying float d;
        float n(vec2 p){return sin(p.x*1.1+t*.9+sin(p.y*.7+t*.5))*sin(p.y*.9-t*1.3+sin(p.x*.8));}
        void main(){float a=n(w.xz*.8),b=n(w.xz*1.9+7.);float f=smoothstep(.62,.7,a*.6+b*.5+.12*sin(w.z*3.+t*2.));
        vec3 c=mix(vec3(.98,.60,.70),vec3(1.,.74,.80),a*.5+.5);c=mix(c,vec3(1.,.95,.96),f);c=mix(c,vec3(1.),smoothstep(12.2,13.,abs(w.x))*.7);
        c=mix(c,fogColor,smoothstep(45.,150.,d));gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
        }` });
    const m = new T.Mesh(new T.BoxGeometry(26.6, 3, 66), this.milk); m.position.set(0, L.MILK_Y - 1.5, -128.5); this.scene.add(m);
    for (const s of [-1, 1]) for (let i = 0; i < 17; i++) this.mesh(rbox(1.3, 1.5, 3.7, .35), mat(i % 2 ? '#e2a767' : '#f0c088'), [s * 13.7, L.MILK_Y - .1, -98 - i * 3.9], 1, [0, rr(-.05, .05), 0]);
    const g = this.raft = this.group(0, L.RAFT.top, L.RAFT.startZ), waf = mat('#e9a94f'), dk = mat('#c98434'), h = L.RAFT.h;
    part(g, rbox(h * 2, .45, h * 2, .2), dk, [0, -.32, 0], 1);
    for (let i = 0; i <= 5; i++) { const o = -h + .2 + i * (h * 2 - .4) / 5; part(g, rbox(.34, .3, h * 2, .1), waf, [o, -.15, 0], 1); part(g, rbox(h * 2, .3, .34, .1), waf, [0, -.151, o], 1); }
    this.leanDot = part(g, heartGeo, mat('#ff4d78', { emissive: '#ff2d60', emissiveIntensity: .5 }), [0, .1, 0], [.3, .3, .2], [-Math.PI / 2, 0, 0]);
    for (const [x, z, r] of L.ROCKS) for (let k = 0; k < 3; k++) { this.mesh(new T.CylinderGeometry(r - k * .15, r - k * .15, .75, 28), mat(k % 2 ? '#fff0dc' : '#8a5638'), [x + rr(-.1, .1), L.MILK_Y - .1 + k * .6, z]); if (k === 2) for (let c = 0; c < 7; c++) this.mesh(sph, mat('#4b2c1d'), [x + rr(-.6, .6) * r, L.MILK_Y + 1.5, z + rr(-.6, .6) * r], [.17, .1, .17]); }
    this.ducks = L.DUCKS.map(d => { const g = this.group(0, L.MILK_Y, d.z), y = mat('#ffd83d', { roughness: .35 }); part(g, sph, y, [0, .4, 0], [1.35, .85, 1.05]); part(g, sph, y, [.75, 1.45, 0], .68); part(g, cone, mat('#ff8a2b'), [1.5, 1.4, 0], [.25, .55, .35], [0, 0, -Math.PI / 2]); part(g, cone, y, [-1.2, .8, 0], [.4, .9, .5], [0, 0, .9]); for (const s of [-1, 1]) part(g, sph, mat('#2a1c22'), [1.15, 1.65, s * .4], .1); return g; });
  }
  arena() {
    const cloth = canvasTex(256, (g, s) => { g.fillStyle = '#fff7ef'; g.fillRect(0, 0, s, s); g.fillStyle = 'rgba(240,72,84,.55)'; for (let i = 0; i < 4; i++) { g.fillRect(i * s / 4, 0, s / 8, s); g.fillRect(0, i * s / 4, s, s / 8); } }, [4, 4]);
    this.mesh(new T.CylinderGeometry(11.6, 11.6, .12, 64), mat('#fff', { map: cloth, roughness: 1 }), [0, L.H + .0, L.ARENA.z]);
    for (const h of L.HOLES) { this.mesh(new T.TorusGeometry(1.75, .35, 10, 32), this.M.dirt, [h.x, L.H + .05, h.z], [1, 1, .7], [Math.PI / 2, 0, 0]); this.mesh(new T.CircleGeometry(1.7, 32), new T.MeshBasicMaterial({ color: '#3a241a' }), [h.x, L.H + .09, h.z], 1, [-Math.PI / 2, 0, 0]); }
    this.mole = makeMole(); this.scene.add(this.mole.root);
    this.ringM = Array.from({ length: 3 }, () => { const m = new T.Mesh(new T.TorusGeometry(1, .22, 8, 72).rotateX(Math.PI / 2), mat('#ff7a4a', { emissive: '#ff4a1c', emissiveIntensity: .8 })); m.visible = false; this.scene.add(m); return m; });
    this.ballM = Array.from({ length: 6 }, () => { const b = new T.Mesh(new T.IcosahedronGeometry(.5, 1), mat('#7a4a30')); b.castShadow = true; const s = new T.Mesh(new T.RingGeometry(1.1, 1.45, 40).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: '#ff3030', transparent: true, opacity: .75, depthWrite: false })); b.visible = s.visible = false; this.scene.add(b, s); return { b, s }; });
    // 엔딩 소풍 바구니
    const k = this.basket = this.group(L.ARENA.x, L.H, L.ARENA.z), M = this.M;
    part(k, new T.CylinderGeometry(1, .8, .9, 28), M.wood, [0, .5, 0], 1); part(k, new T.TorusGeometry(.95, .09, 8, 28, Math.PI), M.woodD, [0, .95, 0], 1); part(k, new T.TorusGeometry(1, .1, 8, 32), M.woodD, [0, .95, 0], 1, [Math.PI / 2, 0, 0]);
    for (const [x, z, c] of [[-.4, .3, '#ff4d5e'], [.4, .3, '#ffc83d'], [0, -.4, '#8fd45f'], [.1, .1, '#ff9db8']]) part(k, sph, mat(c), [x, 1.1, z], .36);
    this.bigHeart = part(k, heartGeo, mat('#ff4d78', { emissive: '#ff2d60', emissiveIntensity: .5 }), [0, 3.4, 0], 1);
  }
  scenery() {
    const cloudM = new T.MeshStandardMaterial({ color: '#fff', roughness: 1, emissive: '#ffe2dc', emissiveIntensity: .35 }); this.clouds = [];
    for (let i = 0; i < 34; i++) { const g = this.group((i % 2 ? 1 : -1) * rr(24, 80), rr(-16, 26), 30 - i * 7.5); for (let k = 0; k < 5; k++) part(g, sph, cloudM, [k * 2.2 - 4.4, rr(-.4, .6), rr(-1, 1)], [rr(1.8, 3), rr(1.2, 2), rr(1.5, 2.4)]).castShadow = false; g.scale.setScalar(rr(.7, 1.6)); this.clouds.push(g); }
    const side = (i, x) => (i % 2 ? 1 : -1) * x, floatG = (x, y, z, s) => { const g = this.group(x, y, z); g.scale.setScalar(s); g.rotation.y = rr(0, 6); part(g, new T.CylinderGeometry(3, 2.6, .7, 24), this.M.grass, [0, -.35, 0], 1); part(g, cone, this.M.dirt, [0, -2.6, 0], [2.6, -4.2, 2.6]); return g; };
    for (let i = 0; i < 26; i++) {
      const g = floatG(side(i, rr(20, 36)), rr(-6, 9), 12 - i * 8.6, rr(1, 2)), kind = i % 6;
      if (kind === 0) { part(g, new T.LatheGeometry([[0, 0], [.7, .5], [1.5, 2], [1.4, 3], [.7, 3.5], [0, 3.5]].map(p => new T.Vector2(...p)), 24), mat('#ff4358', { roughness: .4 }), [0, 0, 0], 1); for (let k = 0; k < 7; k++) part(g, cone, mat('#4fae45'), [Math.sin(k * .9) * .7, 3.5, Math.cos(k * .9) * .7], [.35, 1.2, .15], [1.2 * Math.cos(k * .9), 0, -1.2 * Math.sin(k * .9)]); for (let k = 0; k < 20; k++) { const y = .9 + (k % 4) * .62, r = [.98, 1.27, 1.5, 1.45][k % 4], a = k * 1.3; part(g, sph, mat('#ffe08a'), [Math.cos(a) * r, y, Math.sin(a) * r], [.07, .11, .07]); } }
      else if (kind === 1) for (const [x, z, s] of [[0, 0, 1.4], [1.5, .8, .8], [-1.3, 1, .6]]) { part(g, cyl, this.M.cream, [x, s, z], [.35 * s, 2 * s, .35 * s]); part(g, new T.SphereGeometry(1, 24, 12, 0, 7, 0, Math.PI / 2), mat('#ff5f6d'), [x, 1.8 * s, z], [1.3 * s, 1.1 * s, 1.3 * s]); for (let k = 0; k < 6; k++) part(g, sph, this.M.cream, [x + Math.cos(k * 1.05) * .85 * s, 2.55 * s, z + Math.sin(k * 1.05) * .85 * s], [.2 * s, .12 * s, .2 * s]); }
      else if (kind === 2) ['#ffb3c7', '#b9e3c6', '#ffe19a', '#cdb9f2'].forEach((c, k) => { part(g, cyl, mat(c), [rr(-.15, .15), .5 + k * 1.15, 0], [1.6, .38, 1.6]); part(g, cyl, this.M.cream, [0, .85 + k * 1.15, 0], [1.45, .34, 1.45]); });
      else if (kind === 3) { part(g, cyl, this.M.woodD, [0, 1, 0], [.35, 2.4, .35]); for (const [x, y, z, s] of [[0, 3.2, 0, 1.6], [1, 2.6, .5, 1], [-1, 2.7, .2, 1.1], [.1, 2.7, -1, 1]]) part(g, new T.IcosahedronGeometry(1, 2), mat('#6cc25a', { roughness: 1 }), [x, y, z], s); }
      else if (kind === 4) { part(g, new T.TorusGeometry(1.5, .72, 16, 36), mat('#e2a05a'), [0, 1.9, 0], 1); part(g, new T.TorusGeometry(1.5, .66, 16, 36), mat('#ff9dbd', { roughness: .4 }), [0, 1.9, .14], 1); for (let k = 0; k < 18; k++) part(g, box, mat(['#fff', '#ffe14d', '#7fd3ff'][k % 3]), [Math.cos(k * .35) * (1.5 + (k % 3 - 1) * .3), 1.9 + Math.sin(k * .35) * (1.5 + (k % 3 - 1) * .3), .8], [.09, .26, .08], [0, 0, k]); }
      else { const m = mat('#d8ecff', { roughness: .3 }); part(g, new T.LatheGeometry([[.7, 0], [1.3, .5], [1.7, 1.8], [1.6, 1.8], [1.2, .6], [0, .3]].map(p => new T.Vector2(...p)), 28), m, [0, 0, 0], 1); part(g, new T.TorusGeometry(.55, .14, 10, 24), m, [1.8, 1, 0], 1); part(g, cyl, mat('#b06a3a', { roughness: .2 }), [0, 1.5, 0], [1.5, .05, 1.5]); }
      g.traverse(o => { o.castShadow = false; });
    }
  }
  effects() {
    const N = 420, mk = (geo, n, m) => { const o = new T.InstancedMesh(geo, m, n); o.frustumCulled = false; o.instanceMatrix.setUsage(T.DynamicDrawUsage); const z = new T.Matrix4().makeScale(0, 0, 0); for (let i = 0; i < n; i++) { o.setMatrixAt(i, z); o.setColorAt(i, C('#fff')); } this.scene.add(o); return { o, n, i: 0, p: Array(n).fill(null) }; };
    this.puffs = mk(new T.SphereGeometry(1, 8, 6), N, new T.MeshBasicMaterial()); this.hearts = mk(heartGeo, 120, new T.MeshBasicMaterial());
    this.dummy = new T.Object3D();
  }
  burst(sys, n, x, y, z, o) {
    const cols = o.c.map(C);
    for (let k = 0; k < n; k++) {
      const a = Math.random() * 6.283, s = (o.s || 4) * (.4 + Math.random() * .6), i = sys.i = (sys.i + 1) % sys.n;
      sys.p[i] = { x, y, z, vx: Math.cos(a) * s, vy: (o.up || 3) * (.4 + Math.random() * .8), vz: Math.sin(a) * s, g: o.g ?? 9, a: 0, T: (o.T || .7) * (.7 + Math.random() * .6), r: (o.r || .16) * (.6 + Math.random() * .8), rot: a };
      sys.o.setColorAt(i, cols[k % cols.length]);
    } sys.o.instanceColor.needsUpdate = true;
  }
  tick(sys, dt) {
    const d = this.dummy;
    for (let i = 0; i < sys.n; i++) {
      const p = sys.p[i]; if (!p) continue;
      p.a += dt; p.vy -= p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.vx *= 1 - dt * 2; p.vz *= 1 - dt * 2;
      const k = p.a / p.T; d.position.set(p.x, p.y, p.z); d.rotation.set(0, Math.sin(p.rot + p.a * 3) * .6, 0); d.scale.setScalar(k >= 1 ? 0 : p.r * Math.min(1, (1 - k) * 2)); d.updateMatrix(); sys.o.setMatrixAt(i, d.matrix); if (k >= 1) sys.p[i] = null;
    } sys.o.instanceMatrix.needsUpdate = true;
  }
  event(e) {
    const P = this.puffs, Ht = this.hearts, dust = ['#fff6e8', '#e9d5b8', '#d8f0b8'], g = this.game;
    const near = (x, z) => g.locals.some(w => Math.hypot(g.players[w].x - x, g.players[w].z - z) < 25);
    if (e.k === 'jump' && e.d) this.burst(P, 10, e.x, e.y, e.z, { c: ['#fff', '#bfe0ff'], s: 3, up: .5, g: 2, r: .13, T: .4 });
    if (e.k === 'land') this.burst(P, 7, e.x, e.y + .1, e.z, { c: dust, s: 3, up: 1, r: .13, T: .4 });
    if (e.k === 'slam') { this.burst(P, 26, e.x, e.y + .15, e.z, { c: dust, s: 9, up: 3, r: .24, T: .6 }); if (near(e.x, e.z)) this.shake = .35; }
    if (e.k === 'launch') { const r = g.players.rabbit; this.burst(P, 24, r.x, r.y, r.z, { c: ['#fff', '#ffe58a', '#bfe0ff'], s: 3, up: 9, r: .2 }); }
    if (e.k === 'berry') { const b = L.BERRIES[e.i]; this.burst(P, 14, ...b, { c: ['#ff4358', '#ffe58a', '#fff'], s: 4, up: 4, r: .12 }); }
    if (e.k === 'heal') { const b = L.HEALS[e.i]; this.burst(P, 14, ...b, { c: ['#ff4358', '#ffe58a', '#fff'], s: 4, up: 4, r: .12 }); this.burst(Ht, 6, b[0], b[1] + 1, b[2], { c: ['#ff4d78', '#ff9dbd'], s: 1.6, up: 3, g: -.5, r: .22, T: 1.2 }); }
    if (e.k === 'hit') this.burst(P, 14, e.x, e.y, e.z, { c: ['#ff8a2b', '#ffd28a', '#c98b4e'], s: 4, up: 3, r: .14 });
    if (e.k === 'die') this.burst(P, 34, e.x, Math.max(e.y, e.milk ? L.MILK_Y : e.y), e.z, { c: e.milk ? ['#ffb9c8', '#fff'] : ['#fff', '#ffd0df'], s: 4, up: 9, r: .22, T: .9 });
    if (e.k === 'spawn') this.burst(P, 20, e.x, e.y, e.z, { c: ['#fff', '#ffe58a'], s: 4, up: 2, g: 0, r: .14 });
    if (e.k === 'emote') { const p = g.players[e.who]; this.burst(Ht, 7, p.x, p.y + 2, p.z, { c: ['#ff4d78', '#ff9dbd'], s: 1.6, up: 2.6, g: -.5, r: .2, T: 1.3 }); }
    if (e.k === 'ouch') { this.burst(P, 14, e.x, e.y + 1, e.z, { c: ['#ff5d5d', '#fff'], s: 5, up: 4, r: .14 }); this.shake = .25; }
    if (e.k === 'bump') { this.burst(P, 26, e.x, L.MILK_Y + .3, e.z, { c: ['#ffc2d1', '#fff'], s: 5, up: 6, r: .2 }); this.shake = .3; }
    if (e.k === 'splat') this.burst(P, 18, e.x, e.y + .2, e.z, { c: ['#7a4a30', '#a9714b'], s: 6, up: 4, r: .18 });
    if (e.k === 'gate') this.burst(Ht, 40, 0, L.H + 4, L.GATE_Z + 1, { c: ['#ff4d78', '#ff9dbd', '#fff'], s: 7, up: 6, g: 4, r: .32, T: 1.6 });
    if (e.k === 'boss') {
      if (e.m === 'up') { this.burst(P, 30, e.x, L.H, e.z, { c: ['#7a4a30', '#a9714b', '#d6a57a'], s: 6, up: 8, r: .28 }); this.shake = .25; }
      if (e.m === 'dizzy') this.burst(P, 20, e.x, L.H + 3, e.z, { c: ['#ffc928', '#fff'], s: 6, up: 5, r: .18 });
      if (e.m === 'hurt') { this.burst(P, 34, e.x, L.H + 1.5, e.z, { c: ['#ffe14d', '#ff8a2b', '#fff'], s: 9, up: 7, r: .26 }); this.shake = .5; }
      if (e.m === 'clang') this.burst(P, 12, e.x, L.H + 3, e.z, { c: ['#ffe14d', '#fff'], s: 6, up: 3, r: .1 });
      if (e.m === 'dead') { this.burst(this.hearts, 60, 0, L.H + 2, L.ARENA.z, { c: ['#ff4d78', '#ff9dbd', '#ffe14d'], s: 9, up: 9, g: 4, r: .34, T: 2 }); this.shake = .6; }
    }
  }

  sync(dt) {
    const g = this.game, w = g.world, s = w.s, t = this.t, B = w.byId;
    // 딸기를 모두 모은 엔딩: 둘이 케이크를 나눠 먹는다
    const feast = this.feast = !!s.win && allBerries(s), eaten = this.eaten || 0; this.feastT = feast ? this.feastT + dt : 0;
    this.eaten = feast ? Math.min(6, Math.max(0, Math.floor((this.feastT - 1.4) / .8) + 1)) : 0; this.cake.root.visible = feast;
    if (feast) {
      const k = Math.min(1, this.feastT * 1.6), y = k < 1 ? 1 - k : 0; this.cake.root.position.y = L.H + .1 + y * y * 6; this.cake.root.scale.setScalar(1 + Math.sin(Math.min(1, Math.max(0, this.feastT - .62) * 2.5) * Math.PI) * .12);
      this.cake.slices.forEach((o, i) => { o.visible = EAT.indexOf(i) < 0 || EAT.indexOf(i) >= this.eaten; });
      if (this.eaten > eaten) { this.burst(this.puffs, 12, eaten % 2 ? .9 : -.9, L.H + 1.3, L.ARENA.z + .5, { c: ['#fff6ea', '#ff6b85', '#f3c987'], s: 2.4, up: 3, r: .09, T: .6 }); this.onBite?.(); }
    }
    for (const who of ['pig', 'rabbit']) {
      const p = feast ? { ...g.players[who], ...FEAST[who], eat: this.feastT > 1 && this.feastT < 6.6, emoteT: this.feastT >= 6.6 ? 1 : 0 } : g.players[who], c = this.ch[who];
      c.root.visible = !p.dead && !(p.inv > 0 && p.hp < 3 && Math.sin(t * 40) > .3);
      c.root.position.set(p.x, p.y, p.z); c.root.rotation.y = p.yaw; animate(c, p, dt, t);
      let gy = -99; for (const o of w.solids) if (o.on && Math.abs(p.x - o.x) < o.hx + .1 && Math.abs(p.z - o.z) < o.hz + .1) { const y = o.y + o.hy + (o.slope ? o.slope * (p.x - o.x) : 0); if (y <= p.y + .3 && y > gy) gy = y; }
      const b = this.blob[who]; b.visible = gy > -20 && !p.dead; b.position.set(p.x, gy + (gy > 6 && p.z < -167 ? .1 : .04), p.z); b.rotation.z = p.ride === 'seesaw' ? Math.atan(B.seesaw.slope) : 0;
      const f = Math.max(.45, 1 - (p.y - gy) * .06); b.scale.setScalar(f * (who === 'pig' ? 1.35 : 1.05));
      if (p.ride && Math.hypot(p.vx, p.vz) > 5 && Math.random() < dt * 14) this.burst(this.puffs, 1, p.x, p.y + .1, p.z, { c: ['#fff6e8'], s: .6, up: 1, g: 0, r: .11, T: .4 });
    }
    this.seesaw.rotation.z = Math.atan(B.seesaw.slope);
    this.lift.position.y = s.liftY; this.stem.scale.y = Math.max(.1, s.liftY + 3); this.stem.position.y = (s.liftY - 3) / 2 - .4; this.petal.color.set(s.liftOn ? '#ff7fae' : '#c9b3b8');
    this.bell.rotation.z = s.liftOn ? Math.sin(t * 9) * .12 : Math.sin(t * 2) * .04;
    this.plates.forEach((p, i) => { const on = s.plate === i + 1; p.position.y += ((on ? .06 : .14) - p.position.y) * Math.min(1, dt * 14); p.material.emissiveIntensity = on ? .7 : .12 + Math.sin(t * 3) * .1; });
    this.leaf.forEach((l, i) => { const o = B['leaf' + i]; l.position.y = o.y; l.rotation.y = Math.sin(t + i) * .1; });
    this.bigC.forEach((c, i) => { const k = s.carrots[i]; c.visible = k > 0 && (k > 3.5 || Math.sin(k * 22) > -.4); c.rotation.x = k < 3.5 && k > 0 ? Math.sin(t * 30) * .04 : 0; const pop = Math.min(1, (L.CARROT_LIFE - k) * 7); c.scale.setScalar(.3 + pop * .7); });
    this.gate.position.y = L.H - s.gate * 8.8; this.gate.visible = s.gate < 1; this.gateHeart.scale.setScalar(1.5 + Math.sin(t * 5) * .08);
    for (const k in this.pads) { const q = L.PADS[k], p = g.players[k], on = Math.hypot(p.x - q.x, p.z - q.z) < 1.8 && p.y > 6; this.pads[k].material.emissiveIntensity = on ? .9 : .1; this.pads[k].scale.set(1, 1, .3).multiplyScalar(on ? 1.1 + Math.sin(t * 7) * .08 : 1); }
    this.berry.forEach((b, i) => { b.visible = !(s.berries >> i & 1); b.rotation.y = t * 2 + i; b.position.y = L.BERRIES[i][1] + Math.sin(t * 2.5 + i) * .12; });
    // 뗏목: 무게가 실린 쪽으로 기운다
    let lx = 0, lz = 0; for (const p of Object.values(g.players)) if (p.ride === 'raft') { lx += p.x - s.raft.x; lz += p.z - s.raft.z; }
    this.raft.position.set(s.raft.x, L.RAFT.top + Math.sin(t * 2) * .03, s.raft.z); const kr = Math.min(1, dt * 6); this.raft.rotation.z += (-lx * .011 - this.raft.rotation.z) * kr; this.raft.rotation.x += (lz * .011 - this.raft.rotation.x) * kr; this.leanDot.position.x = lx / 2; this.leanDot.position.z = lz / 2; this.leanDot.visible = !s.docked;
    if (Math.hypot(s.raft.vx, s.raft.vz) > 1.5 && Math.random() < dt * 20) this.burst(this.puffs, 1, s.raft.x + (Math.random() - .5) * 5, L.MILK_Y, s.raft.z + 2.9, { c: ['#fff', '#ffd6df'], s: 1, up: 1.6, r: .18, T: .7 });
    this.ducks.forEach((d, i) => { const q = L.DUCKS[i], x = L.duckX(q, s.t), dir = Math.cos(s.t * q.sp) * q.sp > 0 ? 0 : Math.PI; d.position.set(x, L.MILK_Y + Math.sin(t * 3 + i) * .08, q.z); d.rotation.y += (dir - d.rotation.y) * Math.min(1, dt * 4); d.rotation.z = Math.sin(t * 3) * .06; });
    this.milk.uniforms.t.value = t;
    this.boss(s.boss, dt, t, g);
    this.shotPool.forEach((c, i) => { const q = g.shots[i]; c.visible = !!q; if (!q) return; const k = Math.min(1, q.a / q.T); c.position.set(q.x + (q.tx - q.x) * k, q.y + (q.ty - q.y) * k + Math.sin(k * Math.PI) * q.T * .8, q.z + (q.tz - q.z) * k); c.lookAt(q.tx, q.ty, q.tz); c.scale.setScalar(1 + k * .5); });
    this.ballM.forEach(({ b, s: sh }, i) => { const q = g.balls[i]; b.visible = sh.visible = !!q; if (!q) return; const k = Math.min(1, q.a / q.T); b.position.set(q.x + (q.tx - q.x) * k, L.H + 2.4 * (1 - k) + Math.sin(k * Math.PI) * 4.5, q.z + (q.tz - q.z) * k); b.rotation.set(t * 8, t * 6, 0); sh.position.set(q.tx, L.H + .13, q.tz); sh.scale.setScalar(1.6 - k * .5); });
    this.ringM.forEach((m, i) => { const q = g.rings[i]; m.visible = !!q; if (q) { m.position.set(q.x, L.H + .2, q.z); m.scale.set(q.r, 1, q.r); } });
    const fight = s.boss.st !== 'sleep' && s.boss.st !== 'dead';
    this.heals.forEach((b, i) => { b.visible = fight && !(s.heals[i] > 0); b.children[0].rotation.y = t * 2; b.children[1].rotation.y = Math.sin(t * 2) * .4; b.children[1].position.y = 1.45 + Math.sin(t * 4) * .1; });
    this.basket.visible = s.boss.st === 'dead' && !feast; this.bigHeart.rotation.y = t * 1.5; this.bigHeart.position.y = 3.2 + Math.sin(t * 2) * .2;
    if (s.win && Math.random() < dt * 9) this.burst(this.hearts, 5, (Math.random() - .5) * 16, L.H + 5, L.ARENA.z + (Math.random() - .5) * 10, { c: ['#ff4d78', '#ff9dbd', '#ffe14d', '#9fd6ff'], s: 4, up: 6, g: 4, r: .28, T: 1.8 });
    this.clouds.forEach((c, i) => { c.position.x += dt * (.2 + i % 3 * .15); if (c.position.x > 90) c.position.x = -90; });
    this.tick(this.puffs, dt); this.tick(this.hearts, dt);
  }
  boss(b, dt, t, g) {
    const m = this.mole, h = L.HOLES[b.hole], up = b.st === 'up' || b.st === 'dizzy' || b.st === 'hurt';
    if (up || m.root.position.y > L.H - 3) if (up) m.root.position.x = h.x, m.root.position.z = h.z;
    const ty = b.st === 'up' || b.st === 'dizzy' ? 0 : b.st === 'hurt' ? (b.t < 1 ? -.5 : -5) : -5;
    m.y = (m.y ?? -5) + (ty - (m.y ?? -5)) * Math.min(1, dt * 11); m.root.position.y = L.H + m.y; m.root.visible = m.y > -4.8;
    let p = g.players.pig, q = g.players.rabbit; const tx = (p.x + q.x) / 2 - m.root.position.x, tz = (p.z + q.z) / 2 - m.root.position.z; let d = Math.atan2(tx, tz) - m.root.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); if (b.st === 'up') m.root.rotation.y += d * Math.min(1, dt * 6);
    const diz = b.st === 'dizzy' || b.st === 'hurt'; m.helmet.visible = !diz; m.stars.visible = diz; m.stars.rotation.y = t * 4;
    m.body.rotation.z = diz ? Math.sin(t * 5) * .18 : 0; const sq = b.st === 'hurt' ? .55 : 1 + Math.sin(t * 6) * .025; m.body.scale.set(1 + (1 - sq) * .6, sq, 1 + (1 - sq) * .6);
    m.arms.forEach((a, i) => { a.rotation.x = diz ? .6 : -.5 + Math.sin(t * 7 + i * 3) * .5; }); m.eyes.forEach(e => { e.rotation.z = diz ? t * 9 : 0; }); m.brows.forEach((o, i) => { o.rotation.z = (i ? 1 : -1) * (diz ? -.4 : .4); });
    if (b.st === 'under' && Math.random() < dt * 25) this.burst(this.puffs, 2, h.x + (Math.random() - .5) * 2, L.H, h.z + (Math.random() - .5) * 2, { c: ['#a9714b', '#7a4a30'], s: 1.5, up: 3, r: .2, T: .5 });
  }
  follow(who, dt, aspect) {
    const c = this.cams[who], p = this.game.players[who], s = this.game.world.s, arena = p.z < -164, raft = p.z < -95 && p.z > -161;
    const wide = aspect > 1.2 ? .85 : 1.08, far = (arena ? 15 : raft ? 13.5 : 11) * wide, hi = (arena ? 11 : raft ? 9.5 : 6.8) * wide;
    const base = V(p.x * (arena ? .8 : .85), Math.max(p.y, p.z < -33 ? 3 : -2), p.z), look = V(base.x, base.y + 1.2, base.z - (arena ? 3 : 4.5));
    const pos = V(base.x, base.y + hi, base.z + far);
    // 토끼가 건너편에서 뒤돌아 던질 때: 과녁과 건너오는 돼지가 모두 보이도록 카메라를 뒤로 뺀다
    if (who === 'rabbit' && p.z < -70.5 && p.z > -79 && this.game.players.pig.z > -71.5) { pos.set(1, L.H + 14, -40); aspect > 1.2 ? look.set(-1.5, L.H + 1, -66) : look.set(-2.5, L.H - 1, -63); }
    c.far0 = c.far0 || 0; const k = c.fresh ? 1 : 1 - Math.exp(-dt * 9), ky = c.fresh ? 1 : 1 - Math.exp(-dt * 5); c.fresh = false;
    c.position.x += (pos.x - c.position.x) * k; c.position.z += (pos.z - c.position.z) * k; c.position.y += (pos.y - c.position.y) * ky;
    c.look.x += (look.x - c.look.x) * k; c.look.z += (look.z - c.look.z) * k; c.look.y += (look.y - c.look.y) * ky;
    c.lookAt(c.look); const q = this.shake * .5; if (q > 0) { c.position.x += (Math.random() - .5) * q; c.position.y += (Math.random() - .5) * q; }
    c.fov = aspect > 1.2 ? 50 : 62;
  }
  light(x, y, z) { this.sun.target.position.set(x, y, z - 5); this.sun.position.set(x + 20, y + 42, z + 17); this.sun.target.updateMatrixWorld(); }

  /** views: 왼쪽부터 그릴 캐릭터 목록. 빈 배열이면 메뉴 화면 */
  render(dt, views) {
    this.t += dt; this.shake = Math.max(0, this.shake - dt); this.sync(dt);
    const r = this.r, W = innerWidth, H = innerHeight, n = views.length || 1, w = W / n;
    // 느린 컴퓨터에서는 해상도를 자동으로 낮춰 조작감을 지킨다
    if (dt > .024 && dt < .2) this.slow++; else this.slow = Math.max(0, this.slow - 1.5);
    if (this.slow > 90 && this.ratio > (isTouch ? 1 : .6)) { this.ratio *= .82; this.slow = 0; this.resize(); }
    r.setScissorTest(true); r.shadowMap.autoUpdate = true; this.aim.visible = false;
    if (!views.length) {
      const c = this.cams.menu, a = Math.sin(this.t * .22) * .35; c.position.set(Math.sin(a) * 8, 2.5, 4 + Math.cos(a) * 8); c.lookAt(0, 1.5, 3); c.fov = 42; c.aspect = W / H; W > 900 ? c.setViewOffset(W, H, -W * .17, 0, W, H) : c.clearViewOffset(); c.updateProjectionMatrix();
      this.light(0, 0, 0); this.dome.position.copy(c.position); r.setViewport(0, 0, W, H); r.setScissor(0, 0, W, H); r.render(this.scene, c); return;
    }
    if (this.feast) {                                // 둘이 함께 보는 한 화면
      const c = this.cams.menu, z = L.ARENA.z, k = Math.min(1, this.feastT / 3), wide = W / H > 1; c.position.set(Math.sin(this.t * .3) * .8, L.H + 3.4 - k * .5, z + (wide ? 8.6 : 13) - k * 1.6 + (this.side || 0) * (H < 500 ? 4.2 : 1)); c.lookAt(0, L.H + 1.1, z); c.fov = 40; c.aspect = W / H;
      this.side = (this.side || 0) + ((this.panel ? 1 : 0) - (this.side || 0)) * Math.min(1, dt * 4); wide ? c.setViewOffset(W, H, W * (H < 500 ? .25 : .2) * this.side, 0, W, H) : c.clearViewOffset(); c.updateProjectionMatrix();
      this.light(0, L.H, z); this.dome.position.copy(c.position); r.setViewport(0, 0, W, H); r.setScissor(0, 0, W, H); r.render(this.scene, c); return;
    }
    const P = this.game.players, close = n === 2 && Math.hypot(P.pig.x - P.rabbit.x, P.pig.z - P.rabbit.z) < 14;
    views.forEach((who, i) => {
      const c = this.cams[who]; this.follow(who, dt, w / H); c.aspect = w / H; c.updateProjectionMatrix();
      if (close) { if (!i) this.light((P.pig.x + P.rabbit.x) / 2, (P.pig.y + P.rabbit.y) / 2, (P.pig.z + P.rabbit.z) / 2); else r.shadowMap.autoUpdate = false; }
      else this.light(P[who].x, P[who].y, P[who].z);
      const a = who === 'rabbit' && !P.rabbit.dead && this.game.aim(P.rabbit); this.aim.visible = !!a;
      if (a) { this.aim.position.set(a.x, a.y, a.z); this.aim.quaternion.copy(c.quaternion); if (a.id[0] === 'c') this.aim.rotation.set(0, Math.PI / 2, 0); this.aim.scale.setScalar(1 + Math.sin(this.t * 10) * .1); }
      this.dome.position.copy(c.position); r.setViewport(i * w, 0, w, H); r.setScissor(i * w, 0, w, H); r.render(this.scene, c);
    });
  }
  /** 캐릭터 머리 위 이름표용: 3D → 화면 좌표 */
  project(who, cam, i, n) { const p = this.game.players[who], v = V(p.x, p.y + (who === 'pig' ? 2 : 2.7), p.z).project(this.cams[cam]); return { x: (i + (v.x + 1) / 2) / n * innerWidth, y: (1 - v.y) / 2 * innerHeight, ok: v.z < 1 && Math.abs(v.x) < .95 && Math.abs(v.y) < .95 && !p.dead }; }
}
