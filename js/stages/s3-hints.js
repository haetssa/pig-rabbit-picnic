import { H } from './s3-level.js';
export function hint3(g, who) {
  const w = g.world, me = g.players[who], s = w.s, b = s.boss, pig = who === 'pig', ot = g.players[pig ? 'rabbit' : 'pig'];
  if (s.win || me.dead) return '';
  if (me.cp === 3) {
    if (b.st === 'dead') return '선물 상자로 함께 모여요 ♥';
    if (b.st === 'sleep') return ot.cp === 3 ? '둘이 함께 앞으로!' : '짝꿍을 기다려요';
    if (b.st === 'off') return pig ? '로봇이 멈췄어요! 가까이 가서 [S] 쿵!' : '좋아요! 이제 돼지 차례예요';
    if (b.st === 'stomp') return '발을 굴러요! 멀리 피하고 충격파는 [J]로 넘어요';
    if (me.hp < 3 && s.heals.some(v => v <= 0)) return '다쳤을 땐 커다란 딸기를 먹어요. 하트가 차요 ♥';
    if (pig) return b.front ? '앞 톱니가 멈췄어요! 토끼가 등 태엽을 맞힐 차례예요' : '로봇 옆에서 [S] 쿵! 앞 톱니를 멈춰요';
    return b.back ? '등 태엽이 멈췄어요! 돼지가 쿵 할 차례예요' : w.behind(me) ? '지금이에요! 등 태엽에 [S]!' : '로봇 등 뒤로 돌아가요';
  }
  if (me.cp <= 1 && s.fix !== 7) {
    if (pig) return s.wind > 0 ? '태엽이 풀리기 전에 또 [S] 쿵! 토끼가 블록을 맞출 거예요' : '태엽 판 위에서 [S] 쿵! 블록이 움직여요';
    return s.wind > 0 ? '블록이 가운데 왔을 때 [S]! 찰칵 고정돼요' : '돼지가 태엽을 감아야 블록이 움직여요';
  }
  if (me.y < H - .6 || me.ride === 'car') {
    if (me.z > -34) return '블록 다리가 이어졌어요! 앞으로!';
    if (me.ride === 'led') return s.drum ? '다시 자동차에 타요!' : pig ? '북 위에서 [S] 쿵!' : '북은 돼지가 쿵 해야 울려요';
    if (me.ride !== 'car') return '둘이 함께 태엽 자동차에 타요';
    if (!w.parked) return '꽉 잡아요!';
    if (s.carTo && ot.ride === 'isB') return '짝꿍이 뒤에 남았어요. 자동차가 곧 데리러 돌아가요';
    if (ot.ride !== 'car' && ot.cp < 2) return s.carTo === 1 && !s.drum ? (pig ? '왼쪽 북 위로 가서 [S] 쿵!' : '돼지가 북을 울릴 때까지 기다려요') : '짝꿍이 탈 때까지 기다려요';
    if (s.carTo === 1 && !s.drum) return pig ? '왼쪽 북 위로 뛰어가서 [S] 쿵!' : '돼지가 북을 울릴 때까지 기다려요';
    if (s.carTo === 3 && !s.bear) return pig ? '토끼가 오른쪽 곰인형을 맞힐 때까지 기다려요' : '오른쪽 곰인형을 보고 [S]!';
    if (s.carTo === 4) return '도착! 앞으로 내려요';
    const need = !s.drum ? 1 : !s.bear ? 3 : 4, n = need - s.carTo;
    if (n <= 0) return pig ? '쿵 하지 말고 기다리면 출발점으로 돌아가요' : '충전 없이 출발등에 [S]! 출발점으로 돌아가요';
    return pig ? `[S] 쿵 한 번에 한 칸! ${need === 1 ? '북' : need === 3 ? '곰인형' : '도착점'}까지 몇 칸일까요?${n > 3 ? ' (한 번에 3칸까지)' : ''}` : s.charge ? `${s.charge}칸 충전! 맞으면 앞의 출발등에 [S]` : '돼지가 쿵 해서 태엽을 감을 거예요';
  }
  if (!s.gateOpen) return pig ? '병정을 피해 왼쪽 톱니에서 [S] 쿵! 토끼와 거의 동시에요' : '병정을 피해 오른쪽 위 톱니에 [S]! 돼지와 거의 동시에요';
  return '문이 열렸어요! 앞으로!';
}
/** 오래 막혔을 때만 나오는 자세한 설명 */
export const help3 = {
  0: '돼지가 태엽 판에서 계속 쿵 하면 블록이 좌우로 움직여요. 토끼는 블록이 길 가운데로 올 때 맞혀요. 태엽이 풀리면 블록이 그 자리에 멈추니 그때 노려도 돼요',
  1: '둘이 자동차에 타고, 돼지는 갈 칸 수만큼 쿵, 토끼는 앞의 출발등을 맞혀요. 1번에서 돼지가 북을, 3번에서 토끼가 곰인형을 건드리면 벽이 열려요',
  2: '돼지 톱니와 토끼 톱니를 2초 안에 차례로 멈추면 문이 열려요. 하나, 둘, 셋 하고 맞춰 보세요',
  3: '둘이 함께 앞으로 나아가면 시작돼요',
  boss: '돼지가 옆에서 쿵 하면 로봇이 돌지 못해요. 그사이 토끼가 등 뒤로 돌아가 태엽을 맞히면 완전히 멈춰요. 그때 돼지가 한 번 더 쿵!',
};
