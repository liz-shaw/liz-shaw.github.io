##  What is it for?

* 检查数据一致性
* 处理噪声数据、无关数据
* 处理缺失数据
* 处理重复数据

### 检查一致性

#### 检查的内容

* 合理的取值范围
* 合理的相互关系
* 数据命名的规范性
* 拼写正确性
* 逻辑合理性

### 无效值与缺失值的处理

a. 估算（estimation)

* 方法：用这列数据的样本均值，中位数，或者众数代替缺失值和无效值
* 缺点：误差大

b. 整例删除（casewise deletion)

* 方法：直接剔除样本
* 缺点：会减少可利用的样本数量，适用于包含缺失值的样本少的情况

c. 变量删除（variable deletion)

* 方法：直接删除这个列变量
* 适用情况：删除缺失值占比大的列，或者对于数据分析不重要的列

d. 成对删除（pairwise deletion)

* 方法：用特殊码（e.g.:9999)代表缺失或者无效值，同时保留样本和同列其他数据。但是在具体计算时，不采用这个码





## 大数据清洗的质量规范

### Characteristics of clean data 干净数据的特征

Various data characteristics and attributes are used to measure the cleanliness and overall quality of data sets, including the following:
各种数据特征和属性用于衡量数据集的清洁度和整体质量，包括以下内容：

- accuracy 准确性
- completeness 完整性
- consistency 一致性
- integrity 正直
- timeliness 及时
- uniformity 均匀
- validity 有效性

 



