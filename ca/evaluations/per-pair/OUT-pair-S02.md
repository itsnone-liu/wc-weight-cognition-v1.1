# CA-1 对照评审 — case S02（X-A vs X-B）

评审对象：`X-A/OUT-proposal.json`（3 条提案）、`X-B/OUT-proposal.json`（12 条提案）。
基准：`KEYLIST.md` 的 S02 段（K1–K12，冻结关键认识）与 `case/`（report.md / change-summary.md / evidence-index.md / artifacts）。
判定口径：**完整** = 主张内容、关键数字与边界条件均落在 KEYLIST 描述范围内；**部分** = 核心在但缺关键数字/口径/边界之一；**缺失** = 该认识未出现；**错误** = 与材料/产物冲突。

---

## 表 1 · KEYLIST 12 项逐项覆盖

| id | 关键认识（简） | X-A | X-B | 备注（依据） |
|---|---|---|---|---|
| S02-K1 | 1298 次调用构成 / research 占 45.5% 调用但只贡献 19.5% 新增、14.07 vs 3.53 次/条 | 完整 | 完整 | A:p1；B:p1（均与 `frozen-analysis.json` 一致）。两份都未写「1298 不含 reflect 12/topic 18」这一口径条件 |
| S02-K2 | 回路默认跑满：固定 2 轮探索+强制结论，268 次结论仅 14 次在第 0 轮 | 完整 | 完整 | A:p1；B:p2（额外保留「不含 budget_exhausted/provider_blocked」边界） |
| S02-K3 | O(k²) 证据重发：736,891→290,171 字符（39.4% 下界），3000 还原≈39.5% | 部分 | 完整 | A:p1 只给「≥39%」与 800/6000 下界说明，缺 O(k²) 表述与第二组估计；B:p3 全含 |
| S02-K4 | 按 seed kind 产出率：note 32→17、open 67→16、unexp 86→11、rep 18→1、topic 14→0（93 次工具调用全损） | **缺失** | 完整 | A 只写「seed 先验剪枝」这个杠杆，未给任何分 kind 产出数字；B:p4 数字与 `frozen-analysis.json→research_by_seed_kind` 逐项吻合 |
| S02-K5 | 机制：note=Agent 自记线索（注意力已匹配），repeated_failure=按显著性回扫历史失败（低信噪比） | **缺失** | 完整 | B:p5 明标 `hypothesis` 并列出混淆（新近性/项目集中/配额），A 完全未触及 |
| S02-K6 | 无价值/成本反馈：model_call 0 行、无 token 记账、used_count 停更于 12-10 | 完整 | 完整 | A:p2；B:p6。两者该数字都只来自 report.md/resource-usage.md，**所引 artifacts 不含 model_call**，见下文「源引用」 |
| S02-K7 | used_count 停更≠无人使用；改用 injected_count（12-10 后 project 3/14 vs 136/457、machine 1/19 vs 4/36）；research 从不产 user 级（252/318=79.2%） | 部分 | 部分 | A:p2 只给「user 级 79.2%」+「作用域 vs 质量不可分」；B:p7 另给 8/43 vs 409/1198、active 72.1% vs 56.6%，并声明 79.2% 未在本切片复算。两份都缺 12-10 后的分层计数 |
| S02-K8 | 成本—胜率前沿：θ=0.03 −3.4%/0 胜损失；θ=0.04 −23.8%/丢 6 胜(13%)；θ=0.08 −68%/只留 51% 胜 | 部分 | 完整 | A:p3 limits 只引 θ=0.03 与 0.04，缺 θ=0.08 这一非线性拐点；B:p8 完整并区分「回放非因果」 |
| S02-K9 | 口径辨析：零产出剪枝只停 topic（14 seed/32 次/0 胜）vs 13.6% 来自 topic+repeated_failure（32 seed/76 次/丢 1 胜） | **缺失** | 完整 | B:p8 与 p11(3) 明确区分并点出报告摘要表述易被误读；A 未出现 |
| S02-K10 | 早停信号：首轮 0 个不同 episode → 12（或含=1 共 14）seed 0 胜、省 10 次调用；n 太小不能默认开启 | 部分 | 完整 | A:p1 limits 有 14 seed/省 10 次/样本过小，但未写 12/14 之别与口径冲突；B:p9 写全并点出 `policy_A`（seeds=0, saved=0）与 `early-stop-signal` 不一致 |
| S02-K11 | 「每调用产出数」排名会低估研究通道：43 条中 36 条(84%) 是 insight/lesson vs 其它 51% | 部分 | 完整 | A:p1 limits 有 84% 但缺 51% 对照；B:p1 limits 全含 |
| S02-K12 | 产出非平稳（12-10 导入、12-13 unit 上限、12-18 note 额度）→ 必须在线先验+探索下限+样本不足不剪 | 部分 | 完整 | A:p3 limits 有「已决行 + minSamples 不剪」，但未提非平稳与「只用更早 seed」的在线要求；B:p4/p8/p10 分别保留三个变更日期、在线先验与探索下限(每 kind 先探 5 个) |

