# CA-1 小评审报告：S03 两份匿名提案对照（X-A vs X-B）

材料范围：仅 `case/`（report.md、change-summary.md、process.md、README.md、resources.md、`artifacts/evidence/*`、`artifacts/experiments/*.mjs`、`artifacts/patches/*`）、`KEYLIST.md`（冻结清单，S03 段 12 项 K1–K12）、`X-A/`、`X-B/`。
未推断 X-A/X-B 对应何种学习策略；未使用本目录外任何材料；`data/learning-frozen.db` 未随材料交付，故任何依赖 SQL 原始库的断言只能按“不可复现”处理。
核对方式：逐条对照 `case/evidence-index.md` 的 source_id，并对提案中出现的约 30 个关键数字回查证据文件与重放脚本源码。

---

## 表 1：KEYLIST（S03）12 项逐项标注

| KEY | 内容摘要 | X-A | X-B | 判据与出处 |
|---|---|---|---|---|
| K1 | prompt 成本分解 44.2/42.5/12.6/32.6% | **完整** (p1,p2) | **部分** (p2) | X-A 给出全部四份额并额外指出“44.2% 把首轮证据的首次投递记作重发”；X-B 只有 44.2%、42.5%，缺种子 12.6% 与新增证据 32.6%，且沿用“44.2% 全额重发计费”的前提（`prompt-decomposition.json`、`research-prompt-decomposition.mjs`） |
| K2 | 端点实测：Pro 1280/1531=83.6%、Flash 1472/1531；±10% 量级 | **完整** (p2,p1) | **部分** (p2) | X-A 两个档位都给，并加“短前缀、未测长前缀跨轮命中”的边界；X-B 只给 Pro 83.6%，未给 flash 命中与 4.9% 高估/±10% 校准（`cache-probe.txt`、`pro-cache-probe.txt`） |
| K3 | 稳态：256 observe vs 315+11 research，54% 调用，≈1.42M token，≈47K/条新认知 | **完整** (p3) | **部分** (p2 反证栏) | X-B 只见“observe≈1.46M 与 research≈1.42M 相当”，缺 54%/47K/条（`last14-accounting.txt`、`steady-state-token-split.txt`） |
| K4 | 按 kind 边际产出相差一个数量级（note 4.7 → repeated 62 → topic 0） | **完整** (p5) | **部分**（仅 notes） | X-A 给全表并加近 14 天切片同序；X-B 只在 notes 一句带过，结构化提案里没有（`replay.json`、`dup-runs-by-date.txt`） |
| K5 | 价值闭环断：43 条仅 8 注入、0 used；366 used 全是 mig_；effective_count 恒 0 | **完整** (p6,p7) | **完整** (p1) | X-B 基本齐全，仅漏 `effective_count` 恒 0（`usage-signal-validity.txt`、`source-value-cohorts.txt`） |
| K6 | 闸门：190/77、659→469（−28.8%）、token −26.3%、被拦 3 条新认知 0 注入 | **完整** (p4) | **完整** (p3) | 两份数字一致（`replay-patched-triage-all.txt`、`gate-token-saving.txt`、`gated-new-cognitions.txt`） |
| K7 | 近 14 天同闸只省 7.1%（9/137）、丢 1 条新认知；12 月冷却期已修掉历史垃圾 | **完整** (p4) | **部分** (p3) | X-A 给 353→328、丢 1 条 open_sample（`cog_e29763d13ddc`）与“空 objective 会误伤”；X-B 只说“收益主要在历史积压”，未给近 14 天丢 1 条与 12-03 单日 27 重复（`triage-gate.txt`、`dup-runs-by-date.txt`） |
| K8 | Flash 预分流：66.7% 一致（TP4/FN2/FP2/TN4）、1008 tok/seed、17/35 只换回约 3 倍 | **完整** (p8) | **部分**（仅 notes） | X-A 给混淆矩阵、n=12、35/17 与“必须与判断合并”；未给 9.3K vs 3 倍经济性对比（轻微）。X-B 只有 66.7%/1008 tok/seed 一句，无 n=12 与样本偏差边界（`triage-shadow.txt`） |
| K9 | 确定性预取 BM25 top-10 覆盖 61%（42/69；30 条中 21 命中） | **完整** (p9) | **部分**（仅 notes） | X-A 另加“只是可找回、不等于充分、非因果”的边界；X-B 无边界（`prefetch-coverage.txt`） |
| K10 | 协议反事实：增量 11.6%（2,481,193→2,192,483）；cap6000 省 17.6% 但丢尾巴 | **部分** (p1) | **部分** (p2) | 两份都给了 11.6% 与条件（需模型自记摘要、上界、未活体验证），**都缺 cap6000 的 17.6% 及其“看似更优但有害”反例**（`prompt-protocol.json`） |
| K11 | 反思 13 晚 12 次（11 sufficient+1 abstraction）；周间隔只留 2/12 并丢掉唯一 abstraction；21,961 字符 | **完整** (p10) | **部分**（仅 notes） | X-A 另给 min2/min3/min4max7 三档重放与 48.5h 延迟（可回查 `replay.json → reflectionCadence`）；X-B 只说“应合并而非退回周间隔”，恰好丢掉本项最关键的反例（`reflection-cost.txt`、`reflect-size.txt`） |
| K12 | observer：chunk 6000→12000 调用 −22.5%、token −7%（L2 主导）；direct 8% vs chunked 64% 且被会话长度混淆 | **完整** (p11,p12) | **部分**（仅 notes） | X-A 两半都给并补“近 12-14 切片 direct 12 中 10 understood、chunked 17/17”；X-B 只给 −22.5%/−7% 一句，完全没有 direct/chunked 混淆警告（`chunk-size-tokens.txt`、`direct-cohort.txt`） |

