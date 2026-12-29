// 연습 짝꿍: 2스테이지 꿀벌 정원
import * as L from './s2-level.js';
import { dist2, clamp } from '../world.js';

const side = p => p.ride?.startsWith('side') ? +p.ride[4] : -1;
export function partner2(a) {
  const { me, ot, s, pig } = a, b = s.boss, [k0, k1, k2] = L.CANNONS;
  if (me.fly) return a.stay();
  if (me.cp === 0) {
    if (!pig) { if (me.ride === 'k0') a.want = '분홍 펌프에서 쿵!'; return a.go(k0.x, k0.z); }
    if (ot.cp === 0) { if (ot.ride !== 'k0') a.want = '왼쪽 꽃에 타!'; return a.go(k0.pump.x, k0.pump.z, { skillP: a.near(k0.pump, .8) && a.tap(ot.ride === 'k0' && dist2(ot, k0) < .7, 1.2) }); }
    if (me.ride === 'k1') a.want = '종을 맞혀 줘!'; return a.go(k1.x, k1.z);
  }
  if (me.cp === 1) {
    if (s.bridge) return bridge(a);
    const mine = side(me), his = side(ot);
    // 돼지가 먼저 건너와 버렸으면 토끼를 태워 주러 되돌아간다
    a.mem.lone = pig && mine >= 0 && his < 0 && !ot.fly && !ot.dead ? (a.mem.lone || 0) + a.dt : 0;
    if (ot.cp === 0) return pig ? a.stay() : a.near({ x: 5, z: -31 }, 1) ? a.shoot({ id: 'b1', ...k1.bell }, ot.ride === 'k1') : a.go(5, -31);
    if (pig) {
      if (mine >= 0) { if (his === mine || a.mem.lone > 1.5) { const x = L.SIDES[mine]; return a.go(x + Math.sign(x) * L.BACK.dx, L.SIDE.z); } return a.go(L.SIDES[mine], L.SIDE.z); }
      if (his >= 0) { if (me.ride === 'k2') a.want = '반대쪽일 때 종을 쏴 줘!'; return a.go(k2.x, k2.z); }
      if (ot.ride !== 'k2') a.want = '가운데 꽃에 타!'; return a.go(k2.pump.x, k2.pump.z, { skillP: a.near(k2.pump, .8) && a.tap(ot.ride === 'k2' && dist2(ot, k2) < .7, 1.2) });
    }
    if (mine >= 0) return a.near({ x: L.SIDES[mine], z: L.SIDE.z }, .9) ? a.shoot({ id: 'b2', ...k2.bell }, ot.ride === 'k2' && L.aimOf(s.t + .15) !== mine && L.aimOf(s.t + 1) !== mine) : a.go(L.SIDES[mine], L.SIDE.z);
    if (me.ride === 'k2') a.want = '펌프에서 쿵!'; return a.go(k2.x, k2.z);
  }
  if (me.cp === 2) return garden(a);
  if (b.st === 'dead') return a.finish();
  if (b.st === 'sleep') return a.enter(-139, -142);
  // 여왕벌: 노려지면 꿀 위에 섰다가 피한다
  const wet = s.nests.findIndex(v => v > .3 && v < 8.4), n = L.NESTS[Math.max(0, wet)], aimed = b.st === 'aim' && b.who === a.who;
  if (b.st === 'stuck' && pig) return a.go(b.x + (me.x > b.x ? 2 : -2), b.z, { skillP: a.near(b, 3.6) && a.tap(true, .4) });
  if (aimed) { a.free = true; if (wet >= 0 && b.t < 1.05) return a.go(n.x * .85, n.z); return a.go(n.x * .3, L.ARENA.z + (n.z - L.ARENA.z) * .3); }
  if (!pig && wet < 0 && (b.st === 'aim' || b.st === 'fly' && b.t > 1.2)) {
    const q = b.who === a.who ? me : ot, t = a.w.targets(me).sort((p, r) => dist2(p, q) - dist2(r, q))[0]; if (t) return a.shoot({ ...t }, true, .7);
  }
  if (b.st === 'aim' && wet >= 0) a.want = '꿀 위로 유인해!';
  return a.hurtSnack() || a.go(clamp(n.x * .3, -4, 4) + (pig ? 1.5 : -1.5), L.ARENA.z + (n.z - L.ARENA.z) * .3);
}
function bridge(a) {
  const { me, s } = a; if (s.by < 1) return a.stay(); if (me.z > -49 && Math.abs(me.x) > 1.8) return a.go(0, -47);
  return Math.abs(me.x) > 2.2 && me.z < -50 ? a.go(0, me.z) : a.go(0, -88);
}
function garden(a) {
  const { me, ot, s, pig } = a;
  if (me.z > -85) return a.go(me.x, -88); if (ot.cp < 2) return a.go(pig ? 0 : 3, -88);
  if (s.gateOpen) { if (me.ride === 'tulip') a.want = '튤립에 타!'; return s.gate < 1 ? a.stay() : me.z > -112 && Math.abs(me.x) > 1.5 && me.z < -106 ? a.go(0, me.z) : a.go(me.z > -111 ? 0 : pig ? -.8 : .8, me.z > -109 ? -110 : -118); }
  const st = s.guards.findIndex(q => q.st === 1), i = st >= 0 ? st : s.guards.findIndex(q => q.st !== 2), q = s.guards[i], w = i ? { x: -3, z: -100 } : { x: 3, z: -92 };
  if (pig && q.st === 1) return a.go(q.x + (me.x > q.x ? 1.6 : -1.6), q.z, { skillP: a.near(q, 2.8) && a.tap(true, .5) });
  if (pig) { a.want = '벌집을 떨어뜨려 줘!'; return a.go(w.x + 1.5, w.z); }
  return !a.near(w, 1) ? a.go(w.x, w.z) : a.shoot({ id: 'h' + i, ...L.GUARDS[i].hive }, q.st === 0 && !s.hives[i] && dist2(ot, L.GUARDS[i]) < 14);
}
