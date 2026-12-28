// 돼지·토끼·두더지 모델 (도형 조합) 과 애니메이션
import * as T from 'three';
import { GLTFLoader } from '../vendor/GLTFLoader.js';
import { mergeGeometries } from '../vendor/BufferGeometryUtils.js';

const GLOW = .85;   // 그림자 쪽도 스티커처럼 밝게

const sph = new T.SphereGeometry(1, 28, 20), cap = new T.CapsuleGeometry(1, 1, 6, 16), cone = new T.ConeGeometry(1, 1, 20), cyl = new T.CylinderGeometry(1, 1, 1, 24);
export const mat = (c, o) => new T.MeshStandardMaterial({ color: c, roughness: .75, ...o });
export function part(parent, geo, m, p, s, r) {
  const o = new T.Mesh(geo, m); o.position.set(...p);
  Array.isArray(s) ? o.scale.set(...s) : o.scale.setScalar(s);
  if (r) o.rotation.set(...r); o.castShadow = o.receiveShadow = true; parent.add(o); return o;
}
const grp = (parent, x, y, z) => { const g = new T.Group(); g.position.set(x, y, z); parent.add(g); return g; };
const BLACK = mat('#2a1c22', { roughness: .25 }), WHITE = mat('#ffffff', { roughness: .4 });

// 돼지·토끼는 Blender 모델 (art/characters.py 로 생성)
const model = (await new GLTFLoader().loadAsync(new URL('../models/characters.glb', import.meta.url).href)).scene;
const lines = {};
/** 모델을 법선 방향으로 살짝 부풀려 뒷면만 그린 외곽선 */
const outline = (who, w) => lines[who + w] ||= Object.assign(new T.MeshBasicMaterial({ color: who === 'pig' ? '#5b3431' : '#2a2224', side: T.BackSide }), {
  onBeforeCompile(s) { s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', `vec3 transformed = position + normal * ${w.toFixed(4)};`); },
  customProgramCacheKey: () => 'outline' + w,
});
function load(who, baseY) {
  const n = {}, meshes = [];
  model.traverse(o => { const k = o.userData.name || o.name; if (k === who || k.startsWith(who + '.')) n[k.slice(who.length + 1) || 'root'] = o; if (o.isMesh && k.startsWith(who + '.')) meshes.push(o); });
  for (const o of meshes) {
    const w = o.userData.line, c = o.material.emissive.clone();
    o.material = new T.MeshStandardMaterial({ color: c, roughness: 1, emissive: c, emissiveIntensity: GLOW, side: o.material.side });
    o.castShadow = !!w; o.receiveShadow = false;
    if (w) o.add(new T.Mesh(o.geometry, outline(who, w * 1.15)));
  }
  const two = k => [n[k + 'L'], n[k + 'R']], some = (...ks) => ks.map(k => n[k]).filter(Boolean);
  return { root: n.root, body: n.body, head: n.head, eyes: two('eye'), ears: two('ear'), tail: n.tail, legs: two('leg'), arms: two('arm'), baseY,
    calm: some('eyeL', 'eyeR', 'mouth', 'mouth.in'), happy: some('happyL', 'happyR', 'happyMouth', 'happyMouth.in') };
}
export const makePig = () => load('pig', .68), makeRabbit = () => load('rabbit', .62);

// 딸기: 뾰족한 몸통 + 노란 씨 + 초록 꼭지를 하나로 합친다 (그리는 횟수를 줄이려고)
const berryGeo = (() => {
  const P = [[0, -.56], [.07, -.52], [.18, -.34], [.29, -.08], [.35, .13], [.33, .26], [.22, .34], [0, .35]], list = [], m = new T.Matrix4(), e = new T.Euler(), q = new T.Quaternion();
  const add = (g, color, p, s, r = [0, 0, 0]) => {
    g = g.clone().applyMatrix4(m.compose(new T.Vector3(...p), q.setFromEuler(e.set(...r, 'YXZ')), new T.Vector3(...s))); g.deleteAttribute('uv');
    const c = new T.Color(color), n = g.attributes.position.count; g.setAttribute('color', new T.Float32BufferAttribute(Array.from({ length: n * 3 }, (_, i) => [c.r, c.g, c.b][i % 3]), 3)); list.push(g);
  };
  add(new T.LatheGeometry(new T.SplineCurve(P.map(v => new T.Vector2(...v))).getPoints(18), 22), '#ff2f47', [0, 0, 0], [1, 1, 1]);
  const seed = new T.SphereGeometry(1, 6, 5);
  [[-.36, .165, 5], [-.17, .26, 7], [.02, .325, 8], [.19, .352, 8]].forEach(([y, r, n], k) => { for (let i = 0; i < n; i++) { const a = (i + k % 2 / 2) / n * Math.PI * 2; add(seed, '#ffe27a', [Math.sin(a) * r, y, Math.cos(a) * r], [.022, .042, .014], [.45 - k * .14, a, 0]); } });
  const leaf = new T.ConeGeometry(1, 1, 5).translate(0, .5, 0);
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; add(leaf, i % 2 ? '#3fa045' : '#56bd55', [0, .35, 0], [.1, .4, .035], [1.72, a, 0]); }
  add(new T.CylinderGeometry(.025, .035, .2, 6), '#3fa045', [0, .44, 0], [1, 1, 1]);
  return mergeGeometries(list);
})();
const berryMat = new T.MeshStandardMaterial({ vertexColors: true, roughness: .38, emissive: '#ff2038', emissiveIntensity: .1 });
export function makeStrawberry(s = 1) { const g = new T.Group(); part(g, berryGeo, berryMat, [0, 0, 0], s); return g; }

