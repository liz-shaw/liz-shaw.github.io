---
title: 像素邻域与连通性
language: zh
---

## pixel connectivity

### neighbor categories

* 4邻域
  * $N_4(P)$
* 对角邻域
  * $N_d(P)$
* 8邻域
  * $N_8(P)=N_4(P)\cup N_d(P)$。两个对角相接的前景像素在 8 邻接下连通，在 4 邻接下不连通。

### neighbor connectivity

#### connectivity condition

* adjacent
* gray level similarity(intensity criteria (IC))
  * equal
  * (or)threshold

#### connected components labeling

* 扫描前景像素，从每个未标记像素出发，用 BFS 或 DFS 标记它所能到达的前景像素；每个连通区域使用一个编号。

* 作用
  * 区域分割与着色

### region property

#### properties

##### Perimeter and Area

* 面积：区域内像素数乘以单个像素面积。周长：沿外边界和孔洞边界计量，估算值与边界算法有关。

##### Center, Radius and Diameter

* 用等面积圆描述大小时，半径为 $\sqrt{A/\pi}$，直径为其两倍。

##### Centroid Moments and Orientation
* 质心是区域内像素坐标的平均值；二阶中心矩可用于估计主轴方向。

##### Extreme Points and Curvature
* 极值点可取最上、最下、最左和最右的边界点。曲率描述边界转向的快慢，噪声较大时先平滑再估计。

##### Intensity Properties

* 对区域内的像素统计平均、最小、最大灰度及标准差。

