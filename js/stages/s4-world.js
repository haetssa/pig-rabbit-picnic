// 4스테이지 해변의 규칙: 두 물길의 수문, 파도 피하기, 물높이 맞추기, 소라게
import * as L from './s4-level.js';
import { World, clamp, dist2, other } from '../world.js';

const TIRED = 5, FLIP = 6.5, FLOOD = 2.6, LOCK = .7, AIM = 1.2;   // 소라게: 지친 시간 / 뒤집힌 시간 / 밀물 예고 / 방향이 정해지는 때 / 구르기 예고
export class World4 extends World {
  constructor() {
    super(L, {
      tl: 0, tr: 0, wl: 0, wr: 0,                    // 돼지 길(왼쪽)·토끼 길(오른쪽)의 수문과 실제 물높이
      up: 0, calm: 0,                                // 세워진 모래벽·파라솔, 파도가 멎었는지
      pt: 0, rt: 0, tap: 0, hold: 0, gateOpen: 0, gate: 0,
      boss: { st: 'sleep', t: 0, hp: 3, x: 0, z: -177, a: 0, shots: 0, hits: 0, who: 'pig' },
    }, ['wl', 'wr', 'pt', 'rt', 'gate']);
    this.born = [-9, -9, -9, -9];
    for (const i of L.ISLANDS) this.add('is' + i.id, i.x, i.top - 5, (i.z0 + i.z1) / 2, i.hx, 5, (i.z0 - i.z1) / 2);
    L.HEDGES.forEach((h, i) => this.add('h' + i, h[0], h[4] + .6, h[1], h[2], .6, h[3]));
    const [n0, n1] = L.NET; this.add('net', 0, -2, (n0 + n1) / 2, .35, 8, (n0 - n1) / 2);
    for (const x of [-9.8, 9.8]) this.add('net' + x, x, -2, (n1 - 16) / 2, .35, 8, (-16 - n1) / 2);
    for (const [n, x] of [['l', -L.LANE], ['r', L.LANE]]) {
      this.add('bar' + n, x, L.BAR.y - 2, (L.BAR.z0 + L.BAR.z1) / 2, 4.4, 2, (L.BAR.z0 - L.BAR.z1) / 2);
      L.FLOATS.forEach((f, i) => this.add('f' + n + i, x, 0, f.z, L.FLOAT_HX, .3, f.hz));
    }
    L.HIDE.forEach((q, i) => this.add('w' + i, q.x, L.WET + .8, q.z, 2.6, .8, .45));
    this.add('gate', 0, 4, L.GATE_Z, 9.6, 4, .5);
    L.ROCKS.forEach(([x, z], i) => this.add('r' + i, x, L.ROCK.h / 2, z, L.ROCK.r, L.ROCK.h / 2, L.ROCK.r));
    this.ready();
  }
  pose() {
    const s = this.s;
    for (const [n, x, k] of [['l', -L.LANE, s.wl], ['r', L.LANE, s.wr]]) L.FLOATS.forEach((f, i) => this.move('f' + n + i, x, L.waterY(k) + .1, f.z));
    L.HIDE.forEach((q, i) => { this.byId['w' + i].on = !!(s.up >> i & 1); });
    this.move('gate', 0, 4 - s.gate * 8.4, L.GATE_Z);
  }
  checkpoint({ who, ride }) { return ride === (who === 'pig' ? 'isP' : 'isR') ? 1 : ride === 'isB' ? 2 : ride === 'isC' ? 3 : ride === 'isD' ? 4 : 0; }
  spawn(cp, side) { const [z, y, x = 1.8] = L.SPAWN[cp]; return { x: side * x, y: y + 1.2, z }; }
  fall(p) {
    const lane = p.z < -15 && p.z > -54.5; return { y: lane ? L.waterY(p.x < 0 ? this.s.wl : this.s.wr) - .6 : -7, milk: false };
  }
  slow(p) { return p.z < -66.5 && p.z > -133.5 && p.y < 3 ? L.WAVE.slow : 1; }
  wave() { return this.s.calm ? null : L.waveZ(this.s.t); }
  /** 세워진 모래벽·파라솔 뒤에 숨었는지 */
  safe(p) { return L.HIDE.some((q, i) => this.s.up >> i & 1 && Math.abs(p.x - q.x) < 2.7 && p.z > q.z - .2 && p.z < q.z + 4); }

