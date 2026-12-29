// 레벨 배치 데이터. 앞쪽(진행 방향)은 -z, 위쪽은 +y.
export const H = 6.5;            // 2구역부터의 땅 높이
export const MILK_Y = 5.4;       // 딸기우유 강 수면

// [이름, x중심, z시작(뒤), z끝(앞), 반폭, 윗면 높이]
export const ISLANDS = [
  { id: 'A', x: 0, z0: 10, z1: -8, hx: 10, top: 0 },
  { id: 'B', x: 0, z0: -11, z1: -32, hx: 10, top: 0 },
  { id: 'C', x: 0, z0: -32, z1: -48, hx: 10, top: H },
  { id: 'D', x: 0, z0: -72, z1: -96, hx: 10, top: H },
  { id: 'E', x: 0, z0: -161, z1: -197, hx: 15, top: H },
];

// 울타리(생울타리): x, z, 반폭x, 반폭z, 바닥높이
export const HEDGES = [
  [-9.6, 1, .4, 9, 0], [9.6, 1, .4, 9, 0], [0, 9.6, 9.2, .4, 0],
  [-9.6, -21.5, .4, 10.5, 0], [9.6, -21.5, .4, 10.5, 0],
  [-9.6, -40, .4, 8, H], [9.6, -40, .4, 8, H],
  [-9.6, -84, .4, 12, H], [9.6, -84, .4, 12, H],
  [-14.6, -179, .4, 18, H], [14.6, -179, .4, 18, H], [0, -196.6, 14.2, .4, H],
];

export const LOG = { x: 0, z: -2, hx: 9.2, hz: .5, h: 1 };       // 첫 점프 연습용 통나무
export const SEESAW = { x: 0, z: -27.5, hx: 4, hz: 1.1, top: .9, slope: .2 };
export const LIFT = { x: 7, z: -30.2, hx: 1.7, hz: 1.7 };
export const BELL = { x: -7.6, y: H + 2.6, z: -41 };

export const PLATES = [{ x: -5, z: -44 }, { x: 5, z: -75 }];      // 돼지 전용 저울
export const LEAF_X = 4;
export const LEAVES = [-51.4, -55.9, -60.4, -64.9, -69.3];
export const SPOTS = [                                            // 당근이 꽂히는 과녁
  { z: -51.4, top: H }, { z: -55.9, top: H + .7 }, { z: -60.4, top: H + 1.2 },
  { z: -64.9, top: H + .7 }, { z: -69.3, top: H },
];
export const SPOT_X = -8.5;
export const CARROT_LIFE = 16;

export const PADS = { pig: { x: -4, z: -82 }, rabbit: { x: 4, z: -82 } };
export const GATE_Z = -86;

export const RAFT = { h: 2.9, top: 6.2, startZ: -99.1, autoZ: -149, dockZ: -157.9, maxX: 9 };
export const ROCKS = [                                            // 쿠키 바위 x, z, 반지름
  [-4.5, -111, 1.8], [5.5, -116, 1.9], [0, -129, 2.2], [-9.5, -141, 1.8], [9.5, -141, 1.8],
];
export const DUCKS = [{ z: -122.5, amp: 7, sp: .7, r: 1.4 }, { z: -146, amp: 6, sp: -.85, r: 1.4 }];
export const duckX = (d, t) => Math.sin(t * d.sp) * d.amp;

export const SPAWN = [[4, 0], [-14, 0], [-35.5, H], [-75, H], [-89.5, H], null, [-164, H]];   // 체크포인트 [z, 높이]. null 은 뗏목 위
export const ARENA_Y = H;
export const ARENA = { x: 0, z: -180 };
export const HOLES = [0, 1, 2, 3, 4].map(i => {
  const a = Math.PI / 2 + i * Math.PI * 2 / 5;
  return { x: ARENA.x + Math.cos(a) * 8, z: ARENA.z - Math.sin(a) * 8 };
});

export const BERRIES = [
  [-5, 1, 1], [5, 1, -5],
  [-7, 1, -17], [7, 1, -15], [-3, 8.2, -29.3], [3, 8.2, -29.3],
  [-8, 7.5, -35], [8, 7.5, -46],
  [4, 7.8, -55.9], [4, 7.8, -64.9], [-6.6, 8.8, -60.4], [-6.6, 7.6, -51.4],
  [8, 7.5, -74], [-8, 7.5, -92], [8, 7.5, -92],
  [-5, 7.1, -105.5], [5, 7.1, -109], [-6, 7.1, -119], [6, 7.1, -127], [-2, 7.1, -136], [3, 7.1, -145], [-6, 7.1, -146],
  [-12, 7.5, -165], [12, 7.5, -165],
];
// 보스전 회복 딸기: 다쳤을 때만 먹을 수 있고, 먹으면 잠시 뒤 다시 자란다
export const HEALS = [0, 1, 2].map(i => { const a = Math.PI / 2 + .628 + i * Math.PI * 2 / 3; return [ARENA.x + Math.cos(a) * 10.5, H + 1, ARENA.z - Math.sin(a) * 10.5]; });
export const HEAL_WAIT = 15;
