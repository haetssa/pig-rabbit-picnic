import { Game, allBerries } from './sim.js';
import { View } from './view.js';
import { input, release, readInputs, labels, pads, isTouch, bindTouch } from './input.js';
import qrcode from '../vendor/qrcode.mjs';
import { STAGES } from './stages/index.js';
import { Assist } from './assist.js';
import { Partner } from './partner.js';
import { Chat } from './chat.js';
import * as rec from './save.js';
import * as audio from './audio.js';
import { USE_FIREBASE } from './config.js';
import { FireSocket } from './net.js';

const $ = id => document.getElementById(id), show = (id, on = true) => { $(id).hidden = !on; };
const ICON = { pig: '🐷', rabbit: '🐰' }, other = w => w === 'pig' ? 'rabbit' : 'pig';
const names = { pig: '돼지', rabbit: '토끼' };
let game, view, mode = 'menu', me = 'pig', order = ['pig', 'rabbit'], split = !isTouch, ws = null, isHost = true, waiting = false;
let pal = null;                                   // 혼자 연습할 때 짝꿍을 움직이는 컴퓨터
let playing = false, peerSave = rec.empty(), assist = new Assist(), stuck = false;   // playing: 스테이지 안에 있는지 (지도·메뉴면 false)
let code = '', myName = null, retryT = 0;         // 재접속에 쓰는 방 코드
const myId = Math.random().toString(36).slice(2);

/* ── 저장된 설정 ── */
const store = { get(k) { try { return localStorage.getItem('pr_' + k); } catch { return null; } }, set(k, v) { try { localStorage.setItem('pr_' + k, v); return true; } catch { return false; /* 저장 불가 환경 */ } } };
for (const w of ['pig', 'rabbit']) { $('name-' + w).value = store.get(w) || ''; $('name-' + w).oninput = e => store.set(w, e.target.value.trim()); }
const readNames = () => { for (const w of ['pig', 'rabbit']) names[w] = $('name-' + w).value.trim().slice(0, 10) || (w === 'pig' ? '돼지' : '토끼'); };

/* ── 진행 기록 ── */
let mySave = rec.parse(store.get('save'));           // 저장이 막혀 있어도 창을 닫기 전까지는 기억한다
const keep = s => { mySave = rec.merge(rec.merge(mySave, rec.parse(store.get('save'))), s); return store.set('save', JSON.stringify(mySave)); };
const count = s => { let n = 0; for (let b = s.berries; b; b >>>= 1) n += b & 1; return n; };
const say = () => STAGES[game.stage - 1].say;
const total = () => STAGES[game.stage - 1].L.BERRIES.length, all = () => allBerries(game.world.s, game.stage);
const openTo = () => mode === 'solo' ? STAGES.length : rec.openUpTo(mySave, mode === 'online' ? peerSave : rec.empty());
/** 깼을 때 한 번만 저장한다. 손님은 방장이 보낸 상태로 알게 된다 */
function saveClear() {
  if (game.saved) return; game.saved = true; if (mode === 'solo') { $('end-msg').textContent = '연습이라 기록에는 남지 않아요.'; return; }
  const s = game.world.s, r = { t: s.t, falls: s.falls, berries: count(s) };
  peerSave = rec.record(peerSave, game.stage, r); $('end-msg').textContent = keep(rec.record(rec.empty(), game.stage, r)) ? '진행 기록을 저장했어요.' : '이 브라우저에서는 저장이 막혀 있어요. 이어하기 코드를 적어 두세요.';
}

