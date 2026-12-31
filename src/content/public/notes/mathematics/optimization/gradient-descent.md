---
title: "Gradient Descent"
description: "Step size and convergence for a quadratic objective. 梯度下降。"
slug: gradient-descent
language: en
created: '2026-12-31'
updated: '2026-12-31'
example: true
tags: [optimization, convergence]
---

## Update Rule

Gradient descent repeatedly steps in the opposite direction of the gradient. For f(x) = x², each iterate is the previous one multiplied by 1 − 2η.

## Convergence

With fixed step size 0 < η < 1, the absolute value of that multiplier is less than one, so the iterates converge to zero.
