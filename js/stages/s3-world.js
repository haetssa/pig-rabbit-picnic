// 3스테이지 장난감 방의 규칙: 태엽 블록 다리, 태엽 자동차, 오르골 문, 태엽 로봇
import * as L from './s3-level.js';
import { World, clamp, dist2, other } from '../world.js';

const HOLD = 4.5, OFF = 6, TELL = 1;                 // 로봇: 톱니가 멈춰 있는 시간 / 꺼져 있는 시간 / 발 구르기 예고
export class World3 extends World {
  constructor() {
    super(L, {
      wind: 0, ph: L.BLOCKS.map(b => b.a), fix: 0, b0: L.BLOCK.amp, b1: -L.BLOCK.amp, b2: L.BLOCK.amp,
      carTo: 0, carZ: L.CAR.z0, charge: 0, drum: 0, bear: 0, wall: 0,
      jamP: 0, jamR: 0, gateOpen: 0, gate: 0,
      boss: { st: 'sleep', t: 0, hp: 3, x: 0, z: -136, yaw: 0, front: 0, back: 0, shots: 0, who: 'pig' },
    }, ['b0', 'b1', 'b2', 'carZ', 'wall', 'gate']);
    this.idle = this.alone = 0;
    for (const i of L.ISLANDS) this.add('is' + i.id, i.x, i.top - 5, (i.z0 + i.z1) / 2, i.hx, 5, (i.z0 - i.z1) / 2);
    L.HEDGES.forEach((h, i) => this.add('h' + i, h[0], h[4] + .6, h[1], h[2], .6, h[3]));
    L.BLOCKS.forEach((b, i) => this.add('b' + i, 0, -.75, b.z, L.BLOCK.hx, .75, L.BLOCK.hz));
    this.add('car', 0, -.3, L.CAR.z0, L.CAR.hx, .3, L.CAR.hz);
    this.add('led', L.DRUM.x, L.DRUM.y - .5, L.DRUM.z, 2.5, .5, 2.2);
    this.add('wall', 0, 8, L.WALL_Z, 9, 7, .5);
    this.add('gate', 0, L.H + 4, L.GATE_Z, 9.2, 4, .5);
    this.ready();
  }
  pose() {
    const s = this.s;
    L.BLOCKS.forEach((b, i) => this.move('b' + i, s['b' + i], -.75, b.z));
    this.move('car', 0, L.carY(s.carZ) - .3, s.carZ);
    this.move('wall', 0, 8 - s.wall * 18, L.WALL_Z);
    this.move('gate', 0, L.H + 4 - s.gate * 8.4, L.GATE_Z);
  }
  checkpoint({ ride }) { return ride === 'isB' ? 1 : ride === 'isC' ? 2 : ride === 'isD' ? 3 : 0; }
  get open() { return this.s.drum && this.s.bear; }
  get parked() { return Math.abs(this.s.carZ - L.stop(this.s.carTo)) < .01; }

  step(h, g) {
    const s = this.s, both = [g.players.pig, g.players.rabbit];
    // 블록: 태엽이 남아 있는 동안만 움직인다
    s.wind = Math.max(0, s.wind - h);
    L.BLOCKS.forEach((b, i) => {
      const k = 'b' + i;
      if (s.fix >> i & 1) { s[k] += (0 - s[k]) * (1 - Math.exp(-h * 14)); return; }
      if (s.wind > 0) s.ph[i] += h * b.w;
      s[k] = Math.sin(s.ph[i]) * L.BLOCK.amp;
    });
    this.carStep(h, g, both);
    if (this.open) s.wall = Math.min(1, s.wall + h * .7);
    // 오르골 문: 양쪽 톱니가 함께 멈춰 있으면 열린다
    s.jamP = Math.max(0, s.jamP - h); s.jamR = Math.max(0, s.jamR - h);
    if (!s.gateOpen && s.jamP && s.jamR) { s.gateOpen = 1; g.emit({ k: 'gate' }); }
    if (s.gateOpen) s.gate = Math.min(1, s.gate + h * .6);
    this.bossStep(h, g);
  }
  carStep(h, g, both) {
    const s = this.s, d = L.stop(s.carTo) - s.carZ;
    if (d) {
      const m = Math.min(Math.abs(d), h * clamp(Math.abs(d) * 2.5, .8, L.CAR.v)); s.carZ += Math.sign(d) * m;
      if (Math.abs(L.stop(s.carTo) - s.carZ) < .005) s.carZ = L.stop(s.carTo);
      if (s.carTo === 4 && !this.open && s.carZ < L.stop(3) - 1.5) { s.carTo = 0; g.emit({ k: 'crash', x: 0, y: L.carY(s.carZ), z: s.carZ - 2 }); }
      this.idle = this.alone = 0; return;
    }
    // 빈 자동차는 저절로 돌아온다. 짝꿍이 출발 섬에 남았으면 탄 사람과 함께 데리러 간다. 짝꿍이 먼저 건너갔으면 혼자 타도 끝까지 간다
    const on = both.filter(p => !p.dead && p.ride === 'car'), left = on.length === 1 && g.players[other(on[0].who)].ride === 'isB', used = on.length && !left || both.some(p => !p.dead && p.ride === 'led');
    this.idle = used || !s.carTo ? 0 : this.idle + h; if (this.idle > 4) this.go(0, g);
    this.alone = on.length === 1 && this.open && s.carTo < 4 && g.players[other(on[0].who)].cp >= 2 ? this.alone + h : 0; if (this.alone > 1.2) this.go(4, g);
  }
  go(to, g) { const s = this.s; s.carTo = to; s.charge = 0; g.emit({ k: 'car', to, z: s.carZ, y: L.carY(s.carZ) }); }

