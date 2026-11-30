# 학습 로그

## Day 1 - 2026-11-27

### 오늘 직접 구현한 것

- `Affine.forward()` : 입력과 가중치의 행렬 곱셈 및 편향 덧셈, 입력값 저장
- `Affine.backward()` : dW, db, dx 계산
- `ReLU.forward()` : Boolean mask 생성 및 0 이하의 입력값 차단
- `ReLU.backward()` : 저장된 mask를 활용한 gradient 차단
- `SoftmaxWithLoss.forward()` : logits를 확률로 변환하고 Cross Entropy 평균 손실 계산
- `SoftmaxWithLoss.backward()` : 예측 확률과 정답을 이용한 gradient 계산

### 오늘 확인한 shape와 수식

- **입력/출력 shape (배치 크기 4 기준):**
  - 입력 x: (4, 784)
  - 첫 번째 가중치 W1: (784, 128)
  - 첫 번째 편향 b1: (128,)
  - Affine 1 출력: (4, 128)
  - ReLU 출력: (4, 128)
  - 두 번째 가중치 W2: (128, 10)
  - 두 번째 편향 b2: (10,)
  - logits: (4, 10)
  - y_prob: (4, 10)
  - y_true: (4,)
  - Loss: 스칼라

- **손으로 확인한 계산:**
  - Affine forward: `y = x @ W + b`
  - Affine backward: `dW = x.T @ dout`, `db = sum(dout, axis=0)`, `dx = dout @ W.T`
  - 스칼라 수식 y = 5w + 3에서 w에 대해 미분하면 5가 남는다. dout이 2라면 dW는 10이다.
  - 편향은 모든 배치의 이미지가 공유하므로 각 이미지에서 발생한 기울기를 합산해야 한다.
  - ReLU는 forward 당시 입력값이 0 이하였던 위치의 gradient를 차단한다.
  - Softmax는 logits를 각 행의 합이 1인 확률로 변환한다.
  - 모든 logits가 같다면 정답의 확률은 1/10이므로 Loss는 -ln(0.1) = ln(10)이 된다.

- **반드시 성립해야 하는 조건:**
  - dW와 W, db와 b, dx와 x의 shape가 각각 동일해야 한다.
  - ReLU의 입력과 출력 shape가 동일해야 한다.
  - Softmax로 변환한 각 행의 확률 합은 1이어야 한다.
  - Loss는 배치의 평균 손실을 나타내는 스칼라여야 한다.
  - SoftmaxWithLoss의 backward에서 계산한 gradient의 전체 합은 0에 가까워야 한다.

### 막힌 지점과 해결 과정

**1. Affine의 역전파 수식과 행렬 연산**

- 증상: dW, db, dx를 각각 어떻게 계산해야 하는지 이해하기 어려웠다.
- 내가 세운 가설: dout에 가중치 또는 입력값을 곱하면 기울기를 구할 수 있다고 생각했다.
- 시도 1: 원소별 곱셈을 사용하여 gradient를 계산하려고 했다.
- 시도 2: 연쇄법칙을 이용해 각 변수에 대해 미분하고, 전치행렬과 행렬 곱셈을 적용했다.
- 해결: 스칼라에서의 미분 결과를 행렬 연산으로 확장하는 방법을 이해했다. 또한 계산하지 않은 self.dx를 반환하여 발생한 AttributeError를 수정했다.
- 검증: Affine 테스트 8개 모두 통과.

**2. ReLU의 mask와 Boolean Indexing**

- 증상: np.maximum()을 사용하여 mask를 만들었으나 배열 인덱싱이 정상적으로 동작하지 않았다.
- 내가 세운 가설: ReLU의 계산 결과를 저장하면 backward에서도 사용할 수 있다고 생각했다.
- 시도 1: np.maximum()으로 배열을 생성하고 해당 배열을 인덱스로 사용했다.
- 시도 2: 비교 연산을 이용해 Boolean 배열을 생성하고, 복사한 배열에 Boolean Indexing을 적용했다.
- 해결: mask는 계산 결과를 저장하는 것이 아니라 차단할 위치를 기억하는 배열임을 이해했다. 역전파는 원래 입력값을 복원하는 것이 아니라 기울기를 전달하는 과정이라는 점도 알게 되었다.
- 검증: ReLU 테스트 5개 모두 통과.

**3. Softmax와 Cross Entropy 계산**

- 증상: 배열의 행별 연산, 정답 클래스 확률 추출, log(0) 처리 방법을 이해하기 어려웠다.
- 내가 세운 가설: logits 전체의 최댓값과 합을 구하면 Softmax를 계산할 수 있다고 생각했다.
- 시도 1: np.max(), np.sum()을 사용하여 전체 배열을 대상으로 계산했다.
- 시도 2: axis=1과 keepdims=True를 적용하여 이미지마다 독립적으로 확률을 계산하도록 수정했다.
- 시도 3: 배열 인덱싱을 이용하여 정답 클래스의 확률만 추출하고, np.clip()으로 확률의 하한을 설정했다.
- 해결: logits, 예측 확률, 실제 정답 레이블의 차이를 이해하고 Cross Entropy 평균 손실을 계산했다. 또한 정답 확률을 추출하기 전에 변수를 사용하여 발생한 UnboundLocalError를 해결했다.
- 검증: SoftmaxWithLoss.forward 테스트 6개 모두 통과.
- 다음 확인 항목: SoftmaxWithLoss.backward 테스트 및 Gradient Check 실행. Forward에서 clip 적용 후 delta를 중복으로 더하지 않는지도 최종 확인해야 한다.

### 참고 기록

| 출처(교재·동료·AI) | 무엇을 참고했는가 | 내 코드에서 검증한 방법 |
|---|---|---|
| 밑바닥부터 시작하는 딥러닝 1 | 퍼셉트론, 가중치와 편향, 활성화 함수, 신경망의 순전파, 손실 함수 | Affine 및 ReLU 구현 |
| 강의 | 연쇄법칙, 역전파, dout의 의미와 전달 과정 | Affine.backward 테스트 |
| AI(ChatGPT) | 역전파 수식 및 shape 설명, 전치행렬, Broadcasting, axis, keepdims, Boolean Indexing, np.clip 사용법, 오류 메시지 해석 및 일부 코드 수정 제안 | 직접 코드 작성 및 단위 테스트 실행 |
| 과제 제공 코드 및 주석 | 각 함수의 구현 조건, 입력과 출력 shape, SoftmaxWithLoss 계산 순서 | pytest를 이용한 함수별 검증 |

### 오늘의 학습 소감

처음에는 가중치, 편향, 순전파, 역전파의 개념이 서로 연결되지 않아 구현하기 어려웠다. 특히 스칼라에서 이해한 미분 수식을 실제 행렬 연산으로 표현하는 과정과 NumPy 문법에서 많이 막혔다.

작은 배열을 직접 계산하고 shape의 변화를 확인하면서 각 계층이 어떤 역할을 하는지 이해할 수 있었다. 아직 SoftmaxWithLoss의 역전파 수식을 완전히 이해하지는 못했으므로, 추가로 복습하고 Gradient Check를 통해 검증할 예정이다.