/** 딸기를 다 모았을 때 나오는 케이크. slices 를 하나씩 숨기면 먹은 것처럼 보인다 */
export function makeCake() {
  const g = new T.Group(), cream = mat('#fff6ea', { emissive: '#fff6ea', emissiveIntensity: .25 }), sponge = mat('#f3c987'), jam = mat('#ff6b85'), N = 8, A = Math.PI * 2 / N;
  part(g, cyl, mat('#9fd0f5'), [0, .06, 0], [1.75, .1, 1.75]); part(g, cyl, mat('#ffffff'), [0, .12, 0], [1.6, .06, 1.6]);
  const slices = Array.from({ length: N }, (_, i) => {
    const s = grp(g, 0, .15, 0); s.rotation.y = i * A;
    const wedge = (m, y, h, r) => { part(s, new T.CylinderGeometry(r, r, h, 6, 1, false, 0, A), m, [0, y + h / 2, 0], 1); for (const [a, f] of [[0, 1], [A, -1]]) { const w = part(s, new T.PlaneGeometry(r, h), m === cream ? cream : new T.MeshStandardMaterial({ color: m.color, roughness: .8, side: T.DoubleSide }), [Math.sin(a) * r / 2, y + h / 2, Math.cos(a) * r / 2], 1, [0, a - Math.PI / 2, 0]); w.scale.x = f; } };
    wedge(sponge, 0, .3, 1.28); wedge(jam, .3, .09, 1.29); wedge(sponge, .39, .3, 1.28); wedge(cream, .69, .16, 1.33);
    part(s, sph, cream, [Math.sin(A / 2) * 1.02, .9, Math.cos(A / 2) * 1.02], [.2, .12, .2]);
    const b = makeStrawberry(.5); b.position.set(Math.sin(A / 2) * 1.02, 1.2, Math.cos(A / 2) * 1.02); b.rotation.x = Math.PI; s.add(b); b.rotation.x = 0; return s;
  });
  return { root: g, slices };
}

export function makeCarrot() {
  const g = new T.Group();
  part(g, cone, mat('#ff8a2b'), [0, 0, .4], [.17, .9, .17], [Math.PI / 2, 0, 0]);
  for (const s of [-1, 0, 1]) part(g, cone, mat('#5fb84a'), [s * .07, 0, -.2], [.05, .35, .05], [-Math.PI / 2, 0, s * .35]);
  return g;
}

