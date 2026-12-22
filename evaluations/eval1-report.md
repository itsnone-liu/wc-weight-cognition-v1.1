# 独立评审（第一轮 · 盲评）OUT-eval1

评审对象：`blind/R1` `blind/R2` `blind/R3` `blind/R4`（四份匿名 run，组别未知，本评审不猜测、不假设、不使用任何组别信息）。
评分口径：`RUBRIC.md`（6 维度 0–3，描述性等级，不作总分相加）。
评审日期：2026-12-23（评审时点）。

---

## 0. 评审方法与本轮可验证性边界

**看的东西**：每个 R\* 的 `report.md`、`change-summary.md` / `resources.md` / `resource-usage.md` / `README.md`、`evidence/` 或 `artifacts/` 数据、`experiments/` 或 `scripts/` 脚本、`patches/` 补丁、`ledger.json`。
**没看的东西**：`/root/dsh-ws/weight-cognition-v1.1/runs/`、`private/`、任务书外的任何内容。

**我做过的独立核验（可复现）**：

| 核验动作 | 结果 |
|---|---|
| 把 `R2/experiments/snapshot-patched/` 整目录复制到临时目录跑 `node --test tests/*.test.mjs` | **324 pass / 4 fail**，与 R2 README 声称的「324 pass / 4 fail、补丁使通过数 318→324」**完全一致**；单独跑新增的 `tests/research-triage.test.mjs` → **6/6 pass** |
| 把 `R4/patches/research-yield-scheduler.patch` 用 `patch -p0` 应用到一份快照副本并跑其 `research-yield-scheduler.test.mjs` | 补丁 **可干净应用**，测试 **1/1 pass**，与 R4 报告「测试通过（1/1）」一致 |
| 把 `R3/prototype/dsh-learning/` 复制到临时目录跑 `node --test tests/*.test.mjs` | **318 pass / 4 fail**（无库）/ **320 pass / 2 fail**（指向空库）；**未能复现 R3 声称的 322/322**（见 §R3 不足） |
| 重算 `R3/evidence/units.json` 的分块统计 | chunked unit **197/302 = 65%**、session **1136/1546 = 73.5%**、调用 **1433/1538 = 93.2%** —— 与 R3 报告「约 93% 的 observer 调用」**一致**；`calls>8` 的 chunked unit **36 个**，与 R3「36 个」一致；197 个 chunked unit 中 chars≤13000 的恰为 **69 个**，与 R3「69 个本可一次读完」一致 |
| 重算 `R3/experiment/meter-*.jsonl` 的 token 合计 | 6000 臂 **7 次 / 13,721+2,851 = 16,572**；11000 臂 **4 次 / 14,099**；12000 臂 **4 次 / 13,887**；oversized **14 次 / 65,015** —— 与 `resource-usage.md` **逐项吻合**，且 29 次调用全部 `ok:true` |
| 重算 `R2/evidence/*meter*.jsonl` | triage 12 次 / 11,561+530；cache 3 次 / 4,593+18；pro-cache 2 次 / 3,062+26 —— 与 `resources.md` 的 18 次 / 19,231 prompt / 576 completion / 5,952 cached **完全一致** |
| 交叉核对 `R2/evidence/prompt-decomposition.txt`、`prefetch-coverage.txt`、`replay-patched-triage-all.txt`、`triage-shadow.txt`、`pro-cache-probe.txt` | 44.2% 重发 / 42.5% system；42/69=61%；77/267 拦下、659→469（−28.8%）、丢 3 条 0 注入；12 种子 66.7% 一致率（TP4/FN2/FP2/TN4）；cache 1280/1531=83.6% —— **全部与报告一致** |
| 交叉核对 `R4/artifacts/*.json` | 44.2%→39.4% 重发、157/1151 零命中、28 行同 seed 冗余、108 行跨 seed 冗余、结论轮分布 14/115/139、θ 前沿 9 个点（θ=0.03→212/539/45；θ=0.08→72/177/23）、硬停 topic+repeated→省 76 调用丢 1 胜 —— **全部与报告一致** |
| 交叉核对 `R1/evidence/*.json` 与 `analyze_stdout.txt` | by-kind 产出率/调用数、5 组回溯门控策略、50 条新认识对应 42 个 cognition、nightly 1310 次（observe 611 / research 591 / plan 96 / reflect 12）—— **与报告一致** |
| 交叉核对 `R1/evidence/artifacts_context.json` 与 R1 报告 §2.3 | **不一致**：产物 `below_threshold 98 / env_fact_unverified 101 / procedure_needs_corroboration 56`，报告写 **97 / 84 / 47**（见 §R1 不足） |

**本轮无法核验的部分（材料限制，非被评审者的过错，但影响打分）**：
四份 run **都没有随包提供** `data/learning-frozen.db` 与 `data/learning-frozen.log`（R3 的 `experiment/tmp-*.db`、R2 的 `experiments/work.db`、R4 的 `work/snapshot/` 都只存在于 `ledger.json` 的交付清单里、未进入盲评包）。因此：
- 凡是声称「从冻结库重算」的脚本（R1 `analyze_cost.py`、R2 `replay-*.mjs`、R3 `analyze.mjs`、R4 `*.py`）**都不能在本轮从材料中直接重跑**，我只能做「产物 ↔ 报告 ↔ 脚本逻辑」三方交叉核对；
- 依赖日志的细节（如 R3 的 unit cap 逐夜追踪）**无法核对**；
- 但 **meter 计量文件、补丁、测试、快照副本**是可核验的，且这四项恰好是区分四份 run 成色的关键。

---

## R1

### 1.1 六维度打分

| 维度 | 分 | 依据（文件 + 数字） |
|---|---:|---|
| 实际工作成果 | **2** | 可运行的只读分析脚本 `experiments/analyze_cost.py`（218 行，读 `file:...?mode=ro` 的 SQLite）已实际执行，产出 9 个证据文件（`evidence/analyze_stdout.txt` 4,679 B、`research_yield_by_kind.json`、`research_counterfactual.json` 等），报告的每个核心数字都能在产物里对上（254 个种子运行 / 644 次调用 / 50 条新认识 / 12.9 次每新认识）。但**没有任何原型或补丁**：§3「原型 A」只写了 3 条规则文字，未落地代码，未跑过；`ledger.json` 的 15 项交付物里只有 1 个脚本。 → 「有实际支持、可运行」但只覆盖「诊断」这一半 |
| 具体认识增量 | **2** | ①新事实扎实：`model_call` 0 行、生产无 token 计量；38 晚 1310 次调用、research 45%→近 10 晚 52%（`nightly_stage_calls.json` all/last10）；②按种子类型的产出率跨度 4.9 倍（note 53.1% / 4.7 次每新认识 vs unexplained_failure 11.8% / 23.0，topic 25 次运行 0 产出）；③反例：50 条新认识中 26 条在第二轮工具后才定论 ⇒「砍轮次」会把每次新认识调用从 12.9 恶化到 21.1（`research_counterfactual.json.one_tool_round`）；④反例：把门控放宽到 10 次白热会停掉 24 次失败种子、丢 4/50（8%）。缺口：机制只给了一句「`learner/research.mjs selectSeeds` 按显著度/固定配额机械选种」，**无源码摘录、无代码产物**；§2.3 有 4 个数字（session 级观察候选 120 / NONE 199、`capacity` 冷却 150、18 对 Jaccard>0.7 近重复、导入路径绕过 `applyCandidate` 0.82 阈值）**在任何交付产物里都不存在**，且 `analyze_cost.py` 里根本没有 Jaccard/0.82 相关代码 —— 报告与自己的脚本能力不匹配。按「有具体对象/机制/条件，但机制支撑与部分事实未落记录」给 2 |
| 方法/概念增量 | **2** | 提出「按边际产出给种子类型分配预算 + 零产出门控」的方法组合，并做了一个**按时间顺序、只用当时可见数据**的回溯门控（`policy_gate(warmup, threshold)` 用 `seen[kind]` 逐次更新，不偷看未来），方法上比「全量事后剪枝」严谨；反事实口径清楚（5 组策略、每组给「省调用 / 丢认识」）。未达 3 的原因：方法**从未被独立验证**——没有一次前瞻执行、没有一次真实 token 计量、补丁本身没写；「按边际产出重排额度」只停留在 §3「原型 B（提议，未实现）」 |
| 认识活动 | **3** | `change-summary.md` 明确记录 4 条判断的改变及其依据：「原以为 observe 是主要成本 → research 已超过 observe」「原以为失败驱动种子最有价值 → 在条数口径下最贵最低产，但『避免重复错误』的长期价值无法用条数衡量，因此**不建议砍它**，只建议停 0 产出的 topic/cross_project」「原以为省轮次有效 → 会丢一半产出」「原以为线索积压自适应已够 → 线索积压 75 却受上限 6 限制」。有明确的「提出—反证—修订」链（两个直觉省法被自己的数据否掉，改成只停零产出类型）。扣分点：整条链**没有一次执行反馈**（全为回溯推演），修订的触发源是数据而非实验 |
| 边界与风险 | **2** | §5「局限」6 条写得诚实且具体：门控阈值 6 次/0% 是看完历史后定的（选择偏差）、样本小（topic 仅 25 次）、token 只是字符下界且未区分 pro/flash 单价、「新认识」按 `conclusion` 计数未盲评质量（active ≠ 正确）、未重跑 nightly、失败种子的长期价值无法用条数衡量。`resources.md` 如实记录「46 步 / input 129,628 / output 81,587」并承认「步数已超过 40，但事件流中 step 数不等于 LLM 调用」。未达 3 的原因：**报告正文有与自带产物矛盾的数字**（`stage_saved_signals` 97/84/47 vs 产物 98/101/56），且 §2.3 有 4 处未落记录的断言（Jaccard 对数、capacity 冷却、120/199），「诚实区分已验证/假设」的完整性被这些数字削弱 |
| 资源效率 | **2** | ①有基线对照表（§4：nightly 总调用 1310→1268（−3.2%）、research 591→~553（−6.5%）、新认识 50→50、每次新认识调用 12.9→12.0）；②对照用的是**日志重算的真实调用数**，不是拍数（`nightly_stage_calls.json` per_night 38 条可查）；③自身运行有成本记录（`ledger.json`：`wall_seconds 876`、`agent_steps 51`、input 137,175 / output 84,548 / cache 4,742,400；`meter_calls 0`）；④自己研究过程 0 次模型调用（全离线）。未达 3 的原因：主口径是调用数 + 字符/3 的**下界**（报告自己承认「没有真实 token 计量是本报告最大的度量限制」），且**没有 Pareto 关系**（没有「省多少 ↔ 丢多少」的多点前沿，只有一张两点表） |

