# 认识变化摘要

**实际获得的认识**

1. 长期学习的主要成本在 session observer 的 **chunked（L1 压缩）路径**：用冻结库重建的 302 个 unit 中，197 个 chunked unit 占 65% 的 unit、73% 的 session，却占约 93% 的 observer 调用（1538 次中的 1433 次）。原先容易把成本归因于"研究循环"或"库太大"；数据表明 observer 的 chunking 才是第一成本源。
2. **chunk 阈值和 prompt 上限不匹配**：6000 字符的 `unitChunkChars` 对应 14000 字符的 prompt 上限；197 个 chunked unit 中有 69 个本可一次直接读。把阈值提到 11000，重建调用 -41%、输入字符 -12%，实测配对（2 个 session）调用 7→4、tokens 16.6k→14.1k，产出 5–6 条认知且无截断、无近似重复。
3. **`unitMaxCalls=8` 造成的不是单纯浪费，而是学习停摆**：`session-0717b300`（42 集）12-17 撞满 8 次上限，`session-25533126`（52 集）12-18~12-21 连续四晚各撞满 8 次，共 5 个 unit cap × 8 = 40 次调用没有任何 watermark 推进（且 4 晚伴随 call_budget 提前耗尽）。chunk 提到 11000/12000 后，两者 14 次调用一次学完。此前把"unit cap 是安全阀"当作纯保护；现在看它同时是 silent failure 源。
4. **research 的产出率高度依赖 seed 类型**：note 4.7 调用/条 NEW、open_sample 11.0、unexplained_failure 25.6、repeated_failure 44，topic 14 个 seed 全部 NOTHING（33 次调用）；78.5% 的 research 调用花在最终 NOTHING 的 seed 上。"砍 round 数"（3→2 次调用）会省 21.5% 但可能丢 45% 的新认知（19/42 在第 3 次调用才出现），不是好杠杆；应重配 seed 额度并暂停零产的 topic。
5. 生产**没有 token 计量**（`model_call` 空表），"调用次数"是唯一可靠账本；这次用实测 chars/token=2.6 做了估算，并明确标注了不确定度。

**原判断变化**

- 原以为"容量上限/重复记忆"是主要问题；实测重复确实存在（近 289 条 cog_ 中 10% bigram>0.5 近似重复，含导入行 20%），但它不直接消耗学习调用，优先级低于 chunk 路径与卡死问题。
- 原以为 `unitMaxCalls` 只是成本保险；现在认为它需要和"计划调用数"联动，否则会制造永久 pending。
- 原以为研究循环"做得越多学得越多"；现在按 seed 类型的产出率看，应做少而准的分配。

**主要依据**

`output/evidence/analysis.json`、`units.json`、`cost-model.json`、`research-replay.json`；`output/experiment/` 下 3 个臂的 meter/实验输出；`output/prototype-changes.patch`；322 个测试在临时库上全通过。

**未决问题**

1. chunk=11000 对学习**质量**的影响只做了 2 个 session 的配对验证，需要 ≥20 个 session 的 A/B。
2. 无有效 recall/采用信号（`effective_count=0`），无法度量"长期价值"。
3. 预算感知的跳过逻辑与现有两个测试的语义冲突（它们要求"超限 unit 留待下一晚"），需要产品决策：是跳过并延后，还是保留现状只靠调大 chunk 缓解。
4. `topic` 研究是否该彻底停用、`repeated_failure` 份额是否应转给 `open_sample`，需要一周的 seed 配比 A/B。
