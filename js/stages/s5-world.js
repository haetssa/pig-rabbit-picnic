// 5스테이지 버섯 동굴의 규칙: 거울 빛, 빛버섯 발판, 수정 문, 박쥐
import * as L from './s5-level.js';
import { World, clamp, dist2 } from '../world.js';

const DOWN = 7, MOVE = .8, DAZZLE = .5;              // 박쥐: 떨어져 있는 시간 / 자리 옮기는 시간 / 두 빛을 버티는 시간
export class World5 extends World {
  constructor() {
    super(L, {
      aim: L.MIRRORS.map(() => 0), on: 0, lit: 0,    // 거울 방향, 켜진 거울, 밟을 수 있는 버섯
      cry: 0, mix: 0, gateOpen: 0, gate: 0,
      boss: { st: 'sleep', t: 0, hp: 3, at: 1, mv: 0, one: 0, two: 0, n: 0, got: 0 },
    }, ['gate']);
    this.glow = L.SHROOMS.map(() => 0);
    for (const i of L.ISLANDS) this.add('is' + i.id, i.x, i.top - 5, (i.z0 + i.z1) / 2, i.hx, 5, (i.z0 - i.z1) / 2);
    L.HEDGES.forEach((h, i) => this.add('h' + i, h[0], h[4] + .6, h[1], h[2], .6, h[3]));
    L.SHROOMS.forEach((q, i) => this.add('p' + i, q.x, q.y - .3, q.z, L.CAP, .3, L.CAP));
    this.add('gate', 0, L.TOP + 4, L.GATE_Z, 9.2, 4, .5);
    this.ready();
  }
  pose() {
    const s = this.s; L.SHROOMS.forEach((_, i) => { this.byId['p' + i].on = !!(s.lit >> i & 1); });
    this.move('gate', 0, L.TOP + 4 - s.gate * 8.4, L.GATE_Z);
  }
  checkpoint({ ride }) { return { isB: 1, isR: 2, isL: 3, isC: 4, isD: 5 }[ride] || 0; }
  spawn(cp, side) { const [z, y, x] = L.SPAWN[cp]; return { x: x + side * (cp ? 1.2 : 1.8), y: y + 1.2, z }; }
  fall(p) { return { y: p.z < -75 ? -4 : -7, milk: false }; }
  /** 서 있는 거울 발판 번호. 제자리에서 뛰어도 빛은 끊기지 않는다 */
  plate(p) { return p.dead ? -1 : L.MIRRORS.findIndex(m => dist2(p, m) < L.PLATE && p.y > m.y - .5 && p.y < m.y + 4.6); }

  step(h, g) {
    const s = this.s, both = [g.players.pig, g.players.rabbit];
    s.on = 0; for (const p of both) { const i = this.plate(p); if (i >= 0) s.on |= 1 << i; }
    let lit = 0; L.MIRRORS.forEach((m, i) => { if (s.on >> i & 1 && !m.cry && !m.bat) for (const k of m.aims[s.aim[i]]) this.glow[k] = L.GLOW; });
    this.glow.forEach((v, i) => { if (v > 0) { lit |= 1 << i; this.glow[i] = v - h; } }); s.lit = lit;
    // 수정: 두 빛이 같은 수정에 모이면 켜진다
    const [c0, c1] = [6, 7];
    if (!s.gateOpen) {
      const same = s.on >> c0 & 1 && s.on >> c1 & 1 && s.aim[c0] === s.aim[c1] && !(s.cry >> s.aim[c0] & 1); s.mix = same ? s.mix + h : 0;
      if (s.mix > L.MERGE) { const i = s.aim[c0]; s.mix = 0; s.cry |= 1 << i; g.emit({ k: 'crystal', i, all: +(s.cry === 7) }); if (s.cry === 7) { s.gateOpen = 1; g.emit({ k: 'gate' }); } }
    } else s.gate = Math.min(1, s.gate + h * .6);
    this.bossStep(h, g);
  }

