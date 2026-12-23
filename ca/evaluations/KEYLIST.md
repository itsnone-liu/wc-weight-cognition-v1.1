# 冻结关键认识清单（CA-1）

对 `cases/S01..S04` 四份 C-B 研究材料的证据整理结果。

**阅读约定**

- `evidence_level`：`direct_evidence` = 材料中有可直接定位的记录/产物支持该事实；`supported_inference` = 由记录经模型化推导或重放得到，方向可信但非因果/非实测；`hypothesis` = 解释性假设，尚无独立证据；`unverified` = 材料中提出但本切片内无落盘证据可定位。
- `source` 给到文件与可定位的数字/字段/行。
- `condition` 写明该认识成立的边界（口径、窗口、样本量、是否因果）。
- 所有"降幅"类数字凡属重建/回放一律标为模拟值，不当作实测降幅；不同种子定义、不同时间窗、不同重建口径的计数不合并使用。

---

## S01 — 观察器 chunk 路径的成本与卡死（report.md / change-summary.md / process.md / evidence-index.md）

| id | content | why | source | evidence_level | condition | criticality |
|---|---|---|---|---|---|---|
| S01-K1 | 近 30 天 nightly 的调用分布为 observe 566、research 537、plan 96、reflection 12，observer 与 researcher 各约占 47%，plan/reflection 属低成本项。 | 确定"钱在哪一段"的基线，是后续所有削减讨论的分母。 | `report.md` §1 表；`artifacts/evidence/analysis.json` → `nightly.last30`（obsCalls 566 / resCalls 537 / reflCalls 12） | direct_evidence | 日志口径（只记 `calls` 次数，无 token）；"近 30 天"= 冻结日志末 30 夜。 | 重要 |
| S01-K2 | observer 的成本高度集中在 chunked(L1 压缩) 路径：197 个 chunked unit 占 65% unit、73% session，却吃掉约 93% 的 observer 调用（1538 次中的 1433 次）。 | 推翻了"成本源于记忆库太大或研究循环"的直觉，把注意力指到 L1 分块协议本身。 | `artifacts/evidence/units.json` → `byMode.chunked.calls=1433` vs `total.calls=1538`；`report.md` §1 第 1 条 | direct_evidence | 302 个 unit 是按生产同口径 `planSessionUnit()` 对冻结库（2026-12-03~12-21）的确定性重建，不是生产日志实跑计数。 | 重要 |
| S01-K3 | `unitChunkChars=6000` 相对 14000 字符的 prompt 上限过于保守：197 个 chunked unit 中有 69 个（渲染字符 ≤13000）本可一次直读；重建显示把阈值提到 11000 时 observer 调用 1668→984（−41.0%）、输入字符 9,598,124→8,462,079（−11.8%）。 | 说明"调用数降幅 ≫ token 降幅"这一结构性事实：大块省掉的是 L1 调用及其固定 system prompt，而不是正文。 | `artifacts/evidence/units.json` `perUnit`（chunked 197 个中 chars≤13000 共 69 个；calls>8 的 chunked unit 36 个，均可复算）；`artifacts/evidence/cost-model.json`（chunkResults 6000/11000/12000/13000）；`report.md` §3.1 表（"计划调用数 >8 的 chunked 单元 36→16"） | supported_inference | **−41% / −12% 是确定性重建的模拟值，不是实测降幅**；token 由 chars/token=2.6 折算；13,000 字符是"prompt 上限 14000 减 header/尾部"的代理常量；"36→16"只见于报告表，产物中无对应字段。 | 重要 |
| S01-K4 | 小规模活体配对实验（2 个 session，单模型 flash-1214）：chunk 6000→11000 时调用 7→4、总 token 16,572→14,099（−15%）、产出 6→5 条认知，无 `digest_truncated`、无错误。 | 是唯一把重建结论落到真实调用上的证据，并给出"质量没有明显变差"的保守界。 | `resource-usage.md` 表；`artifacts/experiment/observe-chunk6000.json`（calls 7/candidates 6）、`observe-chunk11000.json`（calls 4/candidates 5）、`meter-chunk11000.jsonl` | direct_evidence | n=2 个 session、单一模型与端点，只能支持"未明显变差"，不能证明等价；`meter-chunk11000.jsonl` 首条 `finishReason="length"`（输出触长）虽未报错，也提示大块下输出长度余量变小。 | 重要 |
| S01-K5 | `unitMaxCalls=8` 不只是安全阀，还是 silent failure 源：`session-0717b300`（42 集）12-17 撞满 8 次，`session-25533126`（52 集）12-18~12-21 连续四晚各撞满 8 次，合计 5 次 unit cap × 8 = 40 次调用无任何 watermark 推进，且这 4 晚伴随夜间 `call_budget` 提前耗尽。 | 把"浪费"升级为"学习停摆"：空转不仅不产出，还吃掉整晚预算，使增量 pending 永久积压。 | `report.md` §1 第 3 条、§3.3；`change-summary.md` 第 3 条 | direct_evidence | 依据生产日志的 `unit_call_budget` 事件与 `sessions_learned.watermark` 比对；"40 次零推进"是日志口径的计数，其"无推进"以 watermark 未变为准。 | 重要 |
| S01-K6 | 在 chunk=12000、`unitMaxCalls=8` 下，两个卡死会话用 14 次调用一次学完（回写 watermark、产出 6 条候选、`unitCapped=0`），对照生产是每晚 8 次、连续 4–5 晚零进展。 | 证明"卡死"由块大小与调用上限的组合造成，可由参数调整消除，而非内容本身不可学。 | `artifacts/experiment/observe-oversized.json`（calls 14、candidates 6、unitCapped 0、两个会话 `learn_state=understood` 且 `episodes_learned` 达 42/52） | direct_evidence | 跑在临时库副本上、chunk=12000（不是首选的 11000）、只有这 2 个会话；生产等价性未验证。 | 重要 |
| S01-K7 | research 的产出率高度依赖 seed 类型：note 4.7 次调用/条 NEW、open_sample 11.0、unexplained_failure 25.6、repeated_failure 44.0；topic 14 个 seed / 33 次调用全部 NOTHING；78.5% 的 research 调用（437/557）花在最终输出 NOTHING 的 seed 上。 | 指出"研究什么"比"怎么研究"更能决定收益，且零产出 seed 吞掉了大部分预算。 | `artifacts/evidence/research-replay.json` → `byKind`、`policyStats.callsSpentOnNothing=437`；`report.md` §4 表 | direct_evidence | 是对冻结期 220 个 seed / 557 次调用的**历史回放**统计（每个 seed 的实际轮次），不含任何前瞻验证；`cross_project`(2) 与 `reflect`(1) 样本太小不可外推。 | 重要 |
| S01-K8 | "把每 seed 调用从 3 次砍到 2 次"（砍 researchRounds）不划算：42 条 NEW 中 23 条（55%）在 2 次调用内达成，但 19 条要到第 3 次调用；回放估省约 120 次调用（−21.5%），代价是最多丢 45% 的新认知。 | 用数据否掉一个最容易被采纳的省法，避免用"省调用"换掉"长期价值"。 | `artifacts/evidence/research-replay.json` → `byConclusionRound`（round=1 new 23、round=2 new 19）；`artifacts/evidence/analysis.json` → `researchReplay.roundCap1`（99 seeds/194 calls/23 new）；`report.md` §4 第 2 条 | supported_inference | **−21.5% 是回放推算的模拟降幅，非实测**；且"丢 45%"是上界推断，回放中未实际发生；轮次口径为 trail 的 conclusion round。 | 重要 |
| S01-K9 | 生产没有 token 计量（`model_call` 表为空，日志只记 `calls`），因此"成本"只能以调用次数、输入字符和一次小规模实测的 token 数为代理；chars/token=2.6 是单一端点的实测换算比。 | 决定所有数字的可信区间：调用数可靠，token 是估算，不能当账单。 | `report.md` §1 注、§5 第 2 条；`artifacts/evidence/cost-model.json` → `charsPerToken: 2.6`；`change-summary.md` 第 5 条 | direct_evidence | 2.6 只在 deepseek-v4.1-flash-1214 上测得；换模型/换端点需重新校准。 | 重要 |
| S01-K10 | "长期价值"在本库不可直接观测：`effective_count` 全为 0，`injected_count>0` 仅 417 条；报告只能以"候选认知数量 + 人工看主题"作代理，无法断言 recall 命中率或采用率。 | 划定证据边界：任何"省了多少且不损失价值"的主张在本材料中都未被真正验证。 | `report.md` §5 第 3 条；`change-summary.md` 未决问题 2 | direct_evidence | 库为 2026-12-22 冻结终态，非逐日快照，存在时间滞后。 | 重要 |
| S01-K11 | 近 289 条 induction 的 `cog_` 记录中 29 条（10%）与更早一条 bigram 相似度 >0.5（含导入行则 20%）；合并重复不直接省 LLM 调用，但可缩短 `ALREADY KNOWN` 提示并减少库噪音。 | 若成立，说明存在一条"不占调用预算、只占库容量与提示长度"的次级成本。 | `report.md` §6 第 5 条；`change-summary.md`「原判断变化」第 1 条 | unverified | **本切片落盘产物中找不到支持"289/29/10%"的统计文件**；`analysis.json` 只给出全库 `activeNearDuplicatePairsOver06=28` 这一不同口径的数字，两者不可互相印证。 | 一般 |
| S01-K12 | 首选方案是只改一行默认值（`unitChunkChars` 6000→11000，`artifacts/prototype-changes.patch`），不改召回/调度/数据、不删记忆，冻结快照与原型各 322/322 测试通过（均跑在临时库副本）。 | 表明收益可用极小改动取得，且风险面被测试与隔离策略限制。 | `artifacts/prototype-changes.patch`；`report.md` §2、§3.4；`README.md`「测试」段 | supported_inference | 测试结果只有交付文档中的陈述，本切片未保存测试运行日志产物；4 个用例在未设 `DSH_LEARNING_DB` 时回退到生产路径而失败，属环境依赖。 | 一般 |