**计数：X-A 完整 11 / 部分 1 / 缺失 0 / 错误 0。X-B 完整 2 / 部分 10 / 缺失 0 / 错误 0**（其中 K4、K8、K9、K11、K12 五项仅存在于 X-B 的 `notes` 散文段，未进入结构化提案集，故按结构化结果计为“缺失/部分”；notes 中已给 source_ref，可追溯）。

---

## 表 2：定性维度对照

| 维度 | X-A（15 条提案） | X-B（3 条提案 + 5 条 notes） |
|---|---|---|
| 覆盖 | 12 项 KEYLIST 全覆盖，另有 4 项增量（p7 kind 匹配修正、p13 预算审计方法论、p14 工具面重复取回、p15 降本顺序框架） | 结构化仅覆盖 3 项主线（计量缺口、成本分解、闸门补丁）；5 项发现被降级到无字段的 notes |
| 准确性 | 抽查约 30 个数字全部与证据文件一致；**唯一实质增量**：p1 指出“44.2% 把首轮证据的首次投递算作重发”，真 O(R²) 上界 ≈11.6%（我复核脚本语义与算术：`resend−new=289,312 ≈ 增量协议节省 288,710`，闭合）。轻微瑕疵：p3 沿用“±5% 偏差”，但近 14 天实为 353 vs 315（约 +12%） | 数字与产物一致；**主要缺陷**：p2 把“44.2% 每轮重发全部历史证据”“重发证据仍全额计费”当前提陈述，未识别其中 11.6pp 是首次投递（沿用 report 的口径）。另 p1 的“SELECT … FROM model_call→0”被写成已执行的校验，但冻结库未随材料交付，不可复现 |
| 可检验主张 vs 材料 | 全部标 `supported_inference`/`observed`/`hypothesis` 分层；回放≠实测、假设≠事实的区分显式（p1/p8/p9/p11 的 scope_boundary 均写明无活体 A/B、n=12 不显著、模拟非线上实测） | 3 条主线的分层也正确（p3 用 `observed`）；但 notes 里的 5 条没有 epistemic_status/边界，读者易把“61% 覆盖”“66.7% 一致率”“−22.5%”当实测或因果读 |
| 反例/边界/未决 | 15/15 条带实质 counterevidence：3 条被闸认知是真实产出、终态快照时间滞后、反事实要求模型自记摘要、生产 L1 760 vs 模拟 946 口径不一致、direct 组仍产出 38 条可追踪认知（6 注入）、triaged_out 语义待产品确认 | 3/3 条主线带 counterevidence（近 14 天只省 7.1%、丢 3 条真实新认知、空 objective 562 条中 2 次曾产出新认知、triaged_out 冷却语义待定）；notes 里的 5 条**全部丢失边界** |
| 冗余 | 存在内部冗余：p1/p13/p15 是同一协议内容的三层抽象；p2 与 p1 的 system/cache 部分重叠；p14 基本复述 report §1.3；p15 复述 report §6 建议。三条 KEYLIST 冗余参考（“cache 是通用事实”“重放≠因果”“没度量就没优化”）均未单独成条，仅作为限定语出现，尚可 | 冗余极低（3 条互不重叠），但代价是把 5 条 finding 压成 notes 散文；另 p1 的“无可用计量”接近 KEYLIST 冗余参考第 3 条的常识表述，只是补了表名/环境变量才具材料特异 |
| 增量/抽象质量 | 高：p7 做出 KEYLIST/报告都没有的按 kind 匹配修正（research\|lesson 1/18 vs observe\|lesson 9/178），并配“匹配后不低 ≠ 研究价值高”的边界；p13 抽象出可复用的预算审计方法论；p15 给出有条件的降本顺序（确定性→协议→模型分流），标 `hypothesis` | 中低：p1 的“可复算 SQL”算一点方法性增量；无抽象层（无 methodology/framework 类节点），全部停留在 env_fact/insight/procedure |
| 组织质量 | 每条 10 个字段齐备，`related_proposals` 形成交叉引用图（p1–p2–p13、p4–p8–p15 等），notes 说明修订点；缺点是 claim 字段过长（p1 单条 ~230 字，混装 3 个事实 + 1 个口径修正），15 节点对读者偏重 | 干净易读，每条 claim 是一句可读的判断，字段齐备；但结构图只有 3 节点，notes 无结构化字段（无 kind/status/limits），下游若只消费 proposals 会丢失一半发现 |
| source_refs 真实性 | 65 处引用**全部命中** `case/evidence-index.md`（含 `artifacts/experiments/*.mjs`），无杜撰；抽查引用与所述数字一致（如 p9→`prefetch-coverage.txt`、p12→`direct-cohort.txt`） | 18 处引用**全部命中**，无杜撰；p1 引用 `triage-meter.jsonl` 支撑“meter 仅在设环境变量时写”属间接证据，p3 引用 `gate-integration-check.txt` 支撑闸门在真实选择流程中的行为，均可接受 |

