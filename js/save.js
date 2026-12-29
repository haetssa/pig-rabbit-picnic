// 진행 기록. { v, s: { 스테이지번호: { t 최고시간, f 최소 넘어짐, b 최다 딸기 } } }  항목이 있으면 깬 것이다
const COUNT = 10, ABC = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';      // 헷갈리는 I L O U 는 뺐다
export const empty = () => ({ v: 1, s: {} });
const num = (v, max) => typeof v === 'number' && v >= 0 && v < 1e7 ? Math.min(Math.round(v), max) : null;
const low = (a, b) => a == null ? b ?? null : b == null ? a : Math.min(a, b);
const best = (a, b) => a && b ? { t: low(a.t, b.t), f: low(a.f, b.f), b: Math.max(a.b, b.b) } : { ...(a || b) };

/** 저장된 글이나 상대가 보낸 값을 안전한 기록으로 바꾼다 */
export function parse(x) {
  const out = empty(); let v = x;
  if (typeof x === 'string') try { v = JSON.parse(x); } catch { return out; }
  if (!v || typeof v.s !== 'object' || !v.s) return out;
  for (let i = 1; i <= COUNT; i++) { const r = v.s[i]; if (r && typeof r === 'object') out.s[i] = { t: num(r.t, 1e7), f: num(r.f, 1e7), b: num(r.b, 31) ?? 0 }; }
  return out;
}
export function merge(a, b) { const o = empty(); for (let i = 1; i <= COUNT; i++) if (a.s[i] || b.s[i]) o.s[i] = best(a.s[i], b.s[i]); return o; }
export const record = (save, id, { t, falls, berries }) => merge(save, { s: { [id]: { t: Math.round(t), f: falls, b: berries } } });
/** 고를 수 있는 가장 뒤 스테이지: 누구든 가장 멀리 깬 곳의 다음 */
export const openUpTo = (...saves) => Math.min(COUNT, 1 + Math.max(0, ...saves.flatMap(s => Object.keys(s.s).map(Number))));

// 이어하기 코드: 스테이지마다 6비트(깼는지 1 + 딸기 5) → 12글자 + 확인용 2글자
const check = t => { let h = 7; for (const c of t) h = (h * 33 + ABC.indexOf(c)) % 1021; return ABC[h >> 5] + ABC[h & 31]; };
export function encode(save) {
  let n = 0n; for (let i = COUNT; i >= 1; i--) { const r = save.s[i]; n = n << 6n | BigInt(r ? 32 | r.b : 0); }
  let t = ''; for (let i = 0; i < 12; i++) { t += ABC[Number(n & 31n)]; n >>= 5n; }
  return (t + check(t)).replace(/(.{5})(.{5})/, '$1-$2-');
}
export function decode(code) {
  const c = String(code).toUpperCase().replace(/[\s-]/g, '').replace(/O/g, '0').replace(/[IL]/g, '1'), t = c.slice(0, 12);
  if (c.length !== 14 || [...c].some(x => !ABC.includes(x)) || check(t) !== c.slice(12)) return null;
  let n = 0n; for (let i = 11; i >= 0; i--) n = n << 5n | BigInt(ABC.indexOf(t[i]));
  const o = empty(); for (let i = 1; i <= COUNT; i++) { const v = Number(n & 63n); n >>= 6n; if (v & 32) o.s[i] = { t: null, f: null, b: v & 31 }; }
  return o;
}