  bossStep(h, g) {
    const s = this.s, b = s.boss, { pig, rabbit } = g.players, rage = 3 - b.hp;
    b.t += h; b.front = Math.max(0, b.front - h); b.back = Math.max(0, b.back - h);
    const go = st => { b.st = st; b.t = 0; b.shots = 0; };
    if (b.st === 'sleep') {
      if (pig.cp === 3 && rabbit.cp === 3 && pig.z < -121 && rabbit.z < -121 && !pig.dead && !rabbit.dead) { go('walk'); g.emit({ k: 'boss', m: 'intro' }); }
      return;
    }
    if (b.st === 'dead') {
      if (!s.win && b.t > 2 && !pig.dead && !rabbit.dead && dist2(pig, L.ARENA) < 3.4 && dist2(rabbit, L.ARENA) < 3.4) { s.win = 1; g.emit({ k: 'win' }); }
      return;
    }
    if (pig.hp <= 0 && rabbit.hp <= 0 && pig.dead && rabbit.dead) {
      Object.assign(b, { hp: 3, x: 0, z: -136, yaw: 0, front: 0, back: 0 }); go('sleep'); g.emit({ k: 'boss', m: 'reset' }); return;
    }
    if ((b.st === 'walk' || b.st === 'stomp') && b.front && b.back) { go('off'); g.emit({ k: 'boss', m: 'dizzy', x: b.x, z: b.z }); }
    if (b.st === 'walk') {                           // 한 명을 쫓아 걷는다. 앞 톱니가 멈추면 돌지 못하고, 등 태엽이 멈추면 걷지 못한다
      if (g.players[b.who].dead) b.who = other(b.who);
      const p = g.players[b.who]; let d = Math.atan2(p.x - b.x, p.z - b.z) - b.yaw; d = Math.atan2(Math.sin(d), Math.cos(d));
      if (!b.front) b.yaw += clamp(d, -h * (1.1 + rage * .2), h * (1.1 + rage * .2));
      if (!b.back && !b.front && dist2(p, b) > 2.6) { const v = h * (1.8 + rage * .5); b.x = clamp(b.x + Math.sin(b.yaw) * v, -10, 10); b.z = clamp(b.z + Math.cos(b.yaw) * v, -140, -120); }
      if (b.shots < 1 + rage && b.t > .9 + b.shots * .8) {
        let q = b.shots % 2 ? g.players[other(b.who)] : p; if (q.dead) q = p;
        b.shots++; g.emit({ k: 'ball', x: b.x, z: b.z, h: 5, tx: q.x + q.vx * .35, tz: q.z + q.vz * .35 });
      }
      if (b.t > 4.2 - rage * .4) { go('stomp'); g.emit({ k: 'boss', m: 'aim' }); }
    } else if (b.st === 'stomp') {
      if (b.t > TELL) { g.emit({ k: 'stomp', x: b.x, z: b.z }); g.emit({ k: 'ring', x: b.x, z: b.z }); b.who = other(b.who); go('walk'); }
    } else if (b.st === 'off' && b.t > OFF) go('walk');
    else if (b.st === 'hurt' && b.t > 1.4) {
      b.front = b.back = 0; go(b.hp <= 0 ? 'dead' : 'walk');
      if (b.hp <= 0) g.emit({ k: 'boss', m: 'dead', x: b.x, z: b.z }); else g.emit({ k: 'ring', x: b.x, z: b.z });
    }
  }

