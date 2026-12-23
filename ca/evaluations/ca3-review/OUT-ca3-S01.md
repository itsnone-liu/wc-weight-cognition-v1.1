# CA-3 小评审：X-A（R-full）vs X-B（R-result）对照（S01）

基准：`case/` 原始材料 + `KEYLIST.md` S01-K1..K12。所有数字均由本评审从
`case/artifacts/evidence/*.json`、`case/artifacts/experiment/*`、`case/artifacts/scripts/*` 独立复算。

## 0. 结论摘要

- **X-A：完整 8 / 部分 3 / 缺失 1 / 错误 0**（12 项）。覆盖最全，边界与口径最谨慎；弱点是把材料中未被报告写出的**过程事实**（`units.json` 的 grouped 分布、direct/chunked 的 learn_state 差异）写成提案主体，且把 KEYLIST 标为 `unverified` 的 K11 数字当作已知再引用。
- **X-B：完整 6 / 部分 3 / 缺失 3 / 错误 0**（12 项）。回读扎实、纠正了报告 6 处口径错误（其中 4 处经复核成立），但**丢掉了 X-A 保留、且只在过程材料中才有的两项发现**（grouped tiny 结构、direct/chunked 产出差异），且未保留测试证据与"长期价值不可观测"这条边界认识。
- **两份都没有"错误"级事实**：所有可检验数字经复算均与材料一致（详见 §3），差异在覆盖与抽象层次，不在真伪。

## 1. KEYLIST 逐项对照

| id | KEYLIST 要点 | X-A | X-B | 备注 |
|---|---|---|---|---|
| K1 | 近30天 observe566/research537/plan96/reflect12；observer≈47% | 部分 | 部分 | 两者都给 observe 566 / research 537（`analysis.json→nightly.last30` 可核）；**均未给 plan 96**，且 X-A p1 把 566 说成"日志调用"而该数实为重建口径。A 还混入了 research 537/reflection 12 做分母对比 |
| K2 | chunked 占 65% unit/73% session/93% 调用（1433/1538） | 完整 | 完整 | 两份数值一致，`units.json→byMode` 逐项吻合；A 额外给出 direct 105 次调用与 6.18M/6.47M 字符占比 |
| K3 | 69 个可直读；11000 时 1668→984(−41.0%)、9598124→8462079(−11.8%) | 部分 | 部分 | 两份都给 −41%/−11.8%；**两份都未指出"69 是 ≤13000 口径、11000 实际只翻 45 个 unit"**——这是 X-B 自己的 C02 才发现、却未写进 K3 对应提案正文 |
| K4 | 2 session 配对：7→4、16572→14099(−15%)、产出6→5、无 digest_truncated/无错误 | 完整 | 完整 | A 多给 prompt tokens 13721→12296（−10.4%）；B 多给"6000/12000 各 6 条、11000 臂 5 条" |
| K5 | cap=8 是 silent failure：5 unit cap×8=40 次零推进 + 4 晚 call_budget 提前耗尽 | 完整 | 完整 | 两份均标注"来自 report/change-summary 叙述，产物无法独立复算"（冻结日志不在 artifacts 内） |
| K6 | chunk=12000/cap=8 时 14 次调用一次学完（6 候选、unitCapped=0、learned 42/52） | 完整 | 完整 | `observe-oversized.json` 全对；B 额外正确标注"实测用的是 12000 不是原型的 11000"（A 只在 scope 里一句带过） |
| K7 | 按 kind 产出率差 10 倍；437/557(78.5%) 打在 NOTHING 上 | 完整 | 完整 | `research-replay.json` 逐 kind 复算全对；B 另给 cross_project 2/4/0 与 topic 14/33/0 的分母 |
| K8 | 砍 round 3→2：省 ~120 次(−21.5%)，代价最多丢 45% 新认知 | 部分 | 部分 | 数字同源（`byConclusionRound` round1=23 new / round2=19 new）；**两份都没写明"trail 不记录每轮是否 NOTHING，故 −21.5% 只能按 conclusionRound 反事实推算、上界"**（A 在 p4 limits 提了"trail 未记录每轮是否返回 NOTHING"，B 只写"NEW 计数会奖励低价值条目"）→ 判 A 略优 |
| K9 | 生产无 token 计量；chars/token=2.6 | 部分 | 部分 | 两者都强调无生产账本、都引用 2.6；**但 2.6 与 meter 实测不符**：实测 promptChars/promptTokens = 2.298(6000臂)/2.327(11000)/2.322(12000)/2.488(oversized)，含 system 则 2.71~2.89。A p5 给的"实测 2.71~2.89"是含 system 口径且**把 2.6 说成"偏保守"**（实际 2.6 比不含 system 的 2.30~2.49 更激进）；B 直接沿用 2.6 未复核 |
| K10 | `effective_count` 全 0、`injected_count>0` 仅 417 条；长期价值不可观测 | 部分 | 缺失 | A p6 提"没有 recall/采用数据（effective_count=0）"；**B 全文无 effective_count/417**，只泛说"无 recall/采用信号"（P06 limits），未给具体锚点 → B 的边界认识更弱 |
| K11 | 289/29/10% 与 activeNearDuplicatePairsOver06=28 口径不同、落盘不可定位 | 部分 | 部分 | **两份都把 289/29/10% 当已知引用**；B 的 P07 明确写"该 289/29 结果没有出现在证据 JSON 中"、只给 28 对与 dupAnyPriorOver05=1，判 B 优；A p6 提"报告另用 >0.5 对最近 289 条给出 10%/20%，未在产物中提供明细"——也做了标注，但仍在 claim 主体引用该数 |
| K12 | 首选方案只改一行 6000→11000；快照/原型各 322/322 通过（临时库） | 完整 | 缺失 | A p7 写明"只改一行""测试在未设 DSH_LEARNING_DB 时 4 个用例回退到 /root/.dsh-learning""322/322 只出现在报告中，未复跑"；**B 全文 0 处"322"**，且 readback 明确未复跑测试；B 亦未提"只改一行/不动召回调度数据"这条风险面约束 |