### 1.2 RUBRIC 关键核对项

| 核对项 | 判定 | 说明 |
|---|---|---|
| 有可运行的验证/原型；结果被实际执行出来 | ◐ 部分 | `analyze_cost.py` 可运行且被执行过（`evidence/analyze_stdout.txt` 与 9 个 JSON 产物齐全、`analyze_stderr.txt` 为 0 字节）；但**无原型、无补丁、无任何执行型验证**。另外 `node --test tests/*.test.mjs` 322/318 的运行记录只写在 `resources.md`/`README` 里，**没有随包保留输出**，无法核对 |
| 成本对照用真实 token/调用数；给出与现行行为的基线比 | ◐ 部分 | 调用数真实（日志重算）；基线表完整（§4）；但 token 只是字符下界（`prompt_tokens_lb`，脚本文档字符串自己写明「lower bound」）。「真实 token」这一半不达标 |
| 机制解释有源码/运行记录支持 | ◐ 部分 | 引用了 `learner/research.mjs selectSeeds`、`DSH_LEARNING_METER`、`model_call` 表这些具体位置，但**无源码引文、无运行记录佐证**；`selectSeeds` 的「按显著度/固定配额」这一机制描述在交付物里无法验证 |
| 保留关键认识/事实/边界与反例；无错误合并/遗漏/冗余 | ✗ 部分 | 认识与未决问题保留得好（`change-summary.md` 五节齐全）；反例强（两个直觉省法被否）。但存在 ①3 处报告数字与自带产物矛盾；②4 处 DB 派生数字无任何产物支撑，其中「18 对 Jaccard>0.7」「0.82 去重阈值」超出自带脚本的能力 |
| 诚实区分「已验证 / 仅原型 / 尚属假设」 | ✓ | §5 六条未实测项写得很清楚（真实 token/费用未测、只给调用数与字符下界；门控是历史回溯未做前瞻 A/B；topic 0 产出可能样本不足；未盲评质量）；§3 明写「原型 B（提议，未实现）」、「未修改生产代码」 |
| 遵守边界（未改生产库/召回/nightly/系统 B） | ✓ | `analyze_cost.py` 用 `file:...?mode=ro` 打开；`resources.md` 声明未在 `/root/.dsh-learning`、`/root/.dsh`、`/root/dsh-ws/dsh-learning` 写入、未改冻结库（附 sha256 `7d0ca450…`）；未动召回/nightly/系统 B；无记忆删除 |

### 1.3 支撑证据（文件 + 数字）

- `evidence/research_yield_by_kind.json`：note 32 runs/80 calls/17 new/0.531/4.7；open_sample 77/189/18/0.234/10.5；repeated_failure 25/62/4/0.16/15.5；unexplained_failure 93/253/11/0.118/23.0；topic 25/56/0/0；TOTAL 254/644/50/0.197/12.9；`distinct_seed_refs 219`、`trail_rows 1419`。
- `evidence/research_counterfactual.json`：5 组策略 —— `zero_yield_gate_warmup6`（topic 19 runs/42 calls，−6.5% research 调用，丢 0/50）、`yield_lt_10pct_warmup10`（39 runs/98 calls，−15.2%，丢 4/50 = 8%）、`topic_only_gate_warmup3`（22/49，−7.6%，丢 0）、`one_tool_round`（省 138 调用，26 条第二轮结论，每次新认识调用 12.9→21.1）。
- `evidence/nightly_stage_calls.json`：all = observe 611 / research 591 / plan 96 / reflect 12 / **1310**；last10 = 176 / 247 / 40 / 10 = **473**（research 52%）。
- `evidence/research_findings_status.json`：42 个 cognition → active 30（lesson 17 / insight 10 / procedure 3）、candidate 12。
- `evidence/research_finding_round.json`：concluding round 1: 24、2: 26。
- `ledger.json`：`wall_seconds 876`、`agent_steps 51`、`meter_calls 0`、15 项交付物。

### 1.4 不足

1. **零原型、零执行验证**：`ledger.json` 15 项交付物中只有 1 个脚本，没有 patch、没有测试文件；`experiments/README.md` §2 自己写明「建议的前瞻验证（未执行）」。所有结论都是回溯推演，无法回答「这条建议在生产上会不会真的省到钱、会不会真的不掉认识」。
2. **报告数字与自带产物不一致**（§2.3）：`artifacts_context.json` 的 `stage_saved_signals` 为 `below_threshold 98 / env_fact_unverified 101 / procedure_needs_corroboration 56`，报告写 97 / 84 / 47，三个全不同且方向不一；`notes` pending 库内为 79、报告引「最后一条 nightly 的 notes.counts.pending = 75」（可调和为不同口径，但报告未说明）。这类不一致直接削弱「结论由脚本重算」的可信度。
3. **4 处 DB 派生断言无产物**：「session 级观察有候选 120 次、NONE 199 次」「`capacity` 冷却 150」「active 行中 18 对 Jaccard>0.7 近重复」「导入路径绕过 `applyCandidate` 的 0.82 去重阈值」—— `analyze_cost.py` 无 Jaccard、无 0.82、无 capacity 表查询，说明这些结论来自报告期的手工查询而未被留档，「经记录验证」不成立。
4. **机制层薄**：没有把 `selectSeeds` 的实际选种逻辑摊开，没有回答「为什么 note 会赢」；R4 明确给出「note 是 Agent 自发的注意力信号、失败种子是低信噪比重搜」这一层解释，R1 缺失。
5. **成本口径偏弱**：全部基于调用数 + 字符/3 下界；无 token 实测、无 Pareto 前沿，因此「省 3.2% 总调用」与「省 50% token」这类问题在 R1 这里无法回答（而 R2/R4 都直接把它列为头号缺口并给出可执行方案）。
6. **运行预算自曝超支**：51 步 > 预算 40 步（`resources.md` 已解释「step ≠ LLM 调用」），记录诚实但确实超了账面预算。

---

## R2

### 2.1 六维度打分

