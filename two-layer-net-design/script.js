
/* ==================== 1) 레슨 데이터 ==================== */
// 2층 신경망 학습: 제목·지표 칸·배울 내용·단계마다 바뀌는 값(APPLY)
// 단계 지표의 숫자는 샘플 2개짜리 축소판(입력 3 → 은닉 2 → 클래스 3)을 NumPy로 계산한 값과 같다 (rules.js 맨 아래 assert)
const LESSON = {
  crumb:['딥러닝 기초','MNIST 2층 신경망'], title:'2층 신경망 학습', minutes:12, level:'입문',
  subtitle:'미니배치 하나가 Affine → ReLU → Affine → Softmax를 지나 loss가 되고, gradient가 거꾸로 흘러 W를 고치는 한 바퀴를 따라가요.',
  amount:['다음 배치까지','길게','보통','짧게'],
  legend:[['conn','미니배치'],['req','forward 값'],['res','gradient'],['beat','update'],['bad','NaN·에러']],
  metrics:[
    { key:'shape', label:'지금 배열', icon:'layers' },
    { key:'loss', label:'loss', icon:'activity' },
    { key:'p', label:'정답 확률', icon:'check' },
    { key:'gc', label:'기울기 검사', icon:'search' },
    { key:'st', label:'학습 상태', icon:'sparkles' } ],
  goals:[
    { text:'행렬곱과 shape가 맞아야 하는 이유', at:1 },
    { text:'ReLU가 층 사이에 꼭 있어야 하는 이유', at:3 },
    { text:'Softmax에서 최댓값을 빼는 이유와 keepdims', at:5 },
    { text:'dW·db를 만드는 방법과 ReLU의 gradient 0', at:7 },
    { text:'-= 갱신과 테스트로 확인하는 방법', at:10 } ],
  sources:[
    '과제 코드: <code>src/layers.py</code>(Affine), <code>src/activations.py</code>(ReLU), <code>src/losses.py</code>(SoftmaxWithLoss), <code>src/network.py</code>(TwoLayerNet), <code>src/optimizers.py</code>(SGD), <code>src/training.py</code>(train, gradient_check). 아직 TODO라서 계산 규칙은 docstring에 적힌 식을 그대로 옮겼어요.',
    '단계의 숫자는 샘플 2개, 입력 3, 은닉 뉴런 2, 클래스 3으로 줄인 축소판이에요. 같은 값을 NumPy로 따로 계산해 맞춰 봤어요(loss 0.6845 → 0.4533). 실제 MNIST의 shape는 (B,784) → (B,128) → (B,10)이에요.',
    '설계도는 입력 20, 은닉 16, 클래스 10, 샘플 200개인 인공 데이터(<code>tests/test_training_smoke.py</code>의 만드는 방식을 줄인 것)로 페이지 안에서 실제로 학습해요. 같은 난수로 NumPy에서도 돌려 loss가 같은지 확인했어요.',
    '점의 빠르기는 보기용이에요. 실제 한 배치는 눈 깜짝할 새에 끝나요.',
    '<a href="https://numpy.org/doc/stable/reference/generated/numpy.matmul.html" target="_blank" rel="noopener">numpy.matmul</a>, <a href="https://numpy.org/doc/stable/user/basics.broadcasting.html" target="_blank" rel="noopener">NumPy broadcasting</a>, <a href="https://cs231n.github.io/linear-classify/" target="_blank" rel="noopener">CS231n Softmax와 수치 안정성</a>, <a href="https://cs231n.github.io/optimization-2/" target="_blank" rel="noopener">CS231n Backpropagation</a>',
    '막대의 빨강: ReLU는 0으로 막힌 칸이 85% 이상(뉴런이 거의 죽음), Affine2는 가장 큰 logit이 exp의 한계 709에 가까움, Softmax+Loss는 loss가 처음 값 ln10(2.30) 근처에서 줄지 않음이에요.' ],
};
const initial = { step:0, m:{ shape:'—', loss:'—', p:'—', gc:'—', st:'—' }, lv:{} };
// 단계마다 바뀌는 것만 적는다. 장면은 s.step 하나만 본다
const APPLY = [
  s => { s.step = 1; s.m.shape = '(B,128)'; s.m.st = '계산 중'; },
  s => { s.step = 2; s.m.shape = '(B,10)'; s.m.st = '직선 하나'; s.lv.st = 'bad'; },
  s => { s.step = 3; s.m.st = '계산 중'; s.lv.st = ''; },
  s => { s.step = 4; s.m.shape = '(B,10)'; s.m.loss = 'NaN'; s.lv.loss = 'bad'; s.m.st = 'NaN'; s.lv.st = 'bad'; },
  s => { s.step = 5; s.m.shape = '숫자 1개'; s.m.loss = '0.6845'; s.lv.loss = 'warn'; s.m.p = '0.50'; s.m.st = '채점 끝'; s.lv.st = ''; },
  s => { s.step = 6; s.m.shape = '(B,10)'; s.m.st = '합 = 0'; },
  s => { s.step = 7; s.m.shape = 'W와 같음'; s.m.gc = '통과'; s.lv.gc = 'good'; s.m.st = '준비됨'; },
  s => { s.step = 8; s.m.st = '그대로'; s.lv.st = 'bad'; },
  s => { s.step = 9; s.m.loss = '0.4533'; s.lv.loss = 'good'; s.m.p = '0.64'; s.lv.p = 'good'; s.m.st = '배우는 중'; s.lv.st = 'good'; },
  s => { s.step = 10; s.m.st = '한 바퀴'; },
];
// 단계마다 보이는 글. 칸 수는 data.js 의 APPLY 와 같다(10)
const STEP_TEXT = [
  { name:'Affine', tag:'기법', title:'Affine이 x @ W1 + b1을 계산해요',
    body:['손글씨 이미지 한 장은 밝기 숫자 784개예요. B장을 쌓은 <dfn>미니배치</dfn> <code>x</code>의 shape는 <code>(B, 784)</code>이고, 한 행이 이미지 한 장이에요.',
          'Affine1은 <code>(B,784) @ (784,128) + b1</code>로 <code>(B, 128)</code>을 만들어요. 가운데 숫자가 같아야 곱할 수 있고, b1은 <dfn>broadcasting</dfn>으로 모든 행에 더해져요 (<code>layers.py:51</code>).'],
    key:'입력 x를 <code>self.x</code>에 저장해 둬요. backward에서 <code>dW = x.T @ dout</code>을 계산하려면 이 값이 다시 필요하기 때문이에요.',
    changes:[['+','미니배치 x (B, 784)'],['+','Affine1'],['+','params (W1, b1)']] },
  { name:'직선만', tag:'문제', title:'Affine만 이어 붙이면 직선 하나예요',
    body:['Affine2를 바로 붙여 볼게요. <code>(x @ W1) @ W2</code>는 <code>x @ (W1 @ W2)</code>와 같아서, 층을 둘 쌓아도 Affine 하나로 줄어들어요.',
          'Affine 하나는 입력을 곧은 경계로만 나눌 수 있어요. 숫자 "3"과 "8"처럼 구부러진 차이를 잡으려면 층 사이에서 한 번 꺾어 줘야 해요. 이 장면은 가정이고, 과제의 네트워크는 이렇게 생기지 않았어요.'],
    key:'곱하고 더하는 것만 여러 번 하면 결국 곱하고 더하기 한 번과 같아요. 층을 쌓는 의미가 생기려면 비선형(꺾이는) 함수가 필요해요.',
    changes:[['+','Affine2 (W2, b2)'],['~','Affine1 → Affine2 바로 연결 (가정)']] },
  { name:'ReLU', tag:'해결', title:'ReLU가 0 이하를 막아 꺾어 줘요',
    body:['<dfn>ReLU</dfn>는 양수는 그대로 두고 0 이하는 0으로 바꿔요. 덕분에 Affine 두 개가 하나로 합쳐지지 않아요.',
          '막은 위치는 <dfn>mask</dfn>(<code>x &lt;= 0</code>인 칸이 True인 배열)로 저장해요 (<code>activations.py:36</code>). 출력은 <code>x.copy()</code>를 고쳐서 만들어요. 입력을 직접 고치면 호출한 쪽의 배열까지 바뀌어요.'],
    key:'mask는 backward에서 "gradient를 어느 칸으로 흘릴지"를 그대로 정해 줘요. 그래서 forward 때 저장해요.',
    ifnot:'ReLU 없이 쌓으면 2단계처럼 직선 하나가 되어, 아무리 학습해도 구부러진 경계를 만들 수 없어요.',
    changes:[['+','ReLU (mask 저장)'],['~','Affine1 → ReLU → Affine2']] },
  { name:'exp 넘침', tag:'문제', title:'점수(logits)를 exp 하다 NaN이 돼요',
    body:['Affine2의 출력 <code>(B, 10)</code>은 숫자별 점수인 <dfn>logits</dfn>예요. 음수도 되고 합도 1이 아니라서, <code>exp(z) / exp(z).sum()</code>으로 확률을 만들어요 (<code>losses.py:29</code>).',
          'float64의 exp는 709를 넘으면 <dfn>inf</dfn>예요. 점수가 1000이면 <code>inf / inf</code> = <dfn>NaN</dfn>이 되고, NaN은 backward를 타고 모든 W로 번져요.'],
    key:'수학으로는 맞는 식이라도 컴퓨터의 숫자에는 한계가 있어서, 큰 점수가 들어오면 계산이 깨져요.',
    changes:[['+','Softmax + Loss'],['+','logits (B, 10)'],['~','loss → NaN']] },
  { name:'max 빼기', tag:'해결', title:'최댓값을 빼고 확률로 바꿔 채점해요',
    body:['행마다 최댓값을 빼고 exp를 해요 (<code>losses.py:39</code>). 분자·분모에 같은 <code>e^(−max)</code>가 곱해져 약분되니 확률은 같아요. 정답 칸 확률의 <code>−log</code> 평균이 <dfn>Cross Entropy</dfn> loss예요.',
          '축소판은 정답 확률 0.53, 0.48이라 loss는 <b>0.6845</b>예요. 아무것도 모를 때(10개 균등)는 −log(0.1) = ln10 = 2.30이에요.'],
    key:'행마다 계산하려면 <code>axis=1, keepdims=True</code>를 써요. 결과가 (B,1)이라 각 행에서 빠져요. 빼먹으면 (B,)가 되어 shape 에러가 나요. 정답 칸은 <code>y_prob[np.arange(B), y_true]</code>로 골라요.',
    changes:[['~','z − max(z)'],['+','loss 0.6845'],['+','y_prob, y_true 저장']] },
  { name:'출발점', tag:'기법', title:'backward는 (확률 − 정답) / B에서 출발해요',
    body:['Softmax와 Cross Entropy를 묶으면 logits의 gradient가 <code>(y_prob − one-hot) / B</code>로 정리돼요 (<code>losses.py:66</code>). 정답 칸은 음수, 오답 칸은 양수예요.',
          'forward에서 평균(÷B)을 냈으니 미분에도 ÷B가 붙어요. 행마다 확률 합 1에서 one-hot 합 1을 빼니 <b>전체 합은 0</b>이에요. 정답 점수를 올린 만큼 오답 점수를 내리라는 뜻이에요.'],
    key:'<code>self.y_prob</code>를 복사해서 고쳐요. 원본을 고치면 저장해 둔 확률이 망가져요 (<code>test_softmax_with_loss.py:99</code>).',
    changes:[['+','초록 점: dlogits (B, 10)'],['+','합 = 0']] },
  { name:'거꾸로', tag:'기법', title:'gradient가 층을 거꾸로 지나가요',
    body:['Affine은 <code>dW = x.T @ dout</code>을 남겨요. dW는 W와 shape가 같아야 해서 <code>(in,B) @ (B,out)</code>만 맞아요. b는 모든 샘플(행)에 똑같이 더해졌으니 샘플별 gradient를 batch 방향으로 합쳐요.',
          'ReLU는 막았던 칸의 gradient를 0으로 해요. 막힌 칸은 입력을 조금 바꿔도 출력이 계속 0이라 기울기가 0이고, 통과한 칸은 기울기 1이라 그대로 흘러요.'],
    key:'각 층은 받은 gradient(dout)에 자기 몫의 미분만 곱해 넘기면 돼요(<dfn>연쇄 법칙</dfn>). 그래서 모든 층의 backward 모양이 같아요.',
    changes:[['+','grads: dW1, db1, dW2, db2'],['~','ReLU: mask 칸은 0']] },
  { name:'= 대입', tag:'문제', title:'= 로 고치면 레이어는 옛 값을 봐요',
    body:['<dfn>SGD</dfn>가 <code>W − lr × dW</code>를 계산해요. 그런데 <code>params[k] = params[k] − lr * g</code>처럼 쓰면 오른쪽에서 <b>새 배열</b>이 생기고, dict만 새 배열을 가리켜요.',
          '레이어의 <code>affine.W</code>는 여전히 옛 배열을 가리켜서 forward 결과가 그대로예요. loss는 <b>0.6845</b>에서 움직이지 않아요 (<code>optimizers.py:42</code>).'],
    key:'파이썬의 <code>=</code>는 이름이 가리키는 대상을 바꿀 뿐이고, 원래 배열의 숫자는 바꾸지 않아요.',
    changes:[['+','SGD'],['+','새 배열 (dict만 가리킴)'],['~','loss 그대로 0.6845']] },
  { name:'-= 갱신', tag:'해결', title:'-= 로 같은 배열을 고치면 loss가 줄어요',
    body:['<code>params[k] -= lr * grads[k]</code>는 배열 안의 숫자를 <dfn>제자리</dfn>에서 바꿔요 (<code>optimizers.py:44</code>). 레이어도 같은 배열을 보니 바로 새 값을 써요.',
          '축소판을 lr = 0.5로 한 번 고치면 loss가 <b>0.6845 → 0.4533</b>, 정답 확률이 0.53 → 0.66, 0.48 → 0.62로 올라요.'],
    key:'gradient는 loss가 커지는 방향이라서, 반대로 조금 움직이면 loss가 줄어요. 얼마나 움직일지가 <dfn>학습률</dfn>이에요.',
    changes:[['-','새 배열'],['+','보라 점: params → 레이어'],['~','loss 0.6845 → 0.4533']] },
  { name:'정리', tag:'정리', title:'한 바퀴를 반복하고, 테스트로 확인해요',
    body:['<code>train()</code>은 미니배치마다 네 단계를 순서대로 불러요 (<code>training.py:70~80</code>). 데이터 전체를 한 바퀴 돌면 1 <dfn>epoch</dfn>예요.',
          'Day마다 <code>python tools/selfcheck.py --day N</code>, 끝나면 <code>--all</code>로 확인해요. 마지막에 MNIST baseline을 한 번 돌려 loss 변화를 REPORT 4장에 적어요.'],
    recap:['<b>Affine</b>: <code>x @ W + b</code>, x 저장, <code>dW = x.T @ dout</code>','<b>ReLU</b>: mask 저장, 막힌 칸은 gradient 0','<b>Softmax</b>: <code>keepdims</code>로 max 빼기, loss는 −log 평균','<b>출발점</b>: <code>(p − y)/B</code>, 합은 0','<b>SGD</b>: <code>-=</code>로 같은 배열을 고쳐요'],
    next:'학습 데이터의 loss가 줄어도 새 데이터에서 잘 맞힌다는 보장은 없어요(<dfn>일반화</dfn>). 설계도에서 일부러 버그를 넣어 보세요.' },
];
const steps = STEP_TEXT.map((t, i) => ({ ...t, apply: APPLY[i] }));

