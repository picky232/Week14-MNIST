/* ---- 전체 설계도 글: 부품 설명과 상황. 파일:줄은 이 과제의 src/, tests/ 를 열어 확인한 것 ---- */
// 부품마다: name 이름, what 하는 일, real 코드로는, code [파일:줄, 함수, 설명], ifnot 안 하면, step 배운 단계(1부터)
const PARTS = (() => {
  const aff = { name:'Affine', step:1,
    what:'입력의 각 행(샘플)과 W의 각 열을 내적해 새 특징을 만들어요. Affine1은 784 → 128, Affine2는 128 → 10이에요.',
    real:'forward는 입력을 <code>self.x</code>에 저장하고 <code>x @ W + b</code>를 돌려줘요. backward의 dW는 <code>x.T @ dout</code>이고, db는 b가 모든 행에 더해졌으니 batch 방향(axis=0)으로 합쳐요. dx는 W를 거꾸로 통과시킨 값이에요.',
    code:[['layers.py:51', 'Affine.forward', '입력 저장, x @ W + b'], ['layers.py:70', 'Affine.backward', 'dW, db, dx 계산'], ['test_affine.py:43', 'test_forward_bias_is_added_to_every_row', 'b가 모든 행에 더해짐'], ['test_affine.py:92', 'test_backward_shapes', 'dW·db·dx가 W·b·x와 같은 shape']],
    ifnot:'입력을 저장하지 않으면 backward에서 dW를 만들 재료가 없어요.' };
  return {
    data:{ name:'미니배치 x', step:1,
      what:'한 번에 계산하는 샘플 묶음이에요. MNIST에서는 이미지 B장을 펼친 (B, 784) 배열이고, 정답 y는 (B,)예요.',
      real:'<code>iterate_minibatches</code>가 섞은 순서대로 잘라 주고, <code>train()</code>이 배치마다 네 단계를 불러요.',
      code:[['training.py:39', 'train', '미니배치마다 4단계'], ['training.py:70', 'TODO 1', 'model.forward(x_batch, train=True)'], ['selfcheck.py:12', '--day 1~3, --all', 'Day별 테스트 묶음 실행']],
      ifnot:'샘플을 하나씩 계산하면 행렬곱 한 번으로 묶어 처리하는 이점이 사라져 아주 느려요.' },
    aff1:aff, aff2:aff,
    relu:{ name:'ReLU', step:3,
      what:'0 이하는 0으로 막고 양수는 그대로 통과시켜요. 막은 칸을 mask로 기억했다가 backward에서도 같은 칸을 막아요.',
      real:'<code>self.mask = (x &lt;= 0)</code>를 저장하고, 복사본의 mask 칸을 0으로 만들어 돌려줘요. backward는 <code>dout</code>의 mask 칸을 0으로 해요.',
      code:[['activations.py:36', 'ReLU.forward', 'mask 저장, 복사본 수정'], ['activations.py:50', 'ReLU.backward', 'mask 칸 gradient 0'], ['test_relu.py:25', 'test_forward_does_not_modify_input', '입력이 그대로인지'], ['test_relu.py:43', 'test_backward_blocks_gradient_where_input_was_not_positive', '막힌 칸이 0인지']],
      ifnot:'ReLU가 없으면 Affine 두 개가 행렬 하나로 줄어 곧은 경계밖에 못 만들어요.' },
    loss:{ name:'Softmax + Loss', step:4,
      what:'logits를 확률로 바꾸고, 정답 확률의 −log 평균을 loss로 내요. backward는 인자 없이 (확률 − 정답)/B를 돌려줘요.',
      real:'각 행에서 최댓값을 빼고 exp, 행 합으로 나눠요. <code>np.clip(p, 1e-7, 1)</code>로 log(0)을 막고, <code>y_prob</code>와 <code>y_true</code>를 저장해요.',
      code:[['losses.py:39', 'forward', '행 최댓값 빼기 (axis=1, keepdims=True)'], ['losses.py:44', 'forward', 'clip 후 −log 평균'], ['losses.py:66', 'backward', '복사본에서 정답 칸 −1, ÷B'], ['test_softmax_with_loss.py:31', 'test_uniform_logits_give_log_num_classes', '같은 logits면 ln10'], ['test_softmax_with_loss.py:86', 'test_backward_sums_to_zero', 'dlogits 합 0'], ['test_softmax_with_loss.py:99', 'test_backward_does_not_modify_stored_probabilities', 'y_prob 보존']],
      ifnot:'최댓값을 빼지 않으면 logit이 709를 넘는 순간 exp가 inf가 되어 loss가 NaN이에요.' },
    params:{ name:'params', step:1,
      what:'학습되는 숫자 W1, b1, W2, b2를 담은 dict예요. Affine 레이어는 이 dict의 배열을 복사하지 않고 그대로 받아요.',
      real:'<code>Affine(self.params["W1"], self.params["b1"])</code>로 같은 배열 객체를 넘겨요. 그래서 배열 안의 숫자를 바꾸면 레이어도 바로 새 값을 써요.',
      code:[['network.py:49', '__init__', 'He 초기화'], ['network.py:61', '__init__', '레이어에 같은 배열 넘기기'], ['network.py:110', 'backward', 'reversed(layers)로 거꾸로'], ['test_training_smoke.py:85', 'test_parameters_actually_change', '학습 뒤 params가 바뀌는지']],
      ifnot:'레이어가 복사본을 가졌다면 SGD가 params를 고쳐도 forward에는 반영되지 않아요.' },
    sgd:{ name:'SGD', step:8,
      what:'모든 파라미터를 gradient 반대 방향으로 lr만큼 옮겨요.',
      real:'<code>params[key] -= self.lr * grads[key]</code>처럼 제자리에서 고쳐요. <code>=</code>로 새 배열을 대입하면 안 돼요.',
      code:[['optimizers.py:29', 'SGD.update', 'params 전부 갱신'], ['optimizers.py:42', 'docstring', '= 대입은 안 됨'], ['training.py:80', 'TODO 4', 'optimizer.update(params, grads)'], ['test_sgd.py:34', 'test_update_is_in_place', '같은 배열 객체인지']],
      ifnot:'학습률이 너무 크면 한 번에 너무 멀리 가서 ReLU가 모두 막히고 학습이 멈춰요.' },
  };
})();
const PICKS = {};
// 상황마다: key, label 단추 글자, grp 묶음, what 설명, does 하는 일, code [파일:줄, 함수, 설명], time 줄여 보인 것, watch 볼 곳
// 숫자는 점 하나에 배치 10개씩, 점 6개(60배치)까지의 값이에요. 같은 난수로 NumPy에서도 같은 값이 나와요
const SITU = [
  { key:'normal', label:'정상 학습', grp:'기본',
    what:'버그 없이 lr = 0.5로 학습해요. 처음 loss는 2.15로 ln10(2.30) 근처예요.',
    does:['Forward로 loss를 내고, gradient를 거꾸로 보내고, SGD가 같은 배열을 고쳐요.',
      '점마다 최근 loss가 1.75 → 0.81 → 0.35 → … → 0.08로 내려가고, 정확도는 100%가 돼요.',
      'gradient check는 차이가 1e-8 이하라 통과예요.'],
    code:[['training.py:70', 'train', 'TODO 1~4를 순서대로'], ['optimizers.py:44', 'SGD.update', '-= 로 제자리 갱신']],
    time:'점 하나에 미니배치 10개(배치 크기 20)를 담았어요. 점의 빠르기는 보기용이에요.', watch:'데이터 위에 뜨는 loss가 빨강 → 노랑 → 초록으로 바뀌어요.' },
  { key:'lr0', label:'lr = 0', grp:'기본',
    what:'학습률을 0으로 둬요. 과제의 스모크 테스트가 첫 loss를 확인할 때 쓰는 설정이에요.',
    does:['gradient는 계산되지만 0을 곱해서 W가 그대로예요.',
      '최근 loss는 점마다 2.39 그대로예요.',
      '첫 loss가 ln10 근처인지 보는 검사에 쓰여요 (2.0 < loss < 2.8).'],
    code:[['test_training_smoke.py:56', 'test_first_loss_is_near_log_num_classes', 'SGD(lr=0.0)']],
    time:'', watch:'Softmax + Loss 막대가 100% 근처에서 내려오지 않아요.' },
  { key:'bigLR', label:'lr 너무 큼', grp:'기본',
    what:'학습률을 8로 크게 해요.',
    does:['첫 갱신에서 W가 크게 움직여 다음 배치의 loss가 8.67로 튀어요.',
      '은닉 뉴런이 모두 음수가 되어 ReLU가 100% 막혀요. 막힌 칸은 gradient도 0이라 다시 살아나지 못해요.',
      '최근 loss는 3.92 다음부터 2.50에서 멈추고 정확도는 13%예요.'],
    code:[['activations.py:50', 'ReLU.backward', '막힌 칸은 gradient 0'], ['optimizers.py:29', 'SGD.update', 'lr × dW만큼 이동']],
    time:'', watch:'ReLU 막대가 빨갛게 100%가 되고 그대로 있어요.' },
  { key:'assign', label:'= 로 대입', grp:'구현 실수',
    what:'SGD를 <code>params[k] = params[k] − lr * g</code>로 구현했어요.',
    does:['새 배열이 생기고 dict만 새 배열을 가리켜요.',
      '레이어는 옛 배열을 계속 써서 forward 결과가 그대로예요.',
      'loss는 lr = 0일 때와 똑같이 2.39 그대로예요.'],
    code:[['optimizers.py:42', 'SGD.update docstring', '이렇게 하면 안 됩니다'], ['network.py:61', '__init__', '레이어와 params가 같은 배열']],
    time:'', watch:'params에서 레이어로 가는 길이 붉은 점선이 되고, 보라 점이 params에서 멈춰요.' },
  { key:'noMask', label:'mask 안 씀', grp:'구현 실수',
    what:'ReLU backward에서 mask를 쓰지 않고 gradient를 그대로 넘겨요.',
    does:['막혔던 칸에도 gradient가 흘러 W1이 엉뚱한 방향으로도 고쳐져요.',
      '이 작은 데이터에서는 loss가 그래도 줄어요(점 6개째 0.11). 겉보기엔 멀쩡해요.',
      'gradient check가 상대 오차 0.50으로 실패해서 버그를 잡아요.'],
    code:[['activations.py:50', 'ReLU.backward', 'mask 칸을 0으로'], ['training.py:94', 'gradient_check', '수치 미분과 비교']],
    time:'', watch:'loss는 줄어도 위쪽 gradient check 칸이 빨강이에요.' },
  { key:'noDivB', label:'÷B 안 함', grp:'구현 실수',
    what:'SoftmaxWithLoss.backward에서 배치 크기(20)로 나누지 않아요.',
    does:['gradient가 20배 커져서 lr을 20배 올린 것과 같아요.',
      '첫 점의 loss가 6.73으로 튀고 ReLU가 모두 막혀요. 이후 2.63에서 멈춰요.',
      'gradient check는 상대 오차 0.9로 실패해요.'],
    code:[['losses.py:67', 'backward', 'forward에서 평균을 냈으니 ÷B']],
    time:'', watch:'lr 너무 큼과 같은 모습이 나와요.' },
  { key:'addEps', label:'log(p + 1e-7)', grp:'구현 실수',
    what:'clip 대신 확률에 1e-7을 더해서 log를 취해요.',
    does:['학습 결과는 정상과 똑같아요.',
      '하지만 loss 식이 backward 식과 아주 조금 어긋나요.',
      'gradient check의 상대 오차가 4.2e-6이라 허용치 1e-6을 넘어 실패해요.'],
    code:[['losses.py:45', 'forward docstring', '더하는 방식은 gradient check 실패']],
    time:'', watch:'loss는 정상처럼 줄지만 gradient check 칸만 빨강이에요.' },
  { key:'noKeepdims', label:'keepdims 빠뜨림', grp:'구현 실수',
    what:'Softmax에서 행 최댓값을 <code>z.max(axis=1)</code>처럼 keepdims 없이 구해요.',
    does:['최댓값의 shape가 (B, 1)이 아니라 (20,)이 돼요.',
      '<code>(20,10) − (20,)</code>은 뒤쪽 축 10과 20이 달라 broadcasting이 안 되고, 첫 배치에서 ValueError가 나 학습이 멈춰요.',
      '배치 크기와 클래스 수가 같으면(예: 10과 10) 에러 없이 열마다 엉뚱한 값을 빼서 더 찾기 어려워요.'],
    code:[['losses.py:39', 'forward', '행마다 최댓값 빼기'], ['test_softmax_with_loss.py:48', 'test_numerically_stable_for_large_logits', '큰 logits에서도 안정']],
    time:'', watch:'붉은 점이 Softmax에서 바로 돌아오고, 다음 배치가 오지 않아요.' },
  { key:'dbNoSum', label:'db를 안 합침', grp:'구현 실수',
    what:'Affine backward에서 db를 batch 방향으로 합치지 않고 dout을 그대로 둬요.',
    does:['db의 shape가 b와 같은 (16,)이 아니라 (20,16)이에요.',
      'forward와 backward는 끝까지 돌아요. W1은 고쳐지지만 <code>b1 -= lr * db1</code>에서 (16,)에 (20,16)을 빼지 못해 ValueError가 나요.',
      'gradient check도 칸 하나 대신 행 하나를 꺼내게 되어 실행되지 않아요.'],
    code:[['layers.py:71', 'Affine.backward', 'batch 방향으로 합쳐야 함'], ['test_affine.py:92', 'test_backward_shapes', 'db.shape == b.shape']],
    time:'', watch:'초록 점은 끝까지 돌아오지만 SGD에 ⚠ ValueError가 떠요.' },
  { key:'noShift', label:'0~255 + max 안 뺌', grp:'입력',
    what:'입력을 0~1로 나누지 않은 0~255 그대로 넣고, Softmax에서 최댓값도 빼지 않아요.',
    does:['logit이 800을 넘어 exp가 inf가 돼요.',
      'inf / inf = NaN이 되어 loss가 NaN이에요.',
      'NaN이 gradient를 타고 W 전체로 번져서 이후 모든 배치가 NaN이에요.'],
    code:[['losses.py:39', 'forward', '행 최댓값 빼기'], ['data.py:37', 'load_mnist', '/ 255.0 으로 0~1 정규화']],
    time:'', watch:'붉은 점이 거꾸로 퍼지고 레이어가 회색으로 꺼져요.' },
  { key:'shift255', label:'0~255 + max 뺌', grp:'입력',
    what:'입력은 0~255 그대로지만 Softmax에서 최댓값은 빼요.',
    does:['max를 빼서 NaN은 나지 않아요.',
      '그래도 값이 너무 커서 정답 확률 20개 중 13개가 1e-7 아래로 잘리고, 첫 갱신 뒤 ReLU가 모두 막혀요.',
      '첫 점의 loss는 6.46, 이후 2.29~2.30에서 멈춰요. max 빼기는 NaN만 막아 주고, 입력 정규화는 따로 필요해요.'],
    code:[['losses.py:39', 'forward', 'max 빼기는 넘침만 막음'], ['data.py:37', 'load_mnist', '/ 255.0 으로 0~1 정규화']],
    time:'', watch:'NaN은 없지만 ReLU 막대가 100%예요.' },
];

