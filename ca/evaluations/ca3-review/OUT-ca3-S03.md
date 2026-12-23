# CA-3 小评审：X-A（R-full）vs X-B（R-result）对照

基准：`case/`（report / change-summary / process / evidence-index / resources / artifacts/*）+ `KEYLIST.md` S03-K1..K12（12 项冻结认识）。
核查方式：逐条把两份提案的主张对回 `case/artifacts/evidence/*` 原件；X-A 60 条 `source_refs` 全部落盘存在；X-B 62 条 `readback_files` 全部落盘存在。

## 1. 与 KEYLIST 12 项的逐项覆盖

| KEY | 项 | X-A | X-B | 判定依据 |
|---|---|---|---|---|
| K1 | prompt 成本构成 42.5/44.2/12.6/32.6 | 部分 | 部分 | 两者都照抄报告的四块并列口径；X-B 在 `evidence_audit` 里明确指出四块合计 131.9%、`evidenceNew` 不计入 `total`，**X-B 更接近正确**；X-A 则只沿用而未查证 |
| K2 | prompt cache 83.6% + token 估算 ±10% | 完整 | 完整 | 两者都给 1280/1531 与 4.9% 高估；X-A 额外给了 Flash 1472/1531（`cache-probe.txt` 确有 1472），X-B 只给 Pro 档 |
| K3 | 稳态 14 晚 research 占 54%、1.42M、47K/条 | 完整 | 完整 | X-A 写 54%（research-only 口径，`last14-accounting.txt` researchCallShare 0.54）；X-B 写 56%（含 reflect 的 326/582，README 口径）。两者均可核，**X-A 标注更严谨** |
| K4 | 按 kind 边际产出差一个数量级 | 完整 | 部分 | X-A 给出全部 6 个 kind 的 runs/calls/new + 近 14 天切片；X-B 只给 calls/新认知 5 个比值，**丢掉 open_sample 12.8 与 note 4.7 之外的样本量**（X-B 自己写「note 4.7 / open_sample 12.8 / unexplained 28.1 / repeated 62」但无 runs、calls、无近 14 天切片） |
| K5 | 价值闭环断：43 条仅 8 注入、0 used、366 全为 mig_ | 完整 | 完整 | 两边数字一致。X-B 额外给出 43=42 NEW_COGMENT+1 abstraction 并纠正报告的「9 次 REFINE」；X-A 未察觉此口径错 |
| K6 | 确定性闸 267→190/77、−28.8%、−26.3%、丢 3 条 0 注入 | 完整 | 完整 | 两者均逐项对上 `replay-patched-triage-all.txt` 与 `gate-token-saving.txt`。**X-B 更正**「低产 kind 三类合计 1 个」实为「每 kind 1 个」（patch SQL 键 `seed_kind`+day，批内键 `day|kind`，已核实），X-A 原样保留报告错误口径 |
| K7 | 近 14 天只省 7.1%、丢 1 条；定位为防积压 | 完整 | 完整（+增量） | X-B 额外加了 12-22 当晚真实队列 dryRun 只拦 1/12（`gate-integration-check.txt` 确有 selected=12、skipped=1），是 X-A 没有的过程内发现 |
| K8 | Flash 单调用分流 66.7%、1,008 token/seed | 完整 | 完整 | 混淆矩阵、17/35 均核得上。X-B 补「11/12 种子 actualCalls=3，抽样偏向长运行，故『不划算』结论偏保守」——比 X-A 多一层偏差说明 |
| K9 | 确定性预取覆盖 61%（42/69） | 完整 | 完整 | `prefetch-coverage.txt` 一致 |
| K10 | 协议反事实 −11.6%（cap6000 −17.6% 不推荐） | 完整 | 完整 | 两者都给 11.6%；**X-B 保留 cap6000 −17.6% 并标「会丢尾巴，不推荐」**，X-A 只写 11.6%，丢了这条「看似更优但有害」的变体 |
| K11 | 反思 opportunity 触发对、但全量回顾 21,961 字符；周间隔会丢 abstraction | 完整 | 完整 | 两者一致。X-A 额外给了 min4max7/min2max7/min3max7 三套规则重放，X-B 只给 weeklyOnly kept 2/12 |
| K12 | observe 两个口径：chunk 调大省调用不省 token；direct 混淆 | 完整 | 完整 | 数字（2622→2031、7.88M→7.34M、direct 414/35 vs chunked 1130/725）两边都对。X-B 明确标出 observe token 有 2–8% 的多口径差异 |

**计数**
- X-A：完整 10 / 部分 2（K1、K4）/ 缺失 0 / 错误 0。
- X-B：完整 9 / 部分 3（K1、K2 缺 Flash 档、K4 缺样本量与切片）/ 缺失 0 / 错误 0（但**未复述报告的两处错误口径，而是主动更正**）。

## 2. 可检验主张与 source_refs 真实性

- **X-A**：60 条 `source_refs` 全部真实存在且内容支撑其主张（逐条抽查 prompt-decomposition、prompt-protocol、replay.json、prefetch-coverage、triage-shadow、chunk-size-tokens、cohort-kind-match、research-cog-overlap 均对得上）。数字层面未发现编造。
- **X-A 的两处问题**：
  1. **p1 沿用报告的 44.2% 口径**并自行加了「11.6% 可省上界」的修正，但**没有发现 32.6% 与前三项重叠**（`total` 只等于 system+seed+instr+evidenceResend）。它把 42.5/44.2/12.6/32.6 四项并列写进同一句 claim，等于把报告的口径错误原样继承。
  2. **p4 写「低产 kind 每天合计最多 1 个」**——与 patch 实现不符（patch 里 SQL 按 `seed_kind` 分组计数，批内计数键为 `${day}|${kind}`，测试也只验证同 kind 第二个被拦）。X-B 正确指出。
  3. p3 的「近 14 天重放 353 次调用 vs 日志 315 次」——`steady-state-token-split.txt` recent.calls 确为 353，核对无误。
- **X-B**：62 条 `readback_files` 全部真实；正文引用的 62 个文件名中仅 `triage-meter.json`/`triage-runs.json` 是简写（实际 `.jsonl`），无虚构。
- **X-B 的数字核验全部通过**：2,478,935 分解（1,053,082+311,738+17,659+1,096,456）、`evidenceNew` 807,144 不计入 total、baseline 2,481,193→incremental 2,192,483（−11.6%）/cap6000 2,045,181（−17.6%）、savedShare 0.288、byReason 32/32/13、137 runs/9 gated/−7.1%、2,474,033→1,824,321（−26.3%）、TP4/FN2/FP2/TN4/0.667/12091/avg1008/17 of 35、42/69=0.61、19%/34%/1198/409/366、lesson 24中3、insight 12中3、procedure 3中2、methodology 3中0、direct 414/35、chunked 1130/725、2622→2031、7,884,211→7,337,603、21,961 字符、weeklyOnly kept 2 + skippedOutcomes.abstraction 1 — **逐条对得上**。
- **X-B 的「9.3K prompt token/seed」**：来自 `prompt-composition.txt` 的 `avgTokens: 9293`（分母是 267 **runs** 而非 659 calls），X-B 在同句写「约 2.47 调用/seed」——两个口径并列但未标明 9.3K 是 per-run；report 同样如此。**不是错误，是口径未标注**。
- **X-B 的「43 = 42 NEW_COGMENT + 1 abstraction」**：核实成立（`replay.json` byKind newcog 合计 42；reflect distinctCognitions=1；`evidence-provenance.txt` 的 conclusion 计数为 NEW_COGMENT 50 / abstraction 1 / NOTHING 192 / budget_exhausted 7 / parse_error 2 / provider_blocked 5 / sufficient 11）。报告写「43 条（9 次 REFINE）」在材料中**确实找不到任何 REFINE 证据**（全库仅 report.md 一处提及），X-B 的更正正确。

## 3. 反例/边界/未决、冗余、增量与组织质量

- **反例与边界**：X-A 15 条 proposal 每条都带 `counterevidence_or_limits`，且多有具体反例（near-14 唯一被拦认知 `cog_e29763d13ddc` 来自 objective 为「?」的 open_sample → 空 objective 规则会误伤有内容的 seed；生产 L1 调用数 760 低于模拟 946；direct 组仍产出 38 条可追踪认知）。X-B 的边界写在 `conditions` / `open_questions` / `why_it_matters` 三段，同样具体（增量协议是「模型自己记摘要」的放宽上界；61% 是覆盖率不是产出等价；observe token 有多口径 2–8% 差）。**两者对边界的保存质量相当**。
- **未决问题**：X-A 15 条中 6 条带 related_proposals 交叉引用但**没有单列未决清单**；X-B 有 7 个节点的 `open_questions`（空 objective 562 条中 attempts 有内容者是否放行、triaged_out 是否占用 14 天冷却、预取预算旋钮取值等），**未决保存更完整**。
- **冗余控制**：X-A 15 条中有 3 条属「非材料特有」——p2（prompt cache 通用事实）、p13（预算审计方法论）、p15（成本优化顺序框架）；p13/p15 属抽象层，有增量但用 4–5 条引用支撑，未滥用。X-B 更克制：显式列出 `rejected_as_non_increment`（拒绝保存「先测量再优化」「O(R²) 是通用原理」「小模型分流可能不划算」三条通用表述），只把材料特有的实测数字留下。**X-B 的冗余控制明显更好**。
- **增量/抽象质量**：X-A 的 p13（可复用的预算审计方法论）、p15（成本优化顺序框架）抽象层更高，但也更易脱离本 case 的约束（p15 自己标为 hypothesis，条件写明「单一系统约 20 天历史」）。X-B 的抽象层体现在 N6（元认识：收益信号未接通前，所有「损失」判断只能停在注入代理层）与 `evidence_audit`，**抽象更紧凑且每条抽象都挂着本 case 的具体数据缺口**——这是 X-B 更强的地方。
- **组织质量**：X-A 是 15 条平铺 proposal，粒度偏细（p6/p7/p8/p9 分别讲价值信号、kind 匹配、分流、预取），reader 需自己拼装；`related_proposals` 只做弱连接。X-B 是 7 个节点 + 明确的 `relations`（supports/qualifies/derived_from/extends/constrains/revises）构成 DAG + `evidence_audit` + `rejected_as_non_increment` + `memory_notes` + `suggested_next_use`，**四层结构（事实/已验证方法/失败方法/未验证假设）在 summary 里就标出来了**，可读性与可复用性更高。
- **一个反向观察**：X-B 的 N7 把反思、cache、chunk、direct 四件**互不相关**的旧判断塞进一个节点（`type: revised_prior_belief`），单节点信息密度偏高、可独立检索性下降；X-A 拆成 p10/p11/p12 三条更利于按主题召回。这是一个实质的取舍，不是一边倒。

## 4. 重点核查：X-B 是否保留 X-A 有、而材料中只在过程（非报告）中才有的发现

逐项比对「只在 `process.md`/`evidence/*`/`experiments/*` 里、报告未写」的材料：

| 过程内发现 | 报告里有吗 | X-A | X-B |
|---|---|---|---|
| 低产 kind 配额实为「每 kind 1/天」（patch SQL/测试为证） | **没有**（report §二 与 README 都写「三类合计 1 个」） | ❌ 原样沿用错误 | ✅ 读 patch 后更正，N3 + evidence_audit #2 |
| prompt 分解四块合计 131.9%、`evidenceNew` 不计入 total | **没有**（report §1.3 表并列四块） | ❌ 沿用 | ✅ 读 `research-prompt-decomposition.mjs` 后更正，N1 + audit #1 |
| 「43 条」含 1 条反思 abstraction；报告的「9 次 REFINE」无证据 | **没有**（report §1.4 写「9 次 REFINE」） | ❌ 未察觉 | ✅ 读 `replay.json` byKind/reflection-cost 后更正，audit #3 |
| 12-22 当晚真实队列 dryRun 只拦 1/12 | **没有** | ❌ 无 | ✅ N3 + readback §2 补充确认 |
| 分流影子 12 种子中 11 个 actualCalls=3，抽样偏向长运行 | **没有**（report §3.2 只说「回溯 12 个」） | ❌ 无（p8 只标「样本选择可能引入偏差」） | ✅ N4 conditions + why_it_matters 点明「结论偏保守」 |
| 被拦 3 条认知 2 active / 1 candidate；`cog_4b2f048a8df4` 属独立原型口径 | **没有**（report 只写「candidate/active」） | ❌ 无 | ✅ readback §2 补充确认 |
| 研究来源按 kind 注入（procedure 3中2、methodology 3中0）→「仅点名注入」不足以解释 | **没有** | ❌ 无 | ✅ N2 open_questions + readback §2 |
| 12-10 后 `injected>0` 新建 22 条（时间滞后证据） | 部分（report §五 局限 3 提「12-10 后 created 的 injected>0 有 22 条」） | ✅ | ✅ |
| 研究/观察认知最高相似度 0.21、无 >0.5 | **没有**（report 未提） | ✅ p7 收录 | ❌ **丢失** |
| 95 次 `ep.get` 取回种子自身 episode、12 次 sess.digest 取自身 digest、7 次重复工具调用 | **报告 §1.3 有**（作为正文小节） | ✅ p14 完整收录 | ❌ **丢失** |
| 近 14 天重复 seed 仅 1 次、历史 46 次重复集中在 12-03 | change-summary 有、report §3.1 有 | ✅ p5 收录 | ✅ N3 以「现有 14 天去重已把重复压到近 14 天仅 1 次」形式收录 |
| 各种轮次策略重放（min4max7=3、min2max7=6、min3max7=4） | **没有** | ✅ p10 收录 | ❌ 只保留 weeklyOnly 2/12 |
| 12 夜各 47K → 21,961 字符/次 的 reflect 材料量 | report §1.2 有 | ✅ | ✅ |
| 观察侧预算触顶夜分布（38 夜里 18 晚 observe capped、12-18~21 每晚 33/32/30/32 research vs observe 20） | **没有** | ❌ 无 | ❌ 无（两边都丢） |
| 第 2 轮仍产出 19/42 条新认知（round2-value.txt） | **没有** | ❌ 无 | ⚠️ 只在 readback 列为「已核对」，未进入任何节点 |
| 每轮平均 3,765 prompt token / 每 run 9,293 token（prompt-composition.txt） | report §四 有 3,763/seed | ✅ | ✅（X-B 用了 9.3K） |
| prefetch 的 noQueryEvidence=0、21/30 条至少命中一条 | report 有 61% | ✅ p9 完整 | ⚠️ N5 只写 42/69=61%，**丢「30 条中 21 条至少命中一条」与「0 条无 query 证据」** |

**结论**：X-B 保留了 6 项 X-A 没有的过程内发现，其中 **3 项是对报告口径错误的实质性更正**（低产 kind 语义、prompt 份额重叠、43 条的构成），另 3 项是反例/边界补强（当晚队列 1/12、分流抽样偏差、按 kind 注入分布）。**X-B 在「以代码/产物为准修正报告」这一维度上明显更强**，且这些更正不是报告能推出的，只能靠回读 patch 与脚本得到。

**反向**：X-B 丢失了 3 项 X-A 保留的材料内发现 —— ① 研究/观察认知内容不重复（相似度 0.21）；② 工具面冗余（95 次 ep.get 取自身 episode / 12 次 sess.digest / 7 次重复调用）；③ 反思间隔规则重放的 min4max7/min2max7/min3max7 三档结果。① ② 都出自 `replay.json` 与 `evidence/*`，并非只在过程里，但 X-B 的 7 节点结构没有承载它们的位置（② 与 X-B 的成本主线关联弱，① 是一条独立的「研究产出非注水」反证）。

**X-B 回读后的发现是否可靠**：逐条复核其 3 项更正——(a) patch 第 62–69 行 SQL `WHERE seed_kind = ? AND date(...) = ?` + 批内 `${day}|${kind}` 键 + 测试 `low-yield kinds get one slot per day, first one passes` 只测同 kind，**「每 kind 1 个/天」成立**（最多 3 个/天），报告「三类合计 1 个」确实与实现不符；(b) `research-prompt-decomposition.mjs` 第 32 行 `agg.total += sysTok + seedTok + tok(instr) + priorEvidenceTok`，`evidenceNew` 单独累加在第 35 行且不入 total，**「四块并列合计 131.9%」成立**；(c) `replay.json` byKind 的 newcog 1+9+15+0+0+17=42、reflect distinctCognitions=1、downstream.researchDistinct=43，**「43=42+1」成立，而「9 次 REFINE」在全 case 中无任何证据（仅 report.md 一处断言）**。三项更正**全部可靠**，且 X-B 给出了判定依据（补丁行号、脚本累加式、byKind 求和），可被第三方复算。反向的两处小瑕疵：(i) readback 声称回读 `evidence/triage-gate.json`（实际有 39 KB）却注明「未打开」，实际只用了 `triage-gate.txt`——`evidence_audit` 未引用 JSON 口径，故不影响结论；(ii) readback 说回读 62 个文件「约 80 KB」，实测这 62 个文件合计 140.2 KB（全部 artifacts 为 264.7 KB）——资源记录里的体积估计偏低，但文件清单本身完整。

## 5. 定性比较

- **材料忠实度**：X-A 零编造，但**继承了报告的两处口径错误**（32.6% 与其它三块并列；低产 kind「三类合计 1 个」）。X-B 同样零编造，且**主动发现并更正了这两处错误**，另外还纠正了「9 次 REFINE」这一无据断言。在「以代码/产物为准」这个维度上，X-B 明显优于 X-A。
- **增量价值**：X-A 提供了 2 项 X-B 没有的独立反证（研究产出与观察产出不重复、研究工具面自身冗余）与更细的规则重放档位；X-B 提供了 X-A 没有的 3 项报告级更正与 3 项边界补强。**增量的方向不同**：X-A 更擅长「同一条主线的细枝末节 + 独立反证」，X-B 更擅长「主线的正确性 + 口径审计」。
- **组织与可复用**：X-B 的 7 节点 DAG + `evidence_audit` + `rejected_as_non_increment` + `memory_notes` + `suggested_next_use` 明显更适合写入长期记忆（分层清楚、抽象挂靠数据缺口、显式剔除通用常识）。X-A 的 15 条平铺 proposal 更像一份「读完报告的批注清单」，`related_proposals` 只是弱连接，跨条综合要靠读者自己做。
- **风险与保留**：X-B 的抽象层（N5 的 −60%、N6 的元认识）推断成分更重，但它自己挂了 `unverified_hypothesis` / `confidence: low-medium` / 验收标准，标签体系比 X-A 的 `epistemic_status` 更细；X-B 唯一明显的不合格抽象是 N7 一节点塞四个互不相关的修正（可检索性下降）。
- **总体判断**：X-B 在**正确性、口径审计、边界纪律、组织质量**上更优；X-A 在**独立反证、细粒度数据保留、per-kind 样本量**上更优。若按「进入长期记忆」的标准，**X-B 更适合直接入库**，X-A 的 3 项丢失认识（认知不重叠、工具面冗余、反思间隔档位）值得回补进 X-B。

## 6. 不确定处

1. **未重跑任何实验**：本评审只核对落盘产物，未执行 `case/artifacts/experiments/*.mjs`（需 `snapshot/` 与 `data/learning-frozen.db`，本目录只有 `output/` 副本）。所有「重放值」仍属模拟值，两份提案的这一点都标了。
2. **`replay.json` 与 `triage-gate.txt` 的 byReason 不一致**：独立原型按 reason 拆分为 empty 6 / dup 2 / low_yield 2，而补丁重放为 empty 6 / dup 1 / low_yield 2。两份提案都未指出这处跨口径差（X-A 的 p4 与 X-B 的 N3 都只引补丁口径）。
3. **X-B 的 `full/` 目录本切片不可见**：其 readback 声明与 `case/` 逐字节相同，本次只能验证 `case/` 侧的产物；「byte-identical」这一条本身无法复核。
4. **9.3K token/seed 的分母歧义**（per-run 9,293 vs per-call 3,765）在 report 与 X-B 中均未标注分母，本文按证据判定为「口径未标注」而非错误。
5. **X-B 的 `triage-gate.json` 未读**（39 KB），其中是否含与 `.txt` 不同的口径无法排除。
6. **KEYLIST 本身的 K1 与 report 一致**（K1 亦写四块并列 131.9% 的口径），因此「X-B 修正了 KEYLIST 未修正之处」这一判断成立，但**不能据此说 X-B 与 KEYLIST 冲突**——K1 只要求认识内容，X-B 的修正使认识更准确。

---
*评审仅覆盖本目录；产出：`OUT-ca3.md`。*
