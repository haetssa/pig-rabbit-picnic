// 상황에 맞는 한 줄 도움말. [M]=이동 [J]=점프 [S]=스킬 은 각자 조작키로 바뀐다
import { H, PADS } from './level.js';
export function hint(g, who) {
  const me = g.players[who], s = g.world.s, pig = who === 'pig', ot = g.players[pig ? 'rabbit' : 'pig'], z = me.z;
  if (s.win || me.dead) return '';
  if (z > -8) return pig ? '[M] 이동 · [J] 점프 · [S] 엉덩이 쿵!' : '[M] 이동 · [J] 두 번 누르면 2단 점프 · [S] 당근 던지기';
  if (z > -32.4 && me.y < H - .5) {
    if (s.liftOn) return '꽃 승강기를 타고 올라가요!';
    if (pig) return ot.y > 5 ? '토끼가 종을 울려주길 기다려요' : ot.ride === 'seesaw' ? '지금이에요! 시소 반대쪽 끝에서 [S] 쿵!' : '시소 한쪽 끝에 올라가요. 토끼가 반대쪽에 타면 [S] 쿵!';
    return me.y > 3 ? '앞으로! 절벽 위에 착지해요' : '시소의 한쪽 끝에 서 있어요. 돼지가 날려줄 거예요!';
  }
  if (z > -49) {
    if (!s.liftOn) return pig ? '토끼가 종을 울려주길 기다려요' : '종을 바라보고 [S]! 돼지가 탈 승강기를 깨워요';
    if (pig) return ot.z < -71 ? '왼쪽 벽에 꽂힌 당근을 밟고 건너요. 금방 빠지니 서둘러요!' : '하트 저울에 올라서면 잎사귀가 떠올라요. 토끼가 건널 때까지 버텨요!';
    return s.plate ? '지금이에요! 오른쪽 잎사귀를 밟고 건너요' : '돼지가 하트 저울에 올라가야 잎사귀가 떠올라요';
  }
  if (z > -72) return pig ? '당근 끝에서 [J]! 떨어지기 전에 건너요' : '돼지가 저울에서 내려오면 가라앉아요. 빨리!';
  if (z > -87 && !s.gateOpen) {
    if (ot.z > -72) return pig ? '토끼를 기다려요. 저울을 밟으면 잎사귀가 떠올라요' : '뒤돌아서 왼쪽 벽 과녁에 [S]! 당근은 16초 동안 돼지의 발판이 돼요';
    const on = Math.hypot(me.x - PADS[who].x, me.z - PADS[who].z) < 1.8;
    return on ? '하나, 둘, 셋! 둘이 동시에 [S]' : `${pig ? '분홍' : '파란'} 하트 위로 올라가요`;
  }
  if (z > -161 && !s.docked) {
    if (me.ride === 'raft') return ot.ride === 'raft' ? '가고 싶은 쪽으로 몸을 옮겨요. 둘이 같은 쪽에 서야 빨라요!' : '와플 뗏목은 둘이 함께 타야 움직여요';
    return '와플 뗏목에 올라타요!';
  }
  const b = s.boss;
  if (b.st === 'dead') return '소풍 바구니로 함께 모여요 ♥';
  if (b.st === 'sleep') return '둘이 함께 돗자리 가운데로!';
  if (me.hp < 3 && b.st !== 'dizzy' && s.heals.some(v => v <= 0)) return '다쳤을 땐 커다란 딸기를 먹어요. 하트가 차요 ♥';
  if (b.st === 'dizzy') return pig ? '헬멧이 벗겨졌어요! 가까이 가서 [S] 쿵!' : '좋아요! 이제 돼지 차례예요';
  if (b.st === 'up') return pig ? '토끼가 헬멧을 벗길 때까지 흙공을 피해요' : '두더지를 바라보고 [S]! 헬멧을 벗겨요';
  return g.rings.length ? '충격파는 [J]로 뛰어넘어요!' : '두더지가 어디서 나올까요?';
}
