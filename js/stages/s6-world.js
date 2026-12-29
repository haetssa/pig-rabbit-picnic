// 6스테이지 눈 산의 규칙: 굴리면 커지는 눈덩이, 얼음길, 눈사람 만들기, 눈사람 대장
import * as L from './s6-level.js';
import { BODY } from '../sim.js';
import { World, clamp, dist2 } from '../world.js';

const LOOK = 3.2, BORED = 2.2, KICK = 17;            // 대장: 당근에 한눈파는 시간 / 다시 속기까지 / 찬 눈덩이 빠르기
const N = L.BALLS.length, KEYS = L.BALLS.flatMap((_, i) => ['x' + i, 'z' + i, 'r' + i]);
export class World6 extends World {
  constructor() {
    super(L, {
      ...Object.fromEntries(L.BALLS.flatMap((b, i) => [['x' + i, b.x], ['z' + i, b.z], ['r' + i, b.r]])),
      sw: 0, by: 0, ice: 0,                          // 눌린 얼음 고리, 다리 높이, 부서진 길막이
      body: 0, head: 0, hop: 0, nose: 0, gateOpen: 0, gate: 0,   // head: 1 널빤지 위, 2 튀어 오름, 3 몸통 위
      kick: 0, gone: 0,                              // 찬 눈덩이가 구르는 중 / 새 눈덩이가 나올 때까지 남은 시간
      boss: { st: 'sleep', t: 0, hp: 3, at: 0, x: L.SPOTS[0].x, z: L.SPOTS[0].z, look: 0, bored: 0, n: 0 },
    }, ['by', 'gate', 'hop', ...KEYS]);
    this.v = L.BALLS.map(() => [0, 0]); this.was = L.BALLS.map(() => ({ x: 0, z: 0, vx: 0, vz: 0 })); this.heavy = 0; this.drop = 0;
    for (const i of L.ISLANDS) this.add('is' + i.id, i.x, i.top - 5, (i.z0 + i.z1) / 2, i.hx, 5, (i.z0 - i.z1) / 2);
    L.HEDGES.forEach((h, i) => this.add('h' + i, h[0], h[4] + .6, h[1], h[2], .6, h[3]));
    L.STEPS.forEach((q, i) => { for (const s of [-1, 1]) this.add(`ice${s < 0 ? 'P' : 'R'}${i}`, s * L.LANE.x, q.top - 1, (q.z0 + q.z1) / 2, L.LANE.hx, 1, (q.z0 - q.z1) / 2); });
    this.add('fence', 0, 5, -74, .4, 6, 21.5);
    L.BLOCKS.forEach((b, i) => this.add('b' + i, b.side * 8, b.top + 4, b.z, 7.6, 5, .5));
    this.add('bridge', 0, -8, (L.BRIDGE.z0 + L.BRIDGE.z1) / 2, L.BRIDGE.hx, .3, (L.BRIDGE.z0 - L.BRIDGE.z1) / 2 + .1);
    this.add('gate', 0, L.TOP + 4, L.GATE_Z, 9.2, 4, .5);
    this.ready();
  }
  pose() {
    const s = this.s, b = this.byId.bridge; this.move('bridge', 0, -8 + s.by * 7.7, b.z); this.move('gate', 0, L.TOP + 4 - s.gate * 8.4, L.GATE_Z);
    L.BLOCKS.forEach((_, i) => { this.byId['b' + i].on = !(s.ice >> i & 1); });
  }
  checkpoint({ ride }) { return { isB: 1, isC: 2, isD: 3 }[ride] || 0; }
  grip(p) { return p.ride?.startsWith('ice') ? L.LANE.grip : 1; }
  /** 지금 밀 수 있는 눈덩이인지. 0 고리 · 1 몸통 · 2 머리 · 3 보스전 */
  live(i) { const s = this.s; return i === 0 ? !s.sw : i === 1 ? !s.body : i === 2 ? !s.head : this.fight && !s.kick && !s.gone; }
  ball(i) { const s = this.s; return { x: s['x' + i], z: s['z' + i], r: s['r' + i] }; }
  /** p 가 눈덩이 i 를 밀고 있으면 미는 방향, 아니면 null. slack: 통신이 늦은 만큼 봐준다 */
  shove(p, i, slack = .3) {
    const b = this.ball(i), dx = b.x - p.x, dz = b.z - p.z, d = Math.hypot(dx, dz) || 1, m = Math.hypot(p.ix, p.iz);
    if (p.dead || m < .3 || Math.abs(p.y - L.BALLS[i].top) > 1 || d > b.r + BODY[p.who].r + slack || (dx * p.ix + dz * p.iz) / d / m < .3) return null;
    return [dx / d + p.ix / m, dz / d + p.iz / m];
  }

