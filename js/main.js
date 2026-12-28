import { Game, allBerries } from './sim.js';
import { View } from './view.js';
import { input, readInputs, labels, pads, isTouch, bindTouch } from './input.js';
import qrcode from '../vendor/qrcode.mjs';
import { hint } from './hints.js';
import { BERRIES } from './level.js';
import * as audio from './audio.js';
import { USE_FIREBASE } from './config.js';
import { FireSocket } from './net.js';

const $ = id => document.getElementById(id), show = (id, on = true) => { $(id).hidden = !on; };
const ICON = { pig: '🐷', rabbit: '🐰' }, other = w => w === 'pig' ? 'rabbit' : 'pig';
const names = { pig: '돼지', rabbit: '토끼' };
let game, view, mode = 'menu', me = 'pig', order = ['pig', 'rabbit'], split = !isTouch, ws = null, isHost = true, waiting = false;
let code = '', myName = null, retryT = 0;         // 재접속에 쓰는 방 코드
const myId = Math.random().toString(36).slice(2);

/* ── 저장된 설정 ── */
const store = { get(k) { try { return localStorage.getItem('pr_' + k); } catch { return null; } }, set(k, v) { try { localStorage.setItem('pr_' + k, v); } catch { /* 저장 불가 환경 */ } } };
for (const w of ['pig', 'rabbit']) { $('name-' + w).value = store.get(w) || ''; $('name-' + w).oninput = e => store.set(w, e.target.value.trim()); }
const readNames = () => { for (const w of ['pig', 'rabbit']) names[w] = $('name-' + w).value.trim().slice(0, 10) || (w === 'pig' ? '돼지' : '토끼'); };

/* ── 게임 시작/종료 ── */
function begin(opts) {
  game = new Game({ ...opts, onEvent }); view.bind(game); audio.setBoss(false);
  document.body.classList.add('playing'); for (const p of ['menu', 'online', 'phone', 'qr', 'wait', 'pause', 'ending', 'lost']) show(p, false);
  paused = false; input.enabled = true; $('t-skill').firstChild.textContent = me === 'pig' ? '💥' : '🥕'; showHud();
}
function startLocal() { readNames(); mode = 'local'; begin({}); }
/** 휴대폰 첫 화면의 단계: home 고르기 · far 방 코드 · invite 링크로 초대받음 · near QR 보여주기 · wait 코드 알려주고 기다리기 */
let far = false, typed = '';
function phone(v) { $('phone').dataset.v = v; status(''); }
function toMenu() {
  mode = 'menu'; waiting = false; code = ''; clearTimeout(retryT); input.enabled = false; if (ws) { ws.onclose = null; ws.close(); ws = null; }
  game = new Game({ onEvent() {} }); for (const w in game.players) game.players[w].yaw = w === 'pig' ? .15 : -.15; view.bind(game); audio.setBoss(false); document.body.classList.remove('playing', 'feast'); cache.feast = false;
  for (const p of ['online', 'phone', 'qr', 'wait', 'pause', 'ending', 'lost', 'hud']) show(p, false);
  if (isTouch) { phone('home'); show('phone'); show('menu', false); } else show('menu');
}
const views = () => mode === 'menu' ? [] : mode === 'local' ? order : split ? [me, other(me)] : [me];

