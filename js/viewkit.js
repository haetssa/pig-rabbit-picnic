// 스테이지 그림이 함께 쓰는 도구: 기본 도형, 무늬, 섬과 풀, 딸기, 구름
import * as T from 'three';
import { RoundedBoxGeometry } from '../vendor/RoundedBoxGeometry.js';
import { mat, part, makeStrawberry } from './characters.js';

export const V = (x, y, z) => new T.Vector3(x, y, z), C = c => new T.Color(c);
export const sph = new T.SphereGeometry(1, 24, 16), cyl = new T.CylinderGeometry(1, 1, 1, 32), cone = new T.ConeGeometry(1, 1, 24), box = new T.BoxGeometry(1, 1, 1);
export const rbox = (x, y, z, r = .2) => new RoundedBoxGeometry(x, y, z, 4, Math.min(r, x / 2.01, y / 2.01, z / 2.01));
let seed = 7;
export const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, rr = (a, b) => a + rnd() * (b - a);

export function canvasTex(size, draw, rep) {
  const c = document.createElement('canvas'); c.width = c.height = size; draw(c.getContext('2d'), size);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4;
  if (rep) { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(...rep); } return t;
}
export const speckle = (base, cols, n, r) => (g, s) => {
  g.fillStyle = base; g.fillRect(0, 0, s, s);
  for (let i = 0; i < n; i++) { g.fillStyle = cols[i % cols.length]; g.globalAlpha = .35; g.beginPath(); g.arc(rnd() * s, rnd() * s, rr(.3, 1) * r, 0, 7); g.fill(); } g.globalAlpha = 1;
};
export function heartShape(s = 1) {
  const h = new T.Shape(); h.moveTo(0, -.9 * s);
  h.bezierCurveTo(-1.5 * s, .1 * s, -.9 * s, 1.15 * s, 0, .45 * s); h.bezierCurveTo(.9 * s, 1.15 * s, 1.5 * s, .1 * s, 0, -.9 * s); return h;
}
export const heartGeo = new T.ExtrudeGeometry(heartShape(), { depth: .3, bevelEnabled: true, bevelSize: .1, bevelThickness: .1, bevelSegments: 3, curveSegments: 14 }); heartGeo.center();

/** 스테이지 그림의 바탕. 만든 것은 모두 this.scene 묶음에 들어가서, 스테이지가 바뀌면 통째로 지운다 */
export class StageView {
  /** theme: { grass, dirt: [바탕, ...얼룩], tuft, hedge: 색 3개, fog, sky: [아래, 위, 지평선], light: [하늘빛, 땅빛, 햇빛] } */
  constructor(v, L, theme) { this.v = v; this.L = L; this.theme = theme; this.scene = new T.Group(); v.scene.add(this.scene); }
  get t() { return this.v.t; } get game() { return this.v.game; } get puffs() { return this.v.puffs; } get hearts() { return this.v.hearts; }
  set shake(x) { this.v.shake = x; }
  burst(...a) { this.v.burst(...a); }
  mesh(geo, m, p, s = 1, r) { return part(this.scene, geo, m, p, s, r); }
  group(x, y, z) { const g = new T.Group(); g.position.set(x, y, z); this.scene.add(g); return g; }
  dispose() {
    this.scene.removeFromParent();
    this.scene.traverse(o => { o.geometry?.dispose(); o.dispose?.(); for (const m of [o.material].flat()) if (m) { m.map?.dispose(); m.dispose(); } });
  }

  // ── 스테이지가 채우는 부분 ──
  update() {} event() {}
  camera(who, p, wide) { return { pos: V(p.x * .85, p.y + 6.8 * wide, p.z + 11 * wide), look: V(p.x * .85, p.y + 1.2, p.z - 4.5) }; }
  raise() { return .04; }                            // 발밑 표시를 바닥에서 띄우는 높이

