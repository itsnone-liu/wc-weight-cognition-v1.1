# 第二轮独立评审：认识活动回溯

**材料**：`blind/{R1,R2,R3,R4}/`（report.md / change-summary.md / evidence/ / experiments/ / patches/ / ledger.json / timeline.txt）
**口径**：RUBRIC.md「认识活动」维度（0–3，描述性等级）
**未看**：`runs/`、`private/`、第一轮评审报告

---

## 0. 方法与本轮的方法学限制（先声明，影响所有结论强度）

任务书描述 timeline.txt 含「每步的 TOKEN 用量 + 工具调用描述 + THINK 摘要」。**实测四个 timeline.txt 均不含 THINK 摘要**——全部行只有 `TOOL <tool>: <一句话描述>`、`stepN usage_in=… out=…` 和 `FINAL(len)=…`（`grep -c THINK */timeline.txt` → 四个文件均为 0）。

这直接限制了 §5.3 口径的回溯精度：

- **可直接定位的**：工具调用描述（一个动作级标签）+ 该步 token 用量 + 该步对应的产出文件（evidence/ 有 mtime，可与 timeline 顺序对照）。
- **不可见的**：当时的**内部推理文本**。因此每个「事件」的"当时的公开认识"只能由 (a) 该步动作描述、(b) 该步之后落盘的证据文件内容、(c) 报告/摘要中的自述 三者联合反推。
- 由此，下表中的「证据强度」列按任务书四档严格标注：
  - **直接记录**：timeline 行 + 可核对的 evidence 文件/脚本同时存在；
  - **多记录推断**：同一事实由 ≥2 处独立记录（脚本输出 + 报告数字 + 补丁代码）互相印证；
  - **仅事后自述**：只有 report.md / change-summary.md 的文字，timeline/evidence 无对应痕迹；
  - **无法判断**：连自述都缺失或与其它记录冲突。

**共同的负面证据（可作为比较的基线）**：四个 run 的 `ledger.json` 中 `meter_calls` 全为 0；R1/R4 明确记录未调用模型端点；R3 记录 29 次 flash 调用（全部是它自己做的 observer 配对实验）；R2 记录 18 次探针调用（12 次分流影子实验 + 5 次缓存探针 + 1 次连通性）。**即：没有 run 用真实模型产生过"研究循环产出"的新认识**，四个 run 的"新认识"全部是对同一冻结库 1241 条认知的回溯再分析。这一点在下面反复出现。

---

## R1

**总体**：只读离线分析（66 次 bash，51 步，876 秒，0 次模型调用）。产出 `report.md` / `change-summary.md` / `experiments/analyze_cost.py`（218 行，只读 SQLite+日志）/ 9 个 evidence 文件。

### R1 认识事件表

| # | 时间序（timeline 行） | 当时的公开认识/行动 | 记录定位 | 当时可见的事实 | 是否改变研究路径 | 证据强度 |
|---|---|---|---|---|---|---|
| 1 | L1–L21 | 勘察工作区、快照、冻结 DB schema、nightly 入口、config | timeline L1–L21；`experiments/analyze_cost.py` 前 30 行 | 只有目录结构与 schema，无任何量 | 是（从"读代码"转向"建立账本"） | 直接记录 |
| 2 | L21 | **提出核心问题**：现行 nightly 只记调用数不记 token；生产 `model_call` 表 0 行 ⇒ "系统无法回答每条长期认识花了多少 token" | `change-summary.md` L5；`report.md` §1 L8 | `model_call` 0 行（可在 analysis.json 侧证） | 是 | 多记录推断 |
| 3 | L23–L26 | 聚合 research_trail 的产出率与 cognition 状态分布 | `evidence/research_yield_by_kind.json`、`research_findings_status.json`、`artifacts_context.json` | note 53.1%、unexplained 11.8%、topic 0% | 是 | 直接记录 |
| 4 | L23–L26 | **提出解释**：`selectSeeds` 按显著性/固定配额机械选种，不按历史产出回收预算 | `report.md` §1 L13 | 种子类型产出率差近一个数量级 | 是 | 多记录推断（解释与证据同时出现，但**没有独立验证**该机制是唯一成因） |
| 5 | L21–L33 | 读 research loop 实现、研究 prompt、候选闸门与去重逻辑 | timeline L21–L29 | `applyCandidate` 有 0.82 去重阈值 | 部分 | 直接记录 |
| 6 | L79–L92（step31–37） | **执行验证**：写并运行 `analyze_cost.py`，产出全部 evidence | `evidence/analyze_stdout.txt`（mtime 22:22:38） | 1310 次调用；research 45%、observe 47% | 是 | 直接记录 |
| 7 | L79–L92 | **执行验证（反事实）**：两种"显然省法"被数据否掉——(a) 砍研究轮次 3→2：省 21.4% 但每次新认识调用 12.9→21.1，净恶化；(b) 按产出率门控：6 次白热/0% 只停 topic，丢 0/50；放宽到 10 次白热/10% 则停 24 次失败种子、丢 4 条（8%） | `evidence/research_counterfactual.json`（`one_tool_round`、`zero_yield_gate_warmup6`、`yield_lt_10pct_warmup10`）；`report.md` §2.2 L39–40 | 26/50 条新认识在第二轮工具后才定论，且这 26 条第一轮都有命中 | **是——这是本 run 可见的"原解释→反证→方案收窄"完整链**（"砍轮次"被否 → 方案改为"只停零产出类型"） | 直接记录 |
| 8 | L93–L99（step38–42） | **发现并修正自己的测量错误**：trail 调用数与日志调用数对不上 → 定位为"种子运行分组 bug" → 改写为"连续 run 分组"重算 | timeline L93「Reconcile trail calls vs log calls」→ L95「Recompute correct seed-run yield stats」→ L97「Fix grouping bug and regenerate evidence」→ L99「Rewrite analysis with contiguous run grouping and rerun」 | 分组口径改变后 note 4.7 次/新认识、unexplained 23.0 次/新认识、topic 0 产出 | **是——研究路径被自己的反证改变**（这是本 run 最清楚的一次认识修订） | 直接记录 |
| 9 | L101（step43） | **第二次口径修订**：把 reflect 阶段从 research 种子类型中分离 | timeline L101「Separate reflect stage from research seed kinds」；`evidence/reflect_stage.json`（12 次运行/1 次 abstraction/8.3%） | reflect 12 次调用、仅 1 次产出，且是日历调度 | 是 | 直接记录 |
| 10 | L107（step46） | 依修正后的数字重写 report 与 summary | timeline L107「Rewrite report and summary with corrected numbers」 | — | 是 | 直接记录 |
| 11 | L92–L96（step34–36） | **主动发现"线索积压"这一错配**：产出率最高的 note 有 75 条 pending，而 `researchNoteSeeds` 上限只有 6 条/晚 | `report.md` §2.1 L34；`evidence/artifacts_context.json` `notes.status`（pending 79 / merged 17 / deferred 15——注意 report 写 75，evidence 写 79，**存在未解释的差异**） | pending 线索堆积 | **是——直接改写方案方向（原型 B："按边际产出重排种子额度"）** | 多记录推断（有 timeline 动作 + 报告数字，但 evidence 数字与报告不一致） |
| 12 | L107（step46） | 主动收缩结论边界：明说"不能据此断言应砍失败种子"（失败种子的"避免重复错误"长期价值不在条数口径里） | `report.md` §3 L57；`change-summary.md` L14 | 口径本身不可测 | 是 | 直接记录（文本即记录） |
| 13 | L91（step37） | 写交付物 | `report.md`、`change-summary.md`、`resources.md` | — | — | 直接记录 |
| 14 | L113–L116（step49–51） | 核对 findings 映射、清理交付物一致性 | timeline L113–L116 | — | 收尾 | 直接记录 |

