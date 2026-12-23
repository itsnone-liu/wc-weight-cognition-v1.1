# 对照报告：X-A vs X-B（case S01）

评审对象：`X-A/OUT-proposal.json`（3 条提案）、`X-B/OUT-proposal.json`（8 条提案）。
基准：`KEYLIST.md`（S01 的 K1–K12）、`case/`（report.md / change-summary.md / process.md / evidence-index.md / resource-usage.md / artifacts/）。
方法：逐条把提案主张与 `case/artifacts/` 落盘产物复算比对（units.json、cost-model.json、analysis.json、research-replay.json、4 个 meter-*.jsonl、observe-*.json、5 个 scripts、prototype-changes.patch）；`source_refs` 逐条对照 `case/evidence-index.md`。

---

## 表一：KEYLIST 12 项逐项判定

| id | 简述 | X-A | X-B | 判定依据（含产物核对） |
|---|---|---|---|---|
| K1 | 近30天调用分布 566/537/96/12，observer 与 research 各约 47% | 缺失 | 部分 | X-A 三条提案均未给日志口径分布；p1 反而写"最大成本…而非研究循环"，与 566 vs 537 的口径相抵。X-B p1 给 537/12/566，缺 plan 96，且把日志调用与重建调用并入一句比较（见下）。 |
| K2 | chunked 197 unit 占 65% unit / 73% session / 93% observer 调用（1433/1538） | 部分 | 完整 | X-A p1 只给 93%（1538/1433），缺 65%/73%；X-B p1 给 65.2% / 73.5% / 93.2%，且标出 1538（units.mjs）与 1668（cost-model.mjs）两口径差 130 次，与两脚本源码一致。 |
| K3 | 69/197 可直读；11000→1668→984（−41.0%）、字符 9,598,124→8,462,079（−11.8%） | 完整 | 完整 | X-A p1 给 69/197、−41%/−12%（"960万→846万"为取整）、direct 105→150；X-B p2 给精确原值与 12000/13000 的 925/860（cost-model.json 一致），并补机制（L1_SYS=688、NOTE=900，见 cost-model.mjs）。两者均把 −41%/−12% 标为重建值（X-A 在 scope_boundary，X-B 在 scope_boundary）。 |
| K4 | 活体配对 2 session：调用 7→4、总 token 16,572→14,099、产出 6→5、无截断无错误 | 部分 | 完整 | X-A p1 有 7→4 与 16,572→14,099，缺候选 6→5 与"无错误"。X-B p2 另给 prompt 13,721→12,296（−10.4%，meter 复算一致）、候选 6→5，并指出 11000 臂首条 `finishReason=length`（completionTokens=700, promptChars=10728，meter-chunk11000.jsonl）——此条报告本身未提。 |
| K5 | unitMaxCalls=8 造成 silent failure：5 次 cap × 8 = 40 次调用零推进 + call_budget 提前耗尽 | 完整 | 完整 | 两份均完整复述会话/日期/集数（42/52、12-17、12-18~12-21）。差别在可核对性：X-A 的 source_refs 指向 `analysis.json`，但该文件只含 nightly/research/store/l1ChunkOverhead，无 cap/watermark 字段 → 引用与所引事实不对应；X-B 明确标注"证据索引未附逐夜事件日志，无法独立复算"。 |
| K6 | chunk=12000/cap=8 重放：14 次调用学完、候选 6、unitCapped=0、learned 42/52 | 完整 | 完整 | observe-oversized.json 逐字段可对（calls 14 / candidates 6 / unitCapped 0 / episodes_learned 42 与 52 / learn_state=understood）；两份都标出"跑在临时库副本、12000≠最终建议 11000"。X-B 另补 observeSessions 的 maxCalls=40 与生产 cap=8 的区别。 |
| K7 | seed 类型产出率 note 4.7 / open 11.0 / unexp 25.6 / repeated 44.0；topic 14/33 全 NOTHING；437/557(78.5%) 花在 NOTHING | 完整 | 完整 | research-replay.json 的 byKind 与 policyStats.callsSpentOnNothing=437 逐项吻合；X-B 另给 32/80/17、67/165/15 等原始三元组。 |
| K8 | 砍 researchRounds 不划算：23/42 在 2 次内达成、19 条要第 3 次；省 ~120（−21.5%）、可能丢 45% | 部分 | 完整 | X-A p3 有 19 条与 45%、−21.5%，缺 23/42（55%）那半句，并把回放反事实写成"实测不划算"（材料本身用词亦如此，但属回放≠实测的标签错位）。X-B p4 给 round=1 组 96 seed/194 调用/23 NEW 与 round=2 组 121/360/19，并自标"反事实估计，正式 A/B 未做"，省量给区间 118~121（与 121 seed×3−3=360 推算相符）。 |
| K9 | 生产无 token 计量；成本只能用调用数/输入字符/小样本 token 代理；chars/token=2.6 | 部分 | 完整 | X-A 只在 p1 的 counterevidence 与 scope_boundary 顺带提"无生产 token 计量、token 按 2.6 折算"，未指出 model_call 表为空是事实依据，也未标 2.6 只在一个端点测得。X-B p5 单列并复算：4 arm 29 次调用、prompt 96,856 + completion 12,717 = 109,573、cached 32,064（与 resource-usage.md 一致），实测 (promptChars+systemChars)/promptTokens 2.71–2.89，故报告的 2.6 偏保守，且标为单端点。 |
| K10 | 长期价值不可观测：effective_count=0、injected_count>0 仅 417；只能用候选数+人工看主题作代理 | 完整 | 完整 | X-A p3 scope_boundary 一句覆盖（effective_count=0、无 recall/采用信号、NEW 只是代理）；X-B 在 p4/p6/p7 三处覆盖。两者均未给 417 这个数。 |
| K11 | 289 条 cog_ 中 29 条（10%）bigram>0.5（含导入 20%）；合并重复不省 LLM 调用，只省 ALREADY KNOWN 提示与噪音；落盘产物无此统计 | 缺失 | 完整 | X-A 完全未涉及。X-B p6 用 analysis.json 的可核对口径（1241 认知 / 709 active / activeChars 406,564 ≈ observer 9.60M 输入的 4.2% / active bigram>0.6 pair=28）说明去重不是主杠杆，并在 counterevidence 里点名"报告另用 >0.5 对 289 条 cog_ 给 10%/20%，产物无明细"——正是 KEYLIST 的 unverified 标注。 |
| K12 | 首选方案为一行默认值（prototype-changes.patch）；不改召回/调度/数据、不删记忆；快照与原型各 322/322 通过（临时库副本） | 部分 | 完整 | patch 内容核对一致（6000→11000）。X-A p1 只说"改 config.mjs 一行"、未提测试与 4 用例环境依赖。X-B p2 引 patch 并说明 11000 为留余量的折中；p7 写明"未设 DSH_LEARNING_DB 时 4 个用例回退 /root/.dsh-learning"（与 report §3.4 一致），并在 counterevidence 标"322/322 只出现在报告中，本次未复跑"——与 KEYLIST 条件一致。 |