/* ==================== 2) 장면 ==================== */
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
/* ---- 모든 단계가 같이 쓰는 것: 자리, 길, 언제부터 나오나 ---- */
// 앞 줄(y=0): 미니배치가 층을 지나는 길(forward는 오른쪽, backward는 왼쪽). 가운데 줄: params. 뒤 줄: SGD
const BUS = 0, MID = -110, BACK = -250;
const AT = { data:[0,BUS], aff1:[190,BUS], relu:[340,BUS], aff2:[490,BUS], loss:[650,BUS], params:[340,MID], sgd:[340,BACK], newarr:[540,BACK] };
const SINCE = { aff1:1, params:1, aff2:2, relu:3, loss:4, sgd:8 };   // loss 노드는 4단계(exp 넘침)부터   // 한 번 나오면 끝까지 남는다 (newarr 는 8단계에만)
const ROAD = {
  in: [AT.data, AT.aff1],                                                         // 미니배치 x → Affine1
  fwd: t => t === 2 ? [AT.aff1, AT.aff2] : t === 3 ? [AT.aff1, AT.relu, AT.aff2] : [AT.aff1, AT.relu, AT.aff2, AT.loss],
  back: [AT.loss, AT.aff2, AT.relu, AT.aff1],
  dl: [AT.loss, AT.aff2],                                                         // 6단계: 출력층 gradient 가 Affine2 로                                     // gradient: 출력층 → 입력층
  nan: [AT.loss, AT.aff2, AT.relu, AT.aff1, AT.data],                             // NaN 이 거꾸로 퍼진다
  upd: [AT.sgd, AT.params],                                                       // SGD → params
  share1: [AT.params, [AT.aff1[0], MID], AT.aff1],                                // params 의 W1, b1 = Affine1 의 W, b (같은 배열)
  share2: [AT.params, [AT.aff2[0], MID], AT.aff2],
  newarr: [AT.sgd, AT.newarr],                                                    // = 대입: 새 배열
};