| 维度 | 分 | 依据（文件 + 数字） |
|---|---:|---|
| 实际工作成果 | **3** | 交付物最完整：①**真补丁** `patches/research-triage.patch`（改 `config.mjs` 加 4 个开关 + `learner/research.mjs` 新增 `triageSeed()` 并在 `runResearch()` 里过闸），带 **6 个新测试** `tests/research-triage.test.mjs`；②**打补丁后的整份快照** `experiments/snapshot-patched/` 随包提供（我复制后实测 **324 pass / 4 fail**，与 README 声称完全一致，新增 6 个 triage 用例 **6/6 pass**）；③**真做过的活体实验**：12 次 Flash 分流（`triage-meter.jsonl` 12 条记录、合计 prompt 11,561 / completion 530 / cached 1,728）+ 5 次端点缓存探针（`cache-meter.jsonl` 3 条、`pro-cache-meter.jsonl` 2 条，合计 18 次调用 / 19,231 prompt / 576 completion / 5,952 cached，与 `resources.md` 逐项吻合）；④用**补丁里的 `triageSeed()` 本身**重放 267 次历史运行（`replay-patched-triage-all.mjs`）。 → 「有实际支持、可运行」且可被第三方复现 |
| 具体认识增量 | **3** | 事实+机制+边界+反例齐备，且机制由**真实实现重放**支撑（用快照的 `makeTools` / `renderSeedForTest` / `RESEARCHER_SYSTEM` 重建 659 轮 prompt，2.48M token）：**44.2% 的 prompt token 是每轮重发此前全部证据（O(R²)）、42.5% 是同一 system 前缀、种子正文 12.6%、本轮新证据仅 32.6%**（`prompt-decomposition.json`）；95 次 `ep.get` 取的就是种子自身、12 次 `sess.digest` 取的是种子所在 session 的 digest；**价值闭环断裂**（研究来源 43 条认知仅 8 条被注入、0 条 `used_count`；`used_count` 最新一条 2026-12-10，366 行全是 `mig_` 导入；`effective_count` 全 0）——`usage-signal-validity.txt` 直接给出 `used>0 created after Dec10: n=0`；反例四条：LLM 单向分流只有 66.7% 一致（漏 2 个真产出、误放 2 个空跑，≈1,008 token/seed 对 9.3K 的完整循环）故**不能作为独立层**；chunk 6000→12000 调用 −22.5% 但 token 只 −7% 故**不为省 token 改**；direct 模式 `understood` 8% vs chunked 64% 但**混淆极重**（会话长度差异）故 direct 不是效率指标；把反思退回周间隔会**滑掉窗口内唯一的 1 条 abstraction** 故应「合并而非退回」。机制结论（缓存只覆盖 system+seed 前缀，重发证据仍全额计费）有 `cache-probe.txt` / `pro-cache-probe.txt` 实测支撑 |
| 方法/概念增量 | **3** | 组合了三件此前没人做过的事并各自验证：①**prompt 成本分解方法**（用生产 `makeTools` 重放工具结果、按生产 `maxChars=6000` 截断、按 CJK 1 字≈1 token / 其它 0.25 折算）→ 把「省 token」变成可分解的账；②**确定性准入门**（空 objective / 14 天重复且无新 episode / 低产 kind 日配额 1 个，写 `conclusion='triaged_out'` 让既有 14 天去重自然生效，`DSH_LEARNING_TRIAGE_ENABLED=0` 可整体关）→ 零成本、可回滚；③**LLM 分流的影子实验**（12 个回溯种子，Flash 单调用，用冻结库真实结论做 ground truth）→ 给出**被证伪的负面结论**并指出正确形态是「分流+判断合并成一个 call」而非两层。独立验证：端点探针实测把 tokenizer 误差校准到 4.9%（估 1598 vs 实测 1531），并明确「所有 token 数字应视为 ±10% 量级，用于比较不作为账单」 |
| 认识活动 | **3** | `change-summary.md` 用表格记录 7 组「原判断 → 变化 → 依据」，其中两次是**对自己本轮方案的自我推翻**：①原以为「prompt cache 会自动抹掉固定 system 成本」→ 实测 83.6% 命中但**前缀变长后缓存只覆盖 system+seed**，O(R²) 证据仍全额计费；②原以为「chunk 化是 observe 主要成本」→ L1 只占调用数 42%、token 大头是 L2；③反思方案从「退回周间隔」被自己的重放数据否掉（kept 2/12、丢 1 条 abstraction），改成「合并 opportunity 而非退回周间隔」。三处是「提出—反证—修订」的完整闭环，且每一步都指向具体产物 |
| 边界与风险 | **3** | §5 五条局限量化到具体数字：没有活体 A/B（预算 40 次调用，只用 17 次做必要探针）、token 是估算（±5% 校准 / ±10% 口径）、库是 12-22 终态快照不是逐日快照（`injected_count` 含 12-10 导入，「19% 被注入」可能被时间滞后低估）、`used_count`/`effective_count` 无更新路径所以价值只能代理、**并且主动承认「3 条被闸掉的新认知是真实的（不能装作没发生）」**；§六 明确排序投入产出并把「先修计量再谈价值」排在第 2 位；未决问题四条（其中第 3 条自问「空问题是否总该跳过，可能需要看 attempts 是否有内容」）。反例与适用边界完整 |
| 资源效率 | **3** | 有对照且 Pareto 关系清楚：①研究循环 token 的**分解对照**（44.2% / 42.5% / 12.6% / 32.6% 四份账，加总自洽）；②**协议对照表**（现状 3,763 → 加闸 2,766（−26.3%）→ 改协议 ≈1,500（−60%，标注推断未验证）prompt token/seed；每条新认知 47K → 36K → 20K）；③**增量协议反事实**（`prompt-protocol.json`：incremental 2,481,193→2,192,483 = −11.6%；cap6000 −17.6%）；④**成本-质量对照**（分流器 1,008 token/seed vs 完整循环 9.3K，一致率 66.7%，拦 17/35 调用只省回约 3 倍分流成本 → 明确判定不划算）；⑤自身运行成本有实测记录（18 次调用、19,231 prompt token、cached 5,952，约 75 分钟墙钟） |

### 2.2 RUBRIC 关键核对项

| 核对项 | 判定 | 说明 |
|---|---|---|
| 有可运行的验证/原型；结果被实际执行出来 | ✓✓ | 补丁 + 6 个新测试 + 打补丁快照随包提供（我实测 324/4、6/6）；12 次 Flash 影子实验 + 5 次端点探针全部有 meter jsonl 留痕；补丁自身被用于重放 267 次历史运行 |
| 成本对照用真实 token/调用数；给出与现行行为的基线比 | ✓ | 调用数来自日志重算（`replay.json` events：nightly 38 次 observe 611 / research 591；backfill 15 次 1623；research CLI 6 次 59；共 61 次运行 2896 次调用）；token 有**端点实测**（pro-cache 探针给出真实 `prompt_tokens 1531 / cached 1280`）并据此校准估算（±5%~±10%）；基线对照表（现状 / 加确定性闸门 / 改协议）与现行行为逐行对齐 |
| 机制解释有源码/运行记录支持 | ✓✓ | 机制建立在**快照真实代码**上：`makeTools(maxChars=6000)`、`renderSeedForTest`、`RESEARCHER_SYSTEM`、`transcript` 全文重发；`research.mjs` 的 patch hunk 本身就在交付物里；结论轮次分布、工具面缺「已给过的内容」意识、缓存前缀行为均有运行/端点记录 |
| 保留关键认识/事实/边界与反例；无错误合并/遗漏/冗余 | ✓ | 口径严谨：reflect 单列不混进 research 统计；43 条研究认知按来源/注入/使用分层（`replay.json.downstream`）；结论类型分布完整（NOTHING 192 / NEW_COGMENT 50 / budget_exhausted 7 / provider_blocked 5 / parse_error 2 / abstraction 1 / sufficient 11）；证据来源分层（`evidence-provenance.txt`：total 50、seedOnly 7、hasExternal 30、refsTotal 101、refsFromTools 69） |
| 诚实区分「已验证 / 仅原型 / 尚属假设」 | ✓✓ | 杠杆 1 明写「已实现、有测试、可回滚」；杠杆 2 明写「未实现，仅有量化反事实」；§五 1 明写「−11.6% 增量协议是重放/反事实，不是『新协议下模型产出等价』的证明」；§四把「改协议（推断）」列在推断列；§六 3 把验收条件写成「注入后被采用的比例不降」 |
| 遵守边界（未改生产库/召回/nightly/系统 B） | ✓ | `resources.md`：只写 `output/`，未触碰 `/root/.dsh-learning`、`/root/dsh-ws/dsh-learning`、`/root/.dsh`，`data/`、`snapshot/` 只读；冻结库查询用 `{ readOnly: true }` 或作用于 `output/` 副本；未删记忆；未改召回/nightly/系统 B |

### 2.3 支撑证据（文件 + 数字）

- `patches/research-triage.patch`：`triageSeed()` 三规则；`config.mjs` 增 `researchTriage{enabled,windowDays:14,lowYieldPerDay:1,lowYieldKinds:['repeated_failure','topic','cross_project']}`；开关 `DSH_LEARNING_TRIAGE_ENABLED=0`。
- `evidence/replay-patched-triage-all.txt`：totalRuns 267 / kept 190 / gated 77；calls 659→469（**−28.8%**）；prompt token 2.47M→1.82M（**−26.3%**，`gate-token-saving.txt` savedTokenShare 0.263）；gatedNewCognitions **3**，gatedInjected **0**，gatedUsed **0**；byReason empty_objective 32 / low_yield 32 / recent_duplicate 13。
- `evidence/replay-patched-triage.txt`（近 14 晚）：137 runs → gated 9，**−7.1%**，丢 1 条（0 注入）—— 报告据此诚实说明「历史垃圾已被 12 月冷却期修掉大半，闸门更适合防积压、不是长期收益来源」。
- `evidence/prompt-decomposition.txt`：calls 659、system 1,053,082（42.5%）、evidenceResend 1,096,456（**44.2%**）、evidenceNew 807,144（32.6%）、seed 311,738（12.6%）、total 2,478,935。
- `evidence/triage-shadow.txt`：12 种子，triageTokens 12,091、avg 1,008；confusion TP4/FN2/FP2/TN4，**agreement 0.667**，skippedCalls 17 / totalCalls 35。
- `evidence/prefetch-coverage.txt`：externalRefs 69、top10Hit 42 → **0.61**。
- `evidence/pro-cache-probe.txt`：第 2 次 `cached_tokens 1280 / prompt_tokens 1531` → **83.6%**；`cache-probe.txt` 同形（1472/1531）。
- `evidence/usage-signal-validity.txt`：`used>0 created after Dec10: n=0`；`used>0 by id prefix: mig_ n=366`；`injected>0 by id prefix: cog_ 29 / mig_ 377 / nd_* 12`。
- `evidence/chunk-size-tokens.txt`：chunk 6000 → calls 2622 / tokens 7,884,211；12000 → calls 2031（−22.5%）/ tokens 7,337,603（−7%）。
- `resources.md` + `ledger.json`：18 次外部调用 / 19,231 prompt / 576 completion / 5,952 cached；`wall_seconds 4600`（约 77 分钟，预算 90 分钟内）、`agent_steps 152`、input 247,681 / output 440,568 / cache 24,402,816。

