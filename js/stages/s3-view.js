// 3스테이지 장난감 방의 그림
import * as T from 'three';
import * as L from './s3-level.js';
import { mat, part } from '../characters.js';
import { V, sph, cyl, cone, box, rbox, rr, canvasTex, heartGeo, StageView } from '../viewkit.js';

const POP = ['#ff6b81', '#ffc542', '#4fc3a1', '#5aa5f5', '#b98cf0'];
const sub = (g, x, y, z) => { const o = new T.Group(); o.position.set(x, y, z); g.add(o); return o; };
/** 톱니바퀴 (앞면이 +z) */
function gear(parent, r, c, teeth = 10) {
  const g = sub(parent, 0, 0, 0), m = mat(c, { roughness: .4 }); part(g, new T.CylinderGeometry(r * .8, r * .8, .3, 32).rotateX(Math.PI / 2), m, [0, 0, 0], 1);
  for (let i = 0; i < teeth; i++) { const a = i / teeth * Math.PI * 2; part(g, rbox(r * .32, r * .34, .3, .06), m, [Math.cos(a) * r * .88, Math.sin(a) * r * .88, 0], 1, [0, 0, a + Math.PI / 2]); }
  part(g, new T.CylinderGeometry(r * .3, r * .3, .42, 24).rotateX(Math.PI / 2), mat('#fff6ea'), [0, 0, 0], 1); return g;
}
/** 나비 모양 태엽 손잡이 (축이 +z) */
function key(parent, s, c = '#ffc83d') {
  const g = sub(parent, 0, 0, 0), m = mat(c, { roughness: .3, metalness: .35 }); part(g, new T.CylinderGeometry(.13, .13, .9, 14).rotateX(Math.PI / 2), m, [0, 0, .45], 1);
  for (const k of [-1, 1]) part(g, new T.TorusGeometry(.42, .15, 12, 28), m, [k * .5, 0, .95], 1); g.scale.setScalar(s); return g;
}
/** 글자 블록 하나 */
const letters = {};
const letterTex = (ch, c) => letters[ch + c] ||= canvasTex(128, (g, s) => { g.fillStyle = '#fff6ea'; g.fillRect(0, 0, s, s); g.strokeStyle = c; g.lineWidth = 14; g.strokeRect(9, 9, s - 18, s - 18); g.fillStyle = c; g.font = '900 78px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(ch, s / 2, s / 2 + 5); });

function makeRobot() {
  const root = new T.Group(), body = sub(root, 0, 0, 0), red = mat('#f0566b', { roughness: .45 }), blue = mat('#4d8fe0', { roughness: .45 }), cream = mat('#fff3df'), dark = mat('#40364a'), steel = mat('#b9c6d8', { metalness: .5, roughness: .35 });
  const legs = [-1, 1].map(s => { const l = sub(root, s * .75, 1.1, 0); part(l, cyl, steel, [0, -.3, 0], [.3, .9, .3]); part(l, rbox(1.15, .6, 1.6, .22), blue, [0, -.8, .2], 1); return l; });
  part(body, rbox(3, 2.5, 2.2, .35), red, [0, 2.4, 0], 1); part(body, rbox(2.2, 1.6, .2, .1), cream, [0, 2.45, 1.08], 1); for (const x of [-1.25, 1.25]) for (const y of [1.45, 3.35]) part(body, sph, steel, [x, y, 1.1], .12);
  const head = sub(body, 0, 4.4, 0); part(head, cyl, steel, [0, -.65, 0], [.4, .5, .4]); part(head, rbox(2.2, 1.5, 1.7, .32), blue, [0, .15, 0], 1); part(head, rbox(1.8, .95, .2, .1), dark, [0, .2, .82], 1);
  const eyeM = mat('#fff29a', { emissive: '#ffd83d', emissiveIntensity: 1.1 }), eyes = [-1, 1].map(s => part(head, sph, eyeM, [s * .45, .28, .93], [.24, .28, .08])); const mouth = part(head, box, eyeM, [0, -.1, .94], [.6, .07, .05]);
  part(head, cyl, steel, [0, 1.1, 0], [.06, .6, .06]); const bulb = part(head, sph, mat('#ff4d5e', { emissive: '#ff2030', emissiveIntensity: .8 }), [0, 1.5, 0], .22); for (const s of [-1, 1]) part(head, cyl, steel, [s * 1.2, .15, 0], [.32, .25, .32], [0, 0, Math.PI / 2]);
  const arms = [-1, 1].map(s => { const a = sub(body, s * 1.75, 3.1, 0); part(a, sph, steel, [0, 0, 0], .42); part(a, rbox(.55, 1.5, .6, .2), blue, [s * .15, -.85, 0], 1); part(a, new T.TorusGeometry(.38, .16, 10, 20, Math.PI * 1.5), cream, [s * .15, -1.85, 0], 1, [0, Math.PI / 2, -Math.PI / 4 * 3]); return a; });
  const front = sub(body, 0, 2.45, 1.3), fg = gear(front, .8, '#ffc542'), backG = sub(body, 0, 2.6, -1.1); backG.rotation.y = Math.PI; const bk = key(backG, 1.35);
  const stars = sub(root, 0, 6.6, 0); for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; part(stars, new T.OctahedronGeometry(1), mat('#ffe14d', { emissive: '#ffb300', emissiveIntensity: .7 }), [Math.cos(a) * 1.6, 0, Math.sin(a) * 1.6], [.18, .28, .18]); }
  return { root, body, legs, head, eyes, eyeM, mouth, arms, fg, bk, stars, bulb };
}

export class View3 extends StageView {
  constructor(v) {
    super(v, L, { fog: '#d8d2f5', sky: [[.96, .86, .98], [.52, .60, .93], [1, .93, .90]], light: ['#fff7ff', '#a894b8', '#fff0d6'], ball: ['#5aa5f5', '#ffc542'], cloud: '#ffffff', cloudGlow: '#d9d2ff' });
    this.floors(); this.berries(); this.sky(); this.bridge(); this.railway(); this.music(); this.arena(); this.toys();
  }
  /** 퍼즐 매트가 깔린 나무 상자와 크레용 울타리 */
  floors() {
    this.M = { wood: mat('#d9a066'), woodD: mat('#a86f42'), cream: mat('#fff3df'), steel: mat('#b9c6d8', { metalness: .4, roughness: .4 }), gold: mat('#ffc83d', { roughness: .35 }) };
    const mats = [['#ffd98a', '#ffc9a3'], ['#a8e0c8', '#c9ecb4'], ['#b9d3ff', '#d3c4fb'], ['#ffc2cf', '#fff0c4']];
    L.ISLANDS.forEach((i, n) => {
      const w = i.hx * 2, d = i.z0 - i.z1, z = (i.z0 + i.z1) / 2, [a, b] = mats[n], k = 5;
      const tex = canvasTex(256, (g, s) => {           // 2x2 칸 퍼즐 조각. 이어 붙여도 맞물린다
        const h = s / 2, knob = (x, y, c) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, 15, 0, 7); g.fill(); };
        for (const [x, y] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { g.fillStyle = (x + y) % 2 ? b : a; g.fillRect(x * h, y * h, h, h); }
        for (const [x, y, c] of [[h, h * .5, a], [h, h * 1.5, b], [h * .5, h, b], [h * 1.5, h, a], [0, h * .5, b], [s, h * .5, b], [0, h * 1.5, a], [s, h * 1.5, a], [h * .5, 0, a], [h * .5, s, a], [h * 1.5, 0, b], [h * 1.5, s, b]]) knob(x, y, c);
      }, [w / k, d / k]);
      this.mesh(rbox(w, .7, d, .15), mat(a), [0, i.top - .36, z]); const top = this.mesh(new T.PlaneGeometry(w - .3, d - .3), mat('#fff', { map: tex, roughness: .95 }), [0, i.top + .005, z], 1, [-Math.PI / 2, 0, 0]); top.castShadow = false;
      this.mesh(rbox(w - .3, 5.5, d - .3, .2), this.M.wood, [0, i.top - 3.4, z]); for (const y of [-1.9, -4.9]) this.mesh(rbox(w - .1, .5, d - .1, .15), mat(POP[n]), [0, i.top + y, z]);
      if (n < 3) for (const x of [-6, 0, 6]) { const m = this.mesh(rbox(2.3, 2.3, .2, .08), mat('#fff', { map: letterTex(['A', 'B', 'C', '가', '나', '다', '1', '2', '3'][n * 3 + (x + 6) / 6], POP[(n + x + 6) % 5]) }), [x, i.top - 3.4, i.z0 - .1]); m.castShadow = false; }
    });
    // 크레용을 눕혀 이은 울타리
    let c = 0; for (const h of L.HEDGES) { const along = h[2] > h[3], len = Math.max(h[2], h[3]) * 2, n = Math.max(1, Math.round(len / 4.6)), s = len / n; for (let k = 0; k < n; k++) { const g = this.group(h[0] + (along ? (k + .5) * s - len / 2 : 0), h[4] + .5, h[1] + (along ? 0 : (k + .5) * s - len / 2)), col = mat(POP[c++ % 5]); if (along) g.rotation.y = Math.PI / 2; const q = sub(g, 0, 0, 0); q.rotation.x = Math.PI / 2; part(q, cyl, col, [0, -.4, 0], [.44, s - 1.1, .44]); part(q, cone, col, [0, s / 2 - .6, 0], [.34, .8, .34]); for (const y of [-s / 2 + .5, s / 2 - 1.4]) part(q, cyl, this.M.cream, [0, y, 0], [.46, .22, .46]); } }
  }
  bridge() {
    // 태엽 판: 큰 톱니와 태엽 손잡이
    const w = this.wind = this.group(L.WIND.x, 0, L.WIND.z); part(w, cyl, this.M.cream, [0, .04, 0], [1.75, .1, 1.75]); const t = sub(w, 0, .2, 0); t.rotation.x = -Math.PI / 2; w.gear = gear(t, 1.5, '#ff6b81', 12);
    const k = sub(w, -2.6, 1.2, 0); part(k, cyl, this.M.woodD, [0, -.6, 0], [.12, 1.2, .12]); k.rotation.y = Math.PI / 2; w.key = key(k, 1.1); w.bar = part(w, box, new T.MeshBasicMaterial({ color: '#4fc3a1' }), [0, 2.6, 0], [2, .18, .1]);
    this.blocks = L.BLOCKS.map((b, i) => {
      const g = this.group(0, 0, b.z), c = POP[[3, 1, 4][i]], m = mat(c, { roughness: .5 }); part(g, rbox(L.BLOCK.hx * 2, 1.5, L.BLOCK.hz * 2, .18), m, [0, -.75, 0], 1);
      for (const x of [-1, 1]) for (const z of [-1.3, 1.3]) part(g, cyl, m, [x, .02, z], [.6, .06, .6]);
      for (const s of [-1, 1]) { const f = sub(g, 0, -.05, s * 2.62); [['#ff5d5d', .62], ['#fff', .42], ['#ff5d5d', .2]].forEach(([k, r], j) => part(f, new T.CylinderGeometry(r, r, .06, 28).rotateX(Math.PI / 2), mat(k), [0, -.65, s * j * .02], 1)); }
      this.mesh(rbox(21, .3, .5, .12), this.M.steel, [0, -1.9, b.z]);   // 블록이 미끄러지는 레일
      for (const x of [-1, 1]) this.mesh(rbox(.18, .5, L.BLOCK.hz * 2, .06), mat('#fff', { emissive: c, emissiveIntensity: .7, transparent: true, opacity: .55 }), [x * (L.BLOCK.hx + .15), -1.6, b.z]);   // 맞출 자리
      return g;
    });
  }
  railway() {
    const a = V(0, L.carY(L.stop(0)) - .75, L.stop(0) + 2), b = V(0, L.carY(L.stop(4)) - .75, L.stop(4) - 2), len = a.distanceTo(b), rail = this.group(0, (a.y + b.y) / 2, (a.z + b.z) / 2); rail.rotation.x = Math.atan2(b.y - a.y, a.z - b.z);
    for (const x of [-1.3, 1.3]) part(rail, rbox(.3, .25, len, .1), this.M.steel, [x, 0, 0], 1); for (let i = 0, n = 24; i <= n; i++) part(rail, rbox(3.6, .2, .6, .08), this.M.wood, [0, -.2, (i / n - .5) * len], 1);
    for (let i = 0; i <= 4; i++) { const z = L.stop(i), y = L.carY(z); this.mesh(cyl, mat(POP[i]), [0, y - 9.2, z], [.7, 16, .7]); const s = this.group(-2.7, y + .4, z); if (i !== 1) part(s, cyl, this.M.woodD, [0, -1, 0], [.09, 2.6, .09]); part(s, new T.CylinderGeometry(.55, .55, .12, 28).rotateX(Math.PI / 2), mat('#fff', { map: letterTex(String(i), POP[i]) }), [0, .6, 0], 1); if (i === 1) s.position.set(-2.7, y + 1.4, z - 2.3); }
    // 태엽 자동차
    const c = this.car = this.group(0, 0, 0), red = mat('#ff6b81', { roughness: .35 }); part(c, rbox(4, .55, 4.4, .2), red, [0, -.28, 0], 1); part(c, rbox(3.5, .06, 3.9, .03), this.M.cream, [0, .01, 0], 1);
    this.wheels = [-1, 1].flatMap(x => [-1.35, 1.35].map(z => { const w = sub(c, x * 1.75, -.5, z); w.rotation.y = Math.PI / 2; part(w, new T.CylinderGeometry(.55, .55, .35, 24).rotateX(Math.PI / 2), mat('#40364a'), [0, 0, 0], 1); part(w, rbox(.7, .16, .4, .05), this.M.gold, [0, 0, 0], 1); return w; }));
    const kk = sub(c, 0, .3, 2.2); this.carKey = key(kk, .8); part(c, cyl, this.M.steel, [0, 1.2, -1.95], [.08, 2.4, .08]);
    this.lamp = part(c, sph, mat('#6ee7a0', { emissive: '#2fd873', emissiveIntensity: .8 }), [0, 2.6, -1.95], .42); this.pips = [-1, 0, 1].map(x => part(c, sph, mat('#fff', { emissive: '#ffb300', emissiveIntensity: 0 }), [x * .55, 1.7, -1.95], .19)); part(c, rbox(1.9, .55, .16, .1), mat('#40364a'), [0, 1.7, -2.05], 1);
    // 1번 정거장: 북
    const d = this.drum = this.group(L.DRUM.x, L.DRUM.y, L.DRUM.z); part(d, rbox(5, 1, 4.4, .2), mat('#ffc542'), [0, -.5, 0], 1); part(d, cyl, mat('#e0485e'), [0, .02, 0], [1.85, .3, 1.85]); d.skin = part(d, cyl, mat('#fff6ea', { emissive: '#ffb300', emissiveIntensity: 0 }), [0, .19, 0], [1.7, .06, 1.7]); part(d, heartGeo, mat('#ff6f94'), [0, .2, 0], [.7, .7, .12], [-Math.PI / 2, 0, 0]); this.mesh(cyl, this.M.wood, [L.DRUM.x, L.DRUM.y - 8.8, L.DRUM.z], [.8, 16, .8]);
    // 3번 정거장: 곰인형
    const e = this.bear = this.group(L.BEAR.x, L.BEAR.y, L.BEAR.z), fur = mat('#c98b5a', { roughness: 1 }), pale = mat('#f3d3ac', { roughness: 1 }), blk = mat('#33232a'); part(e, sph, fur, [0, -.7, 0], [.95, 1, .85]); part(e, sph, pale, [-.3, -.7, .35], [.65, .7, .6]); part(e, sph, fur, [0, .65, 0], .82); part(e, sph, pale, [-.35, .5, .6], [.35, .28, .28]); part(e, sph, blk, [-.45, .6, .84], [.13, .1, .08]);
    for (const s of [-1, 1]) { part(e, sph, fur, [s * .6, 1.3, 0], .3); part(e, sph, blk, [s * .28 - .25, .85, .7], .08); part(e, sph, fur, [s * .95, -.4, .3], [.3, .55, .32], [0, 0, s * .6]); part(e, sph, fur, [s * .55, -1.45, .5], [.38, .38, .55]); } part(e, new T.TorusGeometry(.6, .13, 8, 24), mat('#5aa5f5'), [0, .02, .05], 1, [Math.PI / 2, 0, 0]); e.rotation.y = -.7;
    this.mesh(rbox(3, .5, 3, .15), mat('#b98cf0'), [L.BEAR.x, L.BEAR.y - 2.1, L.BEAR.z]); this.mesh(cyl, this.M.wood, [L.BEAR.x, L.BEAR.y - 10, L.BEAR.z], [.6, 16, .6]);
    // 블록 벽
    this.wall = this.group(0, 0, L.WALL_Z); for (let y = 0; y < 5; y++) for (let x = -3; x <= 3; x++) { const n = x + 3 + y * 7; part(this.wall, rbox(2.45, 2.45, 1.3, .16), mat('#fff', { map: letterTex('ABC가나다123♥★'[n % 11], POP[(n + y) % 5]) }), [x * 2.55 + (y % 2 ? .5 : -.3), 2.6 + y * 2.5, 0], 1); }
  }
  music() {
    const g = L.GEARS, p = this.gp = this.group(g.pig.x, L.H, g.pig.z); part(p, cyl, this.M.cream, [0, .04, 0], [1.75, .1, 1.75]); const t = sub(p, 0, .2, 0); t.rotation.x = -Math.PI / 2; p.gear = gear(t, 1.45, '#ff6f94', 11);
    const r = this.gr = this.group(g.rabbit.x, g.rabbit.y, g.rabbit.z); r.gear = gear(r, 1.35, '#5aa5f5', 11); this.mesh(cyl, this.M.woodD, [g.rabbit.x, L.H + 1.5, g.rabbit.z - .3], [.14, 3, .14]);
    // 문: 오르골 판
    const d = this.gate = this.group(0, L.H, L.GATE_Z); for (let i = -6; i <= 6; i++) { const m = mat(i % 2 ? '#d3c4fb' : '#fff0c4'); part(d, rbox(1.36, 7.2 - Math.abs(i) * .22, .8, .2), m, [i * 1.41, 3.5, 0], 1); part(d, sph, this.M.gold, [i * 1.41, 1 + ((i + 6) * 7 % 5) * 1.05, .45], .2); } this.note = part(d, heartGeo, mat('#ff4d78', { emissive: '#ff2d60', emissiveIntensity: .3 }), [0, 4.2, .75], 1.2);
    this.soldiers = L.SOLDIERS.map((q, i) => {
      const s = this.group(0, L.H, q.z), red = mat(i ? '#4d8fe0' : '#e0485e'), blk = mat('#33232a'), b = sub(s, 0, 0, 0); part(b, rbox(.8, .95, .6, .18), red, [0, 1.15, 0], 1); part(b, sph, mat('#ffd9bd'), [0, 1.95, 0], .4); part(b, cyl, blk, [0, 2.5, 0], [.36, .75, .36]); part(b, sph, mat('#ff6b81'), [0, 2.95, 0], .14); for (const x of [-1, 1]) { part(b, sph, blk, [x * .14, 2, .37], .05); part(b, sph, mat('#ff9aa8'), [x * .24, 1.87, .33], [.08, .06, .04]); part(b, rbox(.22, .75, .25, .08), red, [x * .52, 1.1, 0], 1); }
      s.legs = [-1, 1].map(x => { const l = sub(b, x * .2, .7, 0); part(l, rbox(.28, .7, .34, .08), mat('#fff'), [0, -.35, 0], 1); return l; }); const kb = sub(b, 0, 1.2, -.3); kb.rotation.y = Math.PI; s.key = key(kb, .5); s.body = b;
      const m = new T.Mesh(new T.PlaneGeometry(L.MARCH * 2 + 1.6, 1.5).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: '#ff8a5c', transparent: true, opacity: .28, depthWrite: false })); m.position.set(0, L.H + .03, q.z); this.scene.add(m); return s;
    });
  }
  arena() {
    const rug = canvasTex(512, (g, s) => { const c = s / 2; ['#fff3df', '#ff8fa0', '#fff3df', '#ffd36b', '#fff3df', '#7fc8f5', '#fff3df'].forEach((k, i) => { g.fillStyle = k; g.beginPath(); g.arc(c, c, c * (1 - i * .135), 0, 7); g.fill(); }); g.fillStyle = '#ff8fa0'; g.beginPath(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, r = c * (i % 2 ? .07 : .15); g.lineTo(c + Math.cos(a) * r, c + Math.sin(a) * r); } g.fill(); });
    this.mesh(new T.CircleGeometry(11.6, 64), mat('#fff', { map: rug, roughness: 1 }), [0, L.H + .03, L.ARENA.z], 1, [-Math.PI / 2, 0, 0]).castShadow = false;
    this.robot = makeRobot(); this.scene.add(this.robot.root);
    this.mark = new T.Mesh(new T.RingGeometry(3.05, 3.4, 56).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: '#ff3030', transparent: true, opacity: .8, depthWrite: false })); this.scene.add(this.mark);
    const p = this.gift = this.group(0, L.H, L.ARENA.z), rib = mat('#ffe14d'); part(p, rbox(2, 1.6, 2, .15), mat('#5aa5f5'), [0, .8, 0], 1); part(p, rbox(2.2, .4, 2.2, .12), mat('#7dbcff'), [0, 1.7, 0], 1); part(p, box, rib, [0, .97, 0], [.4, 1.9, 2.24]); part(p, box, rib, [0, .97, 0], [2.24, 1.9, .4]); for (const s of [-1, 1]) part(p, new T.TorusGeometry(.38, .12, 10, 24), rib, [s * .38, 2.2, 0], 1, [0, 0, s * .5]);
    this.bigHeart = part(p, heartGeo, mat('#ff4d78', { emissive: '#ff2d60', emissiveIntensity: .5 }), [0, 3.9, 0], 1);
  }
  toys() {                                          // 멀리 떠 있는 커다란 장난감
    for (let i = 0; i < 24; i++) {
      const side = i % 2 ? 1 : -1, g = this.group(side * rr(20, 36), rr(-7, 8), 10 - i * 7), kind = i % 6, c = k => mat(POP[(i + k) % 5]); g.scale.setScalar(rr(1, 1.8)); g.rotation.y = rr(-.5, .5) - side * .3;
      if (kind === 0) { part(g, cyl, this.M.wood, [0, -.2, 0], [2, .4, 2]); for (let k = 0; k < 5; k++) part(g, new T.TorusGeometry(1.5 - k * .22, .42, 14, 32), c(k), [0, .4 + k * .78, 0], 1, [Math.PI / 2, 0, 0]); part(g, sph, c(1), [0, 4.5, 0], .55); }
      else if (kind === 1) for (const [x, y, r, k] of [[-1.15, 0, .1, 0], [1.2, 0, -.15, 1], [0, 2.3, .25, 2]]) part(g, rbox(2.2, 2.2, 2.2, .2), mat('#fff', { map: letterTex('가나다ABC'[(i + k) % 6], POP[(i + k) % 5]) }), [x, y, 0], 1, [0, r, 0]);
      else if (kind === 2) { const q = sub(g, 0, 1, 0); q.rotation.set(.2, 0, side * .5); part(q, new T.CylinderGeometry(.7, .7, 6, 6), c(0), [0, 0, 0], 1); part(q, new T.ConeGeometry(.7, 1.6, 6), mat('#f6d6a8'), [0, 3.8, 0], 1); part(q, cone, c(0), [0, 4.35, 0], [.24, .55, .24]); part(q, cyl, this.M.steel, [0, -3.2, 0], [.72, .5, .72]); part(q, cyl, mat('#ff9db8'), [0, -3.7, 0], [.68, .6, .68]); }
      else if (kind === 3) { part(g, sph, mat('#fff'), [0, 1, 0], 2); for (let k = 0; k < 3; k++) part(g, new T.SphereGeometry(2.02, 14, 20, k * Math.PI * 2 / 3, Math.PI / 3), c(k), [0, 1, 0], 1, [.4, 0, .3]); }
      else if (kind === 4) { for (let k = 0; k < 4; k++) part(g, rbox(4.4 - k * .4, .75, 3, .12), c(k), [rr(-.3, .3), k * .8, 0], 1, [0, rr(-.25, .25), 0]); }
      else { const y = mat('#ffd83d', { roughness: .35 }); part(g, sph, y, [0, .4, 0], [2, 1.3, 1.6]); part(g, sph, y, [side * -1, 2, .2], 1.05); part(g, cone, mat('#ff8a2b'), [side * -2.1, 1.9, .3], [.35, .8, .5], [0, 0, side * Math.PI / 2]); part(g, sph, mat('#33232a'), [side * -1.5, 2.35, 1], .15); part(g, cone, y, [side * 1.9, 1, 0], [.6, 1.3, .8], [0, 0, side * -.9]); }
      g.traverse(o => { o.castShadow = false; });
    }
  }

  event(e) {
    const P = this.puffs, gold = ['#ffd23f', '#fff', '#ff9dbd'], boom = (n, o, y = .5) => this.burst(P, n, e.x, e.y + y, e.z, { c: gold, s: 5, up: 5, r: .17, ...o });
    if (e.k === 'wind') { boom(10, { s: 3 }); this.windK = 1; }
    if (e.k === 'charge') { boom(8, { s: 3 }); this.chargeK = 1; }
    if (e.k === 'fix') { boom(26, { c: ['#fff', POP[[3, 1, 4][e.i]], '#ffe14d'] }); this.shake = .2; if (e.all) this.burst(this.hearts, 24, 0, 2, -25, { c: ['#ff4d78', '#ffd23f', '#fff'], s: 7, up: 6, g: 4, r: .28, T: 1.5 }); }
    if (e.k === 'miss') boom(8, { c: ['#cfc6dd', '#fff'], s: 3 });
    if (e.k === 'jam') boom(18, { s: 6 });
    if (e.k === 'switch') { boom(26, { s: 6, up: 7 }, 1); if (e.n === 2) this.shake = .5; }
    if (e.k === 'crash') { boom(24, { c: POP, s: 6 }, 1); this.shake = .4; }
    if (e.k === 'gate') this.burst(this.hearts, 40, 0, L.H + 4, L.GATE_Z + 1, { c: ['#ff4d78', '#ffd23f', '#fff'], s: 7, up: 6, g: 4, r: .32, T: 1.6 });
    if (e.k === 'stomp') { this.burst(P, 34, e.x, L.H + .2, e.z, { c: ['#fff', '#ffd9a0'], s: 9, up: 4, r: .24 }); this.shake = .5; }
    if (e.k === 'boss') {
      if (e.m === 'dizzy') this.burst(P, 26, e.x, L.H + 4, e.z, { c: ['#ffe14d', '#fff'], s: 6, up: 5, r: .2 });
      if (e.m === 'hurt') { this.burst(P, 40, e.x, L.H + 2.5, e.z, { c: ['#ffe14d', '#ff8a2b', '#b9c6d8', '#fff'], s: 9, up: 8, r: .26 }); this.shake = .5; }
      if (e.m === 'dead') { this.burst(this.hearts, 60, 0, L.H + 2, L.ARENA.z, { c: ['#ff4d78', '#ff9dbd', '#ffe14d'], s: 9, up: 9, g: 4, r: .34, T: 2 }); this.shake = .6; }
    }
  }
  update(dt) {
    const g = this.game, w = g.world, s = w.s, t = this.t, B = w.byId, down = (k, v = 2.5) => Math.max(0, (k || 0) - dt * v);
    this.windK = down(this.windK); this.chargeK = down(this.chargeK);
    const run = s.wind > 0 && s.fix !== 7; this.wind.gear.rotation.z += dt * (run ? 2.2 : 0) + this.windK * dt * 6; this.wind.key.rotation.z -= dt * (run ? 3 : 0); this.wind.bar.visible = run; this.wind.bar.scale.x = Math.max(.01, s.wind / L.WIND_MAX * 2.6); this.wind.bar.material.color.set(s.wind < 1.5 ? '#ff5d5d' : '#4fc3a1');
    this.blocks.forEach((b, i) => { b.position.x = B['b' + i].x; b.position.y = run && !(s.fix >> i & 1) ? Math.sin(t * 22 + i) * .02 : 0; });
    const y = L.carY(s.carZ), vz = (s.carZ - (this.oldZ ?? s.carZ)); this.oldZ = s.carZ; this.car.position.set(0, y, s.carZ); this.wheels.forEach(o => { o.rotateZ(vz / .55); }); this.carKey.rotation.z += vz * 1.2 + this.chargeK * dt * 9;
    this.pips.forEach((p, i) => { p.material.emissiveIntensity = i < s.charge ? 1.2 : 0; p.scale.setScalar(i < s.charge ? .24 : .17); }); const ok = w.parked; this.lamp.material.emissive.set(ok ? '#2fd873' : '#ff3030'); this.lamp.material.color.set(ok ? '#6ee7a0' : '#ff8080'); this.lamp.scale.setScalar(.42 + (ok && s.charge ? Math.sin(t * 9) * .06 : 0));
    this.drum.skin.material.emissiveIntensity = s.drum ? .7 : .1 + Math.sin(t * 4) * .1; this.bear.rotation.z = s.bear ? Math.sin(t * 5) * .15 : 0; this.bear.position.y = L.BEAR.y + (s.bear ? Math.abs(Math.sin(t * 5)) * .3 : 0);
    this.wall.position.y = -s.wall * 18; this.wall.visible = s.wall < 1;
    this.gp.gear.rotation.z += s.jamP || s.gateOpen ? 0 : dt * 1.8; this.gr.gear.rotation.z -= s.jamR || s.gateOpen ? 0 : dt * 1.8; this.gp.gear.position.x = s.jamP ? Math.sin(t * 40) * .04 : 0; this.gr.gear.position.x = s.jamR ? Math.sin(t * 40) * .04 : 0;
    this.gate.position.y = L.H - s.gate * 8.8; this.gate.visible = s.gate < 1; this.note.scale.setScalar(1.2 + Math.sin(t * 5) * .06);
    this.soldiers.forEach((o, i) => { const q = L.SOLDIERS[i], st = Math.sin(t * 9 + i); o.position.x = L.soldierX(q, s.t); o.body.rotation.y = Math.cos(q.a + s.t * q.w) * q.w > 0 ? Math.PI / 2 : -Math.PI / 2; o.body.position.y = Math.abs(st) * .1; o.body.rotation.z = st * .06; o.legs.forEach((l, k) => { l.rotation.x = st * (k ? .6 : -.6); }); o.key.rotation.z = t * 4; });
    this.boss(s.boss, dt, t); this.gift.visible = s.boss.st === 'dead'; this.bigHeart.rotation.y = t * 1.5; this.bigHeart.position.y = 3.7 + Math.sin(t * 2) * .2;
  }
  boss(b, dt, t) {
    const r = this.robot, p = r.root.position, k = Math.min(1, dt * 12), end = b.st === 'dead', x = end ? -5.5 : b.x, z = end ? L.ARENA.z - 4 : b.z; if (Math.hypot(p.x - x, p.z - z) > 12) p.set(x, L.H, z); p.x += (x - p.x) * k; p.z += (z - p.z) * k; p.y = L.H;
    let d = (end ? .5 : b.yaw) - r.root.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); r.root.rotation.y += d * k;
    const fight = b.st === 'walk' || b.st === 'stomp', walk = b.st === 'walk' && !b.front && !b.back, off = b.st === 'off' || b.st === 'hurt', s = Math.sin(t * 7), tell = b.st === 'stomp' ? Math.min(1, b.t / .7) : 0, drop = b.st === 'stomp' && b.t > .85 ? (b.t - .85) / .15 : 0;
    r.legs.forEach((l, i) => { l.position.y = 1.1 + (walk ? Math.max(0, i ? s : -s) * .4 : 0) + (i ? tell * (1 - drop) * 1.2 : 0); }); r.body.position.y = (walk ? Math.abs(s) * .12 : 0) - (off ? .45 : 0) + tell * (1 - drop) * .35; r.body.rotation.set(off ? .18 : 0, 0, walk ? s * .06 : tell * -.14 + (b.st === 'hurt' ? Math.sin(t * 30) * .1 : 0));
    r.fg.rotation.z += fight && !b.front || end ? dt * 3 : 0; r.fg.position.x = b.front ? Math.sin(t * 45) * .05 : 0; r.bk.rotation.z += fight && !b.back || end ? dt * 3 : 0; r.bk.position.x = b.back ? Math.sin(t * 45) * .05 : 0;
    r.head.rotation.set(off ? .35 : 0, 0, off ? .15 : Math.sin(t * 2) * .05); r.eyeM.emissiveIntensity = off ? .05 : 1.1; r.eyeM.emissive.set(b.st === 'stomp' ? '#ff3030' : end ? '#6ee7a0' : '#ffd83d'); r.eyes.forEach(e => { e.scale.y = off ? .06 : .28; }); r.stars.visible = off; r.stars.rotation.y = t * 4;
    r.arms.forEach((a, i) => { a.rotation.x = off ? 0 : end ? -2.6 + Math.sin(t * 6 + i) * .3 : walk ? (i ? s : -s) * .5 : -tell * 1.6; }); r.bulb.material.emissiveIntensity = off ? 0 : .6 + Math.sin(t * 6) * .4;
    this.mark.visible = b.st === 'stomp'; this.mark.position.set(b.x, L.H + .12, b.z); this.mark.scale.setScalar(.6 + Math.min(1, b.t) * .4);
  }

  camera(who, p, wide) {
    const g = this.game, s = g.world.s, arena = p.z < -116.5, car = p.z < -53 && p.z > -94, puzzle = p.z < -5 && p.z > -33 && s.fix !== 7, x = p.x * .85;
    const far = (arena ? 12.5 : puzzle ? 14 : car ? 13 : 11.5) * wide, hi = (arena ? 17 : puzzle ? 10.5 : car ? 8.5 : 7.2) * wide, y = Math.max(p.y, p.z < -94 ? 3 : -2);
    return { pos: V(puzzle ? x * .5 : x, y + hi, p.z + far), look: V(puzzle ? x * .5 : x, y + 1.2, p.z - (arena ? 2 : puzzle ? 6 : 4.5)) };
  }
}
