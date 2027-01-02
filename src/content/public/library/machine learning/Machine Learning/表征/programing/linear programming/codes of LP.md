## python package needed

### SciPy

SciPy 的线性规划功能主要用于较小的问题。对于更大、更复杂的问题，您可能会发现其他库更适合，原因如下：

- SciPy can’t run various external solvers.
  SciPy 无法运行各种外部求解器。
- SciPy can’t work with integer decision variables.
  SciPy 不能使用整数决策变量。
- SciPy doesn’t provide classes or functions that facilitate model building. You have to define arrays and matrices, which might be a tedious and error-prone task for large problems.
  SciPy 不提供有助于模型构建的类或函数。您必须定义数组和矩阵，对于大型问题来说，这可能是一项繁琐且容易出错的任务。
- SciPy doesn’t allow you to define maximization problems directly. You must convert them to minimization problems.
  SciPy 不允许直接定义最大化问题。您必须将它们转换为最小化问题。
- SciPy doesn’t allow you to define constraints using the greater-than-or-equal-to sign directly. You must use the less-than-or-equal-to instead.
  SciPy 不允许直接使用大于或等于符号来定义约束。您必须改用小于或等于。

### Gurobi

#### import

```python
from gurobipy import *
```

#### 实例化对象，创建模型

```python
model=Model("name")
```
* name

​	里面的字符串用_代替空格

#### 定义变量

* Model.addVar 添加变量( lb=0.0, ub=float('inf'), obj=0.0, vtype=GRB.CONTINUOUS, name="", column=None )

```python
x=model.addVar(name='name1',vtype=GRB.INTEGER)
y=model.addVar(name='name2',vtype=GRB.INTEGER)
```

1. Bound:

   * lb:lower bound

   * ub:upper bound

2. vtype
    * 连续型：vtype=GRB.CONTINUOUS
    * 整数型：vtype=GRB.INTEGER
    * 二元（0，1）：GRB.BINARY
3. name
   1. 不要有空格

4. obj: 变量的目标系数	



#### 向模型中加入目标函数

```python
model.setObjective(2*x+y,GRB.MINIMIZE)
```

​	GRB.MAXIMIZE

#### 向模型中加入约束条件

```python
model.addConstr(x+y>=8,name="")
```

* 注意：这里等式使用==符号 :smile_cat:

#### 模型求解

```python
model.optimize()
model.status==GRB.OPTIMAL#可解判断
model.objVal#目标函数的值
x.x
y.x#索引取到最优值时的变量
```

