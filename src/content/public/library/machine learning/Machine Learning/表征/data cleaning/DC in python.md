## 行列处理

### 检查样本重复

```
df.duplicated().sum()
```

### 删除列

df.drop()

```python
df=pd.Dataframe()
to_drop=['column1',
		'column2',
         'column3']
#axis删除法
df.drop(to_drop,inplace=True,axis=1)
#或者使用columns
df.drop(columns=to_drop,inplace=True)
```

### 检查列重复

df['column name'].is_unique



### 把某列作为索引

df=df.set_index('column name')

 注意df.set_index()不会改变原来的值，需要用=

### 行索引

* 单纯的行索引

​	df.loc[index of this row(string is unnecessary)]

* 行索引+列索引

  df.loc[index name,['column name list']]



### 查看DataFrame的列数据类型

```
df.dtypes
```



## 字段处理

### 处理日期（年）的变量列

#### 我们要做的事

* 删除年后缀
* 完全删除不确定的日期，并用NAN代替
* 将字符串nan转换成numpy nan

#### regular expression提取年份

```python
regex=r'^(\d{4})'
#\d表示任意的数字
#{4}选择四个数字
extr = df['Date of Publication'].str.extract(r'^(\d{4})', expand=False)
extr.head()
```

* 这里已经确保了提取了4个数字的字符串，这里进行数据类型转换

```python
 df['Date of Publication'] = pd.to_numeric(extr)
 df['Date of Publication'].dtype
```

#### 查看nan值

下面也可以换成isna()

```python
df['column name'].isnull()
#计数null
df['column name'].isnull().sum()
#计算null占比
df['Date of Publication'].isnull().sum() / len(df)
#查找位置
df[df.isnull().values==True]
```

