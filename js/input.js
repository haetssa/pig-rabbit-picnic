// 입력: 키를 누른 순간을 기억해뒀다가 다음 프레임에 반드시 전달 → 짧게 눌러도 씹히지 않는다
// e.code를 쓰므로 한글 입력 상태에서도 동작한다
const A = { l: 'KeyA', r: 'KeyD', u: 'KeyW', d: 'KeyS', jump: ['Space'], skill: ['KeyF'], emote: ['KeyQ'] };
const B = { l: 'ArrowLeft', r: 'ArrowRight', u: 'ArrowUp', d: 'ArrowDown', jump: ['KeyK', 'Numpad0'], skill: ['KeyL', 'NumpadDecimal'], emote: ['KeyJ'] };
const down = new Set(), hit = new Set(), padPrev = {};
const typing = e => e.target instanceof HTMLInputElement;
export const input = { enabled: false };
addEventListener('keydown', e => {
  if (typing(e) || !input.enabled) return;
  if (e.code === 'Space' || e.code.startsWith('Arrow') || e.code === 'Tab') e.preventDefault();
  if (!e.repeat) hit.add(e.code); down.add(e.code);
});
addEventListener('keyup', e => down.delete(e.code));
/** 눌려 있던 것을 모두 놓은 것으로 친다 (창을 떠나거나 채팅을 열 때) */
export function release() { down.clear(); hit.clear(); }
addEventListener('blur', release);

// ── 터치: 왼쪽 아무 데나 누르면 조이스틱, 오른쪽은 버튼 ──
export const isTouch = navigator.maxTouchPoints > 0 && matchMedia('(pointer: coarse)').matches;
const touch = { x: 0, y: 0, id: null, held: new Set(), hit: new Set() };
export function bindTouch(area, knob, buttons) {
  const R = 52; let ox = 0, oy = 0;
  const draw = () => { knob.parentElement.style.transform = `translate(${ox}px,${oy}px)`; knob.style.transform = `translate(${touch.x * R}px,${touch.y * R}px)`; };
  const end = e => { if (e.pointerId !== touch.id) return; touch.id = null; touch.x = touch.y = 0; knob.parentElement.classList.remove('on'); };
  area.addEventListener('pointerdown', e => {
    e.preventDefault(); if (touch.id !== null || !input.enabled) return;
    touch.id = e.pointerId; area.setPointerCapture(e.pointerId); ox = e.clientX; oy = e.clientY; touch.x = touch.y = 0; knob.parentElement.classList.add('on'); draw();
  });
  area.addEventListener('pointermove', e => {
    if (e.pointerId !== touch.id) return;
    let dx = e.clientX - ox, dy = e.clientY - oy; const m = Math.hypot(dx, dy);
    if (m > R) { ox += dx * (1 - R / m); oy += dy * (1 - R / m); dx *= R / m; dy *= R / m; }   // 엄지가 멀어지면 스틱이 따라온다
    touch.x = dx / R; touch.y = dy / R; draw();
  });
  for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) area.addEventListener(t, end);
  for (const [k, b] of Object.entries(buttons)) {
    b.addEventListener('pointerdown', e => { e.preventDefault(); if (!input.enabled) return; b.setPointerCapture(e.pointerId); touch.hit.add(k); touch.held.add(k); b.classList.add('on'); });
    for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(t, () => { touch.held.delete(k); b.classList.remove('on'); });
  }
}
function readTouch(o) {
  const m = Math.hypot(touch.x, touch.y);
  if (m > .16) { const k = Math.min(1, m * 1.25) / m; o.mx += touch.x * k; o.mz += touch.y * k; }
  o.jump ||= touch.held.has('jump'); o.jumpP ||= touch.hit.has('jump'); o.skillP ||= touch.hit.has('skill'); o.emoteP ||= touch.hit.has('emote');
  touch.hit.clear(); return o;
}

export const pads = () => [...(navigator.getGamepads?.() || [])].filter(p => p && p.connected && p.buttons.length >= 4);
/** 모든 슬롯을 한 번에 읽는다. mode 'local': [P1, P2], 'online': 한 명이 모든 장치 사용 */
export function readInputs(mode) {
  const ps = pads();
  const read = (schemes, pad) => {
    const o = { mx: 0, mz: 0, jump: false, jumpP: false, skillP: false, emoteP: false };
    for (const k of schemes) {
      o.mx += down.has(k.r) - down.has(k.l); o.mz += down.has(k.d) - down.has(k.u);
      o.jump ||= k.jump.some(c => down.has(c)); o.jumpP ||= k.jump.some(c => hit.has(c));
      o.skillP ||= k.skill.some(c => hit.has(c)); o.emoteP ||= k.emote.some(c => hit.has(c));
    }
    if (pad) {
      const b = i => !!pad.buttons[i]?.pressed, prev = padPrev[pad.index] ||= {}, edge = (n, v) => { const r = v && !prev[n]; prev[n] = v; return r; };
      let x = pad.axes[0] || 0, y = pad.axes[1] || 0; const m = Math.hypot(x, y); if (m < .2) x = y = 0;
      o.mx += x + b(15) - b(14); o.mz += y + b(13) - b(12);
      const j = b(0); o.jump ||= j; o.jumpP = edge('j', j) || o.jumpP;           // ✕ / A
      o.skillP = edge('s', b(2) || b(7) || b(1)) || o.skillP;                     // □ / X, ○ / B, R2
      o.emoteP = edge('e', b(3)) || o.emoteP;                                     // △ / Y
    }
    return o;
  };
  const r = !input.enabled ? [{ mx: 0, mz: 0 }, { mx: 0, mz: 0 }] : mode === 'local' ? [read([A], ps[0]), read([B], ps[1])] : [readTouch(read([A, B], ps[0]))];
  hit.clear(); return r;
}
export function labels(mode, slot) {
  if (pads()[mode === 'local' ? slot : 0]) return { M: '스틱', J: '✕/A', S: '□/X' };
  if (isTouch) return { M: '왼쪽 엄지', J: '점프', S: '스킬' };
  return mode === 'local' && slot === 1 ? { M: '방향키', J: 'K', S: 'L' } : { M: 'WASD', J: 'Space', S: 'F' };
}
