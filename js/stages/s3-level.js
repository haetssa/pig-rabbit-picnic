// 3스테이지 장난감 방 배치. 앞쪽은 -z, 위쪽은 +y
export const H = 6, ARENA_Y = H;
export const ISLANDS = [
  { id: 'A', x: 0, z0: 10, z1: -16, hx: 10, top: 0 },
  { id: 'B', x: 0, z0: -34, z1: -54, hx: 10, top: 0 },
  { id: 'C', x: 0, z0: -94.4, z1: -116, hx: 10, top: H },
  { id: 'D', x: 0, z0: -116, z1: -144, hx: 14, top: H },
];
export const HEDGES = [                              // 크레용 울타리: x, z, 반폭x, 반폭z, 바닥높이
  [-9.6, -3, .4, 13, 0], [9.6, -3, .4, 13, 0], [0, 9.6, 9.2, .4, 0],
  [-9.6, -44, .4, 10, 0], [9.6, -44, .4, 10, 0],
  [-9.6, -105, .4, 10.6, H], [9.6, -105, .4, 10.6, H],
  [-13.6, -130, .4, 14, H], [13.6, -130, .4, 14, H], [0, -143.6, 13.2, .4, H],
];
export const SPAWN = [[4, 0], [-38, 0], [-97, H], [-119.5, H]];

// 1. 태엽 블록 다리: 태엽이 도는 동안만 좌우로 움직이고, 가운데(±TOL) 왔을 때 맞히면 고정된다
export const WIND = { x: -5, z: -12 }, WIND_ADD = 3.5, WIND_MAX = 6;
export const BLOCKS = [{ z: -19, w: .5, a: Math.PI / 2 }, { z: -25, w: .6, a: -Math.PI / 2 }, { z: -31, w: .7, a: Math.PI / 2 }];
export const BLOCK = { hx: 2, hz: 2.6, amp: 8.5 }, TOL = 2.2;

// 2. 태엽 자동차: 정거장 0(출발)~4(도착). 쿵 한 번에 한 칸
export const CAR = { hx: 2, hz: 2.2, z0: -57.2, gap: 8.5, rise: H / 4, v: 7 };
export const stop = i => CAR.z0 - CAR.gap * i;
export const carY = z => (CAR.z0 - z) / CAR.gap * CAR.rise;
export const DRUM = { x: -4.9, z: stop(1), y: CAR.rise, r: 1.9 };        // 1번 정거장: 돼지가 쿵
export const BEAR = { x: 6.5, z: stop(3), y: CAR.rise * 3 + 1.8 };       // 3번 정거장: 토끼가 당근
export const WALL_Z = -87;

// 3. 오르골 문과 행진하는 병정
export const SOLDIERS = [{ z: -100, w: .9, a: 0 }, { z: -105, w: -1.1, a: 1.5 }], MARCH = 6.5;
export const soldierX = (q, t) => Math.sin(q.a + t * q.w) * MARCH;
export const GEARS = { pig: { x: -5.5, z: -111 }, rabbit: { x: 5.5, y: H + 3, z: -114.2 } }, JAM = 2.5;
export const GATE_Z = -115;

export const ARENA = { x: 0, z: -130 };
export const HEALS = [[-11.5, H + 1, -122], [11.5, H + 1, -122], [0, H + 1, -141.5]];
export const HEAL_WAIT = 15;
export const BERRIES = [
  [-7, 1, 2], [7, 1, -3], [7, 1, -14], [0, 1.2, -19], [0, 1.2, -25], [0, 1.2, -31],
  [-8, 1, -37], [8, 1, -51], [DRUM.x - 1.6, DRUM.y + 1, DRUM.z], [0, CAR.rise * 1.5 + 1.6, -70], [0, CAR.rise * 2.5 + 1.6, -78.4], [0, CAR.rise * 3.5 + 1.6, -88.5],
  [-8, H + 1, -97], [0, H + 1, -102.5], [8, H + 1, -108], [-12, H + 1, -118], [12, H + 1, -118], [0, H + 1, -118],
];
