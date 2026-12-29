// 2스테이지 꿀벌 정원의 규칙: 꽃 대포, 양옆 꽃섬과 벌집 다리, 꿀에 묶이는 경비벌, 여왕벌
import * as L from './s2-level.js';
import { World, arc, clamp, dist2, other } from '../world.js';

const STUCK = 5.5, LOCK = 1, DIVE = 1.65;            // 꿀에 묶이는 시간 / 여왕벌: 노리는 곳이 굳는 때, 내리꽂는 때
const wet = v => v > L.DROP && v < L.PUD_END;
export class World2 extends World {
  constructor() {
    super(L, {
      sides: 0, bridge: 0, by: 0, gateOpen: 0, gate: 0, tulip: 0,
      hives: [0, 0], nests: [0, 0, 0, 0],            // 0 = 매달려 있음, 그다음은 떨어진 뒤 지난 시간
      guards: L.GUARDS.map((g, i) => ({ a: i * 2, st: 0, t: 0, x: g.x + g.r, z: g.z })),   // st 0 순찰, 1 묶임, 2 물리침
      boss: { st: 'sleep', t: 0, hp: 3, x: 0, z: L.ARENA.z - 7, a: 0, shots: 0, who: 'rabbit', tx: 0, tz: L.ARENA.z },
    }, ['by', 'gate']);
    for (const i of L.ISLANDS) this.add('is' + i.id, i.x, i.top - 5, (i.z0 + i.z1) / 2, i.hx, 5, (i.z0 - i.z1) / 2);
    L.HEDGES.forEach((h, i) => this.add('h' + i, h[0], h[4] + .6, h[1], h[2], .6, h[3]));
    L.CANNONS.forEach((c, i) => this.add('k' + i, c.x, c.y - .2, c.z, .95, .2, .95));
    L.SIDES.forEach((x, i) => {
      this.add('side' + i, x, L.H - .3, L.SIDE.z, L.SIDE.hx, .3, L.SIDE.hz);
      this.add('back' + i, x + Math.sign(x) * L.BACK.dx, L.H, L.SIDE.z, L.BACK.r, .25, L.BACK.r);
    });
    this.add('bridge', 0, -8, (L.BRIDGE.z0 + L.BRIDGE.z1) / 2, L.BRIDGE.hx, .3, (L.BRIDGE.z0 - L.BRIDGE.z1) / 2);
    this.add('gate', 0, L.H + 4, L.GATE_Z, 10.2, 4, .5);
    this.add('tulip', L.TULIP.x, L.H + .2, L.TULIP.z, L.TULIP.r, .2, L.TULIP.r);
    this.ready();
  }
  pose() {
    const s = this.s, b = this.byId.bridge;
    this.move('bridge', 0, -8 + s.by * (L.H + 7.7), b.z);
    this.move('gate', 0, L.H + 4 - s.gate * 8.4, L.GATE_Z);
  }
  checkpoint({ ride }) { return ride === 'isB' ? 1 : ride === 'isC' ? 2 : ride === 'isD' ? 3 : 0; }
  fall({ z }) { return { y: z > -27 ? -7 : z > -128 ? -2 : L.ARENA_Y - 8, milk: false }; }
  slow(p) { return p.ride && p.y > L.ARENA_Y - .5 && this.s.nests.some((v, i) => wet(v) && dist2(p, L.NESTS[i]) < L.PUD_R) ? .7 : 1; }

  /** 대포에 탄 사람을 쏜다. 아무도 없으면 헛발사 */
  fire(i, g) {
    const c = L.CANNONS[i], to = c.to[c.to.length > 1 ? L.aimOf(this.s.t) : 0];
    const p = Object.values(g.players).find(p => !p.dead && p.ride === 'k' + i);
    if (p) this.launch(p.who, c, to, c.apex, g, i); else g.emit({ k: 'puff', i, x: c.x, y: c.y, z: c.z });
  }
  launch(who, from, to, apex, g, i = -1) {
    const { vx, vy, vz } = arc(from, to, apex);
    g.emit({ k: 'cannon', who, i, x: from.x, y: from.y + .05, z: from.z, vx, vy, vz });
  }

