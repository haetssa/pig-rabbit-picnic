// 게임 규칙과 물리. 화면(THREE)과 무관해서 Node에서도 그대로 돌려 테스트할 수 있다.
//  - 각자 자기 캐릭터는 자기 컴퓨터가 계산한다  → 입력 지연 0
//  - 시소·뗏목·보스 같은 공용 세계는 방장(host)이 계산해서 보내준다
import * as L from './level.js';

const G = 32, STEP_UP = .45;
export const BODY = {
  pig:    { r: .55, h: 1.35, speed: 7.6, jump: 11 },
  rabbit: { r: .42, h: 1.5,  speed: 8.2, jump: 11.8, jump2: 10.6 },
};
const LAUNCH_V = 23.5, THROW_RANGE = 27, THROW_SPEED = 38;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const dist2 = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const other = who => who === 'pig' ? 'rabbit' : 'pig';
const topAt = (s, x) => s.y + s.hy + (s.slope ? s.slope * clamp(x - s.x, -s.hx, s.hx) : 0);

/* ───────────────────────── 세계 ───────────────────────── */
export class World {
  constructor() {
    this.s = {
      t: 0, falls: 0, berries: 0,
      tilt: -1, liftOn: 0, liftT: 0, liftY: .15,
      plate: 0, leaf: 0, carrots: [0, 0, 0, 0, 0],
      gateOpen: 0, gate: 0,
      raft: { x: 0, z: L.RAFT.startZ, vx: 0, vz: 0 }, docked: 0,
      boss: { st: 'sleep', t: 0, hole: 0, hp: 3, shots: 0 },
      heals: [0, 0, 0], win: 0,
    };
    this.pads = { pig: -9, rabbit: -9 }; this.bumpT = 0; this.net = null;
    this.solids = []; this.byId = {};
    const add = (id, x, y, z, hx, hy, hz, extra) => {
      const s = { id, x, y, z, hx, hy, hz, dx: 0, dy: 0, dz: 0, on: true, ...extra };
      this.solids.push(s); this.byId[id] = s; return s;
    };
    for (const i of L.ISLANDS) add('is' + i.id, i.x, i.top - 5, (i.z0 + i.z1) / 2, i.hx, 5, (i.z0 - i.z1) / 2);
    L.HEDGES.forEach((h, i) => add('h' + i, h[0], h[4] + .6, h[1], h[2], .6, h[3]));
    add('log', L.LOG.x, L.LOG.h / 2, L.LOG.z, L.LOG.hx, L.LOG.h / 2, L.LOG.hz);
    add('seesaw', L.SEESAW.x, L.SEESAW.top - .15, L.SEESAW.z, L.SEESAW.hx, .15, L.SEESAW.hz, { slope: -L.SEESAW.slope });
    add('lift', L.LIFT.x, -.1, L.LIFT.z, L.LIFT.hx, .25, L.LIFT.hz);
    add('soil', L.SPOT_X - .6, 5, -60, .6, 5.5, 11.9);
    L.LEAVES.forEach((z, i) => add('leaf' + i, L.LEAF_X, -4, z, 1.3, .2, 1.3));
    L.SPOTS.forEach((p, i) => add('c' + i, L.SPOT_X + 1.9, p.top - .4, p.z, 1.9, .4, .85, { on: false }));
    add('gate', 0, L.H + 4, L.GATE_Z, 9.2, 4, .5);
    add('raft', 0, L.RAFT.top - .3, L.RAFT.startZ, L.RAFT.h, .3, L.RAFT.h);
    L.ROCKS.forEach((r, i) => add('rock' + i, r[0], L.MILK_Y, r[1], r[2] * .8, 1.2, r[2] * .8));
    this.pose(); for (const s of this.solids) s.dx = s.dy = s.dz = 0;
  }