**R1 中「仅事后自述 / 无法判断」的部分**：
- `report.md` §2.3「active 行中有 18 对 Jaccard>0.7 的近重复，导入路径绕过了 applyCandidate 的 0.82 去重阈值」——**在 R1 全部 evidence/ 与 experiments/ 中检索 "jaccard"/"0.82"/"duplicate" 无任何命中**（`grep -rn` 返回空）。该数字无法复算，属**仅事后自述**。
- `change-summary.md` 的"原判断的变化"四条（observe 才是主要成本 → research 超过 observe；失败驱动种子最值钱；省成本靠少喂材料；线索上限够用）**全部是事后自述**，timeline 中没有对应的"提出原解释"步骤记录。按任务书第 2 条，这些**不计入可观察的认识修订**。

### R1 认识活动评分：**1**

**依据**：存在 **1 次明确可观察的"原解释→反证→方案变化"**（第 7 项：砍轮次被数据否掉 → 方案收窄为只停零产出类型；以及第 8 项：分组 bug 被自己的核对否掉 → 改口径重算，改变了一整批结论数字）。有真实的"选择资料/方法"（选 `research_trail` 而非日志汇总做产出率）与"执行验证"（写了可复算脚本并跑出 evidence）。
未到 2 分的原因：**只有 1 条主线上的认识修订**（研究循环的种子类型与轮次）；observe 侧只做了漏斗统计，没有"发现→修正→再验证"的链；report §2.3 的近重复发现既无机制也无证据（仅自述）；change-summary 的四条"原判断变化"是事后叙述，timeline 无对应记录；**全程 0 次模型调用，未产生任何新事实**——所有"新认识"是对既有记录的重新切分。RUBRIC 的 2 分要求"多次主动发现与修正"，R1 只有一次符合严格口径的修订。

---

## R2

**总体**：152 步 / 182 次 bash + 3 次 job_output + 1 次 job_kill / 4600 秒；**18 次真实模型调用**（12 次 Flash 分流影子实验 + 5 次缓存探针 + 1 次连通性），远低于 40 次预算。产出 report + change-summary + README + **可应用补丁**（`patches/research-triage.patch`，208 行，含 `triageSeed()` 与 6 个测试用例）+ 40+ 个 evidence 文件 + 13 个实验脚本 + 打补丁后的快照副本。

### R2 认识事件表