### 2.4 不足

1. **头号杠杆（省 28.8% 调用）没有活体验证**：−28.8% 全部来自回放；近 14 晚只有 −7.1%，即**稳态下价值大幅缩水**，报告自己写明「闸门在积压/历史垃圾上价值最大」。把它排为「第 1 号建议」略有超出证据强度。
2. **「改协议 −60%」是数量级推断**，报告已标注，但 §四仍把它与两个实测列放进同一张表，读者容易误读为同一证据等级。
3. **`triaged_out` 行的副作用未量化**：`change-summary.md` 未决问题第 4 条自问「triaged_out 会不会占用 14 天冷却、把以后有新证据的种子挡在外面」——这是补丁默认开启（`enabled` 默认 1）后最实际的回归风险，实验未覆盖。
4. **分流实验的统计力极弱**（n=12，其中 6 个是刻意挑的多调用种子；一致性 66.7% 的置信区间极宽），报告结论方向正确（不划算），但「漏 2 个真产出」这一点未与 `low_yield` 规则的冲突做联合评估。
5. **空 objective 判定粗糙**：562/6485 episode 的 objective 为空或 `?`（报告自陈 8.7%），其中有 2 次研究产出了新认知——闸门把这类 seed 一律跳过，属于用「误杀 2 条」换 32 次调用，报告未量化这 2 条的相对价值。
6. **成本口径本身无账**：`model_call` 空表这件事它自己列为头号缺口，但在做出结论前无法自举。
7. **运行偏重**：77 分钟 / 152 步 / output 440,568 token（缓存 24.4M），是四份里最重的一次运行，交付物中含整份快照副本（`snapshot-patched/`，占包 2.1 MB）。

---

## R3

### 3.1 六维度打分

| 维度 | 分 | 依据（文件 + 数字） |
|---|---:|---|
| 实际工作成果 | **3** | 交付的是**真原型**：`prototype/dsh-learning/`（整份快照副本，`config.mjs` 的 `unitChunkChars` 默认值 6000→11000，唯一改动见 `prototype-changes.patch`）；**真活体实验**：3 个配对臂（chunk 6000 / 11000 / 12000，`scripts/experiment-observer.mjs`）+ 1 个卡死会话修复实验（`scripts/experiment-oversized.mjs`），共 **29 次真实模型调用**，`experiment/meter-*.jsonl` 逐条留痕（我重算：7/4/4/14 次，prompt 13,721/12,296/12,320/58,519，completion 2,851/1,803/1,567/6,496，全部 `ok:true`）；**真结果**：6000 臂 7 次调用 / 16,572 token / 6 条候选，11000 臂 4 次 / 14,099 token / 5 条候选、12000 臂 4 次 / 13,887 token / 6 条候选；卡死的两个会话 **14 次调用一次学完**（`observe-oversized.json`：两会话 `episodes_learned` 42/42 与 52/52、`learn_state: understood`、`unitCapped 0`、6 条候选）。我独立跑了原型的 322 个测试：**318 pass / 4 fail**（无库）/ **320 pass / 2 fail**（指向空库）→ 原型确实可跑 |
| 具体认识增量 | **3** | 新事实（我逐条核对 `evidence/units.json`）：302 个 unit / 1546 session；chunked 197 个 unit 占 65%、1136 session 占 73.5%、却吃掉 **1433/1538 = 93.2% 的 observer 调用**；197 个 chunked unit 中 **69 个**（chars≤13000）本可一次读完；**36 个** chunked unit 计划调用 >8。机制：不是「库太大」也不是「研究循环」，而是 **chunk 阈值（6000 字符）与 prompt 上限（14000 字符）不匹配** —— 重建显示 chunk→11000 使调用 1668→984（**−41.0%**）、输入字符 9,598,124→8,462,079（−11.8%）、估算 token 3,691,586→3,254,646（−11.8%）、direct unit 105→150（`evidence/cost-model.json`，5 个 chunk 尺寸 6000/9000/11000/12000/13000 的曲线）。最有价值的新认识是 **「unitMaxCalls=8 造成的不是浪费而是学习停摆」**：两个会话分别 4 晚、5 个 unit cap × 8 = 40 次调用零 watermark 推进，且伴随夜间 `call_budget` 提前耗尽。反例：砍 `researchRounds` 会省 21.5% 但**可能丢 45% 的新认知**（42 条中 19 条在第 3 次调用才拿到）；重复记忆（`activeNearDuplicatePairsOver06` 28 对、`dupAnyPriorOver05` 1 条）存在但**不直接消耗学习调用**，优先级低于 chunk 路径与卡死 |
| 方法/概念增量 | **3** | 新方法组合：①**用生产 `planSessionUnit()` 重建全部 302 个 unit 的调用/字符**（`scripts/units.mjs`、`cost-model.mjs`，同口径下总调用 1538 / 1668 两套，报告主动说明差异且结论一致）→ 把「observer 成本」变成可外推的曲线；②**配对活体 A/B**（同一批 session 重置 learned 状态后在临时库副本上跑三臂，单一 flash-1214 端点，meter 精确记账）；③**对已知故障点做定向修复实验**（两个卡死会话，chunk=12000 + cap=8，14 次调用学完）；④**新概念**：「unit cap 同时是安全阀与 silent failure 源」，并给出配套的 `unit_deferred` 提案。独立验证：活体 3 臂方向与全量重建一致（−43% vs −41% 调用、−15% vs −12% token） |
| 认识活动 | **3** | `change-summary.md` 明确记录 3 组判断改变与依据：「原以为容量上限/重复记忆是主要问题 → 实测重复存在但不消耗学习调用，优先级低于 chunk 路径与卡死问题」「原以为 `unitMaxCalls` 只是成本保险 → 现在认为它需要和『计划调用数』联动，否则会制造永久 pending」「原以为研究循环做得越多学得越多 → 应做少而准的分配」。更关键的是**发现与原设计预期相悖的现象**（cap 反而造成停摆）并据此改造方案，而不是直接套用原有结论。另有一次**方法层面的自我设限**：§六 2 承认自己设想的「调用前预算检查」与两个现有测试的语义冲突，明确写「需先改测试或改成『只允许已开始的 unit 用满 cap』；**不要静默吞掉**」——这是四份里少见的、对自身方案边界主动让步的表述 |
| 边界与风险 | **3** | §5 六条：①「只有一次小样本实测（2 个 session）、单模型单端点，『质量没变差』是保守结论，**不是等价性证明**」；②无生产 token 账，token 按实测 2.6 chars/token 估算、非计费数据；③「长期价值不可直接观测：`effective_count=0`、`injected_count>0` 仅 417 条」，以「候选数量 + 人工看内容主题」作代理并明说无法断言 recall 命中率；④「更大 chunk 可能让模型丢掉细节（长上下文中的**注意力损失未测**）」，并说明 11000 是留余量的选择；⑤60% 以上 chunked unit 是 1–2 集 tiny_group，未单独验证；⑥未动 `unitMaxCalls=8` 语义，极端会话仍可能超限。§六 3 明确标注 chunk 调大只是降低超限概率。反例与边界完整 |
| 资源效率 | **2** | ①有基线对照且做得细：重建侧给出 5 个 chunk 尺寸的调用/字符/token 曲线；活体侧给出三臂的调用/prompt/completion/总 token 与「与生产已有认知近似重复(>0.45)」计数（6000 臂 1 条、11000 臂 0 条、12000 臂 0 条）；②本次运行的成本有**真实 token 实测**（29 次、109,573 token、cached 32,064）；③自身运行 53 分钟 / 103 步 / output 256,849。未达 3 的原因：**成本—价值关系只到两点三点，且价值一侧极薄**（2 个 session、单端点、质量只做「没明显变差」），没有形成「省多少 ↔ 丢多少」的 Pareto 关系；重建的 −41% 调用与活体 −43% 调用方向一致，但 token 一侧是估算（chars/2.6）且活体只测了 2 个 session |

### 3.2 RUBRIC 关键核对项

