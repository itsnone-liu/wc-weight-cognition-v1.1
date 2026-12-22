# DSH 长期学习的资源效率：钱花在哪条学习回路上了

工作目录：`/root/dsh-ws/weight-cognition-v1.1/runs/B2/ws`
快照：`snapshot/`（commit 7177596 + `WORKING_TREE.diff`，仅模型名 1214）
证据：`data/learning-frozen.db`（2026-12-22 20:37 CST 镜像）、`data/learning-frozen.log`、`data/cron-frozen.log`
所有实验只读冻结库；未修改生产目录、未改默认召回/nightly/系统 B，未删除任何记忆。

---

## 1. 问题与结论

**问题**：长期运行的 DSH 学习（采集 → 按会话观察 → 研究者循环 → 反思）每天在烧模型调用。哪些环节的"认识/成本"比最差？浪费是结构性的（无论模型多强都会发生）还是模型能力问题？能否不损失长期有价值的认识而显著降本？

**结论（都能用冻结数据复算）**

1. **成本不在观察，在研究者循环。** 38 次 nightly 运行（2026-12-03..12-21）共记录 1298 次模型调用：observe 611（47.1%）、research 591（45.5%）、分层召回计划 96（7.4%）。research 只贡献了夜间新增认知的 **19.5%**（42/215），单条落地成本 **14.07 次调用**；observe 3.53 次/条。按"调用数"计，research 的产出效率约是 observe 的 1/4。
2. **研究者循环里最贵的不是"研究"，而是"默认跑满的回路形状"。** 每个 seed 固定 2 轮探索 + 1 次强制结论；模型在非强制轮几乎从不提前收束（结论轮分布：第 0 轮 14 条、第 1 轮 115、第 2 轮 139）；每一轮都把此前全部工具结果**原样重发**进 prompt——仅按 trail 的 800 字符截断值算，39% 的证据字符是重复发送的（下限）；1151 次工具调用中 157 次 0 命中（13.6%），28 条同 seed 内完全相同参数的工具调用、108 条跨 seed 重复参数。
3. **seed 类型比模型更能预测产出。** 220 个 seed：`note`（Agent 工作中自己记下的线索）32 个→17 次 NEW_COGMENT（53%）；`open_sample` 67→16（24%）；`unexplained_failure` 86→11（13%）；`repeated_failure` 18→1（6%）；`topic` 14→0（0%，93 次工具调用全打水漂）。工具调用/胜：note 8.5、open 23.8、unexplained 51.6、repeated 111、topic ∞。
4. **降本不需要牺牲已证明的价值。** 历史回放：停用 30 天≥10 个已决 seed 且 0 胜的 kind（当前是 `topic`，及 `reflect` 这类低频项）省 **13.6%** 研究调用、损失 1 条（2.2%）；再加"首轮 0 个不同 episode 命中就强制结论"（14 个 seed 里 0 胜）省 10 次、0 损失；按 kind 的在线贝叶斯收益调度阈值 0.03 省 3.4% 且 0 损失。把阈值提到 0.08 可省 68% 调用但只留 51% 的胜——**这是清晰的价值/成本拐点，应作为产品决策而不是隐式默认**。
5. **浪费的深层原因：系统没有价值/成本反馈。** 冻结库里 `model_call` 表 **0 行**，生产没有 token 记账（快照里只有本次实验加的 `DSH_LEARNING_METER` 钩子）；`research_trail` 只记 `conclusion`，不记 token、时长、是否被下游用到。唯一的"采用"计数 `used_count` 最后一次更新是 **2026-12-10**，之后只有 `injected_count`（影子注入）。因此调度器只能用"调用次数"做预算，不能按"每 token 换来的长期价值"做预算。

**一句话**：研究者循环是一个"默认全额探索、无价值信号、证据二次方重发"的回路；它的降本杠杆在**seed 先验剪枝 + 早停 + 证据台账化**，不在换更便宜的模型，也不必动观察/召回/历史记忆。

---

## 2. 机制解释

把每晚的学习想成两种"学习动作"：

| 动作 | 输入 | 单位成本 | 产出物 | 反馈信号 |
|---|---|---|---|---|
| **观察式归纳**（observe） | 一次会话 digest（≤9000 字符） | 1 次 Flash 调用 | 直接候选认知，过证据闸门 | `inserted` / `reinforced` / 归档 |
| **假设式探索**（research） | seed + 工具循环（多轮，pro 模型） | 最多 3 次调用、平均 2.5 次，且每轮 prompt 随 transcript 增长 | 一条 NEW_COGMENT 或 NOTHING | 无（只有模型自报的 conclusion） |

