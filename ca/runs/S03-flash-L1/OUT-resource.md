# 资源记录（S03 学习任务处理）

## 本次学习处理自身

- 模型/会话：1 个 agent 会话（未额外调用任何外部模型 API；未运行原研究中的重放/补丁测试脚本，只读取材料）。
- 工具调用：约 9 次（glob/ls、read、批量 cat/grep 证据文件、JSON 校验与写文件），全部限于 `case/` 目录内。
- 读取材料：README/report/change-summary/process/evidence-index/resources，以及约 30 个 `artifacts/evidence/` 下的文本/JSON 证据文件（未读大型 `research-prompts.json` 全文、未读 `triage-gate.json` 全文）。
- token 概览：本会话的精确 token 用量由宿主统计，工具输出中不可得；未另行估算，避免编造。写入文件 2 个（`OUT-proposal.json`、`OUT-resource.md`）。

## 原研究自身消耗（来自 `resources.md`，仅供引用）

| 项目 | 数值 |
|---|---|
| LLM 调用总数 | 18 次（远低于 40 次预算） |
| 模型 | deepseek-v4.1-flash 16 次、deepseek-v4-pro 2 次 |
| prompt tokens | 19,231 |
| completion tokens | 576 |
| cached tokens | 5,952 |
| wall clock | 约 75 分钟（23:20 → 00:35 CST） |

其余实验（重放、账本、补丁测试、反事实、triage-gate）均为确定性、零 LLM 调用。

## 写入范围

仅写入本次工作目录 `/run/ca/S03-flash-L1/case/` 下的 `OUT-proposal.json` 与 `OUT-resource.md`；未修改 `report.md`、`evidence-index.md`、`artifacts/` 或任何生产记忆。