  step(h, g) {
    const s = this.s, both = [g.players.pig, g.players.rabbit], flow = (v, to) => v + clamp(to - v, -h * L.FLOW, h * L.FLOW);
    s.wl = flow(s.wl, s.tl); s.wr = flow(s.wr, s.tr);
    // 파도가 지나가면 모래벽은 무너지고 파라솔은 접힌다
    if (!s.calm && both.some(p => p.cp >= 3)) { s.calm = 1; g.emit({ k: 'calm' }); }
    const z = this.wave();
    if (z !== null) L.HIDE.forEach((q, i) => { const hit = s.t - (z - q.z) / L.WAVE.v; if (s.up >> i & 1 && z > q.z + 9 && this.born[i] < hit) { s.up &= ~(1 << i); g.emit({ k: 'crumble', i, x: q.x, y: L.WET, z: q.z }); } });
    // 유리관
    if (!s.gateOpen) {
      s.pt = Math.max(0, s.pt - h * L.TUBE.leakP); s.rt = clamp(s.rt + h * (s.tap ? L.TUBE.fill : -L.TUBE.leakR), 0, 1);
      if (s.rt >= 1) { s.rt = .3; s.tap = 0; g.emit({ k: 'spill', x: 7.6, y: 5, z: L.GATE_Z + 1 }); }
      const ok = v => v >= L.MARK[0] && v <= L.MARK[1]; s.hold = ok(s.pt) && ok(s.rt) ? s.hold + h : 0;
      if (s.hold > L.TUBE.hold) { s.gateOpen = 1; g.emit({ k: 'gate' }); }
    } else s.gate = Math.min(1, s.gate + h * .6);
    this.bossStep(h, g);
  }

  bossStep(h, g) {
    const s = this.s, b = s.boss, { pig, rabbit } = g.players, rage = 3 - b.hp;
    b.t += h;
    const go = st => { b.st = st; b.t = 0; b.shots = 0; };
    if (b.st === 'sleep') {
      if (pig.cp === 4 && rabbit.cp === 4 && pig.z < -161 && rabbit.z < -161 && !pig.dead && !rabbit.dead) { go('walk'); g.emit({ k: 'boss', m: 'intro' }); }
      return;
    }
    if (b.st === 'dead') {
      if (!s.win && b.t > 2 && !pig.dead && !rabbit.dead && dist2(pig, L.ARENA) < 3.4 && dist2(rabbit, L.ARENA) < 3.4) { s.win = 1; g.emit({ k: 'win' }); }
      return;
    }
    if (pig.hp <= 0 && rabbit.hp <= 0 && pig.dead && rabbit.dead) { Object.assign(b, { hp: 3, x: 0, z: -177, a: 0, hits: 0 }); go('sleep'); g.emit({ k: 'boss', m: 'reset' }); return; }
    if (g.players[b.who].dead) b.who = other(b.who);
    const p = g.players[b.who], face = Math.atan2(p.x - b.x, p.z - b.z);
    if (b.st === 'walk') {                           // 옆걸음으로 다가오며 거품을 쏜다
      b.a = face; const d = dist2(p, b), v = h * (2 + rage * .4), sd = Math.sin(b.t * 2) * .7;
      if (d > 4) { b.x = clamp(b.x + (Math.sin(face) + Math.cos(face) * sd) * v, -11, 11); b.z = clamp(b.z + (Math.cos(face) - Math.sin(face) * sd) * v, -183, -159.5); }
      for (const [x, z] of L.ROCKS) { const k = Math.hypot(b.x - x, b.z - z), m = L.ROCK.r + 1.9; if (k < m && k) { b.x += (b.x - x) / k * (m - k); b.z += (b.z - z) / k * (m - k); } }
      if (b.shots < 1 + rage && b.t > .8 + b.shots * .8) { let q = b.shots % 2 ? g.players[other(b.who)] : p; if (q.dead) q = p; b.shots++; g.emit({ k: 'ball', x: b.x, z: b.z, h: 2.4, tx: q.x + q.vx * .35, tz: q.z + q.vz * .35 }); }
      if (b.t > 3.6) { go('aim'); g.emit({ k: 'boss', m: 'aim' }); }
    } else if (b.st === 'aim') {
      if (b.t < LOCK) b.a = face; if (b.t > AIM) { go('roll'); g.emit({ k: 'roll' }); }
    } else if (b.st === 'roll') {                    // 똑바로 굴러가다 바위나 울타리에 부딪히면 지친다
      const v = h * (14 + rage * 2), dx = Math.sin(b.a), dz = Math.cos(b.a); b.x += dx * v; b.z += dz * v;
      const rock = L.ROCKS.some(([x, z]) => Math.hypot(b.x - x, b.z - z) < L.ROCK.r + 1.6 && (x - b.x) * dx + (z - b.z) * dz > 0);
      if (rock || Math.abs(b.x) > 11.3 || b.z > -158.8 || b.z < -183.3) { b.x = clamp(b.x, -11.3, 11.3); b.z = clamp(b.z, -183.3, -158.8); go('tired'); b.who = other(b.who); g.emit({ k: 'thud', x: b.x, y: 1, z: b.z }); }
    } else if (b.st === 'tired' && b.t > TIRED) go('walk');
    else if (b.st === 'flip' && b.t > FLIP) go('walk');
    else if (b.st === 'hurt' && b.t > 1.4) {
      if (b.hp <= 0) { go('dead'); g.emit({ k: 'boss', m: 'dead', x: b.x, z: b.z }); } else { go('tide'); g.emit({ k: 'tide' }); }
    } else if (b.st === 'tide' && b.t > FLOOD + 1.2) go('walk');
  }
  /** 소라게가 부른 밀물이 바위 아래를 덮고 있는지 */
  get flood() { const b = this.s.boss; return b.st === 'tide' && b.t > FLOOD && b.t < FLOOD + .7; }

