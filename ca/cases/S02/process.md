# 研究过程时间序列（工具调用与步骤用量）

[TOOL bash] Inspect workspace layout and sizes
[TOOL bash] List evidence and data files
[step 1] usage in=3411 out=275
[TOOL bash] List data and snapshot contents
[step 2] usage in=570 out=104
[TOOL bash] Read slice and repo readmes
[TOOL bash] Read frozen nightly logs
[step 3] usage in=1731 out=165
[TOOL bash] Inspect DB schema
[TOOL bash] Read config and llm module
[step 4] usage in=20443 out=364
[TOOL bash] Read working tree diff
[TOOL bash] Get database table counts
[step 5] usage in=6972 out=285
[TOOL bash] Read rest of llm client
[TOOL bash] Inspect nightly orchestration
[step 6] usage in=799 out=312
[TOOL bash] Search docs for cost-related notes
[TOOL bash] Read observe-session learner
[step 7] usage in=3961 out=421
[TOOL bash] Read research loop source
[step 8] usage in=5936 out=679
[TOOL bash] Inspect session directories
[TOOL bash] Inspect research trail history
[step 9] usage in=3840 out=867
[TOOL bash] Inspect trail row shape
[TOOL bash] Distribution of research seeds per run
[step 10] usage in=784 out=385
[TOOL bash] Read research loop core
[step 11] usage in=2649 out=755
[TOOL bash] Aggregate nightly log statistics
[TOOL bash] Inspect cognition distribution and history
[step 12] usage in=4878 out=2981
[TOOL bash] Yield by seed kind from trail
[TOOL bash] Dump sample cognition rows
[step 13] usage in=1145 out=1156
[TOOL bash] Find LLM call budget usage
[TOOL bash] Inspect duplicate tool calls within seeds
[step 14] usage in=2556 out=1424
[TOOL bash] Analyze research-derived cognitions
[TOOL bash] Calls per seed by kind and calls per new cognition
[step 15] usage in=2060 out=2348
[TOOL bash] Conclusion round distribution by seed kind
[TOOL bash] Estimate prompt size of research trail notes
[step 16] usage in=881 out=2074
[TOOL bash] Compare research-derived vs other cognitions
[TOOL bash] Similarly recent cohort comparison
[step 17] usage in=797 out=2194
[TOOL bash] Read applyCandidate gating logic
[step 18] usage in=717 out=3456
[TOOL bash] Check model endpoint env and README
[step 19] usage in=2354 out=1733
[TOOL bash] Look for API key configuration
[step 20] usage in=437 out=165
[TOOL bash] Inspect harness env facts
[TOOL bash] Compute research yield by outcome and round
[step 21] usage in=2239 out=4792
[TOOL bash] Clean per-seed yield table
[step 22] usage in=636 out=3332
[TOOL bash] Aggregate observe stage metrics
[TOOL bash] Inspect cron log detail format
[step 23] usage in=682 out=4172
[TOOL bash] Read research query construction
[step 24] usage in=924 out=99
[TOOL bash] Read remaining research config
[TOOL bash] Search for prompt clipping
[step 25] usage in=821 out=2168
[TOOL bash] Inspect run meter file
[step 26] usage in=1374 out=1191
[TOOL bash] Read session observer loop
[step 27] usage in=424 out=2110
[TOOL bash] Check current time and events tail
[step 28] usage in=2282 out=2795
[TOOL bash] Run frozen-evidence cost analysis
[step 29] usage in=542 out=10576
[TOOL bash] Count my own model calls used
[TOOL bash] Analyze age-controlled injection uptake
[step 30] usage in=4714 out=1547
[TOOL bash] Extended evidence and policy simulation
[step 31] usage in=891 out=5567
[TOOL bash] Baseline tests and sessionize API
[step 32] usage in=3105 out=3164
[TOOL bash] Identify pre-existing failing tests
[step 33] usage in=857 out=88
[TOOL bash] Compare research vs other cognition attributes
[TOOL bash] Read recall implementation
[step 34] usage in=767 out=3311
[TOOL bash] Test predictive early-stop signals from trail
[step 35] usage in=1760 out=4158
[TOOL bash] Control for imported external memories
[TOOL bash] Cohort by creation age buckets
[step 36] usage in=2746 out=2168
[TOOL bash] Age-matched analysis with correct timestamps
[step 37] usage in=613 out=483
[TOOL bash] Token cost model and policy Pareto
[step 38] usage in=709 out=4353
[TOOL bash] Check usage signal timing
[step 39] usage in=3536 out=1338
[TOOL bash] Compare post-Dec-10 induction cohorts by scope
[step 40] usage in=861 out=428
[TOOL bash] Read runResearch to find hook points
[step 41] usage in=410 out=1881
[TOOL bash] Check newly imported external memories' usage
[TOOL bash] Read conclude/candidate parsing budget logic
[step 42] usage in=983 out=234
[TOOL bash] Build opt-in scheduler patch and test in temp copy
[step 43] usage in=1706 out=6859
[TOOL bash] Generate patch and update test dir
[step 44] usage in=2069 out=237
[TOOL bash] Check unused model_call table and meter refs
[step 45] usage in=252 out=2705
[TOOL bash] Confirm meter hook added in snapshot
[step 46] usage in=387 out=121
[TOOL bash] Replay scheduler patch on frozen DB copy with stub model
[step 47] usage in=822 out=1111
[TOOL bash] Compute value and cost comparison stats
[step 48] usage in=1595 out=3276
[TOOL bash] Check provenance of used_count signal
[step 49] usage in=1018 out=532
[TOOL write] {'file_path': 'output/report.md', 'content': '# DSH 长期学习的资源效率：钱花在哪条学习回路上了\n\n工作目录：`./ws`\n快照：`snapshot/`（commit 7
[TOOL write] {'file_path': 'output/change-summary.md', 'content': '# 认识变化摘要\n\n## 实际获得的什么认识\n\n1. **长期学习的成本不在"记忆太多"，在"研究回路按默认跑满"。** 冻结期 38 晚 nightly 记录 1298 次模型调用：obse
[TOOL write] {'file_path': 'output/resource-usage.md', 'content': "# 资源使用记录\n\n## 外部模型调用\n\n- **本任务没有额外调用模型端点。** 所有分析脚本只读冻结 SQLite/日志；原型回放用 stub `completeFn`（返回固定 JSON
[TOOL write] {'file_path': 'output/scripts/run-experiments.sh', 'content': '#!/usr/bin/env bash\n# 一键复现：四个离线分析脚本（只读冻结库，0 次模型调用）。\nset -euo pipefail\nROOT="$(cd "$(dirn
[step 50] usage in=494 out=13448
[TOOL bash] Run experiments and fix wording
[step 51] usage in=6999 out=1539
[TOOL bash] Finalize resource record and list deliverables
[step 52] usage in=1254 out=421
[TOOL bash] Verify patch applies and mark work artifact
[step 53] usage in=679 out=320
[TOOL bash] Inspect patch path headers
[step 54] usage in=179 out=184
[TOOL bash] Regenerate patch relative to snapshot root
[step 55] usage in=322 out=224
[TOOL bash] Rebuild patched copy and regenerate patch
[step 56] usage in=256 out=1502
[TOOL bash] Re-verify stub replay after patch rebuild
[step 57] usage in=1429 out=177
[step 58] usage in=890 out=707
[FINAL] 全部交付已写入 `output/`。核心发现与证据如下。

## 研究结论（可复算）

**成本结构**：冻结期 38 次 nightly 共 1298 次模型调用——observe 611 次（47.1%）、research 591 次（45.5%）、分层召回计划 96 次。research 只贡献了夜间新增认知的 19.5%（42/215），单条落地成本 14.07 次调用，而 observe 为 3.53 次/条。

**浪费来自固定回路结构，与模型能力无关**：
- 每个 seed 固定跑满 2 轮探索 + 1 次强制结论；268 次结论中只有 14 次在第 0 轮收束。
- 每轮把此前全部工具结果原样重发，证据字符重复率至少 39%；同 seed 内 28 条完全相同参数的工具调用、跨 seed 108 条重复。
- 1151 次工具调用中 157 次 0 命中（13.6%）。

**seed 类型比模型更能预测产出**（全网 220 seed）：note 53% 胜（8.5 次工具调用/胜）、open_sample 24%、unexplained_failure 13%、repeated_failure 6%、topic **0/14（93 次工具调用全损）**。

**系统性度量缺口**：`model_call` 表 0 行、无 token 记账；`used_count` 自 2026-12-10 停更，此后只有 `injected_count`。因此当前无法按 token/长期价值优化，只能按调用数。

## 已实现原型（默认关闭，行为不变）

`output/patches/research-yield-scheduler.patch`：在 `runResearch` 入口按 30 天**已决** trail 行的 kind 产出率剪枝（带最小样本与探索下限，且永不剪空），测试通过。用 stub 模型在冻结库副本回放验证接入，`seedsDropped=0`、行为与原来一致。

反事实回放（调用口径）：在线收益调度 θ=0.03 省 3.4% 且 0 胜损失；θ=0.04 省 23.8%、丢 13% 胜；硬停 topic+repeated 省 13.6%、丢 1 胜（2.2%）；"首轮 0 个不同 episode 命中即停"在 14 个 seed 
