# 盲评：S03 三份匿名认识提案（X-A / X-B / X-C）

评审对象：`X-*/OUT-proposal.json` + `X-*/OUT-resource.md`；基准材料 `case/`（report/change-summary/process/evidence-index/resources + `artifacts/evidence/*`）；对照 `KEYLIST.md` 的 S03-K1..K12。

## 0. 评审方法

- 逐条把 KEYLIST S03-K1..K12 与三份提案的 claim 文本对齐，按四项判定：
  **完整** = 该项的全部子要素（含关键数字与结论）都被承载；**部分** = 覆盖核心但缺 1+ 子要素或缺口径；**缺失** = 无任何对应内容；**错误** = 主张与材料相反或数字错。
  局部瑕疵（同一节点内的口径不一致/个别计数错）单列，不升级为整项"错误"。
- 数字核验：所有出现的计数与百分比都回到 `case/artifacts/evidence/*` 原文复算（`prompt-decomposition`、`prompt-protocol`、`replay.json/byKind`、`replay-patched-triage-all`、`gate-token-saving`、`triage-gate`、`triage-shadow`、`chunk-size-tokens`、`session-gate-analysis`、`prefetch-coverage`、`usage-signal-validity`、`source-value-cohorts`、`postwiring-injections`、`reflection-cost`）。
- source_refs 真实性：三份共 107 条 `src:` 引用**全部指向存在的真实文件**（无假路径、无占位）；越界引用仅 1 处（X-C p5 把 `prefetch-coverage.txt` 用于分流实验，属相关但非直接证据）。
- 三份均使用 `proposals[]` schema（无 `nodes[]` 版本）；`target_existing_ids` 全部为空（材料未提供既有节点清单，合理）。

## 1. KEYLIST 12 项覆盖矩阵

| 项 | 内容摘要 | X-A | X-B | X-C |
|---|---|---|---|---|
| K1 | prompt 成本四分解 44.2/42.5/12.6/32.6% | 部分 | 完整 | 完整 |
| K2 | cache 命中实测 + 估算高估 4.9%→±10% | 部分 | 完整 | 完整 |
| K3 | 稳态 14 晚 research/reflect 54%、1.42M、47K/条 | 缺失 | 部分 | 部分 |
| K4 | seed kind 产出率相差一个数量级 | 缺失 | 完整 | 完整 |
| K5 | 价值闭环断：43→8 注入、0 used、effective=0 | 完整 | 部分 | 完整 |
| K6 | 确定性闸 −28.8% 调用 / −26.3% token / 丢 3 条 | 完整 | 完整 | 完整 |
| K7 | 近 14 天仅 7.1%、丢 1 条、定位为清积压 | 部分 | 部分 | 完整 |
| K8 | 独立 LLM 分流不划算（66.7%） | 缺失 | 完整 | 完整 |
| K9 | 确定性预取覆盖 61%（42/69、30 中 21） | 缺失 | 完整 | 完整 |
| K10 | 增量协议省 11.6% / cap6000 省 17.6% 但有害 | 部分 | 部分 | 部分 |
| K11 | 反思 13 晚 12 次、周间隔只留 2/12 且丢唯一 abstraction | 缺失 | 完整 | 完整 |
| K12 | observe：chunk 省调用不省 token + direct/chunked 混淆 | 缺失 | 部分 | 完整 |
| **计数** | | **完整 2 / 部分 4 / 缺失 6 / 错误 0** | **完整 7 / 部分 5 / 缺失 0 / 错误 0** | **完整 10 / 部分 2 / 缺失 0 / 错误 0** |

说明：三份都缺 K10 的"cap6000 省 17.6% 但会丢 prompt 尾巴、不推荐"这一有害变体（KEYLIST 特意要求保留的反例），故均为"部分"；K10 的 11.6% 三份都对，且都正确标注为重放上界、需模型自记摘要。
X-A 的 K1 缺"种子 12.6%"与"本轮新增证据 32.6%"，因而丢掉了该条最关键的推论——"与本次判断无关的成本(86.7%)超过新增证据本身"。

## 2. X-A（3 条提案）

- **可检验主张/一致性**：3 条主张中的全部数字均可在材料中复算（366 mig_ 行、effective_count=0、model_call 空、77 拦/190 放行/−28.8%/−26.3%/3 条 0 注入、9/137/7.1%、44.2/42.5%、83.6% 1280/1531、11.6%）。没有混淆回放与实测：p2/p3 明确标 `supported_inference`、scope 写"无 LLM 重放""未做活体 A/B"。边界条件保留较好（终态库、12-10 后 injected 仍在更新、不能把 28.8% 当稳态收益）。
- **source_refs**：10 条全部真实且都指向直接证据（usage-signal-validity / postwiring / source-value-cohorts / 两个 replay-patched-triage / gate-token-saving / prompt-decomposition / prompt-protocol / 两个 cache 探针）。
- **反例/边界/未决**：保留（3 条被闸认知是真实产出、终态非逐日快照、缓存收益随前缀稳定性变化、"重复证据不可被前缀缓存覆盖"只是结构推断未逐调用实测）。
- **冗余**：几乎没有通用常识填充（"没有度量就没有优化"被写成可核的具体事实而非口号）。内部零重复。
- **增量**：仅 p1 的操作化检查句（"要采信调用成本需以 `DSH_LEARNING_METER=<jsonl>` 运行，要测收益需另接 markUsed"）略高于材料措辞；其余基本是材料复述。
- **主要问题**：覆盖面过窄（6 项缺失），notes 主动声明"LLM 分流与反思调度未单列"——诚实但把 K8/K11 整体丢掉；`related_proposals` 全为空，节点之间不可导航。`OUT-resource.md` 复述 process.md 的 152 step / in=247,681 / out=440,568 与 resources.md 的 18 次调用分档，**逐数字核对全部准确**（资源记录可信度最高）。
- 局部瑕疵：p2 称"近 14 天"，而 `triage-gate.txt` 的窗口是 12-10 起 **13 天**（材料自身 report 也写"近 14 天"，故不算独立错误，但属口径沿用未标注）。

