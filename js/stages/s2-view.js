// 2스테이지 꿀벌 정원의 그림
import * as T from 'three';
import * as L from './s2-level.js';
import { mat, part } from '../characters.js';
import { V, sph, cyl, cone, box, rbox, rr, canvasTex, heartGeo, StageView } from '../viewkit.js';

const HONEY = { color: '#ffb21e', roughness: .15, emissive: '#ff9500', emissiveIntensity: .25 };
const hex = new T.CylinderGeometry(1, 1, 1, 6);
const sub = (g, x, y, z) => { const o = new T.Group(); o.position.set(x, y, z); g.add(o); return o; };

/** 꿀벌. queen 이면 왕관과 속눈썹이 있다 */
function makeBee(queen) {
  const root = new T.Group(), body = sub(root, 0, 0, 0), yel = mat('#ffd23f', { roughness: .5 }), dark = mat('#4a2f2a'), wing = new T.MeshStandardMaterial({ color: '#e8f7ff', transparent: true, opacity: .65, roughness: .2, side: T.DoubleSide, depthWrite: false });
  part(body, sph, yel, [0, 0, 0], [.95, .88, 1.15]);
  for (const [z, r] of [[-.15, .985], [-.62, .84]]) part(body, new T.TorusGeometry(1, .16, 10, 32), dark, [0, 0, z], [.86 * r, .8 * r, 1]);
  part(body, cone, dark, [0, 0, -1.35], [.15, .5, .15], [-Math.PI / 2, 0, 0]);
  const eyes = [-1, 1].map(s => { const e = sub(body, s * .36, .2, .98); part(e, sph, dark, [0, 0, 0], [.13, .17, .09]); part(e, sph, mat('#fff'), [.03, .06, .08], .045); return e; });
  for (const s of [-1, 1]) { part(body, sph, mat('#ff9aa8'), [s * .58, -.08, .86], [.15, .1, .07]); part(body, cyl, dark, [s * .25, 1, .55], [.035, .55, .035], [.4, 0, -s * .35]); part(body, sph, dark, [s * .35, 1.27, .67], .1); }
  const wings = [-1, 1].map(s => { const w = sub(body, s * .3, .75, -.1), m = part(w, sph, wing, [s * .75, .15, 0], [.85, .05, .48]); m.castShadow = false; return w; });
  if (queen) {
    const c = sub(body, 0, .92, .15), gold = mat('#ffc83d', { roughness: .25, metalness: .3 }); part(c, new T.CylinderGeometry(.42, .36, .25, 20), gold, [0, 0, 0], 1);
    for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; part(c, cone, gold, [Math.sin(a) * .36, .28, Math.cos(a) * .36], [.12, .36, .12]); part(c, sph, mat('#ff4d78'), [Math.sin(a) * .36, .48, Math.cos(a) * .36], .07); }
    part(body, new T.TorusGeometry(.72, .17, 8, 28), mat('#fff6ea'), [0, -.05, .55], 1);
    for (const s of [-1, 1]) part(body, box, dark, [s * .36, .47, 1], [.34, .07, .06], [0, 0, -s * .35]);
  }
  const stars = sub(root, 0, 1.75, 0); for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; part(stars, new T.OctahedronGeometry(1), mat('#ffe14d', { emissive: '#ffb300', emissiveIntensity: .7 }), [Math.cos(a), 0, Math.sin(a)], [.13, .2, .13]); }
  return { root, body, eyes, wings, stars };
}
const flap = (b, t, on = true) => b.wings.forEach((w, i) => { w.rotation.z = (i ? 1 : -1) * (on ? Math.sin(t * 55) * .5 + .25 : -.5); });