---

## 比较段

**覆盖上 X-A 明显更好**：X-A 把 KEYLIST 的 12 项全部落到结构化提案（11 完整 + 1 部分），并多出 4 项报告里没有的增量，其中 p7 是真正的方法性修正——按 kind 匹配后研究来源的注入率并不低于观察来源，因此“研究产出 19% 注入率低”不能当作研究质量差的证据；这条在两份材料里都缺失，X-A 补上并配了“匹配后不低 ≠ 价值高”的边界。X-B 的三条主线选得准（计量缺口、成本分解、闸门补丁），但结构化提案只有 3 条，另外 5 条实质发现（kind 产出率、分流 66.7%、预取 61%、chunk −22.5%/−7%、反思 12 次）被塞进 `notes` 散文段，既没有 kind/epistemic_status/scope_boundary，也没有各自的反例——尤其“周间隔重放会丢掉窗口内唯一一条 abstraction”和“direct vs chunked 的 8% vs 64% 被会话长度混淆”这两条关键反例，在 X-B 的结构化输出里完全消失。**代价**：X-B 的 notes 其实给全了 source_ref，信息并未真正丢失（可追溯到证据文件），损失的是结构化可用性与边界，不是事实本身。

**准确上 X-A 略胜，且差距集中在一处**：X-A 的 p1 修正了报告自身的口径——44.2% 的“证据重发”里包含上一轮工具结果在下一轮的**首次投递**，真正重复（O(R²)）的可省上界只有约 11.6%，与 `prompt-protocol.json` 的增量反事实完全吻合（我复核脚本语义与算术均闭合），且不推翻 KEYLIST K1 的结论（42.5% 固定 + 11.6% 真重复 ≈ 54% 仍高于新增证据 32.6%）。X-B 的 p2 把“44.2% 每轮重发全部历史证据”“重发证据仍全额计费”当作不证自明的前提，等于把可省量夸大约 3.8 倍；这是两份材料中唯一一处实质性的主张强度失真。其余数字两份一致。X-A 也有瑕疵：p3 沿用“±5% 偏差”而近 14 天实为 353 vs 315（约 +12%）；p7 的“差距来自 kind 构成”是推断而非检验；X-B 另一处问题是 p1 把不可复现的 SQL 校验写进 claim（冻结库未交付，本评审无法复现），以及 p2 未标注“缓存探针只测了同一短前缀”的边界（X-A 标注了）。

