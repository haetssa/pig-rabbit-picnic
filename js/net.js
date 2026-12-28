// Firebase Realtime Database 로 두 사람을 잇는다. WebSocket 과 같은 모양이라 main.js 는 어느 쪽인지 몰라도 된다.
//   rooms/{코드}/seats/{자리}   { id, n(들어온 순서), at(마지막 신호) }   연결이 끊기면 서버가 지운다
//   rooms/{코드}/box/{자리}/s   상대가 보낸 최신 상태 (덮어쓰기)
//   rooms/{코드}/box/{자리}/e/* 상대가 보낸 이벤트 (순서대로, 읽으면 지운다)
// 두 기기가 직접 이어지면(p2p.js) 그 길로 먼저 보내고, Firebase 는 예비로 천천히 같이 보낸다. 번호를 붙여 두 번 온 것은 버린다
import { FIREBASE } from './config.js';
import { Direct } from './p2p.js';

const SDK = 'https://www.gstatic.com/firebasejs/10.12.2';
const SILENT = 25000, STALE = 90000;          // 상대가 이만큼 조용하면 나간 것으로 / 자리를 이만큼 방치하면 빈자리로
let ready;
const load = () => ready ||= (async () => {
  if (!FIREBASE) throw new Error('Firebase 설정이 없어요');
  const [app, d] = await Promise.all([import(`${SDK}/firebase-app.js`), import(`${SDK}/firebase-database.js`)]);
  const db = d.getDatabase(app.initializeApp(FIREBASE)); if (FIREBASE.emulator) d.connectDatabaseEmulator(db, '127.0.0.1', FIREBASE.emulator);
  let skew = 0; d.onValue(d.ref(db, '.info/serverTimeOffset'), s => { skew = s.val() || 0; });
  return { d, db, now: () => Date.now() + skew };
})().catch(e => { ready = null; throw e; });
const seatsOf = v => Object.entries(v || {}).filter(([, s]) => s.id).sort((a, b) => a[1].n - b[1].n);

export class FireSocket {
  readyState = 0; inflight = 0; fast = false; sn = 0; en = 0; gotS = 0; gotE = new Set(); off = []; me = 's' + Math.random().toString(36).slice(2, 12);
  constructor() { this.start().catch(e => { console.warn('연결 실패', e.message); this.drop(); }); }
  /** 밀린 상태가 많으면 새 상태를 잠시 안 보내게 한다 */
  get bufferedAmount() { return this.fast ? this.direct.s?.bufferedAmount || 0 : this.inflight > 12 ? 1e9 : 0; }
  get gap() { return this.fast ? 14 : 32; }

  async start() {
    this.f = await load(); if (this.readyState === 3) return;
    const { d, db } = this.f, timer = setTimeout(() => this.drop(), 12000);
    this.off.push(() => clearTimeout(timer), d.onValue(d.ref(db, '.info/connected'), s => {
      if (s.val() && !this.readyState) { clearTimeout(timer); this.readyState = 1; this.onopen?.(); }
      else if (!s.val() && this.readyState === 1) this.drop();
    }));
  }
  at(path) { return this.f.d.ref(this.f.db, `rooms/${this.code}/${path}`); }
  tell(m) { if (this.readyState === 1) this.onmessage?.({ data: typeof m === 'string' ? m : JSON.stringify(m) }); }

  send(text) {
    if (this.readyState !== 1) return;
    const { d } = this.f, fail = () => {};
    if (text === '{"t":"ka"}') {
      if (this.seated) d.set(this.at(`seats/${this.me}/at`), d.serverTimestamp()).catch(fail);
      if (this.peer && Date.now() - this.heard > SILENT) d.remove(this.at(`seats/${this.peer}`)).catch(fail);
      return;
    }
    if (!this.code) { this.enter(JSON.parse(text)).catch(e => { console.warn('입장 실패', e.message); this.drop(); }); return; }
    if (!this.peer) return;
    if (text.startsWith('{"t":"s"')) {
      text = `s${++this.sn}|${text}`; if (this.fast && this.direct.ready) { this.direct.s.send(text); if (Date.now() - (this.slowAt || 0) < 200) return; } this.slowAt = Date.now();
      this.inflight++; d.set(this.at(`box/${this.peer}/s`), text).catch(fail).finally(() => { this.inflight--; }); }
    else { text = `e${++this.en}|${text}`; if (this.fast && this.direct.ready) this.direct.e.send(text); d.push(this.at(`box/${this.peer}/e`), text).catch(fail); }
  }

