// 연습 짝꿍: 6스테이지 눈 산
import * as L from './s6-level.js';
import { BODY } from '../sim.js';
import { dist2, clamp } from '../world.js';

export function partner6(a) {
  const { me, ot, s, pig } = a;
  if (me.cp === 0) return s.sw ? s.by < .97 ? a.stay() : me.z > -24.5 && Math.abs(me.x) > 1.6 ? detour(a, 0, -24) : detour(a, 0, -43) : roll(a, 0, L.SWITCH);
  if (me.cp === 1) return lane(a);
  if (me.cp === 2) return build(a);
  return king(a);
}
/** 눈덩이 i 를 to 쪽으로 함께 민다. 사람이 미는 자리를 보고 반대쪽 옆자리에 붙는다 */
function roll(a, i, to) {
  const { me, ot, w, who } = a, b = w.ball(i), D = dist2(b, to) || 1, dx = (to.x - b.x) / D, dz = (to.z - b.z) / D, big = b.r > L.SOLO, R = b.r + BODY[who].r, near = !ot.dead && dist2(ot, b) < b.r + 4;
  if (!a.lead && !near) { a.want = '눈덩이를 같이 밀자!'; return dist2(me, b) > R + 1.6 ? around(a, b, b.x - dx * (R + .8), b.z - dz * (R + .8), R) : a.stay(); }
  // 진행 방향의 뒤쪽을 0도로 본 각도. 사람 쪽 각도의 반대편으로 간다
  const ang = p => { const x = p.x - b.x, z = p.z - b.z; return Math.atan2(x * -dz + z * dx, -(x * dx + z * dz)); }, his = ang(ot), mine = ang(me), close = near && dist2(ot, b) < b.r + 1.6, sg = close && Math.abs(his) > .12 ? -Math.sign(his) : pig2(a);
  const want = big || close ? sg * clamp(close && Math.abs(his) < 1.3 ? Math.abs(his) : .45, .42, .8) : 0, tx = b.x + (-dx * Math.cos(want) - dz * Math.sin(want)) * R, tz = b.z + (-dz * Math.cos(want) + dx * Math.sin(want)) * R;
  if (big && !close) a.want = '무거워! 같이 밀어 줘!';
  if (Math.abs(mine - want) > .4 || dist2(me, b) > R + .35) return around(a, b, tx, tz, R);
  if (big && !close && !a.lead) return a.stay();
  return a.go(me.x + dx * 2 + (tx - me.x) * 2.5, me.z + dz * 2 + (tz - me.z) * 2.5);
}
const pig2 = a => a.pig ? 1 : -1;
/** 눈덩이를 밀지 않게 빙 돌아서 (x, z) 로 */
function around(a, b, x, z, R) {
  const { me } = a, dx = x - me.x, dz = z - me.z, d = Math.hypot(dx, dz) || 1, t = clamp(((b.x - me.x) * dx + (b.z - me.z) * dz) / d, 0, d), cx = me.x + dx / d * t - b.x, cz = me.z + dz / d * t - b.z;
  if (Math.hypot(cx, cz) > R - .12 || t <= .05) return a.go(x, z);
  const A = Math.atan2(me.x - b.x, me.z - b.z), B = Math.atan2(x - b.x, z - b.z), e = Math.atan2(Math.sin(B - A), Math.cos(B - A)), n = A + clamp(e, -.7, .7), k = R + .45; return a.go(b.x + Math.sin(n) * k, b.z + Math.cos(n) * k);
}
function lane(a) {
  const { me, ot, s, pig } = a, x = pig ? -L.LANE.x : L.LANE.x, open = i => s.ice >> i & 1, B = L.BLOCKS;
  if (me.z > -51 && Math.abs(me.x - x) > .7) return a.go(x, -49.5);
  const mine = B.findIndex((q, i) => !open(i) && q.side === (pig ? -1 : 1)), his = B.findIndex((q, i) => !open(i) && q.side === (pig ? 1 : -1)), wall = mine < 0 ? -999 : B[mine].z;
  if (pig && his >= 0 && B[his].pad > wall) { const z = B[his].pad; if (Math.abs(me.z - z) < 1.1 && Math.abs(me.vz) < 2) return a.go(x, z, { skillP: a.tap(true, .8) }); return slide(a, x, z); }
  if (!pig && his >= 0 && me.z < B[his].z + 9 && me.ride) return a.shoot({ id: 'b' + his, x: -L.LANE.x, z: B[his].z }, true, .6);
  if (mine >= 0 && me.z < wall + 5) a.want = pig ? '고드름을 맞혀 줘!' : '눈꽃 발판에서 쿵!';
  return slide(a, x, mine >= 0 ? wall + 1.7 : -99);
}
/** 얼음 위에서는 속도를 보고 미리 멈춘다 */
function slide(a, x, z) { const { me } = a, k = a.w.grip(me) < 1 ? .32 : 0, i = a.go(x, z), dx = x - me.x - me.vx * k, dz = z - me.z - me.vz * k, d = Math.hypot(dx, dz); if (!k) return i; const q = Math.min(1, d * 1.5) / (d || 1); return { ...i, mx: dx * q, mz: dz * q }; }
function build(a) {
  const { me, ot, s, w, pig } = a;
  if (ot.cp < 2) return a.go(pig ? -2 : 2, -98.5);
  if (s.gateOpen) return s.gate < .97 ? a.stay() : detour(a, clamp(me.x, -7, 7), -133);
  if (!s.body) return roll(a, 1, L.BODY_AT);
  if (!s.head) { if (!a.lead && dist2(ot, w.ball(2)) < 3.5) { a.want = '널빤지 왼쪽 끝에 올려 줘!'; return detour(a, 5.7, -115.5); } if (!a.lead && dist2(ot, L.SPRING_PAD) > 4 && pig) { a.want = '작은 눈덩이를 널빤지로!'; return detour(a, 5.7, -115.5); } return a.lead && ot.z > -99 ? a.stay() : head(a); }
  if (s.head === 1) { if (!pig) { a.want = '널빤지 끝에서 쿵!'; return detour(a, 0, -113); } const q = L.SPRING_PAD; return { ...detour(a, q.x, q.z), skillP: a.near(q, .9) && a.tap(true, 1) }; }
  if (s.head === 3 && !pig) return a.shoot({ id: 'nose', ...L.BODY_AT }); if (s.head === 3) a.want = '당근 코를 달아 줘!'; return a.stay();
}
/** 작은 눈덩이는 혼자서도 민다. 몸통을 피해 오른쪽으로 돌아 넣는다 */
function head(a) {
  const { me, w, who } = a, b = w.ball(2), to = b.z > -114 && b.x < 2 ? { x: 4, z: -112 } : L.SPRING, D = dist2(b, to) || 1, dx = (to.x - b.x) / D, dz = (to.z - b.z) / D, R = b.r + BODY[who].r, x = b.x - dx * R, z = b.z - dz * R;
  if (Math.hypot(me.x - x, me.z - z) > .5) return around(a, b, x, z, R); return a.go(me.x + dx * 2 + (x - me.x) * 2.5, me.z + dz * 2 + (z - me.z) * 2.5);
}
/** 놓여 있는 눈덩이를 돌아서 */
function detour(a, x, z) { const { me, w, s, who } = a; for (const i of [0, 1, 2]) { if (i === 2 && s.head > 1) continue; const b = w.ball(i), R = b.r + BODY[who].r, i2 = around(a, b, x, z, R), g = a.go(x, z); if (i2.mx !== g.mx || i2.mz !== g.mz) return i2; } return a.go(x, z); }
function king(a) {
  const { me, ot, s, w, pig } = a, b = s.boss; if (b.st === 'dead') return a.finish(); if (b.st === 'sleep') return a.enter(-134.5, -137);
  const snack = a.hurtSnack(); if (snack) return snack; if (!w.live(3)) return a.idle(4);
  const q = w.ball(3); if (q.r < L.NEED) { // 넓은 쪽으로 왔다 갔다 굴린다
    const m = a.mem; if (!m.to || dist2(q, m.to) < 1.4) m.to = q.z < -142 ? { x: clamp(-q.x, -4, 4), z: -137 } : { x: q.x > 0 ? -5 : 5, z: -146.5 };
    // 사람이 먼저 밀고 있으면 그 방향을 따른다
    if (!a.lead && dist2(ot, q) < q.r + 1.3 && Math.hypot(ot.ix, ot.iz) > .3) { const d = dist2(ot, q) || 1; let x = q.x + (q.x - ot.x) / d * 5, z = q.z + (q.z - ot.z) / d * 5; m.to = { x: clamp(x, -9, 9), z: clamp(z, -148, -136) }; }
    return roll(a, 3, m.to);
  }
  a.mem.to = null; const d = dist2(q, b) || 1, dx = (q.x - b.x) / d, dz = (q.z - b.z) / d, R = q.r + 1.1, x = q.x + dx * R, z = q.z + dz * R, set = Math.hypot(ot.x - x, ot.z - z) < 1.7;
  if (pig) { a.want = b.look ? '' : '대장에게 당근!'; if (!a.near({ x, z }, .7)) return around(a, q, x, z, q.r + BODY.pig.r); return { ...a.go(x, z), skillP: a.tap(b.look > .7, 1) }; }
  if (b.look) { a.want = '지금이야, 쿵!'; return a.stay(); } if (!set) a.want = '눈덩이 뒤에 서 줘!';
  const side = { x: q.x + (q.x > 0 ? -3.5 : 3.5), z: q.z + 2 }; if (!a.near(side, 2)) return around(a, q, side.x, side.z, q.r + BODY.rabbit.r);
  return b.st === 'play' && !b.bored ? a.shoot({ id: 'king', ...b }, set, .6) : a.stay();
}