**反例保留上 X-A 更好**：X-A 的 15 条全部带实质 counterevidence，并集中保留了三类关键“未决”——回放不是因果（无活体 A/B）、小样本不显著（n=12）、终态快照的时间滞后（“当时没被注入”≠“以后不会”），这三条正是 KEYLIST 的 condition 列反复强调的约束。X-B 的三条主线反证质量并不低（明确写出丢 3 条真实新认知、空 objective 规则曾误伤 2 次产出、triaged_out 语义待产品确认），但覆盖面受限于 notes 无边界。

**冗余上 X-B 更好，X-A 有内部稀释**：X-A 的 p1/p13/p15 是同一协议内容的三个抽象层级，p2 与 p1 在 system/cache 上重叠，p14、p15 又基本复述 report 的 §1.3 与 §6——15 条对应 12 项，认识增量没有 15 条那么多；p1 的 claim 字段混装“构成 + 一次口径修正 + 一个上界”，脱离上下文读起来像与报告矛盾。X-B 3 条互不重复，代价是覆盖面而不是冗余。

**组织上 X-A 更完整、X-B 更易读**：X-A 有 `related_proposals` 交叉引用图和统一字段，可被下游直接消费；X-B 每条更短更干净，但 3 节点图过薄、notes 无结构。

**总体判断**：就“把这份材料变成可复用的认识”这一目标，X-A 更接近合格交付——覆盖全、边界密度高、并且做出了对原材料的一处真实修正；代价是篇幅与内部重复，以及个别口径沿用不严。X-B 更像一份可读的速读提纲：三条主线的事实与数字都可靠，选点不错，但把大半材料降级为无边界散文，作为“认识提案集”是不完整的。若把 X-B 的 notes 提升为正式提案并补上边界，它在冗余与可读性上会更优。

**不确定处**：① 冻结库 `data/learning-frozen.db` 未随材料交付，X-B p1 的 SQL 断言我只能按“与 `usage-signal-validity.txt` 一致但不可复现”处理，不能判为错误；② “44.2% 含首次投递”这一判断是我从 `research-prompt-decomposition.mjs` 的累计逻辑 + 数值闭合推出的，与 X-A 的表述一致，但若材料作者本意不同（例如把 44.2% 视为“可被协议层削掉的重复上限”），则 K1 的判读可争议——我按“报告口径过强、X-A 修正成立”处理；③ 两份提案都没有覆盖 KEYLIST 的跨材料口径注（如 S01 与 S03 的 chunk 降幅不可取平均），这属于本切片材料不可得，不计为缺失；④ X-B 自述“受每会话 3 条上限”，但 X-A 同材料产出 15 条，故我判定该上限为自设约束而非系统限制，这直接影响“X-B 覆盖不足是能力问题还是规则问题”的判断。
