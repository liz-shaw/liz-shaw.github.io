---
title: 空间域图像增强
language: zh
---

## contrast enhancement

[:sun_with_face:](https://medium.com/@gokcenazakyol/what-is-image-enhancement-image-processing-3-32a813087e0a)

### gray scale transformation

#### [logarithmic transformation](https://medium.com/@gokcenazakyol/what-is-image-enhancement-image-processing-3-32a813087e0a)

* rules

  ![对数灰度变换](images/image-20240306080232830.png)

* role
  * 调整曝光
  * The general form of the log transformation is *s = c \* log(1 + r)*
    对数变换的一般形式是 s = c * log（1 + r）
  * The log transformation maps a narrow range of low input grey level values into a wider range of output values.
    对数转换将狭窄范围的低输入灰度级别值映射到范围更广的输出值。
  * The inverse log transformation performs the opposite transformation.
    逆对数转换执行相反的转换。
  * Log functions are particularly useful when the input grey level values may have an extremely large range of values
    当输入灰度级别值可能具有非常大的值范围时，log 函数特别有用

#### exponential transformation

* 注意：
  * 对数：
    * 高值压缩
    * 低值膨胀
  * 指数
    * 高值膨胀
    * 低值压缩

#### linear gray scale transformation

* 基本线性拉伸

* 分段拉伸

![分段线性灰度拉伸](https://miro.medium.com/v2/resize:fit:1050/1*Gn7OR0H61fzDH8Y6otzTEg.png)

* Gray Level Slicing 灰度水平切片

  ![灰度水平切片](https://miro.medium.com/v2/resize:fit:1050/1*aniZdSvZA9kZLcyvBqSZCg.png)

### histogram adjustment

#### def of histogram

* intensity的分布

#### 信息缺失

直方图只记录每个灰度级出现的次数，丢失了像素的位置和邻域关系。

#### 直方图均衡（histogram equalization）

* 均衡化用累积分布拉开像素密集的灰度区间。离散图像的结果不一定完全均匀。

##### 全局直方图均衡化

* 正变换：计算归一化累计直方图 $F(r)$，对 $L$ 个灰度级用 $s=\operatorname{round}((L-1)F(r))$ 重新映射。
* 多个输入灰度级可能映到同一输出值，通常不能逐像素精确逆变换。
* 缺点
  * 会缺失图像细节



##### 局部直方图

* 原理
  * 使用邻域kernel，对每个邻域方块内的的直方图进行处理
* 作用
  * 挖掘图像细节

##### 注意

* 直方图均衡可以增加图像的全局对比度
* 分别对 RGB 三通道做均衡容易偏色。需要保留色相时，可处理亮度分量。



#### 直方图匹配

* 先算源图和目标图的累计直方图，再将源图灰度映到累积概率最接近的目标灰度。

___

## Noise reduction

### 卷积/均值/box

* 均值滤波：通常用奇数边长，便于以当前像素为中心。若窗口有 $N$ 个元素，每个权重为 $1/N$。

### 高斯平滑

* filter

  * 基本盒

    1 2 1  (/16)

    2 4 2

    1 2 1

  * 窗宽：n*n

  * 标准差

* 滤波器的参数选择
  * 盒子的边缘应该是接近0
    * 常以约 $3\sigma$ 为截断半径，取奇数窗宽 $2\lceil3\sigma\rceil+1$。

* 这是个低通滤波器，去除高频成分

* **高斯滤波器在downsize中的作用**（尺寸缩小）

  * 直接下采样会造成图像严重失真
  * 可以预先用高斯滤波器滤波，再进行下采样


> [!note]
>
> * 二维图像里的高频成分： 就是变化比较大的，比如噪声
> * 高斯滤波器和高斯滤波器还是卷积

### 中值滤波

* filter取中值
* **对于椒盐噪声有很好的去噪效果**

> [!caution]
>
> * 这不是均值，是中值

### 形态学滤波

* 对前景为白色的图像，开操作可去掉较小的亮斑，闭操作可补较小的暗缺口。结构元的大小取决于目标和噪声的尺度。



> [!Note]
>
> 互相关&卷积
>
> * 卷积是互相关在水平和竖直方向上的翻转