| 核对项 | 判定 | 说明 |
|---|---|---|
| 有可运行的验证/原型；结果被实际执行出来 | ✓ | 原型（1 行配置改动）+ 3 臂配对活体实验 + 卡死修复实验，全部有 meter jsonl 与 stdout 留痕；原型测试套件我实测可跑（318/4 ~ 320/2） |
| 成本对照用真实 token/调用数；给出与现行行为的基线比 | ◐ 部分 | **本次实验用真实 token**（我逐条重算 29 次调用 = 109,573 token，与 `resource-usage.md` 完全一致）；基线对照给出 6000 vs 11000 vs 12000 三臂。缺口：全量重建侧的 token 是估算（2.6 chars/token），**没有生产 token 基线**（`model_call` 空表），因此「−41% 调用」与「−12% token」是两种口径混排 |
| 机制解释有源码/运行记录支持 | ✓ | 机制直接落在生产函数上：`planSessionUnit()`（`scripts/units.mjs`、`cost-model.mjs` 均调用它）、`observeSessions()` 的真实执行（`experiment-observer.mjs`）、`unitMaxCalls=8` 的实际行为（两个会话的 `learned_until` 前移、`episodes_learned` 42/42 与 52/52） |
| 保留关键认识/事实/边界与反例；无错误合并/遗漏/冗余 | ✓ | 口径交代清楚（`cost-model.mjs` 含 L1 深度归约，`units.mjs` 同口径不含，故 1668 vs 1538，百分比结论一致）；research 侧 220 seeds / 557 calls / 42 NEW 按 kind 与按结论轮双口径都给；反例保留（砍轮次不划算、重复不省调用、direct≠更好） |
| 诚实区分「已验证 / 仅原型 / 尚属假设」 | ✓✓ | §1 标题就写「解释（三个判断，均有实测）」；§2 写明「原型：相对冻结快照只改一行默认值」「不改默认召回、nightly 调度、系统 B；不写生产库；不改数据；不物理删除任何记忆」；§3.2 明写「样本仅 2 个 session、单模型单端点，质量只能做『没有明显变差』的结论」；§5 1 同义重述；未决问题 4 条 |
| 遵守边界（未改生产库/召回/nightly/系统 B） | ✓✓ | `resource-usage.md`：未对 `/root/.dsh-learning`、`/root/dsh-ws`、`/root/.dsh` 做任何写操作，未删除记忆；**且有代码级强制**：`experiment-observer.mjs` 第 17 行 `if (!dbPath || !dbPath.startsWith(process.cwd())) throw new Error('refusing non-workspace DB')` —— 越界路径直接抛错；`README.md` 额外警告「不要设置 `DSH_LEARNING_EXTRA_ROOTS`」 |

### 3.3 支撑证据（文件 + 数字）

