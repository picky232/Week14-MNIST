# -*- coding: utf-8 -*-
"""
Created on Fri Nov 27 16:12:37 2026

@author: kunho
"""
import numpy as np
import matplotlib.pylab as plt

a= np.arange(5)
true= [1,0,2,0,0]
prob = np.array([[0.1, 0.2, 0.3],[0.1, 0.2, 0.3],[0.1, 0.2, 0.3],[0.1, 0.2, 0.3],[0.1, 0.2, 0.3]])
b = prob[a,true]
