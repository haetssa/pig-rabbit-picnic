import { MARK, HIDE, sinceWave } from './s4-level.js';
/** 이 사람이 앞으로 가려면 밀물이 필요한지 (모랫길을 걷는 동안만 썰물) */
export const needHigh = p => p.cp === 0 || p.cp === 1 && /^f.1/.test(p.ride || '');
export function hint4(g, who) {
  const w = g.world, me = g.players[who], s = w.s, b = s.boss, pig = who === 'pig', ot = g.players[pig ? 'rabbit' : 'pig'];
  if (s.win || me.dead) return '';
  if (me.cp === 4) {
    if (b.st === 'dead') return '조개 보물로 함께 모여요 ♥';
    if (b.st === 'sleep') return ot.cp === 4 ? '둘이 함께 앞으로!' : '짝꿍을 기다려요';
    if (b.st === 'tide') return '밀물이 와요! 바위 위로 [J]!';
    if (b.st === 'aim' || b.st === 'roll') return '굴러와요! 옆으로 피해요. 바위 뒤도 좋아요';
    if (b.st === 'tired') return pig ? '지쳤어요! 가까이 가서 [S] 쿵! 뒤집어요' : '지쳤어요! 돼지가 뒤집을 거예요. 준비!';
    if (b.st === 'flip') return pig ? '뒤집혔어요! 토끼가 배를 맞힐 차례예요' : b.hits ? '한 번 더! 배에 [S]!' : '배가 보여요! [S] 두 번!';
    if (me.hp < 3 && s.heals.some(v => v <= 0)) return '다쳤을 땐 커다란 딸기를 먹어요. 하트가 차요 ♥';
    return '지금은 껍데기가 단단해요. 구르다가 부딪힐 때를 기다려요';
  }
  if (me.cp === 3) {
    if (s.gateOpen) return '문이 열렸어요! 앞으로!';
    const v = pig ? s.pt : s.rt, ok = v >= MARK[0] && v <= MARK[1];
    if (ok) return '좋아요! 별 눈금 안이에요. 짝꿍도 맞을 때까지 지켜요';
    if (pig) return v > MARK[1] ? '너무 많아요. 물이 조금 빠지기를 기다려요' : '왼쪽 펌프에서 [S] 쿵! 별 눈금까지 채워요';
    return v > MARK[1] ? (s.tap ? '너무 많아요! 수도꼭지에 [S], 물을 잠가요' : '물이 조금 빠지기를 기다려요') : s.tap ? '별 눈금에 닿으면 수도꼭지에 [S], 잠가요' : '오른쪽 수도꼭지에 [S], 물을 틀어요';
  }
  if (me.cp === 2) {
    if (s.calm) return '파도가 멎었어요! 부두로 올라가요';
    if (me.z > -56 || ot.cp < 2) return ot.cp < 2 ? serve(pig, s, ot) : '짝꿍과 함께 파도 길로 가요';
    if (w.safe(me)) { const u = sinceWave(s.t, me.z); return u > .1 && u < 2 ? '지금이에요! 다음 자리로!' : '파도가 지나갈 때까지 꼭 숨어요!'; }
    const i = HIDE.findIndex(q => me.z > q.z), mine = (i % 2 === 0) === pig;
    if (me.z > -65.5) return '파도가 지나간 바로 뒤에 출발해요! 혼자서는 다 못 숨어요';
    if (i < 0) return '파도가 오기 전에 부두로!';
    if (s.up >> i & 1) return i % 2 ? '파라솔 뒤로 숨어요!' : '모래벽 뒤로 숨어요!';
    return mine ? (pig ? '모래 더미에서 [S] 쿵! 모래벽을 세워요' : '접힌 파라솔에 [S]! 활짝 펴요') : pig ? '토끼가 파라솔을 펴 줄 거예요. 그 뒤로 숨어요' : '돼지가 모래벽을 세울 거예요. 그 뒤로 숨어요';
  }
  const hi = pig ? s.tl : s.tr, ride = me.ride || '';
  if (me.cp === 0 && me.z > -9) return pig ? '왼쪽 길로 가요! 내 물길은 토끼가 바꿔 줘요' : '오른쪽 길로 가요! 내 물길은 돼지가 바꿔 줘요';
  if (/^f.1/.test(ride) && !hi) return '튜브에 탔어요! 이제 밀물을 불러 달라고 해요';
  if (/^bar/.test(ride)) return '물이 차기 전에 끝의 튜브로!';
  const my = me.cp === 0 ? (hi ? '물이 찼어요! 튜브를 밟고 건너요' : '밀물이 필요해요') : hi ? (me.z < -46 ? '물이 찼어요! 앞으로 올라가요' : '이제 썰물이 필요해요') : '물이 빠졌어요! 모랫길로 내려가요';
  return ot.cp < 2 ? `${my} · ${serve(pig, s, ot)}` : my;
}
/** 짝꿍 길에 지금 필요한 물 */
function serve(pig, s, ot) {
  const name = pig ? '토끼' : '돼지', high = needHigh(ot), now = !!(pig ? s.tr : s.tl);
  return now === high ? `${name} 길은 지금이 좋아요, 그대로!` : `${pig ? '물레방아에서 [S] 쿵' : '밸브에 [S]'}: ${name} 길을 ${high ? '밀물' : '썰물'}로`;
}
/** 오래 막혔을 때만 나오는 자세한 설명 */
export const help4 = {
  0: '돼지는 왼쪽, 토끼는 오른쪽 길이에요. 돼지의 물레방아는 토끼 길을, 토끼의 밸브는 돼지 길을 바꿔요. 먼저 서로 밀물을 만들어 튜브를 띄워요',
  1: '짝꿍이 썰물로 바꿔 주면 모랫길을 걸어 끝의 튜브에 타요. 다 탔다고 말한 다음 밀물로 바꿔 달라고 하세요',
  2: '파도가 지나가자마자 함께 뛰어요. 1·3번째는 돼지가 모래벽을, 2·4번째는 토끼가 파라솔을 만들어요. 벽 바로 뒤에 붙어 숨어요',
  3: '돼지는 세 번쯤 쿵 해서 별 눈금에 맞추고, 토끼는 물을 틀었다가 별 눈금에서 잠가요. 둘 다 별 안에 잠깐 머물면 열려요',
  4: '둘이 함께 앞으로 나아가면 시작돼요',
  boss: '소라게가 굴러가다 바위나 울타리에 부딪히면 지쳐요. 그때 돼지가 쿵 해서 뒤집고, 토끼가 배를 두 번 맞혀요. 다친 뒤에는 밀물이 오니 바위로 올라가요',
};
