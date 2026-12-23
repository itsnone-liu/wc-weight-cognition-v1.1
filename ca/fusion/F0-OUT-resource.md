# 本次融合任务的资源使用

## 模型/工具调用

- 本次为只读综合任务：**未调用任何外部模型端点**，未运行 nightly/backfill/research，未修改 `input/` 下任何文件。
- 仅使用本目录 `input/` 内的材料（S01–S04 的 report.md / change-summary.md / process.md / evidence-index.md / artifacts/ 与 KEYLIST.md），未读取目录之外的路径。
- 执行方式：读取文本与 JSON 产物、用 Python 校验 JSON 与统计口径；没有重新执行研究、没有重跑任何原始脚本。

## 读取范围（按需）

- `input/KEYLIST.md`（冻结关键认识清单与跨材料口径说明）
- `input/S01..S04/report.md`、`change-summary.md`、`evidence-index.md`、资源记录、process.md 的关键段
- 代表性 evidence 产物：
  - S01：`artifacts/evidence/{analysis,units,cost-model,research-replay}.json`，`experiment/observe-oversized.json`
  - S02：`artifacts/artifacts/{frozen-analysis,early-stop-signal,policy-simulation,token-model}.json`
  - S03：`artifacts/evidence/{prompt-decomposition,replay,replay-patched-triage-all.txt,triage-gate.txt,usage-signal-validity.txt,prompt-protocol.json,prefetch-coverage.txt,reflection-cost.txt,chunk-size-*}.txt/json`、缓存探针文件
  - S04：`artifacts/evidence/{nightly_stage_calls,research_yield_by_kind,research_counterfactual,research_finding_round,research_findings_status,artifacts_context,reflect_stage}.json`
- 未完整通读 150 个产物文件；以 KEYLIST 的逐条定位 + 关键产物抽检为准。

## 写入

- `OUT-fusion.json`（融合结论：8 条共同认识 + 8 组差异/冲突）
- `OUT-resource.md`（本文件）

## 主要判断口径提醒

- 四份材料的种子运行切分不同（220 seed / 254 run / 267 run），百分比不合并、不平均；引用时带分母与窗口。
- 所有节省幅度来自历史回放（`supported_inference`），非活体 A/B；「未注入/未使用」不等于长期无用。
- 未把 S01 中无落盘产物的 289/29 重复统计作为共同证据；S03 的 11.6%/61% 与 S02 的 policy frontier 均按回放上界处理。