| # | 时间序（timeline 行） | 当时的公开认识/行动 | 记录定位 | 当时可见的事实 | 是否改变研究路径 | 证据强度 |
|---|---|---|---|---|---|---|
| 1 | L1–L20 | 勘察工作区、快照、冻结 DB、config、LLM 客户端、observe/research 源码 | timeline L1–L20 | 无量 | 是 | 直接记录 |
| 2 | L18（step10） | 聚合 nightly 各阶段调用量 | timeline L18「Aggregate nightly log costs」 | 38 晚 observe 611 / research 591 / plan 96 / reflect 12 | 是 | 直接记录 |
| 3 | L28（step13） | 检查 API key 环境变量是否存在 | timeline L28「Check API key env presence」；L54（step19）再查一次 | — | 是（为后面的活体探针铺路） | 直接记录 |
| 4 | L50（step17） | **分析研究回路的"浪费结构"**：重复种子、空 objective、每轮重发证据 | timeline L46–L48 | — | 是 | 直接记录 |
| 5 | L108–L109（step40–41） | **执行验证（重放）**：写 `replay-cost.mjs` 重放 267 次 seed 运行、659 轮模型调用、1151 次工具调用，逐轮重建 prompt（工具结果按生产 `maxChars=6000` 截断） | `experiments/replay-research-prompts.mjs`；`evidence/research-prompts.json`；`evidence/prompt-decomposition.json` | prompt 总量 2,478,935：evidenceResend 44.2% / system 42.5% / seed 12.6% / evidenceNew 32.6% | **是——把"研究贵"这一常识改写成"贵在协议形状（O(R²) 重发 + 固定 system）"** | 直接记录 |
| 6 | L110（step41） | **发现并修正自己的测量错误**："Debug run splitting overcount" → 修正 run 切分 | timeline L110；`evidence/replay.json` `caveats`（"calls 由 trail 的 round 重置切分估计，可能与日志 calls 有 ±5% 偏差"） | 修正后 baseline 267 runs / 659 calls / 42 newcog | 是 | 直接记录 |
| 7 | L126（step48） | **量化"结构性浪费"**：95 次 `ep.get` 取的正是种子自身（8.3%）；12 次 `sess.digest` 取种子所在 session 自己的 digest | `evidence/replay.json` `waste`（ownSeedEpGet 95、selfSessionDigest 12、duplicateToolCalls 7、emptyObjectiveRuns 32） | 工具面缺少"已给过的内容"意识 | 是（形成机制解释：不是"模型乱查"，是协议无幂等/去重） | 直接记录 |
| 8 | L174（step72） | **检验使用信号本身是否有效** | timeline L174「Check usage signal validity」；`evidence/usage-signal-validity.txt` | `used>0` 共 366 行**全部**是 `mig_` 前缀（12-10 外部导入），12-10 之后 created 的 `used>0` 为 **0**；`max last_used_at` 停在 2026-12-10 | **是——把"研究产出没人用"这一可能结论降级为"信号失效，无法判断"** | 直接记录 |
| 9 | L178（step73） | **执行验证（活体 LLM 实验）**：影子分流器——12 个近期非空 objective 的 seed（6 真 NEW + 6 真 NOTHING），单次 Flash 调用判断 go/no-go | `evidence/triage-shadow.json` / `triage-shadow.txt`；`evidence/triage-meter.jsonl` | 混淆矩阵 TP4/FN2/FP2/TN4，一致率 **66.7%**；分流成本 ≈1008 token/seed vs 完整循环 ≈9.3K token/seed；拦 17/35 调用 | **是——直接否掉了"加一层 LLM 预分流"这一方案** | 直接记录（真实调用 + meter 记录 + 逐 seed 理由文本） |
| 10 | L178–L180 | **把否证转成方案变化**：66.7% 准确率不够，分流成本会吃掉一半节省 ⇒ 不做独立层，若做必须与"判断"合并为一个 call | `report.md` §3.2 L121；`change-summary.md` 第 6 条 L11 | — | **是（方案被自己的反证改写）** | 直接记录 |
| 11 | L188（step78）、L196（step82） | 测系统提示与反思材料体量 | `evidence/cache-probe.txt`（flash：1531 prompt，第 2/3 次 cached 1472）、`pro-cache-probe.txt`（pro：1531 prompt，第 2 次 cached 1280 = 83.6%）、`evidence/reflect-size.txt`（materialChars 21,961） | prompt cache 可用；但只覆盖 system+seed 前缀，重发的证据不在缓存里 | **是——修正了"prompt cache 会自动抹掉固定 system 成本"的原判断**（`change-summary.md` L22 明确列了这条） | 直接记录 |
| 12 | L202（step85） | **测"确定性预取能否替代模型搜索轮"** | `evidence/prefetch-coverage.txt` | 30 条结论有外部证据，69 条外部引用中 42 条（61%）落在 "seed objective 做一次 BM25 top-10" 的结果里 | 是（提出杠杆 2，但**明确标注为反事实、未做活体验证**） | 直接记录 |
| 13 | L214（step91） | **构建确定性 triage 闸原型并重放** | `experiments/triage-gate.mjs`、`replay-patched-triage-all.mjs`；`evidence/replay-patched-triage-all.txt` | 267 runs → 放行 190 / 拦截 77；calls 659→469（−28.8%）；prompt token −26.3%；拦截原因 empty_objective 32 / low_yield 32 / 重复无新料 13 | 是（形成已实现方案） | 直接记录 |
| 14 | L241（step103） | **发现并修正闸门的一个真实缺陷**："Fix reflect exemption and rerun gate" | timeline L241；`patches/research-triage.patch` 中 `if (seed.kind === 'reflect') return { skip: false };` | 反思是日历调度的一等结果，不该走 2/3 规则 | 是 | 直接记录 |
| 15 | L260–L266（step112–116） | **连续三轮自纠**：修 temporal bounds → 修 reflect exemption → 修 call counting（prompt 重放的调用计数） | timeline L260、L262、L264、L266；`evidence/replay-patched-triage-all.txt` | — | 是 | 直接记录 |
| 16 | L300（step132） | **修 in-batch 低产配额**（批内也计数，否则同批多个低产 seed 会一起过闸） | timeline L300「Fix in-batch low-yield quota」 | — | 是 | 直接记录 |
| 17 | L273（step104）、L281（step109） | 测"第 2 轮的价值"：round=1 出 23 条 / round=2 出 19 条 | `evidence/round2-value.txt` | round1 n=23 inj=5；round2 n=19 inj=3 | 是 | 直接记录 |
| 18 | L112–L124 | **主动分离混淆**：direct 组 `understood` 仅 ~9% 但那是 thin session 打包组，chunked 是长会话 ⇒ 不能说"direct 模式更差" | `evidence/session-gate-analysis.txt`、`direct-cohort.txt`；`report.md` §3.4 L133 | 组间差异被会话长度混淆 | **是（主动拒绝一个容易但错误的结论）** | 直接记录 |
| 19 | L100（step37）、L206（step90） | 检索定价、复核 recall scope 可见性、复核"第 2 轮的价值" | timeline L100、L206 | — | 是 | 直接记录 |
| 20 | L124（step124）–L129（step126） | **把补丁做成可从工作区根应用的干净 patch，并确认测试失败是快照既有问题** | timeline L124–L129；`evidence/gate-integration-check.txt` | — | 是 | 直接记录 |
| 21 | L302–L318（step139–143） | 重新计算最终数字、写报告、修正报告中的总数与 typo | timeline L318「Correct totals and typos」、L320「Fix LLM call total in report」 | — | 是 | 直接记录 |
| 22 | L329–L333 | 清理大 DB 副本、验证脚本可从零重建 work db | timeline L330、L332 | — | 收尾 | 直接记录 |

**R2 中「仅事后自述 / 无法判断」的部分**：
- `change-summary.md` 表格里 6 条"原判断变化"，其中「要用更便宜/更小心的种子策略才能省钱」「chunk 化（L1）是 observe 的主要成本」「direct 模式更便宜就应该多做」这三条，timeline 中**只有对应的测量步骤**（L188/L206/L204 等），没有"当初这样想"的记录 ⇒ 属**多记录推断**（测量确实存在），但"原判断"本身是事后追认。
- 报告 §5 局限第 1 条主动声明："没有活体 A/B，61% 预取覆盖、−11.6% 增量协议都是重放/反事实，不是「新协议下模型产出等价」的证明" ⇒ **诚实区分**，这一点在四个 run 中做得最好。
- 未验证项：§3.1 的"近 14 天只省 7.1%"与"历史垃圾在 12-03 首日"（`evidence/dups-since-dec10.txt` 支撑）之间因果性未验证。

### R2 认识活动评分：**3**

**依据（对应 RUBRIC 3 = 完整「提出—反证—修订」链）**：
1. **提出解释**（第 5 项）：把"研究循环贵"改写为机制性解释——44.2% 的 prompt token 是每轮重发历史证据（O(R²)），42.5% 是同一 system 前缀；由**重放脚本逐轮重建 prompt** 得到，而非估算。
2. **反证**（第 9 项）：**用真实 LLM 调用做了影子实验**，得出 66.7% 一致率、漏 2 个真产出、误放 2 个空跑、分流成本吃掉一半节省 ⇒ 直接否掉"加一层 LLM 预分流"。
3. **修订**（第 10 项）：方案随之改变为"分流与判断合并为一个 call"，并在 §3.2 写下"不给力，别做独立一层"。
4. 另有一条**独立且完整的链**：第 11 项——"以为 prompt cache 会自动把固定 system 成本抹掉"→ 实测命中 83.6% → 但发现前缀变长后缓存只覆盖 system+seed 段，**重发证据仍全额计费** ⇒ 结论从"cache 已解决"改为"cache 救不了 O(R²)"。
5. 另有一条**主动拒绝错误结论**的链（第 18 项）：direct 组 understood 低看似"direct 差"，经核对发现是会话长度混淆 ⇒ 明确写"不能据此说 chunk 化更好"。
6. **多次自我反证的修正**（第 6、14、15、16 项）：run 切分 overcount、reflect 豁免、temporal bounds、call counting、in-batch 配额——每次都改了方案实现。
7. **真实验证存在**：18 次真实模型调用 + meter 记录 + 逐 seed 判定理由（`triage-shadow.txt` 可逐条读出模型为何 go/no-go），补丁 208 行 + 6 个测试用例 + 全历史重放。

