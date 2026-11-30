/* ==================== 전체 설계도 탭 — 고정. 장면은 엔진이, 움직임은 LIVE 가 그린다. 여기서는 탭·상황 단추·오른쪽 카드·지표·기록만. 주제 값은 MAPCFG(map-data.js) ==================== */
const MAP = (() => {
  const app = document.querySelector('.app'), H0 = location.hash;                  // go() 가 해시를 '#step-n' 으로 덮기 전에 읽어 둔다
  const ALL = { ...PARTS, ...PICKS }, { alias:ALIAS, pills:PILL, list:LIST, grps:GRPS, chips:CHIPS } = MAPCFG, partOf = e => ALIAS[e] || e;
  const MKD = { add:'+', mod:'~', del:'−' };
  const RC = MAPCFG.recent || {};   // 선택: 최근 기록 칸의 제목(title), 빈 글(empty), 색(tone(r)). 없으면 응답 시간 표시
  const scn = () => scene(...MAPCFG.scene);
  let sit = SITU[0].key, gp = GRPS[0], sel = null, lastLog = null, lastLat = null;   // gp: 상황 단추 줄에 보이는 묶음. 칩을 눌러도 상황(sit)은 그대로
  const grpOf = k => SITU.find(x => x.key === k).grp;
  const M = { on:false };

  /* --- 무대 위 부품: 누를 수 있는 것에 표시하고, 누른 것을 강조한다 --- */
  const idOf = (k, r) => k.startsWith('ent:') ? (PARTS[k.slice(4)] ? partOf(k.slice(4)) : null) : k.startsWith('pill:') ? PILL[r.desc.text] : null;
  const deco = () => { for (const [k, r] of live) if (idOf(k, r)) { r.el.classList.add('is-pick'); r.lab?.classList.add('is-pick'); } };
  const mark = () => { for (const [k, r] of live) r.el.classList.toggle('is-picked', !!sel && idOf(k, r) === sel); };

  /* --- 탭, 위쪽 글자 --- */
  const tabs = () => [['tabSteps', !M.on], ['tabMap', M.on]].forEach(([id, on]) => { const b = $(id); b.setAttribute('aria-selected', String(on)); b.tabIndex = on ? 0 : -1; });
  const meta = () => { const s = SITU.find(x => x.key === sit); $('count').textContent = '전체 설계도'; $('chapter').className = 'chapter chapter--' + (MAPCFG.normalTags.includes(sit) ? '기법' : '문제'); $('chapter').textContent = s.label; };
  const sitBtns = () => SITU.filter(s => s.grp === gp).map(s => `<button type="button" data-k="${s.key}" aria-pressed="${s.key === sit}">${esc(s.label)}</button>`).join('');
  const syncSitu = () => { const cur = grpOf(sit);
    $('situ').querySelectorAll('.situ__set button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.k === sit)));
    $('situ').querySelectorAll('.situ__grps button').forEach(b => { const g = b.dataset.g, here = g === cur;   // 점: 지금 상황이 이 묶음에 있다
      b.setAttribute('aria-pressed', String(g === gp)); b.toggleAttribute('data-cur', here);
      b.setAttribute('aria-label', here ? `${g}, 지금 상황이 이 묶음에 있어요` : g); b.title = here ? '지금 상황이 이 묶음에 있어요' : ''; }); };

  /* --- 오른쪽 카드 --- */
  const codes = a => `<div class="changes"><span class="eyebrow">코드</span><ul>${a.map(([f, fn, t]) => `<li><code>${esc(f)}</code><span><b>${esc(fn)}</b> · ${esc(t)}</span></li>`).join('')}</ul></div>`;
  const call = (cls, ic, title, text) => text ? `<div class="callout callout--${cls}"><span class="callout__icon">${icon(ic)}</span><div><div class="callout__title">${title}</div><p>${text}</p></div></div>` : '';
  const sitCard = () => { const s = SITU.find(x => x.key === sit);
    return `<h2 class="guide__title">${esc(s.label)}</h2><div class="guide__body"><p>${s.what}</p></div>` +
      `<div class="changes"><span class="eyebrow">${MAPCFG.does}</span><ul>${s.does.map((t, i) => `<li><span class="mk mk--add">${i + 1}</span><span>${t}</span></li>`).join('')}</ul></div>` +
      codes(s.code) + call('tip', 'timer', '줄여 보인 시간', s.time) + call('insight', 'search', '볼 곳', s.watch); };
  // 선택: MAPCFG.inside[부품 id](상자) 가 부품 카드 맨 위 '안에서는' 칸을 그린다. 멈출 때 부를 함수를 돌려주면 다시 그리기 전에 부른다
  const INSIDE = MAPCFG.inside || {}; let stopIn = null;
  const partCard = id => { const p = ALL[id];
    return `<h2 class="guide__title">${esc(p.name)}</h2>${INSIDE[id] ? '<div class="inside" id="inside" aria-label="안에서는"></div>' : ''}<div class="guide__body"><p>${p.what}</p><p><b>코드로는</b> ${p.real}</p></div>` + codes(p.code) + call('warn', 'warn', '안 하면', p.ifnot) +
      `<div class="mapact"><button class="btn-next" type="button" data-go="${p.step}" title="${esc(steps[p.step - 1].name)}"><span>${p.step}단계에서 배우기</span>${icon('right')}</button><button class="btn-ghost" type="button" data-back>${icon('left')}상황으로 돌아가기</button></div>`; };
  const partList = () => `<details class="mapparts"${sel ? ' open' : ''}><summary>부품 하나씩 보기</summary><div class="mapparts__set" role="group" aria-label="부품과 고르는 곳">${LIST.map(k => `<button type="button" data-p="${k}" aria-pressed="${k === sel}">${esc(ALL[k].name)}</button>`).join('')}</div></details>`;
  function render(){
    const c = $('mapCard'), a = document.activeElement, had = c.contains(a), kp = had && a.dataset.p;
    if (stopIn) { stopIn(); stopIn = null; }
    c.innerHTML = (sel ? partCard(sel) : sitCard()) + partList(); GLOSS.mark(c); c.scrollTop = 0;
    const ib = sel && c.querySelector('#inside'); if (ib) stopIn = INSIDE[sel](ib) || null;
    c.classList.remove('is-in'); void c.offsetWidth; c.classList.add('is-in');
    if (had) (kp && c.querySelector(`[data-p="${kp}"]`) || c).focus({ preventScroll:true });   // 다시 그려도 키보드 자리를 잃지 않게
  }
  const pick = id => { sel = id; render(); mark(); };

  /* --- 지표 칩, 사건 기록: 0.2초마다 LIVE.stats() 를 읽어 바뀐 것만 고친다 --- */
  const kind = MAPCFG.kind;
  function poll(){
    if (!M.on) return;
    const s = LIVE.stats(); if (!s) return;
    const v = MAPCFG.chipValue(s);
    $('hudMap').querySelectorAll('.chip').forEach(ch => { const k = ch.dataset.k, t = String(v[k] || 0), b = ch.lastChild;
      ch.dataset.level = MAPCFG.level(k, v, s);
      if (b.textContent !== t) { b.textContent = t; if (!MAPCFG.quiet.includes(k)) ch.classList.add('is-changed'); } });   // 계속 늘어나는 칸은 번쩍이지 않는다
    const cl = Object.entries(s.codes).filter(([, n]) => n).map(([c, n]) => `<b>${c}</b> ${n}`).join(' · ') || (RC.empty || '아직 응답이 없어요'); if ($('codeLine').innerHTML !== cl) $('codeLine').innerHTML = cl;   // 응답 코드별 개수
    const rk = s.recent.map(r => r.code + r.via + r.text).join('|');
    if (rk !== lastLat) { lastLat = rk; $('latSet').innerHTML = s.recent.length ? s.recent.map(r => `<span class="latp latp--${RC.tone ? RC.tone(r) : r.code !== 200 || r.ms >= 3000 ? 'bad' : r.ms >= 1500 ? 'warn' : 'ok'}" title="${r.code} · ${esc(r.via)}">${RC.tone || r.code === 200 ? '' : r.code + ' '}${r.text}</span>`).join('') : '<span class="mapnote">아직 없어요</span>'; }
    const a = (s.log || []).map((x, i) => [x, i]).sort((p, q) => q[0].t - p[0].t || q[1] - p[1]).slice(0, 3).map(p => p[0].text), key = a.join('|');
    if (key !== lastLog) { lastLog = key;
      $('mapLogList').innerHTML = a.length ? a.map(t => `<li class="is-on"><span class="mk mk--${kind(t)}">${MKD[kind(t)]}</span><span>${esc(t)}</span></li>`).join('') : '<li><span>아직 일어난 일이 없어요</span></li>'; }
  }

  /* --- 한 번만 그리는 뼈대 --- */
  $('situ').innerHTML = `<div class="situ__head"><span class="eyebrow">상황 고르기</span><div class="situ__grps" role="group" aria-label="상황 묶음">${GRPS.map(g => `<button type="button" data-g="${g}">${g}</button>`).join('')}</div></div><div class="situ__set" role="group" aria-label="상황">${sitBtns()}</div>`; syncSitu();
  $('hudMap').innerHTML = CHIPS.map(([k, l, i, t]) => `<div class="chip" data-k="${k}"${t ? ` title="${t}"` : ''}><span class="chip__label">${icon(i)}${l}</span><span class="chip__value">0</span></div>`).join('');
  $('hudMap').querySelectorAll('.chip').forEach(ch => ch.onanimationend = e => e.target === ch && ch.classList.remove('is-changed'));
  $('mapLog').innerHTML = '<span class="eyebrow">' + (RC.title || '최근 응답에 걸린 시간') + '</span><div class="latset" id="latSet"></div><p class="codeline" id="codeLine"></p><span class="eyebrow">사건 기록</span><ul class="list" id="mapLogList"></ul>';
  $('mapCard').tabIndex = -1;

  $('situ').onclick = e => { const g = e.target.closest('button[data-g]');
    if (g) { gp = g.dataset.g; $('situ').querySelector('.situ__set').innerHTML = sitBtns(); return syncSitu(); }   // 묶음만 바꾼다
    const b = e.target.closest('button[data-k]'); if (!b) return;
    sit = b.dataset.k; sel = null; syncSitu(); meta(); render(); mark(); LIVE.situation(sit); };
  $('mapCard').onclick = e => { const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.p) pick(b.dataset.p); else if (b.dataset.go) go(+b.dataset.go - 1); else if ('back' in b.dataset) pick(null); };
  svg.addEventListener('click', e => { if (!M.on) return;
    for (const [k, r] of live) { const id = idOf(k, r); if (id && (r.el.contains(e.target) || r.lab?.contains(e.target))) return pick(id); } });
  $('tabSteps').onclick = () => M.on && go(idx);
  $('tabMap').onclick = () => M.open();
  // 화살표는 엔진의 단계 넘기기까지 가지 않게 여기서 멈춘다
  $('tabs').onkeydown = e => { if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) return;
    e.preventDefault(); e.stopPropagation(); const toMap = e.key === 'ArrowRight' || e.key === 'End';
    if (toMap) M.open(); else if (M.on) go(idx); $(toMap ? 'tabMap' : 'tabSteps').focus(); };
  setInterval(poll, 200);

  return Object.assign(M, {
    open(){
      if (M.on) return;
      M.on = true; sel = null; lastLog = lastLat = null; app.classList.add('is-map'); tabs(); VIEW.reset(); meta(); syncSitu(); render();
      apply(scn(), true); deco(); LIVE.situation(sit);
      try { history.replaceState(null, '', '#map'); } catch (e) {}
    },
    leave(){ if (!M.on) return; if (stopIn) { stopIn(); stopIn = null; } M.on = false; app.classList.remove('is-map'); tabs(); sel = null; mark(); },   // 장면은 뒤이어 go 가 그린다
    replay(){ for (const [, r] of live) { r.el.remove(); r.lab?.remove(); } live.clear(); apply(scn(), true); deco(); mark(); LIVE.situation(sit); },
    start(){
      if (H0 === '#map' || location.hash === '#map') M.open();
      addEventListener('hashchange', () => { const m = /^#step-(\d+)$/.exec(location.hash); if (location.hash === '#map') M.open(); else if (m && M.on) go(+m[1] - 1); });
    },
  });
})();
