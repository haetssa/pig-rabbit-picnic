// 두 기기를 서로 직접 잇는 지름길 (WebRTC). 같은 와이파이면 해외 서버를 거치지 않는다.
// 연결 정보만 Firebase 로 주고받고, 막혀 있으면 조용히 포기한다 → net.js 가 원래 길로 계속 보낸다
const ICE = [{ urls: 'stun:stun.l.google.com:19302' }];
export class Direct {
  /** caller: 먼저 거는 쪽(한 명만), signal(m): 상대에게 연결 정보 전달, on: { open, close, data(글) } */
  constructor(caller, signal, on) { this.caller = caller; this.signal = signal; this.on = on; this.tries = 0; this.job = Promise.resolve(); if (caller) this.call(); }
  get ready() { return this.s?.readyState === 'open' && this.e?.readyState === 'open'; }
  make() {
    this.reset(); const pc = this.pc = new RTCPeerConnection({ iceServers: ICE });
    pc.onicecandidate = e => { if (e.candidate && pc === this.pc) this.signal({ ice: e.candidate.toJSON() }); };
    pc.onconnectionstatechange = () => { if (pc === this.pc && ['failed', 'closed', 'disconnected'].includes(pc.connectionState)) this.fail(); };
    this.s = pc.createDataChannel('s', { negotiated: true, id: 1, ordered: false, maxRetransmits: 0 });   // 위치: 늦은 건 버린다
    this.e = pc.createDataChannel('e', { negotiated: true, id: 2 });                                       // 이벤트: 빠짐없이
    for (const c of [this.s, this.e]) { c.onmessage = m => this.on.data(m.data); c.onclose = () => { if (pc === this.pc) this.fail(); }; c.onopen = () => { if (pc === this.pc && this.ready) { this.up = true; clearTimeout(this.timer); this.on.open(); } }; }
    this.timer = setTimeout(() => { if (pc === this.pc && !this.ready) this.fail(); }, 12000);
    return pc;
  }
  async call() { this.tries++; const pc = this.make(); try { await pc.setLocalDescription(); this.signal({ sdp: pc.localDescription.toJSON() }); } catch { this.fail(); } }
  receive(m) {                                                // 순서대로 하나씩 처리
    this.job = this.job.then(async () => {
      if (this.done) return;
      if (m.sdp?.type === 'offer') { const pc = this.make(); await pc.setRemoteDescription(m.sdp); await pc.setLocalDescription(); this.signal({ sdp: pc.localDescription.toJSON() }); }
      else if (m.sdp) await this.pc?.setRemoteDescription(m.sdp);
      else if (m.ice) await this.pc?.addIceCandidate(m.ice);
    }).catch(() => {});
  }
  fail() { const was = this.up; this.reset(); if (was) this.on.close(); if (this.caller && !this.done && this.tries < 4) this.timer = setTimeout(() => this.call(), 6000); }
  reset() { clearTimeout(this.timer); this.up = false; const pc = this.pc; this.pc = this.s = this.e = null; pc?.close(); }
  close() { this.done = true; this.reset(); }
}
