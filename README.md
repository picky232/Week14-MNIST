# NumPy로 구현한 손글씨 숫자 인식

**10팀 · 문소희, 신지호, 김건호**

28×28 손글씨 이미지를 입력받아 0~9를 예측하는 2층 신경망을 구현했습니다.


## 팀 소개와 협업 방식

저희는 NumPy의 행렬 연산으로 순전파, 역전파, 파라미터 갱신을 직접 연결했습니다. 
각자 Day별 핵심 함수를 구현하고, **10시 코어타임에 모여 어려운 개념을 설명하고 각자 구현한 코드를 확인**하는 방식으로 진행했습니다.


## 구현·검증 요약

NumPy로 순전파·역전파·SGD 학습 루프를 구현했고, 전체 테스트 **36개 통과**를 확인했습니다.

## 팀원별 트러블슈팅

### 김건호 · 입력의 shape부터 확인하기

- **막힌 점** — 입력이 행 벡터인지 열 벡터인지 알 수 없어 행렬곱을 어떻게 맞출지 혼란스러웠습니다.
- **확인·해결** — 테스트를 실행하면서 `.shape`를 출력해 입력이 `(N, D)`임을 확인했습니다. `x (N, D) @ W (D, M)`이므로 출력은 `(N, M)`이 됩니다.
- **배운 점** — 입력의 배치 축과 특성 축을 먼저 확인하면 연산 방향을 정할 수 있습니다. 

### 신지호 · 계산 순서는 맞는데 loss가 달랐던 이유

- **증상** — loss의 기대값은 `0.408`인데 `4.22`가 나왔고, 테스트 4개가 실패했습니다.
- **원인·해결** — `np.clip()`의 반환값을 저장하지 않았고, 추출한 정답 확률을 전체 확률 배열로 덮어쓰고 있었습니다. 정답 확률 추출 → clip → log → 합산 → 배치 크기로 나누기의 결과를 단계마다 저장했습니다.
### 문소희 · 기울기를 실제 파라미터 갱신으로 연결하기

- **막힌 점** — 학습 루프에서 `model.params += model.grads`로 파라미터를 갱신하려고 했습니다.
- **원인·해결** — 두 값은 딕셔너리였습니다. `optimizer.update(model.params, model.grads)`를 호출하고, SGD에서 각 배열을 `params[key] -= lr * grads[key]`로 제자리 갱신하도록 연결했습니다.

## SGD·Adam 비교

### 두 파라미터의 업데이트 경로

함수 `f(x, y) = x²/20 + y²`에서 같은 출발점 `(-7, 2)`부터 30회 갱신했습니다. 책의 예제 설정인 **SGD 학습률 0.95, Adam 학습률 0.3**을 사용했습니다.

![두 파라미터 함수에서 SGD와 Adam이 최솟값으로 이동하는 경로](assets/sgd-adam-paths.png)