export function animate(c, p, dt, t) {
  const A = c.a ||= { ph: 0, sq: 0, sv: 0, ear: 0, ev: 0, blink: 2, air: false, vy: 0 };
  const speed = Math.hypot(p.vx, p.vz), run = p.ride ? Math.min(1, speed / 7) : 0;
  const bun = p.who === 'rabbit';
  A.ph += dt * (6 + speed * 1.5) * (run > .05 ? 1 : 0);
  // 착지/점프 때 말랑하게 찌그러지는 스프링
  if (p.ride && A.air) A.sv -= Math.min(9, Math.abs(A.vy) * .45);
  if (!p.ride && !A.air && p.vy > 3) A.sv += 5;
  A.air = !p.ride; A.vy = p.vy;
  const n = Math.max(1, Math.ceil(dt * 120));
  for (let i = 0; i < n; i++) {
    const h = dt / n;
    A.sv += (-A.sq * 260 - A.sv * 15) * h; A.sq += A.sv * h;
    const want = -Math.max(-1, Math.min(1, p.vy * .06)) - run * .45;
    A.ev += ((want - A.ear) * 110 - A.ev * 9) * h; A.ear += A.ev * h;
  }
  const sq = Math.max(-.45, Math.min(.4, A.sq));
  c.root.scale.set(1 - sq * .5, 1 + sq, 1 - sq * .5);
  const s = Math.sin(A.ph), hop = Math.abs(s) * run;
  c.body.position.y = c.baseY + hop * (bun ? .2 : .1) + Math.sin(t * 2.4 + (bun ? 1 : 0)) * .014;
  c.body.rotation.set(run * .2, 0, bun ? 0 : s * run * .13);
  c.legs.forEach((l, i) => {
    const d = i ? -1 : 1;
    l.rotation.x = p.ride ? (bun ? s * run * 1.1 + d * run * .15 : s * d * run * 1.05) : (p.vy > 0 ? .7 : -.4) * (bun ? 1 : d);
    l.position.y = .3 + (p.ride ? 0 : .06);
  });
  c.arms.forEach((a, i) => {
    const d = i ? 1 : -1; a.rotation.z = d * (p.ride ? .5 : 1.5); a.rotation.x = p.ride ? -s * d * run * 1.1 : 0;
    if (p.emoteT > 0) { a.rotation.z = d * (bun ? 1.85 : 2.1) + Math.sin(t * 18) * .25; a.rotation.x = 0; }
    if (p.throwT > 0 && i) { a.rotation.x = -2.6 + (.25 - p.throwT) * 9; a.rotation.z = .1; }
  });
  c.head.rotation.x = -run * .15 + (p.ride ? 0 : -p.vy * .012); c.head.rotation.z = p.emoteT > 0 ? Math.sin(t * 9) * .1 : 0;
  c.ears.forEach((e, i) => { const d = i ? -1 : 1; e.rotation.x = A.ear * (bun ? .75 : .3); e.rotation.z = d * .1; if (e.tip) e.tip.rotation.x = A.ear * .8 - .12; });
  c.tail.rotation.z = Math.sin(t * 7) * .3;
  if (p.slam === 1) { c.body.rotation.x = -(1 - Math.max(0, p.slamT ?? 0) / .24) * Math.PI * 2; }
  if (p.slam === 2) { c.legs.forEach(l => { l.rotation.x = -1.5; }); c.root.scale.set(.88, 1.16, .88); }
  if (p.eat) {                                     // 케이크 냠냠: 번갈아 고개를 숙이고 손을 입으로
    const b = Math.sin(t * 7.8 + (bun ? Math.PI : 0)), k = Math.max(0, b);
    c.head.rotation.x = k * .32 - .06; c.head.rotation.z = Math.sin(t * 3.9) * .05; c.body.position.y = c.baseY + Math.abs(b) * .05;
    c.arms.forEach((a, i) => { a.rotation.set(-1.15 - k * .9, 0, (i ? -1 : 1) * .25); });
  }
  const joy = p.emoteT > 0 || !!p.eat;             // visible 은 꼭 true/false 여야 한다 (undefined 는 보이는 것으로 친다)
  c.calm.forEach(o => { o.visible = !joy; }); c.happy.forEach(o => { o.visible = joy; });
  A.blink -= dt; if (A.blink < 0) A.blink = 2 + Math.random() * 3;
  c.eyes.forEach(e => { e.scale.y = A.blink < .11 || p.slam ? .15 : 1; });
}

export function makeMole() {
  const g = new T.Group(), fur = mat('#75513f'), light = mat('#c79c7c'), pink = mat('#ff9aa8'), yel = mat('#ffc928', { roughness: .35 });
  const body = grp(g, 0, 0, 0);
  part(body, sph, fur, [0, 1, 0], [1.45, 1.9, 1.35]); part(body, sph, light, [0, .8, .4], [1.05, 1.35, 1.1]);
  part(body, sph, light, [0, 1.75, 1.05], [.55, .36, .5]); part(body, sph, pink, [0, 1.95, 1.5], [.27, .21, .2]);
  const eyes = [-1, 1].map(s => { const e = grp(body, s * .46, 2.2, 1.02); part(e, sph, WHITE, [0, 0, 0], [.27, .3, .14]); part(e, sph, BLACK, [0, -.02, .12], .12); return e; });
  const brows = [-1, 1].map(s => part(body, new T.BoxGeometry(.6, .12, .14), BLACK, [s * .45, 2.52, 1.12], 1, [0, 0, s * .4]));
  for (const s of [-1, 1]) part(body, new T.BoxGeometry(.17, .26, .08), WHITE, [s * .1, 1.38, 1.4], 1);
  const arms = [-1, 1].map(s => { const a = grp(body, s * 1.3, 1.2, .3); part(a, sph, fur, [s * .2, 0, .2], [.42, .36, .55]); for (const k of [-1, 0, 1]) part(a, cone, mat('#fff1da'), [s * .2 + k * .2, 0, .8], [.09, .4, .09], [Math.PI / 2, 0, 0]); return a; });
  const helmet = grp(body, 0, 2.62, 0);
  part(helmet, new T.SphereGeometry(1, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2), yel, [0, 0, 0], [1.12, .85, 1.12]);
  part(helmet, cyl, yel, [0, .02, .1], [1.32, .1, 1.4]); part(helmet, new T.BoxGeometry(.22, .2, 1.7), mat('#fff'), [0, .76, 0], 1);
  const lamp = part(helmet, sph, mat('#fff6c0', { emissive: '#ffd24a', emissiveIntensity: 1.2 }), [0, .38, 1.02], .2);
  const stars = grp(body, 0, 3.4, 0);
  for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; part(stars, new T.OctahedronGeometry(1), mat('#ffe14d', { emissive: '#ffb300', emissiveIntensity: .7 }), [Math.cos(a) * 1.25, 0, Math.sin(a) * 1.25], [.16, .24, .16]); }
  return { root: g, body, eyes, brows, arms, helmet, stars, lamp };
}