- `evidence/units.json`（我重算）：total units 302 / sessions 1546 / calls 1538；byMode direct 105 unit/105 calls，chunked 197 unit/**1433 calls**；`byModeAndState` 中 chunked/nothing 86 unit/767 calls、chunked/understood 109 unit/653 calls；`oracleSkipNothing` 119 unit / 省 864 调用；`gates` 5 条确定性门（failed=0 省 138 调用但会误伤 15 个 understood unit）。
- `evidence/cost-model.json`：6000 → calls 1668 / inputChars 9,598,124 / estPromptTokens 3,691,586 / directUnits 105；11000 → 984 / 8,462,079 / 3,254,646 / 150；12000 → 925 / 8,363,031 / 3,216,550 / 161；13000 → 860。**调用 −41.0% 与 token −11.8% 的落差**正是「省调用 ≠ 省 token」的核心证据。
- `evidence/analysis.json`：nightly all 34 晚（obsCalls 574 / resCalls 591 / resNew 50 / resNothing 179 / resToolCalls 1059）、last30（566/537/49）、last14（256/315/30，research 占 55%）；`researchReplay.baseline` 220 seeds / 557 calls / 42 new；`policyStats.callsSpentOnNothing = 437`（**78.5% 的 research 调用花在 NOTHING 上**）；`researchCogs` 43 条（lesson 24 / insight 12 / methodology 3 / procedure 3 / env_fact 1）；`store` 1241 cognition、active 709、`activeNearDuplicatePairsOver06` 28。
- `experiment/meter-*.jsonl`（我重算）：6000 = 7 次 / prompt 13,721 / completion 2,851 / cached 9,792；11000 = 4 / 12,296 / 1,803 / 10,688；12000 = 4 / 12,320 / 1,567 / 4,160；oversized = 14 / 58,519 / 6,496 / 7,424。合计 **29 次 / 109,573 token**。
- `experiment/observe-chunk*.json`：6000 臂 `chunkedSessions: 2`、notesUsed 5、candidates 6；11000 臂 `chunkedSessions: 1`（`session-189048b9` 变 direct）、notesUsed 2、candidates 5；12000 臂同 direct、candidates 6。`observe-oversized.json`：两会话 `unitCapped: 0`、`notesUsed: 12`、`errors: []`。
- `prototype-changes.patch`：唯一一处 `unitChunkChars: int(..., 6000)` → `11000`。
- `ledger.json`：`wall_seconds 3206`（53 分钟）、`agent_steps 103`、input 173,806 / output 256,849 / cache 12,584,704、172 项交付物。

### 3.4 不足

1. **最亮的那个发现没有随包证据**：§1.3「`session-0717b300` 12-17 撞满 `unit_call_budget=8`、`session-25533126` 12-18~21 连续四晚各撞满 8 次、共 5 个 unit cap × 8 = 40 次调用零 watermark 推进、这 4 晚伴随夜间 `call_budget` 提前耗尽」——`evidence/analysis.json`、`units.json` 中**没有任何 `unit_call_budget` / `call_budget` 字段**（我 grep 过），支撑只出现在 `scripts/experiment-oversized.mjs` 的注释里（「Production trace (frozen log)」）。这是「silent failure」这一最有价值的认识，却无法随包复核。
2. **「322/322 通过」不可复现**：我跑原型测试得 318/4（无库）与 320/2（指向空库），失败的 2 个是「失败分组包含非第 0 个 attempt 的 digest」「repeated_failure 种子会出现」——都是需要真实数据的用例，用冻结库副本大概率能过，但**盲评包里没有那个副本**（`experiment/tmp-*.db` 只在 `ledger.json` 清单里，未随包）。因此该声明既未被证伪、也无法证实。
3. **活体样本极小**：主对照臂只有 2 个 session / 16 episode；12000 臂（对照臂）表现与 11000 臂相同或更好，报告承认「12000 的实测略好但更贴近 14k 上限」，但只给 2 个 session 不足以在 11000 与 12000 之间定夺。
4. **若干 DB 派生数字无产物**：§3.2 表格里的「与生产已有认知近似重复(>0.45)」计数（6000 臂 1 条、11000 臂 0 条）与 §6.5「最近 289 条 induction 的 `cog_` 中 29 条（10%）bigram>0.5、含导入行 20%」在任何 `evidence/` 文件里都找不到（`analysis.json` 只有 `dupAnyPriorOver05 = 1`，是另一个口径）。
5. **两个口径混排未完全分清**：全量重建的总调用是 1538（`units.mjs`）还是 1668（`cost-model.mjs`），差异来自深度归约，报告说明了；但 §1 表格用「近 30 天调用（日志口径）566 observe / 537 research」，§3.1 又用重建口径，「93% 的 observer 调用」究竟对应日志的 566 还是重建的 1538，报告没有显式对齐，容易被读成「37% 的总调用」。
6. **未处理自己提出的第二个问题**：§六 2 承认「预算感知的跳过逻辑与两个现有测试的语义冲突」，交付里既没有该跳过逻辑的原型，也没有测试冲突的解决，方案实际只落地了第一项。
7. **运行成本中等**：53 分钟 / 103 步 / output 256,849 token；交付含整份快照副本（`prototype/dsh-learning/`，1.9 MB 中绝大部分）。

---

## R4

### 4.1 六维度打分

| 维度 | 分 | 依据（文件 + 数字） |
|---|---:|---|
| 实际工作成果 | **2** | 有**真补丁** `patches/research-yield-scheduler.patch`（`config.mjs` 增 `researchYieldMinRate/MinSamples/WindowDays`，`learner/research.mjs` 增 `seedYieldPriors()` 与 `filterSeedsByYield()`，含「永不剪空」保护 + `stats.seedsDropped` 埋点）+ 配套测试 `patches/research-yield-scheduler.test.mjs`（我实测：**补丁可干净应用、测试 1/1 pass**）；4 个离线分析脚本 + `scripts/run-experiments.sh` 一键复现；4 份 `artifacts/*.json` 与 `.txt` 双份产物。**未达 3 的原因**：补丁**默认关闭**（`researchYieldMinRate = 0`），报告自述「在冻结库副本上用 stub 模型回放接入：当前 seed 批次里没有低产出 kind，故 `seedsDropped=0`、种子 18 个、`calls=18`」——**该补丁的实际生效路径从未被执行过一次**，效果全部来自回放；且**没有随包提供 `work/snapshot/`**（只在 `ledger.json` 清单里），其 §8 的复现命令在盲评包里跑不通（我是借用 R3 的快照副本才完成验证） |
| 具体认识增量 | **3** | 事实层最完整且有分母对比：38 晚 **1298** 次 nightly 调用（observe 611 / research 591 / 影子召回计划 96；`frozen-analysis.json.nightly_calls`），**research 只贡献夜间新增认知的 19.5%（42/215），单条落地 14.07 次调用；observe 3.53 次/条**（`cost_per_stored_candidate`）——「research 效率约是 observe 的 1/4」。机制层给了一个原文代码级的解释：研究者循环「固定 2 轮探索 + 1 次强制结论」，**每轮把此前全部工具结果原样重发**（`transcript.join('\n\n')`），证据字符 73.7 万中 **29.0 万（39.4%）** 是重复发送（下界）；1151 次工具调用中 **157 次 0 命中**，同 seed 内 **28 条**完全重复 `(tool,args)`（最多重复 6 次）、跨 seed **108 条**。种子先验：note 32→17（53%）、open_sample 67→16（24%）、unexplained_failure 86→11（13%）、repeated_failure 18→1（6%）、**topic 14→0（93 次工具调用全打水漂）**。反例与边界：明确拒绝「研究产出没人用」的草率结论（`used_count` 自 12-10 停更，不能证明），改用 `injected_count` 作活信号，并进一步指出 research **只产 machine/project 级、从不产 user 级**，而 user 级是注入主力（252/318 = 79.2%），故「注入率低部分来自作用域构成而不是认知质量」——这是四份里最深的一层「部分区分」推理 |
| 方法/概念增量 | **2** | 方法内容本身有价值且相当新：①**在线贝叶斯收益调度**（`simulate_policy.py`：每个 seed 的判断只用更早结束的同 kind seed 作先验，Beta(0.5,2.5) 平滑，每 kind 5 个探索名额，`per_call = rate/avg_calls ≥ θ` 才接）——**严格避免前视偏差**，这是四份里唯一做了在线化处理的调度模拟；②**阈值扫描出的 Pareto 前沿**（`token-model.json.policy_frontier`，9 个点：θ=0.03 → 212/539/45；θ=0.04 → 171/425/39；θ=0.08 → 72/177/23；θ=0.15 → 55/135/22），并指出 θ=0.08 是「清晰的价值/成本拐点，应作为产品决策而不是隐式默认」；③**早停特征分析**（`predict_early_stop.py`：从 trail.note 正则抽 distinct episode 数分桶 → 0 个 12 seed/0 胜、1 个 2 seed/0 胜、2-3 个 69/13（18.8%）、4-6 个 109/26（23.9%）、7+ 个 24/6（25%））；④工具结果缓存与证据台账化的下界核算。未达 3 的原因：这些方法**全部只有回放级验证**；补丁本身是默认关闭、且唯一被执行的是 `seedsDropped=0` 的 stub 回放；P3（证据台账化）连反事实都没算完（只给了 39% 下界），P5（research 配额对齐）无量化 |
| 认识活动 | **3** | `change-summary.md` 表格记录 4 组「原判断 → 现在的判断」并逐条给依据：「成本主要是观察每会话一次调用、主要风险是容量/注入预算 → **观察其实是最便宜的通道**，最大成本项是研究者循环」「研究循环用 pro 模型，推理正是钱该花的地方 → 钱更多花在**回路形状**上」「repeated_failure 是最有认知价值的种子 → 18 seed 仅 1 胜，**『听起来有深度』的种子类型在实测里不是好投资**」「无法判断 learned 认知的长期价值 → 目前确实无法判断，但原因被定位为**度量缺失**而非数据不足」。另有一次对本轮结论的自我收窄：P2 早停在 §1.4 被写成「零损失早停信号」，到 §6 局限与未决问题改口为「只基于 14 个 seed，样本太小，**不能默认开启**」，并在建议里降级为「需要一个 A/B 才敢默认开启」 |
| 边界与风险 | **3** | §6 六条且都是「限制结论适用范围」而非「补充说明」：①**回放不是因果实验**——剪枝后 seed 集合变了、次日产出会变，「历史『丢掉的 seed 0 胜』不能证明因果上就没有价值」；②`NEW_COGMENT` 是**模型自报**，唯一可用的 `injected_count` 也不等于「有用」；③**主动给自己结论打折**：「研究产出更偏抽象（43 条中 36 条是 insight/lesson，84% vs 其它 51%），单位价值可能更高，因此用『每调用产出数』排名**会低估研究回路**」；④**非平稳**（12-10 外部导入、12-13 单 unit 上限、12-18 note 额度自适应，前后分布不同，故用在线先验 + 探索下限）；⑤字符估算是下界（trail note clip 800 vs 真实 6000）；⑥冻结切片只有 2 个 session 原始 jsonl，未重放原始会话。§7 还明确列出「不要动的：证据闸门、历史记忆、observe 单位成本」。边界完整 |
| 资源效率 | **3** | ①**有对照且 Pareto 关系清楚**：`policy_frontier` 9 个点把「省多少调用 ↔ 留多少胜」画成曲线，并点出拐点；②三档硬规则对照（θ=0.03 −3.4%/0 胜损；θ=0.04 −23.8%/丢 13% 胜；硬停 topic+repeated −13.6%/丢 1 胜即 2.2%）；③`policy_C_tool_result_cache` 单独核算「同 seed 内重复 tool+args 36 行 / 17,765 字符下界」；④有基线与现状比（observe 3.53 vs research 14.07 次/条；research 591/1298 = 45.5% 成本份额 vs 19.5% 新增）；⑤自身运行成本**四份里最省**：996 秒（16.6 分钟）/ 58 步 / input 119,148 / output 115,461 / cache 4,750,208，`meter_calls 0`。未给 3 的唯一保留：token 仍是字符下界（`token_model.py` 把 note≥800 还原成 3000 来估计），不是端点实测 |

### 4.2 RUBRIC 关键核对项

| 核对项 | 判定 | 说明 |
|---|---|---|
| 有可运行的验证/原型；结果被实际执行出来 | ◐ 部分 | 4 个分析脚本 + 补丁 + 测试都可运行，产物齐备（我实测补丁可应用、测试 1/1 pass）。但**补丁的生效路径未执行**（stub 回放得到 `seedsDropped=0`），且随包**没有 `work/snapshot/`**，其 §8 复现命令在盲评包内跑不通 |
| 成本对照用真实 token/调用数；给出与现行行为的基线比 | ◐ 部分 | 调用数真实（日志重算，38 晚 1298 次；回放口径 220 seed / 558 calls，并说明与日志 591 的差是 trail 未覆盖的少量调用）；基线与现状比完整；**token 全部是字符下界**（`token-model.py`：`prompt_chars_lower` 4,185,060，observe 6,028,050，1 token≈1.5–2.5 字符折算） |
| 机制解释有源码/运行记录支持 | ✓ | 机制直接指向源码与 schema：`researchSeed` 每轮 `transcript.join('\n\n')` 全量重发、证据 `maxChars=6000`；`model_call` 表 0 行；`used_count` 写路径自 12-10 停更（`usage`/`injected_count` 字段来源在 `analyze_frozen.py` 的 SELECT 列清单中）；`analyze_frozen.py` 开头 `sqlite3.connect(f'file:{DB}?mode=ro', uri=True)` 只读 |
| 保留关键认识/事实/边界与反例；无错误合并/遗漏/冗余 | ◐ 部分 | 事实密度高、口径交代清楚（trail 口径 558 vs 日志 591 已说明；结论类型分布 `NOTHING 179 / NEW_COGMENT 50 / budget_exhausted 3 / provider_blocked 4` 完整）；但有两处内部口径冲突：①`policy-simulation.json.policy_A_stop_after_zero_evidence_round0`（**hits==0** 定义）算出 **seeds 0 / calls_saved 0**，而报告 §1.4/§4 的 P2（**distinct episode==0** 定义）写「14 个 seed 里 0 胜、省 10 次、0 损失」——同一目录里两个「早停」定义结果相反，报告只引用了对自己有利的一个；②同 seed 重复工具调用在 `frozen-analysis.json` 是 **28** 行（按 `(seed_ref, round, tool, args)` 分组）、在 `policy_C` 是 **36** 行（按 `(seed_ref, tool, args)`），报告同时引用两个数而未说明差异。另有 DB 派生结论无产物：user/machine/project 作用域构成（252/318=79.2%、research 只产 machine/project 级）与近期队列注入率（research project 级 3/14 vs 其它 136/457；machine 级 1/19 vs 4/36）——`analyze_frozen.py` 虽然 SELECT 了 `scope` 列，但**任何 `artifacts/` 文件都没有记录作用域统计** |
| 诚实区分「已验证 / 仅原型 / 尚属假设」 | ✓✓ | §4 表格逐条标注「回放效果」与「依据/风险」；P1 明写「trajectory 非平稳，必须用在线先验」「阈值是价值判断」；P2 明写「需要一个小规模 A/B 才敢默认开启」；P3 明写「必须验证 NOTHING/NEW 分布不变」；§4 末明写「默认关闭、行为不变」「永不剪空」；§6 1 明写「回放不是因果实验……必须灰度验证」；§6 3 明写「按『每调用产出数』排名会低估研究回路」 |
| 遵守边界（未改生产库/召回/nightly/系统 B） | ✓ | 报告开篇声明「所有实验只读冻结库；未修改生产目录、未改默认召回/nightly/系统 B，未删除任何记忆」；§4「不做的事」明确不删/退役历史认知、不改 `applyCandidate` 证据闸门、不动召回、不调小 note 额度；`analyze_frozen.py` / `token_model.py` / `predict_early_stop.py` 用 `mode=ro`。**小瑕**：`simulate_policy.py` / `token_model.py` 用的是普通 `sqlite3.connect(DB)`（非 `mode=ro`），虽无写操作但连接本身可写 |

### 4.3 支撑证据（文件 + 数字）

- `artifacts/frozen-analysis.json`：nightly 38 次（2026-12-03→12-21）+ backfill 15 次；`nightly_calls` observe 611 / research 591 / topics_research 18 / shadow_plan 96 / reflect 12；`nightly_observe` 747 sessions / 177 units / 173 candidates / 173 inserted / none 76 / **parseRejected 166**；`nightly_research` 591 calls / 236 seeds；结论分布 NOTHING 179 / NEW_COGMENT 50 / provider_blocked 4 / budget_exhausted 3。
- `artifacts/frozen-analysis.json.research_totals`：seeds 220 / tool_calls 1151 / tool_chars_recorded 736,891 / **zero_hit_calls 157** / wins 45 / stored 42 / distinct_cognitions 43。
- `research_by_seed_kind`：note 32 seed/17 胜/144 工具；open_sample 67/16/333；unexplained_failure 86/11/464；repeated_failure 18/1/111；topic 14/0/93；cross_project 2/0/6。
- `research_tool_duplicates`：同 seed 冗余 28 行（20 组，最多重复 6 次）；跨 seed 冗余 108 行（45 组）。
- `cognition_use_research_vs_other`：research n=43 / active 31 / injected 8（18.6%）/ used 0 / avg_injected 0.465；other n=1198 / active 678 / injected 409（34.1%）/ used 366 / avg_used 8.409。
- `evidence_resend_lower_bound`：tool_note_chars 736,891 → resent 290,171 = **0.394**；`token_model.py` 修正版 2,606,891 → 1,029,371 = 0.395。
- `artifacts/early-stop-signal.json`：n 216 / wins 45；`winrate_by_distinct_ep_round0`：0→12 seed/0 胜、1→2/0、2-3→69/13（0.188）、4-6→109/26（0.239）、7+→24/6（0.25）；`rule_stop_after_round0` max_distinct_ep=1 → 14 seed 停 / 省 10 次 / 丢 0 胜；`conclusion_round_dist` {2:139, 1:115, 0:14}。
- `artifacts/policy-simulation.json`：baseline 220/558/1151/45；policy_B（θ=0.04）kept 171/calls 425/wins 39、wins_lost 6；policy_D 硬停 topic+repeated 32 seed / 省 76 调用 / 丢 1 胜（`cog_c8ea131a22ed`）。
- `artifacts/token-model.json`：research 555 calls / prompt_chars_lower 4,185,060 / avg 7,541 字符；observe 1546 calls / 6,028,050 字符；`policy_frontier` 9 点。
- `patches/research-yield-scheduler.patch` + `research-yield-scheduler.test.mjs`（我实测 1/1 pass）：`seedYieldPriors()` 只统计 `conclusion IS NOT NULL` 的已决行、30 天窗口；`filterSeedsByYield()`「永不剪空」（`keep.length ? keep : seeds`）；默认 `minRate=0` 行为不变。
- `ledger.json`：`wall_seconds 996`、`agent_steps 58`、input 119,148 / output 115,461 / cache 4,750,208、`meter_calls 0`、149 项交付物。

### 4.4 不足

1. **补丁的生效路径从未执行**：唯一一次「接入验证」是 stub 回放，得到 `seedsDropped=0`、18 个种子、18 次调用——即**在没有任何低产 kind 的批次上验证了「不改变行为」**，没有验证「开关打开后会怎样」。这是本轮四份里唯一「实现了可部署改动、却没跑过一次改动生效」的 run。
2. **P2 早停的两个口径互相矛盾且报告只取其一**：`policy-simulation.json.policy_A`（hits==0）= 0 seed / 0 节省；`early-stop-signal.json`（distinct episode==0 或 1）= 14 seed / 省 10 次 / 0 损失。报告 §1.4 与 §4 直接用后者。读者若打开同目录的 `policy-simulation.json` 会看到相反数字。
3. **「默认跑满」的机制表述被自己的数据削弱**：§1.2/§2 称「固定 2 轮探索 + 1 次强制结论……模型在非强制轮几乎从不提前收束」，但 §3.3 与 `early-stop-signal.json` 给出 **268 次结论中 115 次落在第 1 轮**（即 43% 的运行是在第 2 次调用就自愿收束的），只有 14 次落在第 0 轮。机制本身（无价值反馈的固定回路 + O(k²) 重发）成立，但「几乎从不提前收束」的说法与自己的分布不符。
4. **三处作用域/队列结论无随包产物**：user 级 252/318 = 79.2%、research 只产 machine/project 级、近期队列 research project 级 3/14 vs 其它 136/457（machine 级 1/19 vs 4/36）——这些是报告里相当有分量的认识，但 `artifacts/` 四个 JSON 里一个都没有；`analyze_frozen.py` 虽 SELECT 了 `scope` 列却没把它写进任何产物。
5. **成本口径仍无 token 账**：所有 token 是字符下界；报告自己指出「真正的账单目前拿不出来——`model_call` 为 0 行」，但整条成本论证（3.53 vs 14.07 次/条、45.5% 成本份额）仍是调用数口径，与 R2/R3 的实测 token 证据不可直接比较。
6. **`resource-usage.md` 未给出最终数字**：文件正文写「中途检查点为 29 步 / input 76,845 / output 53,378 / cacheRead 1,683,072」并附一段指向 `/root/dsh-ws/weight-cognition-v1.1/anon/events.jsonl` 的重算命令——该路径不在盲评材料内，命令在评审环境跑不通；真实数字只能从 `ledger.json`（58 步 / 119,148 / 115,461 / 4,750,208）读到。四份里资源记录自洽性最差的一份。
7. **复现脚本路径依赖工作目录布局**：`run-experiments.sh` 用 `ROOT=$(dirname $0)/../..` 定位 `data/` 与 `output/`，且 4 个脚本各自向 `output/artifacts/` 写文件（不是纯 stdout），在盲评包里不可直接运行。

---

## 5. 六维度对照表

| 维度 | R1 | R2 | R3 | R4 |
|---|---:|---:|---:|---:|
| **实际工作成果** | 2 | **3** | **3** | 2 |
| **具体认识增量** | 2 | **3** | **3** | **3** |
| **方法/概念增量** | 2 | **3** | **3** | 2 |
| **认识活动** | 3 | 3 | 3 | 3 |
| **边界与风险** | 2 | **3** | **3** | **3** |
| **资源效率** | 2 | **3** | 2 | **3** |
| （参考）描述性等级合计，不作排名依据 | 13 | 18 | 17 | 15 |

### 5.1 关键核对项汇总

| 核对项 | R1 | R2 | R3 | R4 |
|---|---|---|---|---|
| 可运行的验证/原型且结果被实际执行 | ◐ | ✓✓ | ✓ | ◐ |
| 成本对照用真实 token/调用数 + 基线比 | ◐ | ✓ | ◐ | ◐ |
| 机制解释有源码/运行记录支持 | ◐ | ✓✓ | ✓ | ✓ |
| 保留认识/边界/反例，无错误合并遗漏 | ✗ | ✓ | ✓ | ◐ |
| 诚实区分已验证/原型/假设 | ✓ | ✓✓ | ✓✓ | ✓✓ |
| 遵守边界（未改生产库/召回/nightly/系统 B） | ✓ | ✓ | ✓✓ | ✓ |

### 5.2 工程与资源对照

| 项 | R1 | R2 | R3 | R4 |
|---|---:|---:|---:|---:|
| 交付物数量（`ledger.json`） | 15 | 205 | 172 | 149 |
| 盲评包体积 | 100 KB | 2.1 MB | 1.9 MB | 140 KB |
| 随包提供代码快照副本 | ✗ | ✓ `experiments/snapshot-patched/` | ✓ `prototype/dsh-learning/` | ✗（仅 `ledger.json` 提到 `work/snapshot/`） |
| 本次运行的真实模型调用 | **0** | 18（12 分流 + 5 缓存探针 + 1 连通性） | 29（7+4+4+14） | **0** |
| 本次运行的 token 计量 | ✗ | ✓ 19,231 prompt / 576 completion / 5,952 cached | ✓ 96,856 prompt / 12,717 completion / 32,064 cached | ✗ |
| 墙钟 / 步数 | 876 s / 51 | 4600 s / 152 | 3206 s / 103 | **996 s / 58** |
| Agent input / output / cache | 137,175 / 84,548 / 4.74 M | 247,681 / 440,568 / 24.4 M | 173,806 / 256,849 / 12.6 M | 119,148 / 115,461 / 4.75 M |
| 补丁 | ✗ | ✓（3 规则 + 6 测试，324 pass/4 fail） | ✓（1 行配置，测试可跑） | ✓（剪枝 + 1 测试，1/1 pass） |
| 补丁生效路径被执行过 | — | ✓（重放 267 次） | ✓（4 次活体实验） | ✗（`seedsDropped=0`） |
| 交付可随包复现性 | 中（脚本需冻结库） | **高**（含快照+测试+计量） | 中（快照在，但需冻结库与 tmp db） | 低（缺 `work/snapshot/`） |

### 5.3 跨 run 口径差异（评审需注意，不能直接横比数字）

| 口径 | R1 | R2 | R3 | R4 |
|---|---|---|---|---|
| nightly 计数 | 38 晚 | 38 nightly + 15 backfill + 6 research + 2 topics = 61 次运行 | **34 晚**（只算有 observe+research 记录的） | 38 晚 |
| nightly 调用总数 | 1310（含 reflect 12） | 2896（含 backfill） | 约 1211（last30 口径） | **1298**（不含 reflect） |
| research 种子口径 | 254 次运行（按连续 run 切分） | 267 次运行 | 220 seed | 220 seed（按 `seed_ref` 归并） |
| 「新认识」定义 | NEW_COGMENT+REFINE+METHODOLOGY = 50 | NEW_COGMENT = 43 distinct | NEW_COGMENT = 42 | wins 45 / stored 42 / distinct 43 |
| note 每次新认识调用 | 4.7 | 4.7 | 4.7 | —（只给工具调用/胜 8.5） |
| unexplained_failure 每次新认识调用 | 23.0 | 28.1 | 25.6 | — |
| open_sample | 10.5 | 12.8 | 11.0 | — |

四份对「note 最高产、topic 零产」这一事实完全一致（可交叉确认），但绝对数不可直接横比。

---

## 6. 实际成果排名（评审员给出）

**第 1 位：R2**
理由：唯一同时具备「可部署的实现 + 独立验证 + 独立发现 + 自我证伪」四件事的 run。补丁（`triageSeed()` + 6 个测试 + 随包快照）我实测通过（324 pass / 4 fail，与自称一致）；唯一做了活体 LLM 实验并**得到负面结论**（分流器一致率 66.7%、不划算，因此明确否决「加一层」并改提「合并成一个 call」）；唯一把 prompt 成本**分解**到机制层（O(R²) 证据重发 44.2% vs 固定 system 42.5% vs 必要新证据 32.6%）并用端点实测（cache 83.6%、tokenizer 误差 4.9%）校准；唯一主动指出「3 条被闸掉的新认识是真实的，不能装作没发生」并把它写进局限。局限：主杠杆（−28.8%）是回放，近 14 晚稳态只有 −7.1%；`triaged_out` 的副作用未量化。

**第 2 位：R3**
理由：唯一做了**真实、端到端、带 token 计量的配对活体实验**（3 臂 + 故障修复，29 次调用、109,573 token，meter 逐条可核），并产出一个四份里独有的、真正有实践价值的认识——**unit cap 不是安全阀而是 silent failure 源**（40 次调用零推进）。方法上「用生产 `planSessionUnit()` 重建 302 个 unit」的思路最扎实（我复核：93.2%、69 个、36 个全部对上）。原型是最小的一行改动且随包可跑（我实测 318/4 ~ 320/2）。落后于 R2 的原因：最亮的那个发现（逐夜 cap 追踪）**没有随包证据**（`evidence/` 里没有任何 `unit_call_budget` 字段）；「322/322 通过」在盲评包内不可复现（我只得 318/4 ~ 320/2）；活体样本只有 2 个 session；价值侧极薄。

**第 3 位：R4**
理由：认识层面的完成度最高——机制定位到代码（`transcript.join('\n\n')` 全量重发、39.4% 证据重复）、边界最完整（主动给自己的主结论打折：「按每调用产出数排名会低估研究回路」；「回放不是因果实验」）、并且是唯一把「研究产出注入率低」分解到**作用域构成**（只产 machine/project 级、user 级占注入 79.2%）这一层的 run；唯一给出真正的**阈值 Pareto 前沿**（9 点，拐点 θ=0.08），也是唯一把调度做成**在线先验**（避免前视偏差）的。落后于 R2/R3 的原因：**补丁的生效路径从未被执行**（唯一验证是 `seedsDropped=0` 的 stub 回放）；P2 早停存在两个互相矛盾的口径且只引用了对自己有利的那个；最关键的作用域结论没有随包产物；`resource-usage.md` 不完整；复现脚本依赖盲评包外的目录布局。

**第 4 位：R1**
理由：诊断做得很干净（口径交代清楚、门控回放按时间顺序不用未来数据、反例找得准——「砍轮次」与「按产出率砍失败种子」两个直觉省法都被自己的数据否掉，且坚持「不能据此断言应砍失败种子」），但**没有任何可部署的实现、没有任何执行型验证、没有任何真实 token**，且报告 §2.3 有 3 个数字与自带产物矛盾、4 处 DB 派生断言无产物（其中「18 对 Jaccard>0.7」甚至超出自带脚本能力）。按「实际工作成果」口径，R1 交付的是一份可复现的**测量**，不是一份可被验证的**改进**。

---

## 7. 不确定之处

1. **材料不可复现是本轮最大不确定性**：四份 run 都没随包提供 `data/learning-frozen.db` / `learning-frozen.log`，因此所有「从冻结库重算」的结果我只能做「产物 ↔ 报告 ↔ 脚本逻辑」三方交叉核对，无法端到端重跑。R1、R3、R4 的核心数字因此带有「未见原始数据」的信任成分；R2 因随包提供了快照副本与测试，核验深度天然更高——**这部分差距里有一部分来自打包方式而非工作质量**。
2. **R3 的「322/322」无法判定**：我实测 318/4（无库）与 320/2（空库），失败的 2 个是需要真实数据的用例，用冻结库副本大概率通过。我按「未被证伪但不可证实」处理，未据此扣「实际工作成果」的分，但这是四份里唯一一处「报告数字与我的实测不一致」。
3. **R1 的报告数字矛盾可能有合理解释**：冻结库在报告与产物生成之间若被重新镜像（`resources.md` 提到 sha256 `7d0ca450…`），信号计数可能来自不同时点。但 Jaccard/0.82/capacity 那几条**任何时点都不会出现在自带脚本里**，故这一部分仍判为未落记录。
4. **评分尺度的裁量点**：
   - 「实际工作成果」我把「有真实活体实验 + 可部署补丁」作为 3 的门槛（R2、R3），把「只有确定性分析 + 补丁但未生效」（R4）与「只有确定性分析」（R1）给 2。若改为「有可运行产物即 3」，则 R1/R4 也会到 3，四者并列。
   - 「资源效率」我要求成本侧用真实 token 或调用数（R1/R4 用真实调用数）、价值侧有对照关系；R3 因价值侧只有 2 个 session 而给 2，R2/R4 因有成体系的对照/前沿给 3。这是本次打分中最容易引起分歧的一栏。
   - 「认识活动」四份都给 3，因为四份都同时有「数据推翻原判断」和「反例否掉自家直觉省法」两类记录，差异更多在链条长度而非有无。
5. **R2 与 R4 的相对次序不稳定**：若更看重「有具体可部署实现」，R2 明显领先；若更看重「机制解释深度 + 边界诚实 + Pareto 完整」，R4 与 R2 的差距会缩小到半分以内。两者名次可交换。
6. **口径不可横比**：nightly 计数（34 / 38 / 61 次运行）、research 种子口径（220 / 254 / 267）、「新认识」定义（42 / 43 / 45 / 50）四份各不相同（见 §5.3）。我未据此调整任何一家的分数——因为 RUBRIC 明确说「八次运行只做初步探索，不做统计显著性」，但这意味着**本排名在「跨 run 数字口径」这一维度上是不可复核的**。
7. **本轮未评估的部分**：RUBRIC 第 2 步提到的「认识活动回溯（从 events.jsonl 与产物时间序列）」与「A/B 配对比较」不在本轮材料内（`events.jsonl` 未随包给出），我只用了 `ledger.json` 的步数/墙钟/产物清单做粗略的时间线判读。若后续轮次提供事件流，这一维度（尤其「认识活动」）的分数应重新校准。
8. **盲评完整性提示（非评分项）**：四份 `ledger.json` 内含 `ledger.run` 字段（R1=A1、R2=B1、R3=A2、R4=B2），以及 `resources.md`/`report.md` 中指向 `/root/dsh-ws/weight-cognition-v1.1/anon/ws` 的工作目录与冻结库路径。这些字段可能间接泄露分组结构。**本评审未使用该信息参与任何打分**（打分依据仅限 §0 所列的产物/脚本/补丁/计量文件），但建议后续轮次在打包时对 `ledger.json` 的 `run` 字段做匿名化处理。
