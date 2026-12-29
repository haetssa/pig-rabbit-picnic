// 4스테이지 해변의 그림
import * as T from 'three';
import * as L from './s4-level.js';
import { mat, part } from '../characters.js';
import { V, sph, cyl, cone, box, rbox, rr, canvasTex, heartGeo, StageView } from '../viewkit.js';

const sub = (g, x, y, z) => { const o = new T.Group(); o.position.set(x, y, z); g.add(o); return o; };
const flat = (w, d, m) => { const o = new T.Mesh(new T.PlaneGeometry(w, d).rotateX(-Math.PI / 2), m); o.receiveShadow = true; return o; };
const water = (o = {}) => new T.MeshStandardMaterial({ color: '#3fc6dd', roughness: .15, metalness: .05, transparent: true, opacity: .8, emissive: '#1794b5', emissiveIntensity: .3, ...o });
const ripple = rep => canvasTex(256, (g, s) => { g.fillStyle = '#dff8ff'; g.fillRect(0, 0, s, s); g.strokeStyle = '#ffffff'; g.lineWidth = 5; for (let i = 0; i < 26; i++) { const x = rr(0, s), y = rr(0, s), r = rr(14, 34); g.globalAlpha = rr(.4, 1); g.beginPath(); g.arc(x, y, r, .3, 2.6); g.stroke(); } g.globalAlpha = 1; }, rep);
const stripes = (a, b, n = 6) => canvasTex(128, (g, s) => { for (let i = 0; i < n; i++) { g.fillStyle = i % 2 ? b : a; g.fillRect(i * s / n, 0, s / n + 1, s); } });
const word = (t, bg, size = 74) => canvasTex(256, (g, s) => { g.fillStyle = bg; g.beginPath(); g.roundRect(6, 6, s - 12, s - 12, 50); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 12; g.stroke(); g.font = `900 ${size}px sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff'; g.fillText(t, s / 2, s / 2 + 6); });
/** 파라솔 (펼친 지름 약 5.6) */
function parasol(parent, a, b) {
  const g = sub(parent, 0, 0, 0), top = sub(g, 0, 2.6, 0); part(g, cyl, mat('#fff6ea'), [0, 1.3, 0], [.09, 2.8, .09]);
  for (let i = 0; i < 10; i++) { const s = part(top, new T.SphereGeometry(2.8, 6, 8, i * Math.PI / 5, Math.PI / 5, 0, Math.PI * .42), mat(i % 2 ? a : b, { side: T.DoubleSide }), [0, -1.2, 0], [1, .55, 1]); s.castShadow = true; } part(top, sph, mat(a), [0, .4, 0], .16); g.top = top; return g;
}

function makeCrab() {
  const root = new T.Group(), roll = sub(root, 0, 1.75, 0), or = mat('#ff7a4d', { roughness: .5 }), pale = mat('#ffd9b8'), dark = mat('#40263a'), shM = mat('#c9a2f2', { roughness: .4 }), shD = mat('#9a6fd6', { roughness: .4 }), cream = mat('#fff3df');
  // 껍데기: 돌돌 말린 소라
  const shell = sub(roll, 0, 0, -.15); part(shell, sph, shM, [0, .15, 0], [1.75, 1.65, 1.7]);
  for (const [z, r, y] of [[-.7, 1.42, .35], [-1.35, 1.02, .75], [-1.85, .66, 1.15], [-2.2, .36, 1.5]]) { part(shell, sph, shM, [0, y, z], r); part(shell, new T.TorusGeometry(r * .94, .13, 10, 30), shD, [0, y, z + .1], 1, [.5, 0, 0]); }
  part(shell, new T.TorusGeometry(1.6, .18, 10, 34), shD, [0, .1, .2], 1, [.2, 0, 0]); for (const [x, y] of [[-1, 1.2], [0, 1.75], [1, 1.2]]) part(shell, cone, cream, [x, y, .2], [.22, .5, .22], [0, 0, -x * .6]);
  // 몸
  const body = sub(roll, 0, -.55, .7); part(body, sph, or, [0, 0, 0], [1.35, .8, 1.05]); const belly = part(body, sph, pale, [0, -.42, .05], [1.1, .6, .9]);
  const bull = sub(body, 0, -1.02, .1); [['#ff5d5d', .72], ['#fff', .48], ['#ff5d5d', .24]].forEach(([c, r], i) => part(bull, new T.CylinderGeometry(r, r, .06, 28), mat(c, { emissive: c, emissiveIntensity: .3 }), [0, -.03 * i, 0], 1));
  const eyes = [-1, 1].map(s => { const e = sub(body, s * .42, .6, .65); part(e, cyl, or, [0, .15, 0], [.1, .6, .1]); part(e, sph, mat('#fff'), [0, .55, 0], .3); part(e, sph, dark, [0, .56, .2], [.16, .2, .14]); return e; });
  const lids = eyes.map(e => part(e, sph, or, [0, .62, .02], [.33, .26, .33]));
  part(body, new T.TorusGeometry(.2, .05, 8, 16, Math.PI), dark, [0, .02, 1.04], 1, [0, 0, Math.PI]); for (const s of [-1, 1]) part(body, sph, mat('#ffb0a0'), [s * .7, .12, .82], [.17, .1, .08]);
  const claws = [-1, 1].map(s => { const c = sub(body, s * 1.35, .1, .7); part(c, sph, or, [s * .2, 0, .1], [.4, .26, .26]); const h = sub(c, s * .55, .1, .5); part(h, sph, or, [0, 0, 0], [.52, .4, .6]); part(h, cone, or, [-.2, .02, .75], [.2, .7, .18], [Math.PI / 2, 0, 0]); part(h, cone, or, [.24, .02, .7], [.15, .55, .14], [Math.PI / 2, 0, 0]); return c; });
  const legs = [-1, 1].flatMap(s => [-.5, .05, .55].map(z => { const l = sub(body, s * 1.1, -.25, z); part(l, cyl, or, [s * .35, -.05, 0], [.12, .9, .12], [0, 0, s * 1.15]); part(l, cone, or, [s * .8, -.55, 0], [.13, .8, .13], [Math.PI, 0, s * .2]); return l; }));
  const stars = sub(root, 0, 4.6, 0); for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; part(stars, new T.OctahedronGeometry(1), mat('#ffe14d', { emissive: '#ffb300', emissiveIntensity: .7 }), [Math.cos(a) * 1.5, 0, Math.sin(a) * 1.5], [.18, .28, .18]); }
  return { root, roll, shell, body, bull, belly, eyes, lids, claws, legs, stars };
}

export class View4 extends StageView {
  constructor(v) {
    super(v, L, { grass: ['#f7e2ae', '#fff0c8', '#ecd094', '#f3d9a0'], dirt: ['#dcb77c', '#caa268', '#e8c892'], tuft: ['#8fc46a', '#a9d37c', '#79b35c'], hedge: ['#ff9486', '#ffb59e', '#ff7f97'], fog: '#c4eef5', sky: [[.80, .95, .98], [.28, .66, .93], [.98, .97, .88]], light: ['#f4fdff', '#d9b98c', '#fff0cc'], ball: ['#8fe3f5', '#ffffff'], cloud: '#ffffff', cloudGlow: '#dff4ff' });
    const all = this.L; this.L = { ...L, ISLANDS: L.ISLANDS.filter(i => i.id !== 'C') }; this.islands(); this.L = all;   // 부두는 따로 그린다
    this.berries(); this.sky(); this.clouds.forEach(c => { if (c.position.y < 8) c.position.y += 22; }); this.sea(); this.lanes(); this.beach(); this.pier(); this.arena(); this.toys();
  }
  bare(id, x) { return id === 'S' || id === 'P' || id === 'R' || Math.abs(x) < (id === 'D' ? 11.5 : 8); }

  sea() {
    this.seaT = ripple([26, 26]); const m = water({ map: this.seaT, opacity: 1, transparent: false }); const s = flat(420, 420, m); s.position.set(0, L.SEA - .15, -90); this.scene.add(s);
    this.lapping = L.ISLANDS.filter(i => !['C', 'P', 'R'].includes(i.id)).map(i => { const o = flat(i.hx * 2 + 1.6, i.z0 - i.z1 + 1.6, new T.MeshBasicMaterial({ color: '#fff', transparent: true, opacity: .5, depthWrite: false })); o.position.set(i.x, L.SEA - .05, (i.z0 + i.z1) / 2); this.scene.add(o); return o; });
  }
  lanes() {
    const [n0, n1] = L.NET, rock = mat('#b59a7c', { roughness: 1 }), post = mat('#8e5f38');
    const netM = canvasTex(128, (g, s) => { g.clearRect(0, 0, s, s); g.strokeStyle = '#fffdf0'; g.lineWidth = 7; g.beginPath(); g.moveTo(0, 0); g.lineTo(s, s); g.moveTo(s, 0); g.lineTo(0, s); g.stroke(); });
    const net = (x, a, b, h) => {
      const len = a - b, t = netM.clone(); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(len / 1.2, h / 1.2); t.needsUpdate = true;
      const o = new T.Mesh(new T.PlaneGeometry(len, h).rotateY(Math.PI / 2), new T.MeshBasicMaterial({ map: t, transparent: true, opacity: .55, side: T.DoubleSide, depthWrite: false })); o.position.set(x, h / 2, (a + b) / 2); this.scene.add(o);
      for (let i = 0, n = Math.round(len / 6.3); i <= n; i++) { this.mesh(cyl, post, [x, h / 2 - .2, a - len * i / n], [.13, h + .6, .13]); this.mesh(sph, mat(i % 2 ? '#ff6b81' : '#fff'), [x, h + .15, a - len * i / n], .24); } this.mesh(rbox(.12, .12, len, .05), post, [x, h, (a + b) / 2]);
    };
    net(0, n0, n1, 5.6); for (const x of [-9.8, 9.8]) { net(x, -16, n1, 3.4); this.mesh(rbox(.8, 9, -16 - n1, .2), rock, [x, -4.6, (n1 - 16) / 2]); } this.mesh(rbox(.7, 9, -16 - n1, .2), rock, [0, -4.6, (n1 - 16) / 2]);
    this.laneT = ripple([1.6, 6]); this.lane = [-1, 1].map(s => { const o = flat(9, -16 - n1, water({ map: this.laneT })); o.position.set(s * L.LANE, 0, (n1 - 16) / 2); this.scene.add(o); return o; });
    for (const s of [-1, 1]) { const b = L.BAR; this.mesh(rbox(9, 1.6, b.z0 - b.z1, .3), mat('#e6c88e', { roughness: 1 }), [s * L.LANE, b.y - .8, (b.z0 + b.z1) / 2]); for (let i = 0; i < 6; i++) this.mesh(i % 2 ? sph : cone, mat(['#ffb7a0', '#fff', '#ffd36b'][i % 3]), [s * L.LANE + rr(-3.8, 3.8), b.y + .1, b.z0 - 1 - i * 1.9], [.28, .2, .28]); }
    // 튜브 뗏목
    this.floats = [-1, 1].map(s => L.FLOATS.map((f, i) => { const g = this.group(s * L.LANE, 0, f.z), c = s < 0 ? '#ff8fb0' : '#6fb7f5'; part(g, rbox(L.FLOAT_HX * 2, .6, f.hz * 2, .28), mat('#fff', { map: stripes(c, '#fff6ea') }), [0, 0, 0], 1); for (const x of [-1, 1]) part(g, new T.CapsuleGeometry(.32, f.hz * 2 - .7, 6, 14).rotateX(Math.PI / 2), mat(c), [x * (L.FLOAT_HX - .2), .02, 0], 1); return g; }));
    // 물레방아 발판(돼지)과 밸브(토끼). 바꾸는 쪽 길의 색을 쓴다
    this.pads = L.PADS.map(q => { const g = this.group(q.x, 0, q.z); part(g, cyl, mat('#fff3df'), [0, .04, 0], [1.7, .12, 1.7]); part(g, cyl, mat('#6fb7f5'), [0, .1, 0], [1.4, .1, 1.4]); const t = flat(2, 2, new T.MeshBasicMaterial({ map: word('쿵', '#3f8fe8', 130), transparent: true })); t.position.y = .17; g.add(t);
      const w = g.wheel = sub(g, -2.7, 1.3, 0); part(w, new T.TorusGeometry(1.05, .13, 8, 28), post, [0, 0, 0], 1); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; part(w, rbox(.5, .62, 1, .08), this.M.wood, [Math.cos(a) * 1.05, Math.sin(a) * 1.05, 0], 1, [0, 0, a + Math.PI / 2]); } part(g, cyl, post, [-2.7, .6, -.3], [.12, 1.4, .12]); return g; });
    this.valves = L.VALVES.map(q => { const g = this.group(q.x, q.y, q.z); part(g, cyl, mat('#7f8fa8', { metalness: .3 }), [0, -5, -.35], [.26, 9.6, .26]); const w = g.wheel = sub(g, 0, 0, 0); part(w, new T.TorusGeometry(.8, .15, 12, 32), mat('#ff6f94'), [0, 0, 0], 1); for (let i = 0; i < 3; i++) part(w, rbox(1.5, .15, .12, .05), mat('#ff8fb0'), [0, 0, 0], 1, [0, 0, i * Math.PI / 3]); part(w, sph, this.M.gold, [0, 0, .1], .24); return g; });
    // 길 안내
    for (const [x, t, c] of [[-5, '🐷', '#ff8fb0'], [5, '🐰', '#6fb7f5']]) { const o = flat(3.2, 3.2, new T.MeshBasicMaterial({ map: word(t, c, 130), transparent: true, depthWrite: false })); o.position.set(x, .03, -7.5); this.scene.add(o); }
    this.gauge = [-1, 1].map(s => { const g = this.group(s * 1.1, 0, -16.6); part(g, rbox(.7, 7, .2, .1), mat('#fff6ea'), [0, -2.9, 0], 1); g.ball = part(g, sph, mat(s < 0 ? '#ff6f94' : '#3f8fe8', { emissive: s < 0 ? '#ff6f94' : '#3f8fe8', emissiveIntensity: .4 }), [0, 0, .2], .4); return g; });
  }
  beach() {                                          // 파도가 드나드는 젖은 모래밭
    const w = flat(17.6, 67, mat('#c99f6b', { roughness: .45, map: ripple([3, 11]) })); w.position.set(0, L.WET + .02, -100); this.scene.add(w);
    const sand = mat('#e9c37e', { roughness: 1 }), sandD = mat('#d3a761', { roughness: 1 });
    this.hides = L.HIDE.map((q, i) => {
      const g = this.group(q.x, L.WET, q.z), ring = new T.Mesh(new T.PlaneGeometry(5.2, 3.4).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: '#6ee7a0', transparent: true, opacity: .3, depthWrite: false })); ring.position.set(0, .05, 2.1); g.add(ring); g.ring = ring;
      if (i % 2 === 0) {
        const m = g.pile = sub(g, 0, 0, 1.9); part(m, sph, sand, [0, 0, 0], [1.5, .22, 1.5]); part(m, cyl, sandD, [0, .16, 0], [1, .1, 1]); part(m, heartGeo, mat('#ff8fb0'), [0, .24, 0], [.5, .5, .1], [-Math.PI / 2, 0, 0]);
        const k = g.wall = sub(g, 0, 0, 0); part(k, rbox(5.4, 1.9, 1.1, .25), sand, [0, .85, 0], 1); for (let j = -2; j <= 2; j++) { part(k, cyl, sand, [j * 1.2, 2, 0], [.42, .6, .42]); part(k, sph, sandD, [j * 1.2, .9, .5], [.3, .3, .1]); } part(k, cyl, mat('#fff'), [0, 2.9, 0], [.04, 1.4, .04]); part(k, box, mat('#ff6b81'), [.36, 3.3, 0], [.7, .45, .04]);
      } else {
        const p = g.par = sub(g, 0, .2, .7), u = parasol(p, '#ff6b81', '#fff6ea'); u.rotation.x = -1.15; u.position.y = .7; g.u = u; part(g, sph, sand, [0, 0, .7], [1, .3, 1]);
      }
      return g;
    });
    // 파도
    const v = this.wave = this.group(0, L.WET, 0), wm = water({ opacity: .88, side: T.DoubleSide }); part(v, new T.CylinderGeometry(2.3, 2.3, 17.4, 28, 1, false, 0, Math.PI).rotateZ(Math.PI / 2), wm, [0, 0, -.6], [1, 1.75, 1]);
    const foam = mat('#fff', { emissive: '#dff6ff', emissiveIntensity: .4 }); this.foam = Array.from({ length: 24 }, (_, i) => part(v, sph, foam, [(i % 12 - 5.5) * 1.45, i < 12 ? 3.9 : .3, i < 12 ? .4 : 1.9], i < 12 ? .75 : .6));
  }
  pier() {
    const c = L.ISLANDS.find(i => i.id === 'C'), len = c.z0 - c.z1, a = mat('#c99a63', { roughness: .9 }), b = mat('#b98753', { roughness: .9 }), n = 22;
    for (let i = 0; i < n; i++) this.mesh(rbox(20, .35, len / n - .06, .06), i % 2 ? a : b, [0, -.175, c.z0 - (i + .5) * len / n]);
    for (const x of [-9, -3, 3, 9]) for (let i = 0; i < 4; i++) this.mesh(cyl, this.M.woodD, [x, -4.4, c.z0 - .6 - i * 6.6], [.38, 8.4, .38]);
    for (const x of [-9.7, 9.7]) { for (let i = 0; i <= 5; i++) { this.mesh(cyl, this.M.woodD, [x, .7, c.z0 - .4 - i * 4.2], [.18, 1.6, .18]); this.mesh(sph, mat('#fff'), [x, 1.55, c.z0 - .4 - i * 4.2], .25); } this.mesh(rbox(.16, .16, len, .06), mat('#fff6ea'), [x, 1.1, (c.z0 + c.z1) / 2]); }
    // 유리관 둘과 별 눈금
    const glass = new T.MeshStandardMaterial({ color: '#e8fbff', transparent: true, opacity: .28, roughness: .1, side: T.DoubleSide, depthWrite: false }), H = 6, [lo, hi] = L.MARK;
    this.tubes = [-7.6, 7.6].map((x, i) => { const g = this.group(x, .3, L.GATE_Z + 1.3), c = i ? '#3f8fe8' : '#ff6f94'; part(g, cyl, mat('#fff3df'), [0, -.1, 0], [1.3, .4, 1.3]); part(g, cyl, glass, [0, H / 2, 0], [.95, H, .95]).castShadow = false; g.w = part(g, new T.CylinderGeometry(.85, .85, 1, 28).translate(0, .5, 0), mat(c, { emissive: c, emissiveIntensity: .35, roughness: .2 }), [0, .1, 0], 1);
      for (const y of [lo, hi]) part(g, new T.TorusGeometry(1.02, .08, 8, 32), this.M.gold, [0, y * H, 0], 1, [Math.PI / 2, 0, 0]); g.zone = part(g, new T.CylinderGeometry(1.03, 1.03, (hi - lo) * H, 28, 1, true), new T.MeshBasicMaterial({ color: '#ffd83d', transparent: true, opacity: .3, side: T.DoubleSide, depthWrite: false }), [0, (lo + hi) / 2 * H, 0], 1); g.zone.castShadow = false;
      const st = new T.Shape(); for (let k = 0; k < 10; k++) { const a = k * Math.PI / 5 + Math.PI / 2, r = k % 2 ? .24 : .55; k ? st.lineTo(Math.cos(a) * r, Math.sin(a) * r) : st.moveTo(Math.cos(a) * r, Math.sin(a) * r); } g.star = part(g, new T.ExtrudeGeometry(st, { depth: .12, bevelEnabled: false }), mat('#ffd83d', { emissive: '#ffb300', emissiveIntensity: .5 }), [i ? -1.6 : 1.6, (lo + hi) / 2 * H, .3], 1); part(g, sph, mat('#fff6ea'), [0, H + .1, 0], [1.05, .3, 1.05]); return g; });
    const p = this.pump = this.group(L.TUBE.pad.x, 0, L.TUBE.pad.z); part(p, cyl, mat('#fff3df'), [0, .05, 0], [1.7, .12, 1.7]); p.top = part(p, cyl, mat('#ff8fb0'), [0, .15, 0], [1.35, .16, 1.35]); part(p, heartGeo, mat('#ff4d78'), [0, .25, 0], [.6, .6, .1], [-Math.PI / 2, 0, 0]);
    const t = L.TUBE.tap, f = this.tap = this.group(t.x, t.y, t.z), steel = mat('#b9c6d8', { metalness: .4, roughness: .35 }); part(f, cyl, steel, [0, -1.3, -.2], [.18, 2.6, .18]); f.wheel = sub(f, 0, 0, .1); part(f.wheel, new T.TorusGeometry(.62, .13, 12, 28), mat('#5aa5f5'), [0, 0, 0], 1); for (let i = 0; i < 2; i++) part(f.wheel, rbox(1.1, .14, .1, .04), mat('#8cc4ff'), [0, 0, 0], 1, [0, 0, i * Math.PI / 2]); part(f, cyl, steel, [1, -.4, 0], [.14, 2, .14], [0, 0, Math.PI / 2]);
    // 모래성 문
    const g = this.gate = this.group(0, 0, L.GATE_Z), sand = mat('#efcf90', { roughness: 1 }), sandD = mat('#d8b06c', { roughness: 1 }); part(g, rbox(12.6, 5.4, 1, .2), sand, [0, 2.7, 0], 1); for (let i = -5; i <= 5; i += 2) part(g, rbox(1.1, .9, 1.05, .15), sand, [i * 1.1, 5.7, 0], 1); for (const x of [-6.2, 6.2]) { part(g, cyl, sand, [x, 3.4, 0], [1.2, 7, 1.2]); part(g, cone, mat('#ff8f7a'), [x, 7.8, 0], [1.5, 2, 1.5]); } part(g, new T.CylinderGeometry(1.9, 1.9, .2, 32, 1, false, -Math.PI / 2, Math.PI).rotateX(Math.PI / 2), sandD, [0, 1.8, .5], 1); part(g, box, sandD, [0, .9, .5], [3.8, 1.8, .2]);
    this.lock = part(g, heartGeo, mat('#ff4d78', { emissive: '#ff2d60', emissiveIntensity: .3 }), [0, 3.9, .75], .8); for (const x of [-9.4, 9.4]) this.mesh(rbox(1, 5, 1, .2), sand, [x, 2.4, L.GATE_Z]);
  }
  arena() {
    const star = canvasTex(512, (g, s) => { const c = s / 2; g.clearRect(0, 0, s, s); [['#fff3df', .98], ['#8fdcec', .9], ['#fff3df', .72], ['#ffb7a0', .64], ['#fff3df', .45]].forEach(([k, r]) => { g.fillStyle = k; g.beginPath(); g.arc(c, c, c * r, 0, 7); g.fill(); }); g.fillStyle = '#ffd36b'; g.beginPath(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, r = c * (i % 2 ? .14 : .36); g.lineTo(c + Math.cos(a) * r, c + Math.sin(a) * r); } g.fill(); });
    const o = this.mesh(new T.CircleGeometry(10.5, 64), mat('#fff', { map: star, roughness: 1, transparent: true }), [0, .02, L.ARENA.z], 1, [-Math.PI / 2, 0, 0]); o.castShadow = false;
    const rock = mat('#a9a0b5', { roughness: 1 }), top = mat('#c9c2d4', { roughness: 1 }); this.rocks = L.ROCKS.map(([x, z], i) => { const g = this.group(x, 0, z); part(g, rbox(3.5, L.ROCK.h - .1, 3.5, .45), rock, [0, L.ROCK.h / 2 - .05, 0], 1); part(g, rbox(3.2, .3, 3.2, .14), top, [0, L.ROCK.h - .15, 0], 1); const s = part(g, sph, mat(i % 2 ? '#ff8f7a' : '#ffc542'), [1.2, L.ROCK.h * .6, 1.7], [.35, .35, .12]); s.castShadow = false; g.glow = new T.Mesh(new T.RingGeometry(1.2, 1.5, 32).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: '#6ee7a0', transparent: true, opacity: .9, depthWrite: false })); g.glow.position.y = L.ROCK.h + .04; g.add(g.glow); return g; });
    this.crab = makeCrab(); this.scene.add(this.crab.root);
    this.arrow = new T.Group(); const am = this.arrowM = new T.MeshBasicMaterial({ color: '#ffb21e', transparent: true, opacity: .55, depthWrite: false, side: T.DoubleSide }); const line = flat(3.6, 15, am); line.position.z = 8.5; const tip = new T.Mesh(new T.CircleGeometry(2.8, 3, Math.PI / 6 * 0).rotateX(-Math.PI / 2).rotateY(-Math.PI / 2), am); tip.position.z = 17; this.arrow.add(line, tip); this.scene.add(this.arrow);
    this.floodM = flat(28, 30, water({ map: ripple([4, 4]), opacity: .75 })); this.floodM.position.set(0, 0, -171); this.scene.add(this.floodM);
    // 조개 보물
    const p = this.gift = this.group(0, 0, L.ARENA.z), pink = mat('#ffb7cf', { side: T.DoubleSide, roughness: .4 }); for (const [r, s] of [[0, 1], [-1.9, 1]]) { const h = sub(p, 0, .35, r ? -1.1 : 0); h.rotation.x = r ? -1.15 : 0; for (let i = -3; i <= 3; i++) part(h, sph, pink, [i * .4, 0, r ? 1 : -.05], [.3, .22, 1.25 - Math.abs(i) * .13], [0, i * .16, 0]); }
    part(p, sph, mat('#fffaf5', { roughness: .1, emissive: '#ffe3f0', emissiveIntensity: .4 }), [0, 1.05, .1], .62); this.bigHeart = part(p, heartGeo, mat('#ff4d78', { emissive: '#ff2d60', emissiveIntensity: .5 }), [0, 3.9, 0], 1);
  }
  toys() {
    const leaf = mat('#5bbd6a', { side: T.DoubleSide }), trunk = mat('#b98753'); let n = 0;
    for (let i = 0; i < 24; i++) {
      const s = i % 2 ? 1 : -1, g = this.group(s * rr(19, 40), L.SEA, 12 - i * 8.6), kind = i % 4; g.scale.setScalar(rr(1, 1.6));
      if (kind < 2) { part(g, sph, mat('#f3d79b', { roughness: 1 }), [0, -.3, 0], [4.2, 1.2, 3.4]); const lean = rr(-.12, .12); for (let k = 0; k < 6; k++) part(g, cyl, trunk, [k * k * .06 * s, 1 + k * 1.05, 0], [.32 - k * .02, 1.15, .32 - k * .02], [0, 0, -k * .06 * s + lean]); const c = sub(g, 1.6 * s, 7.1, 0); for (let k = 0; k < 7; k++) { const l = sub(c, 0, 0, 0); l.rotation.set(0, k * .9, 0); part(l, sph, leaf, [1.5, -.25, 0], [1.7, .08, .42], [0, 0, -.35]); } for (let k = 0; k < 3; k++) part(c, sph, mat('#8e5f38'), [Math.cos(k * 2) * .4, -.35, Math.sin(k * 2) * .4], .3); }
      else if (kind === 2) { const b = this.boats ||= []; part(g, rbox(3.4, 1, 1.5, .4), mat(['#ff6b81', '#5aa5f5', '#ffc542'][n % 3]), [0, .4, 0], 1); part(g, cyl, trunk, [0, 3, 0], [.08, 4.6, .08]); const sh = new T.Shape(); sh.moveTo(0, 0); sh.lineTo(2, 0); sh.lineTo(0, 3.6); part(g, new T.ShapeGeometry(sh), mat('#fff', { side: T.DoubleSide }), [.15, 1.3, 0], 1); b.push(g); n++; }
      else { part(g, sph, mat('#fff'), [0, .6, 0], 1.3); for (let k = 0; k < 3; k++) part(g, new T.SphereGeometry(1.32, 14, 20, k * Math.PI * 2 / 3, Math.PI / 3), mat(['#ff6b81', '#5aa5f5', '#ffc542'][k]), [0, .6, 0], 1, [.4, 0, .3]); (this.boats ||= []).push(g); }
      g.traverse(o => { o.castShadow = false; });
    }
  }

  event(e) {
    const P = this.puffs, sea = ['#8fe3f5', '#fff', '#c8f4ff'], sand = ['#f3d79b', '#e0b872', '#fff0c8'], boom = (n, o, y = .3) => this.burst(P, n, e.x, e.y + y, e.z, { c: sea, s: 5, up: 5, r: .18, ...o }), love = (n, y, z) => this.burst(this.hearts, n, 0, y, z, { c: ['#ff4d78', '#ffd23f', '#fff'], s: 7, up: 6, g: 4, r: .32, T: 1.6 });
    if (e.k === 'sluice') { boom(18, {}); this.spin = 1; }
    if (e.k === 'sand' || e.k === 'crumble') { this.burst(P, 26, e.x, e.y + .6, e.z, { c: sand, s: 5, up: 5, r: .24 }); if (e.k === 'crumble') this.burst(P, 20, e.x, e.y + 1, e.z, { c: sea, s: 6, up: 7, r: .2 }); }
    if (e.k === 'parasol') boom(14, { c: ['#ff6b81', '#fff'] });
    if (e.k === 'calm') love(24, 1, -136);
    if (e.k === 'pump' || e.k === 'tap') { boom(12, { s: 3 }); this.pumpK = 1; }
    if (e.k === 'spill') boom(26, { up: 7 }, 1);
    if (e.k === 'gate') love(40, 4, L.GATE_Z + 1);
    if (e.k === 'thud') { boom(30, { c: [...sand, '#fff'], s: 8, up: 6, r: .26 }); this.shake = .5; }
    if (e.k === 'tickle') boom(14, { c: ['#ffd9b8', '#ff8fb0', '#fff'] });
    if (e.k === 'flood') { for (let i = 0; i < 6; i++) this.burst(P, 9, rr(-11, 11), .8, rr(-183, -160), { c: sea, s: 5, up: 7, r: .24 }); this.shake = .4; }
    if (e.k === 'die' && e.z < -15 && e.z > -134) this.burst(P, 26, e.x, e.y + 1, e.z, { c: sea, s: 5, up: 9, r: .24, T: .9 });
    if (e.k === 'boss') {
      if (e.m === 'dizzy') this.burst(P, 26, e.x, 2, e.z, { c: ['#ffe14d', '#fff', ...sand], s: 6, up: 6, r: .22 });
      if (e.m === 'clang') this.burst(P, 12, e.x, 2.4, e.z, { c: ['#ffe14d', '#fff'], s: 6, up: 3, r: .1 });
      if (e.m === 'hurt') { this.burst(P, 40, e.x, 2, e.z, { c: ['#ffe14d', '#ff8a2b', '#c9a2f2', '#fff'], s: 9, up: 8, r: .26 }); this.shake = .5; }
      if (e.m === 'dead') { this.burst(this.hearts, 60, 0, 2, L.ARENA.z, { c: ['#ff4d78', '#ff9dbd', '#ffe14d'], s: 9, up: 9, g: 4, r: .34, T: 2 }); this.shake = .6; }
    }
  }
  update(dt) {
    const w = this.game.world, s = w.s, t = this.t, down = (v, k = 2) => Math.max(0, (v || 0) - dt * k); this.spin = down(this.spin, .8); this.pumpK = down(this.pumpK, 4);
    this.seaT.offset.set(t * .008, t * .012); this.laneT.offset.y = t * .05; this.lapping.forEach((o, i) => { const k = 1 + Math.sin(t * 1.3 + i) * .012; o.scale.set(k + .01, 1, k); o.material.opacity = .35 + Math.sin(t * 1.3 + i) * .15; });
    [s.wl, s.wr].forEach((k, i) => { const y = L.waterY(k); this.lane[i].position.y = y; this.floats[i].forEach((f, j) => { f.position.y = y + .1; f.rotation.z = Math.sin(t * 1.6 + i + j) * .012; }); this.gauge[i].ball.position.y = -5.8 + k * 5.6; });
    this.pads.forEach(p => { p.wheel.rotation.z -= dt * (.4 + this.spin * 7); }); this.valves.forEach(p => { p.wheel.rotation.z += dt * this.spin * 6; p.position.y = L.VALVES[0].y + Math.sin(t * 2 + p.position.z) * .04; });
    this.hides.forEach((g, i) => { const up = s.up >> i & 1, k = Math.min(1, dt * 14); if (g.wall) { g.k = (g.k || 0) + (up - (g.k || 0)) * k; g.wall.visible = g.k > .02; g.wall.scale.y = Math.max(.01, g.k); g.pile.visible = !up; } else { g.k = (g.k ?? .12) + ((up ? 1 : .12) - (g.k ?? .12)) * k; g.u.top.scale.set(g.k, 1 + (1 - g.k) * .5, g.k); g.u.rotation.x = up ? -1.15 : -.3 + Math.sin(t * 2 + i) * .03; } g.ring.material.color.set(up ? '#6ee7a0' : '#ffd36b'); g.ring.material.opacity = up ? .4 : .18 + Math.sin(t * 4) * .06; });
    const z = w.wave(); this.wave.visible = z !== null && z > L.WAVE.z0 + .5; if (z !== null) { const k = Math.min(1, Math.max(.25, (L.WAVE.z0 + 4 - z) / -8 + .25)) * Math.min(1, (L.WAVE.z1 - z) / 3 + .2); this.wave.position.z = z; this.wave.scale.set(1, k, 1); this.foam.forEach((f, i) => { f.position.y = (i < 12 ? 3.9 : .3) + Math.sin(t * 13 + i * 1.7) * .22; }); }
    const H = 6, ok = v => v >= L.MARK[0] && v <= L.MARK[1]; [s.pt, s.rt].forEach((v, i) => { const g = this.tubes[i], y = ok(v) || s.gateOpen; g.w.scale.y = Math.max(.01, v * H - .1); g.zone.material.opacity = y ? .55 : .25; g.zone.material.color.set(y ? '#6ee7a0' : '#ffd83d'); g.star.scale.setScalar(y ? 1.25 + Math.sin(t * 8) * .1 : 1); g.star.rotation.z = y ? t * 2 : 0; });
    this.pump.top.position.y = .15 - this.pumpK * .1; this.tap.wheel.rotation.z += dt * (s.tap ? 3 : 0); if (s.tap && Math.random() < dt * 16) this.burst(this.puffs, 1, 7.6, 6, L.GATE_Z + 1.3, { c: ['#8fe3f5'], s: 1, up: 1, r: .12, T: .4 });
    this.gate.position.y = -s.gate * 9.6; this.gate.visible = s.gate < 1; this.lock.scale.setScalar(.8 + (s.hold ? s.hold * .35 : 0) + Math.sin(t * 5) * .04);
    this.boats.forEach((b, i) => { b.position.y = L.SEA + Math.sin(t * 1.2 + i) * .2; b.rotation.z = Math.sin(t + i) * .06; });
    this.boss(s.boss, dt, t); this.gift.visible = s.boss.st === 'dead'; this.bigHeart.rotation.y = t * 1.5; this.bigHeart.position.y = 3.7 + Math.sin(t * 2) * .2;
  }
  boss(b, dt, t) {
    const c = this.crab, p = c.root.position, end = b.st === 'dead', k = Math.min(1, dt * (b.st === 'roll' ? 30 : 12)), x = end ? -5.5 : b.x, z = end ? L.ARENA.z - 4 : b.z; if (Math.hypot(p.x - x, p.z - z) > 12) p.set(x, 0, z); p.x += (x - p.x) * k; p.z += (z - p.z) * k;
    let d = (end ? .5 : b.st === 'sleep' ? 0 : b.a) - c.root.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); c.root.rotation.y += d * k;
    const roll = b.st === 'roll', hide = roll || b.st === 'tide' || b.st === 'aim' && b.t > .7, flip = b.st === 'flip' || b.st === 'hurt', tired = b.st === 'tired', walk = b.st === 'walk';
    c.in = (c.in || 0) + ((hide ? 1 : 0) - (c.in || 0)) * Math.min(1, dt * 14); c.body.scale.setScalar(Math.max(.01, 1 - c.in)); c.body.visible = c.in < .95; c.fl = (c.fl || 0) + ((flip ? 1 : 0) - (c.fl || 0)) * Math.min(1, dt * 10);
    if (roll) c.spin = (c.spin || 0) + dt * 13; else c.spin = 0; c.roll.rotation.set(c.spin + c.fl * Math.PI, 0, flip ? Math.sin(t * 9) * .1 : b.st === 'aim' ? Math.sin(t * 40) * .05 : 0); c.roll.position.y = 1.75 + (walk ? Math.abs(Math.sin(t * 8)) * .1 : 0) - (tired ? .2 : 0) + Math.sin(c.fl * Math.PI) * 1.6;
    c.legs.forEach((l, i) => { l.rotation.z = flip ? Math.sin(t * 18 + i * 2) * .4 : walk ? Math.sin(t * 14 + i * 1.6) * .25 : tired ? .25 * (i < 3 ? 1 : -1) : 0; }); c.claws.forEach((a, i) => { a.rotation.x = end ? -1.2 + Math.sin(t * 6 + i) * .4 : tired ? .5 : walk ? Math.sin(t * 5 + i * 3) * .25 - .2 : flip ? Math.sin(t * 15 + i) * .5 : -.3; });
    c.lids.forEach(l => { l.position.y = tired || flip ? .5 : .74; l.visible = !end; }); c.bull.visible = b.st === 'flip'; c.bull.scale.setScalar(1 + Math.sin(t * 10) * .08); c.stars.visible = tired || flip; c.stars.rotation.y = t * 4; c.stars.position.y = flip ? 4 : 4.6;
    this.arrow.visible = b.st === 'aim'; if (b.st === 'aim') { this.arrow.position.set(b.x, .1, b.z); this.arrow.rotation.y = b.a; this.arrowM.color.set(b.t > .7 ? '#ff2020' : '#ffb21e'); }
    if (roll && Math.random() < dt * 40) this.burst(this.puffs, 1, p.x, .3, p.z, { c: ['#f3d79b', '#fff'], s: 2, up: 3, r: .24, T: .5 });
    const tide = b.st === 'tide', y = !tide ? -.6 : b.t < 2.6 ? -.35 + b.t / 2.6 * .55 : b.t < 3.3 ? .95 : .95 - (b.t - 3.3) * 3; this.fy = (this.fy ?? -.6) + (y - (this.fy ?? -.6)) * Math.min(1, dt * 12); this.floodM.position.y = this.fy; this.floodM.visible = this.fy > 0; this.rocks.forEach(r => { r.glow.visible = tide; r.glow.scale.setScalar(1 + Math.sin(t * 9) * .1); });
  }
  camera(who, p, wide) {
    const arena = p.z < -157, lane = p.z < -9 && p.z > -54.5, low = lane && p.y < -1.6, wet = p.z < -66 && p.z > -134, x = p.x * (lane ? .6 : .85);
    const far = (arena ? 13 : low ? 8 : lane ? 13.5 : wet ? 12.5 : p.z < -136 ? 14 : 11.5) * wide, hi = (arena ? 13.5 : low ? 17 : lane ? 13 : wet ? 9.5 : 7.6) * wide, y = low ? -2 : Math.max(p.y, -2);
    return { pos: V(x, y + hi, p.z + far), look: V(x, y + (low ? -3 : 1.2), p.z - (arena ? 3 : low ? 2 : lane ? 4 : wet ? 7 : 5)) };
  }
}
