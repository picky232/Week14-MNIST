(async () => { const bad = [], ox = el => getComputedStyle(el).overflowX, oy = el => getComputedStyle(el).overflowY;
  const inScroller = e => { for (let p = e.parentElement; p; p = p.parentElement) if (['auto','scroll'].includes(ox(p))) return true; return false; };
  const R = e => e.getBoundingClientRect(), hit = (a, b) => Math.min(a.right,b.right) - Math.max(a.left,b.left) > 2 && Math.min(a.bottom,b.bottom) - Math.max(a.top,b.top) > 2;
  for (let s = 0; s < steps.length; s++) { go(s, false); await new Promise(r => setTimeout(r, 60));
    for (const e of document.querySelectorAll('body *')) { if (e.closest('svg') || inScroller(e) || getComputedStyle(e).visibility === 'hidden' || e.closest('.is-tight ol')) continue;
      if (ox(e) === 'visible' && e.scrollWidth > e.clientWidth + 1 && e.clientWidth > 0) bad.push([s+1, e.className || e.tagName, 'overflow']);
      if (R(e).right > innerWidth + 1) bad.push([s+1, e.className || e.tagName, 'offscreen']); }
    const g = document.querySelector('#guide'); if (oy(g) === 'auto' && g.scrollHeight > g.clientHeight + 1) bad.push([s+1, 'guide', 'scrolls ' + (g.scrollHeight - g.clientHeight)]);
    const box = R(document.querySelector('#stageBox')), ps = [...document.querySelectorAll('#ov .pill, #ga .gpill')], ov = [document.querySelector('.hud'), document.querySelector('.tools'), document.querySelector('.ledger'), document.querySelector('.legend')].filter(Boolean);
    ps.forEach((p, i) => { const r = R(p); if ((r.left < box.left || r.right > box.right || r.top < box.top || r.bottom > box.bottom)) bad.push([s+1, p.textContent, 'outside stage']);
      ps.slice(i+1).forEach(q => { if (hit(r, R(q))) bad.push([s+1, p.textContent + ' x ' + q.textContent, 'pill overlap']); });
      if (innerWidth >= 620) ov.forEach(o => { if (hit(r, R(o))) bad.push([s+1, p.textContent + ' x ' + o.className, 'overlay']); });
      document.querySelectorAll('#ov .name').forEach(n => { if (!p.contains(n) && hit(r, R(n))) bad.push([s+1, p.textContent + ' x ' + n.textContent, 'hides name']); }); });
  }
  return JSON.stringify({ w: innerWidth, h: innerHeight, doc: document.documentElement.scrollWidth, pageScroll: document.documentElement.scrollHeight > innerHeight + 1, ts: +ts.toFixed(2), pillPx: +(10.5*ts*document.querySelector('#canvas').clientWidth/cam[2]).toFixed(1), tight: document.querySelector('.timeline').className, bad }); })()
