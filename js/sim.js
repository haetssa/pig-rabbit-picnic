// 게임 규칙과 물리. 화면(THREE)과 무관해서 Node에서도 그대로 돌려 테스트할 수 있다.
//  - 각자 자기 캐릭터는 자기 컴퓨터가 계산한다  → 입력 지연 0
//  - 시소·뗏목·보스 같은 공용 세계는 방장(host)이 계산해서 보내준다
// 스테이지마다 다른 규칙은 stages/ 에 있고, 여기는 어느 스테이지인지 모른다
import { G, FALL, clamp, dist2, topAt } from './world.js';
import { STAGES } from './stages/index.js';

const STEP_UP = .45;
export const BODY = {
  pig:    { r: .55, h: 1.35, speed: 7.6, jump: 11 },
  rabbit: { r: .42, h: 1.5,  speed: 8.2, jump: 11.8, jump2: 10.6 },
};
const THROW_RANGE = 27, THROW_SPEED = 38;

/* ───────────────────────── 플레이어 ───────────────────────── */
export class Player {
  constructor(who) {
    Object.assign(this, {
      who, x: who === 'pig' ? -1.8 : 1.8, y: 0, z: 4, vx: 0, vy: 0, vz: 0, yaw: Math.PI,
      ride: 'isA', coyote: 0, buffer: 0, jumps: 0, hold: false, slam: 0, slamT: 0, lock: 0, stun: 0,
      fly: 0, dead: 0, hp: 3, inv: 0, cd: 0, cp: 0, emoteT: 0, throwT: 0, ix: 0, iz: 0, net: null,
    });
  }
  respawn(w) {
    Object.assign(this, w.spawn(this.cp, this.who === 'pig' ? -1 : 1));
    this.vx = this.vy = this.vz = 0; this.ride = null; this.slam = 0; this.stun = 0; this.lock = 0; this.fly = 0;
    this.dead = 0; this.inv = 1.5; if (this.hp <= 0) this.hp = 3; this.jumps = 0; this.yaw = Math.PI;
  }
  checkpoint(w) {
    if (!this.ride) return;
    const c = w.checkpoint(this);
    if (c > this.cp) this.cp = c;
  }
  step(h, inp, w, g) {
    const C = BODY[this.who];
    for (const k of ['inv', 'cd', 'lock', 'stun', 'coyote', 'buffer']) this[k] = Math.max(0, this[k] - h);
    this.ix = this.iz = 0;
    if (this.dead) { this.dead -= h; if (this.dead <= 0) { this.respawn(w); g.emit({ k: 'spawn', who: this.who, x: this.x, y: this.y, z: this.z }); } return; }

    // 타고 있는 발판과 함께 움직이기
    const gr = this.ride && w.byId[this.ride];
    if (gr && gr.on && this.vy <= 0) { this.x += gr.dx; this.z += gr.dz; if (Math.abs(this.x - gr.x) < gr.hx + C.r && Math.abs(this.z - gr.z) < gr.hz + C.r) this.y = topAt(gr, this.x); }
    if (this.ride) { this.coyote = .11; this.jumps = 0; }

    // 이동
    let mx = inp.mx, mz = inp.mz; const m = Math.hypot(mx, mz);
    if (m > 1) { mx /= m; mz /= m; }
    if (this.lock > 0 || this.slam === 2) mx = mz = 0;
    this.ix = mx; this.iz = mz;
    const acc = (this.stun > 0 ? 8 : this.ride ? 95 * w.grip(this) : 55) * h, sp = C.speed * w.slow(this), tx = mx * sp, tz = mz * sp;
    const ex = tx - this.vx, ez = tz - this.vz, e = Math.hypot(ex, ez);
    if (this.fly) { this.vx += mx * 5 * h; this.vz += mz * 5 * h; }          // 대포로 나는 중: 살짝만 조종된다
    else if (e > acc) { this.vx += ex / e * acc; this.vz += ez / e * acc; } else { this.vx = tx; this.vz = tz; }
    if (m > .15 && !this.lock) {
      const want = Math.atan2(mx, mz); let d = want - this.yaw;
      d = Math.atan2(Math.sin(d), Math.cos(d)); this.yaw += d * (1 - Math.exp(-h * 22));
    }

    // 점프: 발 떨어진 직후(코요테)·착지 직전(버퍼) 입력도 받아준다
    if (inp.jumpP) this.buffer = .13;
    this.hold = inp.jump;
    if (this.buffer > 0 && !this.slam && !this.lock) {
      if (this.coyote > 0) {
        this.vy = C.jump; this.buffer = this.coyote = 0; this.jumps = 1; this.ride = null; this.cut = true;
        g.emit({ k: 'jump', who: this.who });
      } else if (C.jump2 && this.jumps < 2) {
        this.vy = Math.max(this.vy, C.jump2); this.buffer = 0; this.jumps = 2; this.cut = true;
        g.emit({ k: 'jump', who: this.who, d: 1, x: this.x, y: this.y, z: this.z });
      }
    }
    if (inp.emoteP) g.emit({ k: 'emote', who: this.who });
    if (inp.skillP && this.cd <= 0 && !this.slam && !(this.fly && this.who === 'pig')) this.skill(w, g);
    if (this.slam === 1) { this.slamT -= h; this.vx *= .96; this.vz *= .96; if (this.slamT <= 0) { this.slam = 2; this.vy = -34; } }

    const boost = this.vy > 0 && this.cut && !this.hold && !this.slam ? 2.1 : this.vy < 0 ? FALL : 1;
    if (this.slam !== 2) this.vy = Math.max(-30, this.vy - G * boost * h);

    // 가로 이동 후, 가장 얕게 겹친 방향으로 밀어내기
    this.x += this.vx * h; this.z += this.vz * h;
    for (const s of w.solids) {
      if (!this.hits(s, C)) continue;
      const t = topAt(s, this.x);
      if (t - this.y <= STEP_UP && this.vy <= 0) { this.y = t; continue; }
      const px = s.hx + C.r - Math.abs(this.x - s.x), pz = s.hz + C.r - Math.abs(this.z - s.z);
      const pb = this.y + C.h - (s.y - s.hy);       // 머리 위 발판에 살짝 닿은 경우는 세로에서 처리
      if (pb < .3 && pb < px && pb < pz) continue;
      if (px < pz) { this.x += (this.x > s.x ? 1 : -1) * (px + 1e-4); this.vx = 0; }
      else { this.z += (this.z > s.z ? 1 : -1) * (pz + 1e-4); this.vz = 0; }
    }
    // 세로 이동
    const wasAir = !this.ride, fallV = this.vy;
    this.y += this.vy * h; this.ride = null;
    for (const s of w.solids) {
      if (!this.hits(s, C)) continue;
      if (this.vy > 0) { this.y = s.y - s.hy - C.h - 1e-4; this.vy = 0; }
      else { this.y = topAt(s, this.x); this.vy = 0; this.ride = s.id; }
    }
    if (this.ride) this.fly = 0;
    if (this.ride && this.slam === 2) {
      this.slam = 0; this.lock = .16; this.cd = .15;
      g.emit({ k: 'slam', x: this.x, y: this.y, z: this.z });
    } else if (this.ride && wasAir && fallV < -5) g.emit({ k: 'land', who: this.who, x: this.x, y: this.y, z: this.z });

    w.push(this, h); this.checkpoint(w);
    const f = w.fall(this); if (this.y < f.y) this.die(1.1, g, f.milk);
  }
  /** 짝꿍과 부딪히기. 각자 자기 몸만 비킨다. 움직이는 쪽이 막히고, 가만히 선 쪽은 거의 밀리지 않는다 (낭떠러지로 떠밀지 않게) */
  bump(o, h, w) {
    if (this.dead || o.dead || this.fly || o.fly || this.y > o.y + BODY[o.who].h - .1 || o.y > this.y + BODY[this.who].h - .1) return;
    let nx = this.x - o.x, nz = this.z - o.z; const d = Math.hypot(nx, nz), R = BODY[this.who].r + BODY[o.who].r; if (d >= R) return;
    if (d < .02) { nx = this.who === 'pig' ? -1 : 1; nz = 0; } else { nx /= d; nz /= d; }
    const still = this.ride && !this.ix && !this.iz && w.grip(this) === 1, k = Math.min(8 * h, (R - d - (still ? .2 : 0)) * .5); if (k <= 0) return;
    this.x += nx * k; this.z += nz * k; const v = this.vx * nx + this.vz * nz; if (v < 0) { this.vx -= nx * v; this.vz -= nz * v; }
  }
  hits(s, C) {
    return s.on && Math.abs(this.x - s.x) < s.hx + C.r && Math.abs(this.z - s.z) < s.hz + C.r
      && this.y < topAt(s, this.x) - 1e-6 && this.y + C.h > s.y - s.hy;
  }
  skill(w, g) {
    g.emit({ k: 'skill', who: this.who });
    if (this.who === 'pig') {
      if (this.ride) this.vy = 9.5; else this.vy = Math.max(this.vy, 3);
      this.slam = 1; this.slamT = this.ride ? .24 : .13; this.ride = null; this.coyote = 0; this.cd = .3;
    } else {
      this.cd = .28;
      const a = g.aim(this), fx = Math.sin(this.yaw), fz = Math.cos(this.yaw);
      const to = a || { id: '', x: this.x + fx * 14, y: this.y + .4, z: this.z + fz * 14 };
      if (a) this.yaw = Math.atan2(a.x - this.x, a.z - this.z);
      g.emit({ k: 'carrot', x: this.x, y: this.y + 1, z: this.z, tx: to.x, ty: to.y, tz: to.z, id: to.id });
    }
  }
  /** 대포 발사: 정해진 속도로 날아간다. 착지할 때까지 스스로 방향을 크게 못 바꾼다 */
  shoot(e) {
    if (this.dead || dist2(this, e) > 3) return;
    Object.assign(this, { x: e.x, y: e.y, z: e.z, vx: e.vx, vy: e.vy, vz: e.vz, ride: null, coyote: 0, buffer: 0, jumps: 2, cut: false, slam: 0, lock: 0, stun: 0, fly: 1, yaw: Math.atan2(e.vx, e.vz) });
  }
  die(sec, g, milk) {
    if (this.dead) return;
    this.dead = sec; this.vx = this.vy = this.vz = 0; this.ride = null; this.slam = this.fly = 0;
    g.emit({ k: 'die', who: this.who, x: this.x, y: this.y, z: this.z, milk: milk ? 1 : 0 });
  }
  hurt(g, nx, nz) {
    if (this.dead || this.inv > 0) return;
    this.hp--; this.inv = 1.5; this.stun = .3; this.vx = nx * 9; this.vz = nz * 9; this.vy = 6; this.ride = null; this.cut = false; this.slam = this.fly = 0;
    g.emit({ k: 'ouch', who: this.who, x: this.x, y: this.y, z: this.z });
    if (this.hp <= 0) this.die(4, g);
  }
  // ── 원격 플레이어 ──
  pack(w) {
    const b = this.ride && w.byId[this.ride], f = v => Math.round(v * 1000) / 1000;
    return { x: f(this.x - (b ? b.x : 0)), y: f(this.y), z: f(this.z - (b ? b.z : 0)), vx: f(this.vx), vy: f(this.vy), vz: f(this.vz), yaw: f(this.yaw), r: this.ride, sl: this.slam, d: f(this.dead), hp: this.hp, cp: this.cp, iv: f(this.inv), i: [this.ix, this.iz].map(v => Math.round(v * 10) / 10) };
  }
  follow(h, w) {
    const n = this.net; if (!n) return;
    n.age += h;
    const b = n.r && w.byId[n.r], e = Math.min(n.age, .1);
    if (b) { this.x += b.dx; this.z += b.dz; }
    const tx = n.x + (b ? b.x : 0) + n.vx * e, tz = n.z + (b ? b.z : 0) + n.vz * e;
    const ty = b ? topAt(b, tx) : n.y + n.vy * e;
    const k = Math.hypot(tx - this.x, ty - this.y, tz - this.z) > 5 ? 1 : 1 - Math.exp(-h * 28);
    this.x += (tx - this.x) * k; this.y += (ty - this.y) * k; this.z += (tz - this.z) * k;
    let d = n.yaw - this.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); this.yaw += d * k;
    this.vx = n.vx; this.vy = n.vy; this.vz = n.vz; this.ride = n.r; this.slam = n.sl;
    this.dead = n.d; this.hp = n.hp; this.cp = n.cp; this.inv = n.iv; [this.ix, this.iz] = n.i || [0, 0];
  }
}

