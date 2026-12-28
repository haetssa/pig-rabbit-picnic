// Firebase Realtime Database 로 두 사람을 잇는다. WebSocket 과 같은 모양이라 main.js 는 어느 쪽인지 몰라도 된다.
//   rooms/{코드}/seats/{자리}   { id, n(들어온 순서), at(마지막 신호) }   연결이 끊기면 서버가 지운다
//   rooms/{코드}/box/{자리}/s   상대가 보낸 최신 상태 (덮어쓰기)
//   rooms/{코드}/box/{자리}/e/* 상대가 보낸 이벤트 (순서대로, 읽으면 지운다)
import { FIREBASE } from './config.js';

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
  readyState = 0; gap = 32; inflight = 0; off = []; me = 's' + Math.random().toString(36).slice(2, 12);
  constructor() { this.start().catch(e => { console.warn('연결 실패', e.message); this.drop(); }); }
  /** 밀린 상태가 많으면 새 상태를 잠시 안 보내게 한다 */
  get bufferedAmount() { return this.inflight > 12 ? 1e9 : 0; }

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
    if (text.startsWith('{"t":"s"')) { this.inflight++; d.set(this.at(`box/${this.peer}/s`), text).catch(fail).finally(() => { this.inflight--; }); }
    else d.push(this.at(`box/${this.peer}/e`), text).catch(fail);
  }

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
    this.seated = true; this.heard = Date.now(); this.peer = seats.find(([k]) => k !== this.me)?.[0] || null;
    const hear = s => { if (s.val() == null) return; this.heard = Date.now(); this.tell(s.val()); };
    this.off.push(
      d.onChildAdded(this.at(`box/${this.me}/e`), s => { hear(s); d.remove(s.ref).catch(() => {}); }),
      d.onValue(this.at(`box/${this.me}/s`), hear));
    this.tell(this.peer ? { t: 'joined' } : { t: 'created', code: this.code });
    let beat; this.off.push(d.onValue(this.at('seats'), s => {
      const v = s.val() || {}; if (!v[this.me]?.id) return this.drop();    // 내 자리가 치워졌다: 다시 들어가야 한다
      const other = seatsOf(v).find(([k]) => k !== this.me)?.[0] || null;
      if (this.peer && other !== this.peer) { d.remove(this.at(`box/${this.peer}`)).catch(() => {}); this.peer = null; this.tell({ t: 'left' }); }
      if (other && !this.peer) { this.peer = other; this.heard = Date.now(); }
      if (other && v[other].at !== beat) { beat = v[other].at; this.heard = Date.now(); }
    }));
  }
  leaveRoom() {
    if (!this.code || !this.f) return; const { d } = this.f;
    for (const k of ['seats', 'box']) { const r = this.at(`${k}/${this.me}`); d.remove(r).catch(() => {}); d.onDisconnect(r).cancel().catch(() => {}); }
  }
  /** 연결을 끝낸다. onclose 를 비워 두고 부르면 조용히 나간다 */
  drop() { if (this.readyState === 3) return; this.readyState = 3; this.off.forEach(f => f()); this.off = []; this.leaveRoom(); this.onclose?.(); }
  close() { this.drop(); }
}