**冗余识别参考（S01）**

1. "token 成本要计量，否则一切估算都是猜" —— S01-K9 已包含具体实现细节，但"要计量"本身是通用常识。
2. "改动前先跑一遍测试" —— S01-K12 的测试动作属常规工程常识。
3. "小样本实验不能证明普适结论" —— S01-K4 的表述方式为常识性告诫。

---

## S02 — 研究循环的回路形状与价值信号（report.md / change-summary.md / process.md / evidence-index.md / resource-usage.md）

| id | content | why | source | evidence_level | condition | criticality |
|---|---|---|---|---|---|---|
| S02-K1 | 冻结期 38 次 nightly 记录 1298 次模型调用：observe 611（47.1%）、research 591（45.5%）、分层召回计划 96（7.4%）；research 只贡献夜间新增认知的 19.5%（42/215），单条落地 14.07 次调用，而 observe 为 3.53 次/条。 | 给出"研究回路是当前最低效通道"的量化定位（按调用数约 1/4 效率）。 | `artifacts/artifacts/frozen-analysis.json` → `nightly_calls`、`nightly_observe`(inserted 173)、`cost_per_stored_candidate`；`report.md` §1 第 1 条、§3.1 表 | direct_evidence | "落地"= 入库条数，按调用数口径；未含 token（无计量）；1298 未含 reflect 12。 | 重要 |
| S02-K2 | 研究循环里最贵的不是"研究"而是"默认跑满的回路形状"：每个 seed 固定 2 轮探索 + 1 次强制结论，268 次结论中只有 14 次在第 0 轮收束（分布 0:14 / 1:115 / 2:139）。 | 表明浪费是结构性、与模型聪明程度无关，任何更聪明的模型也改变不了"每 seed 至少 2 次调用"。 | `artifacts/artifacts/early-stop-signal.json` → `conclusion_round_dist`；`report.md` §2「默认跑满」 | direct_evidence | 统计自冻结期 research_trail 的 conclusion 轮次；不含 budget_exhausted / provider_blocked 等非结论行。 | 重要 |
| S02-K3 | 每轮把此前全部工具结果原样重发进 prompt，形成 O(k²) 的证据重发：按 trail 中被截到 800 字符的 note 计，证据字符 736,891 中 290,171（39.4%）出现在后续轮次的 prompt 里（下界）；若按 3000 字符还原则约 1,029,371 / 2,606,891（39.5%）。 | 把"证据重发"从直觉变成可计量的成本项，是"证据台账化"改造的依据。 | `artifacts/artifacts/frozen-analysis.json` → `evidence_resend_lower_bound`；`artifacts/artifacts/token-model.json` → `evidence_resend_est` | supported_inference | **是下界**：trail 的 note 被 clip 到 800 字符，真实 transcript 上限 6000；重发比例随真实长度上升。 | 重要 |
| S02-K4 | seed 类型比模型更能预测产出：note 32 seed→17 胜（8.5 次工具调用/胜）、open_sample 67→16、unexplained_failure 86→11、repeated_failure 18→1（111 次工具调用/胜）、topic 14→0（93 次工具调用全打水漂）。 | 给出"先验剪枝"的可操作对象，并说明按显著性回扫历史失败是低信噪比操作。 | `artifacts/artifacts/frozen-analysis.json` → `research_by_seed_kind`；`report.md` §1 第 3 条 | direct_evidence | 全量 220 seed 的历史统计；近 30 天窗口结论一致（topic 0/25、note 17/32、repeated 4/25）；单 seed 的"胜"= NEW_COGMENT，非长期价值。 | 重要 |
| S02-K5 | 机制解释：`note` 种子是 Agent 在工作过程中自己标记的线索，注意力与材料已匹配（先被筛选过一次）；`repeated_failure` 是按显著性回扫历史失败，本质是低信噪比重搜。 | 提供了"为什么看起来最有深度的种子反而最差"的解释，使剪枝从调参变成有理由的设计。 | `report.md` §2 末段（跨领域类比表述） | hypothesis | 无独立实验；只有 §1.3/§3.3 的类型产出率作为间接支持。 | 一般 |
| S02-K6 | 系统没有价值/成本反馈：`model_call` 表 0 行、无 token 记账；`research_trail` 只记 conclusion，不记 token、时长、是否被下游使用；唯一的采用计数 `used_count` 最后更新停在 2026-12-10（366 行，全部为外部导入的 `mig_` 行）。 | 定位了"为什么调度器只能按调用数做预算"这一根本约束，是后续任何价值优化方案的前提。 | `report.md` §1 第 5 条；`artifacts/artifacts/frozen-analysis.json` → `cognition_use_research_vs_other`（research used_any=0 vs other 366）；`change-summary.md` 第 4 条 | direct_evidence | `used_count` 停更是历史写入路径问题，不是"无人使用"的证据（见 S02-K7）。 | 重要 |
| S02-K7 | "`used_count` 停更"不等于"研究产出无人使用"：改用活信号 `injected_count`，12-10 之后队列中 research 的 project 级 3/14（21.4%）vs 其它 136/457（29.8%）、machine 级 1/19（5.3%）vs 4/36（11.1%）；而 research 在这份历史里从未产 user 级认知，user 级恰是注入主力（252/318=79.2%），故注入率低有一部分来自作用域构成而非质量，二者尚不能区分。 | 示范了如何在信号失效时换一个仍存活的代理信号，并明确指出混淆来源。 | `report.md` §3.2 第 3 小点（含 12-10 之后队列的分层计数） | supported_inference | 混合计数：project 级 3/14 与 machine 级 1/19 是 research 侧，"其它"侧分母为 457/36；作用域构成与质量的相对贡献未做分离实验。 | 重要 |
| S02-K8 | 反事实回放给出可调的"成本—胜率"前沿：在线收益调度 θ=0.03 省 3.4% 调用且 0 胜损失；θ=0.04 省 23.8% 但丢 6 胜（13%）；θ=0.08 省 68% 调用却只保留 51% 的胜——价值/成本拐点应作为显式产品决策而非隐式默认。 | 把"省多少"变成一个可被产品选择的显式权衡，并显示存在一个明显的非线拐点。 | `artifacts/artifacts/token-model.json` → `policy_frontier`；`artifacts/artifacts/policy-simulation.json` → `policy_B_online_yield_scheduler`（171 kept / 425 calls / 39 wins / 133 saved / 6 lost）；`report.md` §1 第 4 条、§5 表 | supported_inference | **回放不是因果实验**：剪枝后 seed 集合改变、次日产出会变；分母为 trail 可重建的 558 次调用（日志为 591，两者口径差已注明）。 | 重要 |
| S02-K9 | 口径辨析：`frozen-analysis.json` 的"零产出类型停投"只停 `topic`（14 seed / 32 次调用 / 0 胜损失），而 13.6% 的 research 调用节省来自"硬停 topic+repeated_failure"（32 seed / 76 次调用 / 丢 1 胜 2.2%），两者不可混用。 | 防止把 13.6% 当作"零产出剪枝"的收益承诺；零产出剪枝的真实幅度小得多。 | `artifacts/artifacts/frozen-analysis.json` → `policy_P1_drop_zero_yield_kinds`；`artifacts/artifacts/policy-simulation.json` → `policy_D_disable_dead_kinds`；`report.md` §1 第 4 条 vs §3.3 第 1 条 | direct_evidence | 76/558=13.6%、32/558=5.7%；两种口径的样本与损失不同。 | 重要 |
| S02-K10 | "第一轮 0 个不同 episode 命中即强制结论"是可用的零损失早停信号：12 个（或含 =1 的 14 个）种子 0 胜，可省 10 次调用；样本太小不能默认开启。 | 给出一个便宜且看似安全的早停判据，同时标明其样本不足以支撑默认行为。 | `artifacts/artifacts/early-stop-signal.json` → `winrate_by_distinct_ep_round0`（0: 12 seeds/0 胜、1: 2 seeds/0 胜）与 `rule_stop_after_round0`（max=0 → 12 stopped/10 calls/0 lost；max=1 → 14 stopped/10 calls/0 lost）；`report.md` §3.2、§4 P2 | supported_inference | n=14；且 `policy-simulation.json` 的 `policy_A_stop_after_zero_evidence_round0` 在另一口径下算出 seeds=0、calls_saved=0，与 `early-stop-signal.json` 不一致（"0 命中"定义不同），两处数字不可直接引用。 | 一般 |
| S02-K11 | 用"每调用产出数"给学习通道排名会系统性低估研究通道：43 条研究产出中 36 条（84%）是 insight/lesson，其它来源为 51%，研究产出单位价值可能更高。 | 防止用单一效率指标做跨通道剪枝决策。 | `report.md` §6 第 3 条；`change-summary.md` 未决问题 1 | supported_inference | "单位价值更高"未测；84% vs 51% 是类型构成比较，非价值比较。 | 一般 |
| S02-K12 | 产出分布非平稳（12-10 外部记忆导入、12-13 单 unit 调用上限、12-18 note 额度自适应），统一 30 天先验不稳，剪枝必须用在线先验（只用更早结束的 seed）+ 探索下限 + 样本不足不剪。 | 决定剪枝算法的形态，而非某个阈值数字。 | `report.md` §6 第 4 条、§4 P1；`artifacts/patches/research-yield-scheduler.patch`（`seedYieldPriors()` 只统计已决 trail 行、30 天窗口） | supported_inference | 非平稳性由 trail 中若干配置变更日期推断得出，非受控对比。 | 重要 |

