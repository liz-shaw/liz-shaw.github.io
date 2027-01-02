## grey relational analysis

### intro

* 适用于可用信息不完整且收集的数据不准确

### grey relational coefficient

* 使用情景：it’s used when one needs to determine the factors that influence the behavior of the system.





## 代码

### pd.DataFrame().corr()

* 用于计算各列的相关系数
* 可视化
  * sns.heatmap(df.corr(),annot=，xticklabels=,yticklables=)
  * annot=True会有
  * labels可以写df.columns
  * ![image-20240115201938315](../../AppData/Roaming/Typora/typora-user-images/image-20240115201938315.png)