타원은 함수 값이 같은 위치를 연결한 등고선입니다. 빨간 점은 갱신한 파라미터의 위치이고, 별은 최솟값 `(0, 0)`입니다. 이 설정에서 SGD는 `y_next = -0.9 × y`가 되어 위아래로 방향을 바꾸며 움직입니다. [책의 공식 예제](https://github.com/oreilly-japan/deep-learning-from-scratch/blob/master/ch06/optimizer_compare_naive.py)

### MNIST의 loss 감소와 흔들림

기존 `train()`과 optimizer 구현을 재사용했습니다. 모델 초기값과 미니배치 순서를 `seed=0`으로 맞추고, 두 방식 모두 은닉층 128개·배치 크기 128·10 epochs로 학습했습니다.

| 비교 항목 | SGD, 학습률 0.1 | Adam, 학습률 0.001 |
| --- | --- | --- |
| 첫 → 마지막 epoch 평균 loss | 0.4561 → 0.0903 | **0.3510 → 0.0294** |
| 테스트 정확도 | 97.05% | **97.87%** |
| 후반부 고정 이미지 loss 변화량의 표준편차 | **0.002838** | 0.004204 |

![SGD와 Adam의 epoch별 loss 및 고정 이미지 loss 변화량 비교](assets/sgd-adam-mnist.png)

왼쪽은 epoch별 평균 loss입니다. 오른쪽은 같은 학습 이미지 1,024장의 loss를 20회 업데이트마다 측정한 뒤, 후반 5개 epoch의 연속 측정값 차이를 그린 것입니다.

**이번 학습률 조합에서는 Adam이 loss를 더 빨리 줄였고, 후반부 고정 이미지의 loss 변화 폭도 더 컸습니다.** 표는 seed 0 한 쌍에서 관찰한 값입니다. 

## 배운 점

입력 shape, NumPy 함수의 반환값, 파라미터의 참조 관계를 작은 입력으로 확인하며 문제를 해결했습니다. 학습을 연결한 뒤에는 같은 조건에서 optimizer를 바꿔 loss 감소와 변화 폭을 함께 관찰했습니다.

---

<details>
<summary>구현·검증 상세</summary>

## 학습 흐름

```text
784개 픽셀 → Affine(128) → ReLU → Affine(10) → Loss

Forward → Loss → Backward → Update
```

Affine·ReLU·SoftmaxWithLoss의 순전파와 역전파, SGD 갱신, `train()`의 네 단계 연결을 구현했습니다. 모델 구성과 Adam은 제공 코드를 활용했습니다.

## 검증과 학습 결과

| 검증 | 결과 |
| --- | --- |
| 전체 테스트 | **36개 통과** |
| 인공 데이터 학습 | loss **1.650 → 0.007**, 모든 파라미터 배열의 값이 바뀜 |
| MNIST baseline | loss **0.4561 → 0.0903**, 테스트 정확도 **97.05%** |

MNIST baseline은 은닉층 128개, SGD 학습률 0.1, 10 epochs, 배치 크기 128로 실행했습니다. [상세 보고서](REPORT.md)

</details>

<details>
<summary>과제 원본 안내와 실행 방법</summary>

딥러닝 프레임워크 없이 NumPy로 2층 신경망의 핵심 계산을 직접 구현하는 교육용 과제입니다.

목표는 MNIST 정확도 경쟁이 아닙니다. 다음 흐름을 코드, 수식, 배열 shape으로 설명하고 핵심 forward/backward 계산을 직접 작성하는 것이 목표입니다.

```text
입력 -> Affine -> ReLU -> Affine -> logits -> Softmax + Cross Entropy
     <-   dx   <-  dx  <-   dx   <- gradient

Forward -> Loss -> Backward -> Update
```

세부 과제 안내는 함께 배포된 과제 문서 「과제 - 신경망을 이용한 손글씨 숫자 인식」을 먼저 읽으세요.

## 빠른 시작

```bash
conda create -n mnist-nn python=3.12 -y
conda activate mnist-nn
pip install -r requirements.txt
python download_mnist.py

pytest tests/ -v
python tools/selfcheck.py --day 1
```

처음 전체 테스트가 실패하는 것은 정상입니다. 현재 Day의 TODO를 직접 구현하고 해당 테스트부터 통과시키세요.

모든 명령은 프로젝트 루트(`README.md`가 있는 폴더)에서 실행합니다.

### Mac

1. [Miniconda](https://docs.conda.io/en/latest/miniconda.html)를 설치합니다. Apple Silicon은 `arm64`, Intel Mac은 `x86_64` 설치 파일을 선택합니다.
2. 터미널을 새로 열고 위 "빠른 시작" 명령을 순서대로 실행합니다.

### Windows

1. [Miniconda](https://docs.conda.io/en/latest/miniconda.html) Windows 설치 파일을 설치합니다.
2. 시작 메뉴에서 **Anaconda Prompt (miniconda3)** 를 열고 프로젝트 폴더로 이동합니다.
   ```bat
   cd C:\path\to\mnist-lab
   ```
3. 위 "빠른 시작" 명령을 순서대로 실행합니다. PowerShell에서 `conda activate`가 동작하지 않으면 `conda init powershell` 실행 후 터미널을 다시 엽니다.

### Colab

`mnist_lab.ipynb`를 Colab에서 열고 맨 위 환경설정 셀을 실행하면 저장소 URL과 GitHub token을 묻습니다. 저장소 URL은 `https://github.com/USERNAME/mnist-lab`처럼 입력하고, 공개 저장소라면 token 입력란에서 Enter를 누릅니다.

### 데이터

`python download_mnist.py`가 MNIST를 `data/mnist.npz`에 저장합니다. 노트북이나 `load_mnist()`를 처음 실행할 때도 파일이 없으면 자동으로 내려받습니다. `data/mnist.npz`는 `.gitignore`에 포함되어 있으므로 commit하지 않습니다.

## 직접 구현하는 범위

| Day | 파일 | 구현 대상 |
| ---: | --- | --- |
| 1 | `src/layers.py` | `Affine.forward` |
| 1 | `src/activations.py` | `ReLU.forward` |
| 1 | `src/losses.py` | `SoftmaxWithLoss.forward` |
| 2 | `src/losses.py` | `SoftmaxWithLoss.backward` |
| 2 | `src/activations.py` | `ReLU.backward` |
| 2 | `src/layers.py` | `Affine.backward` |
| 3 | `src/optimizers.py` | `SGD.update` |
| 3 | `src/training.py` | `train()`의 Forward, Loss, Backward, Update 연결 |

`TwoLayerNet`, 데이터 처리, 미니배치, Adam, BatchNorm, Dropout, gradient check, 평가와 그래프 코드는 제공됩니다. 제공 코드를 다시 작성할 필요는 없지만 핵심 함수가 어디서 호출되는지는 읽어야 합니다.

## 3일 진행

| Day | 주제 | 주요 검증 |
| ---: | --- | --- |
| 1 | Forward, logits, loss | 작은 배열 값, shape, 초기 loss |
| 2 | Backward와 chain rule | backward 실제 값, gradient check |
| 3 | SGD와 end-to-end 학습 | Synthetic Smoke, 전체 테스트, MNIST baseline 1회 |

- 정확도 임계값과 learning-rate·optimizer·hidden-size 비교는 필수가 아닙니다.
- 테스트를 빨리 통과했다면 추가 실험보다 수식, shape, 중간값, gradient 흐름을 먼저 설명하세요.
- 실제 MNIST에서는 고정 baseline을 한 번 실행해 loss 감소와 관찰 정확도만 기록합니다.

## AI 활용

AI는 수식과 shape 설명, NumPy API 확인, 자신이 작성한 코드의 오류 메시지 해석에 사용할 수 있습니다. TODO 함수 전체 구현이나 테스트 정답 코드를 생성해 붙여 넣는 용도로 사용하지 않습니다. 받은 설명은 작은 배열, 단위 테스트, gradient check 중 하나로 직접 검증하고 `LEARNING_LOG.md`와 `REPORT.md`에 기록합니다.

## 완료 기준

```bash
python tools/selfcheck.py --all
```

다음을 모두 완료하면 과제를 마친 것입니다.

- 전체 테스트와 gradient check 통과
- Synthetic Smoke에서 loss 감소와 parameter 변화 확인
- MNIST baseline 1회 실행과 loss 변화 기록
- `REPORT.md`와 AI·참고 기록 작성
- 핵심 계산을 코드 없이 수식과 shape으로 설명

높은 정확도나 여러 설정 실험은 완료 기준이 아닙니다.

</details>