/* ───────────────────────── 게임 ───────────────────────── */
export const NO_INPUT = { mx: 0, mz: 0, jump: false, jumpP: false, skillP: false, emoteP: false };
/** 딸기를 전부 모았는지 */
export const allBerries = (s, stage = 1) => s.berries === 2 ** STAGES[stage - 1].L.BERRIES.length - 1;
export class Game {
  /** run: 몇 번째 판인지. 지난 판에서 늦게 온 메시지를 걸러낸다 */
  constructor({ stage = 1, run = 0, host = true, locals = ['pig', 'rabbit'], send = null, onEvent = null } = {}) {
    Object.assign(this, { stage, run, host, locals, send, onEvent });
    this.world = new STAGES[stage - 1].World();
    this.players = { pig: new Player('pig'), rabbit: new Player('rabbit') };
    this.shots = []; this.balls = []; this.rings = [];
  }
  emit(ev) { this.send?.({ t: 'ev', n: this.run, ev }); this.handle(ev); }
  handle(ev) {
    if (ev.k === 'carrot') {
      const d = Math.hypot(ev.tx - ev.x, ev.ty - ev.y, ev.tz - ev.z);
      this.shots.push({ ...ev, T: Math.max(.05, d / THROW_SPEED), a: 0 }); this.players.rabbit.throwT = .25;
    }
    if (ev.k === 'ball') this.balls.push({ ...ev, a: 0, T: 1.15 });
    if (ev.k === 'ring') this.rings.push({ ...ev, r: 1.5 });
    if ((ev.k === 'heal' || ev.k === 'berry') && this.locals.includes(ev.who)) { const p = this.players[ev.who]; if (!p.dead) p.hp = Math.min(3, p.hp + 1); }
    if (ev.k === 'emote') this.players[ev.who].emoteT = 1.6;
    if (ev.k === 'cannon' && this.locals.includes(ev.who)) this.players[ev.who].shoot(ev);
    this.world.effect(ev, this);
    if (ev.k === 'boss' && ev.m === 'reset') { this.balls.length = this.rings.length = 0; }
    if (ev.k === 'boss' && ev.m === 'intro') for (const w of this.locals) this.players[w].hp = 3;
    if (this.host) { if (ev.k === 'die') this.world.s.falls++; this.world.hostEvent(ev, this); }
    this.onEvent?.(ev);
  }
  aim(p) {
    let best = null, bs = 1e9; const fx = Math.sin(p.yaw), fz = Math.cos(p.yaw);
    for (const t of this.world.targets(p)) {
      const dx = t.x - p.x, dz = t.z - p.z, d = Math.hypot(dx, dz) || 1; if (d > THROW_RANGE) continue;
      const dot = (dx * fx + dz * fz) / d; if (dot < .1 && !t.any) continue;   // any: 어느 쪽을 보고 있어도 맞힐 수 있는 것
      const sc = d * (1.8 - dot) + (t.w || 0); if (sc < bs) { bs = sc; best = t; }
    }
    return best;
  }
  update(dt, inputs) {
    dt = Math.min(dt, .1);
    const n = Math.max(1, Math.ceil(dt * 100)), h = dt / n, w = this.world;
    for (let i = 0; i < n; i++) {
      if (this.host) w.hostStep(h, this); else w.guestStep(h);
      w.pose();
      for (const who of ['pig', 'rabbit']) {
        const p = this.players[who];
        p.emoteT = Math.max(0, p.emoteT - h); p.throwT = Math.max(0, p.throwT - h);
        if (this.locals.includes(who)) {
          const inp = inputs[who] || NO_INPUT;
          p.step(h, i ? { ...inp, jumpP: false, skillP: false, emoteP: false } : inp, w, this);
        } else p.follow(h, w);
      }
      const { pig, rabbit } = this.players; for (const q of this.locals) q === 'pig' ? pig.bump(rabbit, h, w) : rabbit.bump(pig, h, w);
      w.localStep(h, this); this.projectiles(h);
    }
  }
  projectiles(h) {
    const locals = this.locals.map(w => this.players[w]), Y = this.world.L.ARENA_Y;
    this.shots = this.shots.filter(s => {
      s.a += h; if (s.a < s.T) return true;
      if (this.host && s.id) this.emit({ k: 'hit', id: s.id, x: s.tx, y: s.ty, z: s.tz });
      return false;
    });
    this.balls = this.balls.filter(b => {
      b.a += h; if (b.a < b.T) return true;
      for (const p of locals) {
        const dx = p.x - b.tx, dz = p.z - b.tz, d = Math.hypot(dx, dz);
        if (d < 1.6 && p.y < Y + 1.4) p.hurt(this, d ? dx / d : 0, d ? dz / d : 1);
      }
      this.onEvent?.({ k: 'splat', x: b.tx, y: Y, z: b.tz }); return false;
    });
    this.rings = this.rings.filter(r => {
      r.r += h * 8.5;
      for (const p of locals) {
        const dx = p.x - r.x, dz = p.z - r.z, d = Math.hypot(dx, dz);
        if (Math.abs(d - r.r) < .45 && p.y < Y + .5) p.hurt(this, d ? dx / d : 0, d ? dz / d : 1);
      }
      return r.r < 15;
    });
  }
  /** 방장이 나갔을 때: 내가 받아둔 상태 그대로 세계 계산을 이어받는다 */
  promote() { this.host = true; this.world.net = null; }
  // ── 네트워크 ──
  pack() {
    const m = { t: 's', n: this.run, p: {} };
    for (const w of this.locals) m.p[w] = this.players[w].pack(this.world);
    if (this.host) m.w = this.world.s;
    return m;
  }
  receive(m) {
    if ((m.n ?? 0) !== this.run) return;
    if (m.t === 'ev') return this.handle(m.ev);
    if (m.t !== 's') return;
    for (const w in m.p) if (this.players[w] && !this.locals.includes(w)) this.players[w].net = { ...m.p[w], age: 0 };
    if (m.w && !this.host) this.world.applySnapshot(m.w);
  }
}