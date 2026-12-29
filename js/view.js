// 화면: 게임 상태(game)를 읽어 3D로 그린다. 규칙은 전혀 바꾸지 않는다.
// 여기는 카메라·캐릭터·날아다니는 것만 맡고, 스테이지마다 다른 그림은 stages/ 에 있다
import * as T from 'three';
import { isTouch } from './input.js';
import { mat, makePig, makeRabbit, makeCarrot, animate } from './characters.js';
import { V, C, heartGeo } from './viewkit.js';
import { VIEWS } from './stages/views.js';

export class View {
  constructor(canvas) {
    this.r = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.r.shadowMap.enabled = true; this.r.toneMapping = T.NeutralToneMapping; this.r.toneMappingExposure = 1.08;
    this.ratio = Math.min(devicePixelRatio, 1.5); this.slow = 0;
    this.scene = new T.Scene(); this.scene.fog = new T.Fog('#ffd9c9', 45, 150);
    this.cams = { pig: this.cam(), rabbit: this.cam(), menu: this.cam() };
    this.t = 0; this.shake = 0;
    this.lights(); this.sky(); this.effects(); this.missiles();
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
  bind(game) {
    if (this.stage?.id !== game.stage) this.build(game.stage);
    this.game = game; for (const w in this.cams) this.cams[w].fresh = true; for (const m of this.shotPool) m.visible = false;
  }
  /** 스테이지 그림을 갈아 끼운다 */
  build(id) {
    this.stage?.dispose(); const st = this.stage = new VIEWS[id - 1](this), t = st.theme, u = this.dome.material.uniforms; st.id = id;
    this.scene.fog.color.set(t.fog); u.lo.value.set(...t.sky[0]); u.hi.value.set(...t.sky[1]); u.ho.value.set(...t.sky[2]);
    this.hemi.color.set(t.light[0]); this.hemi.groundColor.set(t.light[1]); this.sun.color.set(t.light[2]);
    for (const { b } of this.ballM) b.material.color.set(t.ball?.[0] || '#7a4a30');
  }

  lights() {
    this.scene.add(this.hemi = new T.HemisphereLight('#fff1f4', '#b99a86', 1.9));
    const s = this.sun = new T.DirectionalLight('#ffe6bd', 2.7); s.castShadow = true; s.shadow.mapSize.setScalar(isTouch ? 1024 : 2048);
    Object.assign(s.shadow.camera, { left: -26, right: 26, top: 30, bottom: -26, near: 1, far: 100 }); s.shadow.bias = -.0004; s.shadow.normalBias = .035; s.shadow.radius = 3;
    this.scene.add(s, s.target);
  }
  sky() {
    const m = new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false, uniforms: { lo: { value: V(1, 1, 1) }, hi: { value: V(1, 1, 1) }, ho: { value: V(1, 1, 1) } },
      vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `varying vec3 d;uniform vec3 lo,hi,ho;void main(){float h=normalize(d).y;vec3 c=mix(lo,hi,smoothstep(-.05,.5,h));c=mix(ho,c,smoothstep(-.35,.08,h));gl_FragColor=vec4(c,1.);}` });
    this.dome = new T.Mesh(new T.SphereGeometry(300, 24, 16), m); this.dome.renderOrder = -1; this.scene.add(this.dome);
  }
  missiles() {                                      // 조준 표시, 당근, 보스가 던지는 것, 충격파
    this.aim = new T.Mesh(new T.TorusGeometry(1.05, .07, 8, 40), new T.MeshBasicMaterial({ color: '#fff04d', depthTest: false, transparent: true })); this.aim.renderOrder = 5; this.scene.add(this.aim);
    this.shotPool = Array.from({ length: 8 }, () => { const c = makeCarrot(); c.visible = false; this.scene.add(c); return c; });
    this.ringM = Array.from({ length: 3 }, () => { const m = new T.Mesh(new T.TorusGeometry(1, .22, 8, 72).rotateX(Math.PI / 2), mat('#ff7a4a', { emissive: '#ff4a1c', emissiveIntensity: .8 })); m.visible = false; this.scene.add(m); return m; });
    this.ballM = Array.from({ length: 6 }, () => { const b = new T.Mesh(new T.IcosahedronGeometry(.5, 1), mat('#7a4a30')); b.castShadow = true; const s = new T.Mesh(new T.RingGeometry(1.1, 1.45, 40).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: '#ff3030', transparent: true, opacity: .75, depthWrite: false })); b.visible = s.visible = false; this.scene.add(b, s); return { b, s }; });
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
    if (e.k === 'berry') { const b = this.stage.L.BERRIES[e.i]; this.burst(P, 14, ...b, { c: ['#ff4358', '#ffe58a', '#fff'], s: 4, up: 4, r: .12 }); }
    if (e.k === 'heal') { const b = this.stage.L.HEALS[e.i]; this.burst(P, 14, ...b, { c: ['#ff4358', '#ffe58a', '#fff'], s: 4, up: 4, r: .12 }); this.burst(Ht, 6, b[0], b[1] + 1, b[2], { c: ['#ff4d78', '#ff9dbd'], s: 1.6, up: 3, g: -.5, r: .22, T: 1.2 }); }
    if (e.k === 'hit') this.burst(P, 14, e.x, e.y, e.z, { c: ['#ff8a2b', '#ffd28a', '#c98b4e'], s: 4, up: 3, r: .14 });
    if (e.k === 'die') this.burst(P, 34, e.x, Math.max(e.y, e.milk ? this.stage.L.MILK_Y : e.y), e.z, { c: e.milk ? ['#ffb9c8', '#fff'] : ['#fff', '#ffd0df'], s: 4, up: 9, r: .22, T: .9 });
    if (e.k === 'spawn') this.burst(P, 20, e.x, e.y, e.z, { c: ['#fff', '#ffe58a'], s: 4, up: 2, g: 0, r: .14 });
    if (e.k === 'emote') { const p = g.players[e.who]; this.burst(Ht, 7, p.x, p.y + 2, p.z, { c: ['#ff4d78', '#ff9dbd'], s: 1.6, up: 2.6, g: -.5, r: .2, T: 1.3 }); }
    if (e.k === 'ouch') { this.burst(P, 14, e.x, e.y + 1, e.z, { c: ['#ff5d5d', '#fff'], s: 5, up: 4, r: .14 }); this.shake = .25; }
    if (e.k === 'splat') this.burst(P, 18, e.x, e.y + .2, e.z, { c: this.stage.theme.ball || ['#7a4a30', '#a9714b'], s: 6, up: 4, r: .18 });
    this.stage.event(e);
  }

  sync(dt) {
    const g = this.game, w = g.world, s = w.s, t = this.t, st = this.stage, Y = st.L.ARENA_Y;
    st.common(dt); st.update(dt);
    for (const who of ['pig', 'rabbit']) {
      const p = st.actor?.(g.players[who]) || g.players[who], c = this.ch[who];
      c.root.visible = !p.dead && !(p.inv > 0 && p.hp < 3 && Math.sin(t * 40) > .3);
      c.root.position.set(p.x, p.y, p.z); c.root.rotation.y = p.yaw; animate(c, p, dt, t);
      let gy = -99; for (const o of w.solids) if (o.on && Math.abs(p.x - o.x) < o.hx + .1 && Math.abs(p.z - o.z) < o.hz + .1) { const y = o.y + o.hy + (o.slope ? o.slope * (p.x - o.x) : 0); if (y <= p.y + .3 && y > gy) gy = y; }
      const b = this.blob[who]; b.visible = gy > -20 && !p.dead; b.position.set(p.x, gy + st.raise(gy, p.z), p.z); b.rotation.z = Math.atan(w.byId[p.ride]?.slope || 0);
      const f = Math.max(.45, 1 - (p.y - gy) * .06); b.scale.setScalar(f * (who === 'pig' ? 1.35 : 1.05));
      if (p.ride && Math.hypot(p.vx, p.vz) > 5 && Math.random() < dt * 14) this.burst(this.puffs, 1, p.x, p.y + .1, p.z, { c: ['#fff6e8'], s: .6, up: 1, g: 0, r: .11, T: .4 });
    }
    this.shotPool.forEach((c, i) => { const q = g.shots[i]; c.visible = !!q; if (!q) return; const k = Math.min(1, q.a / q.T); c.position.set(q.x + (q.tx - q.x) * k, q.y + (q.ty - q.y) * k + Math.sin(k * Math.PI) * q.T * .8, q.z + (q.tz - q.z) * k); c.lookAt(q.tx, q.ty, q.tz); c.scale.setScalar(1 + k * .5); });
    this.ballM.forEach(({ b, s: sh }, i) => { const q = g.balls[i]; b.visible = sh.visible = !!q; if (!q) return; const k = Math.min(1, q.a / q.T); b.position.set(q.x + (q.tx - q.x) * k, Y + (q.h || 2.4) * (1 - k) + Math.sin(k * Math.PI) * 4.5, q.z + (q.tz - q.z) * k); b.rotation.set(t * 8, t * 6, 0); sh.position.set(q.tx, Y + .13, q.tz); sh.scale.setScalar(1.6 - k * .5); });
    this.ringM.forEach((m, i) => { const q = g.rings[i]; m.visible = !!q; if (q) { m.position.set(q.x, Y + .2, q.z); m.scale.set(q.r, 1, q.r); } });
    if (s.win && Math.random() < dt * 9) this.burst(this.hearts, 5, (Math.random() - .5) * 16, Y + 5, st.L.ARENA.z + (Math.random() - .5) * 10, { c: ['#ff4d78', '#ff9dbd', '#ffe14d', '#9fd6ff'], s: 4, up: 6, g: 4, r: .28, T: 1.8 });
    this.tick(this.puffs, dt); this.tick(this.hearts, dt);
  }
  follow(who, dt, aspect) {
    const c = this.cams[who], { pos, look } = this.stage.camera(who, this.game.players[who], aspect > 1.2 ? .85 : 1.08, aspect);
    const k = c.fresh ? 1 : 1 - Math.exp(-dt * 9), ky = c.fresh ? 1 : 1 - Math.exp(-dt * 5); c.fresh = false;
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
    const mid = this.stage.together?.(dt);
    if (mid) { const c = this.cams.menu; this.light(...mid); this.dome.position.copy(c.position); r.setViewport(0, 0, W, H); r.setScissor(0, 0, W, H); r.render(this.scene, c); return; }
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