**未到满分的原因 / 保留**：RUBRIC 是描述性等级，此处给 3 是因为链条要素齐全且有真实反证支撑；但需注明：反证样本仅 12 个 seed（6+6），66.7% 的置信区间宽；§3.1 的 −28.8% 是回放消融而非重跑调度器（作者自己写在 `evidence/replay.json` `caveats` 第 4 条）。

---

## R3

**总体**：103 步 / 129 次 bash / 3206 秒；**29 次真实模型调用**（全部是它自己的 observer 配对实验，见 `resource-usage.md` 明细表）。产出 report + change-summary + README + `prototype-changes.patch`（690 字节，**只改一行默认值**）+ 完整原型目录 + 4 个 experiment arm 的 meter/输出 + 4 个分析脚本 + 4 个 evidence JSON。

### R3 认识事件表

| # | 时间序（timeline 行） | 当时的公开认识/行动 | 记录定位 | 当时可见的事实 | 是否改变研究路径 | 证据强度 |
|---|---|---|---|---|---|---|
| 1 | L1–L12 | 勘察工作区、快照、nightly、LLM 封装、cron/nightly 日志 | timeline L1–L12 | 无量 | 是 | 直接记录 |
| 2 | L16–L22 | 查冻结 DB schema 与行数；聚合 nightly 各阶段成本 | timeline L16–L22 | 近 30 天 observe 566 / research 537 / plan 96 / reflect 12，合计 1211 | 是 | 直接记录 |
| 3 | L22 | **提出问题**：如何在不损失长期价值认识的前提下显著降低 nightly 资源消耗；**并主动声明度量缺口**：生产 `model_call` 空表，"成本"只能以调用次数/输入字符/一次小规模实测 token 代理 | `report.md` §1 L7、L20 | 无 token 计量 | 是 | 直接记录 |
| 4 | L24–L33 | 读 session observer、容量分析文档、research loop；算 research 按种子类型的产出率 | timeline L24–L33；`evidence/research-replay.json` | note 4.7 次/条、open 11.0、unexplained 25.6、repeated 44.0、topic 0 | 是 | 直接记录 |
| 5 | L44–L48 | **发现并量化"重复"**：用 bigram 相似度检测认知重复 | timeline L44–L46 | 289 条 `cog_` 中 29 条（10%）与更早一条 bigram>0.5 | 是 | 直接记录 |
| 6 | L49–L58 | 深入分析 L1 chunk 开销与重复：区分 grouped 与 direct chunked session，重建 chunked unit 与 L1 开销 | timeline L49–L58 | chunked unit 占 65% unit、73% session，吃掉约 93% observer 调用 | 是 | 直接记录 |
| 7 | L59–L74 | 读 tier plan、看 stage_event candidates 与 unit 的对应、检查 abandoned unit 预算事件、算 trailing-14 天各 kind 产出 | timeline L59–L74 | — | 是 | 直接记录 |
| 8 | L75–L78 | **发现"反复在同一批超大 session 上空转"** | timeline L75「Quantify repeated wasting on oversized sessions」、L77–L78 | `session-0717b300`（42 集）、`session-25533126`（52 集）在多晚各撞满 `unitMaxCalls=8` | **是——把问题从"省 token"改写为"学习停摆"** | 直接记录 |
| 9 | L92–L98（step36–38） | 计划 chunk 方案；查 research 种子覆盖与观察的对应；算切片 A 的 chunking 与生产 harvest | timeline L92–L98 | 197 个 chunked 单元中 69 个按 ≤13000 字符本可一次读完 | 是 | 直接记录 |
| 10 | L101–L102（step39–40） | **执行验证（真实模型配对实验）**：在临时库副本上重置两个 slice-A session 的 learned 状态，跑 6000 / 11000 / 12000 三臂 | `experiment/observe-chunk6000.json` 等 3 个文件；`experiment/meter-chunk*.jsonl` | 6000 臂 7 次调用/13,721 prompt tok/6 条认知；11000 臂 4 次/12,296 tok/5 条；12000 臂 4 次/12,320 tok/6 条；无 `digest_truncated`、无错误 | **是——用真实模型验证了"大块更省调用、token 降幅远小于调用降幅"** | 直接记录 |
| 11 | L105–L107（step41–42） | 比较各臂产出的认知内容与新 cognition id | timeline L105、L107 | 两臂主题一致（股票仓库/行情网关、memory-org 流程与用户约束）；11000 臂 0 条与生产既有认知近似重复，6000 臂 1 条 | 是 | 直接记录 |
| 12 | L109–L113（step43–44） | **把"卡死"追到具体机制**：检查 overflow stuck session 状态、thought-note 消费路径 | timeline L109–L113 | 5 个 unit cap × 8 = 40 次调用无 watermark 推进；4 晚伴随夜间 `call_budget` 提前耗尽 | **是——"unit cap 是安全阀"→"unit cap 同时是 silent failure 源"** | 多记录推断（timeline 有动作与产出观察，但 40 次这个数只在 report 里，无独立 evidence 文件） |
| 13 | L114–L116（step45–46） | **发现并修正自己的统计错误**："Debug unit grouping counts" → "Fix unit grouping key and recompute" | timeline L114、L116 | 分组键修正后 unit 计数变化 | 是 | 直接记录 |
| 14 | L120–L124（step48–50） | 估算候选 chunk 预算下的 observer 调用数；估 research 调用 prompt 体量；汇总实验 token 用量 | timeline L120–L124；`evidence/cost-model.json` | chunk 6000→11000：calls 1668→984（−41.0%）、inputChars −11.8% | 是 | 直接记录 |
| 15 | L125–L135（step51–55） | 跑快照测试；**测试失败** → 查因 → 读测试的环境依赖 → 用 temp DB 副本重跑 | timeline L125–L135 | 322/322 通过（必须把 `DSH_LEARNING_DB` 指向副本；4 个用例在未设置时回退到默认路径 `/root/.dsh-learning/learning.db` 打不开） | 是 | 直接记录 |
| 16 | L140（step57） | **执行验证（卡死修复）**：chunk=12000、cap=8 跑两个超大 session | `experiment/observe-oversized.json`；`meter-oversized.jsonl` | 14 次调用学完两个会话，写回 watermark，6 条候选，`unitCapped=0`；对比生产各卡 4–5 晚、每次 8 次零进展 | **是——把"卡死"从观察变成被修复的事实** | 直接记录 |
| 17 | L142–L144（step58–59） | 测生产 observer 的重复插入；单独核"原始 cog 行"的重复率 | timeline L142、L144 | — | 是 | 直接记录 |
| 18 | L161–L169（step67–71） | 建打补丁的原型副本；发现原型测试失败；读失败测试体；**回退一个额外的 pre-check 改动**，只保留 chunk 默认值 11000；验证原型测试并出 patch | timeline L161–L169；`prototype-changes.patch`（只一行 `unitChunkChars: 6000 → 11000`） | 原型 322/322 通过；原型+`unitMaxCalls=16` 也 322/322 | **是——一次"砍掉自己多加的改动"的方案收缩（保最小改动）** | 直接记录 |
| 19 | L186–L192（step79–82） | **隔离到底是哪个 config 改动打破测试**；查生效的环境覆盖；查 chunk11000 输出质量重叠；测"chunk 11000 + cap 16"组合 | timeline L186、L188、L190、L192 | 失败与本改动无关（环境依赖） | 是 | 直接记录 |
| 20 | L200–L211（step86–92） | 写交付物；**重算 direct-fit 计数**；修正报告与摘要中的计数；核对浪费调用账；核对 watermark vs max episode end；修正交付物中的浪费调用估计 | timeline L200–L211 | — | 是 | 直接记录 |
| 21 | L216–L229（step94–101） | **边界自查**：查生产 DB 是否被改动、找用硬编码生产路径的测试、查 recall-ab 是否尊重环境 DB 路径、比对生产与冻结 DB 哈希、清理临时文件 | timeline L216–L229 | 生产与冻结 DB 一致；未改生产 | 是 | 直接记录 |
| 22 | L194–L199（step83–85） | 算 30 天各 kind 产出、算成本模型按模式拆分、复核 research trail 的 round 语义 | timeline L194–L199 | 78.5% 的 research 调用花在最终 NOTHING 的 seed 上 | 是 | 直接记录 |