function onEvent(e) {
  view.event(e); audio.sfx(e);
  if (e.k === 'berry') { pop('berries'); if (allBerries(game.world.s)) toast('딸기를 전부 모았어요! 끝까지 가면 특별한 일이…♥', 2800); }
  if (e.k === 'heal') toast(`${ICON[e.who]} 하트 +1 ♥`, 900);
  if (e.k === 'gate') toast('통했다! ♥');
  if (e.k === 'bell') toast('딸랑! 꽃 승강기가 깨어났어요');
  if (e.k === 'dock') toast('도착! 둘이 함께 해냈어요');
  if (e.k === 'pad') toast(`${ICON[e.who]} 준비! 같이 눌러요`, 700);
  if (e.k === 'boss') {
    if (e.m === 'intro') { audio.setBoss(true); toast('소풍 바구니 도둑, 두더지 대왕!', 2400); }
    if (e.m === 'reset') toast('둘 다 쓰러졌어요… 다시 도전!', 2400);
    if (e.m === 'clang') toast('깡! 헬멧부터 벗겨야 해요');
    if (e.m === 'dead') { audio.setBoss(false); toast('두더지 대왕을 물리쳤어요!', 2600); }
  }
  if (e.k === 'win') { const g = game, feast = allBerries(g.world.s); if (feast) toast('딸기 24개로 만든 케이크!', 2600); setTimeout(() => {
    if (mode === 'menu' || game !== g || !game.world.s.win) return;
    $('end-title').textContent = feast ? '🍰 딸기를 다 모은 완벽한 소풍!' : '소풍 바구니를 되찾았어요!';
    const s = game.world.s, t = Math.round(s.t); let n = 0; for (let i = 0; i < BERRIES.length; i++) n += s.berries >> i & 1;
    $('end-names').textContent = `${names.pig} ♥ ${names.rabbit}`; $('end-time').textContent = `${t / 60 | 0}분 ${t % 60}초`; $('end-berry').textContent = `${n} / ${BERRIES.length}`; $('end-fall').textContent = `${s.falls}번`;
    show('again', isHost || mode === 'local'); show('ending'); input.enabled = false;
  }, feast ? 8000 : 3200); }
}

/* ── HUD ── */
let toastT; function toast(m, ms = 1700) { $('toast').textContent = m; $('toast').classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => $('toast').classList.remove('on'), ms); }
function pop(id) { const e = $(id); e.classList.remove('pop'); void e.offsetWidth; e.classList.add('pop'); }
function showHud() { show('hud'); }
const cache = {}; const set = (el, k, v) => { const key = el.id + k; if (cache[key] === v) return; cache[key] = v; k === 'text' ? el.textContent = v : k === 'html' ? el.innerHTML = v : k === 'cls' ? el.className = v : el.style[k] = v; };
function hud() {
  const feast = !!game.world.s.win && allBerries(game.world.s); if (cache.feast !== feast) document.body.classList.toggle('feast', cache.feast = feast);
  view.panel = feast && !$('ending').hidden;
  const vs = views(), s = game.world.s, n = vs.length; let c = 0; for (let i = 0; i < BERRIES.length; i++) c += s.berries >> i & 1;
  set($('berries'), 'text', `🍓 ${c} / ${BERRIES.length}`); show('divider', n === 2);
  const b = s.boss, fight = !['sleep', 'dead'].includes(b.st); show('bosshp', fight); if (fight) set($('bosshearts'), 'text', '●'.repeat(Math.max(0, b.hp)) + '○'.repeat(3 - Math.max(0, b.hp)));
  for (let i = 0; i < 2; i++) {
    const who = vs[i], box = $('v' + i); show('v' + i, !!who); if (!who) continue;
    set(box, 'cls', 'half ' + who); set(box, 'left', i * 100 / n + '%'); set(box, 'width', 100 / n + '%');
    set($('who' + i), 'text', `${ICON[who]} ${names[who]}`);
    const mine = mode === 'local' || who === me, l = labels(mode, mode === 'local' ? i : 0);
    const text = mine ? hint(game, who) : ''; show('hint' + i, !!text);
    set($('hint' + i), 'html', text.replace(/\[([MJS])\]/g, (_, k) => `<kbd>${l[k]}</kbd>`));   // 고정 문구만 들어간다
    set($('hp' + i), 'text', fight ? '♥'.repeat(Math.max(0, game.players[who].hp)) + '♡'.repeat(3 - Math.max(0, game.players[who].hp)) : '');
    // 상대 캐릭터 이름표
    const o = other(who), q = view.project(o, who, i, n), tag = $('tag' + i); show('tag' + i, q.ok); if (q.ok) { set(tag, 'text', names[o]); tag.style.transform = `translate(${q.x}px,${q.y}px) translate(-50%,-100%)`; }
  }
  for (let i = vs.length; i < 2; i++) show('tag' + i, false);
}