  step(h, g) {
    const s = this.s, both = [g.players.pig, g.players.rabbit]; this.heavy = Math.max(0, this.heavy - h);
    for (let i = 0; i < N; i++) if (this.live(i)) this.roll(i, h, both, g);
    // 몸통과 머리 눈덩이는 서로 밀려난다
    if (this.live(1) || this.live(2)) { const a = this.ball(1), b = this.ball(2), d = dist2(a, b) || 1, o = a.r + b.r - d; if (o > 0 && s.head < 2) { const [i, k] = this.live(2) ? [2, 1] : [1, -1]; s['x' + i] += (b.x - a.x) / d * o * k; s['z' + i] += (b.z - a.z) / d * o * k; } }
    if (!s.sw && s.r0 >= L.NEED && dist2(this.ball(0), L.SWITCH) < 1) { s.sw = 1; g.emit({ k: 'press', i: 0, ...L.SWITCH, y: 0 }); g.emit({ k: 'icebridge' }); }
    if (!s.body && s.r1 >= L.NEED && dist2(this.ball(1), L.BODY_AT) < 1) { s.body = 1; g.emit({ k: 'press', i: 1, ...L.BODY_AT, y: L.TOP }); }
    if (!s.head && dist2(this.ball(2), L.SPRING) < .9) { s.head = 1; g.emit({ k: 'press', i: 2, ...L.SPRING, y: L.TOP }); }
    const ease = (i, q) => { const k = 1 - Math.exp(-h * 10); s['x' + i] += (q.x - s['x' + i]) * k; s['z' + i] += (q.z - s['z' + i]) * k; };
    if (s.sw) { ease(0, L.SWITCH); s.by = Math.min(1, s.by + h * .7); } if (s.body) ease(1, L.BODY_AT); if (s.head === 1) ease(2, L.SPRING);
    if (s.head === 2) { s.hop = Math.min(1, s.hop + h * 1.3); if (s.hop >= 1) { s.head = 3; g.emit({ k: 'plop', x: L.BODY_AT.x, y: L.TOP + 2.6, z: L.BODY_AT.z }); } }
    if (s.gateOpen) s.gate = Math.min(1, s.gate + h * .6);
    this.bossStep(h, g);
  }
  roll(i, h, both, g) {
    const s = this.s, q = L.BALLS[i], b = this.ball(i), v = this.v[i], push = both.map(p => this.shove(p, i, g.locals.includes(p.who) ? .3 : .75)).filter(Boolean);
    let fx = 0, fz = 0; for (const [x, z] of push) { fx += x; fz += z; } const f = Math.hypot(fx, fz), stuck = b.r > L.SOLO && push.length < 2;
    if (stuck && push.length && !this.heavy) { this.heavy = 1.6; g.emit({ k: 'heavy', x: b.x, y: q.top + b.r, z: b.z }); }
    const go = f > .5 && !stuck, sp = push.length > 1 ? 4.8 : 3.8, k = 1 - Math.exp(-h * (go ? 9 : 5)); v[0] += ((go ? fx / f * sp : 0) - v[0]) * k; v[1] += ((go ? fz / f * sp : 0) - v[1]) * k;
    const x = clamp(b.x + v[0] * h, q.box[0], q.box[1]), z = clamp(b.z + v[1] * h, q.box[2], q.box[3]), d = Math.hypot(x - b.x, z - b.z); s['x' + i] = x; s['z' + i] = z;
    // 혼자 밀 때는 SOLO 를 막 넘는 데서 멈추고, 그 뒤로는 둘이 굴려야 자란다
    s['r' + i] = Math.min(q.max, b.r + d * (i === 3 ? L.GROW_BOSS : L.GROW)); if (b.r < L.NEED && s['r' + i] >= L.NEED) g.emit({ k: 'big', x, y: q.top + 1.5, z });
  }

