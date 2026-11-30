# -*- coding: utf-8 -*-
"""
Created on Mon Nov 30 10:08:42 2026

@author: kunho
"""

import sys; sys.path.insert(0, "src")
from data import load_mnist
from network import TwoLayerNet
from losses import SoftmaxWithLoss
from optimizers import SGD
from training import train, evaluate, plot_loss_history

import matplotlib.pyplot as plt

(x_train, y_train), (x_test, y_test) = load_mnist()

EPOCHS = 40
configs = {
    "Baseline":       dict(),
    "BN":             dict(use_batchnorm=True),
    "Dropout":        dict(use_dropout=True),
    "BN + Dropout":   dict(use_batchnorm=True, use_dropout=True),
}

results = {}
for name, cfg in configs.items():
    print(f"\n=== {name} ===")
    model = TwoLayerNet(hidden_size=128, seed=0, **cfg)
    criterion = SoftmaxWithLoss()
    optimizer = SGD(lr=0.1)                  # 모델마다 새로, 루프 밖에서 한 번만

    losses, accs = [], []
    for epoch in range(EPOCHS):
        h = train(model, criterion, optimizer, x_train, y_train,
                  epochs=1, batch_size=128, seed=epoch, verbose=False)  # seed=epoch: 매 epoch 다르게 섞기
        acc, n_params = evaluate(model, x_test, y_test)
        losses.append(h[0])
        accs.append(acc)
        if (epoch + 1) % 10 == 0 or epoch == 0:
            print(f"epoch {epoch+1:3d}  loss {h[0]:.4f}  test acc {acc:.2f}%")

    best = max(range(EPOCHS), key=lambda i: accs[i])
    print(f"loss: {losses[0]:.4f} -> {losses[-1]:.4f}")
    print(f"final acc: {accs[-1]:.2f}% | best acc: {accs[best]:.2f}% (epoch {best+1}) | params {n_params:,}")
    results[name] = dict(model=model, losses=losses, accs=accs)

# ---- 그래프 2개: 왼쪽 loss, 오른쪽 test 정확도 ----
fig, (ax_loss, ax_acc) = plt.subplots(1, 2, figsize=(13, 4.5))
epochs = range(1, EPOCHS + 1)

for name, r in results.items():
    ax_loss.plot(epochs, r["losses"], label=name)
    ax_acc.plot(epochs, r["accs"], label=f"{name} (final {r['accs'][-1]:.2f}%)")

ax_loss.set(xlabel="Epoch", ylabel="Train loss", title="Training Loss")
ax_acc.set(xlabel="Epoch", ylabel="Test accuracy (%)", title="Test Accuracy")
for ax in (ax_loss, ax_acc):
    ax.grid(alpha=0.3)
    ax.legend()
plt.tight_layout()
plt.show()

# ---- 학습 전후 예측 비교 ----
untrained = TwoLayerNet(seed=0)
print("target        :", y_test[:10])
print("before train  :", untrained.predict(x_test[:10]).argmax(axis=1))
for name, r in results.items():
    print(f"{name:14s}:", r["model"].predict(x_test[:10]).argmax(axis=1))