/* ---- 설계도 탭이 읽는 주제 값 ---- */
const MAPCFG = {
  scene:[{ step:11, m:{}, lv:{} }, 10],
  does:'학습할 때 일어나는 일',
  grps:['기본', '구현 실수', '입력'],
  normalTags:['normal'],
  alias:{ aff2:'aff1' }, pills:{},
  list:['data', 'aff1', 'relu', 'loss', 'params', 'sgd'],
  chips:[['sent', '보낸 점', 'right'], ['batches', '학습한 배치', 'layers'], ['loss', '최근 loss', 'activity', '마지막 점에 담긴 배치들의 평균 loss. 처음엔 ln10 = 2.30 근처'], ['acc', '정확도', 'check', '인공 데이터 200개 전체에서 맞힌 비율'], ['gc', '기울기 검사', 'search', 'training.py gradient_check 규칙: 최대 상대 오차가 1e-6 이하면 통과']],
  quiet:['sent', 'batches', 'loss', 'acc'],
  chipValue: s => ({ sent:s.sent, batches:s.batches, loss: s.loss == null ? '—' : isFinite(s.loss) ? s.loss.toFixed(2) : 'NaN', acc: s.acc == null ? '—' : Math.round(s.acc * 100) + '%', gc: s.gc == null ? '—' : s.gc === Infinity ? '실행 불가' : s.gc <= 1e-6 ? '통과' : s.gc.toExponential(1) }),
  level: (k, v, s) => k === 'loss' ? s.loss == null ? '' : !isFinite(s.loss) || s.loss >= 1.5 ? 'bad' : s.loss >= .5 ? 'warn' : 'good' : k === 'acc' ? s.acc == null ? '' : s.acc >= .9 ? 'good' : s.acc >= .5 ? 'warn' : 'bad' : k === 'gc' ? s.gc == null ? '' : s.gc <= 1e-6 ? 'good' : 'bad' : '',
  kind: t => /NaN|새 배열|ValueError/.test(t) ? 'del' : /시작/.test(t) ? 'add' : 'mod',
  recent:{ title:'최근 loss (왼쪽이 최신)', empty:'아직 끝난 바퀴가 없어요', tone: r => r.code !== '갱신' || !(r.v < 1.5) ? 'bad' : r.v < .5 ? 'ok' : 'warn' },
};

