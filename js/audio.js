// 효과음과 배경음악: 파일 없이 코드로 합성
let ac, master, music, muted = false, timer, step = 0, next = 0, boss = false;
export function start() {
  if (ac) { ac.resume(); return; }
  ac = new AudioContext(); master = ac.createDynamicsCompressor(); const g = ac.createGain(); g.gain.value = .55; master.connect(g).connect(ac.destination); master.vol = g;
  music = ac.createGain(); music.gain.value = .2; music.connect(master); next = ac.currentTime + .1; timer = setInterval(song, 60);
}
export function toggleMute() { muted = !muted; if (master) master.vol.gain.value = muted ? 0 : .55; return muted; }
export const setBoss = b => { boss = b; };
function tone(f, d, { type = 'sine', to, v = .3, at = 0, out } = {}) {
  if (!ac) return; const t = Math.max(ac.currentTime, at || 0), o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + d);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .008); g.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(g).connect(out || master); o.start(t); o.stop(t + d + .02);
}
function noise(d, f, v = .3, at = 0, out) {
  if (!ac) return; const t = Math.max(ac.currentTime, at), n = ac.sampleRate * d | 0, b = ac.createBuffer(1, n, ac.sampleRate), a = b.getChannelData(0); for (let i = 0; i < n; i++) a[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 2;
  const s = ac.createBufferSource(), q = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = b; q.type = 'lowpass'; q.frequency.value = f; g.gain.value = v; s.connect(q).connect(g).connect(out || master); s.start(t);
}
const hz = n => 440 * 2 ** ((n - 69) / 12);
const CH = [[60, 64, 67], [57, 60, 64], [65, 69, 72], [67, 71, 74]], MEL = [76, 0, 79, 0, 81, 79, 76, 0, 72, 0, 76, 0, 74, 0, 0, 0, 77, 0, 81, 0, 84, 81, 77, 0, 79, 0, 74, 0, 71, 74, 79, 0], CB = [[57, 60, 64], [53, 57, 60], [55, 59, 62], [52, 56, 59]];
function song() {
  while (next < ac.currentTime + .25) {
    const i = step % 32, c = (boss ? CB : CH)[i >> 3], b = boss ? .13 : .165;
    if (i % 4 === 0) tone(hz(c[0] - 24), b * 3, { type: 'triangle', v: .55, at: next, out: music });
    if (i % 2) tone(hz(c[(i >> 1) % 3]), b * 1.6, { type: 'triangle', v: .22, at: next, out: music });
    const m = MEL[i]; if (m && !boss && (step >> 5) % 4 !== 3) tone(hz(m), b * 2.4, { v: .26, at: next, out: music }), tone(hz(m + 12), b, { v: .05, at: next, out: music });
    if (boss && i % 8 < 5) tone(hz(c[i % 3] + 12), b * .9, { type: 'square', v: .06, at: next, out: music });
    if (i % 4 === 2) noise(.05, 6000, .16, next, music); if (i % 8 === 0) noise(.1, 200, .7, next, music);
    next += b; step++;
  }
}
export function sfx(e) {
  if (!ac) return;
  const up = (...n) => n.forEach((x, i) => tone(hz(x), .25, { type: 'triangle', v: .25, at: ac.currentTime + i * .07 }));
  switch (e.k) {
    case 'jump': tone(e.who === 'pig' ? 210 : e.d ? 520 : 380, .14, { to: e.who === 'pig' ? 420 : 860, v: .16 }); break;
    case 'slam': noise(.3, 380, .9); tone(130, .25, { to: 40, v: .6 }); break;
    case 'land': noise(.07, 700, .12); break;
    case 'carrot': tone(900, .12, { to: 400, type: 'triangle', v: .16 }); break;
    case 'hit': tone(300, .1, { to: 150, type: 'square', v: .12 }); noise(.08, 1500, .3); break;
    case 'launch': tone(200, .5, { to: 1300, v: .3 }); break;
    case 'berry': up(84, 91); break;
    case 'heal': up(76, 84, 91); break;
    case 'bite': noise(.09, 900, .35); tone(300, .08, { to: 180, type: 'triangle', v: .15 }); break;
    case 'bell': case 'gate': case 'dock': up(72, 76, 79, 84, 88); break;
    case 'pad': tone(330, .2, { type: 'triangle', v: .25 }); break;
    case 'die': tone(500, .5, { to: 90, type: 'triangle', v: .25 }); if (e.milk) noise(.4, 900, .4); break;
    case 'spawn': up(79, 84); break;
    case 'emote': up(e.who === 'pig' ? 72 : 79, e.who === 'pig' ? 76 : 83); break;
    case 'cannon': tone(160, .55, { to: 1100, v: .32 }); noise(.2, 900, .5); break;
    case 'puff': noise(.2, 700, .3); break;
    case 'honey': tone(420, .3, { to: 120, v: .3 }); noise(.25, 450, .5); break;
    case 'stuck': up(83, 79, 83, 79); break;
    case 'guard': up(72, 79, 84); break;
    case 'bridge': up(60, 64, 67, 72, 76, 79, 84); noise(.7, 300, .5); break;
    case 'dive': noise(.35, 420, .9); tone(150, .3, { to: 45, v: .5 }); if (e.stuck) up(83, 79, 83, 79); break;
    case 'wind': case 'charge': for (let i = 0; i < 4; i++) tone(500 + i * 90, .05, { type: 'square', v: .09, at: ac.currentTime + i * .06 }); break;
    case 'fix': tone(900, .06, { type: 'square', v: .15 }); up(76, 83); break;
    case 'miss': case 'empty': tone(260, .22, { to: 170, type: 'triangle', v: .22 }); break;
    case 'car': tone(180, .7, { to: 420, type: 'square', v: .08 }); up(84, 88); break;
    case 'crash': noise(.35, 500, .8); break;
    case 'switch': up(67, 72, 76, 79); break;
    case 'jam': tone(1400, .12, { to: 500, type: 'square', v: .13 }); noise(.15, 2500, .3); break;
    case 'stomp': noise(.5, 260, 1); tone(90, .4, { to: 35, v: .6 }); break;
    case 'sluice': noise(.6, 900, .5); up(...(e.on ? [67, 72, 79] : [79, 72, 67])); break;
    case 'sand': case 'crumble': noise(.3, 600, e.k === 'sand' ? .7 : .35); break;
    case 'parasol': tone(300, .2, { to: 900, v: .2 }); up(79, 84); break;
    case 'wave': noise(1.6, 500, .7); break;
    case 'flood': noise(1, 800, .9); break;
    case 'tide': for (let i = 0; i < 3; i++) tone(520, .3, { to: 760, type: 'triangle', v: .22, at: ac.currentTime + i * .5 }); break;
    case 'calm': up(72, 76, 79, 84); break;
    case 'pump': case 'tap': noise(.25, 1200, .4); tone(420, .15, { to: 640, v: .18 }); break;
    case 'spill': noise(.4, 1000, .6); tone(300, .3, { to: 160, type: 'triangle', v: .2 }); break;
    case 'roll': tone(110, .8, { to: 240, type: 'sawtooth', v: .12 }); noise(.6, 300, .5); break;
    case 'thud': noise(.35, 350, 1); tone(110, .3, { to: 45, v: .5 }); break;
    case 'tickle': up(84, 81, 84); break;
    case 'turn': tone(700, .08, { type: 'triangle', v: .2 }); tone(1050, .2, { v: .14, at: ac.currentTime + .06 }); break;
    case 'crystal': up(79, 84, 88, 91); break;
    case 'flee': noise(.15, 1500, .3); tone(900, .2, { to: 1500, type: 'triangle', v: .12 }); break;
    case 'screech': tone(1500, .4, { to: 2100, type: 'sawtooth', v: .07 }); break;
    case 'strike': up(76, 83); noise(.12, 1200, .4); break;
    case 'press': noise(.2, 500, .7); up(72, 79, 84); break;
    case 'icebridge': up(79, 83, 86, 91); noise(.8, 2500, .3); break;
    case 'big': up(76, 83); break;
    case 'heavy': tone(160, .25, { to: 110, type: 'triangle', v: .25 }); break;
    case 'crack': noise(.3, 4000, .6); tone(1600, .15, { to: 700, type: 'triangle', v: .15 }); break;
    case 'plop': noise(.12, 500, .7); up(79, 86); break;
    case 'drop': case 'puffs': case 'small': noise(.15, 600, .5); break;
    case 'kick': noise(.25, 450, .9); tone(140, .4, { to: 420, v: .3 }); break;
    case 'smash': noise(.35, 900, .9); break;
    case 'hopaway': tone(200, .3, { to: 520, v: .2 }); break;
    case 'chat': tone(880, .09, { v: .15 }); tone(1175, .12, { v: .15, at: ac.currentTime + .08 }); break;
    case 'ouch': tone(240, .25, { to: 110, type: 'sawtooth', v: .2 }); break;
    case 'bump': noise(.25, 500, .6); break;
    case 'splat': noise(.18, 420, .5); break;
    case 'win': up(72, 76, 79, 84, 79, 84, 88, 91); break;
    case 'boss': if (e.m === 'up') { noise(.4, 300, .7); tone(90, .4, { to: 160, type: 'sawtooth', v: .14 }); } if (e.m === 'dizzy') up(83, 79, 83, 79); if (e.m === 'aim') tone(300, .5, { to: 700, type: 'sawtooth', v: .1 }); if (e.m === 'clang') tone(1250, .4, { type: 'square', v: .1 }); if (e.m === 'hurt') { noise(.3, 900, .7); tone(400, .5, { to: 80, type: 'sawtooth', v: .2 }); } if (e.m === 'dead') up(60, 67, 72, 76, 79, 84); if (e.m === 'intro') tone(70, .9, { to: 120, type: 'sawtooth', v: .25 }); break;
  }
}
