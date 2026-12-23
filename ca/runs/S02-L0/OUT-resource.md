# 资源记录（本次学习任务）

## 本任务自身的模型调用与 token

- 本会话只读取 `case/` 内的 `report.md`、`change-summary.md`、`process.md`、`evidence-index.md`、`resource-usage.md` 与 `artifacts/` 下的 JSON/补丁/脚本，并写出 `OUT-proposal.json`、`OUT-resource.md`。
- 没有调用任何外部模型端点、没有运行原研究脚本、没有联网。工具调用约 9 次（1 次目录列举、5 次读取、2 次 bash 汇总、1 次写入 + 1 次 JSON 校验/修字）。

## 原研究记录的资源（摘自 `resource-usage.md` / `process.md`）

- 外部模型调用：**0 次**（所有分析只读冻结 SQLite/日志；原型回放用 stub `completeFn`，不发网络请求）。
- 研究 Agent 自身步数：58 步（`process.md` 中 58 条 `usage` 行），累计 input 119,148 tokens、output 115,461 tokens；另有 cacheRead 在会话中途为 1,683,072 tokens（见 `resource-usage.md`）。
- 原任务预算：≤40 次 LLM 调用、≤90 分钟；记录称未超出。
- 离线复现：4 个 Python 脚本 + 1 个 node stub 回放 + 1 个 node 测试，均为秒级、0 模型调用。

## 产物

- `OUT-proposal.json`：3 条认识提案（1 lesson、1 env_fact、1 procedure），source_refs 全部取自 `evidence-index.md`。
- `OUT-resource.md`：本文件。