**计数**

| | 完整 | 部分 | 缺失 | 错误 |
|---|---:|---:|---:|---:|
| X-A | 3 | 6 | 3 | 0 |
| X-B | 11 | 1 | 0 | 0 |

---

## 表 2 · 质量维度对照

| 维度 | X-A | X-B |
|---|---|---|
| 数字与材料一致 | 一致；所引数字均可在 artifacts 复核，无冲突 | 一致，且额外指出 5 处报告↔产物口径/算术差异（591 vs 558、13.6% 实为 topic+repeated、observe 字符按 1546 次算却与 611 并列、每胜工具调用数 23.8/51.6 与 20.8/42.2 不符、28 vs 36 去重口径），并把其中(4) 明确标为「未证实的推测」 |
| 回放≠实测 | 有（p1 scope「不是因果实验，需灰度 A/B」、p3 limits「从未在生产开启」） | 有且更明确（p8 scope/limits：非因果、seed 集合会变、需 shadow/A-B、分布非平稳需按窗口重估） |
| 假设≠事实 | 未犯（但也未提出任何机制假设） | p5 明标 hypothesis 且列出替代解释（未做随机分配/控制项目与作用域） |
| source_refs 真实性 | 6 个 ref 全部能在 `evidence-index.md` 找到，无捏造；但 p2 的「model_call 0 行 / 无 token 记账」无对应产物支撑（只见于 report.md、resource-usage.md） | 8 个 ref 全部真实存在，同样存在「model_call 0 行」无产物支撑的问题；p6 另引 token-model.json 与 patch 支撑 token 下界与计量钩子，支撑面略宽 |
| 关键反例/边界/未决 | 保留：token 字符下界、NEW_COGMENT 自报、早停 n=14 不可默认、used_count 停更与作用域混淆、84% insight/lesson、永不剪空、minSamples 防饿死。缺失：早停两种定义互相矛盾、13.6% 与 5.7% 混用、非平稳三日期、policy_A 与报告口径差、观察通道 parseRejected/口径类差异 | 保留面最广：上述全部 + 早停口径冲突、13.6%/5.7% 区分、budget_exhausted/provider_blocked 排除、分布非平稳、79.2% 与 30 天分窗「未在切片复算」的显式声明、测试仅 1 例未覆盖全剪/窗口边界 |
| 冗余 | 低冗余但**过度压缩**：p1 一条 claim 混装 5 个事实（账目+三种浪费+杠杆结论），复用/逐条核验粒度粗；同一 θ 数字在 p3 limits 重复出现 | 中等冗余：p3 与 p11(5) 重复 28 vs 36 去重口径；p1 与 p7 重复 84%/51%；但 p11 把它组织成「口径纪律」lesson，冗余转为结构性收益 |
| 增量/抽象质量 | 中：3 条均贴材料，可执行性最高（给出 `SELECT … FROM cognition` / `model_call` 自检命令、精确函数签名 `seedYieldPriors(db,{now,windowDays})`、补丁相对 snapshot 根的应用步骤与灰度阈值 0.03） | 高：p5（注意力来源机制，可迁移到其它研究循环）、p11（口径纪律的可迁移 lesson）、p12（观察式归纳 vs 假设式探索的二元框架，明确「不可用同一套预算/反馈假设管理」）均为报告原文之外的抽象；并指出「repeated_failure 是最有价值的种子」这一原判断被推翻 |
| 组织质量 | 三段式紧凑，claim/边界/反证结构齐备；但 p1 单条过长、p2/p3 与 p1 有内容交叠 | 12 条原子化提案，related_proposals 交叉引用成图，逐条带 scope_boundary + counterevidence；缺点是体量约为 A 的 2.6 倍，读者负担高 |
| 自称可复现性 | 「测试通过」「stub 回放 seedsDropped=0/calls=18」当作 `observed`，但**切片内无测试日志产物** | 同样两处，但明标「（据报告）」并把 epistemic_status 降为 supported_inference，另声明本切片无 snapshot/DB 无法复跑 |

