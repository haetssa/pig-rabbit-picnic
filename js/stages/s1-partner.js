// 연습 짝꿍: 1스테이지 소풍 언덕
import * as L from '../level.js';
import { dist2, clamp } from '../world.js';

const ROUTE = [[1, -106], [1.2, -112], [-2.5, -118], [-6.5, -124], [-6.8, -129], [-4, -136], [0, -140], [0, -152]];
export function partner1(a) {
  const { me, ot, s, pig } = a, b = s.boss, side = pig ? -1 : 1;
  if (me.cp === 0) return ot.z > me.z + 5 && !a.lead ? a.stay() : a.go(clamp(me.x, -4, 4), -15);
  if (me.cp === 1) {
    if (s.liftOn) return lift(a);
    if (pig) {
      const on = ot.ride === 'seesaw', x = (on ? -Math.sign(ot.x || 1) : -1) * 3.3;
      if (ot.cp >= 2) { a.want = '종을 맞혀 줘!'; return a.go(7, -25); }
      if (me.z > -25 && Math.abs(me.x - x) > 1) return a.go(x, -24);
      if (!on) a.want = '시소 반대쪽에 타!'; return a.go(x, -27.5, { skillP: a.tap(on && Math.abs(ot.x) > 1.5 && Math.abs(me.x - x) < .5 && me.ride === 'seesaw' && s.tilt * x > .8 * Math.abs(x), 1.2) });
    }
    if (me.y > 3) return a.go(0, -36);
    const x = (ot.ride === 'seesaw' && Math.abs(ot.x) > .5 ? -Math.sign(ot.x) : 1) * 3.2; if (me.ride === 'seesaw') a.want = '반대쪽에서 쿵!';
    return me.ride !== 'seesaw' && me.z > -25 && Math.abs(me.x - x) > 1 ? a.go(x, -24) : a.go(x, -27.5);
  }
  if (me.cp === 2) {
    if (me.ride?.[0] !== 'c' && me.z > -34) return a.go(me.x, -36);
    if (ot.cp < 2) { if (pig || s.liftOn) return a.go(2, -38); return a.near({ x: -4, z: -37 }, 1) ? a.shoot({ id: 'bell', ...L.BELL }) : a.go(-4, -37); }
    if (pig) {
      if (ot.cp < 3) { a.want = me.ride && s.leaf === 1 ? '지금 건너가!' : ''; return a.go(L.PLATES[0].x, L.PLATES[0].z); }
      return spots(a);
    }
    return leaves(a);
  }
  if (me.cp === 3 && !s.gateOpen) {
    if (ot.cp < 3) {
      if (pig) { a.want = s.leaf === 1 ? '지금 건너와!' : ''; return a.go(L.PLATES[1].x, L.PLATES[1].z); }
      if (!a.near({ x: -4, z: -74 }, .8)) return a.go(-4, -74);
      const t = a.w.targets(me).sort((p, q) => (p.w || 0) - (q.w || 0) || q.z - p.z)[0]; if (s.carrots.every(c => c > 5)) a.want = '당근 밟고 건너와!'; return t ? a.shoot({ ...t, id: '' }, true, .32) : a.stay();
    }
    const q = L.PADS[a.who], o = L.PADS[ot.who], here = a.near(q, .8), ready = dist2(ot, o) < 1.8; if (here) a.want = ready ? '같이 누르자!' : '하트 위로 와!';
    return a.go(q.x, q.z, { skillP: here && ready && a.tap(a.lead || s.t - a.w.pads[ot.who] < .45, a.lead ? 2 : .5) });
  }
  if (me.cp <= 5 && !s.docked) return raft(a);
  if (me.cp <= 5) return a.go(side * 2, -165);
  if (b.st === 'dead') return a.finish();
  if (b.st === 'sleep') return a.enter(-168, -171);
  const h = L.HOLES[b.hole], ang = Math.atan2(me.z - h.z, me.x - h.x), at = r => a.go(clamp(h.x + Math.cos(ang) * r, -13, 13), clamp(h.z + Math.sin(ang) * r, -194, -164)), snack = b.st !== 'dizzy' && a.hurtSnack(); if (snack) return snack;
  if (pig) return b.st === 'dizzy' ? { ...at(2.8), skillP: a.near(h, 4) && a.tap(true, .4) } : at(5.5);
  return b.st === 'up' ? a.near(h, 13) ? a.shoot({ id: 'boss', ...h }, b.t > .5) : at(8) : at(7.5);
}
function lift(a) {
  const { me, s } = a, q = L.LIFT; if (me.ride === 'lift') return s.liftY > L.H - .15 ? a.go(q.x, -36) : a.go(q.x, q.z);
  if (me.y > 5) return a.go(me.x, -36); return s.liftY < .3 && (s.liftT < 1.2 || a.near(q, 2.6)) ? a.go(q.x, q.z) : a.go(q.x, -26);
}
/** 발판 줄을 하나씩 건넌다 */
function chain(a, x, zs, id, on, start, end) {
  const { me } = a, i = zs.findIndex((_, i) => me.ride === id + i); if (i >= 0) a.mem.k = i; else if (me.ride) a.mem.k = -1;
  const k = a.mem.k ?? -1, n = k + 1; if (n >= zs.length) return a.go(...end); if (me.ride && k < 0 && (Math.abs(me.x - start[0]) > .5 || me.z > start[1] + .5)) return a.go(...start);
  return me.ride && !on(n) ? a.go(x, k < 0 ? start[1] : zs[k]) : a.go(x, zs[n]);
}
const leaves = a => { if (!a.s.plate) a.want = '저울에 올라가 줘!'; return chain(a, L.LEAF_X, L.LEAVES, 'leaf', () => a.s.leaf > .97 && !!a.s.plate, [4, -47.2], [4, -74]); };
const spots = a => { const all = a.s.carrots.every(c => c > 6); if (!all) a.want = '과녁에 당근 꽂아 줘!'; return chain(a, -6.6, L.SPOTS.map(q => q.z), 'c', n => n ? a.s.carrots[n] > .5 : all, [-6.6, -47.2], [-6.6, -74]); };
function raft(a) {
  const { me, ot, s, pig } = a, r = s.raft, c = v => clamp(v, -2.1, 2.1);
  if (me.ride !== 'raft') return me.ride && me.z > -94 ? a.go(pig ? -1 : 1, -95) : a.go(r.x + (pig ? -1 : 1), r.z);
  if (ot.ride !== 'raft') { a.want = '뗏목에 타!'; return a.go(r.x + (pig ? -1 : 1), r.z); }
  const ox = ot.x - r.x, oz = ot.z - r.z; if (Math.hypot(ox, oz) > 1 && !a.lead) return a.go(r.x + c(ox), r.z + c(oz));   // 사람이 가리키는 쪽에 함께 선다
  const [x, z] = ROUTE.find(q => q[1] < r.z - 1.2) || ROUTE.at(-1); return a.go(r.x + c((x - r.x) * .8 - r.vx * .5), r.z + c((z - r.z) * .8 - r.vz * .5));
}