function scene(s, i){
  const t = s.step, map = t === 11, ents = [], links = [], pills = [];
  const on = id => t >= SINCE[id], isNew = id => t === SINCE[id] ? 'new' : '';
  /* --- 도형 --- */
  ents.push({ id:'data', kind:'slab', x:-42, y:-42, w:84, d:84, h:16, tone:'slab', icon:'list', label:'미니배치 x' });
  pills.push({ id:'dataPad', of:'data', at:[8, 76, 0], dx:-36, text:'', plain:true });
  ents.push(node('aff1', 'blue', 'layers', 'Affine1', { sub:'x @ W1 + b1', glow:isNew('aff1') }));
  ents.push(store('params', 'stone', 'db', 'params', { sub: t === 1 ? 'W1 b1' : 'W1 b1 W2 b2', glow:isNew('params') }));
  if (on('aff2')) ents.push(node('aff2', 'blue', 'layers', 'Affine2', { sub:'h @ W2 + b2', glow: t === 2 ? 'bad' : isNew('aff2') }));
  if (on('relu')) ents.push(node('relu', 'purple', 'activity', 'ReLU', { sub:'mask 저장', glow:isNew('relu') }));
  if (on('loss')) ents.push(node('loss', 'orange', 'check', 'Softmax + Loss', { sub: t === 4 ? 'NaN' : 'loss', glow: t === 4 ? 'bad' : isNew('loss') }));
  if (on('sgd')) ents.push(node('sgd', 'yellow', 'replay', 'SGD', { sub: t === 8 ? 'params[k] = …' : 'params[k] -= …', glow: t === 8 ? 'bad' : isNew('sgd') }));
  if (t === 8) ents.push(store('newarr', 'stone', 'db', '새 배열', { sub:'dict만 가리킴', glow:'bad' }));

  /* --- 구역: model(TwoLayerNet) 은 Affine·ReLU·params 를 담는다. criterion(Loss)·optimizer(SGD) 는 따로 있는 객체라 밖에 둔다 --- */
  const X1 = on('aff2') ? 560 : 260, Z = { x0:120, x1:X1, y0:-164, y1:62 };
  links.push({ id:'zone', kind:'zone', ends:'none', pts:[[Z.x0 + 24, Z.y1], [Z.x1, Z.y1], [Z.x1, Z.y0], [Z.x0, Z.y0], [Z.x0, Z.y1], [Z.x0 + 24, Z.y1]] });
  pills.push({ id:'zone', at:[Z.x1, Z.y0, 0], dy:-18, text:'model (TwoLayerNet)' });   // 위쪽 모서리: 앞 줄 아래 말풍선과 겹치지 않게
  // 이름 알약이 도형 오른쪽에 붙는 저장소는 폰에서 잘리지 않게 오른쪽 자리를 잡아 둔다
  pills.push({ id:'ppad', of:'params', at:[AT.params[0], MID, 0], dx:96, text:'', plain:true });
  if (t === 8) pills.push({ id:'npad', of:'newarr', at:[AT.newarr[0], BACK, 0], dx:96, text:'', plain:true });
  [[Z.x0, Z.y0], [Z.x1, Z.y0], [Z.x0, Z.y1]].forEach((p, k) => pills.push({ id:'zpad' + k, at:[p[0], p[1], 0], text:'', plain:true }));

  /* --- 길: 겹치지 않는 조각. seg 는 조각이 놓인 자리 --- */
  const L = (id, of, pts, o = {}) => links.push({ id, of, pts, seg:[pts[0], pts[pts.length - 1]], ...o });
  const segs = pts => pts.slice(1).map((p, k) => [pts[k], p]);
  L('d2a', 'aff1', [AT.data, AT.aff1]);
  if (t === 2) L('a2b', 'aff2', [AT.aff1, AT.aff2]);
  if (on('relu')) { L('a2r', 'relu', [AT.aff1, AT.relu]); L('r2b', 'aff2', [AT.relu, AT.aff2]); }
  if (on('loss')) L('b2l', 'loss', [AT.aff2, AT.loss]);
  links.push({ id:'sh1', of:'aff1', pts:ROAD.share1, ends:'end', segs:segs(ROAD.share1) });
  if (on('aff2')) links.push({ id:'sh2', of:'aff2', pts:ROAD.share2, ends:'end', segs:segs(ROAD.share2) });
  if (on('sgd')) L('upd', 'sgd', ROAD.upd, { ends:'end' });
  if (t === 8) L('new', 'newarr', ROAD.newarr, { ends:'end' });

  /* --- 단계마다 다른 것: 말풍선. 길을 가리지 않게 비켜 둔다 --- */
  const note = (id, of, at, text, o = {}) => pills.push({ id, of, at, text, ...o });
  const top = (id, of, x, text, o = {}) => note(id, of, [x, BUS, 0], text, { dx:0, dy:44, ...o });   // 앞 줄 아래쪽
  if (t === 1) { note('n1', 'data', [0, 0, 16], '(B, 784)', { dy:-40 }); top('n2', 'aff1', 190, '→ (B, 128), x 저장', { tone:'info' }); }
  if (t === 2) { top('n1', 'aff2', 490, 'W1 @ W2 = 행렬 하나', { tone:'bad', icon:'warn' }); }
  if (t === 3) { top('n1', 'relu', 340, '0 이하 → 0', { tone:'info' }); }
  if (t === 4) { note('n1', 'loss', [650, BUS, 0], 'exp(1000) = inf → NaN', { dx:40, dy:-40, tone:'bad', icon:'x' }); top('n2', 'loss', 650, 'logits (B, 10)', { tone:'info' }); }
  if (t === 5) { note('n1', 'loss', [650, BUS, 0], 'loss 0.6845', { dx:30, dy:-40, tone:'ok', icon:'check' }); top('n2', 'loss', 650, 'max(axis=1, keepdims=True)', { dy:48 }); }
  if (t === 6) { top('n1', 'loss', 650, '(p − y) / B', { tone:'info' }); note('n2', 'loss', [650, BUS, 0], '합 = 0', { dx:30, dy:-40, tone:'ok' }); }
  // 7단계 n3: 폰 폭에서는 자리가 없어 뺀다(of 가 focus 에 없는 이름)
  if (t === 7) { top('n1', 'phone-off', 490, 'db = batch 방향 합', { tone:'info' }); top('n2', 'relu', 340, 'mask 칸 → 0'); note('n3', 'phone-off', [490, BUS, 0], 'dW2 = h.T @ dout', { dx:40, dy:-40 }); }
  if (t === 8) { note('n1', 'newarr', [540, BACK, 0], '레이어는 옛 배열', { dx:0, dy:-70, tone:'bad', icon:'warn' }); note('n2', 'data', [0, 0, 16], 'loss 0.6845 그대로', { dy:-40, tone:'bad' }); }
  if (t === 9) { note('n1', 'sgd', [340, BACK, 0], 'W -= lr × dW', { dx:84, dy:0 }); note('n2', 'data', [0, 0, 16], 'loss 0.6845 → 0.4533', { dy:-40, tone:'ok', icon:'check' }); }

  const ledger = t === 10 && { title:'축소판 한 바퀴의 결과', rows:[['처음 loss','0.6845'],['정답 확률','0.53 · 0.48'],['한 번 고친 뒤 loss','0.4533'],['고친 뒤 정답 확률','0.66 · 0.62']], sum:['gradient check','통과'], note:'샘플 2개, lr 0.5. 같은 값을 NumPy로 따로 계산해 맞춰 봤어요' };
  const base = ['data', 'aff1', 'params'];
  const FOCUS = { 1:base, 2:[...base, 'aff2'], 3:[...base, 'relu', 'aff2'], 4:[...base, 'relu', 'aff2', 'loss'], 5:[...base, 'relu', 'aff2', 'loss'], 6:[...base, 'relu', 'aff2', 'loss'], 7:[...base, 'relu', 'aff2', 'loss'], 8:['data', 'aff1', 'aff2', 'params', 'sgd', 'newarr'], 9:['data', 'aff1', 'aff2', 'params', 'sgd'], 10:[...base, 'relu', 'aff2', 'loss', 'sgd'] };
  return { t, ents, links, pills, ledger, focus: map ? undefined : FOCUS[t], map };
}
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
/* ---- 용어 풀이 글: 카드에 나온 말에 * 를 붙이고 아래에 "용어 : 뜻" 으로 적는다 ---- */
const GLOSS_TERMS = {
  'logits':'마지막 Affine이 낸 클래스별 점수. 확률이 아니라 음수도 돼요',
  'loss':'예측이 정답에서 얼마나 먼지를 나타내는 숫자 하나. 작을수록 좋아요',
  'gradient':'파라미터를 아주 조금 올렸을 때 loss가 변하는 비율. W와 같은 shape예요',
  'mask':'ReLU가 0으로 막은 칸을 True로 적어 둔 배열',
  'broadcasting':'shape가 다른 배열끼리 연산할 때 작은 쪽을 행마다 복사한 것처럼 맞춰 주는 NumPy 규칙',
  '미니배치':'한 번의 학습에 같이 계산하는 샘플 묶음',
  '학습률':'gradient에 곱해서 한 번에 얼마나 움직일지 정하는 수 (lr)',
  '제자리':'새 배열을 만들지 않고 원래 배열 안의 숫자를 바꾸는 것 (in-place)',
  'NaN':'Not a Number. inf / inf처럼 정할 수 없는 계산의 결과',
  'inf':'float가 담을 수 있는 크기를 넘은 값 (무한대)',
  'one-hot':'정답 칸만 1이고 나머지는 0인 벡터',
  'gradient check':'파라미터를 ±1e-5 움직여 잰 기울기와 backward 결과를 비교하는 검사',
  '연쇄 법칙':'여러 단계를 거친 변화율은 각 단계의 변화율을 곱한 것과 같다는 미분 규칙',
  'Cross Entropy':'정답 확률에 −log를 취한 벌점. 정답 확률이 1이면 0이에요',
  'He 초기화':'ReLU를 쓸 때 층을 지나도 값 크기가 유지되게 W를 sqrt(2/입력 수)배 한 정규분포로 시작하는 방법',
  'params':'학습되는 숫자 W1, b1, W2, b2를 담은 dict',
  'axis':'NumPy에서 모으는 방향. axis=0은 행들을 위아래로 모아 열마다 하나, axis=1은 칸들을 옆으로 모아 행마다 하나가 남아요',
  'keepdims':'합이나 최댓값을 구한 뒤에도 줄어든 축을 길이 1로 남기는 옵션. (B,10)의 행 최댓값이 (B,)가 아니라 (B,1)이 돼요',
  'epoch':'학습 데이터 전체를 한 바퀴 학습하는 것',
  'ValueError':'값이나 shape가 맞지 않을 때 NumPy가 내는 에러',
  '일반화':'학습에 쓰지 않은 새 데이터에서도 잘 맞히는 것',
  'selfcheck':'Day별 TODO에 해당하는 테스트만 골라 돌려 주는 과제 도구 (tools/selfcheck.py)',
};
const GLOSS_SHORT = {};
/* ==================== 레슨 데이터 끝 ==================== */