  step(h, g) {
    const s = this.s, { pig, rabbit } = g.players, both = [pig, rabbit];
    // 양옆 꽃섬에 한 명씩 서면 다리가 솟는다
    s.sides = 0; for (const p of both) for (const i of [0, 1]) if (!p.dead && p.ride === 'side' + i) s.sides |= 1 << i;
    if (s.sides === 3 && !s.bridge) { s.bridge = 1; g.emit({ k: 'bridge' }); }
    if (s.bridge) s.by = Math.min(1, s.by + h * .8);
    // 되돌아오는 새싹
    this.backT = Math.max(0, (this.backT || 0) - h);
    if (!this.backT) for (const p of both) for (const i of [0, 1]) if (!p.dead && p.ride === 'back' + i) {
      this.backT = .4; this.launch(p.who, { x: p.x, y: p.y, z: p.z }, { x: L.SIDES[i], y: L.H, z: -42 }, 12, g);
    }
    // 벌집과 꿀 웅덩이
    for (const a of [s.hives, s.nests]) for (let i = 0; i < a.length; i++) if (a[i] > 0) { const was = a[i]; a[i] += h; if (was < L.DROP && a[i] >= L.DROP) { const q = a === s.hives ? L.GUARDS[i].hive : L.NESTS[i]; g.emit({ k: 'honey', x: q.x, y: a === s.hives ? L.H : L.ARENA_Y, z: q.z }); } if (a[i] > L.REGROW) a[i] = 0; }
    // 경비벌
    s.guards.forEach((q, i) => {
      const o = L.GUARDS[i];
      if (q.st === 0) {
        q.a += h * .9; q.x = o.x + Math.cos(q.a) * o.r; q.z = o.z + Math.sin(q.a) * o.r;
        if (wet(s.hives[i]) && dist2(q, o.hive) < 1.6) { q.st = 1; q.t = STUCK; g.emit({ k: 'stuck', i, x: q.x, y: L.H, z: q.z }); }
      } else if (q.st === 1 && (q.t -= h) <= 0) { q.st = 0; s.hives[i] = Math.max(s.hives[i], L.PUD_END); }
    });
    if (s.gateOpen) s.gate = Math.min(1, s.gate + h * .6);
    // 커다란 튤립: 둘 다 타면 여왕벌에게 날아간다. 짝꿍이 먼저 가 있으면 혼자서도 뜬다
    const on = p => !p.dead && p.ride === 'tulip', up = p => p.cp === 3;
    s.tulip = (on(pig) && (on(rabbit) || up(rabbit))) || (on(rabbit) && up(pig)) ? s.tulip + h : 0;
    if (s.tulip > .8) { s.tulip = 0; for (const p of both) if (on(p)) this.launch(p.who, { x: p.x, y: p.y, z: p.z }, { x: p === pig ? -2 : 2, y: L.ARENA_Y, z: -137 }, 18, g); }
    this.bossStep(h, g);
  }

  bossStep(h, g) {
    const s = this.s, b = s.boss, { pig, rabbit } = g.players, rage = 3 - b.hp;
    b.t += h;
    const go = st => { b.st = st; b.t = 0; b.shots = 0; };
    if (b.st === 'sleep') {
      if (pig.cp === 3 && rabbit.cp === 3 && pig.z < -139 && rabbit.z < -139 && !pig.dead && !rabbit.dead) { go('fly'); g.emit({ k: 'boss', m: 'intro' }); }
      return;
    }
    if (b.st === 'dead') {
      if (!s.win && b.t > 2 && !pig.dead && !rabbit.dead && dist2(pig, L.ARENA) < 3.4 && dist2(rabbit, L.ARENA) < 3.4) { s.win = 1; g.emit({ k: 'win' }); }
      return;
    }
    if (pig.hp <= 0 && rabbit.hp <= 0 && pig.dead && rabbit.dead) {
      b.hp = 3; s.nests.fill(0); go('sleep'); g.emit({ k: 'boss', m: 'reset' }); return;
    }
    if (b.st === 'fly') {                            // 빙글빙글 돌며 꽃가루탄을 던진다
      b.a += h * (.8 + rage * .15); const k = 1 - Math.exp(-h * 2.5);
      b.x += (Math.cos(b.a) * 6.5 - b.x) * k; b.z += (L.ARENA.z + Math.sin(b.a) * 6 - b.z) * k;
      if (b.shots < 1 + rage && b.t > .7 + b.shots * .55) {
        let p = b.shots % 2 ? rabbit : pig; if (p.dead) p = g.players[other(p.who)];
        b.shots++; g.emit({ k: 'ball', x: b.x, z: b.z, h: 4.5, tx: p.x + p.vx * .35, tz: p.z + p.vz * .35 });
      }
      if (b.t > 2.6 - rage * .3) { go('aim'); b.who = other(b.who); if (g.players[b.who].dead) b.who = other(b.who); g.emit({ k: 'boss', m: 'aim', who: b.who }); }
    } else if (b.st === 'aim') {                     // 한 명을 노리다가, 자리를 정하고 내리꽂는다
      const p = g.players[b.who];
      if (b.t < LOCK) { b.tx = clamp(p.x, -12, 12); b.tz = clamp(p.z, -157, -135); }
      if (b.t > DIVE) {
        b.x = b.tx; b.z = b.tz;
        const i = s.nests.findIndex((v, i) => wet(v) && dist2(b, L.NESTS[i]) < L.PUD_R + .4);
        go(i < 0 ? 'land' : 'stuck'); if (i >= 0) s.nests[i] = L.PUD_END;
        g.emit({ k: 'dive', x: b.x, z: b.z, stuck: +(i >= 0) });
        if (i < 0 && rage === 2) g.emit({ k: 'ring', x: b.x, z: b.z });
      }
    } else if (b.st === 'land' && b.t > .9) go('fly');
    else if (b.st === 'stuck' && b.t > STUCK) go('fly');
    else if (b.st === 'hurt' && b.t > 1.4) {
      go(b.hp <= 0 ? 'dead' : 'fly');
      if (b.hp <= 0) g.emit({ k: 'boss', m: 'dead', x: b.x, z: b.z }); else g.emit({ k: 'ring', x: b.x, z: b.z });
    }
  }