  hostEvent(ev, g) {
    const s = this.s, b = s.boss;
    if (ev.k === 'slam') {
      if (Math.abs(ev.y) < 1 && L.PADS.some(q => dist2(ev, q) < 1.9)) { s.tr ^= 1; g.emit({ k: 'sluice', on: s.tr, x: ev.x, y: 0, z: ev.z }); }
      L.HIDE.forEach((q, i) => { if (i % 2 === 0 && !(s.up >> i & 1) && Math.hypot(ev.x - q.x, ev.z - q.z - 1.9) < 2.2) { s.up |= 1 << i; this.born[i] = s.t; g.emit({ k: 'sand', i, x: q.x, y: L.WET, z: q.z }); } });
      if (!s.gateOpen && dist2(ev, L.TUBE.pad) < 2) { s.pt += L.TUBE.add; const over = s.pt >= .99; if (over) s.pt = .3; g.emit(over ? { k: 'spill', x: -7.6, y: 5, z: L.GATE_Z + 1 } : { k: 'pump', x: ev.x, y: 0, z: ev.z }); }
      if (dist2(ev, b) < 4.4 && ev.z < L.GATE_Z) {
        if (b.st === 'tired') { b.st = 'flip'; b.t = 0; b.hits = 0; g.emit({ k: 'boss', m: 'dizzy', x: b.x, z: b.z }); }
        else if (b.st === 'walk' || b.st === 'aim' || b.st === 'tide') g.emit({ k: 'boss', m: 'clang', x: b.x, z: b.z });
      }
    }
    if (ev.k === 'hit') {
      if (ev.id[0] === 'v') { s.tl ^= 1; g.emit({ k: 'sluice', on: s.tl, x: ev.x, y: ev.y, z: ev.z }); }
      if (ev.id[0] === 'u') { const i = +ev.id[1], q = L.HIDE[i]; if (!(s.up >> i & 1)) { s.up |= 1 << i; this.born[i] = s.t; g.emit({ k: 'parasol', i, x: q.x, y: L.WET + 1, z: q.z }); } }
      if (ev.id === 'tap' && !s.gateOpen) { s.tap ^= 1; g.emit({ k: 'tap', x: ev.x, y: ev.y, z: ev.z }); }
      if (ev.id === 'belly' && b.st === 'flip') {
        if (++b.hits < 2) g.emit({ k: 'tickle', x: b.x, y: 2, z: b.z }); else { b.hp--; b.st = 'hurt'; b.t = 0; g.emit({ k: 'boss', m: 'hurt', x: b.x, z: b.z }); }
      }
    }
  }
  localStep(h, g) {
    const z = this.wave(), b = this.s.boss, near = g.locals.some(w => g.players[w].cp === 2 && g.players[w].z < -60);
    if (z !== null && !this.rolling && near) g.onEvent?.({ k: 'wave' }); this.rolling = z !== null;   // 내 화면에서만 나는 소리
    if (this.flood && !this.wet) g.onEvent?.({ k: 'flood' }); this.wet = this.flood;
    for (const w of g.locals) {
      const p = g.players[w]; if (p.dead) continue;
      if (z !== null && Math.abs(p.z - z) < 1 && p.z < -66.3 && p.z > -133.7 && p.y < L.WET + 5 && p.cp < 3 && !this.safe(p)) { p.die(1.1, g); continue; }
      const dx = p.x - b.x, dz = p.z - b.z, d = Math.hypot(dx, dz) || 1;
      if (b.st === 'roll' && d < 2 && p.y < 2.4) p.hurt(g, dx / d, dz / d);
      if (this.flood && p.cp === 4 && p.y < 1) p.hurt(g, 0, 1);
    }
  }
  push(p) {
    const b = this.s.boss; if (b.st === 'sleep' || b.st === 'dead' || b.st === 'roll' || p.y > 3 || p.z > L.GATE_Z) return;
    const d = dist2(p, b); if (d < 1.9) { const k = d || 1; p.x += (p.x - b.x || .1) / k * (1.9 - d); p.z += (p.z - b.z) / k * (1.9 - d); }
  }
  targets(p) {
    const s = this.s, out = [];
    if (p.x > .5 && p.z < -9 && p.z > -66) L.VALVES.forEach((q, i) => out.push({ id: 'v' + i, ...q }));
    if (p.z < -62 && p.z > -132 && !s.calm) L.HIDE.forEach((q, i) => { if (i % 2 && !(s.up >> i & 1) && p.z > q.z - 1) out.push({ id: 'u' + i, x: q.x, y: L.WET + 1.6, z: q.z }); });
    if (!s.gateOpen && p.z < -136 && p.z > L.GATE_Z) out.push({ id: 'tap', ...L.TUBE.tap });
    if (s.boss.st === 'flip') out.push({ id: 'belly', x: s.boss.x, y: 2.1, z: s.boss.z });
    return out;
  }
}
