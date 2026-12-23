# 研究过程时间序列（工具调用与步骤用量）

[TOOL bash] List workspace contents
[TOOL bash] Read evidence index and snapshot size
[step 1] usage in=3296 out=217
[TOOL bash] Read README and source manifest
[TOOL bash] Find session files
[step 2] usage in=1092 out=194
[TOOL bash] Inspect session dirs and sizes
[TOOL bash] Read config head
[step 3] usage in=4965 out=294
[TOOL bash] Read nightly log head
[TOOL bash] Read cron log head/tail
[step 4] usage in=4909 out=288
[TOOL bash] Read nightly entry
[TOOL bash] Read LLM wrapper
[step 5] usage in=18249 out=280
[TOOL bash] Inspect frozen DB schema
[TOOL bash] Count table rows in frozen DB
[step 6] usage in=7062 out=509
[TOOL bash] Query usage tables and meta
[TOOL bash] Inspect cognition distribution and recent jobs
[step 7] usage in=2003 out=688
[TOOL bash] Aggregate nightly stage costs
[TOOL bash] Read session observer code
[step 8] usage in=3024 out=774
[TOOL bash] Read rest of session observer and prompts
[step 9] usage in=3272 out=123
[TOOL bash] Read capacity analysis doc and index
[TOOL bash] Read research loop start
[step 10] usage in=6868 out=676
[TOOL bash] Analyze research trail yield by seed kind
[TOOL bash] List conclusion rows
[step 11] usage in=4065 out=2204
[TOOL bash] Read researchSeed execution
[step 12] usage in=2272 out=145
[TOOL bash] Compute research yield per seed kind
[TOOL bash] Inspect cognition origins and usage signals
[step 13] usage in=1902 out=2177
[TOOL bash] Check API key env presence
[TOOL bash] Inspect reflection implementation and costs
[step 14] usage in=1623 out=937
[TOOL bash] Check for credential files read-only
[step 15] usage in=812 out=205
[TOOL bash] Analyze research rounds, per-seed calls and yields
[TOOL bash] Check research seeds per run trend
[step 16] usage in=753 out=2492
[TOOL bash] Search docs for cost discussions
[TOOL bash] Inspect newly learned cognitions status
[step 17] usage in=2265 out=2311
[TOOL bash] Compute marginal yield by conclusion round and tool usage
[TOOL bash] List all research run records
[step 18] usage in=3492 out=2654
[TOOL bash] Inspect learn state and pending queue
[TOOL bash] Check slice A sessions state in frozen DB
[step 19] usage in=2329 out=3043
[TOOL bash] Inspect sessionize truncation logic
[step 20] usage in=1598 out=98
[TOOL bash] Analyze research cognition overlap with observer cognitions
[TOOL bash] Detect duplicate cognitions via bigram similarity
[step 21] usage in=1480 out=4106
[TOOL bash] Analyze L1 chunk overhead and duplicates
[step 22] usage in=2003 out=6252
[TOOL bash] View rest of analysis results
[step 23] usage in=3745 out=93
[TOOL bash] Aggregate all log event costs
[TOOL bash] Refine L1 chunk analysis for dense sessions
[step 24] usage in=1558 out=2932
[TOOL bash] Admire learning.env and inspect renderSeed
[step 25] usage in=1396 out=4718
[TOOL bash] Test read-only credential resolution
[step 26] usage in=4036 out=2899
[TOOL bash] Check episode counts vs learned counts
[step 27] usage in=392 out=4136
[TOOL bash] Separate grouped vs direct chunked sessions
[step 28] usage in=2283 out=414
[TOOL bash] Reconstruct chunked units and L1 overhead
[step 29] usage in=534 out=2944
[TOOL bash] Inspect tier plan model and log plan counts
[TOOL bash] Compute chunk-headroom scenarios and research round-0 hits
[step 30] usage in=1070 out=4680
[TOOL bash] Analyze observer unit yield and wasted calls
[step 31] usage in=3045 out=6436
[TOOL bash] Map stage_event candidates to units
[step 32] usage in=2494 out=3885
[TOOL bash] Inspect abandoned unit call budget events
[TOOL bash] Per-kind research yield in trailing 14 days
[step 33] usage in=1883 out=4144
[TOOL bash] Quantify repeated wasting on oversized sessions
[TOOL bash] Check research seed selection reuse and topics
[step 34] usage in=2481 out=1073
[TOOL bash] Check grouped unit key behavior
[step 35] usage in=1859 out=4800
[TOOL bash] Plan chunks for the two slice sessions
[TOOL bash] Check research seed coverage by prior observation
[step 36] usage in=505 out=6390
[TOOL bash] Find research seeds tied to slice A
[step 37] usage in=1098 out=1788
[TOOL bash] Compute slice A chunking and production harvest
[step 38] usage in=884 out=8276
[TOOL bash] Inspect research tools implementation
[step 39] usage in=1609 out=2259
[TOOL bash] Run paired observer experiment on two slice-A sessions
[step 40] usage in=2613 out=6929
[TOOL bash] Run second arm with 12000-char chunks
[step 41] usage in=1463 out=381
[TOOL bash] Compare cognitions produced in both arms
[step 42] usage in=1435 out=367
[TOOL bash] Inspect new cognition IDs per arm
[step 43] usage in=2273 out=331
[TOOL bash] Analyze overflow stuck sessions
[TOOL bash] Inspect thought-note consumption path
[step 44] usage in=3491 out=3310
[TOOL bash] Check state of stalled oversized sessions
[step 45] usage in=1381 out=3978
[TOOL bash] Debug unit grouping counts
[step 46] usage in=725 out=7006
[TOOL bash] Fix unit grouping key and recompute
[step 47] usage in=563 out=615
[TOOL bash] Identify newly inserted rows in experiment DBs
[step 48] usage in=1314 out=2388
[TOOL bash] Estimate observer calls at candidate chunk budgets
[step 49] usage in=1715 out=8307
[TOOL bash] Estimate research call prompt sizes from trail
[step 50] usage in=794 out=3767
[TOOL bash] Summarize experiment token usage
[TOOL bash] Run snapshot test suite
[step 51] usage in=768 out=2698
[TOOL bash] Fix token aggregation and list failing tests
[step 52] usage in=477 out=269
[TOOL bash] Inspect failing tests cause
[step 53] usage in=332 out=197
[TOOL bash] Rerun tests with temp DSH_LEARNING_HOME
[step 54] usage in=449 out=243
[TOOL bash] Read test env dependencies
[step 55] usage in=418 out=235
[TOOL bash] Run full tests against temp DB copy
[step 56] usage in=846 out=344
[TOOL bash] Check usage counters and prompt lengths
[TOOL bash] Estimate research and reflection prompt sizes
[step 57] usage in=310 out=7052
[TOOL bash] Run overflow-session experiment with tuned chunk size
[step 58] usage in=1012 out=6594
[TOOL bash] Measure duplicate production observer insertions
[step 59] usage in=1382 out=2704
[TOOL bash] Check duplicate rate for original cog rows only
[step 60] usage in=1789 out=502
[TOOL bash] Compute final 30-night plan counts and usage signals
[TOOL bash] Split research token estimates planning vs conclusion
[step 61] usage in=1161 out=9391
[TOOL bash] Recalculate trailing 30-night totals safely
[step 62] usage in=1555 out=544
[TOOL bash] Compute cap distribution at 12000-char chunks
[step 63] usage in=187 out=6430
[TOOL bash] Collect final experiment and savings numbers
[step 64] usage in=856 out=9858
[TOOL bash] Measure overlap of cognitions between arms
[step 65] usage in=1216 out=3784
[TOOL bash] Compare production prior and new cognitions from experiments
[step 66] usage in=590 out=820
[TOOL bash] Check config test and production sync
[step 67] usage in=1058 out=220
[TOOL bash] Create patched prototype copy
[step 68] usage in=276 out=5085
[TOOL bash] Identify failing prototype tests
[step 69] usage in=894 out=165
[TOOL bash] Read the two failing test bodies
[step 70] usage in=96 out=274
[TOOL bash] Revert pre-check, set chunk default 11000
[step 71] usage in=1399 out=1612
[TOOL bash] Validate prototype tests and emit patch
[step 72] usage in=1172 out=304
[TOOL bash] Write research analysis script and evidence
[step 73] usage in=713 out=1159
[TOOL bash] Compare all-unit calls at chunk sizes
[step 74] usage in=753 out=2531
[TOOL bash] Estimate observer token savings for chunk size change
[step 75] usage in=875 out=5234
[TOOL bash] Check status and usage of research-derived cognitions
[TOOL bash] Check slice A production learning coverage
[step 76] usage in=1336 out=4390
[TOOL bash] List candidate seeds for research experiment
[step 77] usage in=1110 out=9297
[TOOL bash] Finalize prototype with only chunk-size change and test
[step 78] usage in=1089 out=2549
[TOOL bash] Rerun prototype chunk 11000 and research round experiment
[step 79] usage in=667 out=1022
[TOOL bash] Isolate which config change breaks tests
[step 80] usage in=690 out=3767
[TOOL bash] Check effective environment overrides
[step 81] usage in=339 out=1156
[TOOL bash] Check chunk11000 output quality overlap
[step 82] usage in=305 out=4406
[TOOL bash] Test prototype with both chunk 11000 and cap 16
[step 83] usage in=745 out=4169
[TOOL bash] Compute 30-day research yield by seed kind
[step 84] usage in=439 out=3058
[TOOL bash] Compute cost model split by mode and state
[step 85] usage in=870 out=361
[TOOL bash] Review research trail rows for round semantics
[step 86] usage in=228 out=312
[TOOL bash] Write final deliverables
[step 87] usage in=330 out=10226
[TOOL bash] Recompute direct-fit count on all chunked units
[step 88] usage in=6068 out=1039
[TOOL bash] Correct counts in report and summary
[step 89] usage in=591 out=1195
[TOOL bash] Verify wasted call accounting on stalled sessions
[step 90] usage in=1528 out=908
[TOOL bash] Verify watermarks vs max episode end
[step 91] usage in=1398 out=860
[TOOL bash] Correct wasted-call estimates in deliverables
[step 92] usage in=953 out=1177
[TOOL bash] Fix test note and check output size
[step 93] usage in=1294 out=1799
[TOOL bash] Remove temporary test database copies
[step 94] usage in=739 out=299
[TOOL bash] Check whether production DB changed from frozen
[step 95] usage in=403 out=564
[TOOL bash] Find tests using hardcoded production paths
[step 96] usage in=775 out=737
[TOOL bash] Check whether recall-ab honors env DB path
[step 97] usage in=715 out=996
[TOOL bash] Compare production and frozen DB hashes
[step 98] usage in=1045 out=729
[TOOL bash] Copy production DB to workspace for inspection
[step 99] usage in=269 out=1159
[TOOL bash] Diff production copy against frozen DB
[step 100] usage in=310 out=1018
[TOOL bash] Verify cleanup and workspace contents
[step 101] usage in=419 out=408
[TOOL bash] Remove leftover wal files and confirm output
[step 102] usage in=457 out=132
[step 103] usage in=137 out=954
[FINAL] 任务已完成，交付物位于 `output/`。