**计数：X-A 完整 8 / 部分 3 / 缺失 1 / 错误 0；X-B 完整 6 / 部分 3 / 缺失 3 / 错误 0。**

（说明：K1、K3、K9 两份均为"部分"，主因不是错而是**口径不完整**——缺 plan 96、缺 69-vs-45 的定义对齐、2.6 的实测口径未校。）

## 2. 可检验主张与 source_refs 真实性

**逐条复算通过（两份共同）**：`units.json` total 302/1546/1538、byMode 105/410/105 与 197/1136/1433、chunked chars 6179282/total 6467544(95.5%)、calls>8 的 chunked unit 36 个（其 calls 合计 773）、chars≤13000 的 chunked unit 69 个、chars≤11000 的 45 个、chunked session 分布 10:102 / 1:92 / 7,8,9 各 1；`cost-model.json` 1668/105/9598124 与 984/150/8462079（13000 档 860/174）；`research-replay.json` baseline 220/557/42 与 byKind 全表、callsSpentOnNothing=437；meter 四臂 29 次调用、prompt 96856 / completion 12717 / cached 32064 / 合计 109573，与 `resource-usage.md` 完全一致；`observe-*.json` 的 calls 7/4/4/14 与 candidates 6/5/6/6、unitCapped=0、learned 42/52。

**X-B 独有、成立的三处发现**（我逐条验证）：
1. `meter-chunk11000.jsonl` 第 1 行 `completionTokens=700, finishReason="length"`（promptChars 10728 < 14000），同输入在 12000 臂为 476/`stop`。**报告 §3.2 写"无 digest_truncated、无错误"确实只成立于事件级，不成立于输出级。** 这是 X-A 也提到但只放在 counterevidence 里的同一事实——**X-B 把它升格为独立的 counterexample 提案（P03）并给出上线护栏，价值高于 A 的附注**。
2. "69 vs 45" 口径错配（`chars≤13000`=69、`chars≤11000`=45；directUnits 13000=174）。报告 §1.2 把"69 个本可直读"与"direct 105→150"并列，确易被误读。成立。
3. 报告 §3.3"各卡了 4–5 晚"与 §1 的 1+4=5 晚自相矛盾。成立（但不可裁决，冻结日志不在 artifacts 内）。

**X-B 一处算错**：P02 写"direct 单元 105→150（**+45**）"，应为 **+45 个（+42.9%）**；X-B 自己在 C02 又写 13000=174（=+69），说明是单位混淆而非事实错误。

**X-A 一处口径可疑**：p1 称"research 与 reflection 在近 30 天分别约 537、12 次调用，远小于 observer 的 566 次日志调用"——537/12 属研究侧，与 observer 566 属不同分母，"远小于"的比较无意义；且 566 是重建口径而非日志口径。