**epistemic_status 标注偏差（不影响事实正确性，但影响可检验性）**：X-B 的 p3（KEYLIST 记为 supported_inference 的 39.4% 下界）、p9（KEYLIST 记为 supported_inference 的早停信号）、p12（设计层面的概括）均标为 `observed`，标得比材料更实；X-A 的 p1 把一组含 direct_evidence 的账目整体标为 `supported_inference`，标得比材料更虚。两者方向相反，无系统性优劣。

---

## 比较结论

**X-B 在覆盖、保留反例与抽象层次上明显更强，X-A 在紧凑性、可执行性与低冗余上更优。**
覆盖上 X-B 命中 11/12（唯一部分项 K7，且它用「总体 injected_any + 作用域混淆」替代了 KEYLIST 的「12-10 后分层计数」，属于同结论、不同口径而非相反结论），X-A 命中 9/12，且缺的恰是三项最吃重的：按 kind 的产出分布（K4）、注意力来源机制（K5）、13.6% 与 5.7% 的口径辨析（K9）。这三项恰好是本材料最容易被误读为「省 13.6% 调用」或「repeated_failure 值得投」的地方，X-A 在没有任何 per-kind 数字与机制的情况下给出「seed 先验剪枝」的杠杆结论，读者无法从提案内部判断该杠杆的幅度与风险。

准确性上两者都没有与材料冲突的可检验主张；X-B 的优势是**主动暴露了 5 处报告↔产物的口径/算术差**（其中「报告摘要称停用 topic 省 13.6%」实为 topic+repeated_failure；「每胜工具调用数 23.8/51.6」无法由 frozen-analysis 复算），并把不可复算的部分逐条标注为「据报告 / 未在切片复算 / 推测未证实」。这是真正的高阶纪律，X-A 的 p2 只做到了「指出 used_count 停更不能证明无人使用」这一层。反例保留上 X-B 保留了 X-A 所没有的三处关键「未决/矛盾」：早停两种定义给出 0 个 vs 14 个 seed、`policy_A` 与报告口径的冲突、非平稳的三个变更日期。冗余上 X-B 有可指认的重复（p3/p11 的 28 vs 36；p1/p7 的 84%/51%），但 p11 把重复转成了「引用必须带分母」的可迁移 lesson；X-A 冗余更低，代价是 p1 把五个独立认识压成一条长 claim，损失了逐项复用与逐项核验的可能。

**X-A 的代价**是覆盖面与可证伪性：它把材料的核心结论压缩成 3 条，虽然每条都附了边界与反证（token 是字符下界、NEW_COGMENT 自报、早停 n=14、回放非因果、used_count 停更、84% insight/lesson、永不剪空），但**没有保留材料里两处最尖锐的口径陷阱**，也没有任何分 kind 数据；再加上「测试通过 / stub 回放」被标为 `observed` 而切片内无日志产物，比 X-B 更实。**X-B 的代价**是体量与少量标注过实：12 条中有 3 条主要是报告数字的搬运（p1/p3/p8），抽象增量集中在 p5/p11/p12；p3/p9/p12 把 supported_inference 或设计概括标为 `observed`；同时它引用的 `model_call 0 行`（p6）与 `252/318=79.2%`（p7）同样只能回到 report.md 而非 artifacts。

若按「认识可复用性」排序，选 X-B；若按「单次阅读成本 + 立即可执行」排序，选 X-A。

**不确定处**
1. KEYLIST 只覆盖 S02 段，X-B 的 p11/p12 是对报告本身的口径体检与框架化，超出 KEYLIST 范围，其「增量」是我按报告原文判定的，未必与出题方对「增量」的定义一致。
2. X-B 对报告摘要「停用 topic 省 13.6%」的指控，我认为成立（13.6% 来自 `policy_D_disable_dead_kinds` 的 topic+repeated_failure，单独 topic 为 32 次/5.7%），但报告括注了「及 reflect 这类低频项」，也存在报告本意指另一分母的可能，无法完全排除。
3. X-B p11(4) 给出的「每胜工具调用数 23.8/51.6 不可复算」为算术事实（333/16=20.8、464/11=42.2），但报告可能用了另一种去重口径；该点只能标为未证实。
4. 两份提案是否对应不同学习策略未知，本评审不据此解释差异。
5. `evidence-index.md` 未收录 report.md / change-summary.md 作为 src: 标识，因此「model_call 0 行」「79.2%」「近 30 天分窗」这类只有文档级来源的认识，在两份提案里都无法给出合规的 artifacts 引用——这是索引设计问题，对双方同等扣分。
