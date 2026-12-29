// 5스테이지 버섯 동굴의 그림
import * as T from 'three';
import * as L from './s5-level.js';
import { mat, part } from '../characters.js';
import { V, sph, cyl, cone, rbox, rr, heartGeo, StageView } from '../viewkit.js';

const sub = (g, x, y, z) => { const o = new T.Group(); o.position.set(x, y, z); g.add(o); return o; };
const GEM = ['#6ff0ff', '#ff9df0', '#ffe27a'], gem = new T.OctahedronGeometry(1);
const glow = (c, i = .8, o) => mat(c, { emissive: c, emissiveIntensity: i, ...o });
const DOWN_AXIS = V(0, -1, 0);

function makeBat() {
  const root = new T.Group(), body = sub(root, 0, 0, 0), fur = mat('#7d5bbd', { roughness: .9 }), pale = mat('#cdb4f5', { roughness: .9 }), dark = mat('#35204f'), wingM = mat('#a77be8', { side: T.DoubleSide, roughness: .7 });
  part(body, sph, fur, [0, 0, 0], [1.15, 1.1, 1]); part(body, sph, pale, [0, -.25, .35], [.8, .75, .72]);
  for (const s of [-1, 1]) { part(body, cone, fur, [s * .62, 1.15, 0], [.42, 1, .24], [0, 0, -s * .3]); part(body, cone, mat('#ff9dbd'), [s * .61, 1.08, .12], [.24, .65, .14], [0, 0, -s * .3]); part(body, sph, mat('#ff9dbd'), [s * .68, -.05, .82], [.17, .1, .08]); part(body, cone, mat('#fff'), [s * .16, -.42, .98], [.07, .22, .06], [Math.PI, 0, 0]); part(body, sph, dark, [s * .35, -1.1, .1], [.16, .12, .2]); }
  const eyes = [-1, 1].map(s => { const e = sub(body, s * .38, .28, .86); part(e, sph, mat('#fff'), [0, 0, 0], [.27, .32, .12]); part(e, sph, dark, [0, -.03, .1], [.15, .2, .08]); part(e, sph, mat('#fff'), [.05, .06, .17], .05); return e; });
  part(body, sph, mat('#ff7fa5'), [0, .02, 1], [.12, .09, .08]); const mouth = part(body, sph, dark, [0, -.32, .94], [.22, .1, .06]);
  const sh = new T.Shape(); sh.moveTo(0, .45); sh.quadraticCurveTo(1.4, 1.6, 3.1, .9); sh.quadraticCurveTo(2.7, .3, 2.75, -.5); sh.quadraticCurveTo(2.2, -.05, 1.85, -.85); sh.quadraticCurveTo(1.3, -.2, .9, -.9); sh.quadraticCurveTo(.5, -.35, 0, -.5);
  const geo = new T.ExtrudeGeometry(sh, { depth: .06, bevelEnabled: false, curveSegments: 10 }), wings = [-1, 1].map(s => { const w = sub(body, s * .85, .15, -.1), m = part(w, geo, wingM, [0, 0, 0], [s, 1, 1]); m.castShadow = true; return w; });
  const stars = sub(root, 0, 1.9, 0); for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; part(stars, gem, glow('#ffe14d'), [Math.cos(a) * 1.3, 0, Math.sin(a) * 1.3], [.16, .26, .16]); }
  const nap = part(body, sph, glow('#bfe8ff', .4, { transparent: true, opacity: .7 }), [.35, -.05, 1.2], .28); root.scale.setScalar(1.35); return { root, body, wings, eyes, stars, mouth, nap };
}

