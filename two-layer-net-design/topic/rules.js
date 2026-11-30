/* ==================== 2층 신경망 주제의 규칙 — 엔진(flow.js)이 부르는 것(R)과 엔진에게 받는 것(api) ==================== */
// 점 하나 = 미니배치 학습 한 바퀴(Forward → Loss → Backward → Update). 학습은 순서대로라서 한 번에 한 바퀴만 돈다
// 설계도는 페이지 안에서 진짜로 학습한다. 계산 규칙은 src/ 의 docstring 식을 옮겼다(src 는 아직 TODO)
const NN = (() => {
  // 같은 난수를 NumPy 쪽(scratchpad sim.py)에서도 써서 loss 가 같은지 맞춰 봤다
  function mulberry32(a){ return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  const D = 20, H = 16, C = 10, N = 200, B = 20;
  const mm = (A, M) => A.map(r => M[0].map((_, j) => { let s = 0; for (let k = 0; k < r.length; k++) s += r[k] * M[k][j]; return s; }));
  const T = A => A[0].map((_, j) => A.map(r => r[j]));
  const zeros = n => new Array(n).fill(0);
  // 인공 데이터: 클래스마다 켜지는 특징 패턴 + 노이즈 (tests/test_training_smoke.py make_learnable_data 를 줄인 것)
  function world(seed = 7){
    const r = mulberry32(seed), nrm = () => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r());
    const pat = []; for (let c = 0; c < C; c++) { const row = []; for (let j = 0; j < D; j++) row.push(r() < .25 ? 1 : 0); pat.push(row); }
    const y = []; for (let i = 0; i < N; i++) y.push(Math.floor(r() * C));
    const x = []; for (let i = 0; i < N; i++) { const row = []; for (let j = 0; j < D; j++) row.push(Math.min(1, Math.max(0, pat[y[i]][j] + .2 * nrm()))); x.push(row); }
    const he = (a, b) => { const m = []; for (let i = 0; i < a; i++) { const row = []; for (let j = 0; j < b; j++) row.push(nrm() * Math.sqrt(2 / a)); m.push(row); } return m; };   // network.py:49 He 초기화
    const W1 = he(D, H), W2 = he(H, C);
    return { x, y, P:{ W1, b1:zeros(H), W2, b2:zeros(C) } };
  }
  // forward: layers.py Affine.forward, activations.py ReLU.forward, losses.py SoftmaxWithLoss.forward
  function fwd(P, x, y, o){
    const a1 = mm(x, P.W1).map(r => r.map((v, j) => v + P.b1[j]));
    const mask = a1.map(r => r.map(v => v <= 0)), h = a1.map(r => r.map(v => v <= 0 ? 0 : v));
    const z = mm(h, P.W2).map(r => r.map((v, j) => v + P.b2[j]));
    const p = z.map(r => { const m = o.noShift ? 0 : Math.max(...r), e = r.map(v => Math.exp(v - m)), s = e.reduce((a, b) => a + b, 0); return e.map(v => v / s); });   // losses.py:39 최댓값 빼기
    const pk = y.map((c, i) => p[i][c]);
    const loss = pk.reduce((a, v) => a - (o.addEps ? Math.log(v + 1e-7) : Math.log(Math.min(1, Math.max(1e-7, v)))), 0) / y.length;   // losses.py:44 clip, 45 더하기는 금지
    return { a1, mask, h, z, p, loss };
  }
  // backward: losses.py:66 (p − one-hot)/B, layers.py:70~73 dW·db·dx, activations.py:50 mask
  function bwd(P, x, y, F, o){
    const Bn = y.length, dz = F.p.map((r, i) => r.map((v, j) => (v - (j === y[i] ? 1 : 0)) / (o.noDivB ? 1 : Bn)));
    const g = { W2:mm(T(F.h), dz), b2:dz[0].map((_, j) => dz.reduce((s, r) => s + r[j], 0)) };
    const dh = mm(dz, T(P.W2)).map((r, i) => r.map((v, j) => !o.noMask && F.mask[i][j] ? 0 : v));
    g.W1 = mm(T(x), dh); g.b1 = dh[0].map((_, j) => dh.reduce((s, r) => s + r[j], 0));
    return g;
  }
  // optimizers.py:44 제자리 갱신. = 대입이면 레이어가 보는 배열은 그대로라 아무것도 안 바뀐다(optimizers.py:42)
  function sgd(P, g, lr){ for (const k in P) { const a = P[k], d = g[k]; if (Array.isArray(a[0])) a.forEach((r, i) => r.forEach((v, j) => { r[j] = v - lr * d[i][j]; })); else a.forEach((v, j) => { a[j] = v - lr * d[j]; }); } }
  // training.py:94 gradient_check 와 같은 규칙: ±1e-5, 차이가 1e-8 이하면 0, 아니면 상대 오차
  function gcheck(o, seed = 11){
    const w = world(), sc = o.scale ? 255 : 1, x = w.x.slice(0, B).map(r => r.map(v => v * sc)), y = w.y.slice(0, B), P = w.P;
    const g = bwd(P, x, y, fwd(P, x, y, o), o), r = mulberry32(seed); let mx = 0;
    for (const k of ['W1', 'b1', 'W2', 'b2']) for (let n = 0; n < 4; n++) {
      const two = Array.isArray(P[k][0]), i = Math.floor(r() * P[k].length), j = two ? Math.floor(r() * P[k][0].length) : 0;
      const get = () => two ? P[k][i][j] : P[k][i], set = v => { if (two) P[k][i][j] = v; else P[k][i] = v; }, orig = get();
      set(orig + 1e-5); const lp = fwd(P, x, y, o).loss; set(orig - 1e-5); const lm = fwd(P, x, y, o).loss; set(orig);
      const num = (lp - lm) / 2e-5, an = two ? g[k][i][j] : g[k][i], d = Math.abs(num - an);
      let rel = d <= 1e-8 ? 0 : d / (Math.abs(num) + Math.abs(an)); if (!isFinite(rel)) rel = Infinity; mx = Math.max(mx, rel);
    }
    return mx;
  }
  return { D, H, C, N, B, world, fwd, bwd, sgd, gcheck, mulberry32, mm, T };
})();