  move(id, x, y, z) {
    const s = this.byId[id];
    s.dx = x - s.x; s.dy = y - s.y; s.dz = z - s.z; s.x = x; s.y = y; s.z = z;
  }
  pose() {                                          // 상태값 → 충돌 상자 위치
    const s = this.s;
    this.byId.seesaw.slope = -s.tilt * L.SEESAW.slope; // tilt +1 = 오른쪽(+x)이 내려감
    this.move('lift', L.LIFT.x, s.liftY - .25, L.LIFT.z);
    L.LEAVES.forEach((z, i) => this.move('leaf' + i, L.LEAF_X, -4 + s.leaf * (L.H + 3.8), z));
    s.carrots.forEach((c, i) => { this.byId['c' + i].on = c > 0; });
    this.move('gate', 0, L.H + 4 - s.gate * 8.4, L.GATE_Z);
    this.move('raft', s.raft.x, L.RAFT.top - .3, s.raft.z);
  }

  /** 방장만 호출: 공용 세계를 h초 진행 */
  hostStep(h, g) {
    const s = this.s, { pig, rabbit } = g.players;
    if (!s.win) s.t += h;
    // 시소: 무거운 쪽으로 기운다
    let w = 0;
    for (const p of [pig, rabbit]) if (p.ride === 'seesaw') w += (p.x - L.SEESAW.x) * (p === pig ? 3 : 1);
    if (Math.abs(w) > .3) s.tilt += clamp(Math.sign(w) * 1 - s.tilt, -h * 5, h * 5);
    // 꽃 승강기: 아래 2초 → 상승 2초 → 위 2초 → 하강 2초
    if (s.liftOn) {
      s.liftT = (s.liftT + h) % 8;
      const c = s.liftT, k = c < 2 ? 0 : c < 4 ? (c - 2) / 2 : c < 6 ? 1 : 1 - (c - 6) / 2;
      s.liftY = .15 + (L.H - .15) * (k * k * (3 - 2 * k));
    }
    // 저울 → 잎사귀
    s.plate = 0;
    L.PLATES.forEach((q, i) => { if (!pig.dead && pig.ride && dist2(pig, q) < 1.6 && pig.y > 6) s.plate = i + 1; });
    s.leaf = clamp(s.leaf + (s.plate ? h * 1.6 : -h * .9), 0, 1);
    for (let i = 0; i < 5; i++) if (s.carrots[i] > 0) s.carrots[i] = Math.max(0, s.carrots[i] - h);
    if (s.gateOpen) s.gate = Math.min(1, s.gate + h * .6);
    // 딸기
    for (let i = 0; i < L.BERRIES.length; i++) {
      if (s.berries >> i & 1) continue;
      const b = L.BERRIES[i];
      for (const p of [pig, rabbit])
        if (!p.dead && Math.hypot(p.x - b[0], p.z - b[2]) < 1.35 && Math.abs(p.y + .7 - b[1]) < 1.6) {
          s.berries |= 1 << i; g.emit({ k: 'berry', i, who: p.who }); break;
        }
    }
    // 보스전 회복 딸기
    const fight = s.boss.st !== 'sleep' && s.boss.st !== 'dead';
    for (let i = 0; i < L.HEALS.length; i++) {
      if (s.heals[i] > 0) { s.heals[i] = Math.max(0, s.heals[i] - h); continue; }
      const b = L.HEALS[i];
      if (fight) for (const p of [pig, rabbit]) if (!p.dead && p.hp < 3 && Math.hypot(p.x - b[0], p.z - b[2]) < 1.4 && p.y < b[1] + 1) { s.heals[i] = L.HEAL_WAIT; g.emit({ k: 'heal', i, who: p.who }); break; }
    }
    this.raftStep(h, g); this.bossStep(h, g);
  }

