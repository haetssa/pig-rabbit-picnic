// 1스테이지 소풍 언덕의 규칙: 시소, 꽃 승강기, 저울과 당근 발판, 하트 문, 와플 뗏목, 두더지 대왕
import * as L from '../level.js';
import { World, clamp, dist2, other } from '../world.js';

const LAUNCH_V = 23.5;
export class World1 extends World {
  constructor() {
    super(L, {
      tilt: -1, liftOn: 0, liftT: 0, liftY: .15,
      plate: 0, leaf: 0, carrots: [0, 0, 0, 0, 0],
      gateOpen: 0, gate: 0,
      raft: { x: 0, z: L.RAFT.startZ, vx: 0, vz: 0 }, docked: 0,
      boss: { st: 'sleep', t: 0, hole: 0, hp: 3, shots: 0 },
    }, ['tilt', 'liftY', 'leaf', 'gate']);
    this.pads = { pig: -9, rabbit: -9 }; this.bumpT = 0;
    for (const i of L.ISLANDS) this.add('is' + i.id, i.x, i.top - 5, (i.z0 + i.z1) / 2, i.hx, 5, (i.z0 - i.z1) / 2);
    L.HEDGES.forEach((h, i) => this.add('h' + i, h[0], h[4] + .6, h[1], h[2], .6, h[3]));
    this.add('log', L.LOG.x, L.LOG.h / 2, L.LOG.z, L.LOG.hx, L.LOG.h / 2, L.LOG.hz);
    this.add('seesaw', L.SEESAW.x, L.SEESAW.top - .15, L.SEESAW.z, L.SEESAW.hx, .15, L.SEESAW.hz, { slope: -L.SEESAW.slope });
    this.add('lift', L.LIFT.x, -.1, L.LIFT.z, L.LIFT.hx, .25, L.LIFT.hz);
    this.add('soil', L.SPOT_X - .6, 5, -60, .6, 5.5, 11.9);
    L.LEAVES.forEach((z, i) => this.add('leaf' + i, L.LEAF_X, -4, z, 1.3, .2, 1.3));
    L.SPOTS.forEach((p, i) => this.add('c' + i, L.SPOT_X + 1.9, p.top - .4, p.z, 1.9, .4, .85, { on: false }));
    this.add('gate', 0, L.H + 4, L.GATE_Z, 9.2, 4, .5);
    this.add('raft', 0, L.RAFT.top - .3, L.RAFT.startZ, L.RAFT.h, .3, L.RAFT.h);
    L.ROCKS.forEach((r, i) => this.add('rock' + i, r[0], L.MILK_Y, r[1], r[2] * .8, 1.2, r[2] * .8));
    this.ready();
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

  step(h, g) {
    const s = this.s, { pig, rabbit } = g.players;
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

  hostEvent(ev, g) {
    const s = this.s, { pig, rabbit } = g.players;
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

  effect(ev, g) {
    if (ev.k === 'launch' && g.locals.includes('rabbit')) {
      const r = g.players.rabbit; r.vy = LAUNCH_V; r.ride = null; r.coyote = 0; r.jumps = 1; r.cut = false;
    }
    if (ev.k === 'bump') for (const w of g.locals) {
      const p = g.players[w]; if (p.ride === 'raft') { p.vx = -ev.nx * ev.f; p.vz = -ev.nz * ev.f; p.stun = .2; }
    }
  }
  push(p) {
    const b = this.s.boss;
    if (b.st === 'up' || b.st === 'dizzy') {
      const o = L.HOLES[b.hole], d = dist2(p, o);
      if (d < 2 && p.y < L.H + 3) { const k = d || 1; p.x += (p.x - o.x || .1) / k * (2 - d); p.z += (p.z - o.z) / k * (2 - d); }
    }
  }
  spawn(cp, side) { const r = this.s.raft; return L.SPAWN[cp] ? super.spawn(cp, side) : { x: r.x + side, y: L.RAFT.top + 1.2, z: r.z }; }
  checkpoint({ ride, z }) {
    if (ride === 'raft') return 5;
    return ride === 'isB' ? 1 : ride === 'isC' ? 2 : ride === 'isD' ? z < -87 ? 4 : 3 : ride === 'isE' ? 6 : 0;
  }
  fall({ z }) { const milk = z < -96 && z > -161; return { y: milk ? L.MILK_Y - .5 : z < -33 ? -2 : -7, milk }; }

  applySnapshot(n) {
    const r = this.s.raft; super.applySnapshot(n); this.s.raft = r;
    if (Math.abs(n.raft.z - r.z) + Math.abs(n.raft.x - r.x) > 5) { r.x = n.raft.x; r.z = n.raft.z; }
  }
  follow(h, k, n) {
    const s = this.s;
    n.raft.x += n.raft.vx * h; n.raft.z += n.raft.vz * h;
    s.raft.x += (n.raft.x - s.raft.x) * k; s.raft.z += (n.raft.z - s.raft.z) * k;
    s.raft.vx = n.raft.vx; s.raft.vz = n.raft.vz;
    for (let i = 0; i < 5; i++) if (s.carrots[i] > 0) s.carrots[i] = Math.max(0.001, s.carrots[i] - h);
  }
}