export class View2 extends StageView {
  constructor(v) {
    super(v, L, {
      grass: ['#a8d84e', '#bfe86a', '#94c83f', '#d8f08c'], dirt: ['#e8a33a', '#f6bd58', '#cf8728', '#ffd27a'], tuft: ['#93cc45', '#b5e35f', '#7fbb3c'], hedge: ['#6fb544', '#ff9fc0', '#86c653'],
      fog: '#ffe9b8', sky: [[1, .87, .58], [.45, .80, .92], [1, .95, .76]], light: ['#fffbe6', '#c99a58', '#ffe9b0'], ball: ['#ffd23f', '#fff0a0'], cloud: '#fffdf2', cloudGlow: '#ffe9b0',
    });
    this.islands(); this.berries(); this.sky(); this.garden(); this.combs(); this.arena(); this.toys();
  }
  bare(id, x, z) { return (id === 'D' && Math.hypot(x, z - L.ARENA.z) < 11.5) || L.CANNONS.some(c => Math.hypot(x - c.x, z - c.z) < 2.2); }
  /** 꽃잎 고리 */
  petals(g, m, n, r, y, s, tilt) { return Array.from({ length: n }, (_, i) => { const a = i / n * Math.PI * 2, h = sub(g, 0, y, 0); h.rotation.y = a; return part(h, sph, m, [0, 0, r], s, [tilt, 0, 0]); }); }
  /** 벌집이 매달린 갈고리 꽃대 */
  hanger(x, y, z, side) {
    const stem = mat('#58a845'), g = this.group(x, y, z), curve = new T.CatmullRomCurve3([V(side * 2.6, 0, 0), V(side * 2.5, 4.5, 0), V(side * 1.5, 6.6, 0), V(0, 6.4, 0)]);
    part(g, new T.TubeGeometry(curve, 24, .13, 8), stem, [0, 0, 0], 1); part(g, sph, stem, [side * 2.7, 1.5, .4], [.9, .1, .35], [0, .5, .4]);
    const hive = this.group(x, y + L.HIVE_Y, z), c = ['#f2b13c', '#e09a28']; [[.55, .75], [.85, .4], [1, 0], [.88, -.4], [.6, -.75]].forEach(([r, h], i) => part(hive, new T.TorusGeometry(r * .62, .3, 10, 28), mat(c[i % 2]), [0, h, 0], 1, [Math.PI / 2, 0, 0]));
    part(hive, sph, mat(c[1]), [0, 0, 0], [.75, .95, .75]); part(hive, sph, mat('#5b3420'), [0, -.1, .72], [.26, .26, .3]); part(hive, cyl, stem, [0, 1.1, 0], [.05, .5, .05]);
    const pud = this.group(x, y + .05, z), hm = mat('#c85f00', { roughness: .12, emissive: '#a84300', emissiveIntensity: .35 }); part(pud, new T.TorusGeometry(L.PUD_R - .1, .13, 8, 48), mat('#ffe45c', { emissive: '#ffc400', emissiveIntensity: .6 }), [0, .03, 0], 1, [Math.PI / 2, 0, 0]); part(pud, cyl, hm, [0, 0, 0], [L.PUD_R - .3, .1, L.PUD_R - .3]); for (let i = 0; i < 9; i++) { const a = i * .7 + rr(-.2, .2); part(pud, sph, hm, [Math.cos(a) * (L.PUD_R - .75), .01, Math.sin(a) * (L.PUD_R - .75)], [rr(.4, .6), .1, rr(.4, .6)]); }
    return { hive, pud, y };
  }
  hang(o, v, t) {                                   // v: 떨어진 뒤 지난 시간
    const fallen = v > 0, k = Math.min(1, v / L.DROP), dry = Math.max(0, 1 - Math.max(0, v - L.PUD_END + .4) / .4);
    o.hive.visible = v < L.DROP; o.hive.position.y = o.y + L.HIVE_Y - (fallen ? k * k * (L.HIVE_Y - .5) : 0); o.hive.rotation.z = fallen ? 0 : Math.sin(t * 2 + o.y) * .06; o.hive.scale.setScalar(1);
    o.pud.visible = v >= L.DROP && v < L.PUD_END; const s = Math.min(1, (v - L.DROP) * 5) * dry; o.pud.scale.set(Math.max(.01, s), 1 + Math.sin(t * 4) * .15, Math.max(.01, s));
  }

