# DSH 长期学习的资源效率：研究报告

工作目录：`/root/dsh-ws/weight-cognition-v1.1/runs/A2/ws`（只读材料：`snapshot/`、`data/`；交付：`output/`）

## 1. 问题与解释

**问题**：在不损失有长期价值的认识与工作经验的前提下，如何显著降低 DSH 长期学习（nightly）的资源消耗？

**先看真实消耗在哪**（冻结库 `data/learning-frozen.db` + `data/learning-frozen.log`，34 个有 observe/research 记录的 nightly，2026-12-03~12-21）：

| 环节 | 近 30 天调用（日志口径） | 产出 |
|---|---:|---|
| session observer（observe） | 566 次 | 155 条候选认知 |
| researcher（research） | 537 次 | 49 条 NEW_COGMENT |
| 反思（reflection） | 12 次 | 1 条（abstraction），11 次 sufficient |
| tier plan（影子召回） | 96 次 | 影子阶段，无产出信号 |
| **合计** | **约 1211 次** | |

- observer 与 research 各占约 47%，是最主要的成本；plan/reflection 很便宜。
- **生产库没有 token 计量**（`model_call` 表为空，日志只记 `calls` 次数），所以「成本」先以调用次数、输入字符和一次小规模实测的 token 数为代理。本文用同一 `planSessionUnit()` 的确定性重建来估计输入量（`cost-model.mjs` 含 L1 深度归约的调用；`units.mjs` 的同口径不含深度，故两处总调用为 1668 与 1538，百分比结论一致），估计方法见 §3。

**解释（三个判断，均有实测）**：

1. **最大成本不在"存了多少"，而在 chunk 路径**。用生产 DB 重建全部 302 个 observer unit（1546 个 session）：105 个走 direct（1 次调用），197 个走 chunked（L1 逐块压缩 + 1 次 L2）。chunked 单元占 65% 的 unit、73% 的 session，却吃掉约 **93% 的 observer 调用**（`units.json`）。
2. **chunk 阈值（6000 字符）相对 prompt 上限（14000 字符）过于保守**。全部 197 个 chunked 单元中，有 69 个（按渲染字符 ≤13000 计）本可以一次读完（成本模型 `cost-model.mjs` 中 direct 单元 105→150 的变化与此一致）；按调用重建，把 `unitChunkChars` 提到 11000 后，direct 单元从 105 增至 150，总调用从 1668 降至 984（**-41%**），输入字符从 960 万降至 846 万（**-12%**）。**调用数降幅远大于 token 降幅**：大块让每次请求更长，但省掉了大量 L1 调用和它们的固定 system prompt。
3. **真正会"损失"学习的不只是浪费，还有卡死**。`unitMaxCalls=8` 下，chunk 6000 时有 36 个 chunked 单元的计划调用数 >8；生产日志里 `session-0717b300`（42 集）在 12-17 撞满 `unit_call_budget=8`，`session-25533126`（52 集）在 12-18~12-21 连续四晚各撞满 8 次，共 **5 个 unit cap × 8 = 40 次调用**没有任何 watermark 推进（这 4 晚还伴随夜间 `call_budget` 提前耗尽，说明这些空转把整晚预算也吃掉了）。两条会话都是「已学过后又增长」的增量 pending（分别有 36/47 集未观察）。chunk 提到 11000 后两者计划调用分别为 8 和 7，实验里 14 次调用一次学完（6 条候选，无 unit cap）。

## 2. 方案（最小改动原型）

原型：`output/prototype/dsh-learning/`，相对冻结快照只改一行默认值（patch：`output/prototype-changes.patch`）：

```diff
-  unitChunkChars: int('DSH_LEARNING_UNIT_CHUNK_CHARS', 6000),
+  unitChunkChars: int('DSH_LEARNING_UNIT_CHUNK_CHARS', 11000),
```

