---
title: 局部特征检测与描述
language: zh
---

## review

* 角点的检测
  * 
* 描述子：descriptor
* 不变性要区分几何变换的类型。SIFT（Scale-Invariant Feature Transform）主要针对尺度和旋转变化，对视角变化只有一定鲁棒性。

* 找兴趣点->找描述子
  * 描述子：特征点周围像素的信息

## harris 角点检测

### 基本处理

* 窗口检测
  * flat 
  * edge：主要沿垂直于边缘的一个方向变化。
  * corner
* 高斯平滑去除噪点
* 非极大值抑制
* 阈值选择
* 

### 算法特性

* 角点随图像平移而移动；旋转时，局部结构张量的特征值理想情况下保持不变。
* 固定窗口的 Harris 检测不具备尺度不变性。



## MOPS

* Multi-Scale Oriented Patches：在多尺度上找关键点，估计主方向，将邻域旋转对齐，再采样为 $8\times8$ 的灰度块并做亮度和对比度归一化。

## SIFT

* local features
* 特点
  * 对遮挡具有鲁棒性

### 步骤

- **Scale-space peak selection:** Potential location for finding features.
  尺度空间峰值选择：寻找特征的潜在位置。
- **Keypoint Localization:** Accurately locating the feature keypoints.
  关键点定位：准确定位特征关键点。
- **Orientation Assignment:** Assigning orientation to keypoints.
  方向分配：为关键点分配方向。
- **Keypoint descriptor:** Describing the keypoints as a high dimensional vector.
  关键点描述符：将关键点描述为高维向量。
- **Keypoint Matching 关键点匹配**

### 细节

* 高斯金字塔：每个 octave 内有多个模糊尺度，octave 之间降采样。
* DoG（Difference of Gaussians）：相邻尺度的高斯图像相减，可近似尺度归一化的 LoG；在位置和尺度三个维度找极值。
  * ![SIFT 高斯金字塔与高斯差分](https://miro.medium.com/v2/resize:fit:607/0*DlULvyAuyXb1mSWb.jpg)



### 缺陷：

* 光滑边缘难以提取特征点
* 实时性差





## SURF

* Speeded-Up Robust Features：用积分图和盒式滤波器近似 Hessian 矩阵的响应，检测多尺度兴趣点。