/* 확대·이동. 사용자 배율 k(1~4)와 이동(px, py: 기본 카메라 크기에 대한 비율)을 viewBox 에만 얹는다. 장면·점은 건드리지 않는다 */
const VIEW = (() => {
  let k = 1, px = 0, py = 0, drag = null, pinch = null, moved = false, block = false;
  const KMAX = 4, canvas = $('canvas'), stage = $('stageBox'), Z = $('zoom'), ptr = new Map(), full = () => stage.classList.contains('is-full');
  Z.innerHTML = '<button type="button" id="zIn" aria-label="확대">+</button><button type="button" id="zOut" aria-label="축소">−</button><button type="button" id="zFit" aria-label="맞춤: 원래 크기로"><span>맞춤</span><small id="zPct">100%</small></button>';
  const zIn = $('zIn'), zOut = $('zOut'), zFit = $('zFit'), zPct = $('zPct');
  // 보이는 영역의 중심이 기본 카메라 밖으로 나가지 않게, 더 좁게는 영역이 카메라 밖으로 나가지 않게 자른다
  const fix = () => { const m = k === 1 ? 0 : (1 - 1 / k) / 2; px = Math.max(-m, Math.min(m, px)); py = Math.max(-m, Math.min(m, py)); };
  const vbox = c => { if (k === 1) return c; const w = c[2] / k, h = c[3] / k; return [c[0] + c[2] / 2 + px * c[2] - w / 2, c[1] + c[3] / 2 + py * c[3] - h / 2, w, h]; };
  // apply() 를 부르지 않는다: 점이 끊기지 않게 viewBox 만 다시 정한다
  const upd = () => { fix(); zPct.textContent = Math.round(k * 100) + '%'; zIn.disabled = k >= KMAX; zOut.disabled = zFit.disabled = k === 1; canvas.classList.toggle('is-zoomed', k > 1); if (cam) setCam(cam); };
  // svg 는 meet 이므로 화면 좌표 → 지금 viewBox 좌표는 CTM 의 역행렬로 바꾼다
  const user = (x, y) => { const m = svg.getScreenCTM(); if (!m) return null; const p = new DOMPoint(x, y).matrixTransform(m.inverse()); return [p.x, p.y]; };
  // p(viewBox 좌표) 밑의 그림이 제자리에 머물도록 배율을 nk 로
  const at = (p, nk) => {
    nk = Math.min(KMAX, Math.max(1, nk)); if (nk < 1.02) nk = 1; if (!cam || nk === k) return;
    const v = vbox(cam), w = cam[2] / nk, h = cam[3] / nk;
    px = (p[0] - (p[0] - v[0]) / v[2] * w + w / 2 - cam[0] - cam[2] / 2) / cam[2]; py = (p[1] - (p[1] - v[1]) / v[3] * h + h / 2 - cam[1] - cam[3] / 2) / cam[3];
    k = nk; upd();
  };
  const step = d => { if (!cam) return; const v = vbox(cam); at([v[0] + v[2] / 2, v[1] + v[3] / 2], k + d); };
  const pan = (a, b) => { const u = user(a[0], a[1]), v = user(b[0], b[1]); if (!u || !v || !cam) return; px += (u[0] - v[0]) / cam[2]; py += (u[1] - v[1]) / cam[3]; upd(); };   // a 밑의 그림이 b 로 따라온다
  const reset = () => { if (k === 1 && !px && !py) return; k = 1; px = py = 0; upd(); };

  canvas.addEventListener('wheel', e => {
    if (!(e.ctrlKey || e.metaKey || full() || innerWidth >= 960 && innerHeight >= 500)) return;   // 그 밖에는 페이지 스크롤에 맡긴다
    e.preventDefault(); const p = user(e.clientX, e.clientY); if (p) at(p, k * Math.exp(-e.deltaY * [1, 16, 100][e.deltaMode] * (e.ctrlKey ? .01 : .0015)));
  }, { passive:false });

  const mid = () => { const [a, b] = [...ptr.values()]; return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, Math.hypot(a[0] - b[0], a[1] - b[1])]; };
  canvas.addEventListener('pointerdown', e => {
    if (e.button > 0 || e.pointerType === 'touch' && !full()) return;   // 손가락은 그림만 보기에서만 (아니면 페이지 스크롤)
    ptr.set(e.pointerId, [e.clientX, e.clientY]);
    if (ptr.size === 1) drag = { id:e.pointerId, sx:e.clientX, sy:e.clientY, x:e.clientX, y:e.clientY, on:false };
    else if (ptr.size === 2) { drag = null; pinch = mid(); moved = true; for (const id of ptr.keys()) try { canvas.setPointerCapture(id); } catch (x) {} }
  });
  canvas.addEventListener('pointermove', e => {
    if (!ptr.has(e.pointerId)) return; ptr.set(e.pointerId, [e.clientX, e.clientY]);
    if (ptr.size === 2) { const m = mid(), p = user(pinch[0], pinch[1]); if (p && pinch[2] > 0) at(p, k * m[2] / pinch[2]); pan(pinch, m); pinch = m; return; }
    if (!drag || drag.id !== e.pointerId || k === 1) return;
    if (!drag.on) { if (Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) <= 4) return;   // 4px 안쪽은 그냥 누르기
      drag.on = moved = true; canvas.setPointerCapture(e.pointerId); canvas.classList.add('is-dragging'); }
    pan([drag.x, drag.y], [e.clientX, e.clientY]); drag.x = e.clientX; drag.y = e.clientY;
  });
  const end = e => {
    if (!ptr.delete(e.pointerId)) return; if (ptr.size < 2) pinch = null; if (drag && drag.id === e.pointerId) drag = null;
    if (!ptr.size) { canvas.classList.remove('is-dragging'); if (moved) { moved = false; block = true; setTimeout(() => block = false, 60); } }
  };
  canvas.addEventListener('pointerup', end); canvas.addEventListener('pointercancel', end);
  // 끌기 뒤에 따라오는 click 한 번은 부품 누르기로 오해하지 않게 막는다
  canvas.addEventListener('click', e => { if (block) { block = false; e.stopPropagation(); e.preventDefault(); } }, true);

  zIn.onclick = () => step(.5); zOut.onclick = () => step(-.5); zFit.onclick = reset;
  addEventListener('keydown', e => {
    if (e.metaKey || e.ctrlKey || e.altKey || e.target.closest?.('input,textarea')) return;
    if (e.key === '+' || e.key === '=') step(.5); else if (e.key === '-') step(-.5); else if (e.key === '0') reset();
  });
  // 그림만 보기에서 아래에 뜨는 상황 단추 띠의 높이만큼 그림·도구를 올려 둔다 (view.css 의 --sb)
  const situ = $('situ'); if (situ) new ResizeObserver(() => document.querySelector('.app').style.setProperty('--sb', situ.offsetHeight + 12 + 'px')).observe(situ);
  // 그림만 보기 단추: 커져 있을 때는 축소 모양과 '원래대로'
  ICON.shrink = '<path d="M4 10h6V4M20 14h-6v6M10 10L3 3M14 14l7 7"/>';
  const fb = $('bFull'), face = () => { const f = full(); fb.innerHTML = icon(f ? 'shrink' : 'expand') + (f ? '<span>원래대로</span>' : ''); fb.setAttribute('aria-label', f ? '원래대로 줄이기' : '그림 크게 보기'); fb.title = f ? '원래대로 (Esc)' : '그림만 크게 보기'; };
  new MutationObserver(face).observe(stage, { attributes:true, attributeFilter:['class'] }); face();
  upd();
  return { box:vbox, reset };
})();