  raftStep(h, g) {
    const s = this.s, r = s.raft, { pig, rabbit } = g.players, R = L.RAFT;
    this.bumpT -= h;
    if (s.docked) return;
    if (r.z < R.autoZ) {                            // 도착 직전엔 자동으로 정박
      r.vx = -r.x * 1.5; r.vz = -clamp((r.z - R.dockZ) * 1.2, .8, 6);
      r.x += r.vx * h; r.z += r.vz * h;
      if (r.z <= R.dockZ) { r.z = R.dockZ; r.vx = r.vz = 0; s.docked = 1; g.emit({ k: 'dock' }); }
      return;
    }
    const both = pig.ride === 'raft' && rabbit.ride === 'raft';
    const drag = both ? 1.3 : 3;
    if (both) {
      r.vx += (pig.x + rabbit.x - 2 * r.x) * 1.9 * h;
      r.vz += (pig.z + rabbit.z - 2 * r.z) * 1.9 * h;
    }
    r.vx -= r.vx * drag * h; r.vz -= r.vz * drag * h;
    r.x += r.vx * h; r.z += r.vz * h;
    if (Math.abs(r.x) > R.maxX) { r.x = Math.sign(r.x) * R.maxX; r.vx *= -.4; }
    if (r.z > R.startZ) { r.z = R.startZ; r.vz = Math.min(0, r.vz); }
    const obs = [...L.ROCKS, ...L.DUCKS.map(d => [L.duckX(d, s.t), d.z, d.r])];
    for (const [ox, oz, or] of obs) {
      const cx = clamp(ox, r.x - R.h, r.x + R.h), cz = clamp(oz, r.z - R.h, r.z + R.h);
      let nx = cx - ox, nz = cz - oz, d = Math.hypot(nx, nz);
      if (d >= or) continue;
      if (d < 1e-3) { nx = r.x - ox; nz = r.z - oz; d = Math.hypot(nx, nz) || 1; nx /= d; nz /= d; d = 0; }
      else { nx /= d; nz /= d; }
      r.x += nx * (or - d); r.z += nz * (or - d);
      const vn = r.vx * nx + r.vz * nz;
      if (vn < 0) {
        r.vx -= 1.7 * vn * nx; r.vz -= 1.7 * vn * nz;
        if (vn < -1.2 && this.bumpT <= 0) {
          this.bumpT = .5; g.emit({ k: 'bump', nx, nz, f: Math.min(6.5, 3 - vn), x: cx, z: cz });
        }
      }
    }
  }

  bossStep(h, g) {
    const s = this.s, b = s.boss, { pig, rabbit } = g.players;
    b.t += h;
    const go = st => { b.st = st; b.t = 0; b.shots = 0; };
    const rage = 3 - b.hp;                          // 0,1,2 맞을수록 빨라진다
    if (b.st === 'sleep') {
      if (pig.z < -168 && rabbit.z < -168) { go('under'); g.emit({ k: 'boss', m: 'intro' }); }
      return;
    }
    if (b.st === 'dead') {
      if (!s.win && b.t > 2 && dist2(pig, L.ARENA) < 3.4 && dist2(rabbit, L.ARENA) < 3.4 && !pig.dead && !rabbit.dead) {
        s.win = 1; g.emit({ k: 'win' });
      }
      return;
    }
    if (pig.hp <= 0 && rabbit.hp <= 0 && pig.dead && rabbit.dead) {
      b.hp = 3; go('sleep'); g.emit({ k: 'boss', m: 'reset' }); return;
    }
    const hole = L.HOLES[b.hole];
    if (b.st === 'under' && b.t > 1.7 - rage * .25) {
      b.hole = (b.hole + 1 + Math.floor(Math.random() * 4)) % 5; go('up');
      const n = L.HOLES[b.hole];
      g.emit({ k: 'boss', m: 'up', x: n.x, z: n.z });
      if (rage) g.emit({ k: 'ring', x: n.x, z: n.z });
    } else if (b.st === 'up') {
      if (b.shots < 2 + rage && b.t > 1.1 + b.shots * (1.3 - rage * .25)) {
        let p = b.shots % 2 ? rabbit : pig; if (p.dead) p = g.players[other(p.who)];
        b.shots++;
        g.emit({ k: 'ball', x: hole.x, z: hole.z, tx: p.x + p.vx * .35, tz: p.z + p.vz * .35 });
      }
      if (b.t > 6.5) go('under');
    } else if (b.st === 'dizzy' && b.t > 6.5) go('under');
    else if (b.st === 'hurt' && b.t > 1.4) {
      go(b.hp <= 0 ? 'dead' : 'under');
      if (b.hp <= 0) g.emit({ k: 'boss', m: 'dead', x: hole.x, z: hole.z });
    }
  }

