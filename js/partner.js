// 혼자 연습할 때 짝꿍을 움직인다. 사람의 위치와 장치 상태만 보고 그때그때 할 일을 고른다.
// 여기는 모든 스테이지가 함께 쓰는 몸놀림이고, 무엇을 할지는 stages/s*-partner.js 에 있다
import { BODY } from './sim.js';
import { dist2, other, topAt, clamp } from './world.js';
import { partner1 } from './stages/s1-partner.js';
import { partner2 } from './stages/s2-partner.js';
import { partner3 } from './stages/s3-partner.js';
import { partner4 } from './stages/s4-partner.js';
import { partner5 } from './stages/s5-partner.js';
import { partner6 } from './stages/s6-partner.js';
const MINDS = [partner1, partner2, partner3, partner4, partner5, partner6];

export class Partner {
  /** lead: 먼저 나서는 성격. 사람과 할 때는 false 라서 사람에게 맞춘다 (true 는 봇끼리 시험할 때) */
  constructor(who, lead = false) { Object.assign(this, { who, lead, t: 0, mem: {}, skillAt: 0, jumpAt: 0, still: 0, say: '', sayT: 0 }); }

  think(g, dt) {
    const me = this.me = g.players[this.who]; this.ot = g.players[other(this.who)]; this.g = g; this.w = g.world; this.s = g.world.s; this.pig = this.who === 'pig';
    this.t += dt; this.dt = dt; this.want = ''; this.free = false;
    // 가려는데 제자리면 무언가에 막힌 것이다
    const moved = Math.hypot(me.x - (this.px ?? me.x), me.z - (this.pz ?? me.z)); this.still = this.going && !me.dead && moved < dt * 1.2 ? this.still + dt : 0; this.px = me.x; this.pz = me.z; this.going = false;
    const inp = me.dead ? this.stay() : MINDS[g.stage - 1](this) || this.stay();
    if (this.want) { this.say = this.want; this.sayT = this.t + .8; } else if (this.t > this.sayT) this.say = '';
    if (!me.dead && g.world.fight && !this.free) this.dodge(inp);
    return inp;
  }
  // ── 기본 동작 ──
  stay(o) { return { mx: 0, mz: 0, jump: true, jumpP: false, skillP: false, emoteP: false, ...o }; }
  near(q, r) { return dist2(this.me, q) < r; }
  /** 스킬을 gap 초에 한 번만 누른다 */
  tap(ok, gap = .6) { if (!ok || this.t < this.skillAt) return false; this.skillAt = this.t + gap; return true; }
  hop(ok, gap = .3) { if (!ok || this.t < this.jumpAt) return false; this.jumpAt = this.t + gap; return true; }
  /** (x, z) 밑에 디딜 곳이 있는지 */
  floor(x, z, down = 1.3) { const y = this.me.y, r = BODY[this.who].r * .5; return this.w.solids.some(s => s.on && Math.abs(x - s.x) < s.hx + r && Math.abs(z - s.z) < s.hz + r && topAt(s, x) > y - down && topAt(s, x) < y + .5); }
  /** 걸어간다. 낭떠러지에서는 뛰고(drop 이면 그냥 내려간다), 막히면 뛰어오른다 */
  go(x, z, { drop, ...o } = {}) {
    const p = this.me, dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz), k = d < .12 ? 0 : Math.min(1, d * 2), i = { ...this.stay(), mx: d ? dx / d * k : 0, mz: d ? dz / d * k : 0, ...o };
    this.going = d > .5; if (p.fly) return i;
    if (p.ride) { const a = .45; if (!drop && d > a + .4 && !this.floor(p.x + dx / d * a, p.z + dz / d * a)) i.jumpP = true; else if (this.still > .22) i.jumpP = this.hop(true, .5); }
    else if (!this.pig && !drop && p.jumps === 1 && p.vy < -1.5 && d > .8 && !this.floor(p.x + dx / d * .9, p.z + dz / d * .9, 3)) i.jumpP = this.hop(true);
    return i;
  }
  /** t 를 바라보고 서서, 조준이 맞고 ok 이면 던진다 */
  shoot(t, ok = true, gap = .5) {
    const p = this.me, dx = t.x - p.x, dz = t.z - p.z, d = Math.hypot(dx, dz) || 1, face = (Math.sin(p.yaw) * dx + Math.cos(p.yaw) * dz) / d > .85, a = this.g.aim(p);
    return this.stay({ ...(face ? {} : { mx: dx / d * .25, mz: dz / d * .25 }), skillP: this.tap(ok && face && !!a && (!t.id || a.id === t.id), gap) });
  }
  target(id) { return this.w.targets(this.me).find(t => t.id === id); }
  /** 사람을 따라다니되 발밑이 이어진 곳까지만 */
  idle(gap = 3) { const o = this.ot, d = dist2(this.me, o); if (d < gap + 1 || o.dead) return this.stay(); const k = (d - gap) / d, x = this.me.x + (o.x - this.me.x) * k, z = this.me.z + (o.z - this.me.z) * k; return this.floor(this.me.x + (x - this.me.x) / d * .8, this.me.z + (z - this.me.z) / d * .8) ? this.go(x, z) : this.stay(); }
  /** 흙공이 떨어질 자리에서 비키고, 충격파는 뛰어넘는다 */
  dodge(i) {
    const p = this.me, b = this.g.balls.find(q => Math.hypot(p.x - q.tx, p.z - q.tz) < 2.5 && q.T - q.a < .9);
    if (b) { let dx = p.x - b.tx, dz = p.z - b.tz; if (Math.hypot(dx, dz) < .2) { dx = 0; dz = 1; } const d = Math.hypot(dx, dz), L = this.w.L, home = Math.hypot(p.x - L.ARENA.x, p.z - L.ARENA.z) > 9 ? 1 : 0; i.mx = dx / d - home * Math.sign(p.x - L.ARENA.x) * .6; i.mz = dz / d - home * Math.sign(p.z - L.ARENA.z) * .6; i.skillP = false; }
    if (this.g.rings.some(q => { const d = dist2(p, q) - q.r; return d > -.2 && d < 1.7; })) { i.jumpP = !!p.ride; if (p.ride) i.skillP = false; }
  }
  /** 보스전 시작: 사람이 올 때까지 앞에서 기다린다 */
  enter(z, deep) { return this.go(this.pig ? -2 : 2, this.lead || this.ot.z < z + 2 ? deep : z + 2.5); }
  /** 엔딩 자리로 */
  finish() { return this.go(this.pig ? -1.3 : 1.3, this.w.L.ARENA.z + 1.5); }
  hurtSnack() { const { me, s, w } = this; if (me.hp > 1) return null; let b = null, bd = 99; w.L.HEALS.forEach((h, i) => { const d = Math.hypot(me.x - h[0], me.z - h[2]); if (s.heals[i] <= 0 && d < bd) { bd = d; b = h; } }); return b && this.go(b[0], b[2]); }
}
export { dist2, clamp };
