// 모든 스테이지가 함께 쓰는 세계: 발판, 딸기, 회복 딸기, 온라인 동기화. 스테이지는 이것을 이어받아 자기 장치와 보스를 더한다
export const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
export const dist2 = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
export const other = who => who === 'pig' ? 'rabbit' : 'pig';
export const topAt = (s, x) => s.y + s.hy + (s.slope ? s.slope * clamp(x - s.x, -s.hx, s.hx) : 0);
export const G = 32, FALL = 1.15;                // 중력, 떨어질 때 배율

/** 대포: from 에서 to 까지 가장 높은 곳이 apex 인 포물선의 처음 속도 */
export function arc(from, to, apex) {
  const vy = Math.sqrt(2 * G * (apex - from.y)), T = vy / G + Math.sqrt(2 * (apex - to.y) / (G * FALL));
  return { vx: (to.x - from.x) / T, vy, vz: (to.z - from.z) / T, T };
}

export class World {
  /** L: 배치 데이터 { SPAWN, BERRIES, HEALS, HEAL_WAIT, ARENA_Y }, state: 스테이지 고유 상태, smooth: 손님 화면에서 부드럽게 따라갈 숫자 이름들 */
  constructor(L, state, smooth = []) {
    this.L = L; this.smooth = smooth; this.net = null; this.solids = []; this.byId = {};
    this.s = { t: 0, falls: 0, berries: 0, heals: L.HEALS.map(() => 0), win: 0, boss: { st: 'sleep', t: 0, hp: 3 }, ...state };
  }
  add(id, x, y, z, hx, hy, hz, extra) {
    const s = { id, x, y, z, hx, hy, hz, dx: 0, dy: 0, dz: 0, on: true, ...extra };
    this.solids.push(s); this.byId[id] = s; return s;
  }
  move(id, x, y, z) {
    const s = this.byId[id];
    s.dx = x - s.x; s.dy = y - s.y; s.dz = z - s.z; s.x = x; s.y = y; s.z = z;
  }
  ready() { this.pose(); for (const s of this.solids) s.dx = s.dy = s.dz = 0; }

  // ── 스테이지가 채우는 부분 ──
  pose() {}                                         // 상태값 → 충돌 상자 위치
  step() {}                                         // 방장만: 장치와 보스 진행
  hostEvent() {}                                    // 방장만: 행동의 결과 판정
  effect() {}                                       // 모두: 내 캐릭터에게 생기는 일
  localStep() {}                                    // 모두: 내 캐릭터가 부딪히는지
  targets() { return []; }                          // 토끼가 지금 맞힐 수 있는 과녁
  push() {}                                         // 보스 몸통 등에 밀려나기
  slow() { return 1; }                              // 이동 속도 배율
  grip() { return 1; }                              // 발이 땅을 붙잡는 힘. 얼음 위에서는 작다
  checkpoint() { return 0; }
  fall() { return { y: -7, milk: false }; }         // 이보다 아래로 떨어지면 다시 시작
  spawn(cp, side) { const [z, y] = this.L.SPAWN[cp]; return { x: side * 1.8, y: y + 1.2, z }; }
  /** 지금 어느 구간인지 (막힘 힌트용) */
  section({ players: { pig, rabbit } }) { return this.fight ? 'boss' : Math.min(pig.cp, rabbit.cp); }
  get fight() { return this.s.boss.st !== 'sleep' && this.s.boss.st !== 'dead'; }

  /** 방장만 호출: 공용 세계를 h초 진행 */
  hostStep(h, g) {
    const s = this.s, L = this.L, both = [g.players.pig, g.players.rabbit];
    if (!s.win) s.t += h;
    for (let i = 0; i < L.BERRIES.length; i++) {
      if (s.berries >> i & 1) continue;
      const b = L.BERRIES[i];
      for (const p of both)
        if (!p.dead && Math.hypot(p.x - b[0], p.z - b[2]) < 1.35 && Math.abs(p.y + .7 - b[1]) < 1.6) {
          s.berries |= 1 << i; g.emit({ k: 'berry', i, who: p.who }); break;
        }
    }
    // 보스전 회복 딸기
    for (let i = 0; i < L.HEALS.length; i++) {
      if (s.heals[i] > 0) { s.heals[i] = Math.max(0, s.heals[i] - h); continue; }
      const b = L.HEALS[i];
      if (this.fight) for (const p of both) if (!p.dead && p.hp < 3 && Math.hypot(p.x - b[0], p.z - b[2]) < 1.4 && p.y < b[1] + 1) { s.heals[i] = L.HEAL_WAIT; g.emit({ k: 'heal', i, who: p.who }); break; }
    }
    this.step(h, g);
  }

  /** 손님: 방장이 보낸 상태를 부드럽게 따라간다 */
  applySnapshot(n) {
    const s = this.s; this.net = n;
    for (const k in n) if (k !== 't' && k in s && !this.smooth.includes(k)) s[k] = n[k];
    if (Math.abs(n.t - s.t) > .5) s.t = n.t;
  }
  guestStep(h) {
    const s = this.s, n = this.net; if (!n) return;
    const k = 1 - Math.exp(-h * 22);
    if (!s.win) { s.t += h; n.t += h; } s.t += (n.t - s.t) * k * .2;
    for (const f of this.smooth) s[f] += (n[f] - s[f]) * k;
    this.follow(h, k, n);
  }
  follow() {}                                       // 손님: 숫자 하나로 안 되는 것(뗏목 등)
}
