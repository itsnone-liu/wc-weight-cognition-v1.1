# OUT-resource.md — 本次学习任务资源记录

## 任务性质
按 L1 学习策略，对已完成研究记录（S03：DSH 长期学习系统资源效率研究）做认识提取与提案，**未重新执行研究、未调用外部模型、未改生产记忆**。全部产物写入本目录。

## 模型/工具调用（本次任务）
| 项 | 次数 | 说明 |
|---|---|---|
| 外部 LLM 调用 | 0 | 任务说明无需重新调用模型；报告/证据均为既有材料 |
| bash 工具 | 7 | 目录列举、证据文件批量读取、脚本抽查、JSON 校验 |
| read 工具 | 5 | `README.md`、`report.md`、`change-summary.md`、`evidence-index.md`、`process.md`、`resources.md`（含 1 个补读） |
| 写入文件 | 2 | `OUT-proposal.json`、`OUT-resource.md` |

## Token 概览（估算）
- 输入：读取本目录文本材料约 190 KB（其中 `process.md` 15.5 KB、`report.md` 13.6 KB、`replay.json`/`triage-gate.json` 等证据约 80 KB 为抽样读取），折算约 **5 万–6 万 token**（CJK 1 字≈1 token，英文 0.25/字，粗估）。
- 输出：`OUT-proposal.json` 约 14 KB（≈6–7 K token），`OUT-resource.md` 约 1.5 KB；加推理输出，合计 ≈ **1 万 token 量级**。
- 本任务自身 token 成本不可从日志精确记账（无逐调用 meter），上述为字符估算，量级 ±20%。

## 依据来源
仅使用 `/run/ca/S03-L1/case/` 内材料：`report.md`、`change-summary.md`、`evidence-index.md`、`process.md`、`resources.md`、`artifacts/evidence/*`、`artifacts/patches/research-triage.patch`、`artifacts/experiments/*.mjs`（仅 3 个脚本抽查）；未读取目录外路径。

## 提案对原研究资源的引用
报告中本次研究自身（原研究，非本任务）的实测 LLM 用量：18 次调用（12 Flash 影子实验 + 3 Flash cache 探针 + 2 Pro cache 探针 + 1 连通性测试），prompt 19,231 / completion 576 / cached 5,952 token，远低于 40 次调用预算（见 `resources.md`）。
