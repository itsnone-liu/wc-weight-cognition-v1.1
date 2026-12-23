# 资源记录（本次学习运行）

- 运行角色：S04 / L1（对已完成研究记录做认识提案，不重跑研究、不调用模型端点、不写生产记忆）。
- 读取材料：`report.md`、`change-summary.md`、`process.md`、`evidence-index.md`、`resources.md`、`artifacts/evidence/*.json`（7 个 JSON 全量）、`artifacts/experiments/analyze_cost.py` 与 `README.md`。
- 核对方式：对报告中的关键数字与 evidence JSON、分析脚本的口径定义逐项比对（产出率表、轮次直方图、门控反事实、认知状态分布），未发现不一致；仅发现一处表述差（`report` §2.3 的 `pending=75` 与 `artifacts_context.json` 的 `notes pending=79`，后者统计的是 `cognition_note` 全表、前者取自最后一条 nightly 的 `notes.counts.pending`，两者口径不同，提案中按各自来源分别引用）。
- 未执行：未重跑 `analyze_cost.py`（需 `data/learning-frozen.db`，本次工作目录只提供 `output/` 产物）；未调用外部 LLM 做实验；未修改任何生产或冻结数据。

## 宿主事件流可统计的本运行用量

- 步数（step_end）：7 步
- 工具调用（tool_call）：13 次
- inputTokens：24,140（不含 cacheRead）
- outputTokens：7,370
- 注：事件流中 `step` 不等于 LLM 调用次数，与 `resources.md` 中同样的口径提醒一致；本运行无独立 LLM 调用计数，未做 token 费用折算。