  hostEvent(ev, g) {
    const s = this.s, b = s.boss;
    if (ev.k === 'slam') {
      L.CANNONS.forEach((c, i) => { if (c.pump && dist2(ev, c.pump) < 1.9 && Math.abs(ev.y - (c.y - .4)) < 1) this.fire(i, g); });
      s.guards.forEach((q, i) => {
        if (q.st !== 1 || dist2(ev, q) > 3.2) return;
        q.st = 2; g.emit({ k: 'guard', i, x: q.x, y: L.H, z: q.z });
        if (s.guards.every(o => o.st === 2)) { s.gateOpen = 1; g.emit({ k: 'gate' }); }
      });
      if ((b.st === 'stuck' || b.st === 'land') && dist2(ev, b) < 4.2 && ev.y > L.ARENA_Y - 1) {
        if (b.st === 'stuck') { b.hp--; b.st = 'hurt'; b.t = 0; g.emit({ k: 'boss', m: 'hurt', x: b.x, z: b.z }); }
        else g.emit({ k: 'boss', m: 'clang', x: b.x, z: b.z });
      }
    }
    if (ev.k === 'hit') {
      const i = +ev.id[1];
      if (ev.id[0] === 'b') this.fire(i, g);
      if (ev.id[0] === 'h' && !s.hives[i]) s.hives[i] = .001;
      if (ev.id[0] === 'n' && !s.nests[i]) s.nests[i] = .001;
    }
  }
  effect(ev, g) {
    if (ev.k === 'dive') for (const w of g.locals) {
      const p = g.players[w], dx = p.x - ev.x, dz = p.z - ev.z, d = Math.hypot(dx, dz);
      if (d < 2.1 && p.y < L.ARENA_Y + 1.6) p.hurt(g, d ? dx / d : 0, d ? dz / d : 1);
    }
  }
  localStep(h, g) {
    for (const q of this.s.guards) if (q.st === 0) for (const w of g.locals) {
      const p = g.players[w], dx = p.x - q.x, dz = p.z - q.z, d = Math.hypot(dx, dz);
      if (d < 1.4 && Math.abs(p.y - L.H) < 2) p.hurt(g, d ? dx / d : 0, d ? dz / d : 1);
    }
  }
  targets(p) {
    const s = this.s, out = [];
    L.CANNONS.forEach((c, i) => { if (c.bell && p.z < c.from && p.z > c.from - 24 && !(i === 2 && s.bridge)) out.push({ id: 'b' + i, ...c.bell }); });
    if (p.z < -84 && p.z > L.GATE_Z) s.hives.forEach((v, i) => { if (!v && s.guards[i].st === 0) { const q = L.GUARDS[i].hive; out.push({ id: 'h' + i, x: q.x, y: L.H + L.HIVE_Y, z: q.z }); } });
    if (this.fight) s.nests.forEach((v, i) => { if (!v) out.push({ id: 'n' + i, x: L.NESTS[i].x, y: L.ARENA_Y + L.HIVE_Y, z: L.NESTS[i].z }); });
    return out;
  }
}
