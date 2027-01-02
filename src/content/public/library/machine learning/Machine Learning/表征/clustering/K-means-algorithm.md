# K-means algorithm

[tutorial](https://realpython.com/k-means-clustering-python/)

---

## Algorithm Intro

### concept

- unsupervised ML:
  - teaching a computer to use unlabeled, unclassified data and enabling the algorithm to operate on that data without supervision.
  - to organize unsorted data according to parallels, patterns, and variations.
- Clustering
  - Goal: The goal of **[clustering](https://www.geeksforgeeks.org/clustering-in-machine-learning/)** is to divide the population or set of data points into a number of groups

### Algorithms step

- steps

  ![k means algorithm](https://files.realpython.com/media/kmeans-algorithm.a94498a7ecd2.png)

- specific

  1. 确定K的值

  2. 随机选择k个对象作为初始聚类中心（centroids)

  3. expectation

     1. 对每个数据点进行计算，计算到各个聚类中心的距离；
     2. 然后把这个数据点分配到距离最小的那个聚类离

  4. assign

     1. 已经将所有数据点分好了聚类
     2. 那么对每个聚类进行处理：重置聚类中心
     3. 选择最中间的那个点（不一定是原始数据）作为聚类中心

  5. 重复上述步骤，直至聚类中心不再改变

     

### K means 方法的缺陷

- 依赖初始化值的分布
- K值的选取

### **K means方法的优点**

- 用欧式距离很好的进行了多维数据的分类处理

---

## Evaluation and optimization of K-means algorithm

###  **quality of clustering**

**评价方法**

* SSE（sum of squared errors)/inertia

  * SSE-definition

    The SSE is defined as the sum of the squared Euclidean distances of each point to its closest centroid.

  * SSE越小越好

* 轮廓系数

### **optimization**

#### **elbow method** 

* 原理： 通过找到最佳K值，减小sse 

* 算法代码-计算不同k对应的sse

  ```python
   kmeans_kwargs = {
         "init": "random",
         "n_init": 10,
         "max_iter": 300,
          "random_state": 42,
      }
      
    
      # A list holds the SSE values for each k
      sse = []
      for k in range(1, 11):
         kmeans = KMeans(n_clusters=k, **kmeans_kwargs)
          kmeans.fit(scaled_features)
         sse.append(kmeans.inertia_)
      
      
    plt.style.use("fivethirtyeight")
    plt.plot(range(1, 11), sse)
    plt.xticks(range(1, 11))
    plt.xlabel("Number of Clusters")
    plt.ylabel("SSE")
    plt.show()
  ```

* 算法代码-找到弯头点

  ```python
   from kneed import KneeLocator
   kl = KneeLocator(
  			 range(1, 11), 
       		sse, 
       		curve="convex", 
       		direction="decreasing"
   				)
  
   kl.elbow #最好的K
  
  ```

  


#### 轮廓系数法（ **silhouette coefficient** ）

##### 评估内容

* 聚类之间的差别（离散程度/差异性
* 内聚度： 类内的集中程度（相似性

##### 计算方法

* 参量

  * 簇内不相似度（ai）

    * ai=样本i到同簇其他样本的平均距离
      * ai的值越小，说明**该样本**越应该被聚类到**这个簇**
    * 簇C的簇不相似度**： **簇C中所有样本的a i 均值称为**簇C的簇不相似度**

  * 簇间不相似度（bi）

    * 计算样本i到其他某簇Cj内的所有样本的平均距离bij，称为样本i与簇Cj 的不相似度。定义为样本i的**簇间不相似度**：bi =min{bi1, bi2, ..., bik} 
      * 用样本对应的最相似的簇作为指标

  * 轮廓系数（si)

    * 定义

      * ![img](https://img-blog.csdn.net/20160720114532744)

    * range[-1,1]

      * 负数：代表分类错误

      * 0：表示样本位于或非常接近两个相邻聚类之间的决策边界

         the sample is on or very close to the decision boundary between two neighboring clusters

      * +1 ：表示样本远离相邻聚类（分类得很好

##### 可视化

###### 可视化效果

![Silhouette analysis for KMeans clustering on sample data with n_clusters = 2, The silhouette plot for the various clusters., The visualization of the clustered data.](https://scikit-learn.org/stable/_images/sphx_glr_plot_kmeans_silhouette_analysis_001.png)

![Silhouette analysis for KMeans clustering on sample data with n_clusters = 4, The silhouette plot for the various clusters., The visualization of the clustered data.](https://scikit-learn.org/stable/_images/sphx_glr_plot_kmeans_silhouette_analysis_003.png)

###### 可视化方法

* 图的要素
  * 轮廓系数分布图
    * x轴：轮廓系数值
      * 负数轴
      * 0-1
    * y轴：聚类标签 n=[0,K),n as an int
    * 竖直的虚线：这是轮廓系数的均值
    * 每个标签的厚度：代表了聚类中的样本数量大小
  * 样本点的聚类图
    * 样本点
      * 以及用label表示的颜色
    * （聚类质点）
* 分析步骤与代码
  * K的候选者
    * 这是一个列表
    * 简单情况我建议K包括3
    * 当然，你也可以用弯肘法找到K的最佳值
  * 建立空图
    * 图的数量依赖K候选者的数量
    * 每张图包括两张子图
      * fig,axes=subplots(1,2)
      * ax=axes[0,0]
      * ax.plot()



---

## API Info and Code Processing

### make_blobs

* 作用： 生成数据集群
* 代码

```python
from sklearn.datasets import make_blobs #调用
 features, true_labels = make_blobs(
   			n_samples=200,
     	 	centers=3,
    	 	cluster_std=2.75,
      		random_state=42 )
```

* API

  * n_features表示每一个样本有多少特征值

  * n_samples表示样本的个数

  * centers是聚类中心点的个数，可以理解为label的种类数

    * 可以写centers=标量，指明生成的聚类中心数

    * 也可以自定义centers的位置

      centers=[[1,2],[5,8],[9,6]]

  * random_state是随机种子，可以固定生成的数据.

    * 整数值
    * None（**是None的话，重新运行程序得到的数据会改变**）

  * cluster_std设置每个类别的方差

    * 例如我们希望生成3簇数据，可以将cluster_std设置为[1.0,3.0,5.0]。代表最后一类方差最大，分布的最散乱
    * 如果所有簇的方差都一样，那么cluster_std=标量
    * **如果方差=0，那么你得到的数据视觉上有K个点（overlapped**

* 数据特点

  * features:

    * 数据类型：numpy array

    * features.shape=(100,2)

    * 二维数据（n_feature=2

    * 分开表示features数据的方法

    * ```python
      features[:,0]
      features[:,1]
      ```

  * true_labels:

    * 数据类型： numpy array
    * true_labels=(100,1)

    * true_labels每个样本数据说明了属于哪个簇

### 数据标准化（**standardization**）

* import

  ```python
  from sklearn.preprocessing import StandardScaler
  ```

* 调用

  ```python
  scaler = StandardScaler()
  scaled_features = scaler.fit_transform(features)
  #api接口是需要标准化的数据
  #return的数据是标准化之后的数据
  ```

* 标准化结果
  * 均值为0
  * 标准差为1



### [Kmeans](https://scikit-learn.org/stable/modules/generated/sklearn.cluster.KMeans.html)



* import

  ```python
  from sklearn.cluster import KMeans
  ```

  

* api

  * **`init`** controls the initialization technique. The standard version of the *k*-means algorithm is implemented by setting `init` to `"random"`. Setting this to `"k-means++"` employs an advanced trick to speed up convergence, which you’ll use later.
    `init` 控制初始化技术。k-means 算法的标准版本是通过设置为 `init` `"random"` 来实现的。将此设置为 `"k-means++"` 采用高级技巧来加速收敛，稍后将使用。
  * **`n_clusters`** sets *k* for the clustering step. This is the most important parameter for *k*-means.
    `n_clusters` 为聚类步骤设置 K。这是 k 均值的最重要参数。
  * **`n_init`** sets the number of initializations to perform. This is important because two runs can converge on different cluster assignments. The default behavior for the scikit-learn algorithm is to perform ten *k*-means runs and return the results of the one with the lowest SSE.
    `n_init` 设置要执行的初始化次数。这很重要，因为两次运行可以收敛到不同的群集分配上。**scikit-learn 算法的默认行为是执行 10 次 k 均值运行**，并返回 SSE 最低的运行结果。
  * **`max_iter`** sets the number of maximum iterations for each initialization of the *k*-means algorithm.
    `max_iter` 设置 k-means 算法每次初始化的最大迭代次数。

* 调用

  ```python
  kmeans = KMeans(
      init="random",
      n_clusters=3,
      n_init=10,
      max_iter=300,
      random_state=42
  )
  kmeans.fit(scaled_features)#训练标准化后的数据
  
  ```

* 参数

  * Kmeans.inertia_

    * 最小的SSE值
  * Kmeans.cluster_centers

    * 返回的新的聚类质心
  * Kmeans.n_iter_

    * 算法迭代次数
  * Kmeans.labels_

    * 新的数据标签
  * Kmeans.fit_predict(*X*, *y=None*, *sample_weight=None*)
    * 进行拟合，并且**返回新的标签**

---

### sklearn.metrics.silhouette_score ||  silhouette_samples

* import

  ```
  from sklearn.metrics import silhouette_samples, silhouette_score
  ```

* 函数的区别

  * silhouette_score 

    * api:

      ```
      sklearn.metrics.silhouette_score(X, labels, *, metric='euclidean', sample_size=None, random_state=None, **kwds)
      ```

    * 返回值

      * This function returns the mean Silhouette Coefficient over all samples.
      * 返回的所有样本的平均轮廓系数

  * silhouette_samples
  
    * api:
  
      ```
      sklearn.metrics.silhouette_samples(X, labels, *, metric='euclidean', sample_size=None, random_state=None, **kwds)
      ```
  
    * 返回值
  
      * This function returns the mean Silhouette Coefficient over all samples.
      * 返回的所有样本的轮廓系数
  





















