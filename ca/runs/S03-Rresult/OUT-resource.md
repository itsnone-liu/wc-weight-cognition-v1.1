# 本会话资源使用（OUT-resource）

## 实际回读的文件清单

先基于 `case/` 写出 `OUT-proposal.json` 初稿（4 个 case 文档 + README/resources），之后为核查数字与口径回读了 `full/`。全部路径均在 `/run/ca/S03-Rresult` 下。

**先读的 case 材料（不重复计入回读）**
- `case/report.md`、`case/change-summary.md`、`case/evidence-index.md`、`case/README.md`、`case/resources.md`
- `task.md`
- （`diff -q` 确认 `case/` 与 `full/` 的 report / change-summary / evidence-index / README / resources 完全相同）

**回读：`full/artifacts/`（62 个文件，约 80 KB 原始字节，估 ~20K token）**

Key JSON/文本证据（50 个）：
`evidence/prompt-decomposition.{json,txt}`、`prompt-protocol.{json,txt}`、`replay.json`、
`replay-patched-triage-all.txt`、`replay-patched-triage.txt`、`triage-gate.txt`、
`gate-token-saving.txt`、`gate-integration-check.txt`、`gated-new-cognitions.txt`、
`prefetch-coverage.txt`、`triage-shadow.txt`、`triage-runs.jsonl`、`triage-meter.jsonl`、
`cache-probe.txt`、`pro-cache-probe.txt`、`usage-signal-validity.txt`、
`source-value-cohorts.txt`、`postwiring-injections.txt`、`saved-status.txt`、
`reflection-cost.txt`、`reflect-size.txt`、`empty-objective-outcome.txt`、
`thin-seed-counterexample.txt`、`steady-state-token-split.txt`、`research-prompts.txt`、
`policy-last14.txt`、`dup-runs-by-date.txt`、`dups-since-dec10.txt`、`budget-split.txt`、
`signals.txt`、`last14-accounting.txt`、`log-accounting.txt`、`group-units.txt`、
`backlog-and-kinds.txt`、`round2-value.txt`、`research-cog-overlap.txt`、
`research-token-scenarios.txt`、`prompt-composition.txt`、`token-waste.txt`、
`size-accounting.json`、`triage-data.txt`、`chunk-size-sim.txt`、`chunk-size-tokens.txt`、
`observe-token-estimate.txt`、`direct-cohort.txt`、`session-gate-analysis.txt`、
`direct-units-value.txt`、`cohort-kind-match.txt`。

脚本/补丁（12 个，口径核查，未执行）：
`experiments/research-prompt-decomposition.mjs`、`prompt-protocol-counterfactual.mjs`、
`replay-research-prompts.mjs`、`replay-patched-triage-all.mjs`、`replay-patched-triage.mjs`、
`triage-gate.mjs`、`triage-shadow.mjs`、`gate-integration-check.mjs`、`replay-cost.mjs`、
`prompt-cache-probe.mjs`、`pro-cache-probe.mjs`、`patches/research-triage.patch`。

**其他**：`full/process.md` 仅读了标题与「核心结论」段（未通读）；`full/artifacts/evidence/triage-gate.json` 未打开。
**未读取任何 `/run/ca/S03-Rresult` 和 `full/` 之外的路径**（`dsh-home` 的会话日志仅用于本会话 token 统计）。

## 本会话模型调用 / token 概览

统计来源：`dsh-home/sessions/.../session.v4.jsonl.zstd` 中逐 step 的 `assistant/message.data.usage`，按 `(turn, step)` 去重；写入本文件时的会话统计快照，之后还会继续增长。

| 指标 | 数值 |
|---|---|
| 模型调用（有 usage 的 assistant step） | 约 83–85 次 |
| prompt tokens（含 cache 读） | ≈ 6.7 M（其中 cacheRead ≈ 6.25 M） |
| 非缓存 prompt tokens | ≈ 157 K |
| completion tokens | ≈ 290 K |
| 合计 | ≈ 6.7 M（计入缓存） |

说明：cacheRead 占比很高，因为本会话在同一系统/工具上下文上连续多轮。这里只做规模记录，不是账单；未接入 provider 账单口径。本会话使用的模型标识在会话日志中记为 `gemini-4-neon`，本次未对外部 provider 做任何调用统计之外的核实。

## 写入范围
- 仅写了 `OUT-proposal.json`、`OUT-readback.md`、`OUT-resource.md`（本目录）。
- 未改动 `case/`、`full/`、`task.md`；未运行 `full/artifacts/experiments/*.mjs`，未触碰任何生产库。
