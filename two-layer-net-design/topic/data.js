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
