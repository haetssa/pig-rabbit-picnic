// 스테이지 목록. World 가 없는 것은 아직 만드는 중이라 지도에 잠겨 보인다. 그림은 views.js 에 따로 있다 (여기는 Node 테스트에서도 불러온다)
import * as L1 from '../level.js';
import { World1 } from './s1-world.js';
import { hint1, help1 } from './s1-hints.js';
import * as L2 from './s2-level.js';
import { World2 } from './s2-world.js';
import { hint2, help2 } from './s2-hints.js';
import * as L3 from './s3-level.js';
import { World3 } from './s3-world.js';
import { hint3, help3 } from './s3-hints.js';
import * as L4 from './s4-level.js';
import { World4 } from './s4-world.js';
import { hint4, help4 } from './s4-hints.js';
import * as L5 from './s5-level.js';
import { World5 } from './s5-world.js';
import { hint5, help5 } from './s5-hints.js';
import * as L6 from './s6-level.js';
import { World6 } from './s6-world.js';
import { hint6, help6 } from './s6-hints.js';
export const STAGES = [
  { name: '소풍 언덕', icon: '🧺', boss: '두더지 대왕', L: L1, World: World1, hint: hint1, help: help1,
    say: { intro: '소풍 바구니 도둑, 두더지 대왕!', clang: '깡! 헬멧부터 벗겨야 해요', dead: '두더지 대왕을 물리쳤어요!', end: '소풍 바구니를 되찾았어요!' } },
  { name: '꿀벌 정원', icon: '🐝', boss: '여왕벌', L: L2, World: World2, hint: hint2, help: help2,
    say: { intro: '정원의 주인, 여왕벌!', clang: '아직 힘이 넘쳐요! 꿀에 먼저 붙여야 해요', dead: '여왕벌과 화해했어요!', end: '🍯 달콤한 꿀단지를 얻었어요!' } },
  { name: '장난감 방', icon: '🧸', boss: '태엽 로봇', L: L3, World: World3, hint: hint3, help: help3,
    say: { intro: '삐빅! 장난감 대장, 태엽 로봇!', clang: '', dead: '태엽 로봇이 친구가 됐어요!', end: '🎁 장난감 선물 상자를 얻었어요!' } },
  { name: '해변', icon: '🏖️', boss: '소라게', L: L4, World: World4, hint: hint4, help: help4,
    say: { intro: '백사장의 고집쟁이, 소라게!', clang: '깡! 껍데기가 단단해요. 구르다 지쳤을 때 노려요', dead: '소라게가 새 친구가 됐어요!', end: '🐚 반짝이는 조개 보물을 얻었어요!' } },
  { name: '버섯 동굴', icon: '🍄', boss: '왕박쥐', L: L5, World: World5, hint: hint5, help: help5,
    say: { intro: '동굴의 잠꾸러기, 왕박쥐!', clang: '', dead: '왕박쥐가 푹 잠들었어요!', end: '🍄 빛나는 버섯 등불을 얻었어요!' } },
  { name: '눈 산', icon: '⛄', boss: '눈사람 대장', L: L6, World: World6, hint: hint6, help: help6,
    say: { intro: '눈싸움 왕, 눈사람 대장!', clang: '탁! 빗자루로 쳐냈어요. 당근으로 한눈팔게 해요', dead: '눈사람 대장이 새 친구가 됐어요!', end: '⛄ 반짝이는 눈꽃 구슬을 얻었어요!' } },
  { name: '과자 공장', icon: '🍪' }, { name: '유령 놀이공원', icon: '🎡' }, { name: '구름 성', icon: '🌩️' }, { name: '달나라', icon: '🌙' },
].map((s, i) => ({ id: i + 1, ...s }));