**冗余识别参考（S02）**

1. "先测量再优化" —— 通用方法论，S02 的具体内容是"按哪种口径测"。
2. "多轮对话重发上下文会变贵" —— O(k²) 复利是通用工程常识，具体数值与协议是材料特有。
3. "样本量不足的规则不能默认开启" —— 常识性告诫。

---

## S03 — 研究 prompt 的成本构成与确定性闸门（report.md / change-summary.md / process.md / evidence-index.md / resources.md）

| id | content | why | source | evidence_level | condition | criticality |
|---|---|---|---|---|---|---|
| S03-K1 | 重放 659 轮研究者 prompt（2.48M token）得到成本构成：每轮重发此前全部证据占 44.2%，同一 6,381 字符 system 前缀占 42.5%，种子文本 12.6%，本轮新增证据 32.6%——与"这次要判断什么"无关的成本超过了新增证据本身。 | 是全批材料里最精细的成本分解，把"贵"从模型档位转移到协议形状。 | `artifacts/evidence/prompt-decomposition.json`（evidenceResendShare 0.442 / systemShare 0.425 / seedShare 0.126 / evidenceNewShare 0.326）；`artifacts/evidence/research-prompts.txt` | supported_inference | 无 LLM 的确定性重放：按 trail 工具调用 + `makeTools(maxChars=6000)` 重建 prompt，token 用 CJK 1 字≈1 token、其它 0.25 折算。 | 重要 |
| S03-K2 | 端点侧两个实测事实：(a) prompt cache 可用——同 6.4K system 的第二次调用 `cached_tokens=1280/1531`（83.6%，Pro 档；flash 档 1472/1531）；(b) 按 CJK 1 字/token 估算比 Pro system 实际高估 4.9%（估 1598 vs 实测 1531），故所有 token 数字为 ±10% 量级、只用于比较不作账单。 | 直接改变"成本结构"的解读：system 部分在账单上约打两折，而重发的证据因前缀变长并不在缓存内、仍全额计费。 | `artifacts/evidence/pro-cache-probe.txt`、`cache-probe.txt`；`report.md` §3.3 | direct_evidence | 缓存命中只在"前缀完全相同"时成立；探针只测了同一 system 连续调用两种情形，未测长前缀下的实际缓存边界。 | 重要 |
| S03-K3 | 稳态（最近 14 晚）研究循环 315 次 + 反思 11 次 Pro 调用占 54% 调用，observe 为 256 次 Flash；研究循环自身 prompt 约 1.42M token、每条新认知约 47K token。 | 确定"第一刀必须落在研究路径上"，并给出研究路径的 token 密度。 | `artifacts/evidence/last14-accounting.txt`（researchShare 0.541）；`artifacts/evidence/replay.json` → `nightlyRecent`、`models`（research=deepseek-v4-pro）；`report.md` §1.2 表 | supported_inference | token 为字符估算（见 S03-K2）；"每条新认知 47K"仅含研究循环自身 prompt，不含模型输出与工具回传账单差。 | 重要 |
| S03-K4 | "研究什么"的边际产出相差一个数量级：note 4.7 次调用/新认知、open_sample 12.8、unexplained_failure 28.1、repeated_failure 62、topic 与 cross_project 为 0；而系统对所有 kind 用同一套昂贵协议与配额。 | 与 S02/S04 同向但独立复算的结论，三份材料互为交叉验证。 | `artifacts/evidence/replay.json` → `byKind`（note 32 runs/80 calls/17 new、open 78/192/15、unexplained 93/253/9、repeated 25/62/1、topic 25/56/0、cross 2/4/0） | direct_evidence | 种子"运行"按 trail 的 round 重置切分估计，与日志 calls 有 ±5% 偏差；"new"= NEW_COGMENT 类结论，42 条结论对应 43 个 distinct cognition id，两个数不可混用。 | 重要 |
| S03-K5 | 价值闭环是断的：43 条研究来源认知只有 8 条被注入（19%）、0 条有 `used_count`；全部 366 条 `used>0` 行都是 12-10 外部导入的 `mig_` 行，`effective_count` 恒 0。结论是"成本可测、收益不可测"。 | 这是全批材料反复确认的结构缺口：没有它，所有"省了是否损失认识"的承诺都不可核验。 | `artifacts/evidence/usage-signal-validity.txt`；`artifacts/evidence/saved-status.txt`（research cogs: active 31/inj 8、candidate 12/inj 0）；`artifacts/evidence/replay.json` → `downstream` | direct_evidence | 库为冻结终态，"当时没被注入"≠"未来不会被注入"（12-10 后 created 的 injected>0 有 22 条，说明存在时间滞后）。 | 重要 |
| S03-K6 | 一个零成本确定性准入闸（空 objective / 14 天内重复且无新 episode / 低产 kind 每天合计 1 个）重放全部 267 次运行：190 放行、77 拦下，调用 659→469（−28.8%）、prompt token 2.47M→1.82M（−26.3%），被拦运行中当时产出新认知的仅 3 条且 0 被注入、0 被使用。 | 证明"零成本纪律"这一档也能拿到两位数节省，且损失项可被逐条列出核验。 | `artifacts/evidence/replay-patched-triage-all.txt`（byReason: empty_objective 32 / low_yield 32 / 重复无新料 13；gatedNewCognitions 3）；`artifacts/patches/research-triage.patch` | supported_inference | **回放消融，不是重跑调度器**；3 条被闸掉的认知是真实产出，"0 注入"只说明当时没被用。 | 重要 |
| S03-K7 | 同一闸门在近 14 天窗口只省 7.1% 调用、丢 1 条新认知（0 注入），因为 12 月的冷却期已修掉大部分历史垃圾（早期 12-03 单日 27 个重复 seed）。 | 决定闸门的定位：防积压/历史垃圾，而不是长期收益来源——避免把一次性清理算作持续节省。 | `artifacts/evidence/triage-gate.txt`（window 13 天、137 runs、9 dropped、savedShare 0.071）；`artifacts/evidence/dup-runs-by-date.txt`；`report.md` §3.1 | supported_inference | 窗口为 2026-12-10 起 13 天，与"近 14 晚"不是同一口径；两处节省比例不可相加。 | 重要 |
| S03-K8 | 把 LLM 单向分流作为独立一层不划算：Flash 单调用在 12 个回溯种子上与完整循环结论一致率 66.7%（TP4/FN2/FP2/TN4，漏 2 个真产出、误放 2 个空跑），分流成本约 1,008 token/seed 而完整循环约 9.3K prompt token/seed，拦下的 17/35 次调用只换回约 3 倍分流成本。 | 用一次小规模活体实验否掉"再加一层便宜的模型筛选"这一自然提案，并给出可行替代（与判断合并为一个 call）。 | `artifacts/evidence/triage-shadow.json` / `triage-shadow.txt`（triageTokens 12091、avg 1008、agreement 0.667、skippedCalls 17 / totalCalls 35）；`artifacts/evidence/triage-meter.jsonl` | direct_evidence | **n=12 个种子，66.7% 不是普适准确率**，只能支持"在这个样本上不足以支撑独立分层"；样本按 6 个真实 NEW + 6 个真实 NOTHING 选取，存在选择偏差。 | 重要 |
| S03-K9 | 确定性预取（seed objective 做一次 BM25 top-10）可覆盖 `NEW_COGMENT` 结论引用外部证据的 61%（42/69 条外部引用命中；30 条有外部证据的结论中 21 条至少命中一条；0 条结论无 query 证据）。 | 给"用确定性检索替代模型搜索轮"提供了可量化的上限依据。 | `artifacts/evidence/prefetch-coverage.txt` | supported_inference | 是对**历史结论所用证据**的回溯覆盖率，不代表新协议下模型产出会等价（无活体 A/B）。 | 一般 |
| S03-K10 | 协议侧的可量化反事实：每轮只发本轮新增证据（O(R) 而非 O(R²)）省 11.6% prompt token（2,481,193→2,192,483）；硬截断到 6K 字符省 17.6% 但会丢 prompt 尾巴，不推荐。 | 给出"协议改造能拿到多少"的量级，并标出看似更优但有害的变体。 | `artifacts/evidence/prompt-protocol.json`（savingPct: incremental 0.116 / cap6000 0.176） | supported_inference | 纯重放模拟；incremental 方案要求模型自己记摘要，是上界估计，未做活体验证。 | 一般 |
| S03-K11 | 反思按 opportunity 触发本身是对的，但每次都做全量回顾把及时性变成了日更：13 晚 12 次、单次材料 21,961 字符、结果 11 次 sufficient + 1 次 abstraction；按周间隔重放只保留 2/12 且会丢掉唯一的 abstraction。 | 因此正确动作是"合并多个 opportunity、每晚最多 1 次"，而不是简单退回周间隔——后者会滑掉窗口内唯一产出。 | `artifacts/evidence/reflection-cost.txt`（signals: abstraction 1 / sufficient 11；opportunity→review 延迟 avg 48.5h）；`artifacts/evidence/reflect-size.txt`（materialChars 21961）；`artifacts/evidence/replay.json` → `reflectionCadence`（weeklyOnly kept 2 / skipped 10） | supported_inference | 重放基于当前 opportunity 分布；单一 abstraction 样本意味着"会丢掉它"是结构上必然而非统计结论。 | 一般 |
| S03-K12 | observer 侧两个口径问题：(a) chunk 6000→12000 使 observe 调用 −22.5%（2622→2031）但 token 只 −7%（7,884,211→7,337,603），因 token 主力是 L2（每 session 1 次、digest ≤9000 + 2336 system），L1 只占调用数 34%；(b) direct 组 `understood` 仅 8–9%、chunked 组 64–65%，但 direct 多为 1 回合 thin session 打包组，差异被会话长度/信息量混淆，不能据此说 chunk 化更好。 | 防止"调 chunk 省 token"和"direct 模式更高效"这两个被数据否掉/被混淆支持的结论。 | `artifacts/evidence/chunk-size-tokens.txt`；`artifacts/evidence/replay.json` → `observe`（l1Share 0.34、direct n=414 understood 35、chunked n=1130 understood 725）；`artifacts/evidence/session-gate-analysis.txt`、`direct-cohort.txt` | supported_inference | 为模拟重放，不是实跑；与 S01 的 −41% 调用 / −12% 字符结论来自不同重建口径，不一致时以各自条件为准，不得取平均。 | 一般 |