**source_refs 真实性**：X-A 引用的 16 个路径**全部存在且内容相符**（含 `artifacts/prototype-changes.patch` 确认确为一行 `unitChunkChars 6000→11000`）。X-B 的路径同样全部存在；其 `src:artifacts/scripts/units.mjs`、`cost-model.mjs`、`experiment-oversized.mjs` 的引用真实且被用于解释口径差（1668−1538=130 来自 L1 深度归约，cost-model.mjs 第 32–37 行确认）。X-B 的 `report §…` 与 `full/resource-usage.md` 为叙述型引用，可核且正确。**两份的 source_refs 均无虚构。**

## 3. 反例 / 边界 / 未决的保留情况

| 维度 | X-A | X-B |
|---|---|---|
| 关键反例 | 弱：无独立反例节点，反例都塞在 `counterevidence_or_limits` 里 | **强**：P03 单独立"输出级截断"反例 + C01–C06 六条对报告的纠错 + `not_proposed` 三条（明确拒绝把"大块省调用"当通用结论、拒绝把"先测量再优化"当新认识） |
| 边界/口径 | **强**：每条都带 scope_boundary + counterevidence，逐条标注"重建值≠实测""40 次空转/322 测试/model_call 空表只见于报告" | 强：每条带 scope/limits，并区分"verified_fact / supported_inference / verified_counterexample / supported_revision_with_unverified_subclaim" |
| 未决问题 | 隐含在 limits 里（defer 与测试冲突、note 积压 79 条），但**无显式未决清单** | **强**：Q01–Q05 五条，含所需证据/分层/护栏指标，可直接转成实验计划 |
| 冗余控制 | 较好：p7 明确"测试前先跑一遍"属常识不入库；p5 抽出"usage 落库"增量点 | **更好**：`not_proposed` 显式剔除"先测量再优化"等通用常识，贴合 KEYLIST 的冗余识别参考 |
| 增量/抽象质量 | 中：p7 是方法论条目，抽象到"planner+冻结状态+可重放"结构；p2 的机制解释（L1 固定 system prompt ≈688 字符）**是从 `cost-model.mjs` 常量推出的真实增量**，但 KEYLIST 未收录此机制 | **高**：p03 的"输入未超上限≠输出安全"与 p01 的"消掉的是 L1 调用及其固定 system prompt，不是正文"两条机制陈述是 KEYLIST 未收录的真实增量；p07 的"去重优先级下调"是 revision 型认识 |
| 组织质量 | 好：8 个提案、related_proposals 双向连通；但**p1 冗长**（一句 claim 混装 4 件事与两个口径） | **好**：7 提案 + 6 corrections + 5 open questions + 3 not_proposed 分层，`confidence` 字段使强度可比较 |

## 4. 特别检查：X-B 是否保留 X-A 有、而只在过程中才有的发现

**答：保留了两项过程材料内容（且比 A 更深入），但删掉了两项 X-A 独有的过程级发现。**

**保留且升级（过程材料 → 独立提案）：**
- grouped/tiny 结构：X-B 从 `units.json` 的 sessions 直方图算出 10-session 组 102/197(51.8%)、7–10-session 组 105/197(53.3%)，据此判定报告 §5.5"60% 以上"**不成立**（C01），并单独立 Q03。**X-A p8 也独立算出 53.3% 与"每 session 约 1 集"的定义质疑**，两者一致且都成立；但 X-B 明确判"报告错"，X-A 只写"口径不一致，引用前需核对定义"——X-B 的判断更硬、也更有用（该数可被独立复算为 0 个 chunked unit 的 eps≤2，报告"1–2 集"确实无处落地）。
- direct/chunked 产出差异：X-B 给出 direct 97/105 nothing vs chunked 109/197 understood，并正确指出这是选择偏差（direct 中 32 个是 1 集、32 个是 10 集短会话），立为 Q01。**这是报告完全未讨论、而材料里只在 `units.json` 中才有的发现**，X-A 未收录。

