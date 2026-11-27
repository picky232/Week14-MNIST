# -*- coding: utf-8 -*-
"""
Created on Fri Nov 27 11:07:29 2026

@author: kunho
"""

def OR(x, y):
    w1, w2, theta = 0.5, 0.5, 0.3
    if (x*w1 + y*w2) >= theta:
        return 1
    else:
        return 0
    
def AND(x, y):
    w1, w2, theta = 0.5, 0.5, 0.7
    if (x*w1 + y*w2) >= theta:
        return 1
    else:
        return 0

def NAND(x, y):
    w1, w2, theta = -0.5, -0.5, -0.7
    if (x*w1 + y*w2) >= theta:
        return 1
    else:
        return 0
    
def XOR(x, y):
    t1 = OR(x,y)
    t2 = NAND(x,y)
    return AND(t1, t2)
    
    
    


a = XOR(0,0)
b = XOR(1,0)
c = XOR(0,1)
d = XOR(1,1)