  garden() {
    const M = this.M, colors = ['#ff7fae', '#5aa5f5', '#b98cf0'];
    // 꽃 대포: 받침 + 기울어지는 꽃부리
    this.cannons = L.CANNONS.map((c, i) => {
      const y = c.y - .4, g = this.group(c.x, y, c.z), m = mat(colors[i], { roughness: .55 }), cup = sub(g, 0, .3, 0);
      part(g, cyl, mat('#58a845'), [0, .1, 0], [1.25, .3, 1.25]); this.petals(g, mat('#6cc25a'), 6, 1.35, .1, [.42, .08, .75], .25);
      this.petals(cup, m, 7, 1.12, .35, [.55, .75, .16], -.35); part(cup, cyl, mat('#ffe58a'), [0, .02, 0], [.95, .12, .95]);
      const arrow = sub(g, 0, 2.6, 0), am = new T.MeshBasicMaterial({ color: colors[i], transparent: true, opacity: .9 }); part(arrow, cone, am, [0, 0, 1.1], [.38, .8, .2], [Math.PI / 2, 0, 0]).castShadow = false; for (const z of [.35, -.1]) part(arrow, box, am, [0, 0, z], [.22, .08, .28]).castShadow = false;
      if (c.pump) {
        const p = this.group(c.pump.x, y, c.pump.z), k = colors[i]; part(p, cyl, M.cream, [0, .04, 0], [1.75, .1, 1.75]);
        const top = part(p, heartGeo, mat('#ff6f94', { emissive: '#ff6f94', emissiveIntensity: .3 }), [0, .16, 0], [1, 1, .5], [-Math.PI / 2, 0, 0]); this.hose(V(c.pump.x, y + .1, c.pump.z), V(c.x, y + .1, c.z), k); g.pump = top;
      }
      if (c.bell) {
        const b = c.bell, s = this.group(b.x, y, b.z - .1); part(s, cyl, M.woodD, [-1, b.y - y > 0 ? (b.y - y + .8) / 2 : 1, 0], [.09, b.y - y + .8, .09]); part(s, rbox(1.3, .16, .16, .07), M.woodD, [-.45, b.y - y + .8, 0], 1);
        const bell = g.bell = sub(s, 0, b.y - y, 0); part(bell, new T.LatheGeometry([[0, .6], [.2, .56], [.34, .35], [.4, 0], [.56, -.26], [0, -.16]].map(p => new T.Vector2(...p)), 24), M.gold, [0, 0, 0], 1); part(bell, sph, M.red, [0, -.3, 0], .15);
      }
      g.cup = cup; g.arrow = arrow; g.kick = 0; return g;
    });
    // 양옆 꽃섬과 되돌아오는 새싹
    this.flowers = L.SIDES.map((x, i) => {
      const g = this.group(x, L.H, L.SIDE.z), pm = mat(['#ff9dbd', '#8fc4ff'][i]); part(g, new RoundTop(L.SIDE.hx, L.SIDE.hz), mat('#ffe07a'), [0, -.3, 0], 1);
      this.petals(g, pm, 12, 2.9, -.42, [.85, .14, 1.15], .12); const h = part(g, heartGeo, mat('#ff4d78', { emissive: '#ff2d60', emissiveIntensity: .1 }), [0, .03, 0], [.9, .9, .15], [-Math.PI / 2, 0, 0]);
      part(g, cyl, mat('#58a845'), [0, -8, 0], [.4, 15, .4]);
      const b = sub(g, Math.sign(x) * L.BACK.dx, 0, 0); part(b, cyl, mat('#7ed957', { emissive: '#4fbf2a', emissiveIntensity: .35 }), [0, .05, 0], [.68, .4, .68]); for (const s of [-1, 1]) part(b, sph, mat('#58a845'), [0, .7, s * .3], [.12, .1, .38], [s * -.5, 0, 0]);
      b.up = part(b, cone, new T.MeshBasicMaterial({ color: '#fff' }), [0, 1.5, 0], [.28, .5, .28]); g.heart = h; g.back = b; return g;
    });
    // 큰 튤립
    const t = this.tulip = this.group(L.TULIP.x, L.H, L.TULIP.z); part(t, cyl, mat('#ffe58a'), [0, .2, 0], [1.85, .4, 1.85]); this.tulipP = this.petals(t, mat('#ff5f86', { roughness: .5 }), 8, 2.05, .8, [.85, 1.15, .18], -.25);
  }
  hose(a, b, c) { const m = a.clone().lerp(b, .5); m.z += .8; part(this.scene, new T.TubeGeometry(new T.CatmullRomCurve3([a, m, b]), 20, .13, 8), mat(c), [0, 0, 0], 1); }

