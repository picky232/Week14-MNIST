# 학습 로그

## Day 2 - 2026-11-28

### 오늘 직접 구현한 것

- `SoftmaxWithLoss.backward` (`src/losses.py`):
  1. `self.y_prob.copy()`로 확률을 복사 (copy 없이 쓰면 forward에서 저장한 `self.y_prob` 원본이 같이 바뀜)
  2. `correct[np.arange(len(self.y_prob)), self.y_true] -= 1`로 정답 칸에서만 1을 뺌 → `p - y(원-핫)`
  3. batch size로 나눔 (forward에서 loss를 batch 평균으로 구했으니까 gradient도 사진 수로 나눠서 나눠 가짐)
- `ReLU.backward` (`src/activations.py`): `dout * ~self.mask`. forward의 mask는 0 이하인 칸이 True라서 `~`로 뒤집어 양수였던 칸만 gradient를 통과시킴. forward에서 0으로 막힌 칸은 loss에 영향을 주지 않았으니 gradient도 0
- `Affine.backward` (`src/layers.py`):
  - `self.dW = self.x.T @ dout`: forward에서 저장해 둔 입력 x가 여기서 필요함
  - `self.db = np.sum(dout, axis=0)`: b는 batch의 모든 행에 똑같이 더해졌으므로 batch 방향(0번 축)으로 합침
  - `self.dx = dout @ self.W.T`: 앞 층에 넘길 gradient (앞 층의 dout이 됨)
- `REPORT.md`: 실제 실행한 batch shape 기록 (B=128, H=128)
- 결과: `pytest tests -q -k backward` 14개 통과, `pytest tests/test_gradient_check.py` 2개 통과
  - 전체는 26 passed / 10 failed. 실패 10개는 SGD·train(Day 3 범위, 아직 미구현)

### 오늘 확인한 shape와 수식

- backward shape (B=128, H=128):
  - dlogits `(128, 10)`
  - Affine 2 backward: dW2 = h.T `(128, 128)` @ dlogits `(128, 10)` → `(128, 10)`, db2 `(10,)`, dx = dlogits @ W2.T → `(128, 128)`
  - ReLU backward: shape 그대로 `(128, 128)`
  - Affine 1 backward: dW1 = x.T `(784, 128)` @ dout `(128, 128)` → `(784, 128)`, db1 `(128,)`, dx `(128, 784)`
  - 규칙: dW는 W와, db는 b와, dx는 x와 shape가 같다
- 손으로 확인한 계산 (Day 1 숫자 이어서, B=1):
  - p = [0.425, 0.384, 0.191], 정답 0번 → dlogits = [0.425 - 1, 0.384, 0.191] = [-0.575, 0.384, 0.191]
  - 정답 칸만 음수 → update(W -= lr × dW) 때 정답 칸 점수는 올라가고 나머지는 내려감
  - ReLU: z = [-0.7, 1.0] → mask = [True, False] → dout = [a, b]가 들어오면 [0, b]만 통과
- 반드시 성립해야 하는 조건:
  - dlogits 각 행의 합은 0 (p의 합 1에서 1을 뺐으므로) → 전체 합도 0에 가까움
  - gradient check: 수치 미분 값과 backward 값이 거의 같아야 함 → 2개 통과

### 오늘 공부한 개념

- chain rule: 각 층은 "받은 dout × 내 국소 미분"만 계산해서 앞으로 넘긴다. 내 dx가 앞 층의 dout
- `axis=0`: 0번 축(batch 방향)을 없애며 합친다는 뜻. `(B, 10)` → `(10,)`
- `.copy()`: numpy 배열은 `a = b` 하면 같은 메모리를 가리킴. 복사 없이 수정하면 원본이 바뀐다
- `~`: 불리언 배열을 뒤집음 (True ↔ False)

### 막힌 지점과 해결 과정

- 증상: (직접 채우기)
- 내가 세운 가설: (직접 채우기)
- 시도: (직접 채우기)
- 해결 또는 다음 확인 항목: (직접 채우기)
- 남은 할 일: `ReLU.backward`, `Affine.backward`에 디버그용 `print`가 남아 있음

### 참고 기록

| 출처(교재·동료·AI) | 무엇을 참고했는가 | 내 코드에서 검증한 방법 |
| --- | --- | --- |
| (직접 채우기) | | `pytest tests -q -k backward` 14개, gradient check 2개 통과 |

### 코드 없이 답할 질문 3개

1. softmax + cross entropy의 gradient가 `p - y`가 되고, 각 행의 합이 0인 이유는?
2. `db`는 batch 방향으로 합치는데 `dx`는 합치지 않는 이유는?
3. ReLU backward에서 forward의 mask를 그대로 재사용할 수 있는 이유는?
