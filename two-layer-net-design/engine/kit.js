/* ---- 장면 도우미: 주제와 상관없이 같이 쓴다. node·store 는 주제의 자리표 AT 를 읽는다 ---- */
const LANE = 6;                                                 // 요청과 응답이 서로 다른 차선을 쓴다
// 길을 진행 방향의 오른쪽으로 d 만큼 옮긴다 (길은 축과 나란한 선분만 쓴다)
function shift(w, d){
  const p = w.filter((c, i) => !i || c[0] !== w[i-1][0] || c[1] !== w[i-1][1]);
  const nor = i => { const a = p[i], b = p[i+1], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(a[1] - b[1]) / l, (b[0] - a[0]) / l]; };
  return p.map((c, i) => { const n = nor(Math.max(0, i - 1)), m = nor(Math.min(p.length - 2, i)), k = Math.abs(n[0]*m[0] + n[1]*m[1]) > .99 ? [n[0], n[1]] : [n[0] + m[0], n[1] + m[1]]; return [c[0] + k[0]*d, c[1] + k[1]*d]; });
}
const node = (id, tone, icon, label, o = {}) => ({ id, kind:'block', x:AT[id][0] - 28, y:AT[id][1] - 28, w:56, d:56, h:46, tone, icon, label, ...o });
const store = (id, tone, icon, label, o = {}) => ({ id, kind:'cylinder', x:AT[id][0] - 28, y:AT[id][1] - 28, w:56, d:56, h:44, tone, icon, label, ...o });
