# 回读记录（OUT-readback）

## 1. 实际回读了什么、为什么回读

`case/` 与 `full/` 下的 report / change-summary / evidence-index / README / resources 逐字节相同（`diff -q` 已确认），所以回读只针对 `full/artifacts/`，目的是核查报告中关键数字的原始出处、口径和代码实现，并解决两处读起来不一致的地方。

### 回读到的文件（全部在 `full/artifacts/` 下）

**关键 JSON / 文本证据（数值核查）**
- `evidence/prompt-decomposition.json` / `.txt`：核对 2.48M prompt token 的四项构成。
- `evidence/prompt-protocol.json` / `.txt`：核对 −11.6% 增量协议、−17.6% cap6000 与 659 次调用。
- `evidence/replay.json`：核对 nightlyRecent、byKind、downstream、policyResults、reflectionCadence、observe、waste、models、caveats。
- `evidence/replay-patched-triage-all.txt`、`replay-patched-triage.txt`、`triage-gate.txt`、`gate-token-saving.txt`、`gate-integration-check.txt`：核对闸门的 28.8%/−26.3%、近 14 天 7.1%、拦截原因，以及 12-22 当晚队列只拦 1/12。
- `evidence/gated-new-cognitions.txt`、`empty-objective-outcome.txt`、`thin-seed-counterexample.txt`：核对被拦认知的 status/注入与空 objective 的反例。
- `evidence/prefetch-coverage.txt`：核对 61%（69 条外部引用命中 42）。
- `evidence/triage-shadow.txt`、`triage-runs.jsonl`、`triage-meter.jsonl`：核对 66.7% 混淆矩阵、1,008 token/seed、17/35 跳过调用，以及样本的 actualCalls 分布。
- `evidence/cache-probe.txt`、`pro-cache-probe.txt`：核对 1280/1531 命中与 system 6,381 字符。
- `evidence/usage-signal-validity.txt`、`source-value-cohorts.txt`、`postwiring-injections.txt`、`saved-status.txt`：核对 used_count 的来源、19%/34% 注入率、按 kind 的注入分布。
- `evidence/reflection-cost.txt`、`reflect-size.txt`：核对 21,961 字符/次、12 次反思、11 sufficient/1 abstraction。
- `evidence/steady-state-token-split.txt`、`last14-accounting.txt`、`log-accounting.txt`、`signals.txt`：核对 14 晚 256/315/11、researchShare。
- `evidence/policy-last14.txt`、`dup-runs-by-date.txt`、`dups-since-dec10.txt`、`budget-split.txt`：核对近 14 天反事实、重复按日分布、observe 预算触顶的夜晚。
- `evidence/research-prompts.txt`、`prompt-composition.txt`、`token-waste.txt`、`round2-value.txt`、`research-cog-overlap.txt`：补充核对每轮 3,765 token、byKind、初轮/次轮产出、研究认知近邻相似度。
- `evidence/size-accounting.json`、`chunk-size-sim.txt`、`chunk-size-tokens.txt`、`observe-token-estimate.txt`、`direct-cohort.txt`、`session-gate-analysis.txt`、`direct-units-value.txt`、`cohort-kind-match.txt`：核对 observe L1/L2、chunk 6000→12000 的 −22.5% 调用/−6.9% token、direct 混淆。
- `evidence/triage-data.txt`：核对 notes 状态分布（deferred 15 / merged 17 / pending 79）。

