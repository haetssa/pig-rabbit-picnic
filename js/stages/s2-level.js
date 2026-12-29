// 2스테이지 꿀벌 정원 배치. 앞쪽은 -z, 위쪽은 +y
import { arc } from '../world.js';
export const H = 6.5, ARENA_Y = 12;

export const ISLANDS = [
  { id: 'A', x: 0, z0: 10, z1: -16, hx: 10, top: 0 },
  { id: 'B', x: 0, z0: -28, z1: -50, hx: 10, top: H },
  { id: 'C', x: 0, z0: -84.4, z1: -122, hx: 11, top: H },
  { id: 'D', x: 0, z0: -133, z1: -159, hx: 14, top: ARENA_Y },
];
export const HEDGES = [                              // x, z, 반폭x, 반폭z, 바닥높이
  [-9.6, -3, .4, 13, 0], [9.6, -3, .4, 13, 0], [0, 9.6, 9.2, .4, 0],
  [-9.6, -39, .4, 11, H], [9.6, -39, .4, 11, H],
  [-10.6, -103, .4, 18.6, H], [10.6, -103, .4, 18.6, H],
  [-13.6, -146, .4, 13, ARENA_Y], [13.6, -146, .4, 13, ARENA_Y], [0, -158.6, 13.2, .4, ARENA_Y],
];
export const SPAWN = [[4, 0], [-34, H], [-88, H], [-137, ARENA_Y]];

// 꽃 대포. pump: 돼지가 쿵 하면 발사, bell: 건너편에서 토끼가 당근으로 맞히면 발사 (토끼가 from 보다 앞에 있어야 보인다)
export const CANNONS = [
  { x: -4, y: .4, z: -12, to: [{ x: -4, y: H, z: -33 }], apex: 12, pump: { x: 0, z: -12 } },
  { x: 5, y: .4, z: -12, to: [{ x: 5, y: H, z: -33 }], apex: 12, bell: { x: 5, y: 3.4, z: -13.6 }, from: -28 },
  { x: 0, y: H + .4, z: -46, to: [{ x: -7, y: H, z: -67.2 }, { x: 7, y: H, z: -67.2 }], apex: 13, pump: { x: 5, z: -45 }, bell: { x: 0, y: H + 3.4, z: -47.6 }, from: -60 },
];
export const TURN = 2.4;                             // 도는 대포가 방향을 바꾸는 간격(초)
export const aimOf = t => Math.floor(t / TURN) % 2;
export const SIDES = [-7, 7], SIDE = { z: -67.2, hx: 2.2, hz: 2.4 };   // 양옆 꽃섬
export const BACK = { dx: 2.9, r: .7 };              // 꽃섬 바깥쪽의 되돌아오는 새싹
export const BRIDGE = { hx: 2.5, z0: -50, z1: -84.4 };

export const GUARDS = [{ x: -4.5, z: -96, r: 3.2 }, { x: 4.5, z: -105, r: 3.2 }].map(g => ({ ...g, hive: { x: g.x, z: g.z - g.r } }));
export const GATE_Z = -113;
export const TULIP = { x: 0, z: -118, r: 1.9 };
export const HIVE_Y = 5, DROP = .5;                  // 벌집이 매달린 높이, 떨어지는 시간
export const PUD_R = 2.8, PUD_END = 9.5, REGROW = 13;

export const ARENA = { x: 0, z: -146 };
export const NESTS = [[-7.5, -140.5], [7.5, -140.5], [-7.5, -151.5], [7.5, -151.5]].map(([x, z]) => ({ x, z }));
export const HEALS = [[0, ARENA_Y + 1, -136], [-11.5, ARENA_Y + 1, -146], [11.5, ARENA_Y + 1, -146]];
export const HEAL_WAIT = 15;

const along = (c, k, to = c.to[0]) => {              // 날아가는 길 위의 한 점
  const v = arc(c, to, c.apex), t = v.T * k, up = v.vy / 32;
  return [c.x + v.vx * t, (t < up ? c.y + v.vy * t - 16 * t * t : c.apex - 18.4 * (t - up) ** 2) + .7, c.z + v.vz * t];
};
export const BERRIES = [
  [-6, 1, 1], [6, 1, -4], [-8, 1, -14],
  along(CANNONS[0], .5), along(CANNONS[1], .5),
  [-8, H + 1, -30], [8, H + 1, -48],
  along(CANNONS[2], .5), along(CANNONS[2], .5, CANNONS[2].to[1]),
  [-7, H + 1, -65.6], [7, H + 1, -65.6],
  [0, H + 1, -60], [0, H + 1, -75],
  [8.5, H + 1, -89], [-8.5, H + 1, -109],
];
