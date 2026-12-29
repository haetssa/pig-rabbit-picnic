// 연습 짝꿍: 5스테이지 버섯 동굴
import * as L from './s5-level.js';
import { clamp } from '../world.js';

const M = L.MIRRORS, range = (i, n) => Array.from({ length: n }, (_, k) => i + k);
const PATHS = { A: range(0, 4), R: range(4, 3), L: range(7, 5), C: range(12, 5), D: range(17, 2) };
export function partner5(a) {
  const { me, ot, s, w } = a, b = s.boss, on = w.plate(ot);
  if (me.cp === 5) return cave(a);
  if (me.cp === 4 && ot.cp >= 4) return door(a);
  if (me.cp === ot.cp && me.cp < 2) {                // 같은 섬: 사람이 거울을 맡으면 건너고, 아니면 내가 비춘다
    const i = me.cp ? 2 : 0, path = me.cp ? PATHS.R : PATHS.A, onCap = me.ride?.[0] === 'p' || !me.ride && a.mem.k >= 0; if (onCap || on === i || a.lead) return cross(a, path, i, me.cp ? { x: 6.5, z: -70 } : { x: 1, z: -40 });
    a.want = ot.ride?.[0] === 'p' ? '' : '버섯을 밟고 건너가!'; return hold(a, i, path);
  }
  if (me.cp > ot.cp) { const [i, path] = { 1: [1, PATHS.A], 2: [3, PATHS.L], 3: [4, PATHS.C], 4: ot.cp === 3 ? [5, PATHS.D] : [5, PATHS.C] }[me.cp]; a.want = ot.ride?.[0] === 'p' ? '' : '버섯을 밟고 건너와!'; return hold(a, i, path); }
  const [i, path, end] = { 0: [1, PATHS.A, { x: 1, z: -40 }], 1: [3, PATHS.L, { x: -6.5, z: -84 }], 2: [4, PATHS.C, { x: 2, z: -103 }], 3: [5, PATHS.D, { x: -4, z: -103 }] }[me.cp]; return cross(a, path, i, end);
}
const press = (a, i, want) => a.near(M[i], .8) && a.s.aim[i] !== want ? a.pig ? a.go(M[i].x, M[i].z, { skillP: a.tap(true, .8) }) : a.stay({ skillP: a.tap(true, .45) }) : a.go(M[i].x, M[i].z);
/** 거울을 맡아, 짝꿍이 서 있는 버섯과 그다음 버섯을 함께 비춘다 */
function hold(a, i, path) {
  const { ot, s } = a, at = path.findIndex(k => ot.ride === 'p' + k), m = M[i].aims; if (at >= 0) a.mem.his = at; else if (ot.ride || ot.dead) a.mem.his = -1; const k = a.mem.his ?? -1;
  const ok = v => (k < 0 || v.includes(path[k])) && (k + 1 >= path.length || v.includes(path[k + 1])); return press(a, i, ok(m[s.aim[i]]) ? s.aim[i] : Math.max(0, m.findIndex(ok)));
}
function cross(a, path, i, end) {
  const { me, s, w } = a, at = path.findIndex(k => me.ride === 'p' + k); if (at >= 0) a.mem.k = at; else if (me.ride) a.mem.k = -1;
  const k = a.mem.k ?? -1, cur = k < 0 ? null : L.SHROOMS[path[k]], n = path[k + 1], q = n === undefined ? end : L.SHROOMS[n], lit = n === undefined || s.lit >> n & 1 && w.plate(a.ot) === i && M[i].aims[s.aim[i]].includes(n);
  if (!me.ride) return a.go(q.x, q.z); if (!lit) a.want = w.plate(a.ot) === i ? '빛을 돌려 줘!' : '거울로 비춰 줘!';
  if (!cur) { const o = L.ISLANDS.find(o => me.ride === 'is' + o.id); if (!o) return a.stay(); const x = clamp(q.x, o.x - o.hx + .6, o.x + o.hx - .6), z = q.z > me.z ? o.z0 - .5 : o.z1 + .5; return !a.near({ x, z }, .5) ? a.go(x, z) : lit ? a.go(q.x, q.z, { jumpP: true }) : a.stay(); }
  return lit ? a.go(q.x, q.z, Math.max(Math.abs(me.x - cur.x), Math.abs(me.z - cur.z)) > 1.2 ? { jumpP: true } : {}) : a.go(cur.x, cur.z);
}
/** 두 거울 중 사람이 없는 쪽 */
const pick = (a, l) => { const o = a.w.plate(a.ot); return o === l ? l + 1 : o === l + 1 ? l : a.near(M[l], 1.6) ? l : a.near(M[l + 1], 1.6) ? l + 1 : a.pig ? l : l + 1; };
function door(a) {
  const { me, ot, s, w } = a; if (s.gateOpen) return s.gate < 1 ? a.stay() : a.go(clamp(me.x, -7, 7), -125.5);
  const i = pick(a, 6), o = w.plate(ot), open = k => !(s.cry >> k & 1), his = o >= 6 && o < 8 ? s.aim[o] : -1, first = [0, 1, 2].find(open), want = a.lead || his < 0 ? first : open(his) ? his : [1, 2].map(k => (his + k) % 3).find(open); if (o < 6) a.want = '다른 거울에 올라가!'; else if (his !== want) a.want = '같은 수정을 비추자!';
  return press(a, i, want);
}
function cave(a) {
  const { me, ot, s, w, pig } = a, b = s.boss; if (b.st === 'dead') return a.finish(); if (b.st === 'sleep') return a.enter(-127, -130);
  if (b.st === 'down') { const q = L.PERCH[b.at], done = b.got & (pig ? 1 : 2); if (done) return a.stay(); if (!pig) return a.shoot({ id: 'bat', ...q }); return a.go(q.x, q.z + 1.8, { skillP: a.near(q, 3.6) && a.tap(true, .5) }); }
  const snack = a.hurtSnack(); if (snack) return snack;
  // 혼자 비추면 박쥐가 달아나므로, 사람의 빛이 닿을 때까지는 한 칸 옆을 비추며 기다린다
  const o = w.plate(ot), ready = a.lead || o >= 8 && s.aim[o] === b.at; if (!ready) a.want = o >= 8 ? '박쥐를 비춰 줘! 나도 맞출게' : '다른 거울에 올라가!';
  return press(a, pick(a, 8), ready ? b.at : (b.at + 2) % 3);
}
