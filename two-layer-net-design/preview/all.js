// 검사 모음(주제와 상관없이 씀): 움직임(창 상태와 무관하게 tick 을 직접 돌림), 길 강조, 상황별 코드
window.T = {
  drive(n, dt = 16.7){ const hs = cur.ents.map(hull), seen = new Map(); let jump = 0, still = 0, sum = 0, cold = 0;
    for (let k = 0; k < n; k++) { LIVE.tick(dt); const cs = document.querySelectorAll('#pk circle'); sum += cs.length;
      cs.forEach(c => { const x = +c.getAttribute('cx'), y = +c.getAttribute('cy'), p = seen.get(c), vis = !hs.some(h => inside([x, y], h));
        if (p) { const d = Math.hypot(x - p.x, y - p.y); if (vis && p.vis) jump = Math.max(jump, d); p.still = d < .05 ? p.still + 1 : 0; still = Math.max(still, p.still); Object.assign(p, { x, y, vis }); } else seen.set(c, { x, y, vis, still:0 }); });
      // 점이 있는 길의 조각은 모두 강조되어 있어야 한다
      for (const d of LIVE.state.dots) if (!d.bg) for (const id of d.r.pc || []) { const l = cur.links.find(q => q.id === id), e = l && live.get(`link:${id}:${l.pts.length}`); if (e && !e.el.classList.contains('is-hot')) cold++; } }
    return `점 ${Math.round(sum / n)} 최대 ${jump.toFixed(1)}px 멈춤 ${still} 꺼진길 ${cold}`; },
  motion(lv){ setPlay(false); LIVE.level(lv); const o = []; for (let s = 0; s < steps.length; s++) { go(s, false); o.push(`${lv} ${s + 1}단계 ${T.drive(200)}`); } setPlay(true); return o.join('\n'); },
  situ(sec = 30, keys){ if (!MAP.on) MAP.open(); setPlay(false); const o = []; for (const k of (keys || SITU.map(x => x.key))) { LIVE.situation(k); const m = T.drive(200); for (let i = 0; i < (sec - 3.3) * 20; i++) LIVE.tick(50); const S = LIVE.stats(), c = S.codes, tot = Object.values(c).reduce((a, b) => a + b, 0) + S.open + S.lost; o.push(`${k}: ${m} | 보냄 ${S.sent} = ${tot} ${JSON.stringify(c)} 열림 ${S.open} 잃음 ${S.lost} | ${S.log.map(e => e.t + 's ' + e.text).join(' / ')}`); } LIVE.situation(SITU[0].key); for (let i = 0; i < 400; i++) LIVE.tick(50); o.push('정상 복귀: ' + '처리 중 ' + LIVE.stats().open); setPlay(true); return o.join('\n'); },
};
1