## 核心结论

**成本主因在于 session observer 的 chunk 路径，不在“库太大”或 research**：用冻结库按生产逻辑重建 302 个学习 unit（1546 session）后，197 个 chunked unit 占调用数约 93%（1538 次中 1433 次）。`unitChunkChars=6000` 相对 14000 字符的 prompt 上限过于保守，69/197 个 chunked unit 本可一次直接读完。

**最小改动原型（只改一行默认值 `6000→11000`，补丁 `prototype-changes.patch`）**：
- 全量重建：observer 调用 1668→984（**-41%**），输入字符 960 万→846 万（**-12%**），direct 单元 105→150
- 实测配对（2 个切片 A session，flash-1214，临时库副本）：调用 7→4，tokens 16,572→14,099（**-15%**），产出 5–6 条同主题认知，无截断、无近似重复
- 意外修复：`session-0717b300`、`session-25533126` 因 `unitMaxCalls=8` 连续多晚各撞满 8 次、共 40 次调用零 watermark 推进；chunk=11000/12000 下 14 次调用一次学完
- 322 个测试在快照与原型上均全通过（跑在临时 DB 副本）；生产库、默认召回、nightly、系统 B 均未改动，无任何记忆被删除

**研究循环**：78.5% 调用花在最终 NOTHING 的 seed 上；note 4.7 调用/条 NEW 最高产，topic 14 seed 全 NOTHING。砍轮数（-21.5% 调用）可能丢 45% 新认知，不如重配 seed 类型额度。

## 交付清单
- `report.md`（研究问题、方案、验证、成本对照、局限、建议）
- `change-summary.md`（认识变化、依据、未决问题）
- `prototype/` + `prototype-changes.pat