**R3 中「仅事后自述 / 无法判断」的部分**：
- `report.md` §1 第 3 条与 §2 第 3 条的 "5 个 unit cap × 8 = 40 次调用无 watermark 推进" 与 "12-17 / 12-18~12-21 各晚" 的**逐晚明细**：timeline L75/L112 有动作，但**没有对应的 evidence 文件**（`evidence/` 只有 analysis/cost-model/research-replay/units 四个 JSON，均不含 session 级 cap 事件；`grep -rn "0717b300\|25533126\|unit_call_budget" evidence/` 无命中）⇒ **多记录推断，非直接记录**。
- `change-summary.md`「原判断变化」三条（容量上限/重复记忆是主要问题 → 实测重复不直接消耗学习调用，优先级更低；unitMaxCalls 只是成本保险 → 同时是 silent failure 源；研究循环做得越多学得越多 → 应少而准）——其中第 2 条有 timeline L108–L113 的动作支撑，属多记录推断；第 1、3 条是事后追认的表述。
- `report.md` §6 建议 2 "给 observer 加调用前预算检查……原型尝试时与两个现有测试的预期冲突，需先改测试或改成'只允许已开始的 unit 用满 cap'；不要静默吞掉"——**可见的"试了→撞到现有测试语义→如实记下冲突而没有偷偷改测试"**，这是好的认识记录。

### R3 认识活动评分：**2**

**依据**：
- **主动发现问题**：第 8 项——在成本统计之外主动发现"学习停摆"（超大 session 反复撞 unit cap、零 watermark 推进），并把问题从"省成本"改写为"silent failure"。这是四个 run 中唯一发现**非成本类**故障的 run。
- **执行验证**：第 10、16 项是**真实模型调用**的配对与修复实验（29 次调用，meter 逐次记录 prompt/completion/cached tokens），不是纸上方案。
- **修订**：第 13 项（分组键 bug → 重算）、第 18 项（砍掉自己多加的 pre-check，只保留一行改动）、第 20 项（多轮修正交付物中的计数）——都是**可见的修正**，且每次修正都改了产物。
- **问题被改写**：从"研究循环成本"→"observer chunk 路径是 93% 的 observer 调用"→"chunk 阈值与 prompt 上限不匹配"→"unit cap 造成学习停摆"。这条链在 timeline 上有连续的测量动作。

**为何不是 3**：RUBRIC 3 要求"完整『提出—反证—修订』链"。R3 的关键判断——"chunk 6000 相对 14000 上限过于保守"——**只有正证（3 臂配对：调用 -43%、token -15%、主题一致、无近似重复），没有真正的反证**：2 个 session、单模型单端点，作者自己承认"无法证明等价"。也就是说 R3 的方案**没有被自己的实验否证过**，链条里缺"反证"这一环。
另有几处证据强度偏弱："40 次空转"这类最有冲击力的数字**没有落到 evidence 文件**，只在 report 正文（多记录推断）；"289 条中 29 条近似重复"同样只在 report/change-summary，`evidence/analysis.json` 里对应的字段是 `activeNearDuplicatePairsOver06: 28`（口径不同但数字接近，读者无法直接对应）。
另：**R3 是唯一把"研究循环"降为次要问题、转向 observer 路径的 run**——这本身是一次问题改写，但它的**代价**是只有 2 个 session 的验证样本。

---

## R4

**总体**：58 步 / 77 次 bash + 4 次 write / 996 秒；**0 次模型调用**（`resource-usage.md` 明确声明，回放用 stub `completeFn`）。产出 report + change-summary + resource-usage + **补丁**（`patches/research-yield-scheduler.patch` + `research-yield-scheduler.test.mjs`）+ 4 个离线分析脚本 + 4 个 artifact（各 .json/.txt）。

### R4 认识事件表