  /** 방장만 호출: 플레이어 행동의 결과 판정 */
  hostEvent(ev, g) {
    const s = this.s, { pig, rabbit } = g.players;
    if (ev.k === 'die') s.falls++;
    if (ev.k === 'slam') {
      const dx = ev.x - L.SEESAW.x;
      if (Math.abs(ev.z - L.SEESAW.z) < 1.8 && Math.abs(dx) < 4.6 && Math.abs(dx) > .8 && ev.y < 3) {
        s.tilt = Math.sign(dx);
        const rx = rabbit.x - L.SEESAW.x;
        if (rabbit.ride === 'seesaw' && rx * dx < 0 && Math.abs(rx) > .8) g.emit({ k: 'launch' });
      }
      const b = s.boss, hole = L.HOLES[b.hole];
      if ((b.st === 'dizzy' || b.st === 'up') && dist2(ev, hole) < 4.6) {
        if (b.st === 'dizzy') { b.hp--; b.st = 'hurt'; b.t = 0; g.emit({ k: 'boss', m: 'hurt', x: hole.x, z: hole.z }); }
        else g.emit({ k: 'boss', m: 'clang', x: hole.x, z: hole.z });
      }
    }
    if (ev.k === 'skill' && !s.gateOpen) {
      const p = g.players[ev.who];
      if (dist2(p, L.PADS[ev.who]) < 1.8 && p.y > 6) {
        this.pads[ev.who] = s.t;
        const gap = Math.abs(this.pads.pig - this.pads.rabbit);
        if (gap < .7) { s.gateOpen = 1; g.emit({ k: 'gate' }); }
        else g.emit({ k: 'pad', who: ev.who });
      }
    }
    if (ev.k === 'hit') {
      if (ev.id === 'bell' && !s.liftOn) { s.liftOn = 1; s.liftT = 0; g.emit({ k: 'bell' }); }
      if (ev.id[0] === 'c') s.carrots[+ev.id[1]] = L.CARROT_LIFE;
      if (ev.id === 'boss' && s.boss.st === 'up') {
        s.boss.st = 'dizzy'; s.boss.t = 0;
        const h = L.HOLES[s.boss.hole]; g.emit({ k: 'boss', m: 'dizzy', x: h.x, z: h.z });
      }
    }
  }

  /** 토끼가 지금 맞힐 수 있는 과녁 */
  targets(p) {
    const s = this.s, out = [];
    if (!s.liftOn && p.y > 5.5) out.push({ id: 'bell', ...L.BELL });
    // 과녁은 건너편을 보고 있어서, 과녁보다 앞서 나가야 맞힐 수 있다
    L.SPOTS.forEach((q, i) => { if (p.z < q.z - .6 && s.carrots[i] < 4) out.push({ id: 'c' + i, x: L.SPOT_X, y: q.top - .3, z: q.z, w: s.carrots[i] > 0 ? 12 : 0 }); });
    if (s.boss.st === 'up') { const h = L.HOLES[s.boss.hole]; out.push({ id: 'boss', x: h.x, y: L.H + 2.9, z: h.z }); }
    return out;
  }

