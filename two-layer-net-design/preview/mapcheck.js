(async () => { const bad = [], R = e => e.getBoundingClientRect(), hit = (a, b) => Math.min(a.right,b.right) - Math.max(a.left,b.left) > 2 && Math.min(a.bottom,b.bottom) - Math.max(a.top,b.top) > 2;
  if (!MAP.on) MAP.open(); await new Promise(r => setTimeout(r, 900));
  const inScroller = e => { for (let p = e.parentElement; p; p = p.parentElement) if (['auto','scroll'].includes(getComputedStyle(p).overflowX)) return true; return false; };
  for (const k of SITU.map(x => x.key)) { const G = SITU.find(x => x.key === k).grp, gb = [...document.querySelectorAll('#situ button')].find(b => !b.dataset.k && b.textContent.trim() === G); gb && gb.click(); const kb = document.querySelector(`#situ [data-k=${k}]`); if (!kb || !kb.offsetParent) { bad.push([k, 'button missing']); continue; } kb.click(); await new Promise(r => setTimeout(r, 120));
    for (const e of document.querySelectorAll('body *')) { if (e.closest('svg') || inScroller(e) || !e.offsetParent) continue; if (R(e).right > innerWidth + 1) bad.push([k, e.className || e.tagName, 'offscreen']); if (getComputedStyle(e).overflowX === 'visible' && e.scrollWidth > e.clientWidth + 1 && e.clientWidth > 0) bad.push([k, e.className || e.id || e.tagName, 'overflow']); }
    const c = $('mapCard'); if (c.scrollHeight > c.clientHeight + 1) bad.push([k, 'mapCard scrolls', c.scrollHeight - c.clientHeight]);
    const box = R($('stageBox')), ps = [...document.querySelectorAll('#ov .pill, #ga .gpill')], ov = ['#hudMap', '.tools', '#zoom', '.legend'].map(q => document.querySelector(q)).filter(e => e && e.offsetParent);
    ps.forEach((p, i) => { const r = R(p); if (r.left < box.left || r.right > box.right || r.top < box.top || r.bottom > box.bottom) bad.push([k, p.textContent, 'outside stage']);
      ps.slice(i + 1).forEach(q => { if (hit(r, R(q))) bad.push([k, p.textContent + ' x ' + q.textContent, 'pill overlap']); });
      ov.forEach(o => { if (innerWidth >= 620 && hit(r, R(o))) bad.push([k, p.textContent + ' x ' + (o.id || o.className), 'overlay']); });
      document.querySelectorAll('#ov .name').forEach(n => { if (!p.contains(n) && hit(r, R(n))) bad.push([k, p.textContent + ' x ' + n.textContent, 'hides name']); }); }); }
  if (hit(R($('hudMap').lastChild), R(document.querySelector('.tools')))) bad.push(['hud x tools']);
  const seen = new Set(); return JSON.stringify({ w:innerWidth, h:innerHeight, pageScroll:document.documentElement.scrollHeight > innerHeight + 1, ts:+ts.toFixed(2), bad:bad.filter(b => { const s = b.join(); if (seen.has(s)) return false; seen.add(s); return true; }) }); })()
