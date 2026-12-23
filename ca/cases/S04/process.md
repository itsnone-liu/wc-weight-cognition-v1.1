# 研究过程时间序列（工具调用与步骤用量）

[TOOL bash] Inspect workspace layout and materials
[TOOL bash] List evidence and data files
[step 1] usage in=4064 out=229
[TOOL bash] Read slice README and list snapshot/sessions
[TOOL bash] Read snapshot READMEs and diff size
[step 2] usage in=697 out=227
[TOOL bash] Read nightly entry, config, package
[TOOL bash] Inspect frozen nightly logs
[step 3] usage in=7255 out=351
[TOOL bash] Inspect database schema and row counts
[TOOL bash] Read latest docs on capacity and plans
[step 4] usage in=26455 out=523
[TOOL bash] Inspect schema for main tables
[TOOL bash] Read keys and cognition distributions
[step 5] usage in=3072 out=326
[TOOL bash] Read rest of llm client and stage events
[TOOL bash] Read observe-session and research budgets
[step 6] usage in=3365 out=256
[TOOL bash] Read research loop
[step 7] usage in=3746 out=514
[TOOL bash] Analyze nightly stage usage and yields
[step 8] usage in=3825 out=2059
[TOOL bash] Query research yields and cognition statuses
[TOOL bash] Research trail by seed kind/time
[step 9] usage in=2558 out=1416
[TOOL bash] Count research seeds and yields
[TOOL bash] Read A1 evidence and pilot docs
[step 10] usage in=1799 out=600
[TOOL bash] Read research loop execution code
[step 11] usage in=5002 out=1242
[TOOL bash] Analyze research call costs and cognition origins
[TOOL bash] Inspect cognition structure and content sizes
[step 12] usage in=3234 out=450
[TOOL bash] Inspect stage events and session learned mapping
[TOOL bash] Run existing test suite
[step 13] usage in=1034 out=3969
[TOOL bash] Find experiment hooks in snapshot
[TOOL bash] Identify failing baseline tests
[step 14] usage in=2636 out=1121
[TOOL bash] Check available model endpoint credentials
[TOOL bash] Inspect session slices and stage costs
[step 15] usage in=1067 out=847
[TOOL bash] Inspect credential refs and session logs
[TOOL bash] Find session IDs in frozen DB
[step 16] usage in=1037 out=465
[TOOL bash] Read sessionize module
[TOOL bash] Read session observer LLM prompt and parse gates
[step 17] usage in=833 out=1642
[TOOL bash] Check learning outputs for slice sessions
[step 18] usage in=2780 out=3102
[TOOL bash] Analyze research conclusion by round
[step 19] usage in=4614 out=1484
[TOOL bash] Read research tools and prompt rendering
[step 20] usage in=1093 out=2738
[TOOL bash] Read candidate gate and dedupe logic
[TOOL bash] Check duplicate cognitions measures
[step 21] usage in=2301 out=2761
[TOOL bash] Find produce stage logic and outputs
[step 22] usage in=3423 out=218
[TOOL bash] Check environment and pending backlog stats
[step 23] usage in=304 out=2289
[TOOL bash] Read experiment plan and shared materials
[step 24] usage in=1047 out=114
[TOOL bash] Read shared isolation notes and amendments
[step 25] usage in=4323 out=181
[TOOL bash] Compare shared data and check manifest
[step 26] usage in=2144 out=217
[TOOL bash] Read reflection implementation
[step 27] usage in=2709 out=3132
[TOOL bash] Read reflection execution tail
[step 28] usage in=2651 out=100
[TOOL bash] Quantify reflection frequency and yields
[TOOL bash] Quantify candidate funnel
[step 29] usage in=2354 out=5401
[TOOL bash] Check own token usage so far
[step 30] usage in=2354 out=2091
[TOOL bash] Extract step_end usage from event log
[step 31] usage in=650 out=262
[TOOL bash] Create and run offline cost/yield analysis
[step 32] usage in=481 out=9396
[TOOL bash] View rest of analysis output
[step 33] usage in=4400 out=211
[TOOL bash] Look for baseline measurement logs in shared dirs
[step 34] usage in=515 out=2196
[TOOL bash] Compute conditional yields and dry-run material sizes
[step 35] usage in=613 out=4737
[TOOL bash] Inspect dry-run material sizes across modules
[step 36] usage in=1298 out=226
[TOOL bash] Check own step count
[step 37] usage in=540 out=493
[TOOL bash] Write report, change summary, resources and README
[step 38] usage in=222 out=6655
[TOOL bash] Reconcile trail calls vs log calls and distinct findings
[step 39] usage in=5318 out=1139
[TOOL bash] Recompute correct seed-run yield stats
[step 40] usage in=682 out=1422
[TOOL bash] Fix grouping bug and regenerate evidence
[step 41] usage in=1522 out=2051
[TOOL bash] Rewrite analysis with contiguous run grouping and rerun
[step 42] usage in=1362 out=4122
[TOOL bash] Separate reflect stage from research seed kinds
[step 43] usage in=4792 out=2676
[TOOL bash] Check how reflection is recorded in trail
[step 44] usage in=2454 out=895
[TOOL bash] Check current own call count
[step 45] usage in=631 out=643
[TOOL bash] Rewrite report and summary with corrected numbers
[step 46] usage in=372 out=4398
[TOOL bash] Fix report typos and polish wording
[step 47] usage in=3859 out=554
[TOOL bash] Update resources and verify deliverable consistency
[step 48] usage in=617 out=671
[TOOL bash] Check findings status details
[step 49] usage in=437 out=657
[TOOL bash] Correct findings mapping and verify files
[step 50] usage in=591 out=401
[step 51] usage in=2043 out=678
[FINAL] 交付物已写入 `output/`：

- **`report.md`** — 研究报告：问题、证据、方案、成本对照、局限、后续建议
- **`change-summary.md`** — 认识变化摘要
- **`resources.md`** — 本运行模型/token 概览
- **`experiments/analyze_cost.py` + `experiments/README.md`** — 可复现的只读成本/产出分析脚本与运行方式（`python3 output/experiments/analyze_cost.py`）
- **`evidence/`** — 脚本产物（阶段调用数、按种子类型的产出率、轮次分布、门控回溯、认知状态等 JSON 与 stdout）

核心结论（全部由冻结库/日志只读重算）：

1. **成本结构与可度量性**：38 个 nightly 共 1310 次调用（observe 47%、research 45%，最近 10 晚 research 占 52%）；生产 `model_call` 表 0 行、日志无 token 计数——目前无法按 token 计量研究成本。
2. **种子来源产出率差 4.9 倍**：`note` 线索 53.1%（4.7 次调用/新认识）vs `unexplained_failure` 11.8%（23.0 次）vs `topic`/`cross_project` 0 产出；同时 75 条 pending 线索在排队。
3. **两个直觉省法被否掉**：砍研究轮次会丢 52% 的新认识（26/50 在第二轮工具后形成，且第一轮均有命中）；按 10% 产出率门控会停掉失败种子并丢 8% 新认识。
4. **可安全落地的部分**：只停投历史 0 产出的 `topic`，回溯省 research 调用 6.5%（全部调用 3.2%），**0 条新认识损失**；更大空间在启用 token 计量与按边际产出重排种子额度（未前瞻验证）。

未修改生产库、默认召回、nightly 或系统 B，未物理删除记忆；冻结库 sha256 与 shared 一致。任务时间/预算上：未调用模型端点做实验，宿主事件流显示本运行 46 步