  /** 박쥐를 비추고 있는 거울 수 */
  beams() { const s = this.s; return [8, 9].filter(i => s.on >> i & 1 && s.aim[i] === s.boss.at).length; }
  bossStep(h, g) {
    const s = this.s, b = s.boss, { pig, rabbit } = g.players, rage = 3 - b.hp;
    b.t += h; b.mv = Math.max(0, b.mv - h);
    const go = st => { b.st = st; b.t = b.one = b.two = 0; };
    const next = () => { b.at = (b.at + 1 + b.n % 2) % 3; b.mv = MOVE; b.one = b.two = 0; };
    if (b.st === 'sleep') {
      if (pig.cp === 5 && rabbit.cp === 5 && pig.z < -127 && rabbit.z < -127 && !pig.dead && !rabbit.dead) { go('fly'); g.emit({ k: 'boss', m: 'intro' }); }
      return;
    }
    if (b.st === 'dead') {
      if (!s.win && b.t > 2 && !pig.dead && !rabbit.dead && dist2(pig, L.ARENA) < 3.4 && dist2(rabbit, L.ARENA) < 3.4) { s.win = 1; g.emit({ k: 'win' }); }
      return;
    }
    if (pig.hp <= 0 && rabbit.hp <= 0 && pig.dead && rabbit.dead) { Object.assign(b, { hp: 3, at: 1, mv: 0, n: 0, got: 0 }); go('sleep'); g.emit({ k: 'boss', m: 'reset' }); return; }
    const spot = L.PERCH[b.at];
    if (b.st === 'fly') {
      const n = b.mv ? 0 : this.beams();
      b.two = n === 2 ? b.two + h : 0; b.one = n === 1 ? b.one + h : Math.max(0, b.one - h);
      if (b.two > DAZZLE) { go('down'); b.got = 0; g.emit({ k: 'boss', m: 'dizzy', x: spot.x, z: spot.z }); return; }
      if (b.one > 2.6 - rage * .3) { next(); g.emit({ k: 'flee', to: b.at }); }       // 빛 하나로는 옆자리로 달아날 뿐이다
      if (b.t > 4.2 - rage * .5) {                   // 번갈아 포자 폭탄과 초음파
        b.t = 0; b.n++;
        if (b.n % 2) for (const p of [pig, rabbit]) { if (!p.dead) g.emit({ k: 'ball', x: spot.x, z: spot.z, h: 6, tx: p.x + p.vx * .35, tz: p.z + p.vz * .35 }); }
        else { g.emit({ k: 'ring', x: spot.x, z: spot.z + 2 }); g.emit({ k: 'screech' }); }
      }
    } else if (b.st === 'down') {
      if (b.got === 3) { b.hp--; go('hurt'); g.emit({ k: 'boss', m: 'hurt', x: spot.x, z: spot.z }); } else if (b.t > DOWN) { go('fly'); next(); g.emit({ k: 'flee', to: b.at }); }
    } else if (b.st === 'hurt' && b.t > 1.4) {
      if (b.hp <= 0) { go('dead'); g.emit({ k: 'boss', m: 'dead', x: spot.x, z: spot.z }); } else { go('fly'); next(); }
    }
  }

  hostEvent(ev, g) {
    const s = this.s, b = s.boss, turn = i => { s.aim[i] = (s.aim[i] + 1) % L.MIRRORS[i].aims.length; const m = L.MIRRORS[i]; g.emit({ k: 'turn', i, x: m.x, y: m.y + 2.4, z: m.z - 2 }); };
    if (ev.k === 'slam') {
      const i = L.MIRRORS.findIndex(m => dist2(ev, m) < L.PLATE + .1 && Math.abs(ev.y - m.y) < 1); if (i >= 0) turn(i);
      if (b.st === 'down' && dist2(ev, L.PERCH[b.at]) < 4.2) this.strike(1, g);
    }
    if (ev.k === 'hit') { if (ev.id[0] === 'm') turn(+ev.id.slice(1)); if (ev.id === 'bat' && b.st === 'down') this.strike(2, g); }
  }
  strike(bit, g) { const b = this.s.boss; if (b.got & bit) return; b.got |= bit; const q = L.PERCH[b.at]; g.emit({ k: 'strike', bit, x: q.x, y: L.TOP + 1.2, z: q.z }); }
  push(p) {
    const b = this.s.boss; if (b.st !== 'down' && b.st !== 'hurt' || p.y > L.TOP + 3) return;
    const q = L.PERCH[b.at], d = dist2(p, q); if (d < 1.6) { const k = d || 1; p.x += (p.x - q.x || .1) / k * (1.6 - d); p.z += (p.z - q.z) / k * (1.6 - d); }
  }
  targets(p) {
    const b = this.s.boss; if (b.st === 'down') { const q = L.PERCH[b.at]; return b.got & 2 ? [] : [{ id: 'bat', x: q.x, y: L.TOP + 1.2, z: q.z }]; }
    const i = this.plate(p), m = L.MIRRORS[i]; if (!m || m.bat && b.st === 'dead') return [];
    return [{ id: 'm' + i, x: m.x, y: m.y + 2.4, z: m.z - 2, any: 1 }];
  }
}