/* ── 온라인 ── */
const send = m => { if (ws?.readyState === 1 && !waiting) ws.send(JSON.stringify(m)); };
const raw = m => { if (ws?.readyState === 1) ws.send(JSON.stringify(m)); };
const status = m => { $('on-status').textContent = $('ph-status').textContent = m; };
const inLobby = () => mode !== 'online';
/** 끊기면 같은 방으로 계속 다시 들어간다. 방이 없어졌으면 내 진행 상황으로 새로 연다 */
function rejoin(ms = 1200) {
  clearTimeout(retryT); if (!code) return;
  if (!inLobby()) { $('lost-msg').textContent = '다시 연결하는 중이에요…'; show('wait', false); show('lost'); input.enabled = false; }
  retryT = setTimeout(() => { if (code && !document.hidden) connect({ t: 'enter', code }); }, ms);
}
function hold(on) {                              // 짝꿍이 없는 동안 게임을 멈춘다
  waiting = on; $('wait-code').textContent = code; show('wait', on); if (on) show('lost', false); input.enabled = !on && !paused && $('ending').hidden;
}
function connect(first) {
  if (ws) { ws.onclose = null; ws.close(); }
  first.id = myId; status('연결 중…'); ws = USE_FIREBASE ? new FireSocket() : new WebSocket((location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + '/ws');
  ws.onfast = on => { if (on && mode === 'online') toast('⚡ 서로 직접 연결됐어요! 더 빨라져요', 2200); };
  ws.onopen = () => raw(first); ws.onclose = () => { if (code) { status('다시 연결하는 중…'); rejoin(); } else status('서버에 연결할 수 없어요.'); };
  ws.onmessage = e => {
    const m = JSON.parse(e.data);
    switch (m.t) {
      case 'err': if (mode === 'online') { code = ''; lost(m.m); } else { code = ''; status(m.m); } break;
      case 'created': code = m.code;
        if (mode === 'online') { game.promote(); isHost = true; hold(true); break; }
        if (isTouch) { phone(far || typed ? 'wait' : 'near'); $('ph-num').textContent = code; drawQR($('ph-qr'), `${here()}/?play=${code}`); }
        status(typed ? `아직 아무도 없어요. ${typed}번이 맞으면 이대로 기다려 주세요` : !isTouch ? '상대를 기다리는 중…' : far ? '이 코드를 짝꿍에게 알려주세요. 들어오면 바로 시작돼요!' : '짝꿍이 이 QR을 카메라로 찍으면 바로 시작돼요!');
        $('code').textContent = m.code; shareLink(m.code); show('room'); show('on-choose', false); break;
      case 'joined': status('들어왔어요! 시작할게요…'); code = first.code || code; raw({ t: 'hello', name: myName }); break;
      case 'hello': {                               // 방장: 손님 도착 (재접속 포함)
        const again = mode === 'online' && !game.world.s.win; waiting = false;
        if (!again) {
          readNames(); if (myName) names[me] = myName; if (m.name) names[other(me)] = String(m.name).slice(0, 10);
          mode = 'online'; isHost = true; hold(false); begin({ host: true, locals: [me], send });
        } else { hold(false); toast('다시 만났어요!'); }
        raw({ t: 'start', role: other(me), names, cp: game.players[other(me)].cp }); break;
      }
      case 'start': {
        const role = m.role === 'pig' ? 'pig' : 'rabbit', swapped = inLobby() && myName !== null && role !== me;
        me = role; isHost = false; waiting = false; mode = 'online';
        for (const w of ['pig', 'rabbit']) names[w] = String(m.names?.[w] || '').slice(0, 10) || (w === 'pig' ? '돼지' : '토끼');
        begin({ host: false, locals: [me], send }); game.pendingCp = m.cp | 0; if (swapped) toast(`짝꿍이 먼저 골라서 나는 ${ICON[me]}!`, 2600); break;
      }
      
      case 'left': if (mode === 'online') { if (!isHost) game.promote(); isHost = true; hold(true); } break;
      default: if (mode === 'online') {
        game.receive(m);
        if (game.pendingCp && m.w) { const p = game.players[me]; p.cp = game.pendingCp; game.pendingCp = 0; game.world.pose(); p.respawn(game.world); }
      }
    }
  };
}
function lost(m) { $('lost-msg').textContent = m; show('lost'); input.enabled = false; }
const here = () => location.origin + location.pathname.replace(/\/(index\.html)?$/, '');
/** 다른 기기에서 열 수 있는 주소들 */
async function origins() {
  if (['localhost', '127.0.0.1'].includes(location.hostname)) try { const i = await (await fetch('/info')).json(); if (i.ips.length) return i.ips.map(ip => `http://${ip}:${i.port}`); } catch { /* 주소를 못 얻으면 현재 주소 사용 */ }
  return [here()];   // GitHub 페이지는 주소 뒤에 폴더 이름이 붙는다
}
async function shareLink(c) { $('link').textContent = `${(await origins())[0]}/?room=${c}`; }

/* ── 휴대폰 두 대: PC는 QR만 보여준다 ── */
const qrCode = String(1000 + Math.random() * 9000 | 0); let qrIdx = 0;
function drawQR(c, url) {
  const q = qrcode(0, 'M'); q.addData(url); q.make();
  const n = q.getModuleCount(), g = c.getContext('2d'), k = 8; c.width = c.height = (n + 8) * k; g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.fillStyle = '#000';
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) g.fillRect((x + 4) * k, (y + 4) * k, k, k);
}
async function showQR() {
  const list = await origins(), url = `${list[qrIdx % list.length]}/?play=${qrCode}`; drawQR($('qr-img'), url);
  $('qr-link').textContent = url; show('b-qralt', list.length > 1);
}