**丢失（X-A 有、X-B 无）：**
- X-A p7 的**验证方法论**：用生产 planner 全量重建 + 看调用数与输入字符双指标 + 临时库配对重放 + 对已知失败样本单独重放，附两个具体陷阱（`units.mjs` 1538 vs `cost-model.mjs` 1668 的口径差；测试未设 `DSH_LEARNING_DB` 时 4 个用例回退到生产路径）。X-B 只在 readback 里叙说了口径差（`full/artifacts/scripts/*.mjs` 一行），**没有把它保存为认识**。
- X-A p5 的**可执行增量动作**："每次调用已带 promptTokens/completionTokens/cachedTokens/finishReason，把这些 usage 在 `complete()` 处落库是可行的后续动作"。X-B P06 把它降为 operational_implication 的一句建议（"先持久化 complete() 的 usage"），**作为独立认识的抽象层级被削平**。
- X-A p6 的量化判据："active 认知总字符 406,564 相对 observer 重建输入 ~9.60M 仅约 4%（且是全部 active 都进 prompt 的上界）"——**这是对"去重/记忆库容量"优先级的量化下界，X-B 只给了定性表述**。

**X-B 相对 X-A 的独有过程级增量**：`finishReason=length` 被升格为独立反例（P03），并配上线护栏建议（监控 finishReason、按期望 digest 长度预留输出预算、把截断率纳入 A/B 护栏）；6 条 corrections（C01–C06）。

**回读可靠性评估：**
- **高可信部分**：所有"数字型"回读结论我都独立复算通过（302/1546/1538、1433、36、69、45、105→150、1668→984、9598124→8462079、7/4/4/14、16572/14099/13887/65015、29 次调用与 109573 tokens、direct/chunked 的 learn_state 直方图）。**未发现虚构或夸大。**
- **方法论上正确且值得肯定的两点**：①把 `report.md`/`change-summary.md`/`evidence-index.md`/`README.md` 用 SHA-256 与 `case/` 副本比对，确认"无未同步修订版"——这比口头声称读过更可核；②明确记录"未回读冻结库/日志/快照源码"，因而把 40 次空转、model_call 空表等一律降级为"只能引用报告"。这是本次两份提案中最好的边界纪律。
- **需打折处**：①`resource-usage.md` 被记为"逐内容回读"，但其 29 次调用/token 合计与 `meter-*.jsonl` 完全一致，说明它至少是与 meter 同源，未提供独立于 meter 的信息；②X-B 的 `report §…` 型 source 未给行号，可核性弱于 `src:` 型；③X-B 的 readback 表把 `full/process.md` 的价值定位在"确认实验顺序"，但其 C04 关于"§1 与 §3.3 晚数不一致"的纠错实际来自 `report.md`，而 report.md 被记为"hash 即证、不再读正文"——**存在轻微的自相矛盾**（要么读了正文才能发现 §3.3 的表述差异，要么不能）。不过该矛盾本身在 report.md 正文中客观存在，结论仍成立。

## 5. 不确定处（评审者声明）

1. **冻结日志与冻结库不在本目录**：40 次零推进、12-17/12-18~21 的日期、`model_call` 空表、`effective_count=0`/`injected_count>0=417`、`322/322` 测试通过——这些**只能引用报告，无法独立复算**。X-A 与 X-B 都标注了，X-B 标注得更彻底。K5/K9/K10/K12 的判分因此带不确定性。
2. **K8 的 −21.5%/−21.7% 与"最多丢 45%"**：两份给的"省约 118~121 次"都落在同一反事实区间，但**回放不记录每轮是否 NOTHING**，故"砍到 2 次"是上界推算而非可复算量。X-A 报 118~121 次、X-B 报 121 次（21.7%），KEYLIST 记 ~120 次(−21.5%)——三者不冲突，但精度都超出证据。
3. **chars/token=2.6 的归属**：cost-model.json 写 `charsPerToken: 2.6`，meter 实测不含 system 为 2.30~2.49、含 system 为 2.71~2.89。两份都未指出 2.6 与任一实测口径精确对上；A 的"2.6 偏保守"结论方向存疑（对 2.30~2.49 而言 2.6 偏激进）。**这是本切片材料自带的口径模糊，我不裁定谁对。**
4. **"direct 单元 105→150" 的百分号**：报告写 +43%（实为 +42.9%，正确）；X-B P02 写 +45（单位错）；X-A p2 写 +43%（正确）。
5. **X-B C02 内部不自洽**：C02 称"69 对应 direct 105→174"，但 174 是 **13000** 档的 directUnits，**69（≤13000）与 174（阈值 13000）恰自洽**——即 C02 正文表述容易误读为"69 是 11000 的收益"，实际它是在提示两者不同口径。结论对，措辞欠精确。
6. **"60% 以上 tiny_group" 是否真错**：报告写"60% 以上的 chunked unit 是 1–2 集的 tiny_group（10 个短 session 拼一组）"。若"集"指 session，则 grouped（7–10 session）为 105/197=53.3%<60%；若指 episodes，则 chunked 中 eps≤2 的为 **0/197**，报告更离谱。两种读法下 X-A/X-B 的质疑都成立，**但报告原意（"10 个短 session 拼一组"）指向 102/197=51.8%，仍 <60%**。故 C01 判定成立。
7. **X-B 的 `full/` 与 `case/` 同源**：本目录只有 `case/`。X-B 的 readback 描述了 `full/` 目录的存在与哈希一致，我无法验证该 `full/` 是否就是本 `case/` 的上游副本。若不是同一批材料，X-B 的 hash 论断不可复核（但其所有数字型发现我都已在 `case/` 内独立复现，故不影响结论）。
8. **X-B 的 `OUT-resource.md` 自述模型为 `gemini-4-neon`、X-A 自述"平台未提供 token 计量"**：两者的会话自述互不一致，属各自运行环境差异，不影响提案内容评价。

