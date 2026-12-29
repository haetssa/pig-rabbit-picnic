// 6스테이지 눈 산의 그림
import * as T from 'three';
import * as L from './s6-level.js';
import { mat, part, makeCarrot } from '../characters.js';
import { V, sph, cyl, cone, box, rbox, rr, canvasTex, speckle, heartGeo, StageView } from '../viewkit.js';

const sub = (g, x, y, z) => { const o = new T.Group(); o.position.set(x, y, z); g.add(o); return o; };
const ICE = ['#bfeaff', '#9ed8fb', '#e2f7ff'], SNOW = ['#fff', '#dff1ff', '#bfe2ff'], gem = new T.OctahedronGeometry(1);
const flake = (g, m, s) => { for (let k = 0; k < 3; k++) { const a = sub(g, 0, 0, 0); a.rotation.y = k * Math.PI / 3; part(a, box, m, [0, 0, 0], [s * 2, .05, .14]); for (const q of [-1, 1]) for (const e of [-1, 1]) part(a, box, m, [q * s * .62, 0, e * s * .17], [s * .5, .05, .1], [0, q * e * .8, 0]); } };

/** 눈사람 대장: 커다란 몸, 왕관, 목도리, 빗자루 */
function makeKing(snow) {
  const root = new T.Group(), body = sub(root, 0, 0, 0), dark = mat('#33405e'), red = mat('#f0506e', { roughness: .9 }), gold = mat('#ffd052', { roughness: .3, metalness: .2 }), wood = mat('#8a5a3a');
  part(body, sph, snow, [0, 1.25, 0], [1.75, 1.5, 1.65]); const top = sub(body, 0, 2.55, 0), head = sub(top, 0, .95, 0); part(head, sph, snow, [0, 0, 0], [1.22, 1.12, 1.15]);
  for (const y of [.95, 1.5, 2.02]) part(body, sph, dark, [0, y, 1.66 - Math.abs(y - 1.25) * .3], [.14, .14, .08]);
  part(top, new T.TorusGeometry(.98, .26, 12, 32).rotateX(Math.PI / 2), red, [0, .1, 0], [1, .8, 1]); part(top, rbox(.42, 1.15, .22, .1), red, [.62, -.5, 1.18], 1, [-.25, 0, .15]);
  const eyes = [-1, 1].map(s => { const e = sub(head, s * .42, .2, 1); part(e, sph, dark, [0, 0, 0], [.17, .22, .1]); part(e, sph, mat('#fff'), [.05, .07, .08], .06); part(e, rbox(.42, .1, .1, .04), dark, [0, .36, 0], 1, [0, 0, s * -.35]); return e; });
  for (const s of [-1, 1]) part(head, sph, mat('#ffb3c8'), [s * .72, -.12, .84], [.18, .1, .07]);
  for (let i = -2; i <= 2; i++) part(head, sph, dark, [i * .16, -.4 + i * i * .035, 1.02 - i * i * .02], .055);
  const nose = part(head, cone, mat('#ff9138'), [0, 0, 1.45], [.17, .8, .17], [Math.PI / 2, 0, 0]), treat = makeCarrot(); treat.position.set(0, .05, 1.75); treat.scale.setScalar(1.5); head.add(treat);
  const cr = sub(head, 0, .98, 0); part(cr, new T.CylinderGeometry(.68, .6, .34, 24, 1, true), mat('#ffd052', { side: T.DoubleSide, roughness: .3 }), [0, .1, 0], 1); for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; part(cr, cone, gold, [Math.cos(a) * .64, .44, Math.sin(a) * .64], [.17, .42, .17]); part(cr, sph, mat(i % 2 ? '#7fd8ff' : '#ff7fa5'), [Math.cos(a) * .64, .68, Math.sin(a) * .64], .08); }
  const arms = [-1, 1].map(s => { const a = sub(body, s * 1.45, 2, .1); part(a, cyl, wood, [s * .5, .1, .1], [.09, 1.3, .09], [0, 0, s * -1.25]); part(a, sph, red, [s * 1.1, .3, .2], [.27, .27, .27]); return a; });
  const br = sub(arms[1], 1.15, .3, .25); part(br, cyl, wood, [0, .4, 0], [.08, 3.4, .08]); part(br, cone, mat('#e8b95c', { roughness: 1 }), [0, 2.5, 0], [.55, -1.2, .4]); part(br, cyl, red, [0, 2, 0], [.2, .16, .2]);
  const stars = sub(root, 0, 5.4, 0); for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; part(stars, i % 2 ? heartGeo : gem, mat(i % 2 ? '#ff7fa5' : '#ffe14d', { emissive: i % 2 ? '#ff4d78' : '#ffc400', emissiveIntensity: .5 }), [Math.cos(a) * 1.4, 0, Math.sin(a) * 1.4], [.2, .24, .2]); }
  return { root, body, top, head, eyes, nose, treat, arms, br, stars };
}

