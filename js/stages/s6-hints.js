import * as L from './s6-level.js';
import { dist2 } from '../world.js';
const side = (from, to) => { const dx = to.x - from.x, dz = to.z - from.z; return Math.abs(dx) > Math.abs(dz) * .6 ? dx > 0 ? '오른쪽 앞으로' : '왼쪽 앞으로' : '앞으로'; };
export function hint6(g, who) {
  const w = g.world, me = g.players[who], s = w.s, b = s.boss, pig = who === 'pig', ot = g.players[pig ? 'rabbit' : 'pig'];
  if (s.win || me.dead) return '';
  if (me.cp === 3) {
    if (b.st === 'dead') return '눈 축제예요! 가운데로 함께 모여요 ♥';
    if (b.st === 'sleep') return ot.cp === 3 ? '둘이 함께 앞으로!' : '짝꿍을 기다려요';
    if (b.st === 'hurt') return '명중! 잘했어요!';
    if (s.kick) return '굴러간다!';
    if (me.hp < 3 && s.heals.some(v => v <= 0)) return '다쳤을 땐 커다란 딸기를 먹어요. 하트가 차요 ♥';
    if (s.gone) return '새 눈덩이가 곧 떨어져요';
    if (s.r3 < L.NEED) return s.r3 > L.SOLO ? '무거워졌어요! 둘이 같은 쪽에서 함께 밀어요' : '눈덩이를 이리저리 굴려서 크게 키워요';
    if (pig) return b.look ? '지금! 눈덩이 뒤에서 [S] 쿵! 대장에게 굴려요' : '대장을 보고 눈덩이 뒤에 서요. 토끼가 당근을 주면 쿵!';
    return b.look ? '대장이 한눈파는 중! 돼지야, 지금이야!' : '돼지가 눈덩이 뒤에 서면 대장에게 [S] 당근!';
  }
  if (me.cp === 2 && ot.cp >= 2) {
    if (s.gateOpen) return '눈사람 친구가 문을 열어 줬어요! 앞으로!';
    if (!s.body) return s.r1 > L.SOLO ? '무거워요! 큰 눈덩이를 둘이 함께 앞쪽 동그라미까지 밀어요' : '왼쪽 눈덩이를 굴려 키워서 앞쪽 동그라미에 놓아요. 눈사람 몸통이에요';
    if (!s.head) return '몸통 완성! 작은 눈덩이를 오른쪽 널빤지 끝에 올려요';
    if (s.head === 1) return pig ? '널빤지 반대쪽 끝에서 [S] 쿵! 머리를 튕겨 올려요' : '돼지가 널빤지 끝에서 쿵 하면 머리가 튀어 올라요';
    if (s.head === 2) return '슝!';
    return pig ? '토끼가 당근 코를 달아 줄 거예요' : '코가 없네요! 눈사람 얼굴에 [S] 당근!';
  }
  if (me.cp === 2) return '짝꿍이 올 때까지 기다려요';
  if (me.cp === 1) {
    if (me.z > -53) return pig ? '왼쪽 얼음길로 가요. 미끄러우니 살살!' : '오른쪽 얼음길로 가요. 미끄러우니 살살!';
    if (pig === me.x > 0) return pig ? '여긴 토끼 길이에요. 왼쪽 길로 돌아가요' : '여긴 돼지 길이에요. 오른쪽 길로 돌아가요';
    const mine = L.BLOCKS.findIndex((q, i) => !(s.ice >> i & 1) && q.side === (pig ? -1 : 1) && me.z > q.z), his = L.BLOCKS.findIndex((q, i) => !(s.ice >> i & 1) && q.side === (pig ? 1 : -1)), can = his >= 0 && (pig ? mine < 0 || L.BLOCKS[his].pad > L.BLOCKS[mine].z : me.z < L.BLOCKS[his].z + 14);
    if (can) return pig ? '눈꽃 발판에서 [S] 쿵! 토끼 길의 얼음 벽이 부서져요' : '건너편 고드름에 [S] 당근! 돼지 길을 터 줘요';
    return mine >= 0 && me.z < L.BLOCKS[mine].z + 7 ? pig ? '토끼가 고드름을 떨어뜨려 줄 거예요' : '돼지가 쿵 해서 얼음 벽을 깨 줄 거예요' : '미끄러지지 않게 조심조심 앞으로!';
  }
  if (s.sw) return '얼음 다리가 생겼어요! 건너가요';
  if (s.r0 > L.SOLO) return `무거워요! 둘이 같은 쪽에서 밀어야 움직여요. ${side(w.ball(0), L.SWITCH)}!`;
  return dist2(me, w.ball(0)) < 3 ? '눈덩이에 몸을 대고 걸으면 굴러가요. 굴릴수록 커져요!' : '눈덩이를 굴려서 앞쪽 얼음 고리에 넣어요';
}
/** 오래 막혔을 때만 나오는 자세한 설명 */
export const help6 = {
  0: '눈덩이는 미는 사람의 반대쪽으로 굴러가요. 둘이 눈덩이 뒤쪽에 나란히 붙어서 얼음 고리 쪽으로 걸어요. 고리에 닿을 때 충분히 크면 다리가 생겨요',
  1: '얼음에서는 미리 멈춰야 해요. 돼지 길의 고드름은 토끼가 당근으로, 토끼 길의 얼음 벽은 돼지가 눈꽃 발판에서 쿵 해서 열어요',
  2: '큰 눈덩이를 둘이 밀어 동그라미에, 작은 눈덩이는 널빤지 왼쪽 끝에 놓아요. 돼지가 오른쪽 끝에서 쿵 하고, 토끼가 얼굴에 당근을 던지면 완성이에요',
  3: '둘이 함께 앞으로 나아가면 시작돼요',
  boss: '눈덩이를 둘이 크게 키운 뒤, 토끼가 대장에게 당근을 던지면 잠깐 한눈을 팔아요. 그때 돼지가 눈덩이 뒤에서 쿵! 대장이 보고 있을 때 굴리면 빗자루로 쳐내요',
};