  hostEvent(ev, g) {
    const s = this.s, b = s.boss;
    if (ev.k === 'slam') {
      if (dist2(ev, L.WIND) < 1.9 && ev.y < 1 && s.fix !== 7) { s.wind = Math.min(L.WIND_MAX, s.wind + L.WIND_ADD); g.emit({ k: 'wind', x: L.WIND.x, y: 0, z: L.WIND.z }); }
      if (this.parked && Math.abs(ev.x) < 2.5 && Math.abs(ev.z - s.carZ) < 2.7 && Math.abs(ev.y - L.carY(s.carZ)) < .6) { s.charge = (s.charge + 1) % 4; g.emit({ k: 'charge', n: s.charge, x: ev.x, y: ev.y, z: ev.z }); }
      if (!s.drum && dist2(ev, L.DRUM) < L.DRUM.r && Math.abs(ev.y - L.DRUM.y) < 1) { s.drum = 1; g.emit({ k: 'switch', x: L.DRUM.x, y: L.DRUM.y, z: L.DRUM.z, n: 1 + s.bear }); }
      if (!s.gateOpen && dist2(ev, L.GEARS.pig) < 2 && ev.y > L.H - 1) { s.jamP = L.JAM; g.emit({ k: 'jam', x: L.GEARS.pig.x, y: L.H + .5, z: L.GEARS.pig.z }); }
      if (dist2(ev, b) < 4.4 && ev.y > L.H - 1 && ev.z < L.GATE_Z) {
        if (b.st === 'off') { b.hp--; b.st = 'hurt'; b.t = 0; g.emit({ k: 'boss', m: 'hurt', x: b.x, z: b.z }); }
        else if (b.st === 'walk' || b.st === 'stomp') { b.front = HOLD; g.emit({ k: 'jam', x: b.x + Math.sin(b.yaw) * 1.6, y: L.H + 2, z: b.z + Math.cos(b.yaw) * 1.6 }); }
      }
    }
    if (ev.k === 'hit') {
      if (ev.id[0] === 'b' && ev.id !== 'bear' && ev.id !== 'back') {
        const i = +ev.id[1], ok = Math.abs(s['b' + i]) < L.TOL;
        if (!(s.fix >> i & 1)) { if (ok) s.fix |= 1 << i; g.emit({ k: ok ? 'fix' : 'miss', i, x: s['b' + i], y: .5, z: L.BLOCKS[i].z, all: +(s.fix === 7) }); }
      }
      if (ev.id === 'go' && this.parked) { const to = s.charge ? Math.min(4, s.carTo + s.charge) : 0; if (to !== s.carTo) this.go(to, g); else { s.charge = 0; g.emit({ k: 'empty' }); } }
      if (ev.id === 'bear' && !s.bear) { s.bear = 1; g.emit({ k: 'switch', x: L.BEAR.x, y: L.BEAR.y, z: L.BEAR.z, n: 1 + s.drum }); }
      if (ev.id === 'gear' && !s.gateOpen) { s.jamR = L.JAM; g.emit({ k: 'jam', x: L.GEARS.rabbit.x, y: L.GEARS.rabbit.y, z: L.GEARS.rabbit.z }); }
      if (ev.id === 'back' && (b.st === 'walk' || b.st === 'stomp')) { b.back = HOLD; g.emit({ k: 'jam', x: b.x - Math.sin(b.yaw) * 1.8, y: L.H + 2.6, z: b.z - Math.cos(b.yaw) * 1.8 }); }
    }
  }
  effect(ev, g) {
    if (ev.k === 'stomp') for (const w of g.locals) {
      const p = g.players[w], dx = p.x - ev.x, dz = p.z - ev.z, d = Math.hypot(dx, dz);
      if (d < 3.4 && p.y < L.H + 1) p.hurt(g, d ? dx / d : 0, d ? dz / d : 1);
    }
  }
  localStep(h, g) {
    for (const q of L.SOLDIERS) for (const w of g.locals) {
      const p = g.players[w], dx = p.x - L.soldierX(q, this.s.t), dz = p.z - q.z, d = Math.hypot(dx, dz);
      if (d < 1.15 && p.y > L.H - 1 && p.y < L.H + 1.7) p.hurt(g, d ? dx / d : 0, d ? dz / d : 1);
    }
  }
  push(p) {
    const b = this.s.boss; if (b.st === 'sleep' || b.st === 'dead' || p.y > L.H + 4 || p.y < L.H - 1) return;
    const d = dist2(p, b); if (d < 2) { const k = d || 1; p.x += (p.x - b.x || .1) / k * (2 - d); p.z += (p.z - b.z) / k * (2 - d); }
  }
  /** 등 태엽은 로봇 뒤쪽에 있을 때만 보인다 */
  behind(p) { const b = this.s.boss, d = dist2(p, b) || 1; return ((p.x - b.x) * Math.sin(b.yaw) + (p.z - b.z) * Math.cos(b.yaw)) / d < .15; }
  targets(p) {
    const s = this.s, b = s.boss, out = [];
    if (p.z > -58 && p.z < -8 || p.ride?.[0] === 'b') L.BLOCKS.forEach((q, i) => { if (!(s.fix >> i & 1)) out.push({ id: 'b' + i, x: s['b' + i], y: 1, z: q.z + (p.z > q.z ? 2.6 : -2.6) }); });
    if (this.parked && p.z < -34 && p.z > -94) out.push({ id: 'go', x: 0, y: L.carY(s.carZ) + 2.6, z: s.carZ - 1.9, w: 6 });
    if (!s.bear && Math.abs(p.z - L.BEAR.z) < 3.5) out.push({ id: 'bear', ...L.BEAR });
    if (!s.gateOpen && p.y > L.H - 1 && p.z < -96) out.push({ id: 'gear', ...L.GEARS.rabbit });
    if ((b.st === 'walk' || b.st === 'stomp') && this.behind(p)) out.push({ id: 'back', x: b.x - Math.sin(b.yaw) * 1.7, y: L.H + 2.6, z: b.z - Math.cos(b.yaw) * 1.7 });
    return out;
  }
}