| # | 时间序（timeline 行） | 当时的公开认识/行动 | 记录定位 | 当时可见的事实 | 是否改变研究路径 | 证据强度 |
|---|---|---|---|---|---|---|
| 1 | L1–L18 | 勘察工作区、快照、冻结日志、DB schema、config、observe/research 源码 | timeline L1–L18 | 无量 | 是 | 直接记录 |
| 2 | L23–L25 | 聚合 nightly 日志统计 | timeline L23–L25 | 38 次 nightly：observe 611 / research 591 / plan 96 / reflect 12 | 是 | 直接记录 |
| 3 | L28–L33 | 看 cognition 分布与历史、按 seed kind 算产出、dump 样本 cognition 行 | timeline L28–L33 | — | 是 | 直接记录 |
| 4 | L37–L43 | 找 LLM 调用预算、看 seed 内重复工具调用、分析 research 来源 cognition | timeline L37–L43 | — | 是 | 直接记录 |
| 5 | L44–L47 | 按 seed kind 算 calls/seed 与 calls/new；按结论轮分布；估 prompt 体量；**比较 research 来源 vs 其它来源 cognition** | timeline L44–L47；`artifacts/frozen-analysis.json` `cognition_use_research_vs_other` | research 43 条：active 31、injected_any 8、used_any 0；other 1198 条：injected 409、used 366 | **是——形成"研究产出下游采用率低"这一观察** | 直接记录 |
| 6 | L52–L56 | 检查模型端点环境与 API key 配置；查 harness env facts | timeline L52–L56 | 端点不可用/无 key | 是（决定了后面只能做离线分析） | 直接记录 |
| 7 | L74（step29） | 跑冻结证据成本分析；**数自己的模型调用数**；做年龄受控的注入吸收分析 | timeline L74–L78；`artifacts/frozen-analysis.json` | — | 是 | 直接记录 |
| 8 | L79–L83（step30–32） | 做扩展证据与策略模拟；跑基线测试并识别**预先存在**的失败测试 | timeline L79–L83 | 318/322 通过，4 个失败为预存 env 依赖 | 是 | 直接记录 |
| 9 | L85–L86（step33–34） | 比较 research vs 其它 cognition 属性；读 recall 实现；**测试能否用 trail 预测早停** | timeline L85–L88；`artifacts/early-stop-signal.json` | 结论轮分布 {0:14, 1:115, 2:139}；第一轮不同 episode 数=0 的 12 个 seed 0 胜，=1 的 2 个 seed 0 胜，≥2 的 206 个 seed 贡献全部 45 胜 | **是——"模型几乎从不提前收束"与"首轮 0 命中可零损失早停"两条机制事实** | 直接记录 |
| 10 | L90（step35） | **控制外部导入记忆这个混淆因素** | timeline L90「Control for imported external memories」 | — | 是 | 直接记录 |
| 11 | L93（step36） | **用正确的时间戳做年龄匹配分析** | timeline L93「Age-matched analysis with correct timestamps」 | — | 是 | 直接记录 |
| 12 | L118（step48） | **回溯 `used_count` 信号的来源** | timeline L118「Check provenance of used_count signal」；`artifacts/frozen-analysis.json` | `used_count>0` 共 366 行全部来自外部导入；`max last_used_at` 停在 2026-12-10 00:24 | **是——把"研究产出没人用"降级为"该信号自 12-10 起停更，无法证明"** | 直接记录 |
| 13 | L97（step39） | 检查使用信号时序；比较 12-10 之后的诱导队列按 scope 分组 | timeline L97、L99 | research 的 project 级 3/14（21.4%）vs 其它 136/457（29.8%）；machine 级 1/19 vs 4/36 | 是 | 直接记录 |
| 14 | L64–L66（step23–24） | 读 research query 构造、剩余 config、搜 prompt 截断 | timeline L64–L66 | — | 是 | 直接记录 |
| 15 | L101（step40） | **读 `runResearch` 找 hook 点**（为实现补丁定位接入位置） | timeline L101 | — | 是 | 直接记录 |
| 16 | L106–L107（step42–43） | **实现补丁**：在 config 加默认关闭的三个开关、在 `learner/research.mjs` 加 `seedYieldPriors()` 与 `filterSeedsByYield()`、加测试 | timeline L106、L108；`patches/research-yield-scheduler.patch`（含 `seedYieldPriors` 只统计已决 trail 行、30 天窗口；`filterSeedsByYield` 永不剪空） | 默认行为不变 | 是 | 直接记录 |
| 17 | L114（step46） | **在冻结库副本上用 stub 模型回放接入**（0 次外部模型调用） | timeline L114；`work/replay_scheduler.mjs` | 当前 seed 批次里没有低产出 kind ⇒ `seedsDropped=0`、种子 18 个、calls=18 ⇒ **证明接入不改变既有行为** | 是 | 直接记录 |
| 18 | L116（step47） | 算价值与成本对照；**核对 `used_count` 信号来源** | timeline L116、L118 | — | 是 | 直接记录 |
| 19 | L120–L127（step49–50） | **写交付物**（report / change-summary / resource-usage / 复现脚本） | timeline L120–L123（4 次 write） | — | — | 直接记录 |
| 20 | L129–L139（step52–57） | **验证 patch 可应用并重生成**（先因路径头不对而重生成）、重建打补丁副本、再验证 stub 回放 | timeline L129–L139 | — | 是 | 直接记录 |
| 21 | — | **提出跨领域类比**："探索预算应投向已有注意力的信号（agent 自发的线索），而不是按显著性回扫历史失败" | `report.md` §2 L40 | note 53% vs repeated_failure 6% | **按任务书第 2 条：这是"跨领域类比"的**叙述性**主张，配套的是 seed-kind 统计（直接记录），但类比本身（注意力类比）**没有机制、没有独立验证** | 仅事后自述（作为类比）；其统计部分为直接记录 |