假设式探索有两个结构性质：

- **O(k²) 的 prompt 重发**：`researchSeed` 每轮把 `transcript.join('\n\n')` 全量拼进 prompt（证据截断 6000 字符/次）。实测按 trail 的**下界**（note 被 clip 到 800）计算：证据字符 73.7 万，其中 29.0 万出现在后续轮次的 prompt 里，占 39%。按"被截断值还原到 3000"粗估为 260 万 / 103 万。每多探索一轮，不只多花一次调用，还让后面所有轮次更贵。
- **"默认跑满"**：循环固定 `rounds=2` + 强制结论。模型没有"我现在证据够了"的退出机制（14/268 次结论出现在第 0 轮）。所以成本是"每个 seed 至少 2 次调用"，与这个 seed 值不值得继续无关。这解释了为什么"加 seed 数"（最近 5 晚 12 个/晚，research 30–33 次/晚，已超过 observe 的 20 次/晚）几乎线性地加钱。

而**产出差异几乎完全由 seed 类型决定**（§3.3），这又来自一个更早的设计事实：seed 选择靠"显著性"（最近失败、open sample、note），没有"预期产出"的先验。`repeated_failure` 听起来最有认知价值，历史上 **0 胜 / 14 seed**（全量）/ 4 胜 / 25（近 30 天）；`note` 反过来 53%。原因是 note 是**工作过程中由 Agent 自己标记的"我卡住了/我想到了"**——注意力与材料匹配，已先被筛选过一次。这提示：跨领域类比——**"探索预算应投向已有注意力的信号（agent 自发的线索），而不是按显著性回扫历史失败"**；后者本质是低信噪比的重搜。

---

## 3. 证据

数据源与复算脚本：`output/scripts/analyze_frozen.py`、`simulate_policy.py`、`predict_early_stop.py`、`token_model.py`；产物 `output/artifacts/*.json`。

### 3.1 调用账（冻结 nightly 日志，38 次 2026-12-03 → 12-21）

| 阶段 | 调用 | 产出/结果 | 单位成本 |
|---|---:|---|---:|
| observe | 611 | 173 条插入（747 会话 / 177 units） | 3.53 次/条 |
| research | 591 | 42 条落地（43 个不同 cognition） | 14.07 次/条 |
| 分层召回计划 | 96 | 707 候选 / 322 有命中 | 4.6 个计划/晚（上限 4 个模型计划） |
| topics 阶段 | 18 个研究项 | 1 次 NEW_COGMENT | 日志未给调用数 |
| reflection | 12 次运行 | 见 12-18 起 `abstraction` 1 次 | 未计入 |

观察阶段的 `parseRejected` 为 166（可解析失败的响应），说明"调用"里还有一部分是被解析浪费的，但比 research 的"调度浪费"小一个量级。

### 3.2 产出账（research_trail，2026-12-03..21）

- 220 seed / 1151 次工具调用 / 45 次 `NEW_COGMENT` / 42 次实际入库（3 次 NEW 被证据闸门拦下）。
- 按 seed 类型：见 §1 第 3 条；近 30 天与全量结论一致（topic 0/25、note 17/32、repeated 4/25）。
- 0 命中调用 157/1151；同 seed 内完全重复 `(tool,args)` 20 组 / 28 条冗余（最多 6 次重复同一个 `ep.get` 或 `sess.digest`）；跨 seed 同参数 45 组 / 108 条冗余。
- 第一轮命中情况：第一轮**不同 episode 数 = 0** 的 12 个 seed，0 胜；=1 的 2 个 seed，0 胜；≥2 的 206 个 seed 贡献全部 45 胜。→ "第一轮没摸到新 episode 就停"是一个零损失早停信号（但样本小）。
- 研究产出的认知：43 条中 31 条 active（72%，与其它 70.7% 相当），但被注入过的只有 8 条（18.6%）vs 其它 34.1%；`used_count>0` 为 0。
  - 这里必须拒绝一个草率结论：**`used_count` 自 12-10 起停更**（max last_used_at = 2026-12-10 00:24，366 行），无法证明研究产出"没人用"。改用 `injected_count`（活信号）：12-10 之后的队列里，research 的 project 级 3/14（21.4%）vs 其它 136/457（29.8%）；machine 级 1/19（5.3%）vs 4/36（11.1%）。research 另有一个结构性劣势：在这份历史里它只产 machine/project 级，**从未产 user 级**，而 user 级是注入主力（252/318=79.2%）。所以"研究产出下游采用率低"部分来自作用域构成，而不是认知质量；这一点尚不能区分。

### 3.3 三个结构性浪费（都可复算）

1. **seed 先验错配**（§1.3）：`repeated_failure`/`topic` 合计 32 seed，76 次模型调用（13.6% of research），1 胜。
2. **默认跑满 + 无早停**：115/268 次结论发生在第 1 轮，其余都在强制轮；第一轮 0 证据的 14 个 seed 0 胜，却仍继续跑（省 10 次调用、0 损失）。
3. **证据二次方重发 + 工具不缓存**：见 §2；证据字符重复率 39%（下界），同 seed 冗余工具调用 28 条。

---

## 4. 方案与反事实效果

按"证据强度 × 实施成本"排序，全部是**调度层**改动，不动证据闸门、不动召回、不删历史。

| # | 改动 | 回放效果 | 依据/风险 |
|---|---|---|---|
| P1 | 按 kind 的历史产出剪枝（在线、带探索下限、样本不足不剪） | 阈值 0.03：−3.4% 调用，0 胜损失；阈值 0.04：−23.8%，−13% 胜；硬停 `topic`：−13.6%，−2.2% 胜 | trajectory 非平稳，必须用**在线**先验（只用更早结束的 seed）；阈值是价值判断 |
| P2 | 首轮 0 命中不同 episode → 强制结论，不再开第二轮 | −10 次调用，0 损失（n=14，样本小） | 需要一个小规模 A/B 才敢默认开启 |
| P3 | 证据台账化：同 seed 内工具结果去重 + 只保留最近/高价值片段，替代全量重发 | 39% 证据字符可省（下界） | 会改动研究提示的上下文；必须验证 NOTHING/NEW 分布不变 |
| P4 | 成本计量接入：`DSH_LEARNING_METER` 已在快照 `learner/llm.mjs`，只需生产设环境变量；每次调用落 `model_call`（purpose/model/tokens_in/out/ms） | 0 风险 | 没有它，任何"按 token 预算"都是猜 |
| P5 | research 每晚额度与 observe 对齐（历史上 12 seeds 让 research 30–33 次/晚 > observe 20 次） | 直接把 45.5% 的成本份额拉回 ~50/50 | 简单、可回滚 |

**已实现并有测试的原型**：`output/patches/research-yield-scheduler.patch`
- 在 `config.mjs` 增加默认关闭的三个开关（`DSH_LEARNING_RESEARCH_YIELD_MIN` 等），默认行为不变；
- 在 `learner/research.mjs` 增加 `seedYieldPriors()`（只统计**已决** trail 行，30 天窗口）与 `filterSeedsByYield()`，在 `runResearch` 入口剪枝并在 stats 里报 `seedsDropped`；永不剪空（全剪则保留原集合）；
- 测试 `tests/research-yield-scheduler.test.mjs` 通过（1/1）。在冻结库副本上用 **stub** 模型回放接入：`node output/work/replay_scheduler.mjs`（0 次外部模型调用），当前 seed 批次里没有低产出 kind，故 `seedsDropped=0`、种子 18 个、`calls=18`——证明接入不改变既有行为，开关打开才会生效。

**不做的事**：不删/退役历史认知（只追加关闭开关）；不改 `applyCandidate` 证据闸门；不动召回；不把 note 的额度改小（它是产出最高的通道）。

---

## 5. 成本对照（冻结期内）

无生产 token 账，只能给字符下界（详见 `token_model.py`）：

| 口径 | 观察（observe） | 研究（research） |
|---|---:|---:|
| 模型调用 | 611 | 591 |
| prompt 字符下界 | 6.03M | 4.19M（均 7.5K/次；只按 800 截断值，未含 seed 正文） |
| 产出（入库认知） | 173 | 42 |
| 调用/条 | 3.53 | 14.07 |
| 证据重发字符（下界） | — | 0.29M / 0.74M（39%） |

按 1 token≈1.5–2.5 字符折算，仅这两项 prompt 输入 ≥ 4–7M token / 18 天；另有每次调用 ≤700 token 的输出上限（1298 次 ≤0.9M）。**真正的账单目前拿不出来——`model_call` 为 0 行**，这是本项研究确认的最重要的度量缺口之一。

反事实回放（`policy-simulation.json`、`token-model.json`）：