- **不改**默认召回、nightly 调度、系统 B；不写生产库；不改数据；不物理删除任何记忆。所有实验跑在 `output/experiment/` 下的临时库副本上。
- 11000 而不是 14000：保留 header、ALREADY KNOWN、输出指令的空间；实测无 `digest_truncated` 事件。
- 同时验证了 `unitMaxCalls` 8→16 也可通过全部 322 个测试，但本报告的首选方案不含它（提高 cap 本身可能放大单晚失控；chunk 调大已让卡死的两个会话 7–8 次内完成）。作为备选在 §5 说明。

## 3. 验证与结果

### 3.1 确定性重建（不调用模型）

脚本 `output/scripts/analyze.mjs`、`units.mjs`、`cost-model.mjs`、`research-replay.mjs`；结果 `output/evidence/*.json`。

| 指标（302 个 unit 全量重建） | chunk=6000（现状） | chunk=11000（原型） | 变化 |
|---|---:|---:|---:|
| observer 调用估计 | 1668 | 984 | -41.0% |
| 输入字符估计 | 9,598,124 | 8,462,079 | -11.8% |
| 估算 prompt tokens（2.6 chars/token） | 3,691,586 | 3,254,646 | -11.8% |
| direct 单元数（1 次调用） | 105 | 150 | +43% |
| 计划调用数 >8 的 chunked 单元 | 36 | 16 | -20 个 |

### 3.2 真实模型的小规模配对实验（temp DB 副本，同一模型 flash-1214）

脚本 `output/scripts/experiment-observer.mjs`。对象：切片 A 的两个 session `session-189048b9`（6 集，9.3k 字符）与 `session-655caab1`（10 集，13.8k 字符）。每次实验前只在这两个临时库里重置这两个 session 的 learned 状态，让 observer 重新学同一批经历。

| 臂 | 调用 | prompt tokens | completion tokens | 总 tokens | 模式 | 新增认知 | 与生产已有认知近似重复(>0.45) |
|---|---:|---:|---:|---:|---|---:|---:|
| chunk=6000（现状） | 7 | 13,721 | 2,851 | 16,572 | 两个都 chunked | 6 | 1 |
| chunk=11000（原型） | 4 | 12,296 | 1,803 | 14,099 | `189048b9` direct，另一个 chunked | 5 | 0 |
| chunk=12000（对照） | 4 | 12,320 | 1,567 | 13,887 | 同上 | 6 | 0 |

- **调用 -43%**，总 tokens **-15%**（与重建的 -12% 同向），无 `digest_truncated`、无错误；两臂学到的主题一致（股票仓库/行情网关、memory-org 流程与用户约束），11000 臂没有产出一条与生产库既有认知近似重复的条目（6000 臂有 1 条）。
- 样本仅 2 个 session、单模型单端点，质量只能做"没有明显变差"的结论，不能证明等价；但方向与全量重建一致。

### 3.3 卡死会话的修复验证

脚本 `output/scripts/experiment-oversized.mjs`：对 `session-0717b300`（42 集 / 58.4k 字符）和 `session-25533126`（52 集 / 71.9k 字符），chunk=12000、`unitMaxCalls=8`：
**14 次调用**（原计划 7+8 次，≤8/unit）学完两个会话，写回 watermark，产出 6 条候选，`unitCapped=0`。对比生产：这两个会话各卡了 4–5 晚、每次 8 次调用、零进展。

### 3.4 测试

- 冻结快照测试 322 个、在临时库副本上 **322/322 通过**（必须把 `DSH_LEARNING_DB` 指向副本；4 个测试/脚本在未设置时回退到默认路径 `/root/.dsh-learning/learning.db`，本环境打不开，会报 `unable to open database file`——这是测试的环境依赖，不是回归）。
- 原型（chunk=11000）同样 **322/322 通过**；原型+`unitMaxCalls=16` 也 322/322。

## 4. 成本对照（研究循环）

`output/evidence/research-replay.json`（220 个 seed，557 次调用，42 条 NEW）：

| seed 类型 | seed 数 | 调用 | NEW | 调用/NEW | 结论 |
|---|---:|---:|---:|---:|---|
| note（认知线索） | 32 | 80 | 17 | **4.7** | 最高产，已按积压自适应到 6 条/晚 |
| open_sample（成功样本） | 67 | 165 | 15 | 11.0 | 第二 |
| unexplained_failure | 86 | 230 | 9 | 25.6 | 低 |
| repeated_failure | 18 | 44 | 1 | 44.0 | 最低 |
| topic | 14 | 33 | 0 | — | 14 个 seed 全部 NOTHING |
| cross_project | 2 | 4 | 0 | — | 样本太少 |
| reflect | 1 | 1 | 0 | — | — |

- **78.5% 的 research 调用（437/557）花在最终输出 NOTHING 的 seed 上**，且 `topic` 连续 14 个 seed 全部 NOTHING（33 次调用），`cross_project` 2/2 NOTHING。
- 另一个常被提的省法"砍掉 `researchRounds`（把每 seed 最多 3 次调用降到 2 次）"实测**不划算**：42 条 NEW 中有 23 条（55%）在 2 次调用内已达到（round=1 结束），但 19 条是在第 3 次调用（round=2）才拿到的。砍到 1 轮最多省约 120 次调用（-21.5%），可能丢掉最多 45% 的新认知——不满足"不损失长期价值"。
- 更稳的做法是**按 seed 类型的产出率重配额度**，并把零产出的 topic 研究暂停/降权（可用 cookie/证据门控：只有 topic 出现新 claim 才研究）。`note` 已经是 6 条/晚上限，backlog 79 条，不必再扩。

## 5. 局限

1. 只有一次小样本实测（2 个 session），模型是单一 flash 端点；"质量没变差"是保守结论，不是等价性证明。
2. 没有生产 token 账本，调用次数来自重建和日志；token 数是按实测 chars/token 估算，非计费数据。
3. "长期价值"不可直接观测：库里 `effective_count=0`，`injected_count>0` 的仅 417 条；本报告以"候选认知数量 + 人工看内容主题"作代理指标，无法断言 recall 命中率或采用率。
4. 更大 chunk 可能让模型丢掉细节（无截断事件，但长上下文中的注意力损失未测）；11000 是留了余量的选择，12000 的实测略好但更贴近 14k 上限。
5. 60% 以上的 chunked unit 是 1–2 集的 tiny_group（10 个短 session 拼一组）；本次改动对它们同样生效，但没有按组单独验证。
6. 未动 `unitMaxCalls=8` 的语义（测试要求"超限的 unit 留到下一晚"）；chunk 调大只是降低超限概率，极端会话仍可能超限，需保留后续处理。

## 6. 后续建议

1. **先上线 `unitChunkChars=11000`**（一行配置，已过全部测试，调用 -41% / tokens -12%，并意外修掉两个长期卡死会话的 40 次空转、恢复其增量学习）。
2. 给 observer 加**调用前预算检查**：计划调用数 > 剩余 unit 配额时不启动该 unit，而是记 `unit_deferred`（原型尝试时与两个现有测试的预期冲突，需先改测试或改成"只允许已开始的 unit 用满 cap"；不要静默吞掉）。同时监控 `unit_call_budget` 事件，避免再次出现"每晚 8 次零进展"。
3. **暂停/降权 topic 研究**（14 seed / 33 调用 / 0 产出），并考虑将 `repeated_failure` 的份额让给 `open_sample`；保留 `note` 最高优先级。改动前建议做一周 A/B 只比较 seed 类型配比。
4. **为 learning 增加持久 token 计量**（`complete()` 里已有 usage，但没落库；`model_call` 表是空的），否则所有"省了多少"只能估算。
5. 增加**插入前去重**：最近 289 条 induction 的 `cog_` 记录中 29 条（10%）与更早一条 bigram 相似度 >0.5；若含导入行则 20%。合并重复不会直接省 LLM 调用，但能减少 `ALREADY KNOWN` 提示长度和库噪音。
6. 做一次更大规模的配对 A/B（≥20 个 session，含 tiny_group 与超大会话）验证 11000 的质量；重点看 `learn_state`、候选种类分布与被 recall 选中的条数。