  /** 손님: 방장이 보낸 상태를 부드럽게 따라간다 */
  applySnapshot(n) {
    const s = this.s;
    this.net = n;
    for (const k of ['falls', 'berries', 'liftOn', 'plate', 'gateOpen', 'docked', 'win']) s[k] = n[k];
    s.carrots = n.carrots; s.boss = n.boss; s.heals = n.heals; s.liftT = n.liftT;
    if (Math.abs(n.t - s.t) > .5) s.t = n.t;
    if (Math.abs(n.raft.z - s.raft.z) + Math.abs(n.raft.x - s.raft.x) > 5) { s.raft.x = n.raft.x; s.raft.z = n.raft.z; }
  }
  guestStep(h) {
    const s = this.s, n = this.net; if (!n) return;
    const k = 1 - Math.exp(-h * 22);
    if (!s.win) { s.t += h; n.t += h; } s.t += (n.t - s.t) * k * .2;
    n.raft.x += n.raft.vx * h; n.raft.z += n.raft.vz * h;
    for (const f of ['tilt', 'liftY', 'leaf', 'gate']) s[f] += (n[f] - s[f]) * k;
    s.raft.x += (n.raft.x - s.raft.x) * k; s.raft.z += (n.raft.z - s.raft.z) * k;
    s.raft.vx = n.raft.vx; s.raft.vz = n.raft.vz;
    for (let i = 0; i < 5; i++) if (s.carrots[i] > 0) s.carrots[i] = Math.max(0.001, s.carrots[i] - h);
  }
}