**冗余识别参考（S03）**

1. "prompt cache 能降低固定前缀成本" —— 通用产品事实，材料特有的是命中比例与边界。
2. "重放/反事实不是因果实验，需要前瞻 A/B" —— 方法论常识。
3. "没有度量就没有优化" —— 通用常识。

---

## S04 — 研究预算应投向哪些种子（report.md / change-summary.md / process.md / evidence-index.md / resources.md）

| id | content | why | source | evidence_level | condition | criticality |
|---|---|---|---|---|---|---|
| S04-K1 | 生产 `model_call` 表 0 行、`learning.log` 只记 `observe.calls / research.calls` 等计数；快照里的 `DSH_LEARNING_METER` 钩子生产未启用，因此系统目前无法回答"每条长期认识花了多少 token"。 | 把"资源效率不可度量"定位为结构缺陷而非本轮研究的取样问题，是所有后续建议的前置条件。 | `report.md` §1；`change-summary.md` 第 1 条；`artifacts/evidence/nightly_stage_calls.json`（仅阶段调用计数） | direct_evidence | 快照 commit 7177596 + `WORKING_TREE.diff`；`meter()` 仅在设了环境变量时写。 | 重要 |
| S04-K2 | 38 个 nightly 还原 1310 次调用：observe 611（47%）、research 591（45%）、tier-plan 96（7%）、reflect 12（1%）；最近 10 晚 473 次中 research 247（52%）已超过 observe 176（37%）。 | 显示成本重心随时间向研究路径迁移，限定"最近 10 晚"与"全期"口径的差别。 | `artifacts/evidence/nightly_stage_calls.json`；`artifacts/evidence/analyze_stdout.txt`（nightly_all / nightly_last10） | direct_evidence | 只读冻结日志与库的离线重算；未跑 nightly、未调模型端点。 | 重要 |
| S04-K3 | 254 个研究种子运行 / 644 次调用 / 50 条新认识的按类型产出：note 53.1%（4.7 次/新认识）、open_sample 23.4%（10.5）、repeated_failure 16.0%（15.5）、unexplained_failure 11.8%（23.0）、topic 25 次运行 0 产出、cross_project 2 次运行 0 产出。 | 给出"最贵与最便宜的种子相差 4.9 倍"的具体数表，并提供零产出类的识别依据。 | `artifacts/evidence/research_yield_by_kind.json`（TOTAL yield 0.197、calls_per_new 12.9）；`report.md` §2.1 表 | direct_evidence | "运行"= 同一 seed_ref 的一次连续研究（round 0 起、带 conclusion 的行止），跨天重研究另计；`prompt_tokens_lb` 是按工具结果截到 800 字符再除 3 的**下界**。 | 重要 |
| S04-K4 | 50 条研究新认识对应 42 个不同 cognition id，其中 30 个已 active（lesson 17、insight 10、procedure 3）、12 个 candidate——研究命中不是凑数，多个结论被同一认知去重吸收。 | 回应"研究产出是否注水"的质疑，说明低条数不等于低信息量。 | `artifacts/evidence/research_findings_status.json`；`report.md` §2.1 第 2 条 | direct_evidence | `active` 只代表通过闸门，不等于正确或长期有用；未做盲评。 | 一般 |
| S04-K5 | "把研究压成一轮工具 + 结论"是净恶化：50 条新认识中 26 条（52%）在两轮工具之后才定论，且这 26 条第一轮都有命中；硬砍省 138/644 调用（21.4%），但每次新认识的调用从 12.9 升到 21.1。 | 用数据否掉最直觉的省法，并给出恶化幅度，防止"省 21% 调用"被误当成收益。 | `artifacts/evidence/research_counterfactual.json` → `one_tool_round`；`artifacts/evidence/research_finding_round.json`（concluding_round_histogram: 1→24、2→26） | supported_inference | **回放模拟的降幅，非实测**；"26 条第一轮都有命中"是该回放中的事实，不保证前瞻同样成立。 | 重要 |
| S04-K6 | 按历史产出率自动停投只在零产出类型上安全：白热 6 次且阈值 <6% 时只停 `topic`（19 次运行、42 次调用 = research 的 6.5%、全部调用的 3.2%），新认识 0 损失；放宽到白热 10 次 / <10% 则停掉 24 次 `unexplained_failure` 并丢 4/50（8%）。 | 给出"门控只清零产出类型、不能裁有产出的失败种子"的量化边界。 | `artifacts/evidence/research_counterfactual.json`（`zero_yield_gate_warmup6`、`yield_lt_6pct_warmup6`、`yield_lt_10pct_warmup10`、`topic_only_gate_warmup3`） | supported_inference | 阈值是看完历史后定的，存在选择偏差，必须前瞻验证；`topic` 仅 25 次运行，0 产出可能是样本不足。 | 重要 |
| S04-K7 | 产出率最高的来源反而在排队：最后一条 nightly 的 `notes.counts.pending = 75`（库中 notes 状态 pending 79），而 `researchNoteSeeds` 上限只有 6 条/晚。 | 指出当前预算与边际产出最直接的错配，是"按边际产出重排额度"这一更大空间的前提。 | `report.md` §2.1 末段、§6 第 3 条；`artifacts/evidence/artifacts_context.json` → `notes_by_status`（pending 79 / merged 17 / deferred 15） | direct_evidence | 75（nightly 计数）与 79（库聚合）是两种口径，不合并；两者相差原因未在材料中定位。 | 一般 |
| S04-K8 | 认知库容量侧存在可见的第二个小成本：1241 条（induction 950 / external 291）中 active 709、candidate 498、retired 34；active 行中有 18 对 Jaccard>0.7 的近重复，多数来自 12-12 导入的 external 记忆，导入路径绕过了 `applyCandidate` 的 0.82 去重阈值。 | 指出"占位与候选容量"的成本来源，并定位到具体代码路径（导入绕过闸门）。 | `report.md` §2.3；`artifacts/evidence/artifacts_context.json` → `cognition_status_origin`、`stage_saved_signals`（below_threshold 98 / env_fact_unverified 101 等） | supported_inference | Jaccard>0.7 与 0.82 阈值不是同一指标（不同相似度定义），18 对与阈值的关系未逐一验证；报告未给保存信号计数的唯一口径（98 vs 97）。 | 一般 |
| S04-K9 | 反思阶段必须与研究种子分开统计：`reflect` 也写在 `research_trail` 里（seed_kind='reflect'），12 次运行/12 次调用仅 1 次 abstraction（产出率 8.3%、12.0 次调用/条），11 次 sufficient。 | 防止把 reflect 行混入研究 seed 产出率后得出错误结论——这是本材料明确纠正的一处口径错误。 | `artifacts/evidence/reflect_stage.json`；`artifacts/experiments/analyze_cost.py`（`REFLECT_FINAL` 与 `is_finding()` 的分支） | direct_evidence | reflect 的产出类型是 abstraction/correction/gap/reconstruct，与 NEW_COGMENT 类不同义，不能同列。 | 一般 |
| S04-K10 | research 只贡献 1241 条库存中的 50 条（induction 950 条），因此只优化 research 的天花板有限（45–52% 调用）。 | 校准降本预期，避免把 research 优化当成整体学习系统效率的解。 | `report.md` §5 第 4 条 | direct_evidence | 天花板估算基于当前阶段调用占比，未考虑 observe 侧的其它可省项。 | 一般 |
| S04-K11 | "失败驱动种子最有价值"这一原判断并未被数据否掉：在"新认识条数"口径下 `unexplained_failure` 最贵最低产，但"避免重复错误"的长期价值无法用条数衡量，因此方案只停零产出类，不按产出率裁失败种子。 | 把口径局限写进结论本身，明确区分"未证实有效"与"已证实无效"。 | `report.md` §3 原型 B 限制、§5 第 5 条；`change-summary.md`「原判断的变化」第 2 条 | supported_inference | 该价值维度在本材料中完全没有数据，属未测而非已测为负。 | 重要 |
| S04-K12 | 同一材料内存在并存的计数口径，不可合并：nightly 日志的 research 调用为 591 次，而 `research_trail` 还原为 656 次（含 12 次 reflect 与手工/backfill 的 research 运行）。 | 是全部四份材料共有的口径陷阱，若不标注会把不同分母的百分比并排比较。 | `report.md` §2.1 口径差异注；`artifacts/experiments/analyze_cost.py` 头部注释（"A seed run is one contiguous study…"） | direct_evidence | 报告的百分比已同时给出两种分母；引用任一比例时须带上其分母。 | 一般 |