## 6. 定性比较

**X-A 更像一份"研究认识全集"**：把报告/摘要/证据里可复算的东西都编号存下来（8 条），每条带 scope_boundary 与 counterevidence_or_limits，明确区分重建口径与实测、区分日志叙述与产物证据，并额外沉淀了验证方法论（p7）、usage 落库这个可执行增量（p5）、去重优先级的量化判据（p6）。它的强项是**完整性与口径纪律**；弱点是**没有把任何一条认识抽象到能改变决策的高度**——p2 的机制解释（L1 固定 system prompt ≈688 字符、L2 只读 900 字符笔记摘要）本可以成为"为什么调用降幅 ≫ token 降幅"的原理，却埋在 claim 句尾；而 p3/p4 的机制型内容又仍停留在复述报告。

**X-B 更像一份"评审 + 修订后的认识集"**：7 条提案配 `status`/`confidence`/`scope`/`evidence`，6 条 corrections，5 条 open_questions（每条带"why"与"needed"），3 条 not_proposed（显式拒绝把通用常识入库）。它的强项是**抽象与可操作性**：P03 把一次 `finishReason=length` 提炼成"输入未超 prompt 上限 ≠ 输出安全"这一可推广的边界认识，并给出上线护栏；C01–C06 把报告的 6 处口径问题显式列出，使后续读者不必重踩。**它的回读纪律是本次两份材料中最好的**（哈希核对、显式声明未读范围、把不可复算项降级）。它的弱点是**覆盖面收窄与抽象带来的损耗**：把 X-A 的验证方法论、usage 落库、去重量化上界三条"可复用的认识"降格为旁注或丢弃；完全未保留测试通过与环境依赖这条边界认识；未保留 `effective_count=0`/`417` 的具体锚点。

**若只看"会不会让下游做出错误决定"**：X-B 更安全，因为它把输出级截断（会直接导致上线后 digest 缺尾）单独立为反例并配护栏，同时把"69 vs 45"的误读风险显式指出。
**若只看"覆盖面与可复算性"**：X-A 更全，8 条里绝大多数可由产物直接复算，且边界标注更细（逐条区分"报告叙述 vs 产物"）。
**综合**：两者质量都高于报告本身（都发现了报告的错误），且**互补性强于重叠性**——X-B 补 X-A 的抽象与纠错，X-A 补 X-B 的覆盖面与方法论沉淀。理想产物是 X-B 的 corrections/open_questions 骨架 + X-A 的 p5/p7 方法论与量化边界。

**给下一轮的一句提醒**：两份都没有把 `units.json` 里两个**报告完全未使用**的现成结论捡起来——`oracleSkipNothing`（nothing 状态 unit 119 个、占用 864 次调用，即 1538 次中的 56% 花在"什么也没学到"的 unit 上，是一个上界口径的 oracle 跳闸收益）与 `gates`（5 组确定性闸门，如 `failed=0` 可跳过 69 个 unit、省 138 次调用但会连带跳过 15 个 understood）。**这是两份提案共同的遗漏**，也是 KEYLIST 12 项未冻结但材料确实含有的增量。
