// 블록 안에서는 칸 검사: 부품마다 모든 장면에서 칸 밖으로 나가거나 넘치는 요소를 찾는다
(async () => { const bad = []; if (!MAP.on) MAP.open(); await new Promise(r => setTimeout(r, 600));
  for (const id of Object.keys(MAPCFG.inside)) { document.querySelector('.mapparts').open = true; document.querySelector(`[data-p=${id}]`).click(); await new Promise(r => setTimeout(r, 120));
    const t = document.querySelector('#inside'), n = +t.querySelector('.inside__k').textContent.split('/')[1]; t.querySelector('[data-in=play]').click();
    for (let k = 0; k < n; k++) { const box = t.getBoundingClientRect();
      for (const e of t.querySelectorAll('*')) { const r = e.getBoundingClientRect();
        if (r.width && (r.right > box.right + 1 || r.left < box.left - 1)) bad.push([id, k + 1, e.className || e.tagName, 'out']);
        if (e.scrollWidth > e.clientWidth + 1 && e.clientWidth > 0 && getComputedStyle(e).overflowX === 'visible') bad.push([id, k + 1, e.className || e.tagName, 'overflow']); }
      if (box.right > innerWidth + 1) bad.push([id, k + 1, 'inside', 'offscreen']);
      t.querySelector('[data-in=next]').click(); } }
  return JSON.stringify({ w:innerWidth, n:bad.length, bad:bad.slice(0, 12) }); })()