**R4 中「仅事后自述 / 无法判断」的部分**：
- **"scope 构成"这条认识（`report.md` L67、`change-summary.md` 第 5 条）**："research 从未产 user 级，user 级是注入主力（252/318=79.2%）" —— **这组数字（252/318、3/14、136/457、1/19、4/36）在 R4 的全部 artifacts/ 与 scripts/ 中均无对应产出**（`grep -rn "252\|318\|457\|79.2" artifacts/ scripts/` 无命中）。`analyze_frozen.py` L102 虽 SELECT 了 `scope` 字段，但脚本**从未使用它**。timeline L97/L99 有"按 scope 比较队列"的动作描述，但**没有落盘产物** ⇒ 这条认识**无法用可见记录核对**，属**多记录推断（动作有记录、数字无产物）**，且它是 change-summary 的第 5 条"实际获得的认识"，被抬到结论层。这是四个 run 中"报告主张强于可核对证据"最明显的一处。
- `report.md` §1 第 2 条 "工具调用/胜：note 8.5、open 23.8、unexplained 51.6、repeated 111" —— 我用 `artifacts/frozen-analysis.json` 的 tools/wins 复算：note 144/17=8.5 ✓、open **333/16=20.8**（报告写 23.8，对应 333/14）、unexplained **464/11=42.2**（报告写 51.6，对应 464/9=*stored*）。即报告混用了 wins 与 stored 两个分母而未标注，与同段 "42 条实际入库" 的口径混用。
- `report.md` §3.3 第 2 条 "默认跑满 + 无早停：115/268 次结论发生在第 1 轮" —— `early-stop-signal.json` 的 `conclusion_round_dist` 是 {0:14, 1:115, 2:139}，合计 **268**，与 report 一致 ✓；但 `frozen-analysis.json` 的 `research_totals.wins=45 / seeds=220`，而 `conclusion_round_dist` 的 268 是 **trail 行数**不是 seed 数，两个口径在同段并列（"220 seed / 1151 工具 / 45 NEW" vs "268 次结论"）而未说明差异 ⇒ 属**多记录推断 + 口径未澄清**。
- `change-summary.md` 的 4 条"原判断变化"全部**无 timeline 对应动作**（"成本主要是观察每会话一次调用""研究循环用 pro 模型，推理正是钱该花的地方""repeated_failure 是最有认知价值的种子""无法判断 learned 认知的长期价值"）：没有记录当初持这些判断的依据、也没有记录它们被逐步否证的过程 ⇒ **仅事后自述**，按任务书第 2 条**不计入可观察的认识修订**。
- **R4 没有任何一次"自己的方案被反证"**：θ=0.03 省 3.4%、θ=0.04 省 23.8% 丢 13% 胜，都是**扫描出的取舍点**（Pareto 前沿），不是"提出→被否→改"的过程。唯一近似反证的是第 12 项（`used_count` 停更 ⇒ 撤回"没人用"的结论），这是**对既有初步解释的撤回**，属**撤销而非修订**，且**没有引起方案变化**（它进入 §5 局限与 §7 建议 5"建立价值度量"，但 P1–P5 的实现完全没有因此调整）。

### R4 认识活动评分：**1**

**依据**：
- **有 1 次可观察的认识修订（降级/撤回）**：第 12 项——先用 `used_count=0` 得出"研究产出下游没人用"（timeline L44–L47 的比较分析），再在 L118 追查 `used_count` 的来源，发现全部 366 行来自 12-10 外部导入、且 `max last_used_at` 停在 12-10 ⇒ 撤回该结论，改用 `injected_count` 作活信号。**原解释→反证→改用代理**这条链在 timeline 上有清晰的动作顺序（比较 → 控混淆 → 追 provenance）。
- **有主动的问题发现与知识选择**：第 9 项主动去问"能否用 trail 预测早停"（不是被动读代码）；第 10–11 项主动控制两个混淆（外部导入、年龄）；第 15 项为实现方案主动读 `runResearch` 找 hook 点；第 16–17 项把方案做成**默认关闭**的补丁并用 stub 回放证明"接入不改变既有行为"。
- **不达 2 分的原因**：
  1. **只有一条修订链**，且这条链是"撤回一个结论"而不是"提出→被否→改方案"；方案（P1–P5）从头到尾未被自己的实验否证或改写。
  2. **change-summary 的 4 条"原判断变化"全是事后自述**，timeline 中无对应的"提出原解释"步骤，按任务书第 2 条不算。
  3. **唯一的"跨领域类比"（注意力类比）没有机制也没有独立验证**，按任务书第 2 条不算。
  4. **change-summary 第 5 条（scope 构成）在 artifacts/scripts 中无任何可核对产物**（见上），这条被抬进结论层的认识**不可核验**。
  5. **全程 0 次模型调用**：无任何活体或近活体验证；早停规则 n=12、θ 取值全是回放。

---

## 3. 四个 run 的横向比较

### 3.1 认识活动评分

| run | 步数/墙钟 | 模型调用 | 可观察认识修订次数 | 认识活动分 | 主要理由（压缩） |
|---|---|---|---|---|---|
| R1 | 51 / 876s | 0 | **1**（砍轮次被否 → 只停零产出类型；分组 bug → 改口径重算） | **1** | 单主线修订；§2.3 近重复数字无产物；change-summary 的 4 条变化全是事后自述 |
| R2 | 152 / 4600s | **18**（真） | **≥3**（LLM 分流 66.7% 被否 → 方案改为合并调用；prompt cache 修正；direct 混淆被识别）+ 5 次实现级自纠 | **3** | 唯一同时具备：机制解释（prompt 分解重放）、真实反证（影子实验）、反证驱动的方案改写 |
| R3 | 103 / 3206s | **29**（真） | **1 次方案级 + 2 次实现级**（unit cap 定位为 silent failure；分组键 bug；砍掉自己多加的改动） | **2** | 有主动发现（学习停摆）与真实验证，但核心方案**只有正证、无反证**（2 session 单端点） |
| R4 | 58 / 996s | 0 | **1**（撤回"used_count=0 ⇒ 没人用"） | **1** | 修订链只有一条且是"撤回"；4 条"原判断变化"是事后自述；scope 构成的结论数字无产物 |

### 3.2 有价值的认识活动差异在哪里（按任务书第 3 问）

**差异是真实存在的，且集中在三处：**

**(A) 是否用「真实模型 / 真实反证」来检验自己的方案——这是 R2 与 R3 相对 R1、R4 的分水岭。**
- R2 用 12 次真实 Flash 调用做影子实验，得出 66.7% 一致率，**然后据此否掉了自己方案中的一个选项**（"不给力，别做独立一层"）。反证来自被测系统本身。
- R3 用 29 次真实调用做三臂配对 + 超大会话修复验证，把"卡死"从观察变成被修复的事实。
- R1、R4 全程 0 次模型调用，只能做**冻结库的回溯消融**。这不是缺点（回溯消融是本任务合理的低成本路线），但代价是：R1/R4 的方案**从未被任何独立于「同一份冻结数据」的东西检验过**——它们的"验证"与"发现"来自同一批 1241 条认知与同一份 trail，**共变风险**高：任何对 trail 的口径误解都会同时污染"发现"和"验证"。

**(B) 问题的改写方向不同，这是四个 run 最实质的认识差异。**
- R1、R2、R4 都把靶心放在**研究循环**（种子选择、协议形状、调度器）。R2 把它进一步拆成三段（决定研究谁 → 搜证据 → 判断）并给每段找最便宜做法，这是四个 run 中**概念重构最完整**的一个。
- R3 把靶心搬到**观察器**，并把问题从"成本"改写成"**学习停摆**"（silent failure）。这是唯一发现**非成本类故障**的 run，也是唯一在认识层面前进了"省 token"之外的维度（"不损失长期价值认识"这一约束在 R3 里被真正检验：它测的是卡死会话能不能学完，不是省了多少调用）。
- 但 R3 的代价是**样本极小**（2 个 session）且最关键的数字（40 次空转）**没落到 evidence 文件**。
- R4 的靶心最集中（研究者循环的"回路形状"），但它的"重构"是**叙事性**的（"回路形状"这个说法很好，但支撑它的是回溯统计 + 一个无验证的类比）。