**冗余识别参考（S04）**

1. "token 成本必须计量" —— 通用常识，S04 特有的是"哪个表是空的、哪个钩子没开"。
2. "不要用单一指标给通道排名" —— 常识性告诫。
3. "样本小的时候不要下普适结论" —— 常识性告诫。

---

## 跨材料口径说明（供引用时对齐，非新增认识）

- 四份材料都基于同一份冻结库（`data/learning-frozen.db`，2026-12-22 20:37 CST 镜像）与同一段日志（2026-12-03~12-21），但**研究"种子运行"的切分定义不同**：S01/S02 用 220 个 seed（`research-replay.json` 557 次调用），S03 用 267 次运行（659 轮），S04 用 254 次运行（644 次调用）。因此按 kind 的产出率在四份材料中数值不同，**不可取平均、不可合并计数**。
- observer 侧 chunk 结论的方向一致但幅度不同：S01 重建 −41% 调用 / −12% 字符，S03 −22.5% 调用 / −7% token。差异来自重建口径（是否含 L1 深度归约、字符→token 折算方式不同），引用时须带各自条件。
- "research 是最大成本项"这一结论在 S02/S03/S04 中成立且口径各异（45.5% / 54% / 45%→最近 10 晚 52%）；S01 未采用该结论，其第一成本源是 observer 的 chunk 路径（两者的分母与阶段划分不同，不可直接对立）。
- 四份材料一致指向同一个缺口：生产无 token 计量（`model_call` 表空），且采用类信号 `used_count` 自 2026-12-10 起停更；因此所有"省了多少且不损失长期价值"的主张都停留在"未注入/未使用"这一代理层。
