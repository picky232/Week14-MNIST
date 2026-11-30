/* ==================== 요청 흐름 엔진 — 고정. 주제를 만들 때 고치지 않는다. 주제는 rules.js 의 RULES(api) 가 내놓는다 ==================== */
const LIVE = (() => {
  const SPEED = 235, CAP = 170, HOT = 400;
  const NS = 'http://www.w3.org/2000/svg', probe = document.createElementNS(NS, 'path'), roads = new Map();
  const W = {};   // 세계. 한 번 만들어 두고 build 마다 안을 새로 채운다(규칙이 이 객체를 계속 가리킨다)
  let ready = false, warm = false, key = '', level = 'mid', speed = 1, PC = [];
  const rnd = (a, b) => a + Math.random() * (b - a), wait = m => -Math.log(1 - Math.random()) * m;   // wait: 요청이 무작위로 오는 간격
  const has = id => cur.ents.some(e => e.id === id);
  /* --- 길이 지나는 조각: 조각(seg)이 길의 어느 직선 구간 안에 들어 있으면 그 길이 지나는 조각이다 --- */
  const iv = (p, q) => p[0] === q[0] && p[1] === q[1] ? null : p[1] === q[1] ? { h:1, c:p[1], lo:Math.min(p[0], q[0]), hi:Math.max(p[0], q[0]) } : { h:0, c:p[0], lo:Math.min(p[1], q[1]), hi:Math.max(p[1], q[1]) };
  const merge = a => a.sort((p, q) => p.h - q.h || p.c - q.c || p.lo - q.lo).reduce((o, s) => { const l = o[o.length - 1]; if (l && l.h === s.h && l.c === s.c && s.lo <= l.hi + .5) l.hi = Math.max(l.hi, s.hi); else o.push({ ...s }); return o; }, []);
  const covers = (a, s) => a.some(r => r.h === s.h && r.c === s.c && r.lo <= s.lo + .5 && r.hi >= s.hi - .5);
  // 장면이 바뀌면 PC 가 새로 만들어지므로 길마다 다시 구한다
  const through = r => r.pcFor === PC ? r.pc : (r.pcFor = PC, r.pc = PC.filter(p => p.sg.every(s => covers(r.sg, s))).map(p => p.id));
  // 길 하나를 4px 간격으로 재어 둔다. 여러 구간도 끊지 않고 한 줄로 이어서 네모 앞에서 멈추거나 건너뛰지 않는다
  function road(w, d = LANE){
    const k = w.join(' ') + '/' + d; let r = roads.get(k); if (r) return r;
    probe.setAttribute('d', rline(shift(w, d).map(p => P(...p)), 10));
    const len = probe.getTotalLength(), n = Math.max(1, Math.ceil(len / 4)), pts = [];
    for (let j = 0; j <= n; j++) { const q = probe.getPointAtLength(len * j / n); pts.push(q.x, q.y); }
    roads.set(k, r = { len, n, pts, sg:merge(w.slice(1).map((p, i) => iv(w[i], p)).filter(Boolean)) }); return r;
  }
  // bg: 헬스 체크·심장 박동처럼 요청이 아닌 점은 길을 강조하지 않는다
  const dot = (kind, w, done, d, bg) => { W.dots.push({ kind, r:road(w, d), pos:0, v:SPEED * rnd(.93, 1.07), done, alive:true, el:null, bg:bg || kind === 'beat' }); };
  // 같은 점이 다음 길로 이어서 간다. over: 앞 길을 넘어선 만큼 이어서 움직여 속도가 끊기지 않는다
  const move = (d, kind, w, done, over) => { d.kind = kind; d.r = road(w); d.pos = over; d.done = done; d.alive = true; };
  const after = (ms, fn) => W.timers.push({ at:W.now + ms, fn });
  // 사건 기록: 같은 문장이 이어지면 하나로 합친다
  function log(text){ const g = W.st.log, e = g[g.length - 1]; if (e && e.base === text) e.n++; else g.push({ t:Math.round((W.now - W.start) / 100) / 10, base:text, n:1 }); if (g.length > 6) g.shift(); }
  // 백엔드가 처리하는 동안은 점이 없어도 그 길을 강조한다
  const hold = (w, k) => { const r = road(w); W.hold.set(r, (W.hold.get(r) || 0) + k); };
  // 요청 세기: 열리는 순간 sent 를 올리고, 끝나는 순간 코드를 센다
  const openReq = rq => { W.reqs.add(rq); W.st.sent++; };
  const closeReq = (rq, code) => { if (W.reqs.delete(rq)) W.st.codes[code]++; else console.assert(false, '요청 하나가 두 번 끝났다'); };
  const room = extra => W.dots.length + W.timers.length + extra < (W.cap || CAP);   // 점이 너무 많으면 새 연결을 받지 않는다

  /* --- 응답이 클라이언트에 닿으면 걸린 시간을 남기고, 클라이언트 위에 잠깐 띄운다. 점이 움직인 시간은 보기용이라 빼고 처리하고 기다린 시간만 잰다 --- */
  let popAt = 0;
  const sec = ms => ms < 50 ? '바로' : (ms / 1000).toFixed(1) + '초';
  function arrive(rq, code){
    if (!W.map || !W.sit) return;
    const RC = W.st.recent; RC.push({ code, via:rq.via, ms:rq.wait, v:rq.v }); if (RC.length > 20) RC.shift();   // v: 주제가 남기는 값(예: loss)
    const now = performance.now(); if (REDUCED || now - popAt < 340 || !LAYER.gauge) return; popAt = now;   // 너무 잦으면 겹쳐 보인다
    const [x, y] = P(0, 0, 16), g = LAYER.gauge.appendChild(el('g', 'lat'));
    g.innerHTML = pillSvg(R.pop ? R.pop(rq, code) : { text:(code === 200 ? '' : code + ' ') + sec(rq.wait), tone: code !== 200 || rq.wait >= 3000 ? 'bad' : rq.wait >= 1500 ? 'warn' : 'ok' }, x, y - 34 * ts);   // R.pop: 주제가 정하는 알약 글자와 색(없으면 응답 코드와 걸린 시간)
    g.animate([{ opacity:0, transform:'translateY(10px)' }, { opacity:1, transform:'translateY(0)', offset:.15 }, { opacity:1, transform:'translateY(-8px)', offset:.7 }, { opacity:0, transform:'translateY(-18px)' }], { duration:1500, easing:'ease-out' }).onfinish = () => g.remove();
  }

  /* --- 그리기 도구: 글자, 테두리, 막대 --- */
  const mark = (el, cls, on) => { if (el.classList.contains(cls) !== on) el.classList.toggle(cls, on); };
  // 부하가 넘친 블록은 붉게(hot), 꺼진 블록은 회색에 빨간 ×(dead). 바뀌기 전 모양을 기억해 두었다가 되돌린다
  function look(id, st){
    const r = live.get('ent:' + id); if (!r) return;
    const now = r.desc.tone === 'hot' ? 'hot' : r.desc.tone === 'dead' ? 'dead' : ''; if (now === st) return;
    if (!now) r.base = { tone:r.desc.tone, icon:r.desc.icon, glow:r.desc.glow };
    const b = r.base || r.desc;
    r.desc = { ...r.desc, tone: st || b.tone, icon: st === 'dead' ? 'x' : b.icon, glow: st === 'hot' ? 'bad' : st ? '' : b.glow };
    paint(r); if (r.lab) mark(r.lab, 'is-dead', st === 'dead');
  }
  const off = (ids, on) => { for (const id of ids) { const r = live.get('ent:' + id); if (r && (on || r.desc.tone === 'dead')) look(id, on ? 'dead' : ''); } };   // 꺼진 도형
  // 부하 이름표: 블록 위에 ⚙ + 가로 막대 + 숫자%. 85% 이상이면 블록이 붉어진다. 값이 글자면 ⚠ 이름표(예: 꺼짐, 제외됨)
  ICON.cog = '<circle cx="12" cy="12" r="3"/><path d="M12 2.5v3.2M12 18.3v3.2M2.5 12h3.2M18.3 12h3.2M5.3 5.3l2.3 2.3M16.4 16.4l2.3 2.3M5.3 18.7l2.3-2.3M16.4 7.6l2.3-2.3"/><circle cx="12" cy="12" r="6.6"/>';
  const hue = v => v < .5 ? 125 : v < .85 ? 125 - (v - .5) / .35 * 85 : 40 - (Math.min(v, 1) - .85) / .15 * 36;   // 초록 → 노랑·주황 → 빨강
  const GA = new Map();   // 부품 id → { g, k }
  const el = (tag, cls) => { const e = document.createElementNS(NS, tag); e.setAttribute('class', cls); return e; };
  function gauges(want){
    const ga = LAYER.gauge; if (!ga) return;
    for (const [id, o] of GA) if (!(id in want)) { o.g.remove(); GA.delete(id); if (live.get('ent:' + id)?.desc.tone === 'hot') look(id, ''); }
    for (const id in want) {
      const r = live.get('ent:' + id); if (!r) continue;
      const v = want[id], txt = typeof v === 'string', p = txt ? 0 : Math.max(0, Math.min(1, v));
      if (!txt && r.desc.tone !== 'dead') look(id, p >= .85 ? 'hot' : '');
      let o = GA.get(id); if (!o) { o = { g:ga.appendChild(el('g', 'gpill')) }; GA.set(id, o); }
      const [x, y, z, w, d, h] = r.now, s = Math.min(ts, 1.4), bx0 = P(x + w / 2, y + d / 2, 0)[0], top = r.desc.kind === 'cylinder' ? P(x + w / 2, y + d / 2, (z || 0) + h)[1] - w * .36 : P(x, y, (z || 0) + h)[1], cy = top - 15 * s;
      const k = [txt ? v : Math.round(v * 100), n1(bx0), n1(cy), n1(s), n1(r.o)].join(); if (o.k === k) continue; o.k = k;
      o.g.setAttribute('opacity', n1(r.o));
      // 이름표는 블록 위에서 오른쪽으로 비켜 둔다(가운데에 두면 뒤쪽 블록의 이름을 가린다)
      if (txt) { const pw = textW(v, 10.5 * ts) + 32 * ts; o.g.innerHTML = pillSvg({ text:v, icon:'warn' }, bx0 + pw / 2 - 14 * s, cy); continue; }
      const H = 20 * s, bw = 34 * s, tw = textW('100%', 10.5 * s), W = 8 * s + 12 * s + 6 * s + bw + 7 * s + tw + 9 * s, cx = bx0 + W / 2 - 14 * s, X = cx - W / 2, Y = cy - H / 2, bx = X + 26 * s;
      o.g.innerHTML = `<rect class="p-drop" x="${n1(X)}" y="${n1(Y + 2)}" width="${n1(W)}" height="${n1(H)}" rx="${n1(H / 2)}"/><rect class="p-face" x="${n1(X)}" y="${n1(Y)}" width="${n1(W)}" height="${n1(H)}" rx="${n1(H / 2)}"/>` + gIcon('cog', X + 14 * s, cy, 12 * s, 2.4) +
        `<rect class="gp-t" x="${n1(bx)}" y="${n1(cy - 3 * s)}" width="${n1(bw)}" height="${n1(6 * s)}" rx="${n1(3 * s)}"/><rect x="${n1(bx)}" y="${n1(cy - 3 * s)}" width="${n1(Math.max(3 * s, bw * p))}" height="${n1(6 * s)}" rx="${n1(3 * s)}" fill="hsl(${n1(hue(p))},62%,52%)"/>` +
        `<text class="p-text" x="${n1(X + W - 9 * s - tw / 2)}" y="${n1(cy + 10.5 * s * .36)}" font-size="${n1(10.5 * s)}">${Math.round(v * 100)}%</text>`;
    }
  }
  // 테두리 glow 만 바꾼다
  function glow(id, on){ const r = live.get('ent:' + id), g = on ? 'bad' : ''; if (!r || (r.desc.glow || '') === g) return; r.desc = { ...r.desc, glow:g }; paint(r); }
  // 도형 아래 글자만 바꾼다. 무대를 다시 그리지 않으므로 점이 끊기지 않는다
  function say(id, text){ const r = live.get('ent:' + id); if (!r || (r.desc.sub || '') === text) return; r.desc = { ...r.desc, sub:text }; const e = { ...r.desc }; NUM.forEach((k, j) => e[k] = r.now[j]); r.lab.innerHTML = entLabel(e); }

  /* --- 주제의 규칙: rules.js 가 이 api 로 엔진의 도구를 받아 쓴다 --- */
  // 도형이 터지는 효과. 여러 개면 조금씩 늦춰서. 미리 돌리는 동안에는 터뜨리지 않는다
  const boom = (...ids) => { if (!warm) ids.forEach((id, k) => setTimeout(() => BOOM(id), k * 90)); };
  const rise = (...ids) => { if (!warm) ids.forEach((id, k) => setTimeout(() => RISE(id), k * 110)); };   // 도형이 살아나는 효과
  const R = RULES({ boom, rise, rnd, wait, has, dot, move, after, log, road, say, glow, off, hold, openReq, closeReq, arrive, sec, room, W, SPEED, get level(){ return level; } });
  let sk = R.sit0;   // 설계도에서 고른 상황
  const newSt = () => ({ sent:0, codes:Object.fromEntries(R.codes.map(c => [c, 0])), lost:0, ...Object.fromEntries(R.counters.map(k => [k, 0])), log:[], recent:[] });
  function fresh(){
    for (const k in W) delete W[k];
    Object.assign(W, { t:cur.t, map:!!cur.map, now:0, start:0, dots:[], timers:[], hot:{}, hold:new Map(), reqs:new Set(), st:newSt(), sit:'', nextConn:0, nextAsrt:1000 });
    Object.assign(W, R.fresh(cur.t, has)); ready = true;   // 주제의 필드는 map 같은 기본 필드를 읽을 수 있게 나중에 합친다
  }
  function step(dt){
    W.now += dt;
    if (W.now >= W.nextConn) { W.nextConn = W.now + wait(W.gap || R.gap(level)); R.arrival(); }
    R.step(dt);
    if (W.timers.length) { const due = W.timers.filter(x => x.at <= W.now); W.timers = W.timers.filter(x => x.at > W.now); due.forEach(x => x.fn()); }
    for (const d of W.dots) { d.pos += d.v * dt / 1000; while (d.alive && d.pos >= d.r.len) { d.alive = false; d.done(d, d.pos - d.r.len); } }
    W.dots = W.dots.filter(d => d.alive || (d.el && d.el.remove(), false));
    if (W.now >= W.nextAsrt) { W.nextAsrt = W.now + 1000; const S = W.st; console.assert(S.sent === Object.values(S.codes).reduce((a, b) => a + b, 0) + W.reqs.size + S.lost, 'sent = 코드 합 + open + lost'); }
  }

  /* --- 그리기: 점, 글자, 길 강조, 게이지 --- */
  function draw(){
    const r = n1(5 * Math.min(ts, 1.3));
    for (const d of W.dots) {
      if (!d.el) d.el = LAYER.pkt.appendChild(document.createElementNS(NS, 'circle'));
      const f = Math.max(0, Math.min(d.r.n, d.pos / d.r.len * d.r.n)), j = Math.min(d.r.n - 1, Math.floor(f)), k = f - j, p = d.r.pts;
      d.el.setAttribute('class', 'pkt pk-' + d.kind); d.el.setAttribute('r', r); d.el.setAttribute('cx', n1(p[2*j] + (p[2*j+2] - p[2*j]) * k)); d.el.setAttribute('cy', n1(p[2*j+1] + (p[2*j+3] - p[2*j+1]) * k));
    }
    R.labels();
    // 길 강조: 진행 중인 요청·연결이 쓰는 조각. 쓰는 것이 없어진 뒤 HOT ms 가 지나야 뗀다
    for (const d of W.dots) if (!d.bg) for (const id of through(d.r)) W.hot[id] = W.now;
    for (const [rd, n] of W.hold) if (n > 0) for (const id of through(rd)) W.hot[id] = W.now;
    for (const p of PC) { const e = live.get(p.key); if (!e) continue; mark(e.el, 'is-hot', W.now - (W.hot[p.id] ?? -1e9) < HOT); mark(e.el, 'is-cut', R.isCut(p)); }
    gauges(R.gauges());
  }

  // 세계를 새로 만들고 미리 돌려서 처음부터 흐르는 중으로 보인다
  function build(){
    LAYER.pkt.innerHTML = ''; for (const [, r] of live) for (const e of [r.el, r.lab]) e && e.classList.remove('is-hot', 'is-cut', 'is-off', 'is-dead'); GA.forEach(o => o.g.remove()); GA.clear(); LAYER.gauge?.querySelectorAll('.lat').forEach(e => e.remove());
    fresh(); warm = true; for (let j = R.prewarm(W.t) / 50; j > 0; j--) step(50); warm = false;
    R.afterPrewarm(W.t);
    if (W.map) { W.sit = sk; W.start = W.now; W.st = { ...newSt(), sent:W.reqs.size }; R.begin(sk); if (REDUCED) for (let j = 240; j > 0; j--) step(50); }   // 미리 돌린 값은 지우고 진행 중이던 요청은 open 으로 센다. 움직임 줄이기: 12초 뒤의 모습을 보여 준다
    draw(); if (!REDUCED) LAYER.pkt.animate?.([{ opacity:0 }, { opacity:1 }], { duration:700, easing:'ease-out' });
  }
  // 최근 응답 20개로 P95(느린 쪽 5% 경계)와 오류 비율을 잰다
  const pct = rs => { if (!rs.length) return { p95:null, err:null }; const m = rs.map(r => r.ms).sort((a, b) => a - b); return { p95:m[Math.ceil(m.length * .95) - 1], err:rs.filter(r => r.code !== 200).length / rs.length }; };
  const stats = () => { const S = ready ? W.st : newSt(); return { key: ready ? W.sit : '', sent:S.sent, codes:{ ...S.codes }, open: ready ? W.reqs.size : 0, lost:S.lost, ...Object.fromEntries(R.counters.map(k => [k, S[k]])), ...pct(S.recent), ...(ready && R.summary ? R.summary() : {}), recent:S.recent.slice(-8).reverse().map(r => ({ ...r, text: R.recentText ? R.recentText(r) : sec(r.ms) })), avg: S.recent.length ? S.recent.reduce((a, r) => a + r.ms, 0) / S.recent.length : null, log:S.log.map(e => ({ t:e.t, text: e.n > 1 ? `${e.base} ×${e.n}` : e.base })) }; };

  return {
    reset(){
      PC = (cur.links || []).filter(l => l.seg || l.segs).map(l => ({ id:l.id, key:`link:${l.id}:${l.pts.length}`, to:l.to, sg:(l.seg ? [l.seg] : l.segs).map(s => iv(...s)) }));
      const k = cur.t + ':' + cur.ents.map(e => e.id).join(); if (ready && k === key) return draw();   // 창 크기만 바뀌면 이어서 흐른다
      key = k; build();
    },
    // 설계도에서 상황을 고르면 세계를 새로 만든다. key 는 그대로 두어 창 크기가 바뀌어도 상황이 이어진다
    situation(k){ if (cur && cur.map) { sk = k; build(); } },
    stats,
    tick(dt){ if (!ready) return; if (!REDUCED) for (let left = dt * speed; left > 0; left -= 30) step(Math.min(left, 30)); draw(); },   // 배속: 잘게 나눠 돌려 빨라도 순서가 흐트러지지 않는다
    speed(v){ speed = v; },   // 멈춰 있거나 움직임 줄이기여도 막대와 글자는 장면을 따라간다
    clear(){ key = ''; },
    level(v){ level = v; if (ready) W.nextConn = Math.min(W.nextConn, W.now + wait(R.gap(v))); },
    get state(){ return ready ? W : null; },
  };
})();
$('load').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; b.parentNode.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', String(x === b))); b.dataset.s ? LIVE.speed(+b.dataset.s) : LIVE.level(b.dataset.v); });
