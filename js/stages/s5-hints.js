import { MIRRORS, CRYSTALS } from './s5-level.js';
const WHERE = ['왼쪽', '가운데', '오른쪽'];
export function hint5(g, who) {
  const w = g.world, me = g.players[who], s = w.s, b = s.boss, pig = who === 'pig', ot = g.players[pig ? 'rabbit' : 'pig'], on = w.plate(me), op = w.plate(ot);
  if (s.win || me.dead) return '';
  const turn = pig ? '[S] 쿵' : '[S] 당근';
  if (me.cp === 5) {
    if (b.st === 'dead') return '빛나는 버섯으로 함께 모여요 ♥';
    if (b.st === 'sleep') return ot.cp === 5 ? '둘이 함께 앞으로!' : '짝꿍을 기다려요';
    if (b.st === 'down') return b.got & (pig ? 1 : 2) ? '잘했어요! 짝꿍도 어서!' : pig ? '박쥐가 떨어졌어요! 가까이 가서 [S] 쿵!' : '박쥐가 떨어졌어요! [S] 당근!';
    if (b.st === 'hurt') return '맞혔어요!';
    if (me.hp < 3 && s.heals.some(v => v <= 0)) return '다쳤을 땐 커다란 딸기를 먹어요. 하트가 차요 ♥';
    if (on < 8) return `거울 발판에 올라가요. 박쥐는 지금 ${WHERE[b.at]}!`;
    if (s.aim[on] !== b.at) return `박쥐는 ${WHERE[b.at]}! ${turn}으로 빛을 돌려요`;
    return op >= 8 && s.aim[op] === b.at ? '두 빛이 모였어요! 그대로!' : '좋아요, 그대로! 짝꿍 빛이 늦으면 박쥐가 달아나요';
  }
  if (me.cp === 4 && !(ot.cp < 4)) {
    if (s.gateOpen) return '문이 열렸어요! 앞으로!';
    if (on < 6) return '문 앞의 거울 발판에 한 명씩 올라가요';
    const i = CRYSTALS.findIndex((_, i) => !(s.cry >> i & 1));
    return op >= 6 && s.aim[op] === s.aim[on] && !(s.cry >> s.aim[on] & 1) ? '두 빛이 모였어요! 그대로!' : `두 빛을 같은 수정에 모아요. ${turn}으로 돌려요. ${WHERE[i]}부터 해 볼까요?`;
  }
  if (on >= 0) {
    const n = MIRRORS[on].aims.length; if (on === 2 && s.aim[2] === 1) return `딸기가 있는 버섯이에요! 길로 돌리려면 ${turn}`;
    if (on === 5) return s.aim[5] === (ot.cp === 3 ? 0 : 1) ? '짝꿍이 다 건널 때까지 그대로 있어요' : `짝꿍 길은 다른 쪽이에요. ${turn}으로 빛을 돌려요`;
    const a = MIRRORS[on].aims[s.aim[on]], step = on !== 2 && n > 1;
    if (/^p/.test(ot.ride || '')) return !step || s.aim[on] === n - 1 ? '짝꿍이 다 건널 때까지 그대로 있어요' : ot.ride === 'p' + a.at(-1) ? `지금이에요! ${turn}! 다음 버섯이 켜져요` : '짝꿍이 앞 버섯으로 갈 때까지 기다려요';
    if (step && s.aim[on]) return `짝꿍이 출발할 수 있게 ${turn}으로 첫 버섯부터 비춰요`;
    return step ? `발판 위에 있는 동안만 버섯이 켜져요. ${turn}으로 빛을 돌려요` : '내가 비추는 동안 짝꿍이 건너가요';
  }
  if (/^p/.test(me.ride || '')) return '빛이 앞으로 옮겨 가면 다음 버섯으로 [J]!';
  if (op >= 0 && s.lit && op !== 1) return '빛나는 버섯을 밟고 건너요!';
  if (me.cp === 0) return ot.cp > 0 ? '짝꿍이 건너편에서 비춰 줄 거예요' : '왼쪽 거울 발판에 올라가면 버섯이 켜져요. 한 명은 비추고 한 명은 건너요';
  if (me.cp === 1) return ot.cp < 1 ? '오른쪽 거울 발판에 올라가 짝꿍 길을 비춰요' : ot.cp === 1 ? '왼쪽 거울을 한 명이 맡고, 한 명은 오른쪽 바위로!' : '짝꿍이 바위에서 비춰 줄 거예요';
  if (me.cp === 4) return '왼쪽 거울 발판에 올라가 짝꿍을 데려와요';
  return ot.cp > me.cp ? '짝꿍이 비춰 줄 거예요. 빛나는 버섯을 기다려요' : '이 바위의 거울 발판에 올라가 짝꿍 길을 비춰요';
}
/** 오래 막혔을 때만 나오는 자세한 설명 */
export const help5 = {
  0: '거울은 버섯을 두 개씩 비춰요. 짝꿍이 앞 버섯에 올라서면 그때 한 번 돌려요. 건너간 사람은 건너편 오른쪽 거울로 짝꿍을 데려와요',
  1: '왼쪽 거울이 오른쪽 바위까지 길을 비춰요. 먼저 간 사람은 바위 위 거울로 남은 사람의 왼쪽 길을 비춰요',
  2: '왼쪽 바위에 있는 짝꿍이 거울로 앞길을 비춰 줄 거예요. 짝꿍이 앞 버섯에 설 때마다 한 번씩 돌려요',
  3: '먼저 도착한 사람이 앞쪽 섬의 왼쪽 거울로 길을 비춰 줘요',
  4: '두 거울에 한 명씩 서서, 두 빛을 같은 수정에 모아요. 세 수정을 모두 켜면 문이 열려요',
  5: '둘이 함께 앞으로 나아가면 시작돼요',
  boss: '두 빛을 박쥐가 앉은 자리에 거의 동시에 모으면 떨어져요. 떨어지면 돼지는 가까이에서 쿵, 토끼는 당근을 둘 다 맞혀야 해요',
};
