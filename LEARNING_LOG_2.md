## Day 2 - 2026-11-29

### 오늘 직접 구현한 것

- `SoftmaxWithLoss.backward()` : 예측 확률과 실제 정답을 이용하여 logits에 대한 기울기 계산
- `Affine.backward()` : 가중치, 편향, 입력값에 대한 기울기 계산
- `ReLU.backward()` : 순전파에서 저장한 mask를 이용하여 기울기 차단

### 오늘 확인한 shape와 수식

- 입력/출력 shape (배치 크기 4 기준):

| 계층 | 입력 shape | 반환 shape |
|---|---|---|
| SoftmaxWithLoss | 내부에 저장한 확률 (4, 10) | (4, 10) |
| Affine 2 | (4, 10) | (4, 128) |
| ReLU | (4, 128) | (4, 128) |
| Affine 1 | (4, 128) | (4, 784) |

- 확인한 계산:
    - dW = x.T @ dout
    - db = np.sum(dout, axis=0)
    - dx = dout @ W.T
    - dlogits = (예측 확률 - 정답 one-hot) / batch_size

- 반드시 성립해야 하는 조건:
    - dW는 W와 shape가 같아야 한다.
    - db는 b와 shape가 같아야 한다.
    - dx는 x와 shape가 같아야 한다.
    - 현재 계층의 dx는 이전 계층의 dout이 된다.
    - 역전파에서는 기울기만 계산하고 가중치와 편향을 직접 수정하지 않는다.

### 막힌 지점과 해결 과정

- 증상: 개별 단위 테스트는 통과했지만 Gradient Check에서 실패했다. (25 passed, 1 failed)
- 내가 세운 가설: 역전파에서 계산한 기울기 또는 순전파의 손실 계산에 문제가 있을 가능성을 확인했다.
- 시도 1: Gradient Check만 별도로 실행하여 파라미터별 상대 오차를 확인했다.
- 시도 2: 모든 파라미터에서 미세한 오차가 발생하는 것을 확인하고 SoftmaxWithLoss.forward의 손실 계산 부분을 확인했다.
- 해결 또는 다음 확인 항목: np.clip으로 확률의 하한을 설정한 이후 delta를 중복으로 더하고 있었다. 중복 덧셈을 제거하고 Gradient Check를 다시 실행하여 확인해야 한다.

### 참고 기록

| 출처(교재·동료·AI) | 무엇을 참고했는가 | 내 코드에서 검증한 방법 |
|---|---|---|
| 밑바닥부터 시작하는 딥러닝 1 - 4.2.5 | 정확도가 아닌 손실 함수를 학습 기준으로 사용하는 이유 | Cross Entropy 구현과 연결하여 이해 |
| 밑바닥부터 시작하는 딥러닝 1 - 4.4.2 | 가중치에 대한 기울기와 수치 미분의 원리 | Gradient Check 결과 확인 |
| AI | 역전파의 전체 흐름과 각 기울기의 의미 | 직접 작성한 Backward 코드와 수식 비교 |
| AI | Gradient Check 실패 원인 분석 및 수정 제안 | 상대 오차와 SoftmaxWithLoss.forward 코드 확인 |

### 코드 없이 답할 질문 3개

1. dW, db, dx의 shape는 각각 무엇과 같아야 하는가?
    - dW는 가중치 W, db는 편향 b, dx는 입력값 x와 shape가 같아야 한다. 각각의 원소에 대응하는 Loss의 기울기를 계산하기 때문이다.

2. ReLU backward에서 gradient가 0이 되는 위치는 어디인가?
    - Forward 당시 입력값이 0 이하였던 위치이다. 저장된 mask가 True인 위치의 기울기를 0으로 변경한다.

3. gradient check는 어떤 두 gradient를 비교하는가?
    - 가중치를 조금 변경하여 Loss의 변화량을 측정한 수치 미분 결과와 Backward에서 미분 수식을 이용하여 계산한 해석적 기울기를 비교한다.