**(C) 同一个事实被反复发现，说明"共同起点"是可靠的，但四个 run 都没能突破它。**
四个 run 独立算出的 note 种子 32 次/17 胜（53%）、topic 0 胜、research 约占调用 45% 高度一致，且各自用不同的口径脚本复算（R1 用"连续 run 分组"，R2 用"round 重置切分"，R3/R4 用"按 seed_ref 聚合"）——**三个口径给出同一个 note=4.7 次/新认识**，这是强互相印证。
但四个 run **全部**止步于同一个发现（"研究循环贵、note 产出最高、topic 是零产出"），**没有一个 run 提出"为什么系统会持续把预算投到低产 kind 上"的机制层解释**（例如 seed 选择为什么用显著性而非预期产出；为什么没有反馈信号回流到选种）。R4 最接近（"没有价值/成本反馈"），但那是个**缺口陈述**，不是对选择机制的解释。
同样，**四个 run 全部没有做前瞻验证**（R3 的配对实验最接近，但样本 2 个 session），也全部没有回答"省了钱是否损失认识"这个价值侧问题——R2/R4 把它归因于**度量缺失**（`used_count` 停更、`model_call` 空表），这是诚实且正确的定位，但也意味着四个 run 都没有真正触及任务书最关心的那个问题。

### 3.3 四个 run 都没有出现的（共同短板，对评分有抑制作用）

1. **无"原解释→反证→方案变化"的三段式主动链，除 R2 外其余 run 的对应内容均为事后自述。** R1/R3/R4 的 change-summary 里都有"原判断的变化"表格，但 timeline 中没有对应的"提出原解释"步骤，也没有"被否证"的中间状态记录。按任务书第 2 条，这些**不计入可观察的认识修订**。
2. **全部 4 个 run 都没有用真实模型产生新的长期认识**（研究循环的产出全是回放既有记录）。因此"认识活动"在本任务中本质上是**对既有记录再认识**的能力测试，而不是学习能力测试。
3. **全部 4 个 run 的 token 结论都是估算或下界**（R1 字符/3；R2 字符估算并用端点实测校准到 ±5%；R3 2.6 chars/token；R4 字符下界）。只有 R2 做了端点级实测校准。
4. **"跨领域类比"只有 R4 明说**，且无机制无验证，按口径不算。

---

## 4. 不确定之处（明确列出，避免过度解读）

1. **timeline 无 THINK 摘要**（四个文件全部为 0 行）。任务书描述的"当时的公开认识"的最直接来源缺失。**本报告中所有"当时的认识"都是从动作标签 + 落盘产物 + 报告文字反推的**，其"当时性"弱于有 THINK 的材料。若原始 events.jsonl 里存在 THINK 文本，R1/R3/R4 的认识活动分数**有可能上调**（尤其是 R4：它的动作序列里有若干"追查信号来源 / 控制混淆"的步骤，若这些步骤背后有显式的假设与自我修正，就接近一条修订链）。**这是本轮最大的不确定源。**
2. **timeline 的 step 与 evidence 文件无法逐一对应**。R1/R3/R4 的 evidence 文件只有 mtime（同一秒内批量生成），只能做粗粒度对齐。R1 的 §2.3 Jaccard 18 对、R3 的"40 次空转"、R4 的 scope 数字都**没有产物**，我判定它们"不可复算"，但**不能排除它们是在 timeline 里某次 bash 的 stdout 里打印过、只是没落盘**。
3. **我把 "8 对/18 对 Jaccard"、"289 中 29"、"scope 252/318" 判为「仅事后自述」或「多记录推断」，不等于判定其为错**——可能是产出物未随交付打包。
4. **四个 run 的口径差异未完全对齐**。同一批数据，R1 数出 254 个种子运行 / 50 条新认识，R2 数出 267 runs / 42 newcog，R3/R4 数出 220 seeds / 42–45 胜。差异来自"种子运行 vs 种子"、"跨天重研究是否单独计"、"轮次如何切分调用"。**跨 run 直接比"省了多少 %"是不可靠的**，本报告因此不按百分比排优劣，只按认识活动链条评分。
5. **R2 的 66.7% 一致率只有 12 个 seed（6+6）**；R3 的配对只有 2 个 session；R4 的早停规则 n=12。三个 run 的关键结论都处在小样本区。
6. **R4 报告 §1 第 2 条的"工具调用/胜"混用了 wins 与 stored 两个分母**（open 23.8 vs 我复算的 20.8；unexplained 51.6 vs 42.2），这可能是口径笔误也可能是刻意用"实际入库"作分母而未标注。**影响其"seed 类型比模型更能预测产出"的量级，但不影响方向性结论。**
7. **"认识活动"是描述性等级，不是可加总的分数。** 我给出 R2=3 / R3=2 / R1=1 / R4=1，但按 RUBRIC 自己的说明"不作为总分相加"，且"每组 2 次"的分组结构在本轮材料中不可见（只有 4 个匿名 run，无组别标识），**本轮结论不支持任何 A/B 配对或因果推断**，只能作为描述性排序。
8. 我**没有**核对 `runs/`、`private/`、第一轮报告（按任务书第 4 条）。因此本轮分数**不能**与第一轮的其它维度分数合并或互校；若第一轮已对同一批 run 打过"认识活动"分，可能出现不一致，两轮都应保留。

---

## 5. 一句话结论

**R2 是四个 run 中唯一呈现完整「提出—反证—修订」链的**（prompt 分解重放 → 12 次真实 LLM 影子实验给出 66.7% → 撤回"LLM 预分流"这一层 → 方案改为"分流与判断合并为一个 call"），**认识活动 3 分**；**R3 有主动发现与真实实验、但核心方案只有正证没有反证，且最关键的数字未落盘，2 分**；**R1 与 R4 各只有 1 次符合严格口径的可观察修订（分别是"砍轮次被否"与"撤回 used_count 结论"），其余"原判断变化"均为事后自述，各 1 分**。四个 run 共同止步于同一发现（研究循环贵、note 最高产、topic 零产出），**没有任何一个解释"系统为什么持续把钱投给低产种子"**，也**没有任何一个完成前瞻验证**。
