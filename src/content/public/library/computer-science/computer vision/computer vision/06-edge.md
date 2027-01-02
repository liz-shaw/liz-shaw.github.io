---
title: 边缘检测
language: zh
---

## 边缘检测

> :japanese_ogre:Overview

### 边缘的产生

* 像素强度在短距离内显著变化。常见原因是物体轮廓、阴影或材质变化。

### 边缘类型

* step edge：强度从一个水平快速跳到另一个水平。
* ramp edge：模糊使强度在一段距离内渐变。
* peak edge：强度先升后降，常见于细亮线；细暗线则形成谷。

### 边缘检测

#### [differential operator](https://vincmazet.github.io/bip/detection/edges.html)

* 算子类型

  * 一阶：Sobel 等算子估计梯度，可根据梯度幅值寻找边缘候选。

  * 二阶：Laplacian 等算子可结合零交叉定位边缘，通常先平滑以减少噪声。

    * 常用的算子

      ![常用边缘检测算子](images/image-20240311172943767.png)

* 阈值+edge
  * 在有噪声的样本中，需要处理阈值
  * 或者预先进行去噪处理。

### Canny

* 高斯平滑 → 梯度估计 → 非极大值抑制 → 双阈值与滞后连接。弱边缘通常只在与强边缘相连时保留。