  bossStep(h, g) {
    const s = this.s, b = s.boss, { pig, rabbit } = g.players, rage = 3 - b.hp;
    b.t += h; b.look = Math.max(0, b.look - h); if (!b.look) b.bored = Math.max(0, b.bored - h);
    const go = st => { b.st = st; b.t = 0; };
    if (b.st === 'sleep') {
      if (pig.cp === 3 && rabbit.cp === 3 && pig.z < -134.5 && rabbit.z < -134.5 && !pig.dead && !rabbit.dead) { go('play'); this.drop = 0; this.fresh(); g.emit({ k: 'boss', m: 'intro' }); }
      return;
    }
    if (b.st === 'dead') {
      s.kick = 0; s.gone = 9;
      if (!s.win && b.t > 2 && !pig.dead && !rabbit.dead && dist2(pig, L.ARENA) < 3.4 && dist2(rabbit, L.ARENA) < 3.4) { s.win = 1; g.emit({ k: 'win' }); }
      return;
    }
    if (pig.hp <= 0 && rabbit.hp <= 0 && pig.dead && rabbit.dead) { Object.assign(b, { hp: 3, at: 0, x: L.SPOTS[0].x, z: L.SPOTS[0].z, look: 0, bored: 0, n: 0 }); this.fresh(); go('sleep'); g.emit({ k: 'boss', m: 'reset' }); return; }
    if (s.gone) { s.gone = Math.max(0, s.gone - h); if (!s.gone) { this.fresh(); g.emit({ k: 'drop', x: s.x3, y: L.TOP + 1, z: s.z3 }); } }
    if (s.kick) this.fly(h, g);
    const to = L.SPOTS[b.at], k = 1 - Math.exp(-h * 5); b.x += (to.x - b.x) * k; b.z += (to.z - b.z) * k;
    if (b.st === 'play') {
      if (b.look || s.kick) { b.t = Math.min(b.t, 2.6); return; }
      if (b.t > 4.4 - rage * .5) {                   // 눈 뭉치 던지기 → 쿵 굴러 충격파 → 자리 옮기기
        b.t = 0; b.n++;
        if (b.n % 3 === 0) { b.at = (b.at + 1) % 3; g.emit({ k: 'hopaway', x: b.x, z: b.z }); }
        else if (b.n % 3 === 1) { for (const p of [pig, rabbit]) if (!p.dead) g.emit({ k: 'ball', x: b.x, z: b.z, h: 4, tx: p.x + p.vx * .35, tz: p.z + p.vz * .35 }); }
        else { g.emit({ k: 'stomp', x: b.x, z: b.z }); g.emit({ k: 'ring', x: b.x, z: b.z }); }
      }
    } else if (b.st === 'hurt' && b.t > 1.5) { if (b.hp <= 0) { go('dead'); g.emit({ k: 'boss', m: 'dead', x: b.x, z: b.z }); } else { go('play'); b.at = (b.at + 1) % 3; } }
  }
  fresh() { const s = this.s, [x, z] = L.DROPS[this.drop++ % 3]; Object.assign(s, { x3: x, z3: z, r3: L.R0, kick: 0, gone: 0 }); this.v[3] = [0, 0]; }
  /** 돼지가 찬 눈덩이가 굴러간다 */
  fly(h, g) {
    const s = this.s, b = s.boss, v = this.v[3]; s.x3 += v[0] * h; s.z3 += v[1] * h; s.kick += h;
    const burst = why => { g.emit({ k: 'smash', why, x: s.x3, y: L.TOP + 1, z: s.z3 }); s.kick = 0; s.gone = 1.6; };
    if (b.st === 'play' && dist2(this.ball(3), b) < s.r3 + 1.5) {
      if (b.look) { b.hp--; b.st = 'hurt'; b.t = 0; b.look = 0; b.bored = 0; burst('hit'); g.emit({ k: 'boss', m: 'hurt', x: b.x, z: b.z }); } else { burst('bat'); g.emit({ k: 'boss', m: 'clang', x: b.x, z: b.z }); }
    } else if (Math.abs(s.x3) > 12.4 || s.z3 < -160 || s.z3 > -132 || !Math.hypot(...v)) burst('wall');
  }