/* ==================== 3) 도형 — 고치지 않고 쓴다 ==================== */
const $ = id => document.getElementById(id);
const esc = t => String(t).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const P = (x, y, z = 0) => [x - y, (x + y) / 2 - z];            // 월드 → 화면 (2:1 아이소메트릭). x: 오른쪽 아래, y: 왼쪽 아래, z: 위
const n1 = v => +v.toFixed(2);
const ICON = {
  globe:'<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c5 5 5 13 0 18M12 3c-5 5-5 13 0 18"/>',
  server:'<rect x="3" y="4" width="18" height="7" rx="2"/><rect x="3" y="13" width="18" height="7" rx="2"/><path d="M7 7.5h.01M7 16.5h.01M12 7.5h5M12 16.5h5"/>',
  db:'<ellipse cx="12" cy="5.5" rx="8" ry="3"/><path d="M4 5.5v13c0 4 16 4 16 0v-13M4 12c0 4 16 4 16 0"/>',
  user:'<circle cx="12" cy="7.5" r="4"/><path d="M5 21v-2a4 4 0 0 1 4-4h6a4 4 0 0 1 4 4v2"/>',
  clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/>', signal:'<path d="M3 20h.01M7.5 20v-4M12 20v-8M16.5 20V8M21 20V4"/>',
  list:'<path d="M10 6h11M10 12h11M10 18h11M4 4.5V9M3.5 15h2.2L3.5 19h2.4"/>', timer:'<circle cx="12" cy="14" r="8"/><path d="M12 10v4M9.5 2.5h5"/>',
  activity:'<path d="M2 12h4l3-8 6 16 3-8h4"/>', cpu:'<rect x="5" y="5" width="14" height="14" rx="2.5"/><rect x="9.5" y="9.5" width="5" height="5" rx="1"/><path d="M9 2v3M15 2v3M9 19v3M15 19v3M2 9h3M2 15h3M19 9h3M19 15h3"/>',
  code:'<path d="M8 7l-5 5 5 5M16 7l5 5-5 5M13.5 4.5l-3 15"/>', box:'<path d="M12 2.5l8.5 4.8v9.4L12 21.5l-8.5-4.8V7.3zM3.5 7.3L12 12l8.5-4.7M12 12v9.5"/>',
  memory:'<rect x="3" y="7" width="18" height="10" rx="2"/><path d="M7 10.5v3M12 10.5v3M17 10.5v3M7 17v3M12 17v3M17 17v3"/>', layers:'<path d="M12 3l9 5-9 5-9-5zM3 13l9 5 9-5"/>',
  check:'<path d="M4.5 12.5l5 5L20 7"/>', x:'<path d="M6 6l12 12M18 6L6 18"/>', search:'<circle cx="11" cy="11" r="7"/><path d="M21 21l-4.5-4.5"/>',
  hourglass:'<path d="M6 3h12M6 21h12M7.5 3v4l4.5 5 4.5-5V3M7.5 21v-4l4.5-5 4.5 5v4"/>', lock:'<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7.5a4 4 0 0 1 8 0V11"/>',
  sparkles:'<path d="M10.5 4l1.7 5.1 5.1 1.7-5.1 1.7-1.7 5.1-1.7-5.1-5.1-1.7 5.1-1.7zM19 3v4M17 5h4M19.5 17.5v.01"/>', bulb:'<path d="M9 18h6M10 21.5h4M8.6 15A6.2 6.2 0 1 1 15.4 15c-.7.6-.9 1.4-.9 3h-5c0-1.600-.2-2.400-.9-3z"/>',
  warn:'<path d="M12 3.500l9.500 16.500h-19zM12 10v4.500M12 17.300v.01"/>', right:'<path d="M4 12h16M13 5l7 7-7 7"/>', left:'<path d="M20 12H4M11 5l-7 7 7 7"/>',
  replay:'<path d="M3.500 12a8.500 8.500 0 1 0 2.600-6.100L3.500 8.500M3.500 3v5.500H9"/>', pause:'<rect x="5.500" y="4" width="4" height="16" rx="1"/><rect x="14.500" y="4" width="4" height="16" rx="1"/>', play:'<path d="M7 4l13 8-13 8z"/>',
  moon:'<path d="M20.500 14A8.500 8.500 0 1 1 10 3.500a7 7 0 0 0 10.500 10.500z"/>', expand:'<path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7"/>', keyboard:'<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M6 9h.01M10 9h.01M14 9h.01M18 9h.01M6 13h.01M18 13h.01M9 15.500h6"/>',
};
const icon = k => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${ICON[k]}</svg>`;
const gIcon = (k, x, y, size, sw = 2) => `<g class="ico" transform="translate(${n1(x - size/2)} ${n1(y - size/2)}) scale(${n1(size/24)})" stroke-width="${sw}">${ICON[k]}</g>`;
const toward = (a, b, r) => { const dx = b[0]-a[0], dy = b[1]-a[1], l = Math.hypot(dx, dy) || 1, k = Math.min(r, l/2)/l; return [a[0]+dx*k, a[1]+dy*k]; };
const pt = p => n1(p[0]) + ' ' + n1(p[1]);
// 모서리를 둥글린 다각형 / 꺾은선
const rpoly = (a, r) => a.map((c, i) => `${i ? 'L' : 'M'}${pt(toward(c, a[(i + a.length - 1) % a.length], r))}Q${pt(c)} ${pt(toward(c, a[(i + 1) % a.length], r))}`).join('') + 'Z';
const rline = (a, r = 12) => a.map((c, i) => i === 0 ? 'M' + pt(c) : i === a.length - 1 ? 'L' + pt(c) : `L${pt(toward(c, a[i-1], r))}Q${pt(c)} ${pt(toward(c, a[i+1], r))}`).join('');
let ts = 1;                                                     // 글자 배율. 화면이 좁아 그림이 작아지면 글자만 키운다
const textW = (t, fs) => [...String(t)].reduce((w, ch) => w + (/[ᄀ-ᇿ⺀-鿿가-힯＀-￯]/.test(ch) ? .95 : .6), 0) * fs;

// 둥근 입체. block(노드)과 긴 막대 모두 이 하나로 그린다
function prism(e){
  const { x, y, w, d, h, z = 0, tone } = e, r = Math.min(10, w/3, d/3, Math.max(4, h/1.6)), q = (a, b, c) => P(x + a, y + b, z + c);
  const T = q(0,0,h), R = q(w,0,h), R0 = q(w,0,0), B = q(w,d,0), L0 = q(0,d,0), L = q(0,d,h), M = q(w,d,h);
  const sil = rpoly([T,R,R0,B,L0,L], r);
  let g = `<path class="sh" d="${sil}" transform="translate(0 9)" opacity=".24" filter="url(#blur)"/>`;
  if (e.glow) g += `<path class="glow glow--${e.glow}" d="${sil}"/>`;
  g += `<path d="${sil}" fill="url(#g-${tone}-side)"/><path d="${rpoly([M,R,R0,B], Math.min(r, 6))}" fill="#3a2a14" opacity=".07"/>` +
    `<path d="${rpoly([T,R,M,L], r)}" fill="url(#g-${tone}-top)"/><path d="${rpoly([T,q(w/2,0,h),q(w/2,d,h),L], r)}" style="fill:#fff;opacity:var(--glare)"/>`;
  if (e.caps) for (const [a, b] of [[0, e.caps], [w - e.caps, w]])   // 양 끝 구획 (헤더·푸터 등)
    g += `<path d="${rpoly([q(a,0,h),q(b,0,h),q(b,d,h),q(a,d,h)], 5)}" fill="#3a2a14" opacity=".13"/><path d="${rpoly([q(a,d,h),q(b,d,h),q(b,d,0),q(a,d,0)], 3)}" fill="#3a2a14" opacity=".10"/>` +
      `<path d="M${pt(q(a ? a : b,1,h))}L${pt(q(a ? a : b,d,h))}L${pt(q(a ? a : b,d,0))}" class="outline" style="stroke-width:1;opacity:.5"/>`;
  return g + `<path class="lo" d="${rline([L,M,R], 8)}" transform="translate(0 2.500)"/><path class="hi" d="${rline([toward(L,M,r),M,toward(R,M,r)], 8)}"/><path class="outline" d="${sil}"/>`;
}
function cylinder(e){
  const { x, y, w, d, h, z = 0, tone } = e, [cx, cy] = P(x + w/2, y + d/2, z), rx = w * .72, ry = rx / 2;
  const body = `M${n1(cx-rx)} ${n1(cy-h)}V${n1(cy)}A${n1(rx)} ${n1(ry)} 0 0 0 ${n1(cx+rx)} ${n1(cy)}V${n1(cy-h)}`;
  return `<ellipse class="sh" cx="${n1(cx)}" cy="${n1(cy+5)}" rx="${n1(rx*1.1)}" ry="${n1(ry*1.1)}" opacity=".24" filter="url(#blur)"/>` + (e.glow ? `<path class="glow glow--${e.glow}" d="${body}Z"/>` : '') +
    `<path d="${body}Z" fill="url(#g-${tone}-side)"/><path d="${body}Z" fill="url(#sheen)"/><ellipse cx="${n1(cx)}" cy="${n1(cy-h)}" rx="${n1(rx)}" ry="${n1(ry)}" fill="url(#g-${tone}-top)"/>` +
    `<path class="hi" d="M${n1(cx-rx+3)} ${n1(cy-h+2.5)}A${n1(rx-3)} ${n1(ry-2)} 0 0 0 ${n1(cx+rx-3)} ${n1(cy-h+2.5)}"/><path class="outline" d="${body}"/><ellipse class="outline" cx="${n1(cx)}" cy="${n1(cy-h)}" rx="${n1(rx)}" ry="${n1(ry)}"/>`;
}
const SHAPE = { block:prism, slab:prism, bar:prism, cylinder };
// 글자는 도형보다 위 층에 따로 그려 앞 도형에 가려지지 않게 한다
function entLabel(e){
  const { x, y, w, d, h, z = 0 } = e, N = 13 * ts, S = 9.5 * ts;
  const at = (px, py, o) => (o.icon ? gIcon(o.icon, px, py - 20, 22, 2) : '') + (o.label ? `<text class="name" x="${n1(px)}" y="${n1(py + (o.icon ? 8 : o.sub ? 1 : 4.5))}" font-size="${n1(N)}">${esc(o.label)}</text>` : '') +
    (o.sub ? `<text class="sub" x="${n1(px)}" y="${n1(py + (o.icon ? 8 : 1) + 13 * ts)}" font-size="${n1(S)}">${esc(o.sub)}</text>` : '');
  if (e.kind === 'block') return at(...P(x + w/2, y + d/2, z + h/2), e);
  if (e.kind === 'cylinder') { const [a, b] = P(x + w/2, y + d/2, z); return (e.icon ? gIcon(e.icon, a, b - h*.36 + 4, 18, 2.2) : '') + (e.label ? pillSvg({ text:e.label, icon:e.icon }, a + w*.72 + textW(e.label, 10.5*ts)/2 + 28*ts, b - h*.6) : ''); }
  const top = P(x + w/2, y + d/2, z + h);
  if (e.kind === 'slab') return (e.icon ? gIcon(e.icon, top[0], top[1], 26, 1.9) : '') + (e.label ? pillSvg({ text:e.label }, ...P(x + w/2 + 8, y + d + 34 * ts, 0)) : '');
  let g = at(top[0], top[1], { label:e.label, sub:e.sub });
  if (e.caps && e.capText) [[e.caps/2, e.capText[0]], [w - e.caps/2, e.capText[1]]].forEach(([a, t]) => { const p = P(x + a, y + d/2, z + h); g += `<text class="sub" x="${n1(p[0])}" y="${n1(p[1] + 3)}" font-size="${n1(8.5*ts)}" opacity=".75">${esc(t)}</text>`; });
  return g;
}
// 알약 라벨. tone: ok | warn | bad | info | off
function pillSvg(o, cx, cy){
  const fs = 10.5 * ts, H = 21 * ts, ic = o.icon ? 14 * ts : 0, w = textW(o.text, fs) + 18 * ts + ic, X = cx - w/2, Y = cy - H/2;
  return `<g class="pill pill--${o.tone || ''}"><rect class="p-drop" x="${n1(X)}" y="${n1(Y + 2)}" width="${n1(w)}" height="${n1(H)}" rx="${n1(H/2)}"/><rect class="p-face" x="${n1(X)}" y="${n1(Y)}" width="${n1(w)}" height="${n1(H)}" rx="${n1(H/2)}"/>` +
    (o.icon ? gIcon(o.icon, X + 9 * ts + 5.5 * ts, cy, 11.5 * ts, 2.8) : '') + `<text class="p-text" x="${n1(cx + ic/2)}" y="${n1(cy + fs * .36)}" font-size="${n1(fs)}">${esc(o.text)}</text></g>`;
}
// 선의 끝점이 도형 안에 있으면 윤곽 밖까지 잘라 화살촉이 보이게 한다
const hull = e => { const { x, y, w, d, h, z = 0 } = e; if (e.kind === 'cylinder') { const [a, b] = P(x + w/2, y + d/2, z), r = w*.72; return [[a-r,b-h],[a,b-h-r/2],[a+r,b-h],[a+r,b],[a,b+r/2],[a-r,b]]; }
  return [P(x,y,z+h),P(x+w,y,z+h),P(x+w,y,z),P(x+w,y+d,z),P(x,y+d,z),P(x,y+d,z+h)]; };
const inside = (p, a) => a.reduce((r, c, i) => { const q = a[(i + 1) % a.length]; return (c[1] > p[1]) !== (q[1] > p[1]) && p[0] < (q[0]-c[0]) * (p[1]-c[1]) / (q[1]-c[1]) + c[0] ? !r : r; }, false);
function trimStart(a, hulls){
  const hs = hulls.filter(h => inside(a[0], h)); if (!hs.length) return a;
  let extra = 7;
  for (let i = 0; i < a.length - 1; i++) { const dx = a[i+1][0]-a[i][0], dy = a[i+1][1]-a[i][1], l = Math.hypot(dx, dy);
    for (let t = 0; t < l; t++) { const p = [a[i][0] + dx*t/l, a[i][1] + dy*t/l]; if (hs.some(h => inside(p, h))) extra = 7; else if (--extra <= 0) return [p, ...a.slice(i + 1)]; } }
  return a;
}
function linkPts(pts){ const hulls = cur.ents.filter(e => e.kind !== 'bar').map(hull); return trimStart(trimStart(pts.map(p => P(...p)), hulls).reverse(), hulls).reverse(); }
const pillPos = p => { const [a, b] = P(...p.at); return [a + (p.dx || 0) * ts, b + (p.dy || 0) * ts]; };

/* ==================== 4) 엔진 — 고치지 않고 쓴다 ==================== */
const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches, MS = 750;
const states = [];
steps.reduce((prev, st) => { const s = structuredClone(prev); s.lv ||= {}; s.m ||= {}; st.apply(s); states.push(s); return s; }, initial);
const svg = $('stage');
const TONES = ['orange','green','blue','yellow','purple','slab','stone','hot','dead'];
svg.innerHTML = `<defs>${TONES.map(t => `<linearGradient id="g-${t}-top" x1="0" y1="0" x2=".35" y2="1"><stop offset="0" style="stop-color:var(--${t}-a)"/><stop offset="1" style="stop-color:var(--${t}-b)"/></linearGradient><linearGradient id="g-${t}-side" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--${t}-c)"/><stop offset="1" style="stop-color:var(--${t}-d)"/></linearGradient>`).join('')}
<linearGradient id="sheen"><stop offset="0" stop-color="#fff" stop-opacity=".05"/><stop offset=".22" stop-color="#fff" stop-opacity=".3"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#4b2f6b" stop-opacity=".12"/></linearGradient>
<filter id="blur" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="7"/></filter>
<marker id="ar" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="10" markerHeight="10" markerUnits="userSpaceOnUse" orient="auto-start-reverse"><path class="ar" d="M0 .8L10 5L0 9.200Z"/></marker>
<marker id="ar-off" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="9" markerHeight="9" markerUnits="userSpaceOnUse" orient="auto-start-reverse"><path class="ar--off" d="M0 .8L10 5L0 9.200Z"/></marker>
<pattern id="grid" width="28" height="14" patternUnits="userSpaceOnUse"><path class="gr-l" d="M0 7L14 0L28 7L14 14Z"/></pattern>
<radialGradient id="fade"><stop offset=".3" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
<mask id="gridmask" maskContentUnits="objectBoundingBox"><rect width="1" height="1" fill="url(#fade)"/></mask></defs>
<rect id="floor" fill="url(#grid)" mask="url(#gridmask)" opacity=".75"/><g id="lk"></g><g id="pk"></g><g id="en"></g><g id="ga"></g><g id="ov"></g><g id="fx"></g>`;
const LAYER = { link:$('lk'), ent:$('en'), pkt:$('pk'), gauge:$('ga'), over:$('ov') };
const G = parent => parent.appendChild(document.createElementNS('http://www.w3.org/2000/svg', 'g'));
const NUM = ['x','y','z','w','d','h'];
const live = new Map();                                        // key → { el, lab, kind, desc, from, to, now, o0, o1, o }
let raw = null, cam = null, camFrom = null, camTo = null, t0 = 0, moving = false, cur = null, idx = 0, playing = true, sim = 0, lastT = 0, flows = [];

function numsOf(kind, d){ return kind === 'ent' ? NUM.map(k => d[k] || 0) : kind === 'link' ? d.pts.flat() : [...d.at, d.dx || 0, d.dy || 0]; }
function paint(r){
  const v = r.now, d = r.desc;
  if (r.kind === 'ent') { const e = { ...d }; NUM.forEach((k, i) => e[k] = v[i]); r.el.innerHTML = SHAPE[d.kind](e); r.lab.innerHTML = entLabel(e); }
  else if (r.kind === 'link') { const w = []; for (let i = 0; i < v.length; i += 2) w.push([v[i], v[i+1]]); const a = linkPts(w), m = d.kind === 'off' ? 'ar-off' : 'ar', ends = d.ends || 'both';
    r.el.innerHTML = `<path class="link link--${d.kind || ''}" d="${rline(a)}"${ends === 'both' ? ` marker-start="url(#${m})"` : ''}${ends !== 'none' ? ` marker-end="url(#${m})"` : ''}/>`; }
  else if (r.kind === 'pill') { const [x, y] = pillPos({ at:v.slice(0, 3), dx:v[3], dy:v[4] }); r.el.innerHTML = d.plain ? `<text class="tick" x="${n1(x)}" y="${n1(y)}" font-size="${n1(9*ts)}">${esc(d.text)}</text>` : pillSvg(d, x, y); }
}
function setO(r, o){ r.o = o; r.el.setAttribute('opacity', n1(o)); if (r.lab) r.lab.setAttribute('opacity', n1(o)); }
function bounds(sc){
  let b = [1e9, 1e9, -1e9, -1e9]; const add = (x, y) => { b = [Math.min(b[0], x), Math.min(b[1], y), Math.max(b[2], x), Math.max(b[3], y)]; };
  for (const e of sc.ents) { const z = e.z || 0;
    for (const a of [0, e.w]) for (const c of [0, e.d]) for (const k of [0, e.h]) add(...P(e.x + a, e.y + c, z + k));
    if (e.kind === 'cylinder') { const [a, c] = P(e.x + e.w/2, e.y + e.d/2, z); add(a + e.w*.72 + (e.label ? textW(e.label, 10.5) + 50 : 0), c); }
    if (e.kind === 'slab' && e.label) { const [a, c] = P(e.x + e.w/2 + 8, e.y + e.d + 34); add(a, c + 14); } }
  for (const p of sc.pills || []) { const [x, y] = pillPos(p), w = p.plain ? 10 : (textW(p.text, 10.5)/2 + 18) * ts; add(x - w, y - 13 * ts); add(x + w, y + 15 * ts); }
  return b;
}
function fit(sc){
  const W = $('canvas').clientWidth || 800, H = $('canvas').clientHeight || 420, side = sc.ledger && innerWidth > 640 ? 246 : 0, ar = (W - side) / H;   // 정산표 자리는 비워 둔다
  const b = bounds(sc), pad = 18;
  let w = Math.max(b[2] - b[0] + pad*2, W < 620 ? 300 : 600), h = b[3] - b[1] + pad*2;
  if (w / h < ar) w = h * ar; else h = w / ar;
  return [(b[0] + b[2] - w) / 2, (b[1] + b[3] - h) / 2, w * W / (W - side), h];
}
function setCam(c){
  cam = c; svg.setAttribute('viewBox', VIEW.box(c).map(n1).join(' '));
  const f = $('floor'); Object.entries({ x:c[0] - c[2]*.06, y:c[1] - c[3]*.1, width:c[2]*1.12, height:c[3]*1.2 }).forEach(([k, v]) => f.setAttribute(k, n1(v)));
}
const scaleFor = c => Math.min(1.9, Math.max(1, 8.4 / (10.5 * (($('canvas').clientWidth || 800) / c[2]))));
// 글자 배율이 라벨 크기를 바꾸므로 두 번 맞춘다
const fitAll = sc => { ts = 1; ts = scaleFor(fit(sc)); const c = fit(sc); ts = scaleFor(c); return c; };
// 폰 폭에서는 focus 에 든 것만 그린다
const NARROW = 440;
function narrow(sc){ if (!sc.focus || $('canvas').clientWidth >= NARROW) return sc; const ok = o => !o.of || sc.focus.includes(o.of);
  return { ...sc, ents:sc.ents.filter(e => sc.focus.includes(e.id)), links:(sc.links || []).filter(ok), pills:(sc.pills || []).filter(ok) }; }
function apply(full, animate){
  const sc = narrow(full); raw = full; cur = sc; t0 = performance.now(); animate = animate && !REDUCED;
  camTo = fitAll(sc); camFrom = cam || camTo;
  const want = new Map();
  for (const l of sc.links || []) want.set(`link:${l.id}:${l.pts.length}`, ['link', l]);
  for (const e of sc.ents) want.set(`ent:${e.id}`, ['ent', e]);
  for (const p of sc.pills || []) want.set(`pill:${p.id}:${p.text}`, ['pill', p]);
  for (const [k, [kind, d]] of want) {
    let r = live.get(k); const to = numsOf(kind, d);
    if (!r) { r = { kind, el:G(LAYER[kind === 'link' ? 'link' : kind === 'ent' ? 'ent' : 'over']), now:to, o:0 }; if (kind === 'ent') r.lab = G(LAYER.over); live.set(k, r); }
    Object.assign(r, { desc:d, from:r.now, to, o0:r.o, o1:1 });
  }
  for (const [k, r] of live) if (!want.has(k)) Object.assign(r, { from:r.now, to:r.now, o0:r.o, o1:0 });
  // 뒤에 있는 도형부터 그린다 (x+y 가 작을수록 뒤). order 로 덮어쓸 수 있다
  sc.ents.map(e => [e.order ?? e.x + e.w/2 + e.y + e.d/2, live.get(`ent:${e.id}`).el]).sort((a, b) => a[0] - b[0]).forEach(([, el]) => LAYER.ent.appendChild(el));
  LIVE.reset();
  moving = true; tick(animate ? t0 : t0 + MS, true);
}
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
/* ---- 터지는 효과(BOOM)와 살아나는 효과(RISE) ---- */
/* ---- 터지는 효과: 번쩍 → 고리 → 파편·불꽃 → 연기, 무대 흔들림. 도형 위 층(#fx)에 그리고 끝나면 지운다 ---- */
const BOOM = (() => {
  const NS = 'http://www.w3.org/2000/svg', r = (a, b) => a + Math.random() * (b - a);
  const el = (g, tag, attrs) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); return g.appendChild(e); };
  const run = (e, frames, ms, delay = 0, easing = 'cubic-bezier(.15,.7,.3,1)') => e.animate(frames, { duration:ms, delay, easing, fill:'both' });
  let shakeAt = 0;
  return id => {
    const t = live.get('ent:' + id), fx = $('fx'); if (!t || !fx || REDUCED) return;   // 움직임 줄이기: 효과 없이 흐려지기만 한다
    const [x, y, z, w, d, h] = t.now, [cx, cy] = P(x + w / 2, y + d / 2, (z || 0) + h / 2), R = Math.max(w, d) * 1.05, tone = t.desc.tone || 'orange';
    const g = el(fx, 'g', { class:'boom', transform:`translate(${n1(cx)} ${n1(cy)})` });
    run(el(g, 'circle', { r:R, fill:'#fff6d6' }), [{ transform:'scale(.2)', opacity:1 }, { transform:'scale(1.5)', opacity:0 }], 320);
    run(el(g, 'circle', { r:R * .8, fill:'#ffb03b' }), [{ transform:'scale(.1)', opacity:.95 }, { transform:'scale(1.15)', opacity:0 }], 460);
    for (let k = 0; k < 2; k++) run(el(g, 'circle', { r:R, fill:'none', stroke: k ? '#e5534b' : '#ff8a3d', 'stroke-width':5 - k * 2 }), [{ transform:'scale(.3)', opacity:.95 }, { transform:`scale(${2 + k * .5})`, opacity:0 }], 700, k * 90);
    for (let k = 0; k < 16; k++) {                                  // 파편: 도형 색 조각이 튀었다가 떨어진다
      const a = k / 16 * Math.PI * 2 + r(-.2, .2), v = r(R * 1.1, R * 2.3), dx = Math.cos(a) * v, dy = Math.sin(a) * v * .75 - r(8, 30), s = r(5, 11), q = [0, 1, 2].map(j => `${n1(Math.cos(j * 2.1 + a) * s)},${n1(Math.sin(j * 2.1 + a) * s)}`).join(' ');
      run(el(g, 'polygon', { points:q, style:`fill:var(--${tone}-${['a', 'b', 'c', 'd'][k % 4]});stroke:var(--edge);stroke-width:1.2` }),
        [{ transform:'translate(0,0) rotate(0deg) scale(.6)', opacity:1 }, { transform:`translate(${n1(dx)}px,${n1(dy)}px) rotate(${n1(r(-200, 200))}deg) scale(1)`, opacity:1, offset:.55 }, { transform:`translate(${n1(dx * 1.15)}px,${n1(dy + r(38, 80))}px) rotate(${n1(r(-420, 420))}deg) scale(.7)`, opacity:0 }], r(850, 1250), 30);
    }
    for (let k = 0; k < 12; k++) { const a = r(0, 6.28), v = r(R * 1.2, R * 2.8); run(el(g, 'circle', { r:n1(r(1.6, 3.4)), fill: k % 3 ? '#ffb03b' : '#e5534b' }), [{ transform:'translate(0,0)', opacity:1 }, { transform:`translate(${n1(Math.cos(a) * v)}px,${n1(Math.sin(a) * v * .8)}px)`, opacity:0 }], r(420, 760), 20); }
    for (let k = 0; k < 6; k++) run(el(g, 'circle', { r:n1(r(9, 17)), cx:n1(r(-18, 18)), cy:n1(r(-8, 12)), style:'fill:var(--muted)' }), [{ transform:'translate(0,0) scale(.4)', opacity:0 }, { transform:'translate(0,-12px) scale(1)', opacity:.24, offset:.3 }, { transform:`translate(${n1(r(-22, 22))}px,${n1(r(-70, -42))}px) scale(1.9)`, opacity:0 }], r(1200, 1800), 160, 'ease-out');
    setTimeout(() => g.remove(), 2300);
    const now = performance.now(); if (now - shakeAt > 350) { shakeAt = now; $('canvas').animate([0, 5, -5, 4, -3, 2, 0].map((v, i) => ({ transform:`translate(${v}px,${i % 2 ? -v * .6 : v * .5}px)` })), { duration:420, easing:'linear' }); }   // 여러 개가 한꺼번에 터져도 흔들림은 한 번
  };
})();
/* ---- 살아나는 효과: 바닥 고리 → 빛기둥 → 반짝이가 떠오르며 도형이 솟아난다 ---- */
const RISE = (() => {
  const NS = 'http://www.w3.org/2000/svg', r = (a, b) => a + Math.random() * (b - a);
  const el = (g, tag, attrs) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); return g.appendChild(e); };
  const run = (e, frames, ms, delay = 0, easing = 'cubic-bezier(.2,.7,.3,1)') => e.animate(frames, { duration:ms, delay, easing, fill:'both' });
  return id => {
    const t = live.get('ent:' + id), fx = $('fx'); if (!t || !fx || REDUCED) return;
    const [x, y, z, w, d, h] = t.now, [cx, cy] = P(x + w / 2, y + d / 2, z || 0), R = Math.max(w, d) * .95, H = h * 3.4, g = el(fx, 'g', { class:'boom', transform:`translate(${n1(cx)} ${n1(cy)})` });
    for (let k = 0; k < 3; k++) run(el(g, 'ellipse', { rx:R, ry:R / 2, fill:'none', stroke:['#3fae2a', '#f2b632', '#6fd35a'][k], 'stroke-width':5 - k }), [{ transform:'scale(.2)', opacity:.95 }, { transform:`scale(${1.5 + k * .45})`, opacity:0 }], 900, k * 140);
    run(el(g, 'ellipse', { rx:R * .95, ry:R * .475, fill:'#8be36f' }), [{ transform:'scale(.3)', opacity:0 }, { transform:'scale(1)', opacity:.8, offset:.25 }, { transform:'scale(1.1)', opacity:0 }], 1100);
    for (const [k, q, o] of [[1, '#6fd35a', .5], [.64, '#ffe56b', .6], [.28, '#ffffff', .95]])   // 빛기둥: 아래에서 위로 솟았다가 가늘어지며 사라진다
      run(el(g, 'rect', { x:n1(-R * .72 * k), y:n1(-H), width:n1(R * 1.44 * k), height:n1(H), rx:n1(R * .5 * k), fill:q, style:'transform-origin:50% 100%' }), [{ transform:'scale(.5,0)', opacity:0 }, { transform:'scale(1,1)', opacity:o, offset:.3 }, { transform:'scale(.75,1.05)', opacity:o * .8, offset:.6 }, { transform:'scale(0,1.2)', opacity:0 }], 1250, 60);
    for (let k = 0; k < 18; k++) { const sx = r(-R * .8, R * .8), s = r(2.2, 5), star = k % 3 === 0, at = star ? { points:`0,${-s * 1.7} ${s * .45},${-s * .45} ${s * 1.7},0 ${s * .45},${s * .45} 0,${s * 1.7} ${-s * .45},${s * .45} ${-s * 1.7},0 ${-s * .45},${-s * .45}`, fill:'#ffd84a', stroke:'#8a5a00', 'stroke-width':.9 } : { r:n1(s * .7), fill: k % 2 ? '#5fcf47' : '#ffc93c', stroke:'#2f6b22', 'stroke-width':.8 };
      run(el(g, star ? 'polygon' : 'circle', at), [{ transform:`translate(${n1(sx)}px,${n1(r(-4, 14))}px) scale(0) rotate(0deg)`, opacity:0 }, { transform:`translate(${n1(sx * 1.05)}px,${n1(-H * .25)}px) scale(1) rotate(60deg)`, opacity:1, offset:.3 }, { transform:`translate(${n1(sx * .7)}px,${n1(-H * r(.7, 1.15))}px) scale(.2) rotate(200deg)`, opacity:0 }], r(900, 1500), r(60, 420), 'ease-out'); }
    for (const e of [t.el, t.lab]) if (e) { e.style.transformBox = 'fill-box'; e.style.transformOrigin = '50% 100%';   // 도형이 바닥에서 솟아나 살짝 튀고 자리를 잡는다
      e.animate([{ transform:'translateY(10px) scale(.35,.1)', filter:'brightness(2.2)' }, { transform:'translateY(-9px) scale(.96,1.14)', filter:'brightness(1.6)', offset:.45 }, { transform:'translateY(0) scale(1.05,.95)', filter:'brightness(1.2)', offset:.7 }, { transform:'translateY(0) scale(1)', filter:'brightness(1)' }], { duration:950, delay:140, easing:'cubic-bezier(.3,.7,.3,1)', fill:'backwards' }); }
    setTimeout(() => g.remove(), 2200);
  };
})();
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
const inOut = k => k < .5 ? 4*k*k*k : 1 - Math.pow(-2*k + 2, 3)/2, out = k => 1 - Math.pow(1 - k, 3);
function tick(now, force){
  if (moving) {
    const k = Math.min(1, (now - t0) / MS), e = inOut(k), o = out(k);
    setCam(camTo.map((v, i) => camFrom[i] + (v - camFrom[i]) * e));
    for (const [key, r] of live) { r.now = r.to.map((v, i) => r.from[i] + (v - r.from[i]) * e); setO(r, r.o0 + (r.o1 - r.o0) * o);
      if (k === 1 && r.o1 === 0) { r.el.remove(); r.lab?.remove(); live.delete(key); } else if (force || k === 1 || r.from.some((v, i) => v !== r.to[i])) paint(r); }
    if (k === 1) moving = false;
  }
  const dt = playing && !force ? Math.min(60, now - lastT) : 0;
  lastT = now; LIVE.tick(dt);
}
(function loop(now){ if (cur) tick(now); requestAnimationFrame(loop); })(0);

/* ---- 화면 글자 ---- */
$('crumb').innerHTML = LESSON.crumb.map(esc).join(' <span>/</span> ');
$('title').textContent = LESSON.title; $('subtitle').textContent = LESSON.subtitle;
$('tags').innerHTML = `<span class="tag tag--sand">${icon('clock')}${LESSON.minutes}분</span><span class="tag tag--mint">${icon('signal')}${esc(LESSON.level)}</span><span class="tag tag--violet">${icon('list')}${steps.length}단계</span>`;
$('hud').innerHTML = LESSON.metrics.map(m => `<div class="chip" data-k="${m.key}"><span class="chip__label">${icon(m.icon)}${esc(m.label)}</span><span class="chip__value">—</span></div>`).join('');
$('legend').innerHTML = LESSON.legend.map(([k, t]) => `<span><i class="lg ${k.startsWith('sq-') ? 'lg--sq" style="background:var(--' + k.slice(3) + '-b)' : 'pk-' + k}"></i>${esc(t)}</span>`).join('');
$('tools').innerHTML = `<button class="tool" id="bReplay" type="button" aria-label="다시 보기">${icon('replay')}<span>다시 보기</span></button><button class="tool" id="bPause" type="button" aria-pressed="false" aria-label="일시정지">${icon('pause')}<span>일시정지</span></button><button class="tool tool--icon" id="bTheme" type="button" aria-label="밝기 전환">${icon('moon')}</button><button class="tool tool--icon tool--expand" id="bFull" type="button" aria-label="그림 크게 보기">${icon('expand')}</button>`;
$('timeline').style.setProperty('--n', steps.length);
$('timeline').innerHTML = `<div class="timeline__head"><span class="eyebrow">이 레슨에서</span><span class="timeline__count" id="tcount"></span></div><div class="timeline__track"><div class="timeline__rail"><i id="tfill"></i></div><ol>${steps.map((s, i) => `<li><button type="button" data-i="${i}" aria-label="${i+1}단계 ${esc(s.name)}"><span class="dot">${i+1}</span><span class="timeline__label">${esc(s.name)}</span></button></li>`).join('')}</ol></div>`;
$('goals').innerHTML = `<span class="eyebrow">배울 내용</span><ul class="list">${LESSON.goals.map(g => `<li data-at="${g.at}"><span class="check">${icon('check')}</span><span>${g.text}</span></li>`).join('')}</ul>` + (LESSON.sources?.length ? `<details class="src"><summary>출처</summary><ul>${LESSON.sources.map(s => `<li>${s}</li>`).join('')}</ul></details>` : '');
$('back').innerHTML = icon('left') + '뒤로';
$('hint').innerHTML = `${icon('keyboard')}<kbd>←</kbd><kbd>→</kbd> 단계 · <kbd>R</kbd> 다시 보기 · <kbd>Space</kbd> 일시정지`;
const CALL = { key:['insight','sparkles','핵심'], tip:['tip','bulb','알아두면 좋아요'], ifnot:['warn','warn','안 하면'], next:['next','right','다음 내용'] };
const MK = { '+':['add','+'], '~':['mod','~'], '-':['del','−'] };
const callout = (k, t) => t ? `<div class="callout callout--${CALL[k][0]}"><span class="callout__icon">${icon(CALL[k][1])}</span><div><div class="callout__title">${CALL[k][2]}</div><p>${t}</p></div></div>` : '';

function go(i, animate = true){
  MAP.leave(); VIEW.reset();
  const before = idx; idx = Math.max(0, Math.min(steps.length - 1, i));
  const st = steps[idx], s = states[idx], n = steps.length;
  $('count').textContent = `${idx+1} / ${n}단계`; $('tcount').textContent = `${n}단계 중 ${idx+1}단계`;
  $('chapter').className = `chapter chapter--${st.tag}`; $('chapter').textContent = st.tag;
  $('tfill').style.width = n > 1 ? `${idx / (n - 1) * 100}%` : '0';
  $('timeline').querySelectorAll('li').forEach((li, j) => { li.className = j < idx ? 'is-done' : j === idx ? 'is-current' : ''; const b = li.firstChild; j === idx ? b.setAttribute('aria-current', 'step') : b.removeAttribute('aria-current'); });
  $('hud').querySelectorAll('.chip').forEach(c => { const v = String(s.m[c.dataset.k] ?? '—'), b = c.lastChild; c.dataset.level = s.lv[c.dataset.k] || '';
    c.classList.remove('is-changed'); if (animate && b.textContent !== v) { void c.offsetWidth; c.classList.add('is-changed'); } b.textContent = v; });
  $('guide').innerHTML = `<h2 class="guide__title">${st.title}</h2><div class="guide__body">${st.body.map(p => `<p>${p}</p>`).join('')}</div>` +
    (st.recap ? `<ul class="recap">${st.recap.map(t => `<li class="is-on"><span class="check">${icon('check')}</span><span>${t}</span></li>`).join('')}</ul>` : '') +
    callout('key', st.key) + callout('tip', st.tip) + callout('ifnot', st.ifnot) +
    (st.changes ? `<div class="changes"><span class="eyebrow">달라진 점</span><ul>${st.changes.map(([k, t]) => `<li><span class="mk mk--${MK[k][0]}">${MK[k][1]}</span><span>${t}</span></li>`).join('')}</ul></div>` : '') + callout('next', st.next);
  GLOSS.mark($('guide'), true); $('guide').scrollTop = 0; $('guide').style.setProperty('--slide', idx >= before ? '10px' : '-10px');
  $('guide').classList.remove('is-in'); if (animate) { void $('guide').offsetWidth; $('guide').classList.add('is-in'); }
  $('goals').querySelectorAll('.list li').forEach(li => li.classList.toggle('is-on', idx + 1 >= +li.dataset.at));
  $('back').disabled = idx === 0;
  $('next').innerHTML = `<span>${idx < n - 1 ? '다음: ' + esc(steps[idx+1].name) : '처음부터 다시'}</span>${icon(idx < n - 1 ? 'right' : 'replay')}`;
  svg.setAttribute('aria-label', `${idx+1}단계 그림: ${st.title.replace(/<[^>]+>/g, '')}`);
  const sc = scene(s, idx), L = sc.ledger;
  $('ledger').innerHTML = L ? `<div class="ledger"><h3>${icon('timer')}${esc(L.title)}</h3><ul>${L.rows.map(([a, b]) => `<li><span>${esc(a)}</span><span>${esc(b)}</span></li>`).join('')}<li class="sum"><span>${esc(L.sum[0])}</span><span>${esc(L.sum[1])}</span></li></ul>${L.note ? `<p>${esc(L.note)}</p>` : ''}</div>` : '';
  apply(sc, animate);
  try { history.replaceState(null, '', '#step-' + (idx + 1)); } catch (e) {}
}
function replay(){ setPlay(true); LIVE.clear(); if (MAP.on) return MAP.replay(); for (const [, r] of live) { r.el.remove(); r.lab?.remove(); } live.clear(); const sc = scene(states[idx], idx); if (idx) { apply(scene(states[idx-1], idx-1), false); } apply(sc, true); }
function setPlay(p){ playing = p; svg.classList.toggle('is-paused', !p); const b = $('bPause'); b.setAttribute('aria-pressed', String(!p)); b.setAttribute('aria-label', p ? '일시정지' : '이어 보기'); b.innerHTML = icon(p ? 'pause' : 'play') + `<span>${p ? '일시정지' : '이어 보기'}</span>`; }
$('back').onclick = () => go(idx - 1);
$('next').onclick = () => go(idx < steps.length - 1 ? idx + 1 : 0);
$('timeline').onclick = e => { const b = e.target.closest('button'); if (b) go(+b.dataset.i); };
$('bReplay').onclick = replay; $('bPause').onclick = () => setPlay(!playing);
$('bFull').onclick = () => { $('bFull').setAttribute('aria-pressed', String($('stageBox').classList.toggle('is-full'))); };
$('bTheme').onclick = () => { const r = document.documentElement, t = r.dataset.theme, dark = t ? t === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches; r.dataset.theme = dark ? 'light' : 'dark'; };
addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey || e.altKey || e.target.closest?.('input,textarea,select')) return;
  if (e.key === 'ArrowRight' && !MAP.on && idx < steps.length - 1) go(idx + 1); else if (e.key === 'ArrowLeft' && !MAP.on && idx) go(idx - 1);
  else if (e.key === 'r' || e.key === 'R') replay();
  else if (e.key === 'Escape' && $('stageBox').classList.contains('is-full')) $('bFull').onclick();
  else if (e.key === ' ' && !e.target.closest?.('button,a,summary')) { e.preventDefault(); setPlay(!playing); }
});
const tight = () => { const w = $('timeline').querySelector('ol').clientWidth / steps.length; $('timeline').classList.toggle('is-tight', w < Math.max(...steps.map(s => Math.max(...s.name.split(' ').map(t => textW(t, 11.5))))) + 8); };
new ResizeObserver(() => { tight(); if (raw) { cam = null; apply(raw, false); } }).observe($('canvas'));
const hashStep = () => { const m = /^#step-(\d+)$/.exec(location.hash); return m ? +m[1] - 1 : null; };
addEventListener('hashchange', () => { const h = hashStep(); if (h !== null && h !== idx) go(h); });
/* ---- 용어 풀이: 카드에 나온 말에 * 를 붙이고 카드 아래에 "용어 : 뜻" 으로 적는다. 두 탭이 같이 쓴다 ---- */
const GLOSS = (() => {
  const T = GLOSS_TERMS, S = GLOSS_SHORT;   // 용어 뜻은 주제의 gloss-data.js 에 있다
  const isCode = k => /^\d/.test(k);
  function mark(root, codesOnly){
    root.querySelectorAll('.gloss').forEach(e => e.remove());
    const used = [], w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, { acceptNode: n => n.parentElement.closest('code,button,.eyebrow,.guide__title,sup,.mapparts,.gl,.mk') || n.parentElement.closest('li')?.querySelector('code:first-child') ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT });
    const nodes = []; while (w.nextNode()) nodes.push(w.currentNode);
    for (let n of nodes) for (const k in T) {
      if (used.includes(k) || codesOnly && !isCode(k)) continue;
      const m = (isCode(k) ? new RegExp(`(?<![\\d.,:])${k}(?![\\d,])`) : new RegExp(k)).exec(n.data); if (!m) continue;
      used.push(k); const rest = n.splitText(m.index + k.length), s = document.createElement('sup'); s.className = 'gl'; s.textContent = '*'; rest.before(s); nodes.push(rest);   // 나머지 글자도 이어서 살핀다
    }
    if (used.length) { const d = document.createElement('div'); d.className = 'gloss' + (codesOnly ? ' gloss--line' : ''); d.innerHTML = Object.keys(T).filter(k => used.includes(k)).map(k => `<p><span class="gl">*</span> <b>${k}</b> : ${codesOnly ? S[k] : T[k]}</p>`).join(''); const at = root.querySelector('.mapparts'); at ? at.before(d) : root.append(d); }
  }
  return { mark };
})();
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
tight(); go(hashStep() ?? 0, false); MAP.start();
