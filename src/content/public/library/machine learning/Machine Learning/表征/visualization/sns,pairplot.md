import

```python
import seaborn as sns
```

basic grammar

```python
data=pd.DataFrame(---)
#这个是基本的散点图和直方图
sns.paitplot(data)
```

基本参数

* hue='特征字符串':
  * 会按照特征分布进行颜色映射
* kind='挑选字符串'
  * ’scatter'
  * 'reg':回归曲线
* diag_kind=‘挑选字符串’
  * 'hist':直方图
  * 'kde':密度分布曲线