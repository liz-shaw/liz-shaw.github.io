## 基本知识

### TP, FP,FN,YN

|                   | 1( 预测为true)     | 0(预测为false)     | count |
| ----------------- | ------------------ | ------------------ | ----- |
| 1（实际值为true)  | TP(true positive)  | FN(false negative) | TP+FN |
| 0（实际值为false) | FP(false positive) | TF(true negative)  | FP+TF |

### TPR,FPR

#### TPR(命中率)

* TPR=预测为1并且真的为1的样本量/实际为1的样本量
* 一个优秀的模型，TPR尽量高，FPR尽量低

#### FPR（假报警率）

* FPR=预测为1但实际是0的样本量/实际为0的样本量

#### 阈值

有一个预测概率，给这个概率一个分类阈值。那么不同的阈值就会对应不同的TPR,FPR

## ROC曲线

### 要素

* 横坐标：FPR
* 纵坐标：TPR
* 曲线自变量（阈值）

* AUC值（见决策树

  * AUC值计算

    a. 介绍

    ROC（Receiver Operating Characteristic）曲线是用于评估分类模型性能的一种工具。ROC曲线以真正例率（True Positive Rate，又称为灵敏度）为纵轴，假正例率（False Positive Rate）为横轴，展示了在不同阈值下模型的性能。

    AUC（Area Under the Curve）是ROC曲线下的面积，用于量化模型的分类性能。AUC的取值范围在0.5到1之间，其中0.5表示模型性能等同于随机猜测，1表示完美分类器。AUC值越高，表示模型的性能越好。

    具体来说：

    - AUC = 0.5 表示模型的分类性能等同于随机猜测。
    - AUC > 0.5 表示模型的性能优于随机猜测，即模型有一定的预测能力。
    - AUC = 1 表示模型是一个完美的分类器，能够完全区分正例和负例。

    在实践中，AUC常用于比较不同模型的性能。如果一个模型的AUC高于另一个，那么它在不同阈值下的性能更好。ROC曲线和AUC适用于二分类问题，对于多分类问题，通常需要考虑其他性能指标。

    b. 代码

    ```python
    from sklearn.metrics import roc_auc_score
    score=roc_auc_score(y_test,y_pred_proba[:,1])
    ```

    