  hostEvent(ev, g) {
    const s = this.s, b = s.boss;
    if (ev.k === 'slam') {
      if (ev.x < 0) L.BLOCKS.forEach((q, i) => { if (q.pad && !(s.ice >> i & 1) && Math.abs(ev.z - q.pad) < 1.7 && Math.abs(ev.y - q.top) < 1) this.crack(i, g); });
      if (dist2(ev, L.SPRING_PAD) < 1.7 && Math.abs(ev.y - L.TOP) < 1) { if (s.head === 1 && s.body) { s.head = 2; g.emit({ k: 'launch' }); } else g.emit({ k: 'puffs', x: L.SPRING_PAD.x, y: L.TOP, z: L.SPRING_PAD.z }); }
      if (this.live(3) && Math.abs(ev.y - L.TOP) < 1) {
        const q = this.ball(3), d = dist2(ev, q); if (d > q.r + 2.1) return; let dx = (q.x - ev.x) / (d || 1), dz = (q.z - ev.z) / (d || 1);
        if (q.r < L.NEED) { this.v[3] = [dx * 6, dz * 6]; g.emit({ k: 'small', x: q.x, y: L.TOP + 1, z: q.z }); return; }
        const e = dist2(q, b) || 1, ex = (b.x - q.x) / e, ez = (b.z - q.z) / e; if (dx * ex + dz * ez > .8) { dx = ex; dz = ez; }      // 대장 쪽이면 살짝 맞춰 준다
        this.v[3] = [dx * KICK, dz * KICK]; s.kick = .01; g.emit({ k: 'kick', x: q.x, y: L.TOP, z: q.z });
      }
    }
    if (ev.k === 'hit') {
      if (ev.id[0] === 'b') this.crack(+ev.id.slice(1), g);
      if (ev.id === 'nose' && s.head === 3 && !s.nose) { s.nose = 1; s.gateOpen = 1; g.emit({ k: 'gate' }); }
      if (ev.id === 'king' && b.st === 'play' && !b.look && !b.bored) { b.look = LOOK; b.bored = BORED; g.emit({ k: 'boss', m: 'dizzy', x: b.x, z: b.z }); }
    }
  }
  crack(i, g) { const q = L.BLOCKS[i]; if (this.s.ice >> i & 1) return; this.s.ice |= 1 << i; g.emit({ k: 'crack', i, x: q.side * L.LANE.x, y: q.top + 1.5, z: q.z }); }

  /** 화면에 보이는 눈덩이의 빠르기 (손님도 똑같이 안다) */
  localStep(h) { this.was.forEach((q, i) => { const b = this.ball(i), v = (n, o) => Math.abs(n - o) < .3 ? (n - o) / h : 0; q.vx = v(b.x, q.x); q.vz = v(b.z, q.z); q.x = b.x; q.z = b.z; }); }
  push(p, h) {
    const s = this.s, C = BODY[p.who], out = (x, z, R) => { const dx = p.x - x, dz = p.z - z, d = Math.hypot(dx, dz) || .01; if (d < R) { p.x = x + dx / d * R; p.z = z + dz / d * R; } };
    for (let i = 0; i < N; i++) if (i < 3 && !(i === 2 && s.head > 1) || this.live(i)) { const b = this.ball(i), y = p.y - L.BALLS[i].top; if (y > -1 && y < b.r * 1.7) { this.cling(p, i, h); out(b.x, b.z, b.r * .92 + C.r); } }
    const b = s.boss; if (b.st !== 'dead' && p.y < L.TOP + 3.5 && p.z < L.GATE_Z) out(b.x, b.z, 2);
  }
  /** 눈덩이 쪽으로 걷는 동안에는 둥근 옆면으로 미끄러지지 않고 같이 굴러간다 */
  cling(p, i, h) {
    const m = Math.hypot(p.ix, p.iz); if (!this.live(i) || !this.shove(p, i, .1)) return; const b = this.ball(i), d = dist2(b, p) || 1, nx = (b.x - p.x) / d, nz = (b.z - p.z) / d, k = clamp(((nx * p.ix + nz * p.iz) / m - .5) * 4, 0, 1), q = this.was[i];
    const slip = (q.vx - p.vx) * -nz + (q.vz - p.vz) * nx; p.x -= nz * slip * h * k; p.z += nx * slip * h * k;
  }
  targets(p) {
    const s = this.s, b = s.boss, out = [];
    if (p.z > -96 && p.x > 0) L.BLOCKS.forEach((q, i) => { if (q.side < 0 && !(s.ice >> i & 1) && p.z < q.z + 14 && p.z > q.z - 8) out.push({ id: 'b' + i, x: -L.LANE.x, y: q.top + 2, z: q.z, any: 1 }); });
    if (s.head === 3 && !s.nose && p.z < -96) out.push({ id: 'nose', x: L.BODY_AT.x, y: L.TOP + 2.75, z: L.BODY_AT.z + .6, any: 1 });
    if (b.st === 'play' && !b.look && !b.bored) out.push({ id: 'king', x: b.x, y: L.TOP + 3.6, z: b.z + .8, any: 1 });
    return out;
  }
}