/* ── 게임 시작/종료 ── */
const PANELS = ['menu', 'online', 'phone', 'qr', 'wait', 'pause', 'ending', 'lost', 'map', 'save', 'kakao'];
function begin(opts) {
  game = new Game({ ...opts, onEvent }); pal = mode === 'solo' ? new Partner(other(me)) : null; view.bind(game); audio.setBoss(false); playing = true; assist = new Assist();
  document.body.classList.toggle('online', mode === 'online'); document.body.classList.add('playing'); for (const p of PANELS) show(p, false);
  paused = false; chat.toggle(false); input.enabled = true; $('t-skill').firstChild.textContent = me === 'pig' ? '💥' : '🥕'; showHud();
}
function startLocal() { readNames(); mode = 'local'; openMap(); }
function startSolo() { mode = 'solo'; openMap(); }
/** 내가 할 동물. 연습할 때는 나머지 하나를 컴퓨터가 맡는다 */
function setRole(w) {
  me = w; document.querySelectorAll('[data-role]').forEach(x => x.setAttribute('aria-pressed', x.dataset.role === w)); if (mode !== 'solo') return;
  readNames(); const n = isTouch && $('my-name').value.trim().slice(0, 10); if (n) names[me] = n; names[other(me)] = '연습 짝꿍';
}
/** 메뉴와 지도 뒤에 보이는 풍경 */
function backdrop() {
  playing = false; paused = false; pal = null; input.enabled = false; stuck = false;
  game = new Game({ onEvent() {} }); for (const w in game.players) game.players[w].yaw = w === 'pig' ? .15 : -.15; view.bind(game); audio.setBoss(false); document.body.classList.remove('playing', 'feast'); cache.feast = false;
  for (const p of [...PANELS, 'hud']) show(p, false);
}
/* ── 스테이지 지도 ── */
const boss = () => mode !== 'online' || isHost;       // 스테이지를 고를 수 있는 사람
function openMap() {
  backdrop(); document.body.classList.toggle('online', mode === 'online'); show('map'); const solo = mode === 'solo'; if (solo) setRole(me);
  $('map-title').textContent = solo ? '🤖 혼자 연습' : '어디로 갈까요?'; show('map-role', solo); show('map-who', !solo);
  $('map-who').textContent = `🐷 ${names.pig} ♥ 🐰 ${names.rabbit}`; $('map-msg').textContent = solo ? '나머지 한 마리는 컴퓨터가 움직여요. 연습에서는 전부 열려 있고, 기록은 남지 않아요.' : boss() ? '' : '방장이 스테이지를 고르고 있어요. 채팅으로 의견을 보내 보세요!';
  const top = openTo(), time = t => `${t / 60 | 0}:${String(t % 60).padStart(2, '0')}`;
  $('stages').replaceChildren(...STAGES.map(s => {
    const b = document.createElement('button'), r = mySave.s[s.id], open = s.World && s.id <= top, i = document.createElement('i'), n = document.createElement('span'), m = document.createElement('small');
    i.textContent = s.icon; n.textContent = `${s.id}. ${s.name}`; m.textContent = !s.World ? '준비 중' : !open ? '🔒 앞 스테이지를 깨면 열려요' : r ? `✓ 🍓${r.b}/${s.L.BERRIES.length}${r.t == null ? '' : ' · ' + time(r.t)}` : '도전!';
    b.append(i, n, m); b.className = !open ? 'lock' : r ? 'done' : 'new'; b.disabled = !open || !boss(); b.onclick = () => { audio.start(); play(s.id); }; return b;
  }));
}
/** 방장(또는 한 컴퓨터)이 스테이지를 시작한다. run 은 판마다 달라서 지난 판의 늦은 메시지를 걸러낸다 */
function play(stage) {
  if (mode !== 'online') return begin({ stage });
  if (waiting) return toast('짝꿍이 다시 들어와야 시작할 수 있어요');
  const run = 1 + Math.random() * 1e9 | 0; begin({ stage, run, host: true, locals: [me], send }); raw({ t: 'start', role: other(me), names, cp: 0, stage, run });
}
function toMap() { if (mode === 'online') raw({ t: 'lobby', role: other(me), names, save: mySave }); openMap(); }
/** 휴대폰 첫 화면의 단계: home 고르기 · far 방 코드 · invite 링크로 초대받음 · near QR 보여주기 · wait 코드 알려주고 기다리기 */
let far = false, typed = '';
function phone(v) { $('phone').dataset.v = v; status(''); }
function toMenu() {
  mode = 'menu'; waiting = false; code = ''; clearTimeout(retryT); input.enabled = false; if (ws) { ws.onclose = null; ws.close(); ws = null; }
  backdrop(); document.body.classList.remove('online'); chat.reset(); peerSave = rec.empty(); show('kakao', KAKAO);
  if (isTouch) { phone('home'); show('phone'); show('menu', false); } else show('menu');
}
const views = () => !playing ? [] : mode === 'local' ? order : split && mode === 'online' ? [me, other(me)] : [me];