/* ── 버튼 ── */
const on = (id, f) => { $(id).onclick = () => { audio.start(); f(); }; };
on('b-local', startLocal);
on('b-qr', () => { show('menu', false); show('qr'); showQR(); });
on('b-qralt', () => { qrIdx++; showQR(); });
const goFull = () => { if (!isTouch) return; try { document.documentElement.requestFullscreen?.({ navigationUI: 'hide' }).then(() => screen.orientation.lock?.('landscape')).catch(() => {}); } catch { /* 아이폰 등 미지원 */ } };
on('b-play', () => { typed = playCode; phoneGo({ t: 'enter', code: playCode }); });
on('b-split', () => { split = !split; view.cams[other(me)].fresh = view.cams[me].fresh = true; pause(false); });
on('b-swap', () => { order = [order[1], order[0]]; paintOrder(); });
function paintOrder() { $('p1').textContent = `${ICON[order[0]]} 왼쪽`; $('p2').textContent = `${ICON[order[1]]} 오른쪽`; }
on('b-online', () => { show('menu', false); show('online'); show('room', false); show('on-choose'); status(''); });
document.querySelectorAll('[data-role]').forEach(b => { b.onclick = () => { me = b.dataset.role; document.querySelectorAll('[data-role]').forEach(x => x.setAttribute('aria-pressed', x === b)); }; });
function phoneGo(first) { goFull(); myName = $('my-name').value.trim().slice(0, 10); store.set('me', myName); connect(first); }
on('b-near', () => { far = false; typed = ''; phoneGo({ t: 'create' }); });
on('b-far', () => phone('far'));
on('b-make', () => { far = true; typed = ''; phoneGo({ t: 'create' }); });
const enterCode = () => { const c = $('ph-code').value.trim(); if (!/^\d{4}$/.test(c)) return status('코드는 숫자 4자리예요.'); far = true; typed = c; phoneGo({ t: 'enter', code: c }); };
on('b-enter', enterCode); $('ph-code').onkeydown = e => { if (e.key === 'Enter') { audio.start(); enterCode(); } };
on('b-back', toMenu);
on('b-share', async () => {
  const url = `${here()}/?play=${code}`;
  try { if (navigator.share) return await navigator.share({ title: '꿀꿀깡총 소풍 대작전', text: `같이 하자! 방 코드 ${code}`, url }); } catch (e) { if (e.name === 'AbortError') return; }
  try { await navigator.clipboard.writeText(url); status('링크를 복사했어요. 붙여넣어 보내주세요!'); } catch { status(url); }
});
on('b-create', () => { typed = ''; goFull(); connect({ t: 'create' }); });
const join = () => { goFull(); const c = $('join').value.trim(); if (!/^\d{4}$/.test(c)) return status('방 코드 숫자 4자리를 입력해 주세요.'); typed = c; connect({ t: 'enter', code: c }); };
on('b-join', join); $('join').onkeydown = e => { if (e.key === 'Enter') { audio.start(); join(); } };
on('b-copy', async () => { try { await navigator.clipboard.writeText($('link').textContent); $('b-copy').textContent = '복사됨!'; } catch { const r = document.createRange(); r.selectNodeContents($('link')); getSelection().removeAllRanges(); getSelection().addRange(r); $('b-copy').textContent = 'Ctrl+C로 복사'; } setTimeout(() => { $('b-copy').textContent = '링크 복사'; }, 1600); });
document.querySelectorAll('.tomenu').forEach(b => { b.onclick = toMenu; });
on('b-resume', () => pause(false));
on('b-respawn', () => { for (const w of game.locals) if (!game.players[w].dead) game.players[w].die(.3, game); pause(false); });
on('b-mute', () => { $('b-mute').textContent = audio.toggleMute() ? '소리 켜기' : '소리 끄기'; });
on('again', () => {
  if (mode === 'local') return startLocal();
  if (waiting) return toast('상대가 다시 들어와야 시작할 수 있어요');
  begin({ host: true, locals: [me], send }); raw({ t: 'start', role: other(me), names, cp: 0 });
});
let paused = false; function pause(v) { paused = v; show('b-split', mode === 'online'); $('b-split').textContent = split ? '내 화면만 크게 보기' : '둘의 화면 나눠 보기'; show('pause', v); input.enabled = !v; }
addEventListener('keydown', e => {
  if (mode === 'menu' || !$('ending').hidden || !$('lost').hidden) return;
  if (e.code === 'Escape') pause(!paused);
  if (e.code === 'KeyV' && mode === 'online' && !paused) { split = !split; view.cams[other(me)].fresh = true; }
});

