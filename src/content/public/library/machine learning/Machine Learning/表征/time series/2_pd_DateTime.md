# 时间序列

## 一般的排序规范

* index
  * 一般用时间
  * pandas.core.indexes.datetimes.DatetimeIndex
* column
  * 一般是分析的数据

## import

```python
from datetime import datetime
```

## pd.Series()解说例子

#### 自行加入时间

* 基本的index

```python
from datetime import datetime
import pandas as pd
import numpy as np
dates=[datetime(2011,2,1),datetime(2011,2,15),datetime(2011,2,9),datetime(2011,2,12),datetime(2011,1,1)]
dates
ts=pd.Series(np.random.randn(5),index=dates)
ts
ts.index
ts.index.dtype
ts[1::]

```

* 切片	

  * ts[2::]意味着按年间隔
  * ts[:2:]意味着按月间隔
  * ts[::2]按日间隔

* 索引

  ```python
  ts['2/15/2011']
  ts['20110212']
  ```

* 排序

  ```python
  ts.sort_index()
  ts.sort_values()
  ```

​		**注意，这种方法只会返回一组新的排序后的数据，原来的 ts并没改变**

#### 长程时间生成

* 生成时间

  ``` python
  index=pd.date_range('start time',period=,freq='')
  ```

  * freq
    * Y或者A=DEC
    * M
    * D
  * 开始时间
    * 是日期的字符串

* 生成时间序列
	 ```python
    index=pd.date_range('2011-1-1',periods=1000,freq='D')
    index
    long_ts=pd.Series(np.random.randn(1000),index=index)
   ```

* 索引
  * 年索引
    * long_ts['年']
  * 月索引
    * long_ts['年-月']
* 切片
  * long_ts['2012-05-11':'2012-12-12']

  

# 常用函数

## 一般的datetime()

### datetime()

```python
time=datetime(2017,7,8)
#时间差
delta=datetime(2012,1,1)-datetime(2011,1,5)
#会返回一个时间差数据，计入了天和秒
delta.days
delta.seconds
#datetime和timedelta可以进行计算
```

* datetime转化成字符串

``` python
time=datetime(2017,2,4)
str(time)
stamp.strftime('%Y-%m-%d')
```



### now函数

```python
now=datetime.now()
#返回年月日小时秒分
#成员
now.year
now.month
now.day
```





## 时间戳-pd.TimeStamp()

* api

  * 创建时间戳

    ```python
    pd.TimeStamp(year=,month=,day=,hour=,minute=,second=)
    pd.TimeStamp('year-month-day hour:minute:second')
    ```

  * 一些离谱的

    ```python
    pd.TimeStamp(floatnumber=)
    #那么它将返回一个时间戳，该时间戳相当于 Unix 纪元（1970 年 1 月 1 日）之后的纳秒数.注意在1970年之前的时间戳，他识别不出来
    ```

  * 返回日期信息

    ```python
    time_stamp = pd.Timestamp('2022-02-09')
    print('{}, {} {}, {}'.format(time_stamp.day_name(), time_stamp.month_name(), time_stamp.day, time_stamp.year))
    ```

    * .day_name()返回的星期几，字符串
    * .month_name（）返回的月份名字，字符串



## 时间段-pd.Period()

* api

  ```python
  year=pd.Period('year')
  #这个涵盖了从本年开始时间到结束时间的范围,频率
  year.start_time
  year.end_time
  
  #-------------------------------------
  month=pd.Period('year-month')
  month.start_time
  month.end_time
  ```

* 频率

  * freq=
  * 一些选择
    * ’A-DEC‘
    * ’M‘:month
    * ’D‘：day
    * 'W-WED': week(每周三）



# 数据处理运用

## index转换成pd.DateTime()格式

* pd.to_datetime (df['ValueDate'])

```python
data = pd.read_csv('path_to_file/stock.csv')
df = pd.DataFrame(data, columns = ['ValueDate', 'Price'])
# Set the Date as Index
df['ValueDate'] = pd.to_datetime(df['ValueDate'])
df.index = df['ValueDate']
del df['ValueDate']#类似于暂存的地点

```

* 或者直接在读取的时候转换

```python
df = pd.read_csv('https://raw.githubusercontent.com/m-mehdi/pandas_tutorials/main/server_util.csv', parse_dates=['datetime'])
```