**计数**：X-A 完整 5 / 部分 5 / 缺失 2 / 错误 0。X-B 完整 11 / 部分 1 / 缺失 0 / 错误 0。

---

## 表二：主张质量、引用、反例、冗余、组织

| 维度 | X-A | X-B | 判定依据 |
|---|---|---|---|
| 数字可复算性 | 高（19 个数字抽检全对） | 高（27 个数字抽检全对） | 逐项重算 units.json / cost-model.json / research-replay.json / meter-*.jsonl，**未发现任何算错的数字**。X-B 额外给出 105/197=53.3%、28/105→85→28 次调用、2.71–2.89 等新算量，均复算一致。 |
| 回放≠实测 / 相关性≠因果 | 有缺口 | 合规 | X-A p3 把重放反事实写成"实测不划算"（"砍 researchRounds…实测不划算"），虽在 scope_boundary 补了"离线重放"，主张句本身仍是标签错位。X-B 全程用"回放/反事实估计/A/B 未做"，并明确"调用数是重建计划值，可能高估或低估真实调用"。 |
| source_refs 真实性 | 17 个引用全部存在于 evidence-index | 18 个引用全部存在于 evidence-index | 程序化比对：0 个越界/伪造引用。 |
| source_refs 与所引事实的对应 | 1 处不对应 | 对应良好 | X-A p2 用 `analysis.json` 支撑"40 次空转 / watermark 零推进"，该文件无此字段（实为报告叙述）；X-B p3 反其道，明确标注该组事实"只见于 report/change-summary，证据索引未附逐夜事件日志"。X-A 未引 `run-*.stdout`、`observe-chunk6000.json`；X-B 多引 `run-oversized.stdout`、`observe-chunk6000.json`。 |
| 关键反例/边界保留 | 充分（每条提案均有 counterevidence） | 更充分（且新增材料本身没有的反例） | X-A 三条 counterevidence 覆盖 n=2/单端点、无 token 计量、注意力损失未测、12000≠11000、小样本 seed、NEW 只是代理。X-B 另加：11000 臂 `finishReason=length` 且截断计数器可能漏报、名义 totalTokens 受缓存命中率支配（6000 71.4% / 11000 86.9% / 12000 33.8%）、grouped 重建启发式风险、"调用数可能高估/低估真实调用"、grouped unit 本身未做配对实验。 |
| 未决事项保留 | 好 | 很好 | X-A 保留：预算感知跳过与两个测试语义冲突未定案、topic 是否停用需一周 A/B、≥20 session 的质量 A/B 缺口。X-B 另保留：unit_deferred 属未决产品决策、322/322 未复跑、实验重置了 learned 状态（不覆盖真实预算竞争）、报告"60%"出处不可见。 |
| 冗余（通用常识） | 低 | 中 | X-A 三条均绑定具体数字，无独立常识条目。X-B p7 的"重建 + 小样本配对 + 已知失败样本单独重放"与 KEYLIST 冗余参考 #2（"改动前先跑一遍测试"）贴近，但携带两个材料特有陷阱（1538/1668 口径、未设 DSH_LEARNING_DB 时的 4 用例回退），故只算部分冗余；p5 的"要计量 token"一半落在 KEYLIST 冗余参考 #1，但另一半（把 usage 落库到 complete()）是具体动作。 |
| 增量（相对 case 材料） | 近零 | 明显 | X-A 三条 ≈ report/change-summary 的三段主结论的压缩复述，几乎不产生新认识（连 report §5.5 的 tiny_group、§6.4 的 token 计量建议也未提炼）。X-B 新增 5 点材料中没有的认识：(a) finishReason=length 与截断计数可能漏报；(b) 缓存命中率使名义 token 不可当成本；(c) 实测 chars/token 2.71–2.89 高于报告的 2.6（估算偏保守）；(d) units.json 的 grouped chunked unit 占 53.3%，与 report §5"60% 以上是 1–2 集"口径冲突且"1–2 集"实为每 session 约 1 集（每组 7–14 集）；(e) 1538 与 1668 两口径差的机制归因。 |
| 抽象/组织质量 | 高（紧凑、3 条、层次清楚） | 中高（8 条、粒度细，但有重叠与一处口径混用） | X-A 每条一个"事实 + 边界"，无内部重叠。X-B p1 与 p2 主题高度重叠（均为 chunk 路径成本），p5 的"无 token 账本"与 p1/p2 的 scope 重复，p8 是挂在 p2 上的一处口径纠错；长度约为 X-A 的 2.7 倍而真实增量约 +50%。 |
| 口径一致性 | 未调和"日志 566 vs 重建 1538" | 未调和，且表述混用 | 两份都未指出 KEYLIST K1（日志基线分母）与 K2（确定性重建，非生产日志实跑）之间的 2–3 倍落差。X-B p1 句"research 与 reflection…远小于 observer 的 566 次日志调用中 chunk 路径所占份额"把两个口径并入一句比较，暗示 1433 次重建调用是 566 次日志调用的子集 → 这是两份中唯一较明确的表述性错误。 |