const RULES = api => {
  const { rnd, has, dot, move, after, log, say, glow, off, openReq, closeReq, arrive, room, W } = api;
  const LN10 = Math.log(10), PER = 10, GAP = { low:1800, mid:500, high:80 };   // PER: 설계도에서 점 하나에 담는 배치 수. GAP: 단계에서 다음 바퀴까지 쉬는 시간
  // 설계도 상황마다 넣는 버그·설정. 이름은 map-data.js 의 SITU key 와 같다
  const SIT = { normal:{}, lr0:{ lr:0 }, bigLR:{ lr:8 }, assign:{ assign:1 }, noMask:{ noMask:1 }, noDivB:{ noDivB:1 }, addEps:{ addEps:1 }, noShift:{ scale:1, noShift:1 }, shift255:{ scale:1 }, noKeepdims:{ noKeepdims:1 }, dbNoSum:{ dbNoSum:1 } };

  /* --- 학습 한 번: 배치 k 개를 차례로 forward → loss → backward → update --- */
  function train(k){
    const o = W.o, ls = []; let nan = false, err = null;
    // keepdims 없음: (20,10) − (20,) 은 broadcasting 이 안 돼 첫 forward 에서 ValueError (NumPy 로 확인)
    if (o.noKeepdims) { W.err = 'forward'; W.stop = true; return { loss:null, nan:false, err:'forward' }; }
    for (let n = 0; n < k; n++) {
      const i = (W.it * NN.B) % NN.N, x = W.x.slice(i, i + NN.B), y = W.y.slice(i, i + NN.B); W.it++;
      const F = NN.fwd(W.P, x, y, o); ls.push(F.loss); W.st.batches++;
      if (!isFinite(F.loss)) { nan = true; break; }
      const g = NN.bwd(W.P, x, y, F, o);
      // db 를 안 합침: dict 순서대로 W1 -= 는 되고 b1 -= (20,16) 에서 ValueError (NumPy 로 확인)
      if (o.dbNoSum) { NN.sgd({ W1:W.P.W1 }, { W1:g.W1 }, o.lr ?? .5); err = 'update'; break; }
      if (!o.assign) NN.sgd(W.P, g, o.lr ?? .5);
    }
    // 전체 데이터로 정확도·막힌 비율·가장 큰 logit 을 잰다
    const A = NN.fwd(W.P, W.x, W.y, o);
    W.acc = A.z.reduce((s, r, i) => s + (r.indexOf(Math.max(...r)) === W.y[i] ? 1 : 0), 0) / NN.N;
    W.dead = A.mask.flat().filter(Boolean).length / (NN.N * NN.H);
    W.zmax = Math.max(...A.z.flat().map(Math.abs));
    W.loss = nan ? NaN : ls.reduce((a, b) => a + b, 0) / ls.length;
    if (err) { W.err = err; W.stop = true; }
    return { loss:W.loss, nan, err };
  }

  /* --- 한 바퀴의 점: 미니배치(파랑) → forward(주황) → loss → gradient(초록) → update(보라) --- */
  function cycle(){
    const t = W.t, rq = { wait:0, via:'', v:null }; openReq(rq); W.busy = true;
    const end = code => { closeReq(rq, code); arrive(rq, code); W.busy = false; };
    dot('conn', ROAD.in, (d, o) => {
      if (t === 1) return end('갱신');
      move(d, 'req', ROAD.fwd(t), (d2, o2) => {
        if (t < 4) return end('갱신');
        if (t === 4) return move(d2, 'bad', ROAD.nan, () => end('NaN'), o2);
        if (t === 5) return end('갱신');
        if (t === 6) return move(d2, 'res', ROAD.dl, () => end('갱신'), o2);
        const r = W.map ? train(PER) : { loss:0, nan:false }; rq.v = r.loss;
        if (r.err === 'forward') { log('ValueError: (20,10) − (20,) broadcasting 불가'); return move(d2, 'bad', ROAD.nan, () => end('에러'), o2); }
        if (r.nan) { log('loss가 NaN이 됨: exp가 넘침'); return move(d2, 'bad', ROAD.nan, () => end('NaN'), o2); }
        move(d2, 'res', ROAD.back, () => {
          if (t === 7) return end('갱신');
          if (r.err === 'update') return dot('beat', ROAD.upd, () => { log('ValueError: b1 (16,) −= (20,16) 불가'); end('에러'); });
          if (t === 8 || W.o.assign) return dot('beat', t === 8 ? ROAD.newarr : ROAD.upd, () => { if (W.map) log('새 배열이 생김: 레이어는 옛 배열을 씀'); end('헛갱신'); });
          dot('beat', ROAD.upd, () => { dot('beat', ROAD.share1, () => {}); dot('beat', ROAD.share2, () => end('갱신')); });
        }, o2);
      }, o);
    });
  }
  const f2 = v => isFinite(v) ? v.toFixed(2) : 'NaN';

  return {
    codes:['갱신', '헛갱신', 'NaN', '에러'], counters:['batches'],
    gap: lv => GAP[lv], sit0:'normal',
    fresh: () => { const w = NN.world(); return { busy:false, x:w.x, y:w.y, P:w.P, it:0, o:{}, loss:null, acc:null, dead:null, zmax:null, gc:null, err:null, stop:false }; },
    arrival(){ if (!W.busy && !W.stop && room(0)) cycle(); },   // 에러가 나면 실제 train() 처럼 학습이 멈춘다
    step(){},
    begin(k){
      const w = NN.world(), o = SIT[k] || {};
      Object.assign(W, { P:w.P, y:w.y, x: o.scale ? w.x.map(r => r.map(v => v * 255)) : w.x, it:0, o, loss:null, acc:null, dead:null, zmax:null, err:null, stop:false, gc: o.noKeepdims || o.dbNoSum ? Infinity : NN.gcheck(o) });   // 두 에러는 gradient_check 도 실행되지 않는다
      log(k === 'normal' ? '새 네트워크로 학습 시작' : `새 네트워크로 시작: ${({ lr0:'lr = 0', bigLR:'lr = 8', assign:'= 로 대입', noMask:'mask 안 씀', noDivB:'÷B 안 함', addEps:'log(p + 1e-7)', noShift:'입력 0~255, max 안 뺌', shift255:'입력 0~255, max 뺌', noKeepdims:'keepdims 빠뜨림', dbNoSum:'db를 안 합침' })[k]}`);
    },
    // 설계도: 첫 점이 loss 에 닿기 전에 멈춰서, 상황을 고른 뒤의 새 네트워크로만 학습한다
    prewarm: t => t === 11 ? 1500 : 6000, afterPrewarm(){},
    labels(){
      if (!W.map) return;
      say('relu', W.dead == null ? 'mask 저장' : `막힘 ${Math.round(W.dead * 100)}%`);
      say('aff2', W.zmax == null ? 'h @ W2 + b2' : !isFinite(W.zmax) ? '최대 logit NaN' : W.zmax >= 709 ? '최대 logit 709+' : `최대 logit ${W.zmax.toFixed(1)}`);
      say('sgd', W.err === 'update' ? 'ValueError' : W.o.assign ? 'params[k] = …' : 'params[k] -= …'); glow('sgd', !!W.o.assign || W.err === 'update');
      say('loss', W.err === 'forward' ? 'ValueError' : W.loss == null ? 'loss' : `loss ${f2(W.loss)}`);
      say('params', W.o.assign ? 'dict만 새 배열' : `고친 횟수 ${W.st.batches}`);
      glow('params', !!W.o.assign); glow('loss', W.err === 'forward' || (W.loss != null && !isFinite(W.loss)));
      off(['aff1', 'aff2', 'relu'], W.loss != null && !isFinite(W.loss));
    },
    // 막대: ReLU 막힌 비율, Affine2 가장 큰 logit ÷ 709(exp 한계), Loss 는 loss ÷ ln10
    gauges(){ if (!W.map) return {};
      const g = W.loss == null ? {} : { relu:W.dead, aff2: isFinite(W.zmax) && W.zmax < 709 ? W.zmax / 709 : 'exp 넘침', loss: isFinite(W.loss) ? Math.min(1, W.loss / LN10) : 'NaN' };
      if (W.err === 'forward') g.loss = 'ValueError'; if (W.err === 'update') g.sgd = 'ValueError';
      return g; },
    summary: () => ({ loss:W.loss, acc:W.acc, gc:W.gc }),
    isCut: p => !!(W.map && W.o && W.o.assign && (p.id === 'sh1' || p.id === 'sh2')),
    // 엔진 선택 기능: 데이터 위에 뜨는 알약과 최근 기록 글자
    pop: (rq, code) => code === '에러' ? { text:'ValueError', tone:'bad' } : ({ text: code === 'NaN' ? 'loss NaN' : `loss ${f2(rq.v)}${code === '헛갱신' ? ' · 그대로' : ''}`, tone: code !== '갱신' || !(rq.v < 1.5) ? 'bad' : rq.v < .5 ? 'ok' : 'warn' }),
    recentText: r => r.code === '에러' ? '에러' : r.v == null ? r.code : f2(r.v),
  };
};