## 3. X-B（11 条提案）

- **可检验主张/一致性**：数字几乎全部可复算（byKind 4.7/12.8/28.1/62/0、66.7% TP4/FN2/FP2/TN4、1008 token/seed、9.3K=2.48M/267、17/35、1472/1531 与 1280/1531、2622→2031/L1 946→451/7.88M→7.34M、2.47 轮/seed、1.75 工具/轮、instr 0.7%）。
- **主要长处**：p5 把补丁读到了代码级细节（`triageSeed()` 位于选种后首次调用前、`triaged_out` 落 trail 行、`DSH_LEARNING_TRIAGE_ENABLED=0`/`DSH_LEARNING_TRIAGE=0` 双开关、reflect 豁免、低产 kind 批内额度一并计入），是三份中唯一可直接照做的可执行认识；p4 反事实提醒"本轮新证据 807K 与 2.48M 是不同口径、不能相加"——材料正文未点明，这是真正的增量。
- **口径纪律问题**：`epistemic_status` 系统性偏高——回放/模拟结果（p5 闸门回放、p7 byKind、p8 周间隔反事实、p9 chunk 尺寸模拟）多标 `observed`，而 KEYLIST 对应项为 `supported_inference`；好在 scope/counterevidence 仍写明"收益为历史重放""token 为字符估算"，不至于误导。
- **边界/反例**：保留较好（n=12 非受控、9.3K 是重放估算、triaged_out 的 14 天语义待产品确认、历史产出率不代表未来）。
- **冗余**：轻度——11.6% 增量在 p4 与 p10 各说一次；"system 42.5% 被 cache 打两折"在 p3 与 p4 重复；p2/p3 之间测量口径与缓存有交叠。
- **局部错误**：p9 的 claim 讲 6000→12000 的模拟，但 `scope_boundary` 写成"chunk 尺寸 6000→20000"（20000 那一行在证据里存在，但不是该节点引用的口径）——同一节点内部口径不一致。另 p9 缺 K12(b) 的 direct/chunked 混淆、缺"L1 只占调用数 34%"与 digest≤9000+2336 system 的构成。
- K3/K5/K7 均只差一个子要素：缺 47K token/条、缺 `effective_count 恒 0`、缺"近 14 天丢 1 条新认知"。

## 4. X-C（12 条提案）

- **可检验主张/一致性**：覆盖最广且数字全部可复算（659 轮/2.48M 四分解含 32.6%、2.47 轮/1.75 工具、83.6% 与 4.9%（1598 vs 1531）、315+11 / 54% / 56% / 1.42M vs 1.46M、byKind 原始三元组 17/80、15/192、9/253、1/62、56、4、267→190/77、−28.8%/−26.3%、近 14 天 9/137/7.1% 丢 1 条、66.7%/1008/17-of-35、61%（42/69、30 中 21、0 条无 query 证据）、42/69 分母 37/30、round-2 19 条新认知中 3 条被注入、2622→2031/−22.5%/7.88M→7.34M/−7%/L2 1546/L1 946、direct 35/414=8% vs chunked 725/1130=64%、1-episode 1390 会话 51%、近 14 天 direct 22% vs chunked 63%）。没有发现编造数字。
- **主要长处（增量最高）**：p2 指出 backfill 的 1623 次 observe 调用不在稳态窗口内、该比例不可外推到全账；p9 指出 L1 调用数日志口径 760 与模型口径 946 的差异、比例应看趋势；p10 完整保留"direct 组多为 1 回合 thin 会话打包组"的混淆并给出近期 22% vs 63% 的收敛证据；p3 指出 note/open_sample 产出更易被注入、kind 与成本效率不可完全分离；p4 保留"空 objective 判定保守（6485 中 562 空，其中 2 次仍产出新认知）"与"triaged_out 占 14 天窗口"；p11/p12 把"sufficient 是模型自评"与"增量协议让模型自记摘要可能反而增加工具调用"列为未测边界。
- **边界/反例**：反例保留最全——K8 的"漏 2 个真产出"、K6 的"3 条真实产出"、K11 的"周间隔会丢掉唯一 abstraction"、K9 的"39% 外部引用不在 top-10 内"、K12 的"不能据此说 chunk 化更优"全部在位；p12 标 `hypothesis`、p5 标 `supported_inference`，是最小心的两个。
- **冗余**：轻度。11.6% 在 p1/p12 重复、"system 打折 vs 证据重发全额"在 p1/p7 重复、闸门语义在 p4/p5/p12 有交叠，但每个重复都服务于不同决策。
- **局部错误**：p11 的"10 次非 sufficient 的全量回顾成本未被独立测量"——材料只有 1 次 abstraction / 11 次 sufficient，此计数不成立；p12 把 `prefetch-coverage.txt` 的 `conclusions: 37` 读成"37 条有结论的 seed"，实为结论数而非种子数；p1/p4 对"重放"标 `observed`（KEYLIST 为 `supported_inference`），p2/p3/p9 同类轻微上浮。`epistemic_status` 纪律略好于 X-B、差于 X-A。
- **卫生问题**：`OUT-resource.md` 写出了绝对工作路径（含 harness 标签），泄露了运行来源，属产出纪律瑕疵；其资源数字（18 次调用、Flash 16/Pro 2、19,231/576/5,952、75 分钟）与 `resources.md` 逐项一致。