/* ---- 블록 안에서는: 부품 카드 맨 위 칸. 축소판(샘플 2, 3 → 2 → 3) 숫자를 NN(rules.js)으로 계산해 한 칸씩 보여 준다 ---- */
// NN 은 조립 순서상 rules.js 에서 나중에 정의되므로, 블록을 처음 누를 때 만든다
const INSIDE_BUILD = () => {
  const toy = () => {
    const P = { W1:[[.5, -.4], [-.3, .8], [.2, .6]], b1:[.1, -.2], W2:[[1, -.5, .2], [-.6, .4, .9]], b2:[0, .1, -.1] }, x = [[1, 0, .5], [0, 1, .5]], y = [0, 2];
    const F = NN.fwd(P, x, y, {}), g = NN.bwd(P, x, y, F, {});
    const zmax = F.z.map(r => [Math.max(...r)]), zs = F.z.map((r, i) => r.map(v => v - zmax[i][0])), e = zs.map(r => r.map(Math.exp));
    const dz = F.p.map((r, i) => r.map((v, j) => (v - (j === y[i] ? 1 : 0)) / 2)), dh = NN.mm(dz, NN.T(P.W2)), da1 = dh.map((r, i) => r.map((v, j) => F.mask[i][j] ? 0 : v));
    const W2n = P.W2.map((r, i) => r.map((v, j) => v - .5 * g.W2[i][j]));
    return { P, x, y, F, g, zmax, zs, e, dz, dh, da1, W2n };
  };
  const f = (v, d = 2) => typeof v === 'boolean' ? (v ? 'T' : 'F') : (v < 0 ? '−' : '') + Math.abs(v).toFixed(d);
  const pf = (v, d = 2) => v < 0 ? `(${f(v, d)})` : f(v, d);
  // 행렬 하나. c(i,j) 는 칸 색: hl(지금 보는 줄) sel(지금 계산한 칸) bad(막힌 칸) dim(아직 안 채움)
  const M = (name, A, o = {}) => { const R = Array.isArray(A[0]) ? A : [A], d = o.d ?? 2;
    return `<div class="im"><div class="im__n">${name} <span>(${Array.isArray(A[0]) ? A.length + ',' + A[0].length : A.length + ','})</span></div><div class="im__g" style="grid-template-columns:repeat(${R[0].length},auto)">${
      R.map((r, i) => r.map((v, j) => { const c = o.c ? o.c(Array.isArray(A[0]) ? i : 0, j) : ''; return `<span class="im__c ${c}">${c === 'dim' ? '·' : f(v, d)}</span>`; }).join('')).join('')}</div></div>`; };
  const op = t => `<span class="im__op">${t}</span>`;
  const row = (...a) => `<div class="im__row">${a.join('')}</div>`;
  // 장면 묶음을 그린다. 1.8초마다 넘어가고, 버튼으로 멈추거나 넘길 수 있다(움직임 줄이기면 자동으로 넘기지 않는다)
  function player(title, frames){
    return el => {
      let k = 0, on = !matchMedia('(prefers-reduced-motion: reduce)').matches, timer = null;
      const draw = () => { const fr = frames[k];
        el.innerHTML = `<div class="inside__head"><span class="eyebrow">안에서는 · ${title}</span><span class="inside__k">${k + 1} / ${frames.length}</span></div>` +
          `<div class="inside__stage">${fr.html}</div><p class="inside__cap">${fr.cap}</p>` +
          `<div class="inside__ctl"><button type="button" data-in="prev" aria-label="이전 장면">${icon('left')}</button><button type="button" data-in="play" aria-label="${on ? '멈추기' : '자동으로 넘기기'}">${on ? '❚❚' : '▶'}</button><button type="button" data-in="next" aria-label="다음 장면">${icon('right')}</button>${fr.tag ? `<span class="inside__tag inside__tag--${fr.tag === 'backward' ? 'b' : 'f'}">${fr.tag}</span>` : ''}</div>`; };
      const tick = () => { k = (k + 1) % frames.length; draw(); };
      const run = () => { clearInterval(timer); timer = on ? setInterval(tick, 2600) : null; };
      el.onclick = e => { const b = e.target.closest('button[data-in]'); if (!b) return; e.stopPropagation();
        const a = b.dataset.in; if (a === 'play') on = !on; else { k = (k + (a === 'next' ? 1 : frames.length - 1)) % frames.length; on = false; }
        draw(); run(); };
      draw(); run();
      return () => clearInterval(timer);
    };
  }
  const T = toy();
  console.assert(Math.abs(T.F.loss - .684511) < 1e-4 && Math.abs(T.g.W2[0][0] + .166137) < 1e-4 && Math.abs(T.W2n[0][0] - 1.083069) < 1e-4, '안에서는: 축소판 값');
  const { P, x, y, F, g } = T, xT = NN.T(x);

  /* --- 미니배치 x --- */
  const pix = r => `<div class="im__pix">${r.map(v => `<i class="${v > .5 ? 'on' : ''}" style="--v:${Math.round(v * 100)}%">${v.toFixed(1)}</i>`).join('')}</div>`;
  const data = player('미니배치', [
    { cap:'이미지 2장이에요. 실제 MNIST는 28×28 = 784개의 밝기(0~1)이고, 여기서는 3개로 줄였어요.', html: row(`<div class="im"><div class="im__n">샘플 0 · 정답 0</div>${pix(x[0])}</div>`, `<div class="im"><div class="im__n">샘플 1 · 정답 2</div>${pix(x[1])}</div>`) },
    { cap:'한 장을 한 줄로 펴서 행 하나로 만들어요. 행 = 샘플, 열 = 픽셀이에요.', html: row(M('x', x, { c:i => i === 0 ? 'hl' : 'dim', d:1 })) },
    { cap:'두 장을 쌓으면 x는 (2, 3), 정답 y는 (2,)예요. MNIST에서는 (B, 784)와 (B,)예요.', html: row(M('x', x, { d:1 }), M('y', y, { d:0 })) },
  ]);

  /* --- Affine (Affine1 숫자로) --- */
  const affF = [[0, 0], [0, 1], [1, 0], [1, 1]].map(([i, j], n) => ({ tag:'forward',
    cap:`a1[${i}][${j}] = x의 ${i}행 · W1의 ${j}열 + b1[${j}] = ${x[i].map((v, k) => `${f(v, 1)}×${pf(P.W1[k][j])}`).join(' + ')} + ${pf(P.b1[j])} = <b>${f(F.a1[i][j])}</b>`,
    html: row(M('x', x, { d:1, c:r => r === i ? 'hl' : '' }), op('@'), M('W1', P.W1, { c:(r, cc) => cc === j ? 'hl' : '' })) + row(op('+'), M('b1', P.b1, { c:(r, cc) => cc === j ? 'hl' : '' }), op('='), M('a1', F.a1, { c:(r, cc) => r * 2 + cc === n ? 'sel' : r * 2 + cc > n ? 'dim' : '' })) }));
  const aff = player('Affine', [
    { tag:'forward', cap:'x (2,3) @ W1 (3,2): 가운데 3이 같아서 곱할 수 있고, 결과는 (2,2)예요. 입력 x는 backward용으로 저장해요.', html: row(M('x', x, { d:1 }), op('@'), M('W1', P.W1)) + row(op('+'), M('b1', P.b1), op('='), M('a1', F.a1, { c:() => 'dim' })) },
    ...affF,
    { tag:'backward', cap:'backward에는 뒤(ReLU)에서 dout이 와요. Affine1이 받는 dout은 (2,2)예요.', html: row(M('dout', T.da1, { d:3 })) },
    { tag:'backward', cap:`dW1 = x.T (3,2) @ dout (2,2) → (3,2) = W1.shape. 예: dW1[0][0] = ${xT[0].map((v, k) => `${f(v, 1)}×${pf(T.da1[k][0], 3)}`).join(' + ')} = <b>${f(g.W1[0][0], 3)}</b>`, html: row(M('x.T', xT, { d:1, c:r => r === 0 ? 'hl' : '' }), op('@'), M('dout', T.da1, { d:3, c:(r, c) => c === 0 ? 'hl' : '' })) + row(op('='), M('dW1', g.W1, { d:3, c:(r, c) => r === 0 && c === 0 ? 'sel' : '' })) },
    { tag:'backward', cap:'db1 = dout을 세로(axis=0)로 합 → (2,) = b1.shape. b1은 두 샘플 모두에 더해졌으니 두 샘플의 gradient를 합쳐요.', html: row(M('dout', T.da1, { d:3, c:() => 'hl' }), op('Σ↓'), M('db1', g.b1, { d:3, c:() => 'sel' })) },
    { tag:'backward', cap:'dx = dout @ W1.T → (2,3) = x.shape. 앞 층으로 넘기는 값인데, Affine1은 첫 층이라 쓰는 곳이 없어요.', html: row(M('dout', T.da1, { d:3 }), op('@'), M('W1.T', NN.T(P.W1))) + row(op('='), M('dx', NN.mm(T.da1, NN.T(P.W1)), { d:3, c:() => 'sel' })) },
  ]);

  /* --- ReLU --- */
  const mk = (r, c) => F.mask[r][c] ? 'bad' : '';
  const relu = player('ReLU', [
    { tag:'forward', cap:'Affine1이 낸 a1이 들어와요.', html: row(M('a1', F.a1)) },
    { tag:'forward', cap:'x <= 0인 칸(빨강)을 mask에 True로 저장해요. backward에서 그대로 다시 써요.', html: row(M('a1', F.a1, { c:mk }), op('→'), M('mask', F.mask, { c:mk })) },
    { tag:'forward', cap:'a1을 복사한 뒤 mask 칸만 0으로 바꿔 h를 만들어요. 입력 a1은 그대로예요.', html: row(M('a1', F.a1, { c:mk }), op('→'), M('h', F.h, { c:(r, c) => mk(r, c) || 'sel' })) },
    { tag:'backward', cap:'backward에는 Affine2에서 dh가 와요.', html: row(M('dh', T.dh, { d:3 })) },
    { tag:'backward', cap:'막힌 칸은 입력을 조금 바꿔도 출력이 계속 0이라 기울기가 0이에요. 그래서 같은 mask 칸을 0으로 막아요.', html: row(M('dh', T.dh, { d:3, c:mk }), op('→'), M('da1', T.da1, { d:3, c:(r, c) => mk(r, c) || 'sel' })) },
  ]);

  /* --- Softmax + Loss --- */
  const pk = (r, c) => c === y[r] ? 'sel' : '';
  const onehot = y.map(c => [0, 1, 2].map(j => j === c ? 1 : 0)), terms = y.map((c, i) => -Math.log(F.p[i][c]));
  const loss = player('Softmax + Loss', [
    { tag:'forward', cap:'Affine2의 logits z (2,3)이에요. 확률이 아니라 점수예요.', html: row(M('z', F.z)) },
    { tag:'forward', cap:'행마다 최댓값을 구해요. axis=1, keepdims=True라서 (2,1)이에요.', html: row(M('z', F.z, { c:(r, c) => F.z[r][c] === T.zmax[r][0] ? 'hl' : '' }), op('→'), M('max', T.zmax, { c:() => 'sel' })) },
    { tag:'forward', cap:'(2,3) − (2,1): 각 행에서 그 행의 최댓값을 빼요. 가장 큰 값이 0이 되어 exp가 넘치지 않아요.', html: row(M('z', F.z), op('−'), M('max', T.zmax)) + row(op('='), M('z − max', T.zs, { c:(r, c) => T.zs[r][c] === 0 ? 'sel' : '' })) },
    { tag:'forward', cap:'exp를 하면 모두 양수가 되고, 가장 큰 값은 exp(0) = 1이에요.', html: row(M('exp', T.e, { d:3 })) },
    { tag:'forward', cap:'행 합(axis=1, keepdims=True)으로 나눠 확률 y_prob를 만들어요. 행마다 합이 1이에요.', html: row(M('y_prob', F.p, { d:3, c:() => 'hl' })) },
    { tag:'forward', cap:`y_prob[np.arange(2), y]로 정답 칸만 골라요. 샘플 0은 ${y[0]}번, 샘플 1은 ${y[1]}번 칸이에요.`, html: row(M('y_prob', F.p, { d:3, c:pk }), M('y', y, { d:0 })) },
    { tag:'forward', cap:`loss = 평균(−log 정답 확률) = (${f(terms[0], 4)} + ${f(terms[1], 4)}) / 2 = <b>${f(F.loss, 4)}</b>`, html: row(M('−log', terms, { d:4 }), op('평균'), M('loss', [F.loss], { d:4, c:() => 'sel' })) },
    { tag:'backward', cap:`backward: (y_prob − one-hot) / 2. 정답 칸은 음수, 오답 칸은 양수이고 전체 합은 ${f(T.dz.flat().reduce((a, b) => a + b, 0), 4)}이에요.`, html: row(M('y_prob', F.p, { d:3 }), op('−'), M('one-hot', onehot, { d:0 })) + row(op('÷2 ='), M('dz', T.dz, { d:3, c:pk })) },
  ]);

  /* --- params: 같은 배열을 함께 가리키기 --- */
  const box = (label, A, cls, d = 2) => `<div class="im__box ${cls}"><div class="im__n">${label}</div>${M('', A, { d }).replace('<div class="im__n"> <span>', '<div class="im__n im__n--s"><span>')}</div>`;
  const ref = (name, to, cls = '') => `<div class="im__ref ${cls}"><code>${name}</code><span>──▶</span><b>${to}</b></div>`;
  const params = player('params', [
    { cap:'<code>params["W2"]</code>와 <code>affine2.W</code>는 같은 배열 #1을 가리켜요. 복사본이 아니에요 (network.py:61).', html: ref('params["W2"]', '#1') + ref('affine2.W', '#1') + row(box('배열 #1', P.W2, '')) },
    { cap:'<code>-=</code>는 배열 #1 안의 숫자를 바꿔요. 두 이름 모두 새 값을 봐요.', html: ref('params["W2"]', '#1', 'ok') + ref('affine2.W', '#1', 'ok') + row(box('배열 #1 (고침)', T.W2n, 'ok', 3)) },
    { cap:'<code>=</code>로 쓰면 새 배열 #2가 생기고 dict만 #2를 가리켜요. affine2.W는 옛 #1을 그대로 봐요.', html: ref('params["W2"]', '#2 (새로 생김)', 'ok') + ref('affine2.W', '#1 (옛 값)', 'bad') + row(box('#1', P.W2, 'bad'), box('#2', T.W2n, 'ok', 3)) },
  ]);

  /* --- SGD --- */
  const sgd = player('SGD', [
    { cap:'W2와 backward가 만든 dW2, 학습률 lr = 0.5가 있어요.', html: row(M('W2', P.W2), op('−'), op('0.5 ×'), M('dW2', g.W2, { d:3 })) },
    { cap:`칸마다 W − lr × dW. 예: W2[0][0] = ${f(P.W2[0][0])} − 0.5 × ${pf(g.W2[0][0], 3)} = <b>${f(T.W2n[0][0], 4)}</b>`, html: row(M('W2', P.W2, { c:(r, c) => r === 0 && c === 0 ? 'hl' : '' }), op('−'), op('0.5 ×'), M('dW2', g.W2, { d:3, c:(r, c) => r === 0 && c === 0 ? 'hl' : '' })) + row(op('='), M('W2 (새)', T.W2n, { d:3, c:(r, c) => r === 0 && c === 0 ? 'sel' : 'dim' })) },
    { cap:'gradient가 음수인 칸(초록)은 커지고, 양수인 칸(빨강)은 작아져요. loss가 줄어드는 쪽으로 움직인 거예요.', html: row(M('dW2', g.W2, { d:3, c:(r, c) => g.W2[r][c] < 0 ? 'up' : 'bad' }), op('→'), M('W2 (새)', T.W2n, { d:3, c:(r, c) => g.W2[r][c] < 0 ? 'up' : 'bad' })) },
    { cap:'모든 key(W1, b1, W2, b2)를 같은 식으로, 같은 배열 안에서(-=) 고쳐요.', html: row(M('W2 (새)', T.W2n, { d:3, c:() => 'sel' })) },
  ]);
  return { data, aff1:aff, relu, loss, params, sgd };
};
let INSIDE_ONE = null;
MAPCFG.inside = Object.fromEntries(['data', 'aff1', 'relu', 'loss', 'params', 'sgd'].map(k => [k, el => (INSIDE_ONE ||= INSIDE_BUILD())[k](el)]));