/* --- 축소판(샘플 2, 3 → 2 → 3) 단계 숫자를 같은 식으로 계산해 NumPy 값과 대조한다 --- */
(() => {
  const P = { W1:[[.5, -.4], [-.3, .8], [.2, .6]], b1:[.1, -.2], W2:[[1, -.5, .2], [-.6, .4, .9]], b2:[0, .1, -.1] }, x = [[1, 0, .5], [0, 1, .5]], y = [0, 2];
  const F = NN.fwd(P, x, y, {}), g = NN.bwd(P, x, y, F, {});
  NN.sgd(P, g, .5); const F1 = NN.fwd(P, x, y, {});
  const near = (a, b, t = 1e-4) => Math.abs(a - b) < t;
  console.assert(near(F.loss, .684511) && near(F1.loss, .453311), '축소판 loss 0.6845 → 0.4533');
  console.assert(near(F.p[0][0], .5253) && near(F.p[1][2], .4842) && near(F1.p[0][0], .6550) && near(F1.p[1][2], .6167), '축소판 정답 확률');
  console.assert(near(g.W2[0][0], -.166137), '축소판 dW2[0][0]');
  // 설계도 인공 데이터: NumPy sim.py 와 같은 값
  const w = NN.world(), F0 = NN.fwd(w.P, w.x.slice(0, NN.B), w.y.slice(0, NN.B), {});
  console.assert(near(F0.loss, 2.1453), '인공 데이터 첫 loss 2.1453', F0.loss);
  console.assert(NN.gcheck({}) <= 1e-6 && NN.gcheck({ addEps:1 }) > 1e-6 && NN.gcheck({ noMask:1 }) > .1, 'gradient check: 정상 통과, 1e-7 더하기·mask 빠짐 실패');
})();