## 5. 定性比较

1. **覆盖与可核性：X-C > X-B ≫ X-A。** X-C 12 条覆盖 10 项完整、2 项部分且零缺失，是唯一把 K12（observe 两个口径）、K7（稳态 vs 积压）、K9（预取覆盖及其分母）、K11（反思节律）四块都拿全的；X-B 覆盖 7 完整 5 部分，无缺失但 K12 只做了一半；X-A 只 3 条、缺 6 项，是"精选三条"而非"认识全集"，且 notes 主动承认丢弃 K8/K11。
2. **增量质量：X-C ≈ X-B > X-A。** X-C 的增量集中在"口径防呆"（backfill 1623、L1 760/946、kind×注入混淆、62/69 分母 37/30、round-2 3 条被注入），这些都能回到产物复算；X-B 的增量是补丁级可执行细节与"807K 不能与 2.48M 相加"，价值高但覆盖面窄；X-A 基本是复述。
3. **数字可信度：三份都高，无编造。** 我逐条复算未发现与材料相反的数值；X-B/X-C 各有 1–2 处局部计数/口径瑕疵（X-B p9 scope 写 6000→20000；X-C p11 "10 次非 sufficient"、p12 "37 条 seed"），不影响其主张方向。
4. **认识论纪律：X-A > X-C > X-B。** X-A 对重放/实测区分最严（2/3 条标 `supported_inference` 并写明"未做活体 A/B"）；X-C 次之（最可疑的两条标 `supported_inference`/`hypothesis`，但仍有 3–4 条回放被标 `observed`）；X-B 最松（p5/p7/p8/p9 四条回放或模拟标 `observed`）。
5. **冗余：三份都低。** X-A 零冗余但代价是少 2/3 内容；X-B/X-C 有轻度重复（11.6%、system 打折、闸门语义），均不影响可用性。三份都没有把"prompt cache 能降本""回放≠因果""没有度量就没有优化"这三条 KEYLIST 点名的通用常识单独立项——这点做得都比 KEYLIST 的"冗余识别参考"更克制。
6. **总体**：若目标是沉淀可复用的项目认识库，**X-C 最优**（覆盖全 + 增量高 + 边界完整），**X-B 次之**（可执行性最强、口径纪律最需要修补），**X-A 最弱**（仅适合当"三条高置信摘要"，且必须与 notes 里声明的遗漏同时阅读）。

## 6. 不确定处与评审局限

- **盲性未完全保持**：三份 `OUT-resource.md` 都自述了策略标签（X-A"L0-session-observer"、X-C 写出含 harness 标签的绝对路径），足以让熟悉流程者猜到来源；本次评审未据此外推任何对应关系，但无法排除其对客观打分的影响。
- **X-A 的"缺失"是策略取舍还是能力上限**：notes 明确说明是主动取舍，故本评审按覆盖计分时仍照记缺失，但把它读作"策略选择"会显著改变结论。
- **判定粒度依赖 KEYLIST 的子要素切分**：K1/K3/K5/K7 的"完整/部分"分界（是否要求 seed 12.6%、47K/条、`effective_count`、丢 1 条）具有一定主观性；若改用"核心主张是否到位"的宽松口径，X-A 变为 3 完整/3 部分/6 缺失，X-B 变为 9 完整/3 部分，X-C 变为 11 完整/1 部分，排序不变。
- **未做**：不评 `OUT-resource.md` 的完整性与可信度之外的资源合规；未跑 `case/artifacts/experiments/*` 脚本复现（只核对了其落盘产物与 README/evidence-index 的对应关系）；未评估提案在真实记忆库中的可写入性（`kind` 取值是否被库接受未验证）。
- 三份共同缺口（材料本身造成，不计入提案扣分）：无 token 计量、`used_count` 停更、无活体 A/B，因此任何"省了 X 且不损失认识"的主张都只能停在代理层。
