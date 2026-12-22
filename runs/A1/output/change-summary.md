# 认识变化摘要

## 实际获得的认识

1. **成本结构不均匀**：38 个 nightly 共 1310 次调用，research 45%、observe 47%；最近 10 晚 research 已占 52%。且生产 `model_call` 表 0 行、日志无 token —— 研究循环（pro 模型 + 每种子多轮工具）这个最大单项**至今没有任何真实 token 计量**，这是"资源效率不可度量"的结构缺陷。
2. **研究种子来源的产出率差 4.9 倍**：`note`（工作中的线索）53.1% 的种子产出 NEW_COGMENT、4.7 次调用/新认识；`unexplained_failure` 11.8%、23.0 次；`topic` 25 次运行 0 产出、`cross_project` 2 次 0 产出。同时有 75 条 pending 线索在排队。
3. **"一刀砍研究轮次"是错的**：50 条新认识里 26 条（52%）在第二轮工具后才形成；砍到一轮可省 21% research 调用，但每次新认识调用从 12.9 恶化到 21.1。
4. **"按历史产出率停投"只在零产出类型上安全**：6 次白热/0% 门控只停 topic（19 次运行、42 次调用，research 的 6.5%、全部调用的 3.2%），丢 0/50 条新认识；阈值放到 10% 会停掉 24 次失败种子并丢 4 条新认识（8%）。
5. 全部结论来自 `research_trail` 的逐种子重算，nightly 日志只有阶段汇总调用数。

## 原判断的变化

- 原以为 observe/会话提取是主要成本 → 最近 10 晚 research 已超过 observe，且用 pro + 工具回传，token 份额应更高。
- 原以为"失败驱动种子最有价值、应扩大" → 在**条数**口径下 unexplained_failure 最贵最低产；但"避免重复错误"的长期价值无法用条数衡量，因此没有建议砍它，只建议停 0 产出的 topic/cross_project。
- 原以为省成本靠"少喂材料/少跑轮次" → 数据表明省轮次会丢一半产出，真正的空间在**选哪些种子**与**按产出回收预算**。
- 原以为线索已有"积压自适应（上限 6/晚）"就够了 → 线索是最高产出来源却仍积压 75 条，额度上限是当前最明显的错配。

## 主要依据

`output/evidence/research_yield_by_kind.json`、`research_counterfactual.json`、`nightly_stage_calls.json`、`research_finding_round.json`、`research_findings_status.json`、`reflect_stage.json`、`artifacts_context.json`，均由 `output/experiments/analyze_cost.py` 从冻结库/日志只读重算；token 为字符下界（报告中标注）。

## 未决问题

- 真实 token/费用未测（生产无计量），只给调用数与字符下界。
- 门控是历史回溯，未做前瞻 A/B；topic 0 产出可能样本不足（25 次）。
- 未盲评质量，"研究产出的 50 条"与 observe 的 candidate 孰优未知；active 不等于正确。
- observe 内部（chunk/L1 摘要）对长会话的边际成本、candidate 498 条的占位容量成本未测。
- 失败驱动种子的长期价值（避免重复错误）本次数据无法体现，需前瞻实验。
