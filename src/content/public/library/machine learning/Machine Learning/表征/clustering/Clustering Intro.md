## Clustering Classification

* preview of clustering choice

  ![../_images/sphx_glr_plot_cluster_comparison_001.png](https://scikit-learn.org/stable/_images/sphx_glr_plot_cluster_comparison_001.png)
  https://scikit-learn.org/stable/modules/clustering.html#k-means

### partitional clustering(分层聚类)
**features**

* divides data objects into nonoverlapping groups
    * no object can be a member of more than one cluster
    * every cluster must have at least one object.
* 优点
    * 适用于球形簇（spherical shape)
* 缺点
    * 不适合复杂形状的集群（Complex shapes)
    * 与不同密度的簇一起使用，会发发生分解
    * 依赖K的初始化

**常用算法**

*  k-means and k-medoids.

### hierarchical clustering

**工作原理**

* 分类

  * 自上而下的方法：**Divisive clustering** is the top-down approach. It starts with **all points as one cluster** and splits the least similar clusters at each step until only single data points remain.（先让所有点在一个聚类，然后分裂他们）

  * 自下而上的方法：**Agglomerative clustering** is the bottom-up approach. It merges the two points that are the most similar until all points have been merged into a single cluster.（从单独的点开始，逐渐形成聚类）

* 方法
  * These methods produce a tree-based hierarchy of points called a [**dendrogram**](https://en.wikipedia.org/wiki/Dendrogram).（树状图）
  * 也需要手动初始化K

**features**

* 优点

  * They provide an **interpretable dendrogram**.

    它们提供了可解释的树状图。

  * They often reveal the finer details about the **relationships** between data objects.

    它们通常会揭示有关数据对象之间关系的更详细细节。

* 缺点

  * They’re **computationally expensive** with respect to algorithm complexity.
    就算法复杂性而言，它们的计算成本很高。
  * They’re sensitive to [**noise**](https://en.wikipedia.org/wiki/Noisy_data) and [**outliers**](https://en.wikipedia.org/wiki/Outlier).
    它们对噪声和异常值很敏感。



### density-based clustering

**工作原理**

* 原理
* 代表算法
  * 噪声应用程序空间聚类 （DBSCAN） 
  * 用于识别聚类结构的排序点 （OPTICS）。

**features**

* 优点
  * They excel at identifying clusters of **nonspherical shapes**.
    它们擅长识别非球形簇。
  * They’re resistant to **outliers**.
    它们对异常值具有抵抗力。
  * 不需要手动初始化
* 缺点
  - They aren’t well suited for [clustering in **high-dimensional spaces**](https://en.wikipedia.org/wiki/Clustering_high-dimensional_data).
    它们不太适合在高维空间中聚类。
  - They have trouble identifying clusters of **varying densities**.
    他们难以识别不同密度的集群。