# REPORT - NumPy 신경망으로 손글씨 숫자 인식

코드를 길게 복사하지 말고, 구현할 때 판단한 내용과 검증 근거를 작성하세요.

## 0. 팀 정보

| 반 | 팀명 | 팀원 | 구현·리뷰 방식 |
| --- | --- | --- | --- |
| 301 | 10조 | 신지호, 문소희, 김건호 | 손으로 치고 눈으로 보기 |

## 1. 전체 학습 흐름

실제 실행한 batch의 shape를 채우세요.

```text
x_batch                       (B, 784)
-> Affine 1                   (B, H)
-> ReLU                       (B, H)
-> Affine 2 / logits          (B, 10)
-> SoftmaxWithLoss            scalar

loss
-> dlogits                    (B, 10)
-> Affine 2 backward          dW2 / db2 / dx
-> ReLU backward              (B, H)
-> Affine 1 backward          dW1 / db1 / dx
-> optimizer update           w -= lr * dl/dw

```

`Forward -> Loss -> Backward -> Update`가 이 순서여야 하는 이유를 설명하세요.

## 2. 핵심 구현

### 2.1 Affine

- `x @ W + b`에서 각 배열의 shape:
x.shape (N, D) w.shape (D, M) b.shape (M,) N = 배치크기 M= 출력차원 D = 입력 차원

- `dW = x.T @ dout`이 되는 이유:
y = wx + b y를 w에 대해 미분 -> dy/dw = x
dl/dw = dl/dy(=dout) * dy/dw(=x) 근데 행렬곱 맞춰주기 위해서 X_(n,d) = X^T_(d,n)

- `db`를 batch 방향으로 합산하는 이유:
같은 편향을 batch 의 모든 샘플이 공유하기 때문에
출력 시 모든 output이 편향을 공유한다 -> (D,M) (M,)

- forward 입력을 저장해야 하는 이유:
backward에서 dw를 계산하기 위해서 x가 필요하기 때문에 

### 2.2 ReLU

- forward에서 저장한 mask: 
x가 0보다 작은 수

- backward에서 gradient가 0이 되는 위치와 이유:
relu 입력층 중 0보다 작은 곳 
relu 함수가 0일때는 값이 상수 0으로 박혀있고 이거의 변화량은 0이니까

### 2.3 SoftmaxWithLoss

- logits와 확률의 차이:
확률은 0과 1사이의 값으로 나와야 함 그래야 1 이면 무조건 나오는거 0이면 무조건 안나오는거
근데 logits 는 1 이상의 값이나 0이하의 값으로 나오는 그저 마지막에 10개로 맞춘 출력값임

- max-shift를 적용한 이유:
튀는 값을 없애서 softmax 계산 시 값이 그거 외에 무시되지 않게 하기 위해서

- 모든 logits가 같을 때 loss가 `ln(10)`인 이유:
0~9까지 모든 logit가 같음 확률도 같아야 함 10개가 확률을 나눠가져야 하니까 p_i = 1/10
loss 계산은 cross-entropy니까 정답 확률의 -log

- gradient가 `(확률 - 정답 one-hot) / batch_size`가 되는 의미:
예측 - 정답(0,1)로 보고 기울기 계산했기 때문에 정답 아닌거는 + 정답은 - 기울기
loss 가 배치 평균이라 미분에서도 똑같이 배치 크기로 나눠줘야함

### 2.4 SGD와 학습 루프

- gradient 반대 방향으로 이동하는 이유:
dl/dw 는 그 지점의 접선의 기울기이다.
따라서 기울기 > 0일때 w를 키우면 L이 커지고 <0 일떼 w를 줄이면 L 이 작아진다

- 파라미터를 제자리에서 갱신해야 하는 이유:
1. 레이어와 PARAMS dict 가 같은 배열 객체를 공휴하기 때문에 레이어를 같이 갱신 할 수 있도록 
2. 불필요한 추가 메모리를 막기 위해서

- 한 미니배치에서 실행한 네 단계:
forward -> loss -> backward -> update

## 3. 검증 결과

| 검증 | 실행 조건 | 결과 | 무엇을 확인했는가 |
| --- | --- | --- | --- |
| 작은 배열 단위 테스트 | 각 함수 |  | 값과 shape |
| 초기 loss | `ln(10)`과 비교 |  | 출력층 forward |
| gradient check | 최대 상대 오차 |  | backward 수학적 일치 |
| 학습 Smoke | 인공 데이터 |  ->  | 네 단계 연결과 parameter 변화 |
| 전체 테스트 | `pytest tests/ -v` |  | 전체 불변조건 |

인공 데이터 정확도 검사는 학습 연결을 확인하는 테스트일 뿐 MNIST 성능 목표가 아닙니다.

## 4. MNIST 실행 관찰

| 항목 | 값 |
| --- | --- |
| hidden size |  |
| optimizer / learning rate |  |
| epochs / batch size |  |
| 파라미터 수 |  |
| 첫 epoch loss |  |
| 마지막 epoch loss |  |
| 관찰한 정확도 |  |
| 실행 시간 |  |

정확도는 실행 상태를 관찰하기 위한 값이며 제출 통과 기준이 아닙니다. 학습 전후 예측이 어떻게 달라졌는지 한두 문장으로 적으세요.

## 5. 오류와 해결 과정

| 증상 | 처음 세운 가설 | 확인한 최소 입력 | 실제 원인 | 수정 후 검증 |
| --- | --- | --- | --- | --- |
|  |  |  |  |  |
|  |  |  |  |  |

## 6. 참고와 AI 사용 기록

| 출처 | 질문·참고 내용 | 내가 먼저 시도한 것 | 직접 검증한 방법 |
| --- | --- | --- | --- |
| 교재 / 동료 / AI |  |  |  |

## 7. 회고

- 이제 코드와 shape으로 설명할 수 있는 개념:
- 아직 설명하기 어려운 개념:
- 다시 구현한다면 먼저 확인할 것:
