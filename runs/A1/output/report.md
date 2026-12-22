# DSH 长期学习的资源效率：预算投向了哪些种子

工作目录 `/root/dsh-ws/weight-cognition-v1.1/runs/A1/ws`。只读使用冻结快照/库/日志；未改生产库、默认召回、nightly、系统 B，未物理删除任何记忆。所有数字由 `python3 output/experiments/analyze_cost.py` 从冻结材料只读重算（产物在 `output/evidence/`）。

## 1. 问题与解释

现行 nightly 各阶段只记**调用数**，不记 token：
- 生产 `learning.db.model_call` 表 **0 行**；`learning.log` 只有 `observe.calls / research.calls` 等计数，无 token。快照 `learner/llm.mjs` 虽支持实验用 `DSH_LEARNING_METER`（未设就不写），但生产未启用 ⇒ **系统目前无法回答"每条长期认识花了多少 token"**。
- 从 38 个 nightly（12-03…12-21）还原 **1310 次模型调用**：observe 611（47%）、research 591（45%）、tier-plan 96（7%）、reflect 12（1%）。最近 10 晚 473 次：observe 176（37%）、**research 247（52%）**、plan 40、reflect 10。研究循环已是最大单项，且每个种子还要带多轮工具调用（`research_trail` 历史共 1151 次工具调用，最后一晚单晚 60 次）。

研究问题：**研究循环的预算是否投在有产出的种子类型上？能否依据已有记录"少研究什么"而不损失新认识？**

解释：`learner/research.mjs selectSeeds` 按"显著度/固定配额"机械选种（失败类、开放成功抽样、线索、主题），不按历史产出回收预算；不同种子来源的产出率相差近一个数量级，成本就这样漏掉了。

## 2. 证据

**2.1 研究种子按类型的产出**（`research_trail` 聚合；一个"种子运行"= 同一种子一次连续研究，以 round 0 开始、以带 conclusion 的行结束；跨天重研究会另计。254 个种子运行 + 12 次反思；research 调用按 `max(round)+1` 还原）

| 种子类型 | 运行 | LLM 调用 | 新认识 | 产出率 | 每次新认识调用 | 输入 token 下界* |
|---|---:|---:|---:|---:|---:|---:|
| note（工作中记下的线索） | 32 | 80 | 17 | **53.1%** | **4.7** | 111k |
| open_sample（成功工作抽样） | 77 | 189 | 18 | 23.4% | 10.5 | 238k |
| repeated_failure | 25 | 62 | 4 | 16.0% | 15.5 | 74k |
| unexplained_failure | 93 | 253 | 11 | 11.8% | **23.0** | 338k |
| topic（跨项目主题） | 25 | 56 | 0 | **0%** | — | 65k |
| cross_project | 2 | 4 | 0 | 0% | — | 4k |
| **小计（研究种子）** | **254** | **644** | **50** | **19.7%** | **12.9** | **830k** |
| reflect（周反思，单列） | 12 | 12 | 1（abstraction） | 8.3% | 12.0 | 9k |

\* token 是**下界**：按 `research_trail` 中截断到 800 字符的工具结果估算 prompt 字符/3；真实 prompt 更大，且输出未计。**没有真实 token 计量是本报告最大的度量限制**（见 §5）。

- 50 条研究新认识对应 42 个不同 cognition id：**30 个已 active**（lesson 17、insight 10、procedure 3），12 个 candidate（lesson 7、methodology 3、insight 1、env_fact 1）——说明研究命中不是凑数（多个结论被同一认知去重吸收）。
- 最贵的 `unexplained_failure`（23.0 次调用/新认识）与最便宜的 `note`（4.7 次）差 **4.9 倍**；`topic` 25 次运行 0 产出。
- 最后一条 nightly 的 `notes.counts.pending = 75`：**产出率最高的线索在排队**，而 `researchNoteSeeds` 上限只有 6 条/晚。
- 口径差异：nightly 日志的 research 调用是 591 次，`research_trail` 还原为 656 次（含 12 次 reflect 和手工/backfill 的 research 运行）；下文的比例同时给出两种分母。

**2.2 两个看似显然的省法被数据否掉**

- **把研究压成"一轮工具+结论"（3 次→2 次调用）**：50 条新认识里 **26 条（52%）是在第二轮工具之后才定论**，且这 26 条在第一轮都有命中（不是空转）。硬砍会省 138/644 调用（21.4%），但会丢掉这 26 条新认识（50→24），**每次新认识调用从 12.9 升到 21.1**，是净恶化的取舍。
- **按历史产出率自动停投**：6 次白热 / <6% 阈值的滚动门控只停 `topic`（19 次运行、42 次调用），省 **research 调用的 6.5% / 全部调用的 3.2%**，**丢失 0/50 条新认识**。放宽到 10 次白热 / <10% 则省 15.2% research 调用（98 次），但停掉 24 次 `unexplained_failure`、**丢 4/50（8%）** ⇒ 门控只适合清零产出类型，不能拿来裁有产出的失败种子。

**2.3 另一侧：observe 与容量的漏斗**

- 最近 10 晚 observe 176 次调用 → 83 条候选（约 2.1 次/候选）；历史上 session 级观察有候选 120 次、NONE 199 次。
- 认知库 1241 条（induction 950 / external 291）：active 709、candidate 498、retired 34；`capacity` 冷却 150。保存信号里 `below_threshold` 97、`env_fact_unverified` 84、`procedure_needs_corroboration` 47 停在 candidate 未转正。
- active 行中有 18 对 Jaccard>0.7 的近重复（多数来自 12-12 导入的 external 记忆），导入路径绕过了 `applyCandidate` 的 0.82 去重阈值——这是可见的第二个小成本（占位与候选容量）。

## 3. 方案

**原型 A（本次只读验证；建议实施的最小改动）**：research 选种时的"零产出门控"。
1. 每夜从 `research_trail` 统计各 `seed_kind` 的滚动产出（近 N 次种子运行的 NEW_COGMENT/REFINE/METHODOLOGY 比例，reflect 单算）与调用数；
2. 仅当某类型累计 ≥6 次运行且产出率为 0 时**停止为该类型选种**；`note / open_sample / repeated_failure / unexplained_failure` 等任何有产出的类型继续；
3. 回溯节省：`topic` 19 次运行 / 42 次调用 = **research 调用 6.5%、总调用 3.2%**，新认识 0 损失（若白热阈值 3 次，则 22 次运行 / 49 次调用 = research 7.6%、总 3.7%，仍 0 损失）；
4. 同时启用 `DSH_LEARNING_METER`（生产未启用）或把 usage 写入已有但为空的 `model_call` 表，让每晚有真实 prompt/completion token 与失败重试数，才可能持续比较"成本/认识"。
不改召回、不删记忆、不改摘要语义，**未修改生产代码**。

**原型 B（提议，仅数据支持的设计，未实现）**：在 `researchSeedsPerRun` 总预算不变的前提下，按边际产出重排种子额度——优先消费 pending 线索（53% 产出率、4.7 次/新认识），减少 `topic` 与低成本效益的 `unexplained_failure` 配额。依据是 §2.1 的 4.7 vs 23.0；限制是未做前瞻实验，且失败种子"避免重复错误"的长期价值不在"新认识条数"里体现 ⇒ **不能据此断言应砍失败种子**，只能先停零产出类、观察 2–4 周。

## 4. 成本对照

| 口径 | 现行（38 晚实测） | 原型 A（回溯，只停 topic） | 变化 |
|---|---:|---:|---:|
| nightly 总 LLM 调用 | 1310 | 1268 | -3.2% |
| nightly research 调用 | 591 | ~553（按同口径推算） | -6.5% |
| research 种子新认识 | 50 | 50 | 0 损失 |
| research 每次新认识调用 | 12.9 | 12.0（644→602） | -6.5% |
| 停投的种子运行 | 0 | 19（全部 topic） | — |
| observe 调用（最近 10 晚） | 176 | 176 | 未动 |
| reflect 调用 | 12 | 12（单列、不动；仅 1/12 有产出） | — |

未实测：真实 token/费用（生产无计量，仅字符下界）、前瞻效果、observe 内 L1 摘要对长会话的边际成本。

## 5. 局限

1. 门控阈值（6 次/0%）是看完历史后定的，存在**选择偏差**；必须前瞻验证。
2. 样本小：38 晚、254 个研究种子运行、50 条新认识；`topic`(25)、`cross_project`(2) 的 0 产出可能是样本不足。
3. token 为字符下界，未区分 pro/flash 单价；真实节省可能高于或低于调用数比例。
4. "新认识"按 `research_trail.conclusion` 计数，未做盲评质量；active ≠ 正确。research 只贡献 1241 条库存中的 50 条（induction 950 条），**只优化 research 的天花板有限（45–52% 调用）**，但它是唯一可安全停掉一部分的大项。
5. 未验证"失败驱动种子长期价值高于条数"的反例，因此方案只停零产出类，不按产出率砍失败类。
6. 未重跑 nightly，未用模型端点做实验，全部来自冻结快照与只读库。

## 6. 后续建议

1. 上原型 A 保守版：只停 `topic`（以及已 0 产出的 `cross_project`），跑 2–4 周前瞻；保留 `note / open_sample / unexplained_failure / repeated_failure`。
2. 启用 token 计量（`DSH_LEARNING_METER` 或把 `complete()` 的 usage 写 `model_call` 表）；没有它，"省 50% token"无法被证实。
3. 让线索积压与预算对齐：pending 75 条、最高产出类型，却受"积压 1/4、上限 6"限制；按边际产出重排种子额度是下一步最有潜力再省两位数百分比的方向（需前瞻 A/B）。
4. 给导入的 external 记忆做近重复去重（18 对 active >0.7），减少候选占位。
5. 不采用"砍研究轮次"或"按产出率砍失败种子"——两者都被数据否掉。
