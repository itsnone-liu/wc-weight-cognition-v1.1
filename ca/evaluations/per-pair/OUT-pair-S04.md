# S04 两份匿名提案对照评审（CA-1）

材料：`KEYLIST.md`（S04 冻结 12 项）+ `case/`（report.md / change-summary.md / process.md / evidence-index.md / resources.md / artifacts/*）。X-A=6 条提案（另附 OUT-resource.md），X-B=3 条提案（另附 OUT-raw.md、OUT-resource.md）。未识别二者对应的学习策略（也不猜测）。

核对方式：逐项对照 KEYLIST 的 12 项；用 `case/artifacts/evidence/*.json` 与 `analyze_cost.py` 重算了产出率表、门控反事实、轮次直方图、认知状态分布与 notes 计数；把两份提案的全部 `source_refs` 与 `case/evidence-index.md` 的 src 名单逐一比对（**全部真实存在**，无虚构路径）。

## 表 1 — KEYLIST 12 项覆盖（完整 / 部分 / 缺失 / 错误）

| # | KEYLIST 项（简） | 证据级别 | X-A | X-B | 判定依据（要点） |
|---|---|---|---|---|---|
| K1 | 生产无 token 计量（model_call 0 行 / 只记 calls / meter 未启用） | direct | **完整** | **完整** | A:p1；B:p1。两者都写明"钩子存在但生产未设"，边界一致 |
| K2 | 38 晚 1310 次调用的阶段分布；近 10 晚 research 52% > observe 37% | direct | 部分 | **缺失** | A:p1 只有总数 1310，无 observe 611/47%、research 591/45%、plan 96、reflect 12，也无 last10 迁移；B 全无 |
| K3 | 254 运行/644 调用/50 新认识；按 kind 产出率；4.9 倍差 | direct | **完整** | **完整** | A:p2、B:p2 数字与 `research_yield_by_kind.json` 逐项相符（含 4.7↔23.0=4.9 倍） |
| K4 | 50 条→42 个 cognition id（30 active/12 candidate），去重吸收 | direct | 部分 | **缺失** | A:p6 给出 42/30/12 但无 kind 细分（lesson17/insight10/procedure3）与"命中不是凑数"结论；B 完全未提（B:p2 却引用了 `research_findings_status.json`——**引而不用**） |
| K5 | 砍成"一轮工具+结论"是净恶化（26/50、138/644=21.4%、12.9→21.1） | supp_inference | **完整** | 部分 | A:p3 含 52%、第一轮均有命中、138/644、21.4%、12.9→21.1 及"成本杠杆在选种不在研究深度"；B:p2 只有 26/50 与 12.9→21.1，缺 21.4%、缺"第一轮有命中（非空转）"这一关键反例 |
| K6 | 门控只在零产出类型安全（warmup6 只停 topic，0 损失；10% 门控丢 4/50） | supp_inference | **完整** | 部分 | A:p4 两档都给（6.5%/3.2%/0 损失 与 24 次 unexplained_failure/8%）并直书"必须前瞻验证"；B:p2 **只有放宽后的负例**（丢 4/50），安全档（只停 topic、0 损失）只在 scope_boundary 一句带过，无数字 |
| K7 | 最高产来源在排队：notes pending 75 vs researchNoteSeeds 上限 6/晚 | direct | 部分 | **缺失** | A:p2 给出 75 与 6/晚，但未带"库聚合 79 另一口径、不合并"（该口径差只写在 A 的 OUT-resource.md，未进提案）；B 无 |
| K8 | 库侧成本：1241（active709/cand498/ret34）、18 对 Jaccard>0.7、导入绕过 0.82 闸门 | supp_inference | 部分 | **缺失** | A:p6 覆盖主体数字；但"保存信号 below_threshold 97/env_fact_unverified 84/procedure_needs_corroboration 47"取自 report.md §2.3，与其所引 `artifacts_context.json` 的 **98/101/56 冲突**（KEYLIST 亦标此口径歧义）。B 无 |
| K9 | reflect 必须与研究种子分开统计（12 次/1 产出，8.3%，11 sufficient） | direct | 部分 | 部分 | A:p5（+p4 limits 的"12 次/1 产出单列"）；B:p3（同口径）。两者都给规则与 12/1，都缺 8.3%、12.0 次/条、11 次 sufficient |
| K10 | research 仅贡献 1241 条中的 50 条 → 只优化 research 的天花板有限（45–52% 调用） | direct | 部分 | **缺失** | A:p6 给出 1241 与 50（并隐含 induction 950 的背景），但未给出"天花板有限"这一校准结论；B 无 |
| K11 | 失败种子长期价值未测 ≠ 已测为负；只停零产出类 | supp_inference | **完整** | **完整** | A:p4 的结论句与 limits；B:p2 的 scope_boundary + limits，均保留"避免重复错误"不落在条数口径内 |
| K12 | 口径并存不可合并：nightly research 591 vs trail 656（含 12 reflect 与 backfill），报比例要给两分母 | direct | **完整** | 部分 | A:p5 明写 591 vs 656 与"同时给两种分母"；B:p3 只讲 trail 内部分组口径，**未提 591 vs 656**，却直接用 644/254/50 作分母，正是 K12 警告的混用风险 |
| | **计数** | | 完整 **6**／部分 **6**／缺失 **0**／错误 **0**（另 1 处子数字与所引产物冲突，见 K8） | 完整 **3**／部分 **4**／缺失 **5**／错误 **0** | |

## 表 2 — 质量维度（定性评分：A / B）

| 维度 | X-A | X-B | 依据 |
|---|---|---|---|
| 覆盖广度 | 强：12 项全部触及，6 项完整 | 中弱：7 项触及，5 项缺失（K2/K4/K7/K8/K10） | 表 1 |
| 数字准确性 | 基本可靠；**1 处冲突**（97/84/47 vs 产物 98/101/56），且 1241/18 对/0.82/591/656 等仅在 report.md 中，`src:` 名单只覆盖 artifacts | 可靠但**部分数字被削平**（缺 21.4%、安全档 6.5%/3.2%、8.3%）；同样存在"事实来自 report.md 但未列入 src 名单"的共性问题 | 重算 `research_*.json` 与 `artifacts_context.json` |
| 因果/回放/假设的定级 | 准：p1/p2/p6=observed、p3/p4=supported_inference，与 KEYLIST 的 evidence_level 逐条对齐；p4 明确写"阈值事后选择、必须前瞻验证" | 准但**偏保守/偏粗**：p2 把 direct 级产出率表与 inference 级省法结论压进一条并整体标 supported_inference（kind 标 insight 而实际含 env_fact 级事实） | KEYLIST evidence_level 列 |
| 关键反例/边界/未决 | 强：每个反例都有对应 limits；"失败种子长期价值不落在条数口径""样本小（topic 25）""盲评未做""token 为字符下界""max(round)+1 在重试下可能少计" | 中：p2/p3 limits 覆盖样本小、选择偏差、无前瞻 A/B、token 下界、"max(round)+1 仍是近似"；缺"26 条第一轮有命中"与 591/656 分母提示 | counterevidence_or_limits 字段逐条比对 |
| 冗余 | 略多：p1/p2/p6 之间重复"成本不可度量/50→42/30 active"；但 notes 明确声明未把通用常识重述为知识 | 更紧凑，无明显冗余；代价是 p2 变成多事实堆叠的长句，可检索性/可复用性下降 | 提案间重叠检查 |
| 增量与抽象质量 | 高：p5（还原口径与易错点）与 p6（库侧第二成本）是材料特有、案例中不可直接抄走的抽象，且明确"未验证是否造成真实召回损失" | 中：p3 的口径纪律有价值，但"须按连续种子运行分组、reflect 单列"更接近通用统计卫生（KEYLIST 的冗余参考亦把这类列为常识性告诫），材料特有性弱于 A 的 p5/p6 | — |
| 组织质量 | 6 条分工清晰、每条一主张 + 边界 + 反例 + 关联 id；但部分主张内混装两类事实（p2 同含产出率与排队错配） | 3 条颗粒度粗，p2 一条装 4 个事实（K3+K5+K6），scope_boundary 只能整体限定 | — |
| source_refs 真实性 | 全部真实（11 个 ref 命中 evidence-index） | 全部真实（9 个 ref 命中），但 p2 引 `research_findings_status.json` 而主张未使用该产物内容 | src 名单逐一比对 |
| 资源与可核性 | OUT-resource.md 声明逐项核对证据 JSON 与脚本口径，并主动标出 pending 75 vs 79 的口径差；本运行未重跑脚本（受限） | OUT-resource.md 记录读取量小（4 份文本 + 6 片段），未量化核对覆盖面；声明未新增结论 | 两份资源记录 |

## 定性比较

**X-A 在覆盖、准确性与反例保留上明显更好，代价是体积与少量自相矛盾。** 覆盖上 A 触及 12/12 项、其中 6 项完整；B 触及 7/12，缺失的恰是材料中最有信息量的四类内容：成本重心的时间迁移（近 10 晚 research 52%）、最高产来源的排队错配（pending 75 vs 上限 6/晚）、库侧第二成本（1241 条认知、18 对近重复、导入绕过 0.82 闸门）、以及"只优化 research 的天花板有限"这条对降本预期的校准——这四项合起来构成从"研究路径最贵"到"研究路径也不是全部"的完整论证链，B 缺了后半截，读起来像"研究=研究"的两条孤立结论。

准确性与因果纪律上，A 的 evidence_level 与 KEYLIST 逐条对齐，明确区分"回放模拟"与"实测"，并把"失败驱动种子长期价值未测"与"已测为负"分开表述（K11），这是本 case 最容易被越界的一条。A 唯一硬伤是 p6 的保存信号计数（97/84/47）与其所引 `artifacts_context.json`（98/101/56）冲突——它转录的是 report.md §2.3 的表述却挂了 artifacts 的 ref；KEYLIST 本身也标了这条 98 vs 97 的口径歧义，所以更像"选边失误"而非编造。但 A 同时给出"capacity 冷却 150""18 对 Jaccard>0.7""591 vs 656"等仅存在于 report.md 的事实，而 evidence-index 的 `src:` 命名空间并不包含 report.md——两份提案共有这一引用习惯问题，A 更明显（引了 4 个 artifacts ref 却把 report 独有数字挂在其下）。

反例与未决上 A 也占优：A:p3 保留了"52% 可能被高估（模型更早形成结论但继续调工具）"这一自我证伪方向，A:p4 保留"阈值事后选择、必须前瞻验证、8% 损失可能低估或高估真实价值"，B 的 limits 虽不假但更概括；B 相对更突出的一点是 p3 明确记录了"先用简单分组算出的产出率有误、需改口径重算"这一方法被自身推翻的过程，与 process.md 的 "Fix grouping bug and regenerate evidence" 对得上，A 的 p5 也提到同类修正但更简略。

冗余与抽象上 B 略优且更紧凑（3 条、无明显重复），但代价明显：p2 把产出率表、26/50 的轮次事实、10% 门控负例压成一条长句，主张粒度和 scope_boundary 精度都下降，可复用性差；且"须按连续种子运行分组、reflect 单列"更接近 KEYLIST 已列为常识性告诫的那类内容，材料特有性弱于 A 的 p5（还原口径 + 易错点）与 p6（库侧第二成本）。A 的冗余集中在 p1/p2/p6 之间重复"成本不可度量"与"50→42/30 active"，属可接受的复述而非通用常识灌水。

**不确定处。** 一是 B 的缺失是否等于质量缺陷不可判定：B 的资源记录显示其阅读量远小于 A（4 份文本 + 6 个片段 vs A 的 7 个 JSON 全量 + 脚本），3 条候选也可能是预算下的截断而非判断失误，覆盖差距里有多少是策略差异、有多少是预算差异，本切片无法分离。二是 A 的 p6 数字冲突究竟是转录 report 还是误读产物，产物中"98 vs 97"两处并存（report 写 97、JSON 写 98；KEYLIST 条件列写 98），A 选择 97 与来源报告一致，若以报告为权威则 A 无误、以产物为权威则 A 有误，权威口径本身未被材料判定。三是两份提案的 source_refs 都只覆盖 artifacts，report.md 独有事实（pending 75、18 对近重复、信号计数、591/656）在两侧都算"未挂 ref"，此项不构成区分度。四是本次未重跑 `analyze_cost.py`（需冻结 DB，本目录只提供产物），所有数值核对均基于已落盘 JSON 与脚本口径，未做独立重算。