function onEvent(e) {
  view.event(e); audio.sfx(e);
  if (e.k === 'berry') { pop('berries'); if (all()) toast(game.stage === 1 ? '딸기를 전부 모았어요! 끝까지 가면 특별한 일이…♥' : '딸기를 전부 모았어요! ♥', 2800); }
  if (e.k === 'heal') toast(`${ICON[e.who]} 하트 +1 ♥`, 900);
  if (e.k === 'gate') toast('통했다! ♥');
  if (e.k === 'bell') toast('딸랑! 꽃 승강기가 깨어났어요');
  if (e.k === 'dock') toast('도착! 둘이 함께 해냈어요');
  if (e.k === 'puff') toast('꽃 안에 아무도 없어요!', 1100);
  if (e.k === 'bridge') toast('벌집 다리가 솟아올라요!');
  if (e.k === 'guard') toast('경비벌이 잠들었어요!', 1300);
  if (e.k === 'press') toast(['얼음 고리에 쏙! 다리가 생겨요', '눈사람 몸통 완성!', game.world.s.body ? '좋아요! 이제 돼지가 널빤지 끝에서 쿵!' : '좋아요! 이제 큰 눈덩이로 몸통을 만들어요'][e.i], 1800);
  if (e.k === 'big') toast('충분히 커졌어요!', 1200);
  if (e.k === 'heavy') toast('끙! 무거워요. 둘이 함께 밀어요', 1200);
  if (e.k === 'small') toast('아직 작아요. 더 굴려서 키워요', 1300);
  if (e.k === 'fix') toast(e.all ? '블록 다리 완성!' : '찰칵! 딱 맞았어요', 1200);
  if (e.k === 'miss') toast('아깝다! 가운데 왔을 때 맞혀요', 1200);
  if (e.k === 'charge') toast(e.n ? `태엽 ${e.n}칸!` : '태엽이 풀렸어요. 다시 0칸', 900);
  if (e.k === 'empty') toast('돼지가 먼저 태엽을 감아야 해요', 1300);
  if (e.k === 'crash') toast('쿵! 벽에 막혀 출발점으로 돌아가요', 2000);
  if (e.k === 'switch') toast(e.n === 2 ? '벽이 열렸어요! 이제 끝까지!' : '좋아요! 이제 하나 남았어요');
  if (e.k === 'pad') toast(`${ICON[e.who]} 준비! 같이 눌러요`, 700);
  if (e.k === 'boss') {
    if (e.m === 'intro') { audio.setBoss(true); toast(say().intro, 2400); }
    if (e.m === 'reset') toast('둘 다 쓰러졌어요… 다시 도전!', 2400);
    if (e.m === 'clang') toast(say().clang);
    if (e.m === 'dead') { audio.setBoss(false); toast(say().dead, 2600); }
  }
  if (e.k === 'win') { const g = game, feast = g.stage === 1 && all(); saveClear(); if (feast) toast('딸기 24개로 만든 케이크!', 2600); setTimeout(() => {
    if (!playing || game !== g || !game.world.s.win) return;
    $('end-title').textContent = feast ? '🍰 딸기를 다 모은 완벽한 소풍!' : say().end;
    const s = game.world.s, t = Math.round(s.t), n = count(s);
    $('end-names').textContent = `${names.pig} ♥ ${names.rabbit}`; $('end-time').textContent = `${t / 60 | 0}분 ${t % 60}초`; $('end-berry').textContent = `${n} / ${total()}`; $('end-fall').textContent = `${s.falls}번`;
    const nx = STAGES[g.stage]; show('again', boss()); show('end-map', boss()); show('next', boss() && !!nx?.World); if (!boss()) $('end-msg').textContent += ' 방장이 다음을 고르고 있어요.'; else if (nx && !nx.World) $('end-msg').textContent += ` 다음 스테이지 "${nx.name}"은 준비 중이에요.`; chat.toggle(false); show('ending'); input.enabled = false;
  }, feast ? 8000 : 3200); }
}

