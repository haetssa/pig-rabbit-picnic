// 채팅: 입력창, 최근 대화, 머리 위 말풍선. 주고받는 일은 main.js 가 한다
export const MAX = 80, QUICK = ['지금!', '기다려', '이쪽이야', '도와줘', '잘했어', '미안!'];
const SHOW = 5, KEEP = 9;                            // 말풍선 / 대화 줄이 보이는 시간(초)
/** 줄바꿈과 보이지 않는 글자를 없애고 80자로 자른다 (이모지는 반으로 쪼개지 않는다) */
export const clean = x => [...String(x ?? '').replace(/[\p{Cc}\p{Cf}\u2028\u2029]/gu, c => c === '\u200d' ? c : ' ').replace(/\s+/g, ' ').trim()].slice(0, MAX).join('');

export class Chat {
  /** el: { box, input, quick, log }, on: { send(글), toggle(열렸는지) } */
  constructor(el, on) {
    Object.assign(this, { el, on, open: false, say: {} });
    for (const q of QUICK) { const b = document.createElement('button'); b.type = 'button'; b.textContent = q; b.onclick = () => { this.push(q); this.toggle(false); }; el.quick.append(b); }
    el.box.addEventListener('submit', e => { e.preventDefault(); if (!this.composing) this.submit(); });
    el.input.addEventListener('compositionstart', () => { this.composing = true; });
    el.input.addEventListener('compositionend', () => { this.composing = false; });
    el.box.addEventListener('keydown', e => {        // 채팅 중에 누른 키는 게임으로 새지 않는다
      e.stopPropagation();
      if (e.isComposing || e.keyCode === 229) return; // 한글을 조합하는 중
      if (e.code === 'Escape') { e.preventDefault(); this.toggle(false); }
    });
  }
  submit() { this.push(this.el.input.value); this.toggle(false); }
  push(x) { const t = clean(x); if (t) this.on.send(t); }
  toggle(v) {
    if (this.open === v) return; this.open = v; this.el.box.hidden = !v; this.el.input.value = '';
    if (v) this.el.input.focus(); else this.el.input.blur();
    this.on.toggle(v);
  }
  /** 화면에 한 줄 추가. 받은 글은 항상 일반 글자로만 넣는다 */
  add(who, name, text) {
    const t = clean(text); if (!t) return; this.say[who] = { t, until: performance.now() + SHOW * 1000 };
    const p = document.createElement('p'), b = document.createElement('b'); p.className = who; b.textContent = name; p.append(b, ' ' + t); this.el.log.append(p);
    while (this.el.log.children.length > 5) this.el.log.firstChild.remove(); setTimeout(() => p.classList.add('old'), KEEP * 1000);
  }
  bubble(who) { const s = this.say[who]; return s && performance.now() < s.until ? s.t : ''; }
  reset() { this.toggle(false); this.say = {}; this.el.log.replaceChildren(); }
}