  /** 상대에게서 온 것: s번호|상태, e번호|이벤트, r{연결 정보} */
  take(raw) {
    if (typeof raw !== 'string') return; this.heard = Date.now();
    if (raw[0] === 'r') return this.direct?.receive(JSON.parse(raw.slice(1)));
    const i = raw.indexOf('|'), n = +raw.slice(1, i), text = raw.slice(i + 1);
    if (raw[0] === 's') { if (n <= this.gotS) return; this.gotS = n; } else { if (this.gotE.has(n)) return; this.gotE.add(n); this.gotE.delete(n - 500); }
    this.tell(text);
  }
  /** 상대가 정해졌을 때. 먼저 와 있던 쪽이 직접 연결을 건다 */
  meet(peer, caller) {
    this.peer = peer; this.heard = Date.now(); this.gotS = 0; this.gotE = new Set(); const box = this.at(`box/${peer}/e`); let t;
    if (typeof RTCPeerConnection === 'undefined') return;
    this.direct = new Direct(caller, m => this.f.d.push(box, 'r' + JSON.stringify(m)).catch(() => {}), {
      data: x => this.take(x),
      open: () => { t = setTimeout(() => { if (this.direct?.ready) { this.fast = true; this.onfast?.(true); } }, 1000); },   // 먼저 보낸 시작 신호가 도착할 시간을 준다
      close: () => { clearTimeout(t); this.fast = false; this.onfast?.(false); },
    });
  }
  part() { this.direct?.close(); this.direct = null; this.fast = false; this.peer = null; }

  async enter(m) {
    const { d, now } = this.f; this.code = m.t === 'create' ? String(1000 + Math.random() * 9000 | 0) : String(m.code);
    let first; const got = new Promise((ok, no) => { first = d.onValue(this.at('seats'), ok, no); });
    await got;                                                            // 지금 상태를 받아 둬야 아래 판단이 정확하다
    await Promise.all([d.onDisconnect(this.at(`seats/${this.me}`)).remove(), d.onDisconnect(this.at(`box/${this.me}`)).remove()]);
    const res = await d.runTransaction(this.at('seats'), v => {
      const live = seatsOf(v).filter(([, s]) => s.id !== m.id && !(now() - s.at > STALE)), next = Object.fromEntries(live);   // 끊긴 줄 모르고 남은 내 예전 자리는 치운다
      if (live.length < (m.t === 'create' ? 1 : 2) && (live.length || m.t !== 'join')) next[this.me] = { id: m.id, n: live.length ? live[live.length - 1][1].n + 1 : 1, at: now() };
      return next;
    }, { applyLocally: false });
    first(); if (this.readyState !== 1) return this.leaveRoom();
    const seats = seatsOf(res.snapshot.val());
    if (!seats.some(([k]) => k === this.me)) {
      this.leaveRoom(); this.code = null;
      if (m.t === 'create') return this.enter(m);                         // 이미 쓰는 번호면 다른 번호로
      return this.tell({ t: 'err', m: seats.length ? '이미 두 명이 들어간 방이에요.' : '그런 방이 없어요. 코드를 다시 확인해 주세요.' });
    }
    this.seated = true; const host = seats.find(([k]) => k !== this.me)?.[0]; if (host) this.meet(host, false);
    const hear = s => { if (s.val() != null) this.take(s.val()); };
    this.off.push(
      d.onChildAdded(this.at(`box/${this.me}/e`), s => { hear(s); d.remove(s.ref).catch(() => {}); }),
      d.onValue(this.at(`box/${this.me}/s`), hear));
    this.tell(this.peer ? { t: 'joined' } : { t: 'created', code: this.code });
    let beat; this.off.push(d.onValue(this.at('seats'), s => {
      const v = s.val() || {}; if (!v[this.me]?.id) return this.drop();    // 내 자리가 치워졌다: 다시 들어가야 한다
      const other = seatsOf(v).find(([k]) => k !== this.me)?.[0] || null;
      if (this.peer && other !== this.peer) { d.remove(this.at(`box/${this.peer}`)).catch(() => {}); this.part(); this.tell({ t: 'left' }); }
      if (other && !this.peer) this.meet(other, true);
      if (other && v[other].at !== beat) { beat = v[other].at; this.heard = Date.now(); }
    }));
  }
  leaveRoom() {
    if (!this.code || !this.f) return; const { d } = this.f;
    for (const k of ['seats', 'box']) { const r = this.at(`${k}/${this.me}`); d.remove(r).catch(() => {}); d.onDisconnect(r).cancel().catch(() => {}); }
  }
  /** 연결을 끝낸다. onclose 를 비워 두고 부르면 조용히 나간다 */
  drop() { if (this.readyState === 3) return; this.readyState = 3; this.off.forEach(f => f()); this.off = []; this.part(); this.leaveRoom(); this.onclose?.(); }
  close() { this.drop(); }
}