export class View5 extends StageView {
  constructor(v) {
    super(v, L, { grass: ['#4f6fa8', '#5f86bd', '#46629a', '#6a93c4'], dirt: ['#4b3d73', '#5a4a86', '#3f3364'], tuft: ['#5fd6c4', '#7be8d0', '#54b8c9'], hedge: ['#6e58a8', '#7f68bd', '#5d4a95'], fog: '#372d63', sky: [[.24, .19, .42], [.10, .08, .22], [.34, .26, .52]], light: ['#cfc4ff', '#5a4a8a', '#c9c2ff'], ball: ['#b8f06a', '#6ee7a0'] });
    this.islands(); this.clouds = []; this.berries(); this.shrooms(); this.mirrors(); this.door(); this.arena(); this.cave();
  }
  bare(id) { return (id === 'R' || id === 'L') && rr(0, 1) > .4; }

  shrooms() {
    this.caps = L.SHROOMS.map((q, i) => {
      const g = this.group(q.x, q.y, q.z), c = ['#5ff0d8', '#8fd0ff', '#d6a8ff', '#ffd27a'][i % 4], r = L.CAP + .12, m = new T.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: .5, transparent: true, roughness: .5 }), st = new T.MeshStandardMaterial({ color: '#f2ecff', emissive: c, emissiveIntensity: .25, transparent: true, roughness: .8 }), dot = new T.MeshStandardMaterial({ color: '#fff', emissive: '#fff', emissiveIntensity: .5, transparent: true });
      const cap = sub(g, 0, 0, 0); part(cap, new T.LatheGeometry([[0, 0], [r * .8, 0], [r, -.12], [r * 1.02, -.35], [r * .8, -.62], [.3, -.7]].map(v => new T.Vector2(...v)).reverse(), 32), m, [0, 0, 0], 1);
      for (let k = 0; k < 5; k++) part(cap, cyl, dot, [Math.cos(k * 1.257) * .95, .005, Math.sin(k * 1.257) * .95], [.24, .03, .24]); part(cap, cyl, dot, [0, .005, 0], [.34, .03, .34]);
      part(g, new T.CylinderGeometry(.42, .3, 8, 14), st, [0, -4.5, 0], 1); const ring = new T.Mesh(new T.RingGeometry(r - .1, r, 40).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: c, transparent: true, opacity: .3, depthWrite: false })); g.add(ring);
      return { g, cap, m, st, dot, ring, k: 0 };
    });
  }
  mirrors() {
    const rim = mat('#ffd36b', { roughness: .3, metalness: .3 }), stone = mat('#8d7cc4'), face = glow('#eafcff', .55, { roughness: .05 });
    this.mir = L.MIRRORS.map((m, i) => {
      const col = i % 2 ? '#8fe6ff' : '#ffe58a', g = this.group(m.x, m.y, m.z); part(g, cyl, stone, [0, .03, 0], [L.PLATE + .15, .14, L.PLATE + .15]); g.top = part(g, cyl, glow(col, .2), [0, .1, 0], [L.PLATE - .15, .08, L.PLATE - .15]); part(g, gem, mat('#fff'), [0, .16, 0], [.35, .03, .55]);
      part(g, cyl, stone, [0, 1, -2], [.16, 2.2, .16]); part(g, cyl, stone, [0, .1, -2], [.55, .25, .55]); const h = g.head = sub(g, 0, 2.4, -2); part(h, new T.TorusGeometry(.78, .13, 12, 36), rim, [0, 0, 0], 1); g.face = part(h, new T.CylinderGeometry(.72, .72, .08, 32).rotateX(Math.PI / 2), face.clone(), [0, 0, 0], 1); part(h, gem, glow(col), [0, 1.02, 0], [.18, .28, .18]); g.col = col; return g;
    });
    const geo = new T.CylinderGeometry(.16, 1, 1, 24, 1, true).translate(0, -.5, 0); this.beam = Array.from({ length: 10 }, () => { const o = new T.Mesh(geo, new T.MeshBasicMaterial({ color: '#fff', transparent: true, opacity: .2, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide, fog: false })); o.visible = false; o.renderOrder = 3; this.scene.add(o); return o; });
  }
  door() {
    const g = this.gate = this.group(0, L.TOP, L.GATE_Z), a = mat('#5d4c93', { roughness: .9 }), b = mat('#7460ad', { roughness: .9 }); for (let i = -4; i <= 4; i++) part(g, rbox(2.1, 6.6 - Math.abs(i) * .35, .9, .3), i % 2 ? a : b, [i * 2.05, 3.1, 0], 1); part(g, new T.TorusGeometry(1.5, .16, 10, 36), mat('#ffd36b', { roughness: .3 }), [0, 1.9, .5], 1); this.lock = part(g, heartGeo, mat('#ff4d78', { emissive: '#ff2d60', emissiveIntensity: .4 }), [0, 1.95, .6], .8);
    this.cry = L.CRYSTALS.map((q, i) => { const c = this.group(...q), m = new T.MeshStandardMaterial({ color: GEM[i], emissive: GEM[i], emissiveIntensity: .1, roughness: .15 }); part(c, gem, m, [0, 0, 0], [.65, 1.15, .65]); for (const s of [-1, 1]) part(c, gem, m, [s * .6, -.5, -.1], [.32, .6, .32], [0, 0, -s * .5]); c.halo = part(c, new T.TorusGeometry(1.35, .07, 8, 40), new T.MeshBasicMaterial({ color: '#fff', transparent: true, opacity: .5 }), [0, 0, 0], 1); c.m = m; return c; });
  }
  arena() {
    const Y = L.TOP; for (const [r, c, o] of [[11.5, '#7fe8ff', .18], [7.6, '#d6a8ff', .2], [3.6, '#ffe58a', .3]]) { const m = new T.Mesh(new T.RingGeometry(r - .35, r, 72).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: c, transparent: true, opacity: o * 2, depthWrite: false })); m.position.set(0, Y + .03, L.ARENA.z); this.scene.add(m); }
    this.perch = L.PERCH.map((q, i) => { const g = this.group(q.x, Y, q.z), m = new T.MeshBasicMaterial({ color: GEM[i], transparent: true, opacity: .35, depthWrite: false }); const ring = new T.Mesh(new T.RingGeometry(1.7, 2, 40).rotateX(-Math.PI / 2), m); ring.position.y = .05; g.add(ring); g.m = m; part(g, cone, mat('#6b57a3', { roughness: 1 }), [0, 11.4, -.4], [1.5, -6, 1.5]); part(g, gem, glow(GEM[i], .6), [0, 8.7, .5], [.3, .5, .3]); return g; });
    this.bat = makeBat(); this.scene.add(this.bat.root);
    const p = this.gift = this.group(0, Y, L.ARENA.z), cap = glow('#7bf0dc', .7); part(p, new T.CylinderGeometry(.4, .55, 1.7, 20), mat('#fff6ea'), [0, .85, 0], 1); part(p, new T.SphereGeometry(1.35, 28, 14, 0, 7, 0, Math.PI / 2), cap, [0, 1.5, 0], [1, .85, 1]); for (let i = 0; i < 6; i++) part(p, sph, mat('#fff'), [Math.cos(i * 1.05) * .9, 2.2, Math.sin(i * 1.05) * .9], [.2, .12, .2]); this.bigHeart = part(p, heartGeo, mat('#ff4d78', { emissive: '#ff2d60', emissiveIntensity: .5 }), [0, 3.9, 0], 1);
  }
  cave() {                                           // 종유석, 석순, 커다란 버섯, 수정, 반딧불
    const rock = mat('#54448a', { roughness: 1 }), rock2 = mat('#463977', { roughness: 1 });
    for (let i = 0; i < 46; i++) { const s = i % 2 ? 1 : -1, z = 14 - i * 4, h = rr(8, 20), r = rr(1.6, 3.4); this.mesh(cone, i % 3 ? rock : rock2, [s * rr(17, 34), rr(20, 26), z], [r, -h, r]).castShadow = false; if (i % 2) this.mesh(cone, rock2, [-s * rr(18, 34), rr(-12, -6), z], [r * 1.3, h * 1.1, r * 1.3]).castShadow = false; }
    for (let i = 0; i < 26; i++) {
      const s = i % 2 ? 1 : -1, g = this.group(s * rr(17, 32), rr(-10, 1), 10 - i * 6.6); g.scale.setScalar(rr(1, 2.1));
      if (i % 3) { const c = ['#5ff0d8', '#ff9df0', '#8fb8ff', '#ffcf7a'][i % 4], h = rr(3, 6); part(g, new T.CylinderGeometry(.35, .6, h + 10, 14), mat('#d9ccf5', { emissive: c, emissiveIntensity: .12 }), [0, h / 2 - 5, 0], 1); part(g, new T.SphereGeometry(2, 28, 14, 0, 7, 0, Math.PI / 2), glow(c, .45), [0, h - .1, 0], [1, .75, 1]); for (let k = 0; k < 5; k++) part(g, sph, glow('#fff', .5), [Math.cos(k * 1.3) * 1.3, h + 1.1, Math.sin(k * 1.3) * 1.3], [.28, .16, .28]); }
      else for (let k = 0; k < 4; k++) part(g, gem, glow(GEM[(i / 3 + k) % 3 | 0], .55), [k * .9 - 1.3, rr(0, 1), rr(-.6, .6)], [.5, rr(1.2, 2.4), .5], [0, 0, (k - 1.5) * -.3]);
      g.traverse(o => { o.castShadow = false; });
    }
    const n = 90, m = this.fly = new T.InstancedMesh(new T.SphereGeometry(.07, 6, 5), new T.MeshBasicMaterial({ color: '#e9ffb0' }), n); m.frustumCulled = false; this.flies = Array.from({ length: n }, () => [rr(-15, 15), rr(1, 9), rr(-152, 10), rr(0, 6)]); this.d = new T.Object3D(); this.scene.add(m);
  }

  event(e) {
    const P = this.puffs, lit = ['#fff', '#8fe6ff', '#ffe58a'], love = (n, y, z) => this.burst(this.hearts, n, 0, y, z, { c: ['#ff4d78', '#ffd23f', '#fff'], s: 7, up: 6, g: 4, r: .32, T: 1.6 });
    if (e.k === 'turn') { this.burst(P, 10, e.x, e.y, e.z, { c: lit, s: 3, up: 2, g: 1, r: .12 }); this.mir[e.i].kick = 1; }
    if (e.k === 'crystal') { this.burst(P, 30, ...L.CRYSTALS[e.i], { c: [GEM[e.i], '#fff'], s: 7, up: 5, r: .2 }); this.shake = .2; }
    if (e.k === 'gate') love(40, L.TOP + 4, L.GATE_Z + 1);
    if (e.k === 'strike') this.burst(P, 20, e.x, e.y, e.z, { c: ['#ffe14d', '#fff', '#cdb4f5'], s: 7, up: 6, r: .2 });
    if (e.k === 'screech') { const p = this.bat.root.position; this.burst(P, 14, p.x, p.y, p.z, { c: ['#d6a8ff', '#fff'], s: 8, up: 2, g: 0, r: .14 }); }
    if (e.k === 'boss') {
      if (e.m === 'dizzy') { this.burst(P, 34, e.x, L.PERCH_Y, e.z, { c: lit, s: 8, up: 5, r: .22 }); this.shake = .3; }
      if (e.m === 'hurt') { this.burst(P, 40, e.x, L.TOP + 1.5, e.z, { c: ['#ffe14d', '#cdb4f5', '#fff'], s: 9, up: 8, r: .26 }); this.shake = .5; }
      if (e.m === 'dead') { this.burst(this.hearts, 60, 0, L.TOP + 2, L.ARENA.z, { c: ['#ff4d78', '#ff9dbd', '#ffe14d'], s: 9, up: 9, g: 4, r: .34, T: 2 }); this.shake = .6; }
    }
  }
  update(dt) {
    const w = this.game.world, s = w.s, t = this.t, b = s.boss, k = Math.min(1, dt * 14); let n = 0;
    const bat = this.bat.root.position, shine = (g, x, y, z, r) => { const o = this.beam[n++]; if (!o) return; const h = V(g.position.x, g.position.y + 2.4, g.position.z - 2), d = V(x, y, z).sub(h), len = d.length(); o.visible = true; o.position.copy(h); o.quaternion.setFromUnitVectors(DOWN_AXIS, d.divideScalar(len)); o.scale.set(r, len, r); o.material.color.set(g.col); o.material.opacity = .2 + Math.sin(t * 5 + n) * .03; };
    this.mir.forEach((g, i) => {
      const m = L.MIRRORS[i], on = s.on >> i & 1, a = m.aims[s.aim[i]]; let q; if (m.cry) q = L.CRYSTALS[a]; else if (m.bat) { const p = L.PERCH[a]; q = [p.x, L.PERCH_Y, p.z]; } else { const f = L.SHROOMS[a[0]], e = L.SHROOMS[a.at(-1)]; q = [(f.x + e.x) / 2, (f.y + e.y) / 2, (f.z + e.z) / 2]; }
      const to = V(...q), dx = to.x - m.x, dz = to.z - (m.z - 2), yaw = Math.atan2(dx, dz); let d = yaw - (g.yaw ??= yaw); d = Math.atan2(Math.sin(d), Math.cos(d)); g.yaw += d * k; g.kick = Math.max(0, (g.kick || 0) - dt * 3); g.head.rotation.set(-Math.atan2(to.y - m.y - 2.4, Math.hypot(dx, dz)), g.yaw, Math.sin(g.kick * 12) * g.kick * .2, 'YXZ');
      g.top.material.emissiveIntensity = on ? .9 : .2 + Math.sin(t * 3 + i) * .1; g.top.position.y = on ? .085 : .12; g.face.material.emissiveIntensity = on ? 1.6 : .35;
      if (!on) return; if (m.cry || m.bat) shine(g, ...q, m.bat ? 1.7 : .9); else for (const j of a) { const f = L.SHROOMS[j]; shine(g, f.x, f.y, f.z, 1.5); }
    });
    for (; n < this.beam.length; n++) this.beam[n].visible = false;
    this.caps.forEach((c, i) => { const on = s.lit >> i & 1; c.k += (on - c.k) * k; c.g.children.forEach(o => { if (o !== c.ring) o.visible = c.k > .03; }); c.m.opacity = c.st.opacity = c.dot.opacity = Math.min(1, c.k * 1.05); c.cap.scale.setScalar(.6 + c.k * .4); c.m.emissiveIntensity = .4 + Math.sin(t * 4 + i) * .1; c.ring.material.opacity = on ? 0 : .22 + Math.sin(t * 2 + i) * .08; });
    this.cry.forEach((c, i) => { const done = s.cry >> i & 1, mine = [6, 7].filter(j => s.on >> j & 1 && s.aim[j] === i).length; c.m.emissiveIntensity += ((done ? 1.1 : .12 + mine * .3) - c.m.emissiveIntensity) * k; c.rotation.y = done ? t * 1.5 : Math.sin(t + i) * .15; c.halo.visible = !done; c.halo.scale.setScalar(mine === 2 ? 1.15 - s.mix * .5 : 1); c.halo.material.opacity = .25 + mine * .3; c.position.y = L.CRYSTALS[i][1] - s.gate * 10; c.visible = s.gate < 1; });
    this.gate.position.y = L.TOP - s.gate * 8.8; this.gate.visible = s.gate < 1; this.lock.scale.setScalar(.8 + Math.sin(t * 5) * .05);
    this.perch.forEach((g, i) => { const a = b.st === 'fly' && b.at === i; g.m.opacity = a ? .8 + Math.sin(t * 8) * .15 : .25; });
    this.boss(b, dt, t); this.gift.visible = b.st === 'dead'; this.bigHeart.rotation.y = t * 1.5; this.bigHeart.position.y = 3.7 + Math.sin(t * 2) * .2;
    this.flies.forEach(([x, y, z, a], i) => { this.d.position.set(x + Math.sin(t * .5 + a) * 1.5, y + (z < -95 ? 4.5 : z < -52 ? 2 : 0) + Math.sin(t * .9 + a * 2) * .7, z + Math.cos(t * .4 + a) * 1.5); this.d.scale.setScalar(.6 + Math.sin(t * 3 + a) * .5); this.d.updateMatrix(); this.fly.setMatrixAt(i, this.d.matrix); }); this.fly.instanceMatrix.needsUpdate = true;
  }
  boss(b, dt, t) {
    const c = this.bat, r = c.root.position, q = L.PERCH[b.at], end = b.st === 'dead', low = b.st === 'down' || b.st === 'hurt', nap = b.st === 'sleep' || end; let x = q.x, y = low ? L.TOP + 1.35 : L.PERCH_Y + Math.sin(t * 3) * .25, z = q.z; if (end) { x = -5; y = L.TOP + 2.4; z = L.ARENA.z - 4; }
    if (!r.lengthSq()) r.set(x, y, z); const k = 1 - Math.exp(-dt * (low ? 9 : 6)); r.x += (x - r.x) * k; r.y += (y - r.y) * k; r.z += (z - r.z) * k; if (b.mv) r.y += Math.sin(b.mv / .8 * Math.PI) * dt * 6;
    const P = this.game.players, mx = (P.pig.x + P.rabbit.x) / 2 - r.x, mz = (P.pig.z + P.rabbit.z) / 2 - r.z; let d = (nap ? .3 : Math.atan2(mx, mz)) - c.root.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); c.root.rotation.y += d * k;
    const n = this.game.world.beams(), daz = b.st === 'fly' && n && !b.mv; c.body.rotation.set(low ? -.35 : .1, 0, low ? Math.sin(t * 10) * .1 : daz ? Math.sin(t * 34) * .06 * n : 0); c.wings.forEach((g, i) => { const s = i ? 1 : -1; g.rotation.set(0, low ? s * -.2 : nap ? s * -1.1 : 0, s * (low ? -.55 : nap ? -.2 : Math.sin(t * (daz ? 18 : 9)) * .5)); });
    c.eyes.forEach(e => { e.scale.y = nap ? .1 : low ? .25 : daz ? .45 : 1; }); c.stars.visible = low; c.stars.rotation.y = t * 4; c.nap.visible = nap; c.nap.scale.setScalar(.22 + Math.sin(t * 2) * .1); c.mouth.scale.y = b.st === 'fly' && b.t < .5 && !(b.n % 2) ? .3 : .1;
  }
  camera(who, p, wide) {
    const w = this.game.world, i = w.plate(p), arena = p.z < -123, x = p.x * .85;
    // 거울을 맡은 사람은 비추는 길 전체가 보이게 뒤로 물러난다
    const over = (cx, y, z, lx, ly, lz) => ({ pos: V(cx, y * wide, z), look: V(lx, ly, lz) });
    if (i === 0) return over(-2, 19, 4, -1, -2, -23); if (i === 1) return over(2.5, 20, -9, 1.5, -3, -33); if (i === 2) return over(1, 18, -37, 1.5, -1, -60); if (i === 3) return over(0, 25, -47, -.5, -2, -69); if (i === 4) return over(0, 24, -67, 0, 0, -89); if (i === 5) return over(-1, 22, -78, -1, 0, -98);
    const puz = p.z < -10 && p.z > -100, door = p.z < -106 && !arena, far = (arena ? 13 : puz ? 12.5 : door ? 13 : 11.5) * wide, hi = (arena ? 11.5 : puz ? 10 : door ? 8 : 7.4) * wide, y = Math.max(p.y, p.z < -95 ? 3 : -2);
    return { pos: V(arena ? p.x * .7 : x, y + hi, p.z + far), look: V(arena ? p.x * .7 : x, y + (arena ? 2 : 1.2), p.z - (arena ? 7 : puz ? 5.5 : door ? 6 : 4.5)) };
  }
}