export class View6 extends StageView {
  constructor(v) {
    super(v, L, { grass: ['#c3dcf4', '#d6e8f9', '#b2d0ee', '#cbe1f6'], dirt: ['#8fa9cc', '#a3bbda', '#7f99be'], tuft: ['#e6f3ff', '#a9cdec', '#f7fcff'], hedge: ['#ffffff', '#d5e9f7', '#a9cfc8'], fog: '#d4e6f8', sky: [[.80, .90, .98], [.36, .60, .90], [.98, .90, .93]], light: ['#eef6ff', '#a9bddb', '#fff0d6'], ball: ['#ffffff', '#cfe8ff'], cloudGlow: '#e6f0ff' });
    this.snow = mat('#fff', { map: canvasTex(256, speckle('#f8fcff', ['#d5e8f8', '#ffffff', '#c4def4'], 260, 10)), roughness: 1 });
    this.ice = mat('#a9defb', { roughness: .08, metalness: .05, transparent: true, opacity: .86 }); this.clear = mat('#c9eeff', { roughness: .05, transparent: true, opacity: .32, depthWrite: false });
    this.islands(); this.sky(); this.berries(); this.snowballs(); this.lanes(); this.friend(); this.arena(); this.mountain();
  }
  bare(id, x, z) { return id === 'D' && Math.hypot(x, z - L.ARENA.z) < 11 || rr(0, 1) > .55; }