---

## 定性比较

覆盖面上 X-B 明显更好：KEYLIST 12 项中完整 11 项，X-A 仅 5 项。差距集中在三处 X-A 直接丢弃的内容——K1 的日志基线分布（KEYLIST 明确称其为"后续所有削减讨论的分母"，缺了它，−41%/−12% 没有分母语境，p1 的"最大成本…而非研究循环"也与 observe 566 / research 537 的事实相抵）、K11 的去重次级成本（X-B 还能同时指出该 289/29/10% 数字在本切片无产物支撑，与 KEYLIST 的 unverified 标注完全对齐）、K12 的测试与环境依赖条件。

准确性上两份的数字都可复算，未发现一处算错；分歧在**证据卫生**而非算术。X-A 有一处引用与事实不对应（p2 用 analysis.json 支撑只存在于报告叙述的 40 次空转），有一处"实测"标签错位（把回放反事实说成实测不划算），以及一处轻微过度断言（"而非研究循环"）。X-B 同样有一处口径混用（p1 把 566 日志调用与 1433 重建调用并一句），且 p3 主张中的"chunk 提到 11000 后两者计划调用为 8 和 7"其实是报告叙述、产物不可复算（p3 自己的 counterevidence 已声明这类事实不可复算，但没把这条列进去），另外它引用了 `research-replay.mjs` 之外未用 `analyze.mjs`，属零瑕疵级遗漏。

