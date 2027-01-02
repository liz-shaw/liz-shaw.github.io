# [时间序列介绍](https://otexts.com/fppcn/)

## 时间序列的特征

To correctly analyze time-series data, we need to look to the four components of a time series:为了正确分析时间序列数据，我们需要查看时间序列的四个组成部分：

- **Trend**: this is a long-term movement of the time series, such as the decreasing average heart rate of workouts as a person gets fitter.
  趋势：这是时间序列的长期变化，例如随着一个人变得更健康，锻炼的平均心率会降低。
- **Seasonality**: regular periodic occurrences within a time interval smaller than a year (e.g., higher step count in spring and autumn because it’s not too cold or too hot for long walks).
  季节性：在小于一年的时间间隔内定期发生（例如，春季和秋季的步数较高，因为不适合长途跋涉而不太冷或太热）。
- **Cyclicity**: repeated fluctuations around the trend that are longer in duration than irregularities but shorter than what would constitute a trend. In our walking example, this would be a one-week sightseeing holiday every four to five months.
  周期性：围绕趋势的反复波动，持续时间长于不规则性，但短于构成趋势的波动。在我们的步行示例中，这将是每四到五个月进行一次为期一周的观光假期。
- **Irregularity**: short-term irregular fluctuations or noise, such as a gap in the sampling of the pedometer or an active team-building day during the workweek.
  不规则：短期的不规则波动或噪音，例如计步器采样的间隙或工作周期间活跃的团队建设日。



## 时间序列的成分

* 成分

  * 季节项:S_{t}
  * 趋势-周期项:T_{t}，
  * 残差项: R_{t}

* 表示方法

  * 相加法： 
    $$
    y_{t}=S_{t}+T_{t}+R_{t}
    $$

  * 相乘法
    $$
    y_{t}=S_{t} \times T_{t}\times R_{t}
    \\log
    y
    t
    =
    log
    S
    t
    +
    log
    T
    t
    +
    log
    R
    t
    .
    $$

* 序列分解的可视化

  * ![电气设备订单（上）及其三个可加成分。](https://otexts.com/fppcn/fpp_files/figure-html/elecequip-stl-1.png)

# 时间序列的分析

## 常见的重要特征指标

1. **均值（Mean）和中位数（Median）：**
   - **均值：** 一组数据的平均值，可以用来表示数据的集中趋势。
   - **中位数：** 数据中间点的值，对于受异常值干扰较小。
2. **标准差（Standard Deviation）和方差（Variance）：**
   - **标准差：** 表示数据的离散程度，越大表示数据点越分散。
   - **方差：** 是标准差的平方，也用于表示数据的离散程度。
3. **自相关性（Autocorrelation）：**
   - **自相关函数（ACF）：** 用于度量时间序列与其自身在不同时间点的相关性。可以帮助发现序列中的周期性。
4. **趋势分析：**
   - **移动平均（Moving Average）：** 平滑时间序列以显示趋势。
   - **趋势线：** 使用线性回归等方法拟合趋势。
5. **周期性分析：**
   - **傅里叶变换（Fourier Transform）：** 用于将时间序列分解成不同频率的周期成分。
6. **季节性分析：**
   - **季节性分解：** 将时间序列分解为趋势、季节性和残差部分，以揭示季节性模式。
7. **异常值检测：**
   - **离群点分析：** 识别和处理可能是异常的数据点。
8. **平稳性检验（Stationarity）：**
   - 时间序列在统计性质上是否稳定，即是否均值和方差不随时间变化。
9. **预测误差和模型评估：**
   - **均方根误差（Root Mean Squared Error，RMSE）：** 衡量预测值与实际值之间的差异。
   - **残差分析：** 检查模型的残差是否呈现随机分布。
10. **滞后值（Lag Values）：**
    - 通过观察当前值与过去值的关系，可以揭示出序列中的模式。



## 时间序列的分析方法

- **Classification:** Identifies and assigns categories to the data.
  分类：标识数据并为其分配类别。
- **Curve fitting:** Plots the data along a curve to study the relationships of variables within the data.
  曲线拟合：沿曲线绘制数据，以研究数据中变量的关系。
- **Descriptive analysis:** Identifies patterns in time series data, like trends, cycles, or seasonal variation.
  描述性分析：识别时间序列数据中的模式，如趋势、周期或季节性变化。
- **Explanative analysis:** Attempts to understand the data and the relationships within it, as well as cause and effect.
  解释性分析：试图理解数据及其中的关系，以及因果关系。
- **Exploratory analysis:** Highlights the main characteristics of the time series data, usually in a visual format.
  探索性分析：突出显示时间序列数据的主要特征，通常采用可视化格式。
- **Forecasting:** Predicts future data. This type is based on historical trends. It uses the historical data as a model for future data, predicting scenarios that could happen along future plot points.
  预测：预测未来数据。此类型基于历史趋势。它使用历史数据作为未来数据的模型，预测未来绘图点可能发生的场景。
- **Intervention analysis:** Studies how an event can change the data.
  干预分析：研究事件如何改变数据。
- **Segmentation:** Splits the data into segments to show the underlying properties of the source information.
  分段：将数据拆分为多个分段，以显示源信息的基础属性

## 时间序列预测的局限性

Forecasting is usually only stable when you consider the near future. Remember how inaccurate the weather forecast can be when you look it up 10 days in advance. Time-series analysis will never allow you to make exact predictions, only probability distributions of specific values. For example, you can never be sure that a health app user will take more than 10,000 steps on Sunday, only that it is highly likely that they will do it or that you’re 95 % certain they will.

预测通常只有在考虑不久的将来时才是稳定的。请记住，当您提前 10 天查看天气预报时，天气预报是多么不准确。时间序列分析永远无法让您做出准确的预测，只能进行特定值的概率分布。例如，你永远无法确定健康应用程序用户在周日会走超过 10,000 步，只能确定他们很可能会这样做，或者你有 95% 的把握他们会这样做。



# 时间序列的可视化

## 时间序列原始数据

季节图

![Seasonal plot of monthly antidiabetic drug sales in Australia.](https://otexts.com/fpp3/fpp_files/figure-html/seasonplot1-1.png)





## 时间序列分解

* ![image-20231228130602677](C:\Users\eleev\AppData\Roaming\Typora\typora-user-images\image-20231228130602677.png)