  ring(x, y, z, r, c, o = .8) { const m = new T.Mesh(new T.RingGeometry(r - .16, r, 48).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false })); m.position.set(x, y + .04, z); this.scene.add(m); return m; }
  snowballs() {
    this.sb = L.BALLS.map(() => { const g = this.group(0, 0, 0), m = part(g, new T.IcosahedronGeometry(1, 4), this.snow, [0, 0, 0], 1); for (let k = 0; k < 9; k++) { const a = V(rr(-1, 1), rr(-1, 1), rr(-1, 1)).normalize(); part(m, sph, this.snow, a.multiplyScalar(.9).toArray(), .2); } g.ball = m; g.was = V(0, 0, 0); return g; });
    this.trail = []; this.goal = this.ring(L.SWITCH.x, 0, L.SWITCH.z, 1.9, '#3fa9f5'); this.goal2 = this.ring(L.BODY_AT.x, L.TOP, L.BODY_AT.z, 1.9, '#3fa9f5');
    const p = this.group(L.SWITCH.x, 0, L.SWITCH.z); part(p, new T.TorusGeometry(1.6, .16, 10, 40).rotateX(Math.PI / 2), this.ice, [0, .06, 0], 1); flake(sub(p, 0, .06, 0), mat('#5cb8f7', { emissive: '#3fa9f5', emissiveIntensity: .3 }), 1.1);
    const b = this.bridge = this.group(0, 0, (L.BRIDGE.z0 + L.BRIDGE.z1) / 2), len = L.BRIDGE.z0 - L.BRIDGE.z1; part(b, rbox(L.BRIDGE.hx * 2, .6, len, .2), this.ice, [0, -.02, 0], 1); for (const s of [-1, 1]) for (let i = 0; i <= 6; i++) { part(b, gem, this.ice, [s * L.BRIDGE.hx, .45, (i / 6 - .5) * (len - 1)], [.2, .6, .2]); part(b, cone, this.ice, [s * 1.4, -1.2, (i / 6 - .5) * (len - 2)], [.35, -rr(1, 2.4), .35]); }
  }
  lanes() {
    const blue = mat('#5cb8f7', { emissive: '#3fa9f5', emissiveIntensity: .35 }), post = mat('#e9f6ff', { roughness: .4 });
    L.STEPS.forEach((q, i) => { for (const s of [-1, 1]) { const w = L.LANE.hx * 2, d = q.z0 - q.z1, z = (q.z0 + q.z1) / 2, x = s * L.LANE.x; this.mesh(rbox(w, 1.6, d, .25), this.ice, [x, q.top - .8, z]); this.mesh(rbox(w - .3, 1.2, d - .3, .2), mat('#e8f6ff'), [x, q.top - .95, z]); for (const e of [-1, 1]) this.mesh(rbox(.3, .14, d - .2, .06), this.snow, [x + e * (L.LANE.hx - .15), q.top + .01, z]); for (let k = 0; k < 6; k++) this.mesh(cone, this.ice, [x + rr(-1, 1), q.top - 2.6, q.z0 - 1 - k * (d - 2) / 5], [.4, -rr(1.5, 3.6), .4]); for (let k = 0; k < 7; k++) this.mesh(box, new T.MeshBasicMaterial({ color: '#fff', transparent: true, opacity: .5 }), [x + rr(-1, 1), q.top + .02, q.z0 - rr(1, d - 1)], [.05, .01, rr(.6, 1.8)], [0, rr(-.5, .5), 0]).castShadow = false; } });
    for (let i = 0; i < 9; i++) { const z = -54 - i * 5; this.mesh(cyl, post, [0, 1, z], [.22, 8, .22]); this.mesh(sph, this.snow, [0, 5.1, z], .4); if (i < 8) { const m = this.mesh(rbox(.12, 5, 4.6, .05), this.clear, [0, 2.1, z - 2.5]); m.castShadow = false; } }
    this.pads = []; this.walls = L.BLOCKS.map(q => {
      const x = q.side * L.LANE.x, g = this.group(x, q.top, q.z); if (q.pad) { const p = this.group(-L.LANE.x, q.top + .05, q.pad); part(p, cyl, mat('#fff'), [0, 0, 0], [1.45, .06, 1.45]); flake(sub(p, 0, .06, 0), blue.clone(), 1.05); this.pads.push(p); }
      if (q.side > 0) { for (let i = -2; i <= 2; i++) part(g, rbox(1, 4.3 - Math.abs(i) * .3 + (i & 1) * .3, .9, .25), this.ice, [i * .95, 2, (i & 1) * .12], 1); for (let i = 0; i < 3; i++) part(g, gem, post, [i * 1.2 - 1.2, 1.2 + i % 2, .55], [.3, .4, .12]); }
      else { const f = this.group(x, q.top, q.z); for (const s of [-1, 1]) part(f, cyl, post, [s * 2.2, 1.5, 0], [.22, 6, .22]); part(f, rbox(5, .6, .8, .25), this.snow, [0, 4.6, 0], 1); for (let i = -4; i <= 4; i++) part(g, cone, this.ice, [i * .46, 4.3 - (3.9 - Math.abs(i % 2) * .7) / 2, (i % 2) * .15], [.34, -(3.9 - Math.abs(i % 2) * .7), .34]); part(g, new T.TorusGeometry(.75, .09, 8, 32), mat('#ff9138', { emissive: '#ff7a1a', emissiveIntensity: .4 }), [0, 2, .5], 1); }
      return g;
    });
  }
  /** 함께 만드는 눈사람 */
  friend() {
    const Y = L.TOP, wood = mat('#b77d4e'), g = this.board = this.group((L.SPRING.x + L.SPRING_PAD.x) / 2, Y + .28, L.SPRING.z); part(g, rbox(4.3, .16, 1.3, .06), wood, [0, 0, 0], 1); part(this.group(g.position.x, Y, L.SPRING.z), cyl, mat('#8e5f38'), [0, .12, 0], [.24, 1.2, .24], [Math.PI / 2, 0, 0]);
    part(g, cyl, mat('#ff8fb0'), [1.3, .1, 0], [.58, .06, .58]); part(g, heartGeo, mat('#fff'), [1.3, .16, 0], .3, [-Math.PI / 2, 0, 0]); this.goal3 = this.ring(L.SPRING.x - .1, Y, L.SPRING.z, 1.15, '#ffb03a');
    const h = this.face = this.group(L.BODY_AT.x, Y + 2.75, L.BODY_AT.z), dark = mat('#33405e'); for (const s of [-1, 1]) { part(h, sph, dark, [s * .28, .18, .74], [.1, .13, .06]); part(h, sph, mat('#ffb3c8'), [s * .48, -.08, .64], [.12, .07, .05]); part(h, cyl, mat('#8a5a3a'), [s * 1.75, -1, .1], [.07, 1.3, .07], [0, 0, s * -1]); }
    for (let i = -2; i <= 2; i++) part(h, sph, dark, [i * .12, -.26 + i * i * .03, .76 - i * i * .012], .04); part(h, new T.CylinderGeometry(.5, .56, .7, 24), mat('#4b7be0'), [0, 1.02, 0], 1); part(h, cyl, mat('#4b7be0'), [0, .7, 0], [.85, .08, .85]); part(h, cyl, mat('#ffd052'), [0, .82, 0], [.57, .16, .57]); part(h, new T.TorusGeometry(.68, .17, 10, 28).rotateX(Math.PI / 2), mat('#ff8fb0'), [0, -.72, 0], 1); this.nose = part(h, cone, mat('#ff9138'), [0, .02, 1.05], [.13, .65, .13], [Math.PI / 2, 0, 0]);
    this.noseSpot = part(h, new T.TorusGeometry(.3, .05, 8, 24), new T.MeshBasicMaterial({ color: '#ff9138' }), [0, .02, .85], 1);
    const d = this.gate = this.group(0, Y, L.GATE_Z); for (let i = -4; i <= 4; i++) part(d, rbox(2.1, 6.6 - Math.abs(i) * .35, .9, .3), i % 2 ? this.ice : mat('#dff3ff', { roughness: .3 }), [i * 2.05, 3.1, 0], 1); flake(Object.assign(sub(d, 0, 3.6, .55), {}).rotateX(Math.PI / 2), mat('#5cb8f7', { emissive: '#3fa9f5', emissiveIntensity: .4 }), 1.5); this.lock = part(d, heartGeo, mat('#ff4d78', { emissive: '#ff2d60', emissiveIntensity: .4 }), [0, 3.6, .75], .6);
  }
  arena() {
    const Y = L.TOP; for (const [r, c] of [[11, '#8fc4f0'], [7, '#eaf5ff'], [3.4, '#ffc4d8']]) this.ring(0, Y, L.ARENA.z, r, c, .8);
    this.king = makeKing(this.snow); this.scene.add(this.king.root); this.power = this.ring(0, Y, 0, 1.9, '#ffb03a', .9);
    this.arrow = this.group(0, Y + .1, 0); for (let i = 0; i < 3; i++) { const m = new T.Mesh(new T.ConeGeometry(.42, .8, 3).rotateX(Math.PI / 2), new T.MeshBasicMaterial({ color: '#ff8a2b', transparent: true, opacity: .9 })); m.scale.y = .1; m.position.z = 4.4 + i * 1.2; this.arrow.add(m); }
    const p = this.gift = this.group(0, Y, L.ARENA.z); part(p, cyl, mat('#b77d4e'), [0, .3, 0], [1.25, .6, 1.25]); part(p, sph, this.clear, [0, 1.75, 0], 1.5); part(p, cone, mat('#66b58a'), [0, 1.35, 0], [.6, 1.2, .6]); part(p, sph, this.snow, [0, .72, 0], [1.1, .25, 1.1]); this.bigHeart = part(p, heartGeo, mat('#ff4d78', { emissive: '#ff2d60', emissiveIntensity: .5 }), [0, 3.9, 0], 1);
  }
  mountain() {                                       // 눈 덮인 산과 나무, 내리는 눈
    const rock = mat('#8ea7cb', { roughness: 1 }), green = [mat('#5fa58b', { roughness: 1 }), mat('#4c9180', { roughness: 1 })];
    for (let i = 0; i < 18; i++) { const s = i % 2 ? 1 : -1, x = s * rr(58, 100), z = 20 - i * 12, h = rr(40, 74), r = rr(20, 32); this.mesh(new T.ConeGeometry(1, 1, 7), rock, [x, h / 2 - 32, z], [r, h, r], [0, i, 0]).castShadow = false; this.mesh(new T.ConeGeometry(1, 1, 7), this.snow, [x, h * .78 - 32 + .4, z], [r * .46, h * .46, r * .46], [0, i, 0]).castShadow = false; }
    const tree = (x, y, z, k) => { const g = this.group(x, y, z); part(g, cyl, mat('#8a5a3a'), [0, .5, 0], [.28, 1.2, .28]); for (let j = 0; j < 3; j++) { part(g, cone, green[j % 2], [0, 1.6 + j * 1.05, 0], [1.6 - j * .4, 1.7, 1.6 - j * .4]); part(g, cone, this.snow, [0, 1.98 + j * 1.05, 0], [1.12 - j * .3, 1.02, 1.12 - j * .3]); } g.scale.setScalar(k); };
    for (let i = 0; i < 30; i++) { const s = i % 2 ? 1 : -1, z = 10 - i * 5.8, x = s * rr(16.5, 26), y = rr(-5, -1), r = rr(2.4, 3.6); this.mesh(sph, this.snow, [x, y, z], [r, 1, r]); this.mesh(cone, rock, [x, y - 3, z], [r * .9, -6, r * .9]); tree(x, y + .8, z, rr(.9, 1.5)); }
    for (const [x, z] of [[-8.3, 7.5], [8.3, 7.5], [-7.6, -50], [7.6, -43]]) tree(x, 0, z, .75);
    const n = 260, m = this.fall = new T.InstancedMesh(new T.SphereGeometry(.07, 6, 5), new T.MeshBasicMaterial({ color: '#fff' }), n); m.frustumCulled = false; this.flakes = Array.from({ length: n }, () => [rr(-22, 22), rr(0, 18), rr(-30, 10), rr(0, 6)]); this.d = new T.Object3D(); this.scene.add(m);
  }

  event(e) {
    const P = this.puffs, love = (n, x, y, z) => this.burst(this.hearts, n, x, y, z, { c: ['#ff4d78', '#ffd23f', '#fff'], s: 7, up: 6, g: 4, r: .32, T: 1.6 });
    if (e.k === 'press') { this.burst(P, 26, e.x, e.y + .4, e.z, { c: SNOW, s: 6, up: 5, r: .24 }); this.shake = .2; }
    if (e.k === 'icebridge') this.burst(P, 50, 0, 0, -33, { c: ICE, s: 11, up: 9, r: .28, T: 1 });
    if (e.k === 'big') this.burst(P, 16, e.x, e.y, e.z, { c: ['#ffe58a', '#fff'], s: 5, up: 5, r: .18 });
    if (e.k === 'heavy') this.burst(P, 6, e.x, e.y + 1.2, e.z, { c: ['#9fd6ff'], s: 2, up: 4, r: .13 });
    if (e.k === 'crack') { this.burst(P, 44, e.x, e.y, e.z, { c: ICE, s: 7, up: 6, r: .3, T: .9 }); this.shake = .25; }
    if (e.k === 'launch') { this.tip = 1; this.shake = .2; }
    if (e.k === 'puffs') { this.tip = .5; this.burst(P, 8, e.x, e.y + .3, e.z, { c: SNOW, s: 3, up: 2, r: .15 }); }
    if (e.k === 'plop') { this.burst(P, 26, e.x, e.y, e.z, { c: SNOW, s: 6, up: 4, r: .22 }); love(8, e.x, e.y + 1, e.z); }
    if (e.k === 'gate') { love(30, L.BODY_AT.x, L.TOP + 4, L.BODY_AT.z); love(20, 0, L.TOP + 4, L.GATE_Z + 1); }
    if (e.k === 'drop') this.burst(P, 20, e.x, e.y, e.z, { c: SNOW, s: 5, up: 4, r: .22 });
    if (e.k === 'small') this.burst(P, 12, e.x, e.y, e.z, { c: SNOW, s: 5, up: 3, r: .18 });
    if (e.k === 'kick') { this.burst(P, 24, e.x, e.y + .5, e.z, { c: SNOW, s: 9, up: 4, r: .24 }); this.shake = .3; }
    if (e.k === 'smash') { this.burst(P, 50, e.x, e.y, e.z, { c: SNOW, s: 9, up: 7, r: .34, T: .9 }); if (e.why === 'bat') this.swing = 1; }
    if (e.k === 'hopaway' || e.k === 'stomp') this.burst(P, 20, e.x, L.TOP + .2, e.z, { c: SNOW, s: 7, up: 3, r: .24 });
    if (e.k === 'boss') {
      if (e.m === 'dizzy') this.burst(this.hearts, 8, e.x, L.TOP + 5, e.z, { c: ['#ff9138', '#ff7fa5'], s: 3, up: 3, g: 1, r: .24, T: 1.2 });
      if (e.m === 'hurt') { this.burst(P, 40, e.x, L.TOP + 2.5, e.z, { c: ['#ffe14d', ...SNOW], s: 9, up: 8, r: .28 }); this.shake = .5; }
      if (e.m === 'dead') { this.burst(this.hearts, 60, 0, L.TOP + 2, L.ARENA.z, { c: ['#ff4d78', '#ff9dbd', '#ffe14d'], s: 9, up: 9, g: 4, r: .34, T: 2 }); this.shake = .6; }
    }
  }
  update(dt) {
    const w = this.game.world, s = w.s, t = this.t, b = s.boss, Y = L.TOP, pulse = .55 + Math.sin(t * 5) * .3;
    this.sb.forEach((g, i) => {
      const q = w.ball(i), top = L.BALLS[i].top; let y = top + q.r * .93, x = q.x, z = q.z; g.visible = i < 3 || w.fight && !s.gone;
      if (i === 2 && s.head === 1) y += .3; if (i === 2 && s.head > 1) { const k = s.head === 3 ? 1 : s.hop; x += (L.BODY_AT.x - x) * k; z += (L.BODY_AT.z - z) * k; y = Y + 1.1 + (2.75 - 1.1) * k + Math.sin(k * Math.PI) * 3; }
      const dx = x - g.was.x, dz = z - g.was.z, d = Math.hypot(dx, dz); if (d > .0005 && d < 2) { g.ball.quaternion.premultiply(new T.Quaternion().setFromAxisAngle(V(dz / d, 0, -dx / d), d / q.r)); if (Math.random() < dt * 14) this.burst(this.puffs, 1, x, top + .15, z, { c: SNOW, s: 1.4, up: 1.6, r: .16, T: .4 }); }
      g.was.set(x, 0, z); g.position.set(x, y, z); g.ball.scale.setScalar(q.r);
    });
    this.goal.visible = !s.sw; this.goal2.visible = !s.body; this.goal3.visible = s.head === 0; this.goal.material.opacity = this.goal2.material.opacity = this.goal3.material.opacity = pulse;
    this.bridge.position.y = -8.3 + s.by * 8; this.bridge.visible = s.by > .01;
    this.walls.forEach((g, i) => { g.visible = !(s.ice >> i & 1); }); this.pads.forEach((p, i) => { const k = L.BLOCKS.map((q, j) => q.pad ? j : -1).filter(j => j >= 0)[i], on = !(s.ice >> k & 1); p.children[1].rotation.y = on ? t * .5 : 0; p.position.y = L.BLOCKS[k].top + (on ? .06 : .01); p.children[1].visible = on; });
    this.tip = Math.max(0, (this.tip || 0) - dt * 1.5); this.board.rotation.z = s.head === 1 ? .1 : -.1 * (1 - this.tip) - Math.sin(this.tip * 9) * this.tip * .12;
    const up = s.head === 3; this.face.visible = up; this.nose.visible = !!s.nose; this.noseSpot.visible = up && !s.nose; this.noseSpot.scale.setScalar(1 + Math.sin(t * 6) * .2); this.face.rotation.z = s.nose ? Math.sin(t * 3) * .06 : 0;
    this.gate.position.y = Y - s.gate * 8.8; this.gate.visible = s.gate < .995; this.lock.scale.setScalar(.6 + Math.sin(t * 5) * .04);
    const q = w.ball(3), ready = w.live(3) && q.r >= L.NEED, live = w.live(3); this.power.visible = live; this.power.position.set(q.x, Y + .05, q.z); this.power.material.color.set(ready ? '#ff8a2b' : '#8fc7ff'); this.power.scale.setScalar(ready ? 1.05 + Math.sin(t * 8) * .06 : (L.NEED + .35) / 1.9);
    this.arrow.visible = ready; if (ready) { this.arrow.position.set(q.x, Y + .15, q.z); this.arrow.rotation.y = Math.atan2(b.x - q.x, b.z - q.z); this.arrow.children.forEach((m, i) => { m.material.opacity = .35 + .6 * Math.max(0, Math.sin(t * 7 - i)); }); }
    this.boss(b, dt, t); this.gift.visible = b.st === 'dead'; this.bigHeart.rotation.y = t * 1.5; this.bigHeart.position.y = 3.9 + Math.sin(t * 2) * .2;
    const P = this.game.players, cz = (P.pig.z + P.rabbit.z) / 2; this.flakes.forEach(([x, y, z, a], i) => { const fy = ((y - t * 1.6 - a) % 18 + 18) % 18; this.d.position.set(x + Math.sin(t * .7 + a) * 1.2, fy - 1, z + cz + 6); this.d.scale.setScalar(.7 + a * .12); this.d.updateMatrix(); this.fall.setMatrixAt(i, this.d.matrix); }); this.fall.instanceMatrix.needsUpdate = true;
  }
  boss(b, dt, t) {
    const c = this.king, r = c.root.position, end = b.st === 'dead', k = 1 - Math.exp(-dt * 12), look = b.look > 0 && b.st === 'play', hurt = b.st === 'hurt'; let x = b.x, z = b.z; if (end) { x = -5; z = L.ARENA.z - 4; }
    if (!r.lengthSq()) r.set(x, L.TOP, z); const v = Math.hypot(x - r.x, z - r.z); r.x += (x - r.x) * k; r.z += (z - r.z) * k; r.y = L.TOP + Math.min(1.4, v * 1.6) + (b.st === 'play' && !look ? Math.abs(Math.sin(t * 4)) * .12 : 0);
    const P = this.game.players, mx = (P.pig.x + P.rabbit.x) / 2 - r.x, mz = (P.pig.z + P.rabbit.z) / 2 - r.z; let d = (b.st === 'sleep' || end || look ? 0 : Math.atan2(mx, mz)) - c.root.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); c.root.rotation.y += d * k * .5;
    this.swing = Math.max(0, (this.swing || 0) - dt * 2.2); c.head.rotation.set(look ? .25 : hurt ? -.4 : 0, hurt ? Math.sin(t * 18) * .4 : 0, look ? Math.sin(t * 5) * .16 : 0); c.head.position.y = .95 + (hurt ? Math.abs(Math.sin(t * 9)) * .5 : 0); c.body.scale.set(1, hurt ? .9 : 1 + Math.sin(t * 3) * .015, 1);
    c.arms[1].rotation.set(look ? .9 : -this.swing * 1.2, this.swing ? Math.sin(this.swing * Math.PI) * -1.8 : 0, look ? -.8 : 0); c.arms[0].rotation.z = look ? -.7 : b.st === 'play' && b.t < .5 ? -1 : 0;
    c.treat.visible = look; c.nose.visible = !look; c.stars.visible = look || hurt; c.stars.rotation.y = t * 4; c.eyes.forEach(e => { e.scale.y = b.st === 'sleep' ? .15 : look || end ? .5 : hurt ? .25 : 1; });
  }
  camera(who, p, wide) {
    const ice = p.z < -52 && p.z > -96, arena = p.z < -131, far = (arena ? 14 : ice ? 13 : 12.5) * wide, hi = (arena ? 11 : ice ? 10 : 9.2) * wide, x = p.x * (ice ? .55 : arena ? .7 : .85), y = Math.max(p.y, -2);
    return { pos: V(x, y + hi, p.z + far), look: V(x, y + (arena ? 1.6 : 1), p.z - (arena ? 6.5 : 5)) };
  }
}
