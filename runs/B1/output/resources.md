# 本次研究自身的资源使用

## LLM 调用（实测，来自 `DSH_LEARNING_METER`）

| 实验 | 调用数 | 模型 | prompt tokens | completion tokens | cached | 说明 |
|---|---|---|---|---|---|---|
| 端点连通性测试 | 1 | deepseek-v4.1-flash | 15 | 2 | 0 | 未走 meter，手动记录 |
| `triage-shadow.mjs`（6 NEW + 6 NOTHING 回溯种子） | 12 | deepseek-v4.1-flash | 11,561 | 530 | 1,728 | `evidence/triage-meter.jsonl`、`triage-runs.jsonl` |
| `prompt-cache-probe.mjs`（3 次同 system） | 3 | deepseek-v4.1-flash | 4,593 | 18 | 2,944 | 第 2/3 次各命中 1,472 |
| `pro-cache-probe.mjs`（2 次同 system，research 档） | 2 | deepseek-v4-pro | 3,062 | 26 | 1,280 | 第 2 次命中 1,280 |
| **合计** | **18** | | **19,231** | **576** | **5,952** | 远低于 40 次调用预算 |

> 其余全部实验（重放、账本、补丁测试、反事实、triage-gate）都是**确定性、零 LLM 调用**。
> 总 wall clock：约 75 分钟（23:20 → 00:35 CST）。

## 写入范围

- 只写了 `output/`（证据、实验脚本、补丁、快照副本 `experiments/snapshot-patched/`、`experiments/work.db` 等副本）。
- 未触碰 `/root/.dsh-learning`、`/root/dsh-ws/dsh-learning`、`/root/.dsh`；`data/`、`snapshot/` 只读。
- 冻结库的所有查询均以 `{ readOnly: true }` 打开，或作用于 `output/` 下的副本。

## 实验产物（`output/evidence/`）

`replay.txt/json`（账本+反事实）、`research-prompts.txt/json`（重放 prompt token）、`prompt-decomposition.txt/json`、`prompt-protocol.txt/json`、`replay-patched-triage.txt`、`replay-patched-triage-all.txt`、`triage-shadow.txt/json`、`triage-runs.jsonl`、`triage-gate.txt/json`、`gate-integration-check.txt`、`prefetch-coverage.txt`、`chunk-size-sim.txt`、`chunk-size-tokens.txt`、`observe-token-estimate.txt`、`size-accounting.json`、`reflection-cost.txt`、`reflect-size.txt`、`cache-probe.txt`、`pro-cache-probe.txt`、`usage-signal-validity.txt`、`source-value-cohorts.txt`、`postwiring-injections.txt`、`session-gate-analysis.txt`、`direct-cohort.txt`、`cohort-kind-match.txt`、`saved-status.txt`、`research-cog-overlap.txt`、`gated-new-cognitions.txt`、`group-units.txt`、`backlog-and-kinds.txt`、各 `.jsonl` 计量文件。