/* ───────────────────────── 플레이어 ───────────────────────── */
const SPAWN = [[4, 0], [-14, 0], [-35.5, L.H], [-75, L.H], [-89.5, L.H], null, [-164, L.H]];
export class Player {
  constructor(who) {
    Object.assign(this, {
      who, x: who === 'pig' ? -1.8 : 1.8, y: 0, z: 4, vx: 0, vy: 0, vz: 0, yaw: Math.PI,
      ride: 'isA', coyote: 0, buffer: 0, jumps: 0, hold: false, slam: 0, slamT: 0, lock: 0, stun: 0,
      dead: 0, hp: 3, inv: 0, cd: 0, cp: 0, emoteT: 0, throwT: 0, net: null,
    });
  }
  respawn(w) {
    const side = this.who === 'pig' ? -1 : 1, c = SPAWN[this.cp];
    if (c) { this.x = side * 1.8; this.y = c[1] + 1.2; this.z = c[0]; }
    else { this.x = w.s.raft.x + side; this.y = L.RAFT.top + 1.2; this.z = w.s.raft.z; }
    this.vx = this.vy = this.vz = 0; this.ride = null; this.slam = 0; this.stun = 0; this.lock = 0;
    this.dead = 0; this.inv = 1.5; if (this.hp <= 0) this.hp = 3; this.jumps = 0; this.yaw = Math.PI;
  }
  checkpoint(w) {
    if (!this.ride) return;
    let c = 0;
    if (this.ride === 'raft') c = 5;
    else if (this.ride === 'isB') c = 1; else if (this.ride === 'isC') c = 2;
    else if (this.ride === 'isD') c = this.z < -87 ? 4 : 3; else if (this.ride === 'isE') c = 6;
    if (c > this.cp) this.cp = c;
  }
  step(h, inp, w, g) {
    const C = BODY[this.who];
    for (const k of ['inv', 'cd', 'lock', 'stun', 'coyote', 'buffer']) this[k] = Math.max(0, this[k] - h);
    if (this.dead) { this.dead -= h; if (this.dead <= 0) { this.respawn(w); g.emit({ k: 'spawn', who: this.who, x: this.x, y: this.y, z: this.z }); } return; }

    // 타고 있는 발판과 함께 움직이기
    const gr = this.ride && w.byId[this.ride];
    if (gr && gr.on && this.vy <= 0) { this.x += gr.dx; this.z += gr.dz; if (Math.abs(this.x - gr.x) < gr.hx + C.r && Math.abs(this.z - gr.z) < gr.hz + C.r) this.y = topAt(gr, this.x); }
    if (this.ride) { this.coyote = .11; this.jumps = 0; }

    // 이동
    let mx = inp.mx, mz = inp.mz; const m = Math.hypot(mx, mz);
    if (m > 1) { mx /= m; mz /= m; }
    if (this.lock > 0 || this.slam === 2) mx = mz = 0;
    const acc = (this.stun > 0 ? 8 : this.ride ? 95 : 55) * h, tx = mx * C.speed, tz = mz * C.speed;
    const ex = tx - this.vx, ez = tz - this.vz, e = Math.hypot(ex, ez);
    if (e > acc) { this.vx += ex / e * acc; this.vz += ez / e * acc; } else { this.vx = tx; this.vz = tz; }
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
    if (inp.skillP && this.cd <= 0 && !this.slam) this.skill(w, g);
    if (this.slam === 1) { this.slamT -= h; this.vx *= .96; this.vz *= .96; if (this.slamT <= 0) { this.slam = 2; this.vy = -34; } }

    const boost = this.vy > 0 && this.cut && !this.hold && !this.slam ? 2.1 : this.vy < 0 ? 1.15 : 1;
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
    if (this.ride && this.slam === 2) {
      this.slam = 0; this.lock = .16; this.cd = .15;
      g.emit({ k: 'slam', x: this.x, y: this.y, z: this.z });
    } else if (this.ride && wasAir && fallV < -5) g.emit({ k: 'land', who: this.who, x: this.x, y: this.y, z: this.z });

    // 보스 몸통에 밀려나기
    const b = w.s.boss;
    if (b.st === 'up' || b.st === 'dizzy') {
      const o = L.HOLES[b.hole], d = dist2(this, o);
      if (d < 2 && this.y < L.H + 3) { const k = d || 1; this.x += (this.x - o.x || .1) / k * (2 - d); this.z += (this.z - o.z) / k * (2 - d); }
    }
    this.checkpoint(w);
    const river = this.z < -96 && this.z > -161;
    if (this.y < (river ? L.MILK_Y - .5 : this.z < -33 ? -2 : -7)) this.die(1.1, g, river);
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
  die(sec, g, milk) {
    if (this.dead) return;
    this.dead = sec; this.vx = this.vy = this.vz = 0; this.ride = null; this.slam = 0;
    g.emit({ k: 'die', who: this.who, x: this.x, y: this.y, z: this.z, milk: milk ? 1 : 0 });
  }
  hurt(g, nx, nz) {
    if (this.dead || this.inv > 0) return;
    this.hp--; this.inv = 1.5; this.stun = .3; this.vx = nx * 9; this.vz = nz * 9; this.vy = 6; this.ride = null; this.cut = false; this.slam = 0;
    g.emit({ k: 'ouch', who: this.who, x: this.x, y: this.y, z: this.z });
    if (this.hp <= 0) this.die(4, g);
  }
  // ── 원격 플레이어 ──
  pack(w) {
    const b = this.ride && w.byId[this.ride], f = v => Math.round(v * 1000) / 1000;
    return { x: f(this.x - (b ? b.x : 0)), y: f(this.y), z: f(this.z - (b ? b.z : 0)), vx: f(this.vx), vy: f(this.vy), vz: f(this.vz), yaw: f(this.yaw), r: this.ride, sl: this.slam, d: f(this.dead), hp: this.hp, cp: this.cp, iv: f(this.inv) };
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
    this.dead = n.d; this.hp = n.hp; this.cp = n.cp; this.inv = n.iv;
  }
}

/* ───────────────────────── 게임 ───────────────────────── */
export const NO_INPUT = { mx: 0, mz: 0, jump: false, jumpP: false, skillP: false, emoteP: false };
/** 딸기를 전부 모았는지 */
export const allBerries = s => s.berries === 2 ** L.BERRIES.length - 1;
export class Game {
  constructor({ host = true, locals = ['pig', 'rabbit'], send = null, onEvent = null } = {}) {
    Object.assign(this, { host, locals, send, onEvent });
    this.world = new World();
    this.players = { pig: new Player('pig'), rabbit: new Player('rabbit') };
    this.shots = []; this.balls = []; this.rings = [];
  }
  emit(ev) { this.send?.({ t: 'ev', ev }); this.handle(ev); }
  handle(ev) {
    if (ev.k === 'carrot') {
      const d = Math.hypot(ev.tx - ev.x, ev.ty - ev.y, ev.tz - ev.z);
      this.shots.push({ ...ev, T: Math.max(.05, d / THROW_SPEED), a: 0 }); this.players.rabbit.throwT = .25;
    }
    if (ev.k === 'ball') this.balls.push({ ...ev, a: 0, T: 1.15 });
    if (ev.k === 'ring') this.rings.push({ ...ev, r: 1.5 });
    if ((ev.k === 'heal' || ev.k === 'berry') && this.locals.includes(ev.who)) { const p = this.players[ev.who]; if (!p.dead) p.hp = Math.min(3, p.hp + 1); }
    if (ev.k === 'emote') this.players[ev.who].emoteT = 1.6;
    if (ev.k === 'launch' && this.locals.includes('rabbit')) {
      const r = this.players.rabbit; r.vy = LAUNCH_V; r.ride = null; r.coyote = 0; r.jumps = 1; r.cut = false;
    }
    if (ev.k === 'bump') for (const w of this.locals) {
      const p = this.players[w]; if (p.ride === 'raft') { p.vx = -ev.nx * ev.f; p.vz = -ev.nz * ev.f; p.stun = .2; }
    }
    if (ev.k === 'boss' && ev.m === 'reset') { this.balls.length = this.rings.length = 0; }
    if (ev.k === 'boss' && ev.m === 'intro') for (const w of this.locals) this.players[w].hp = 3;
    if (this.host) this.world.hostEvent(ev, this);
    this.onEvent?.(ev);
  }
  aim(p) {
    let best = null, bs = 1e9; const fx = Math.sin(p.yaw), fz = Math.cos(p.yaw);
    for (const t of this.world.targets(p)) {
      const dx = t.x - p.x, dz = t.z - p.z, d = Math.hypot(dx, dz) || 1; if (d > THROW_RANGE) continue;
      const dot = (dx * fx + dz * fz) / d; if (dot < .1) continue;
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
      this.projectiles(h);
    }
  }
  projectiles(h) {
    const locals = this.locals.map(w => this.players[w]);
    this.shots = this.shots.filter(s => {
      s.a += h; if (s.a < s.T) return true;
      if (this.host && s.id) this.emit({ k: 'hit', id: s.id, x: s.tx, y: s.ty, z: s.tz });
      return false;
    });
    this.balls = this.balls.filter(b => {
      b.a += h; if (b.a < b.T) return true;
      for (const p of locals) {
        const dx = p.x - b.tx, dz = p.z - b.tz, d = Math.hypot(dx, dz);
        if (d < 1.6 && p.y < L.H + 1.4) p.hurt(this, d ? dx / d : 0, d ? dz / d : 1);
      }
      this.onEvent?.({ k: 'splat', x: b.tx, y: L.H, z: b.tz }); return false;
    });
    this.rings = this.rings.filter(r => {
      r.r += h * 8.5;
      for (const p of locals) {
        const dx = p.x - r.x, dz = p.z - r.z, d = Math.hypot(dx, dz);
        if (Math.abs(d - r.r) < .45 && p.y < L.H + .5) p.hurt(this, d ? dx / d : 0, d ? dz / d : 1);
      }
      return r.r < 15;
    });
  }
  /** 방장이 나갔을 때: 내가 받아둔 상태 그대로 세계 계산을 이어받는다 */
  promote() { this.host = true; this.world.net = null; }
  // ── 네트워크 ──
  pack() {
    const m = { t: 's', p: {} };
    for (const w of this.locals) m.p[w] = this.players[w].pack(this.world);
    if (this.host) m.w = this.world.s;
    return m;
  }
  receive(m) {
    if (m.t === 'ev') return this.handle(m.ev);
    if (m.t !== 's') return;
    for (const w in m.p) if (this.players[w] && !this.locals.includes(w)) this.players[w].net = { ...m.p[w], age: 0 };
    if (m.w && !this.host) this.world.applySnapshot(m.w);
  }
}
