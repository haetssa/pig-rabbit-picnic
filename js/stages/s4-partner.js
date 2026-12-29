// 연습 짝꿍: 4스테이지 해변
import * as L from './s4-level.js';
import { needHigh } from './s4-hints.js';
import { dist2, clamp } from '../world.js';

export function partner4(a) {
  const { me, ot, s, pig } = a, b = s.boss;
  if (me.cp < 2) return lanes(a);
  if (me.cp === 2) return ot.cp < 2 ? serve(a, 2) || a.stay() : waves(a);
  if (me.cp === 3) {
    if (s.gateOpen) return s.gate < 1 || ot.cp < 3 ? a.stay() : a.go(clamp(me.x, -6, 6), -159);
    if (me.z > -135) return a.go(me.x, -138);
    if (pig) { a.want = s.rt < L.MARK[0] ? '물을 틀어 줘!' : s.rt > L.MARK[1] ? '물을 잠가 줘!' : ''; return a.go(L.TUBE.pad.x, L.TUBE.pad.z, { skillP: a.near(L.TUBE.pad, 1.2) && a.tap(s.pt < L.MARK[0] + .02, .9) }); }
    a.want = s.pt < L.MARK[0] ? '펌프에서 쿵!' : ''; const q = { x: 4.5, z: -146 }, mid = .67; return a.near(q, 1) ? a.shoot({ id: 'tap', ...L.TUBE.tap }, s.tap ? s.rt > mid - .13 : s.rt < L.MARK[0], .6) : a.go(q.x, q.z);
  }
  if (b.st === 'dead') return a.finish();
  if (b.st === 'sleep') return a.enter(-161, -164);
  if (b.st === 'tide') { const mine = L.ROCKS.map(([x, z]) => ({ x, z })).sort((p, q) => dist2(me, p) + (dist2(ot, p) < 2.5 ? 6 : 0) - dist2(me, q) - (dist2(ot, q) < 2.5 ? 6 : 0))[0]; return a.go(mine.x, mine.z); }
  if (b.st === 'aim' || b.st === 'roll') { const n = Math.sin(b.a), c = Math.cos(b.a), k = (me.x - b.x) * c - (me.z - b.z) * n > 0 ? 1 : -1, x = me.x + c * k * 4, z = me.z - n * k * 4, out = Math.abs(x) > 12.5 || z < -184 || z > -158; return a.go(me.x + c * k * (out ? -5 : 4), me.z - n * k * (out ? -5 : 4)); }
  const t = Math.atan2(me.x - b.x, me.z - b.z), at = r => a.go(clamp(b.x + Math.sin(t) * r, -12, 12), clamp(b.z + Math.cos(t) * r, -184, -159));
  if (b.st === 'tired') return pig ? { ...at(2.8), skillP: a.near(b, 4) && a.tap(true, .5) } : (a.want = '쿵 해서 뒤집어 줘!', at(6));
  if (b.st === 'flip') return pig ? (a.want = '배를 맞혀!', at(5)) : a.shoot({ ...b, id: 'belly' }, true, .5);
  return a.hurtSnack() || at(6.5);
}
/** 짝꿍 길의 물을 맞춰 준다. 맞춰 줄 것이 없으면 null */
function serve(a, i) {
  const { me, ot, s, pig, mem } = a, need = ot.ride || mem.need === undefined ? needHigh(ot) : mem.need; if (need !== mem.need) { mem.need = need; mem.since = a.t; }   // 뛰는 동안에는 생각을 바꾸지 않는다
  if (ot.dead || ot.cp >= 2 || !!(pig ? s.tr : s.tl) === need || a.t - mem.since < .5) return null;
  if (pig) { const q = L.PADS[i]; return a.go(q.x, q.z, { skillP: a.near(q, 1.1) && a.tap(true, 1) }); }
  const low = me.y < -2, v = L.VALVES.map((q, i) => ({ id: 'v' + i, ...q })).find(q => q.z < me.z - 1.5) || { id: 'v2', ...L.VALVES[2] }, spot = i === 2 ? { x: 5, z: -56.5 } : { x: 5, z: i ? -33 : -12.5 };
  return low || a.near(spot, 1.2) ? a.shoot(v, true, 1) : a.go(spot.x, spot.z);
}
function lanes(a) {
  const { me, ot, s, pig, mem } = a, x = pig ? -L.LANE : L.LANE, high = pig ? s.tl : s.tr, wl = pig ? s.wl : s.wr, ask = h => { if (!!high !== h) a.want = h ? '밀물 부탁해!' : '썰물 부탁해!'; };
  if (me.cp === 0 && me.ride === 'isA') {
    if (me.z > -10 && Math.abs(me.x - x) > .7) return a.go(x, Math.max(me.z, 1)); ask(true);
    return serve(a, 0) || (high && wl > .98 ? a.go(x, -31) : a.go(x, -12.5));
  }
  if (me.cp === 0) return me.ride && wl < .98 ? a.go(x, L.FLOATS[0].z) : a.go(x, -31);
  if (/^f.1/.test(me.ride)) { ask(true); return wl > .98 ? a.go(x, -57) : (!pig && serve(a, 1)) || a.go(x, L.FLOATS[1].z); }
  if (me.y < -2) return a.go(x, L.FLOATS[1].z);
  if (me.z < -45) return a.go(x, -57);
  // 가운데 쉼터: 짝꿍을 먼저 챙기고, 짝꿍이 아래에 있을 때는 위에서 기다린다
  ask(false); const job = serve(a, 1); if (job) return job; const below = ot.cp < 2 && ot.y < -2;
  return !high && wl < .02 && !(pig && below) ? a.go(x, L.FLOATS[1].z, { drop: true }) : a.go(L.PADS[1].x * (pig ? 1 : -.77), -33);
}
function waves(a) {
  const { me, ot, s, w, pig } = a; if (s.calm || ot.cp >= 3) return a.go(clamp(me.x, -6, 6), -138);
  const u = L.sinceWave(s.t, me.z), hid = L.HIDE.findIndex(q => Math.abs(me.x - q.x) < 2.6 && me.z > q.z - .2 && me.z < q.z + 4), home = me.z > -66.2, mine = i => (i % 2 === 0) === pig;
  // 자기 몫의 가림막을 만든다. 파도가 막 지나간 직후에 다시 세우면 짝꿍 앞을 막으니 조금 기다린다
  const make = i => { const q = L.HIDE[i], side = pig ? -.8 : .8, i2 = a.go(q.x + side, q.z + 1.9); if (s.up >> i & 1 || !mine(i) || hid === i && u < 2.2) return i2; if (pig) i2.skillP = Math.hypot(me.x - q.x, me.z - q.z - 1.9) < 1.5 && a.tap(true, .8); else if (me.z < q.z + 16) { const t = a.target('u' + i), aim = a.g.aim(me); i2.skillP = a.tap(!!t && aim?.id === 'u' + i, .5); if (hid === i && aim?.id !== 'u' + i) return a.shoot(t || { x: q.x, z: q.z }); } return i2; };
  if (me.z > -64) a.mem.to = -1;
  if (home || hid >= 0) {
    const with_ = ot.z < me.z + 5 && !ot.dead, left = ot.z < me.z - 1.2, go = u > .12 && with_ && (a.lead ? u < .7 || u < 1.8 && a.mem.to === hid + 1 : u < (home ? 1.95 : 1.6) && left);
    a.mem.far = !home && !ot.dead && ot.z > me.z + 11 ? (a.mem.far || 0) + a.dt : 0; const far = a.mem.far > 3;
    if (far) return a.stay({ mz: .3, mx: me.x > 0 ? -1 : 1 });                   // 짝꿍만 휩쓸려 갔으면 함께 다시 시작한다
    if (!go || home && !(ot.z < -60)) { if (home) { a.want = ot.z < -60 ? '' : '이쪽이야!'; return a.go(pig ? -1.5 : 0, -65.2); } if (!(s.up >> hid & 1) && !mine(hid)) a.want = pig ? '파라솔 펴 줘!' : '모래벽 세워 줘!'; a.mem.to = -1; return make(hid); }
    a.mem.to = home ? 0 : hid + 1;
  }
  const to = Math.max(0, a.mem.to ?? 0); if (to > 3) return a.go(L.HIDE[3].x, -138);
  if (!mine(to)) a.want = s.up >> to & 1 ? '' : pig ? '파라솔 펴 줘!' : '모래벽 세워 줘!'; return make(to);
}