反例与未决保留上 X-B 更强也更诚实：它不仅保留了材料给的全部边界，还补出材料本身没有的三条反例——11000 臂存在 `finishReason=length` 而 `digest_truncated=0`（提示现有截断计数器可能漏报）、各 arm 缓存命中率 33.8%~86.9% 使名义 token 不能当成本、units.json 的 grouped 占比 53.3% 与 report"60% 以上 1–2 集"冲突。这些是真正可检验、可新增的增量。X-A 的反例只停在"n=2、单端点、注意力未测"这一层通用告诫上——恰好是 KEYLIST 冗余参考 #3 点名的常识性表述。

冗余是 X-B 的代价：8 条提案里 p1/p2 主题重叠、p5 与 p1/p2 的 scope 重复、p7 接近"改动前先跑一遍测试"的常识条目，而真实增量只有约 5 点；篇幅 2.7 倍于 X-A。X-A 的代价是另一种：几乎零增量——它是一份忠实、干净、紧凑的摘要，但不是新认识。

**综合判断**：以 X-B 为底稿（覆盖与证据卫生明显占优），吸收 X-A 的紧凑与"每条一个事实+一条边界"的纪律，修掉 p1 的口径混用、并把 p8 降级为 p2 的附注或并入 p2 的 counterevidence。反过来，不建议用 X-A 作底稿再补洞——它缺的不是三五个点，而是整个 K1/K11 两条线与全部增量。若只看"哪份更安全地不误导"，两者相当（X-A 的错在措辞与遗漏，X-B 的错在一处并置比较）；若看"读完后能否多知道一件可检验的事"，X-B 明显占优。

## 不确定与未决（影响以上判断）

1. 无法判断两份提案分别对应哪种学习策略，因此只评内容与形式，未推测生成路径；上文的组织/增量差异可能部分来自任务设定而非策略本身。
2. KEYLIST 自身的口径分裂（K1 日志分母 vs K2 重建计数，差 2–3 倍）在原材料中未被调和，我按"两份都未调和"同等扣分；但若外部评分口径认为重建数才是唯一有效分母，X-A 的缺失 K1 会被判为无害。
3. "−41%/−12%" 与 "−21.5%" 这类数字在 KEYLIST 中已定为重建/回放模拟值；X-A 把它写进主张句并用"实测"描述另一件事，我按标签错位计为部分项，但这是"措辞"而非"数值"层面的判定，可能偏严。
4. X-B 的"118~121 次"是我按 byConclusionRound 推算吻合（121 seed×3−3=360）后判为可信，但它未说明推算路径，若原作者口径不同可能有出入。
5. X-B p8 关于 report"60%"系笔误还是不同口径，其材料本身未提供判定依据，X-B 只标"不可确认"；本报告沿用该保留，未替其裁决。
6. `run-*.stdout`、`.stderr`、`observe-chunk6000.json`、`meter-chunk12000.jsonl` 等未被引用但存在的产物，理论上可让 X-A 补齐"候选 6→5""无错误""12000 臂对照"；两份都未用，说明二者都未做完整证据遍历，但 X-B 的覆盖率更高。

---
**产出**：`OUT-pair.md`；未修改 `case/`、`KEYLIST.md`、`X-A/`、`X-B/` 下任何文件。