  combs() {
    // 육각 벌집 다리
    const B = L.BRIDGE, br = this.bridge = this.group(0, 0, 0), wax = [mat('#ffc94a'), mat('#f5b02e')], hm = mat(HONEY.color, HONEY), len = B.z0 - B.z1;
    part(br, rbox(B.hx * 2 - .5, .35, len, .12), mat('#d98e1f'), [0, -.35, (B.z0 + B.z1) / 2], 1);
    for (let r = 0, z = B.z0 - .8; z > B.z1; z -= 1.42, r++) for (let k = 0; k < (r % 2 ? 3 : 2); k++) { const x = (k - (r % 2 ? 1 : .5)) * 1.65; part(br, hex, wax[(k + r) % 2], [x, -.17, z], [.93, .34, .93]); part(br, hex, hm, [x, .005, z], [.62, .03, .62]).castShadow = false; }
    // 문: 벌집 벽
    const g = this.gate = this.group(0, L.H, L.GATE_Z); for (let r = 0; r < 5; r++) for (let k = -6; k <= 6; k++) { const x = k * 1.66 + (r % 2 ? .83 : 0); if (Math.abs(x) > 10.3) continue; part(g, hex, wax[(k + r + 6) % 2], [x, .8 + r * 1.42, 0], [.94, .8, .94], [Math.PI / 2, 0, 0]); part(g, hex, hm, [x, .8 + r * 1.42, .06], [.6, .8, .6], [Math.PI / 2, 0, 0]); }
    this.gateFaces = [-1, 1].map(s => { const f = sub(g, s * 1.9, 4, .7), b = makeBee(); b.root.scale.setScalar(.7); b.root.rotation.y = 0; b.stars.visible = false; f.add(b.root); return b; });
    this.guards = L.GUARDS.map(() => { const b = makeBee(); b.root.scale.setScalar(.95); part(b.body, new T.SphereGeometry(1, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), mat('#6d86a8', { metalness: .5, roughness: .35 }), [0, .42, .3], [.72, .6, .72]); this.scene.add(b.root); return b; });
    this.hives = L.GUARDS.map(q => this.hanger(q.hive.x, L.H, q.hive.z, Math.sign(q.x)));
    for (const q of L.GUARDS) { const m = new T.Mesh(new T.RingGeometry(q.r - .12, q.r + .12, 56).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: '#ff8a2b', transparent: true, opacity: .35, depthWrite: false })); m.position.set(q.x, L.H + .06, q.z); this.scene.add(m); }
  }
  arena() {
    const comb = canvasTex(256, (g, s) => { g.fillStyle = '#ffe9a6'; g.fillRect(0, 0, s, s); g.strokeStyle = '#f6c65a'; g.lineWidth = 7; const r = s / 6, h = r * Math.sqrt(3) / 2; for (let row = -1; row < 8; row++) for (let c = -1; c < 5; c++) { const x = c * r * 3 + (row % 2 ? r * 1.5 : 0), y = row * s / 7; g.beginPath(); for (let k = 0; k <= 6; k++) g.lineTo(x + Math.cos(k * Math.PI / 3) * r * .92, y + Math.sin(k * Math.PI / 3) * h * .92); g.stroke(); } }, [4, 4]);
    this.mesh(new T.CylinderGeometry(11.6, 11.6, .12, 6), mat('#fff', { map: comb, roughness: .8 }), [0, L.ARENA_Y, L.ARENA.z], 1, [0, Math.PI / 6, 0]);
    this.nests = L.NESTS.map(q => this.hanger(q.x, L.ARENA_Y, q.z, Math.sign(q.x)));
    this.queen = makeBee(true); this.queen.root.scale.setScalar(1.75); this.scene.add(this.queen.root);
    this.mark = new T.Group(); const mm = this.markM = new T.MeshBasicMaterial({ color: '#ff3030', transparent: true, opacity: .8, depthWrite: false }); this.mark.add(new T.Mesh(new T.RingGeometry(1.75, 2.1, 48).rotateX(-Math.PI / 2), mm), new T.Mesh(new T.RingGeometry(.2, .45, 24).rotateX(-Math.PI / 2), mm)); this.scene.add(this.mark);
    // 엔딩 꿀단지
    const p = this.pot = this.group(0, L.ARENA_Y, L.ARENA.z); part(p, new T.LatheGeometry([[0, 0], [.8, 0], [1.15, .5], [1.2, 1], [.95, 1.5], [1.05, 1.65], [.85, 1.65]].map(v => new T.Vector2(...v)), 32), mat('#c97b3d', { side: T.DoubleSide }), [0, 0, 0], 1); part(p, cyl, mat(HONEY.color, HONEY), [0, 1.5, 0], [.9, .12, .9]); part(p, cyl, this.M.woodD, [.35, 2.1, 0], [.08, 1.5, .08], [0, 0, -.3]);
    for (let i = 0; i < 4; i++) part(p, sph, mat(HONEY.color, HONEY), [Math.cos(i * 1.7) * 1.02, 1.35 - i * .08, Math.sin(i * 1.7) * 1.02], [.18, .42, .14]);
    this.bigHeart = part(p, heartGeo, mat('#ff4d78', { emissive: '#ff2d60', emissiveIntensity: .5 }), [0, 3.9, 0], 1);
  }
  toys() {                                          // 멀리 보이는 거대한 꽃, 벌집 탑, 놀러 다니는 벌
    const stem = mat('#6cb84e');
    for (let i = 0; i < 22; i++) {
      const side = i % 2 ? 1 : -1, s = rr(1, 2.1), g = this.group(side * rr(19, 36), rr(-8, 4), 10 - i * 8), kind = i % 3; g.scale.setScalar(s);
      if (kind < 2) { const h = rr(5, 9), c = ['#ff8fb0', '#fff3df', '#b98cf0', '#ff7a5c', '#7fc4ff'][i % 5]; part(g, cyl, stem, [0, h / 2 - 7, 0], [.22, h + 14, .22]); const f = sub(g, 0, h, 0); f.rotation.set(.75, -side * .5, 0); this.petals(f, mat(c), 9, 1.65, 0, [.62, .12, 1.15], .1); part(f, sph, mat('#ffc83d'), [0, .1, 0], [.95, .45, .95]); part(g, sph, stem, [.9, h * .4, 0], [1, .1, .4], [0, 0, .5]); }
      else { [[1.2, 0], [1.7, .85], [1.9, 1.7], [1.7, 2.55], [1.2, 3.4], [.6, 4.1]].forEach(([r, y], k) => part(g, new T.TorusGeometry(r * .7, .55, 10, 28), mat(k % 2 ? '#e8a332' : '#f7be4d'), [0, y, 0], 1, [Math.PI / 2, 0, 0])); part(g, sph, mat('#e8a332'), [0, 1.9, 0], [1.3, 2.2, 1.3]); part(g, sph, mat('#5b3420'), [-side * 1.75, 1.5, .4], [.4, .55, .55]); part(g, cyl, stem, [0, -8, 0], [.5, 16, .5]); }
      g.traverse(o => { o.castShadow = false; });
    }
    this.bees = Array.from({ length: 7 }, (_, i) => { const b = makeBee(); b.stars.visible = false; b.root.scale.setScalar(.4); b.root.traverse(o => { o.castShadow = false; }); this.scene.add(b.root); return { ...b, x: (i % 2 ? 1 : -1) * rr(11, 17), y: rr(3, 7), z: -i * 23, r: rr(2, 4) }; });
  }

  event(e) {
    const P = this.puffs, gold = ['#ffd23f', '#ffb21e', '#fff0a0'];
    if (e.k === 'cannon') { this.burst(P, 30, e.x, e.y + .6, e.z, { c: ['#ff9dbd', '#fff', '#ffe58a'], s: 4, up: 9, r: .2 }); if (e.i >= 0) this.cannons[e.i].kick = 1; }
    if (e.k === 'puff') { this.burst(P, 10, e.x, e.y + .8, e.z, { c: ['#fff', '#ffe58a'], s: 2, up: 4, r: .14 }); this.cannons[e.i].kick = .6; }
    if (e.k === 'honey') this.burst(P, 26, e.x, e.y + .3, e.z, { c: gold, s: 6, up: 5, r: .2 });
    if (e.k === 'stuck' || e.k === 'guard') this.burst(P, 18, e.x, e.y + 1, e.z, { c: gold, s: 5, up: 5, r: .18 });
    if (e.k === 'guard') this.burst(this.hearts, 8, e.x, e.y + 1.5, e.z, { c: ['#ff4d78', '#ff9dbd'], s: 2, up: 4, g: 0, r: .24, T: 1.2 });
    if (e.k === 'bridge') { for (let i = 0; i < 8; i++) this.burst(P, 7, 0, L.H, L.BRIDGE.z0 - 2 - i * 4.3, { c: gold, s: 5, up: 6, r: .22, T: 1.2 }); this.shake = .5; }
    if (e.k === 'gate') this.burst(this.hearts, 40, 0, L.H + 4, L.GATE_Z + 1, { c: ['#ff4d78', '#ffd23f', '#fff'], s: 7, up: 6, g: 4, r: .32, T: 1.6 });
    if (e.k === 'dive') { this.burst(P, 34, e.x, L.ARENA_Y + .2, e.z, { c: e.stuck ? gold : ['#fff6e8', '#ffe58a'], s: 9, up: 5, r: .24 }); this.shake = .4; }
    if (e.k === 'boss') {
      if (e.m === 'hurt') { this.burst(P, 36, e.x, L.ARENA_Y + 1.5, e.z, { c: ['#ffe14d', '#ff8a2b', '#fff'], s: 9, up: 7, r: .26 }); this.shake = .5; }
      if (e.m === 'clang') this.burst(P, 12, e.x, L.ARENA_Y + 2, e.z, { c: ['#ffe14d', '#fff'], s: 6, up: 3, r: .1 });
      if (e.m === 'dead') { this.burst(this.hearts, 60, 0, L.ARENA_Y + 2, L.ARENA.z, { c: ['#ff4d78', '#ff9dbd', '#ffe14d'], s: 9, up: 9, g: 4, r: .34, T: 2 }); this.shake = .6; }
    }
  }

  update(dt) {
    const w = this.game.world, s = w.s, t = this.t, B = w.byId, k = Math.min(1, dt * 9);
    this.cannons.forEach((g, i) => {
      const c = L.CANNONS[i], to = c.to[c.to.length > 1 ? L.aimOf(s.t) : 0], dx = to.x - c.x, dz = to.z - c.z; let d = Math.atan2(dx, dz) - (g.yaw ??= Math.atan2(dx, dz)); d = Math.atan2(Math.sin(d), Math.cos(d)); g.yaw += d * k;
      g.kick = Math.max(0, g.kick - dt * 2.2); const sq = Math.sin(g.kick * Math.PI * 3) * g.kick * .35; g.cup.rotation.set(0, g.yaw, 0); g.cup.rotateX(.24); g.cup.scale.set(1 - sq * .5, 1 + sq, 1 - sq * .5); g.arrow.rotation.y = g.yaw; g.arrow.position.y = 2.7 + Math.sin(t * 4) * .12; g.arrow.visible = !(i === 2 && s.bridge);
      if (g.bell) g.bell.rotation.z = g.kick > 0 ? Math.sin(t * 24) * g.kick * .6 : Math.sin(t * 2 + i) * .05; if (g.pump) g.pump.scale.set(1, 1, .5 - g.kick * .35).multiplyScalar(1 + Math.sin(t * 5) * .04);
    });
    this.flowers.forEach((g, i) => { const on = s.sides >> i & 1 || s.bridge; g.heart.material.emissiveIntensity = on ? .9 : .1; g.heart.scale.set(.9, .9, .15).multiplyScalar(on ? 1.1 + Math.sin(t * 7) * .06 : 1); g.back.up.position.y = 1.4 + Math.abs(Math.sin(t * 4)) * .4; g.back.visible = true; });
    this.bridge.position.y = B.bridge.y + .3; this.bridge.visible = s.by > .01;
    this.gate.position.y = L.H - s.gate * 8.8; this.gate.visible = s.gate < 1; this.gateFaces.forEach(b => flap(b, t));
    this.tulipP.forEach((p, i) => { p.rotation.x = -.25 - Math.min(1, s.tulip * 1.2) * .35 + Math.sin(t * 2 + i) * .03; });
    this.guards.forEach((b, i) => {
      const q = s.guards[i], r = b.root; r.visible = true; r.position.x += (q.x - r.position.x) * Math.min(1, dt * 20); r.position.z += (q.z - r.position.z) * Math.min(1, dt * 20);
      const y = q.st === 0 ? 1.5 + Math.sin(t * 5 + i) * .15 : .75; r.position.y += (L.H + y - r.position.y) * k; if (q.st === 0) r.rotation.y = -q.a; b.body.rotation.z += ((q.st === 2 ? Math.PI : q.st === 1 ? Math.sin(t * 14) * .15 : 0) - b.body.rotation.z) * k; b.stars.visible = q.st > 0; b.stars.rotation.y = t * 4; flap(b, t, q.st < 2);
      this.hang(this.hives[i], s.hives[i], t); if (q.st === 2) this.hives[i].hive.visible = false;   // 튤립 앞 카메라를 가리지 않게
    });
    this.nests.forEach((o, i) => this.hang(o, s.nests[i], t));
    this.bees.forEach((b, i) => { const a = t * .6 + i * 2; b.root.position.set(b.x + Math.cos(a) * b.r, b.y + (b.z < -125 ? 10 : b.z < -27 ? 6 : 0) + Math.sin(t * 2 + i), b.z + Math.sin(a) * b.r); b.root.rotation.y = -a; flap(b, t); });
    this.boss(s.boss, dt, t);
    this.pot.visible = s.boss.st === 'dead'; this.bigHeart.rotation.y = t * 1.5; this.bigHeart.position.y = 3.7 + Math.sin(t * 2) * .2;
  }
  boss(b, dt, t) {
    const q = this.queen, r = q.root.position, Y = L.ARENA_Y, k = 1 - Math.exp(-dt * 9), down = ['land', 'stuck', 'hurt'].includes(b.st), diving = b.st === 'aim' && b.t > 1.35;
    let x = b.x, z = b.z, y = 4.6 + Math.sin(t * 3) * .3;
    if (b.st === 'aim') { const f = Math.min(1, b.t / 1); x += (b.tx - b.x) * f; z += (b.tz - b.z) * f; y = 6; if (diving) { const d = (b.t - 1.35) / .3; y = 6 - d * d * 4.7; } }
    if (down) y = 1.3; if (b.st === 'sleep') y = 5 + Math.sin(t * 2) * .4; if (b.st === 'dead') { x = L.ARENA.x - 5.5; z = L.ARENA.z - 3; y = 1.6; }
    const f = diving || down ? Math.min(1, dt * 26) : k; if (!r.lengthSq() || Math.hypot(r.x - x, r.z - z) > 30) r.set(x, Y + y, z); else { r.x += (x - r.x) * f; r.z += (z - r.z) * f; r.y += (Y + y - r.y) * f; }
    const P = this.game.players, p = b.st === 'aim' ? P[b.who] : null, tx = (p ? p.x : (P.pig.x + P.rabbit.x) / 2) - r.x, tz = (p ? p.z : (P.pig.z + P.rabbit.z) / 2) - r.z; let d = Math.atan2(tx, tz) - q.root.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); if (!down) q.root.rotation.y += d * k;
    const diz = b.st === 'stuck' || b.st === 'hurt'; q.stars.visible = diz; q.stars.rotation.y = t * 4; q.body.rotation.x += ((diving || b.st === 'land' ? .75 : 0) - q.body.rotation.x) * k; q.body.rotation.z = diz ? Math.sin(t * 12) * .14 : 0; q.eyes.forEach(e => { e.scale.y = diz ? .25 : 1; });
    const sq = b.st === 'hurt' ? .6 : 1; q.body.scale.set(1 + (1 - sq) * .5, sq, 1 + (1 - sq) * .5); flap(q, t, b.st !== 'hurt');
    this.mark.visible = b.st === 'aim'; if (b.st === 'aim') { const lock = b.t >= 1; this.mark.position.set(b.tx, Y + .15, b.tz); this.mark.scale.setScalar(lock ? 1 : 1.5 - b.t * .5); this.markM.color.set(lock ? '#ff2020' : '#ffb21e'); }
  }

  camera(who, p, wide) {
    const g = this.game, pig = g.players.pig, arena = p.z < -129, far = (arena ? 15.5 : p.fly ? 14 : 11.5) * wide, hi = (arena ? 11.5 : 7.4) * wide;
    const x = p.x * .85, y = Math.max(p.y, p.z < -129 ? 9 : p.z < -27 ? 3 : -2), pos = V(x, y + hi, p.z + far), look = V(x, y + 1.2, p.z - (arena ? 3 : 4.5));
    // 토끼가 뒤돌아 종을 맞힐 때: 대포와 돼지가 함께 보이도록 카메라를 뒤로 뺀다
    if (who === 'rabbit' && !p.fly) {
      if (p.z < -28 && p.z > -39 && pig.cp < 1) { pos.set(1, L.H + 13, 5); look.set(1, 3, -20); }
      if (p.z < -62 && p.z > -72 && !g.world.s.bridge) { pos.set(p.x * .4, L.H + 15, -31); look.set(p.x * .35, L.H, -57); }
    }
    return { pos, look };
  }
}
/** 윗면이 평평한 둥근 네모 (꽃섬 가운데) */
class RoundTop extends T.CylinderGeometry { constructor(x, z) { super(1, .8, .6, 40); this.scale(x * 1.18, 1, z * 1.18); } }
