# 학습 로그

매일 종료 전에 짧게 기록합니다. 동료 코드나 AI의 구현 제안을 보기 전에는 내가 시도한 내용을 먼저 남기세요.

## Day 1 - 2026-11-27

### 오늘 직접 구현한 것

- `Affine.forward` (`src/layers.py`): 입력 `x`를 `self.x`에 저장하고 `x @ self.W + self.b`를 반환. backward에서 입력 x가 다시 필요해서 저장한다.
- `ReLU.forward` (`src/activations.py`): `self.mask = (x <= 0)`으로 음수·0 칸을 True로 잡아 두고, x를 복사한 뒤 mask 칸만 0으로 바꿈. for문 없이 불리언 배열로 한 번에 바꾼다.
- `SoftmaxWithLoss.forward` (`src/losses.py`):
  1. 행마다 최댓값을 뺌 (`np.max(logits, axis=1, keepdims=True)`)
  2. `np.exp` → 행 방향 합으로 나눠 확률 p를 만듦
  3. `self.y_prob`, `self.y_true`에 저장
  4. `y_prob[np.arange(len(logits)), y_true]`로 정답 칸 확률만 뽑음 → `np.clip(…, 1e-7, 1.0)` → `-np.log` → 합 → batch_size로 나눔
- 결과: Day 1 Forward 테스트 13개 통과. `jiho` 브랜치에 커밋(`ff57f10`)

### 오늘 확인한 shape와 수식

- 입력/출력 shape:
  - x `(B, 784)` @ W1 `(784, 128)` + b1 `(128,)` → `(B, 128)` (b는 broadcasting으로 모든 행에 더해짐)
  - ReLU는 shape를 바꾸지 않음 → `(B, 128)`
  - `(B, 128)` @ W2 `(128, 10)` + b2 `(10,)` → logits `(B, 10)`
  - y_true `(B,)`, loss는 스칼라 1개
- 손으로 확인한 계산 (같은 숫자 예시):
  - x = [1, 2, 3] → z = [-0.7, 1.0] → ReLU → h = [0, 1.0] → logits = [0.5, 0.4, -0.3]
  - softmax → p = [0.425, 0.384, 0.191]
  - 정답이 0번이면 loss = -ln(0.425) = 0.856, 정답이 2번이면 -ln(0.191) = 1.655
  - 정답 칸 확률이 작을수록 loss가 커진다
- 반드시 성립해야 하는 조건:
  - softmax 결과는 각 행의 합이 1
  - 최댓값을 빼도 softmax 결과는 같다 (분자·분모에 같은 C를 곱한 것이라 약분됨)
  - 모든 logits가 0이면 확률이 모두 1/10 → loss = ln(10) = 2.3026
  - loss ≥ 0 (0 < p ≤ 1이면 ln p ≤ 0)

### 오늘 공부한 개념

- 퍼셉트론: 입력 × w를 다 더하고 b를 더한 뒤 0보다 크면 1. w, b를 골라 NAND를 만들 수 있음. 게이트를 조합하면 가산기(반가산기 S = XOR, C = AND)
- 활성화 함수
  - sigmoid σ(z) = 1 / (1 + e^-z): 기울기 최대가 0.25라 층이 깊으면 gradient가 사라짐
  - ReLU: 양수 구간 기울기가 1이라 깊은 신경망 은닉층에 씀. 계단 함수가 아님
- exp·log: e ≈ 2.718, `np.log`는 밑이 e인 ln (`np.log10`이 밑 10). 0 < x < 1이면 ln x < 0
- 신경망 구조: 784 → Affine → 128 → ReLU → Affine → 10 → softmax. argmax는 확률이 가장 큰 칸 번호(예측 답)
- 값 이름: z = 가중합(활성화 전), h = 활성화 값, logits = 마지막 Affine 출력, p = softmax 확률
- loss(cross entropy): 정답 칸의 확률로 -ln p를 구해 batch 평균. argmax로 고른 칸이 아니라 정답 칸을 씀. argmax는 정확도 계산(`evaluate`)에서만 씀
- forward / backward / update
  - forward(순전파): loss까지 계산
  - backward(역전파): 각 층의 gradient(dW, db, dx)만 계산
  - update(SGD): 그 뒤에 W -= lr × dW로 가중치를 바꿈
- dout: 다음 층에서 넘어온 "내 출력에 대한 gradient". 내 dx가 앞 층의 dout이 된다
- 내적 vs 외적: 내적은 곱해서 더해 숫자 1개, 외적은 모든 짝을 곱해 행렬. dW = xᵀ @ dout(외적을 batch만큼 더한 것)
- 전치(ᵀ): 행과 열을 바꾸는 것. (3, 2) → (2, 3)

### 막힌 지점과 해결 과정

- 증상: loss가 기대값 0.408이 아니라 4.22로 나오고 테스트 4개 실패
- 내가 세운 가설: 정답 칸 확률을 뽑고 clip, log까지 순서대로 했으니 맞다고 생각함
- 시도 1: `y.T *`를 곱해서 통과됨 → 확인해 보니 softmax 각 행의 합이 1이라 우연히 같은 값이 나온 것이었음 → 제거
- 시도 2: 다시 고쳤는데 `np.clip` 결과를 변수에 담지 않았고, `dap`를 `self.y_prob`로 덮어써서 값이 틀어짐
- 해결 또는 다음 확인 항목: 뽑기 → clip → -log → 합 → 나누기를 한 줄씩 `dap`에 다시 담아서 해결. 13개 통과

그 밖에 막힌 것:

- `Affine.forward`에서 `self.x = z`로 출력을 저장함 → backward는 입력이 필요하므로 `self.x = x`. `raise` 줄은 주석 처리
- 수정이 반영 안 됨 → 파일 저장(Cmd+S)을 안 했던 것
- VS Code에서 numpy를 못 찾음 → 인터프리터를 `mnist-nn` 가상환경으로 선택
- softmax에서 axis 없이 max·sum → 배치 전체에서 1개만 나옴 → `axis=1, keepdims=True` (exp는 칸마다 계산이라 axis 불필요)
- `self.y_true = np.max(y)`로 저장 → 정답 레이블 인자 `y_true`를 그대로 저장

### 참고 기록

| 출처(교재·동료·AI) | 무엇을 참고했는가 | 내 코드에서 검증한 방법 |
| --- | --- | --- |
| 교재 『밑바닥부터 시작하는 딥러닝』 | 교차 엔트로피 식(-를 Σ 앞에 붙임), softmax 오버플로 대책(C를 분자·분모에 곱함) | -를 log 뒤에 붙여도 결과가 같은지 pytest로 확인 |
| 팀원 노션 '14주차- Mnist_From_Scratch-JUNGLE' | 개념 설명 순서와 같은 숫자 예시 | 손 계산(x=[1,2,3] 예시) |
| AI (Claude) | axis·keepdims, `np.clip`, `np.arange` 인덱싱 사용법, 내 코드 리뷰(y.T 우연 통과, clip 미저장) | `pytest tests -k forward` 13개 통과 |

### 코드 없이 답할 질문 3개

1. softmax에서 각 행의 최댓값을 빼도 확률이 그대로인 이유는?
2. loss를 구할 때 argmax로 고른 칸이 아니라 정답 칸의 확률을 쓰는 이유는?
3. Affine forward에서 출력이 아니라 입력 x를 저장하는 이유는?
