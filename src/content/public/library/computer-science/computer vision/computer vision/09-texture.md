---
title: 纹理分析与合成
language: zh
---

# texture introduction

* > texture features vary with scale

## subtopics

* texture synthesis
* texture analysis

* 

## texture spectrum

* structural texture
* stochastic texture

## application based on texture

* image segmentation
* image generation
* image replacement

## texture analysis methods

* structural
  * based on highly repeated texture
* statistical
  * 用灰度的局部分布或像素之间的空间关系描述纹理。

# structural method

## texture elements(texels)

* texture primitives/textons

* textons+spatial relationship(lattice/grid layout)
* 



## groups

### Frieze

* repeated in one direction

### Wallpaper

* classification is based on symmetries
* details are not taken into considerations

### spatial arrangement

* 关注纹理元素的间距、方向和排列方式。

## representing textures

### finding textons

> [!note]
>
> * 相关性
> * 统计学特征
> * 滤波器
>   * spots 
>   * oriented bars
>   * scales
> * 滤波器的设定
>   * Perona
>   * 一般六个方向就够用了
> * Gabor:
>   * 同时作用于频域和空间域
>   * 基于人类视觉系统

### multi-scale analysis(pyramid method)

* Gaussian pyramid
  * 没有方向性
  * 每层先做低通平滑，再下采样，得到逐级变粗的尺度。
* Laplacian Pyramid
  * 相邻 Gaussian 层经上采样后相减，得到各尺度的带通残差。
  * oriented pyramid
    * 带有方向性





## final texture representation

### process

* filter
* square
* statistic







## statistical texture descriptors



### co-occurrence matrix

* 在某个方向上，某个距离的某种像素对
* $P(i,j;d,\theta)$ 统计相距 $d$、方向为 $\theta$ 的像素对，两个灰度级分别是 $i$ 和 $j$。可归一化为联合概率。
* ![灰度共生矩阵示例](images/image-20240403084011167.png) 

* 可以提取的信息
  * 对比不同的 $d$ 和 $\theta$，可以观察纹理的尺度和方向性。
  * 主对角线较高，说明该偏移下两像素更常取相同灰度。





### LBP

* 把周围像素与中心像素比较，较大或相等记 1，其余记 0；按固定顺序读成二进制编码。区域内可用 LBP 直方图表示纹理。

# texture synthesis

## non-parameter sampling

* 将图像看作局部相关的随机场。合成新像素时，只比较已经填好的邻域像素，从样本里寻找相似邻域，再复制候选邻域的中心值。

### chaos mosaic

* not suitable for highly structural texture
* suitable for highly random texture



### image quilting

* 逐块放置纹理样本，让相邻块的重叠区尽量相似，再沿重叠区的低误差路径拼接。

