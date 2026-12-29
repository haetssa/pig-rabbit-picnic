// 연습 짝꿍: 3스테이지 장난감 방
import * as L from './s3-level.js';
import { dist2, clamp, other } from '../world.js';

export function partner3(a) {
  const { me, ot, s, pig } = a, b = s.boss;
  if (me.cp === 0) return blocks(a);
  if (me.cp === 1) return me.z > -36 ? a.go(clamp(me.x, -3, 3), -40) : s.fix !== 7 ? blocks(a) : car(a);
  if (me.cp === 2) return gears(a);
  if (b.st === 'dead') return a.finish();
  if (b.st === 'sleep') return a.enter(-121, -124);
  const ang = Math.atan2(me.x - b.x, me.z - b.z), at = (t, r) => a.go(clamp(b.x + Math.sin(t) * r, -12, 12), clamp(b.z + Math.cos(t) * r, -142, -118)), flee = b.st === 'stomp' || b.st === 'hurt';
  if (flee) return at(ang, 6.5);
  if (pig) { if (b.st === 'off' || !b.front) return { ...at(ang, 2.9), skillP: a.near(b, 3.9) && a.tap(true, .6) }; a.want = '등 태엽을 맞혀 줘!'; return a.hurtSnack() || at(ang, 4.5); }
  const snack = b.st === 'walk' && !b.front && a.hurtSnack(); if (snack) return snack;
  let d = b.yaw + Math.PI - ang; d = Math.atan2(Math.sin(d), Math.cos(d)); a.mem.back = Math.abs(d) < .9 ? (a.mem.back || 0) + a.dt : 0; if (!b.front) a.want = '옆에서 쿵 해 줘!';
  return Math.abs(d) < .9 && b.st === 'walk' ? a.shoot({ ...b, id: 'back' }, !!b.front || a.mem.back > 3) : at(ang + clamp(d, -.5, .5), 6.5);
}
function blocks(a) {
  const { me, ot, s, pig } = a;
  if (s.fix === 7) return me.z > -15 && Math.abs(me.x) > .7 && me.ride === 'isA' ? a.go(0, -13) : a.go(0, -40);
  if (pig) return a.go(L.WIND.x, L.WIND.z, { skillP: a.near(L.WIND, .9) && a.tap(s.wind < .25, .7) });      // 다 풀릴 때쯤 다시 감아서 멈춘 틈도 준다
  const i = [0, 1, 2].find(i => !(s.fix >> i & 1)), q = L.BLOCKS[i], from = i && s.fix >> i - 1 & 1 ? { x: 0, z: L.BLOCKS[i - 1].z } : { x: 0, z: -14 }, v = s.wind > .3 ? q.w * L.BLOCK.amp * Math.cos(s.ph[i]) : 0, x = s['b' + i]; if (!s.wind) a.want = '태엽을 감아 줘!';
  if (me.ride === 'isB') return a.shoot({ id: 'b' + i, x: 0, z: q.z }, Math.abs(x + v * .3) < 1.2, .3); if (!a.near(from, .9)) return a.go(from.x, from.z); return a.shoot({ id: 'b' + i, x: 0, z: q.z }, Math.abs(x + v * .3) < 1.2, .3);
}
function car(a) {
  const { me, ot, s, w, pig } = a, x = pig ? -1 : 1, z = s.carZ, need = !s.drum ? 1 : !s.bear ? 3 : 4, n = Math.min(3, need - s.carTo), both = me.ride === 'car' && ot.ride === 'car';
  const seat = () => a.go(x, s.carZ + .6);
  if (s.carTo === 4 && w.parked && me.z < L.stop(4) + 3) return a.go(x, -97);
  if (me.ride === 'led') return s.drum || !pig ? a.go(-.8, L.DRUM.z) : a.go(L.DRUM.x, L.DRUM.z, { skillP: a.near(L.DRUM, 1.2) && a.tap(true, .8) });
  if (me.ride !== 'car') { if (!me.ride) return a.go(Math.abs(me.x) > 3 ? -.8 : x, z); return w.parked && !s.carTo ? me.z > -52 && Math.abs(me.x - x) > .6 ? a.go(x, -51) : a.go(x, z) : a.go(x, -51.5); }
  if (!w.parked || ot.cp >= 2) return seat();
  if (s.carTo === 1 && !s.drum) { if (pig) return a.go(L.DRUM.x, L.DRUM.z); a.want = '왼쪽 북에서 쿵!'; return seat(); }
  if (s.carTo === 3 && !s.bear) { if (pig) { a.want = '곰인형을 맞혀 줘!'; return seat(); } return a.shoot({ id: 'bear', ...L.BEAR }); }
  if (!both) { if (!s.carTo) a.want = '자동차에 타!'; return seat(); }
  if (pig) { const c = n > 0 ? n : 0; if (s.charge === c) a.want = c ? '출발등을 맞혀 줘!' : '출발점으로! 출발등을 맞혀 줘!'; return { ...seat(), skillP: a.tap(s.charge !== c && Math.abs(me.x - x) < .8, .9) }; }
  // 토끼: 칸 수가 맞거나, 돼지가 다 감은 것 같으면 출발시킨다
  if (s.charge !== a.mem.ch) { a.mem.ch = s.charge; a.mem.at = a.t; } const ok = n > 0 ? s.charge === n || s.charge > 0 && a.t - a.mem.at > 3 : a.t - (a.mem.at || 0) > 1.5; if (!ok) a.want = `${n}칸 감아 줘!`;
  return a.shoot({ id: 'go', x: 0, z: z - 1.9 }, ok);
}
function gears(a) {
  const { me, ot, s, pig } = a, g = L.GEARS, spot = pig ? g.pig : { x: 4, z: -110 };
  if (s.gateOpen) return s.gate < 1 ? a.stay() : a.go(clamp(me.x, -7, 7), -119.5);
  if (me.z > -95.5) return a.go(me.x, -97);
  if (ot.cp < 2) return a.go(pig ? -2 : 2, -97);
  if (!a.near(spot, .9)) {                           // 병정이 지나간 틈에 건넌다
    const q = L.SOLDIERS.find(q => me.z > q.z - .5 && me.z < q.z + 3.2), t = s.t; if (q && me.z > q.z + 1.6 && [0, .3, .6].some(d => Math.abs(L.soldierX(q, t + d) - me.x) < 2.8)) return a.go(me.x, q.z + 2.5);
    return a.go(spot.x, spot.z);
  }
  const near = dist2(ot, pig ? { x: 5, z: -110 } : g.pig) < (pig ? 7 : 2); a.want = pig ? '톱니를 맞혀 줘!' : '톱니에서 쿵!';
  return pig ? a.go(spot.x, spot.z, { skillP: near && a.tap(s.jamR > 0 || s.jamP < .3, 1) }) : a.shoot({ id: 'gear', ...g.rabbit }, near && (s.jamP > 0 || s.jamR < .3), 1);
}