**脚本 / 补丁（口径核查，不重跑）**
- `experiments/research-prompt-decomposition.mjs`、`prompt-protocol-counterfactual.mjs`、`replay-research-prompts.mjs`：确认 token 分母和 evidenceNew 的累加方式。
- `experiments/replay-patched-triage-all.mjs`、`replay-patched-triage.mjs`、`triage-gate.mjs`、`triage-shadow.mjs`、`gate-integration-check.mjs`：确认重放语义、抽样方式、dryRun。
- `experiments/replay-cost.mjs`：确认 byKind/downstream/policyResults/softQuota 的定义。
- `experiments/prompt-cache-probe.mjs`、`pro-cache-probe.mjs`：确认 cache 探针只用 system+极短 user，不含证据段。
- `patches/research-triage.patch`：确认闸门实现（见下）。
- 只读了 `full/process.md` 的标题与“核心结论”段（未通读）；`triage-gate.json` 未打开。
- 部分阅读（只读了关键段，不是全文）：`experiments/replay-cost.mjs`（byKind/downstream/policy/softQuota 段）、`patches/research-triage.patch`（triageSeed 与测试段）、`experiments/replay-research-prompts.mjs`（重放主循环）、`experiments/triage-shadow.mjs`（抽样与汇总段）、`experiments/prompt-protocol-counterfactual.mjs`（主循环）、`experiments/triage-gate.mjs`（规则段）。这些只用于确认口径，不影响数字引用。

## 2. 发现哪些报告里没有的 / 需要修正的

有 3 处，都是口径/实现层面的发现，不推翻主要结论：

1. **prompt 分解的份额有重叠，不是四块**（已在提案 N1 修正）。
   报告表格把 42.5% / 44.2% / 12.6% / 32.6% 并列，四项合计 131.9%。`prompt-decomposition.json` 的 `total` 实际等于 system+seed+instr+evidenceResend（和恰好等于 2,478,935），`evidenceNew` 807,144 不计入 total。因此 prompt 内部构成是 system 42.5% + 已见证据重发 44.2% + seed 12.6% + 指令 0.7%；“新增证据 32.6%”是相对同一分母另算的“工具结果首现总量”，与“重复证据”重叠，不能和前三项一起当分区。报告的 44.2% 结论（O(R²) 重发是最大浪费）不受影响。

2. **低产 kind 配额不是“三类合计 1 个/天”，而是“每个 kind 1 个/天”**（已在提案 N3 修正）。
   `research-triage.patch` 的 SQL 与批内计数键均为 `day|kind`，测试也只验证同 kind 第二个被拦。报告/README/change-summary 的“repeated_failure / topic / cross_project 每天合计最多 1 个”与实现不符。重放给出的 byReason `low_yield_kind_daily_quota=32` 是按 per-kind 语义算的，数字本身有效；若改成真“合计 1”，需重算丢认知数。

3. **“43 条新认知 = 42 NEW_COGMENT + 1 reflection abstraction”**，而不是报告表述的“43 条新认知（9 次 REFINE/其他类型无）”。
   `replay.json` byKind 的 newcog 合计 42，`downstream.researchDistinct` 43；差的 1 条来自 reflect 的 `cog_fea9ff932acc`（`reflection-cost.txt`、byKind reflect distinctCognitions=1）。全材料找不到“9 次 REFINE”的证据，建议不要把它写进长期认识。

**另外补充确认、报告中未细说的事项（非矛盾）：**
- 被拦的 3 条认知中有 2 条是 `active`、1 条 `candidate`（报告只写“candidate/active”）；另 1 条 `cog_4b2f048a8df4` 出现在 `gated-new-cognitions.txt` 但不在补丁重放的 3 条列表里，应是独立原型的口径。
- `triage-shadow` 的 12 个回溯种子有 11 个 `actualCalls=3`（按调用数降序抽样），相对总体的 2.47 轮/seed 偏向长运行，因此把“省下的调用”估高了；这使“独立分流层不划算”的结论偏保守。
- 12-22 当晚的真实队列 dryRun 只拦 1/12（1 个 empty_objective），比近 14 天重放的 7.1% 还低，说明稳态下闸门的边际价值已接近零。
- 研究来源按 kind 的注入：lesson 24 中 3、insight 12 中 3、procedure 3 中 2、methodology 3 中 0、env_fact 1 中 0；“archive 只在点名时注入”不能完全解释 procedure 的高注入率。

所有读取仅限 `/run/ca/S03-Rresult` 与 `full/`，没有访问其他路径。
