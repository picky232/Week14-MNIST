# -*- coding: utf-8 -*-
"""
Created on Fri Nov 27 12:43:36 2026

@author: kunho
"""
import numpy as np
import matplotlib.pylab as plt

def step_funtion(x):
    return np.array(x>0, dtype=int)

x = np.arange(-5.0, 5.0, 0.1)
y = step_funtion(x)
plt.plot(x, y) #'o' 인자 추가해야 점만 보임 아니면 점을 잇는 작업이 들어감
plt.ylim(-0.1, 1.1)

def sigmoid(x):
    return 1/(1+np.exp(-x))

y= sigmoid(x)
plt.plot(x,y)
plt.show()