/* ── 메인 루프 ── */
view = new View($('c')); view.onBite = () => audio.sfx({ k: 'bite' }); toMenu(); paintOrder();
const query = new URLSearchParams(location.search), room = query.get('room'), 
  playCode = query.get('play') || (isTouch ? room : null);
document.body.classList.toggle('touch', isTouch); document.body.classList.toggle('web', location.protocol === 'https:');
setInterval(() => raw({ t: 'ka' }), 5000);   // 기다리는 동안에도 연결 유지
bindTouch($('stick-area'), $('knob'), { jump: $('t-jump'), skill: $('t-skill'), emote: $('t-emote') });
$('t-menu').onclick = () => { if ($('ending').hidden && $('lost').hidden && $('wait').hidden) pause(!paused); };
addEventListener('contextmenu', e => { if (isTouch) e.preventDefault(); });
$('my-name').value = store.get('me') || '';
if (playCode) { show('menu', false); $('ph-invite').textContent = playCode; phone('invite'); show('phone'); }
// 휴대폰이 화면을 끄거나 다른 앱으로 가면 바로 자리를 비우고, 돌아오면 이어서 한다
document.addEventListener('visibilitychange', () => {
  if (!code) return;
  if (!isTouch) { if (!document.hidden && ws?.readyState === 3) rejoin(0); return; }
  if (document.hidden) { clearTimeout(retryT); if (ws) { ws.onclose = null; ws.close(); ws = null; } } else rejoin(0);
});
if (room && !isTouch) { show('menu', false); show('online'); $('join').value = room; status('"들어가기"를 누르면 시작돼요!'); }
let last = performance.now(), sent = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.max(0, Math.min(.1, (now - last) / 1000)); last = now;
  if (paused && mode === 'menu') paused = false;
  const inp = readInputs(mode), stop = (paused && mode === 'local') || waiting;
  if (!stop) game.update(dt, mode === 'local' ? { [order[0]]: inp[0], [order[1]]: inp[1] } : { [me]: inp[0] });
  if (mode === 'online' && now - sent > (ws?.gap || 14) && ws && ws.bufferedAmount < 4096) { sent = now; send(game.pack()); }
  view.render(stop ? 0 : dt, views());
  if (mode !== 'menu') hud(); else set($('padinfo'), 'text', pads().length ? `🎮 게임패드 ${pads().length}개 연결됨` : '🎮 게임패드는 버튼을 한 번 누르면 인식돼요');
}
requestAnimationFrame(frame);
document.body.classList.remove('loading');                // 여기까지 와야 버튼이 동작한다
window.__g = { get game() { return game; }, get ws() { return ws; }, view };   // 개발자 도구에서 상태를 볼 때 사용
