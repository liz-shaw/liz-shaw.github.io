# matplotlib.plt_基本的可视化

Owner: Elizabeth Eve Stewart
Tags: Visualization
Created time: December 10, 2023 2:49 PM

### colors

![Untitled](matplotlib%20plt_%E5%9F%BA%E6%9C%AC%E7%9A%84%E5%8F%AF%E8%A7%86%E5%8C%96%20d316b6b6e6f74bc78890a16cb8720cf2/Untitled.png)

### basic plt

```python
import matplotlib.pyplot as plt
plt.figure()
plt.title('')
plt.xlable('')
plt.ylable('')
plt.colorbar()
plt.show()
plt.axhline(y=,ls=":",c="yellow")
plt.axvline(x=,ls=":",c="yellow")
```

### plt.markers

```python
plt.plot(x,y,marker='',ms=,mec=’’，mfc='')
plt.plot(x,y,'marker line color')
#plot没有x默认为1，2，3，

```

- markers
    - ‘o’
    - ‘*’
    - ‘x’
    - ‘+’
    - ‘D’(dimond
    - ‘H’(hexagon
- marker size
    - ms=
- marker color
    - mec=’’ (边界)
    - mfc=’’（中间
- 第二组
    - line
        - -
            - solid line
        - :
            - dotted line
        - - -
            - dashed line
        - -.
            - center line
    - color
        - g
        - r
        - b
        - y

### plt.grid()

```python
plt.grid()
plt.grid(axis = 'x')
plt.grid(axis = 'y')
plt.grid(color = '', linestyle = '--', linewidth = )
```

### pd.read_csv()

```python
import pandas as pd
data=pd.read_csv(r'path')
from IPython.display import display
display(data.head(10))
```

### plt.scatter

```python
plt.scatter(x,y,c=,s=,cmap='',alpha=)
plt.colorbar()
plt.show()
```

- cmap=
    - ‘Blues’
    - ‘Greens’
    - ‘coolwarm’

### plt.bar

```python
plt.bar(x,y,color='',width=)
plt.barh(x,y,color='',height=)
```

### plt.hist直方图

```python
plt.hist(x)
```

### plt.pie

```python
y=np.array([])
ylabel=['','','',]
plt.pie(y)
plt.pie(y,labeld=ylabel)
#explode是把一块挑出来
myexplode=[0.1,0,0,0]
plt.pie(y,labeld=ylabel,explode=myexplode)
#shadow
plt.pie(y,shadow=True)
#目录
plt.legend(title='')
```