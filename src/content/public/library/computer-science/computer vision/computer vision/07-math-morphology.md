---
title: 二值图像形态学
language: zh
---

# Structure Element

> 其实就是kernel

## INTRO

* origin
  * this is where the definition is based on
* size
* shape
  * 通过1，0可以定义kernel的形状 

## binary dilation

### def

* also called 闵可夫斯基和
* 用结构元 $B$ 膨胀前景集合 $A$，记为 $A\oplus B$。可以把 $B$ 平移到每个前景像素处，再对结果取并集。

### 操作结果

* padded image
* dilated image

### role

* 填补空洞
* OCR填补



## binary erosion

### def

* $A\ominus B=\{x\mid B+x\subseteq A\}$。即结构元以 $x$ 为原点时，只有完全落在前景中才保留该位置。

### role

* 可以断开较细的连接，分离粘连的物体。
* 去噪
  * 复合操作
    * 先腐蚀，后膨胀
    * SE的size选择，基于噪声的size



## 复合操作

### fast operation

当大结构元可以分解成小结构元的组合时，可以通过多次小窗口操作实现，并且有时更快。

### 开操作（binary opening）

* 操作：A用B腐蚀之后再用B膨胀
* 符号：$A\circ B$。

* 结果：剩下的元素都可以包裹kernel
  * 等于把kernel放进去到处滚，生成的被约束的轨迹
  * 修边，形成内边界

### 闭操作

* 操作：A用B膨胀之后再用B腐蚀

* 符号：$A\bullet B$。
* 结果
  * 等于把kernel放在外面滚动，补上空缺的
  * 通常保留原前景，并填补比结构元尺度小的背景缝隙。

## hit or miss

* 同时匹配局部的前景和背景模板，可检测端点或特定形状。







## pattern spectrum

### parameters

* 结构元的形状和尺度，决定能测到哪类尺寸特征。

### process（二值图像）

* 选择合适的se
  * 圆盘，矩形
* 用一系列逐渐增大的同形结构元，对同一原图做开操作。
* 比较相邻尺度的开操作结果，统计减少的前景面积，得到各尺度的模式谱。

### 作用

* 模式识别
* 分类
  * 根据谱的差异性，可以作为一个分类的标准





# distance transform

## intro

* 对二值前景，距离图记录每个前景像素到最近背景的距离，背景值为 0。
* 用十字形结构元逐层腐蚀，可用消失轮数表示城市街区距离。欧氏距离使用直线距离。

## skeletonization

* 可用细化或中轴变换得到骨架。细化时逐步删去可移除的边界点，同时保持连通性。

## region filling

* 从孔洞内部选种子，在补集内迭代膨胀至不再增长。若边界有缺口，填充可能扩散到外部。



## thinning & thickening

* 细化按模板移除像素，粗化按模板添加像素，两者可以通过前景与背景互换来理解。



# application

## 圆盘与长条的分割

* SE:大于长条宽度，小于圆盘的直径
* 对二值化图像进行一个开操作

## 齿轮的缺齿检测

* 对二值掩膜做开操作，估计去掉轮齿后的主体。
* 用原掩膜减去开运算结果，提取候选轮齿；再检查各角度的齿间距是否异常。



## 胸骨肋骨分割

* 课堂示例待补，保留原题目。



## 指纹图像去噪

* 先开操作去噪
* 再闭操作连接断开的