  /** 풀밭 섬과 생울타리 */
  islands() {
    const H = this.theme, grass = canvasTex(256, speckle(H.grass[0], H.grass.slice(1), 500, 7), [.12, .12]);
    const dirt = canvasTex(256, speckle(H.dirt[0], H.dirt.slice(1), 160, 12), [.15, .15]);
    this.M = { grass: mat('#fff', { map: grass, roughness: .95 }), dirt: mat('#fff', { map: dirt, roughness: 1 }), hedge: mat('#4fa548', { roughness: 1 }), wood: mat('#c08a55'), woodD: mat('#8e5f38'), cream: mat('#fff3df'), pink: mat('#ff8fb0'), red: mat('#f04848'), gold: mat('#ffc83d', { roughness: .35 }) };
    const world = (geo, x, z) => { const p = geo.attributes.position, n = geo.attributes.normal, u = geo.attributes.uv; for (let i = 0; i < p.count; i++) Math.abs(n.getY(i)) > .5 ? u.setXY(i, p.getX(i) + x, p.getZ(i) + z) : u.setXY(i, (Math.abs(n.getX(i)) > .5 ? p.getZ(i) + z : p.getX(i) + x), p.getY(i)); return geo; };
    const tufts = [], flowers = [];
    for (const i of this.L.ISLANDS) {
      const X = i.x || 0, w = i.hx * 2, d = i.z0 - i.z1, z = (i.z0 + i.z1) / 2;
      this.mesh(world(rbox(w - .1, 9, d - .06, .25), X, z), this.M.dirt, [X, i.top - 4.75, z]);
      this.mesh(world(rbox(w + .3, .9, d + .1, .3), X, z), this.M.grass, [X, i.top - .45, z]);
      for (let k = 0; k < w * d / 40; k++) { const r = rr(1.8, 3.2), len = rr(4, 9); this.mesh(cone, this.M.dirt, [X + rr(-1, 1) * (i.hx - r), i.top - 9 - len / 2, z + rr(-1, 1) * (d / 2 - r)], [r, -len, r]).castShadow = false; }
      for (let k = 0; k < w * d * .9; k++) { const x = X + rr(-.96, .96) * i.hx, zz = z + rr(-.48, .48) * d; if (this.bare?.(i.id, x, zz)) continue; (k % 9 ? tufts : flowers).push([x, i.top, zz]); }
    }
    const inst = (geo, m, list, fn) => { const o = new T.InstancedMesh(geo, m, list.length), d = new T.Object3D(); list.forEach((p, i) => { d.position.set(...p); d.rotation.set(0, rnd() * 6, 0); d.scale.setScalar(1); const c = fn(d, i, p); d.updateMatrix(); o.setMatrixAt(i, d.matrix); if (c) o.setColorAt(i, C(c)); }); o.receiveShadow = true; this.scene.add(o); return o; };
    inst(new T.ConeGeometry(.07, .34, 4).translate(0, .15, 0), mat('#fff', { roughness: 1 }), tufts, d => { d.scale.set(rr(.8, 1.6), rr(.6, 1.3), rr(.8, 1.6)); d.rotation.x = rr(-.3, .3); return H.tuft[rnd() * 3 | 0]; });
    inst(new T.ConeGeometry(.025, .4, 4).translate(0, .2, 0), mat('#5ca848'), flowers, () => {});
    const petals = flowers.flatMap(f => [0, 1, 2, 3, 4].map(k => [f[0] + Math.cos(k * 1.257) * .1, f[1] + .42, f[2] + Math.sin(k * 1.257) * .1, k]));
    const cols = ['#ffffff', '#ffd0df', '#ffe58a', '#c9d6ff']; inst(new T.SphereGeometry(.075, 8, 6), mat('#fff'), petals.map(p => p.slice(0, 3)), (d, i) => { d.scale.set(1, .5, 1); return cols[(i / 5 | 0) % 4]; });
    inst(new T.SphereGeometry(.06, 8, 6), mat('#ffb52e'), flowers.map(f => [f[0], f[1] + .45, f[2]]), () => {});
    // 생울타리
    const leaves = []; for (const h of this.L.HEDGES) { const n = Math.ceil(Math.max(h[2], h[3]) * 2 / .7); for (let k = 0; k <= n; k++) { const f = k / n * 2 - 1; leaves.push([h[0] + (h[2] > h[3] ? f * h[2] : 0), h[4] + .55, h[1] + (h[3] > h[2] ? f * h[3] : 0)]); } }
    inst(new T.IcosahedronGeometry(.62, 2), mat('#fff', { roughness: 1 }), leaves, d => { d.scale.set(rr(.75, .95), rr(.95, 1.2), rr(.75, .95)); return H.hedge[rnd() * 3 | 0]; }).castShadow = true;
  }
  berries() {
    this.berry = this.L.BERRIES.map(b => { const g = this.group(...b); g.add(makeStrawberry(1.1)); return g; });
    this.heals = this.L.HEALS.map(b => { const g = this.group(...b), k = makeStrawberry(1.5); g.add(k); part(g, heartGeo, mat('#ff4d78', { emissive: '#ff2d60', emissiveIntensity: .6 }), [0, 1.45, 0], .55); part(g, cyl, mat('#fff6ea'), [0, -.96, 0], [1, .06, 1]); return g; });
  }
  sky() {
    const cloudM = new T.MeshStandardMaterial({ color: this.theme.cloud || '#fff', roughness: 1, emissive: this.theme.cloudGlow || '#ffe2dc', emissiveIntensity: .35 }); this.clouds = [];
    for (let i = 0; i < 34; i++) { const g = this.group((i % 2 ? 1 : -1) * rr(24, 80), rr(-16, 26), 30 - i * 7.5); for (let k = 0; k < 5; k++) part(g, sph, cloudM, [k * 2.2 - 4.4, rr(-.4, .6), rr(-1, 1)], [rr(1.8, 3), rr(1.2, 2), rr(1.5, 2.4)]).castShadow = false; g.scale.setScalar(rr(.7, 1.6)); this.clouds.push(g); }
  }
  common(dt) {
    const s = this.game.world.s, t = this.t, fight = this.game.world.fight;
    this.berry.forEach((b, i) => { b.visible = !(s.berries >> i & 1); b.rotation.y = t * 2 + i; b.position.y = this.L.BERRIES[i][1] + Math.sin(t * 2.5 + i) * .12; });
    this.heals.forEach((b, i) => { b.visible = fight && !(s.heals[i] > 0); b.children[0].rotation.y = t * 2; b.children[1].rotation.y = Math.sin(t * 2) * .4; b.children[1].position.y = 1.45 + Math.sin(t * 4) * .1; });
    this.clouds.forEach((c, i) => { c.position.x += dt * (.2 + i % 3 * .15); if (c.position.x > 90) c.position.x = -90; });
  }
}
