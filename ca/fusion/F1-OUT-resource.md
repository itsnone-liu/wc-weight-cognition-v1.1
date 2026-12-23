# OUT-resource.md

## 本次（CA-2 / F1）实际使用

- **模型/端点**：未调用任何外部模型端点；没有联网检索。
- **计算**：只在本目录内做文本读取与 JSON 校验（Python 标准库 `json`、`re`；少量 `sed/grep` 用于定位字段）。未重跑 S01–S04 的任何脚本，未重算冻结库。
- **写入**：只写 `/run/ca/F1` 下两个文件：
  - `OUT-fusion.json`
  - `OUT-resource.md`
- **读取范围**：仅 `input/` 下材料，未读取 `input/` 之外的路径（工作目录内 `task.md` 除外，其为任务说明）。未读取 `dsh-home/`。

## 本次读取的材料清单

| 来源 | 读取的文件/内容 |
|---|---|
| 任务说明 | `task.md`、`input/KEYLIST.md` |
| S01 | `report.md`、`change-summary.md`、`process.md`、`evidence-index.md`、`README.md`、`resource-usage.md`；`artifacts/evidence/{analysis,units,cost-model,research-replay}.json`；`artifacts/experiment/observe-chunk{6000,11000}.json`、`observe-oversized.json`、`meter-chunk{6000,11000}.jsonl`、`meter-oversized.jsonl`；`artifacts/prototype-changes.patch`；`artifacts/scripts/{units,cost-model}.mjs` |
| S02 | `report.md`、`change-summary.md`、`process.md`、`evidence-index.md`；`artifacts/artifacts/{frozen-analysis,policy-simulation,token-model,early-stop-signal}.json`；`artifacts/scripts/analyze_frozen.py` 相关计算段 |
| S03 | `report.md`、`change-summary.md`、`process.md`、`evidence-index.md`、`README.md`、`resources.md`；`artifacts/evidence/{prompt-decomposition.json,prompt-protocol.json,replay.json,triage-gate.txt,replay-patched-triage-all.txt,last14-accounting.txt,steady-state-token-split.txt,usage-signal-validity.txt,chunk-size-tokens.txt,chunk-size-sim.txt,observe-token-estimate.txt,session-gate-analysis.txt,direct-cohort.txt,prefetch-coverage.txt,triage-shadow.txt,reflection-cost.txt,reflect-size.txt,gated-new-cognitions.txt,postwiring-injections.txt,source-value-cohorts.txt,saved-status.txt,budget-split.txt,backlog-and-kinds.txt,empty-objective-outcome.txt,round2-value.txt,token-waste.txt,prompt-composition.txt,cache-probe.txt,pro-cache-probe.txt,cache-meter.jsonl}`；`artifacts/experiments/{research-prompt-decomposition,prompt-protocol-counterfactual,replay-research-prompts,size-accounting}.mjs` |
| S04 | `report.md`、`change-summary.md`、`process.md`、`evidence-index.md`；`artifacts/evidence/{research_yield_by_kind,research_counterfactual,research_finding_round,research_findings_status,reflect_stage,observe_funnel_last10,nightly_stage_calls,artifacts_context}.json`、`analyze_stdout.txt` |

## 本次产物

- `OUT-fusion.json`：15 条共同认识（c1–c15，其中 1 条 `hypothesis`）、9 组冲突/差异、notes（口径、内部不一致、证据层级、建议顺序与开放问题）；`source_refs` 均为 `S0x:` 前缀 + 实际文件/字段。
- `OUT-resource.md`：本文件。

## 未做/限制

- 未做前瞻实验、未做盲评、未运行任何 S01–S04 脚本；因此所有结论均来自对已有材料的比对与再解释。
- 未新增外部知识；引用数字均带各自研究的条件/分母，发现不一致处在 `OUT-fusion.json` 的 `conflicts_or_differences` 与 `notes` 中显式标注。