/* ── HUD ── */
let toastT; function toast(m, ms = 1700) { $('toast').textContent = m; $('toast').classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => $('toast').classList.remove('on'), ms); }
function pop(id) { const e = $(id); e.classList.remove('pop'); void e.offsetWidth; e.classList.add('pop'); }
function showHud() { show('hud'); }
const cache = {}; const set = (el, k, v) => { const key = el.id + k; if (cache[key] === v) return; cache[key] = v; k === 'text' ? el.textContent = v : k === 'html' ? el.innerHTML = v : k === 'cls' ? el.className = v : el.style[k] = v; };
function hud() {
  const feast = game.stage === 1 && !!game.world.s.win && all(); if (game.world.s.win) saveClear(); if (cache.feast !== feast) document.body.classList.toggle('feast', cache.feast = feast);
  view.panel = feast && !$('ending').hidden;
  const vs = views(), s = game.world.s, n = vs.length, c = count(s);
  set($('berries'), 'text', `🍓 ${c} / ${total()}`); show('divider', n === 2);
  const b = s.boss, fight = game.world.fight; show('bosshp', fight); set($('bossname'), 'text', STAGES[game.stage - 1].boss); if (fight) set($('bosshearts'), 'text', '●'.repeat(Math.max(0, b.hp)) + '○'.repeat(3 - Math.max(0, b.hp)));
  for (let i = 0; i < 2; i++) {
    const who = vs[i], box = $('v' + i); show('v' + i, !!who); if (!who) continue;
    set(box, 'cls', 'half ' + who); set(box, 'left', i * 100 / n + '%'); set(box, 'width', 100 / n + '%');
    set($('who' + i), 'text', `${ICON[who]} ${names[who]}`);
    const o = other(who), q = view.project(o, who, i, n), ask = pal?.say || '', mine = mode === 'local' || who === me, l = labels(mode, mode === 'local' ? i : 0);
    const st = STAGES[game.stage - 1], line = mine ? st.hint(game, who) : '', more = line && stuck && st.help[game.world.section(game)], text = line + (more ? `<span class="help">💡 ${more}</span>` : '') + (ask && !q.ok ? `<span class="help">${ICON[o]} “${ask}”</span>` : ''); show('hint' + i, !!text);
    set($('hint' + i), 'html', text.replace(/\[([MJS])\]/g, (_, k) => `<kbd>${l[k]}</kbd>`));   // 고정 문구만 들어간다
    set($('hp' + i), 'text', fight || game.players[who].hp < 3 ? '♥'.repeat(Math.max(0, game.players[who].hp)) + '♡'.repeat(3 - Math.max(0, game.players[who].hp)) : '');
    // 상대 캐릭터 이름표
    const tag = $('tag' + i); show('tag' + i, q.ok); if (q.ok) { set(tag, 'text', names[o]); tag.style.transform = `translate(${q.x}px,${q.y}px) translate(-50%,-100%)`; }
    for (const w of ['pig', 'rabbit']) { const t = chat.bubble(w) || (pal?.who === w ? pal.say : ''), el = $('bub' + i + w), p = t ? w === o ? q : view.project(w, who, i, n) : null; show(el.id, !!p?.ok); if (p?.ok) { set(el, 'text', t); el.style.transform = `translate(${p.x}px,${p.y - (w === o ? 28 : 0)}px) translate(-50%,-100%)`; } }
  }
  for (let i = vs.length; i < 2; i++) for (const k of ['tag' + i, `bub${i}pig`, `bub${i}rabbit`]) show(k, false);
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
  waiting = on; $('wait-code').textContent = code; show('wait', on); if (on) show('lost', false); if (on) chat.toggle(false); input.enabled = playing && !on && !paused && $('ending').hidden;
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
        if (mode === 'online') { if (playing) game.promote(); isHost = true; hold(true); break; }
        if (isTouch) { phone(far || typed ? 'wait' : 'near'); $('ph-num').textContent = code; drawQR($('ph-qr'), `${here()}/?play=${code}`); }
        status(typed ? `아직 아무도 없어요. ${typed}번이 맞으면 이대로 기다려 주세요` : !isTouch ? '상대를 기다리는 중…' : far ? '이 코드를 짝꿍에게 알려주세요. 들어오면 바로 시작돼요!' : '짝꿍이 이 QR을 카메라로 찍으면 바로 시작돼요!');
        $('code').textContent = m.code; shareLink(m.code); show('room'); show('on-choose', false); break;
      case 'joined': status('들어왔어요! 시작할게요…'); code = first.code || code; raw({ t: 'hello', name: myName, save: mySave }); break;
      case 'hello': {                               // 방장: 손님 도착 (재접속 포함)
        const again = mode === 'online' && playing && !game.world.s.win, met = mode === 'online'; waiting = false; peerSave = rec.parse(m.save);
        if (!met) {
          readNames(); if (myName) names[me] = myName; if (m.name) names[other(me)] = String(m.name).slice(0, 10);
          mode = 'online'; isHost = true;
        }
        hold(false); if (!again) { toMap(); break; }
        toast('다시 만났어요!'); raw({ t: 'start', role: other(me), names, cp: game.players[other(me)].cp, stage: game.stage, run: game.run }); break;
      }
      case 'lobby': case 'start': {
        const role = m.role === 'pig' ? 'pig' : 'rabbit', swapped = inLobby() && myName !== null && role !== me;
        if (m.t === 'start' && !STAGES[m.stage - 1]?.World) { lost('짝꿍과 게임 버전이 달라요. 둘 다 새로고침해 주세요.'); break; }
        me = role; isHost = false; waiting = false; mode = 'online';
        for (const w of ['pig', 'rabbit']) names[w] = String(m.names?.[w] || '').slice(0, 10) || (w === 'pig' ? '돼지' : '토끼');
        if (m.t === 'lobby') { peerSave = rec.parse(m.save); openMap(); } else { begin({ stage: m.stage, run: m.run, host: false, locals: [me], send }); game.pendingCp = m.cp | 0; }
        if (swapped) toast(`짝꿍이 먼저 골라서 나는 ${ICON[me]}!`, 2600); break;
      }
      case 'chat': if (mode === 'online') { chat.add(other(me), names[other(me)], m.x); audio.sfx({ k: 'chat' }); } break;
      case 'left': if (mode === 'online') { if (!isHost && playing) game.promote(); isHost = true; hold(true); } break;
      default: if (mode === 'online' && playing) {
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

/* ── 채팅 ── */
const chat = new Chat({ box: $('chat'), input: $('chat-in'), quick: $('chat-quick'), log: $('chatlog') }, {
  send(x) { if (waiting) return toast('짝꿍이 돌아오면 보낼 수 있어요'); raw({ t: 'chat', x }); chat.add(me, names[me], x); },
  toggle(v) { if (v) release(); },
});
const canChat = () => mode === 'online' && !waiting && !paused && $('lost').hidden && $('save').hidden;
document.querySelectorAll('.b-chat').forEach(b => { b.onclick = () => { audio.start(); if (canChat()) chat.toggle(!chat.open); }; });

/* ── 이어하기 코드 · 카톡 안내 ── */
const KAKAO = /KAKAOTALK/i.test(navigator.userAgent);
document.querySelectorAll('.b-save').forEach(b => { b.onclick = () => { $('save-code').textContent = rec.encode(mySave); $('save-msg').textContent = ''; $('save-in').value = ''; show('save'); }; });
$('b-saveclose').onclick = () => show('save', false);
$('b-savecopy').onclick = async () => { try { await navigator.clipboard.writeText($('save-code').textContent); $('save-msg').textContent = '복사했어요!'; } catch { $('save-msg').textContent = '코드를 길게 눌러 복사해 주세요.'; } };
$('b-saveload').onclick = () => {
  const s = rec.decode($('save-in').value); if (!s) { $('save-msg').textContent = '코드가 맞지 않아요. 다시 확인해 주세요.'; return; }
  const ok = keep(s); $('save-code').textContent = rec.encode(mySave); $('save-msg').textContent = ok ? '기록을 되살렸어요!' : '되살렸지만, 이 브라우저에는 저장할 수 없어요.';
  if (!$('map').hidden) { const m = $('save-msg').textContent; if (boss()) toMap(); else openMap(); show('save'); $('save-msg').textContent = m; }
};
$('save-in').onkeydown = e => { if (e.key === 'Enter') $('b-saveload').click(); };
$('b-kakao').onclick = () => { location.href = 'kakaotalk://web/openExternal?url=' + encodeURIComponent(code ? `${here()}/?play=${code}` : location.href); };

/* ── 버튼 ── */
const on = (id, f) => { $(id).onclick = () => { audio.start(); f(); }; };
on('b-local', startLocal); on('b-solo', startSolo); on('b-solo2', () => { goFull(); store.set('me', $('my-name').value.trim().slice(0, 10)); startSolo(); });
on('b-qr', () => { show('menu', false); show('qr'); showQR(); });
on('b-qralt', () => { qrIdx++; showQR(); });
const goFull = () => { if (!isTouch) return; try { document.documentElement.requestFullscreen?.({ navigationUI: 'hide' }).then(() => screen.orientation.lock?.('landscape')).catch(() => {}); } catch { /* 아이폰 등 미지원 */ } };
on('b-play', () => { typed = playCode; phoneGo({ t: 'enter', code: playCode }); });
on('b-split', () => { split = !split; view.cams[other(me)].fresh = view.cams[me].fresh = true; pause(false); });
on('b-swap', () => { order = [order[1], order[0]]; paintOrder(); });
function paintOrder() { $('p1').textContent = `${ICON[order[0]]} 왼쪽`; $('p2').textContent = `${ICON[order[1]]} 오른쪽`; }
on('b-online', () => { show('menu', false); show('online'); show('room', false); show('on-choose'); status(''); });
document.querySelectorAll('[data-role]').forEach(b => { b.onclick = () => setRole(b.dataset.role); });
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
on('b-respawn', () => { for (const w of pal ? [me] : game.locals) if (!game.players[w].dead) game.players[w].die(.3, game); pause(false); });
on('b-call', () => { const p = game.players[pal.who]; p.cp = game.players[me].cp; p.dead = 0; p.die(.3, game); pal = new Partner(pal.who); pause(false); });   // 짝꿍이 엉뚱한 데 있을 때
on('b-mute', () => { $('b-mute').textContent = audio.toggleMute() ? '소리 켜기' : '소리 끄기'; });
on('again', () => play(game.stage)); on('next', () => play(game.stage + 1)); on('end-map', toMap); on('b-tomap', toMap);
let paused = false; function pause(v) { paused = v; show('b-split', mode === 'online'); show('b-tomap', boss()); show('b-call', !!pal); chat.toggle(false); $('b-split').textContent = split ? '내 화면만 크게 보기' : '둘의 화면 나눠 보기'; show('pause', v); input.enabled = !v; }
addEventListener('keydown', e => {
  if (e.code === 'Enter' && canChat() && !(e.target instanceof HTMLButtonElement || e.target instanceof HTMLInputElement)) { e.preventDefault(); chat.toggle(true); return; }
  if (!playing || !$('ending').hidden || !$('lost').hidden) return;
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
show('kakao', KAKAO);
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
  const inp = readInputs(mode), stop = (paused && mode !== 'online') || waiting;
  if (!stop) game.update(dt, pal ? { [me]: inp[0], [pal.who]: pal.think(game, dt) } : mode === 'local' ? { [order[0]]: inp[0], [order[1]]: inp[1] } : { [me]: inp[0] });
  if (playing && !stop) stuck = assist.update(dt, game.world.section(game), game.world.s.falls);
  if (mode === 'online' && playing && now - sent > (ws?.gap || 14) && ws && ws.bufferedAmount < 4096) { sent = now; send(game.pack()); }
  view.render(stop ? 0 : dt, views());
  if (playing) hud(); else if (mode === 'menu') set($('padinfo'), 'text', pads().length ? `🎮 게임패드 ${pads().length}개 연결됨` : '🎮 게임패드는 버튼을 한 번 누르면 인식돼요');
}
requestAnimationFrame(frame);
document.body.classList.remove('loading');                // 여기까지 와야 버튼이 동작한다
window.__g = { get game() { return game; }, get ws() { return ws; }, view };   // 개발자 도구에서 상태를 볼 때 사용