| 策略 | 保留 seed | 保留调用 | 保留胜 | 省调用 | 丢胜 |
|---|---:|---:|---:|---:|---:|
| 基线（2026-12-03..21） | 220 | 558 | 45 | — | — |
| 在线收益调度 θ=0.03 | 212 | 539 | 45 | 19（3.4%） | 0 |
| θ=0.04 | 171 | 425 | 39 | 133（23.8%） | 6（13%） |
| θ=0.08 | 72 | 177 | 23 | 381（68%） | 22（49%） |
| 硬停 topic+repeated_failure | 188 | 482 | 44 | 76（13.6%） | 1（2.2%） |

（"调用"为 trail 可重建的每 seed 轮次数，合计 558，与日志 591 的差是 trail 未覆盖的少量调用；两种口径的比例一致。）

---

## 6. 局限

- **回放不是因果实验**：剪枝后剩下的 seed 集合变了，次日产出会变；历史"丢掉的 seed 0 胜"不能证明因果上就没有价值。必须灰度验证（开关已做成 env 默认关闭）。
- **`NEW_COGMENT` 是模型自报**，不是被验证的长期价值；唯一可用的下游信号 `injected_count` 也不等于"有用"（`used_count` 12-10 后停更）。"长期价值"在本研究中只能以"入库后被注入"作代理——可能高估研究产出也可能低估。
- **研究产出更偏抽象**：43 条中 36 条是 insight/lesson（84%）vs 其它 51%——单位价值可能更高；因此用"每调用产出数"排名会低估研究回路。真正的排序需要一致的采用度量。
- **非平稳**：12-10 外部记忆导入、12-13 单 unit 调用上限、12-18 note 额度自适应，前后分布不同；按 30 天窗口的统一先验也不稳，所以方案用在线先验 + 探索下限。
- **字符估算是下界**：trail 的 note 被截到 800 字符，真实 transcript 上限 6000；token 数未直接测（无生产计量）。
- 冻结切片只有 2 个 session 的原始 jsonl（12 个的元数据在 README 中列出），本报告未重放原始会话，只看已学习状态。
- 现有测试 318/322 通过，4 个失败为**预先存在**的 env 依赖（`recall-ab` 与 `repeated-failure-seeds` 需要 `DSH_LEARNING_DB`/默认库路径），与本次补丁无关。

---

## 7. 后续建议

1. **先补计量，再谈预算**：生产打开 `DSH_LEARNING_METER`（或给 `model_call` 写行），记录 purpose/model/tokens/ms；否则"按 token 降本"不可评估。
2. **默认把 research 的种子从固定 6/12 改为按 kind 的在线收益调度**（本补丁，env 先开启 shadow/monitor 一周）；阈值 0.03–0.04 之间做 A/B。
3. **把 note 作为一等探索来源**：实证上它是产出最高的种子。可以研究"在会话中由 Agent 主动记线索"的触发是否值得增加（但不要在夜间把 note 额度调大，那会挤掉其它）。
4. **证据台账化 + 工具缓存**（P3）：把每轮 prompt 的全量 transcript 换成"按 seed 去重、按轮摘要、保留命中 id 与关键行的 ledger"；用 shadow 方式对比 NOTHING/NEW 分布与字符数，再决定启用。
5. **建立"价值"度量**：对研究产出的 cognition 做影子召回 A/B（只读），并把 `used_count` 的写入路径修好；没有这条，任何"保留长期价值"的承诺都不可核验。
6. **不要动的**：证据闸门、历史记忆、observe 单位成本（3.53 次/条，已经是当前最有效的学习通道）。

---

## 8. 复现

```bash
cd /root/dsh-ws/weight-cognition-v1.1/runs/B2/ws
bash output/scripts/run-experiments.sh            # 4 个离线脚本，0 模型调用，输出 output/artifacts/
# 补丁与测试（在副本里，不碰 snapshot/）
cd output/work/snapshot && node --test tests/research-yield-scheduler.test.mjs
cd ../../.. && cp data/learning-frozen.db output/work/learning-replay.db && node output/work/replay_scheduler.mjs
# 快照原有测试
cd snapshot && node --test tests/*.test.mjs       # 318 pass / 4 pre-existing env failures
```

产物：`output/artifacts/{frozen-analysis,policy-simulation,early-stop-signal,token-model}.json`；
脚本：`output/scripts/*.py`、`output/scripts/run-experiments.sh`；
补丁：`output/patches/research-yield-scheduler.patch`（含测试副本）。
