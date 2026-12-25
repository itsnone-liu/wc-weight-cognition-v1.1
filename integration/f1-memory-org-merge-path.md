# F1 与 experiments/memory-org 分支的最小融合路径（2026-12-24）

目标（用户 2026-12-24）：**工作中产生的认识增量进入统一的认知与经历双网络，而不是两套并行体系。**
最终一条链：工作 Agent → cognition_commit / note → 一个库（cognition 双网络）→ recall / observer 补充。

## 0. 两个分支现在的状态（实测）

| | `feat/cognition-memory-f1`（F1） | `experiments/memory-org`（memory-org） |
|---|---|---|
| 基点 | main `7177596` | main `7177596` |
| 规模 | 17 文件 +750 行（propose CLI、observer 容量、digest 缓存、research 去重、llm IPv4、nightly deep 开关） | 88 文件 +29,471 行（memory-org/ kernel/evolution/retention、cli/memory-org*.mjs、experiments/memory-org/*、tests） |
| 与 main 的文件重叠 | `.gitignore`、`store/db.mjs` | 同左 |
| 两分支互相冲突 | `merge-tree` 显示 **0 冲突**（重叠只在 .gitignore 和 db.mjs 的 RELATIONS 词表附近 —— F1 没动那里） | |
| 生产谁在用 | F2 试点（mingt）| 只有汤圆影子库 `/root/memory-org/exp/p5-shadow/shadow.db`（1324 节点/137 边）；**生产库没有 kernel 表**（12-24 检查：无 evidence/support/operation/revision_log 等） |

## 1. memory-org 里「统一双网络」已具备的东西

- `memory-org/model/kernel.mjs`：`ensureKernel(db)` 幂等扩列 + 建表（evidence / support / revision_log / artifact / operation / node_lineage / entity_attr / model_call；cognition 扩 epistemic / entity_key / entity_type / w_origin / boundary / provenance / valid_from/valid_to）——**就是「认知+经历双网络」在同一个 cognition/cognition_rel 上的结构**。
- `memory-org/evolution/ops.mjs`：CREATE / LINK / REINFORCE / REVISE / MERGE / SPLIT / REWIRE 提议+事务+回滚（propose/apply/rollback/run）。
- `memory-org/retention/identity.mjs`：实体身份解析（resolveEntity）、作用域过滤（visibleForEpisode）、p5_state 队列。
- `memory-org/retention/supersede.mjs` / `model/evidence.mjs`：supersedes 跟随、证据定位。
- `store/db.mjs` 的 RELATIONS 19 种词表（与 F1 无冲突）。
- `cli/memory-org.mjs` / `cli/memory-org-ops.mjs`：stats/init/backfill-evidence/relations/evidence/revisions + propose/apply/rollback CLI。

## 2. 最小融合 = 三步（不做重写）

**A. 合代码（机械）**：把 `feat/cognition-memory-f1` 与 `experiments/memory-org` 合到一条 `feat/cognition-memory-merge`。
`merge-tree` 已实测 0 冲突；需注意：两分支都动了 `store/db.mjs` 但不同段落（F1：digest_note_cache + cognitionsReferencingSession；memory-org：RELATIONS 词表 +13 行），手动跑一次 `node --test tests/*.test.mjs` 即可（两边各自的测试都在 tests/，互不重名）。
合完 **不改变任何运行配置** —— memory-org 的 kernel 只是"可用"，不会被 F1 路径自动调用。

**B. 让工作提交走同一条写路径（语义对齐，不新建系统）**
- `cli/propose.mjs submit` 现在写 `cognition`（F1 路径：applyCandidate 闸门、evidence_refs、supersedes、lifecycle）。
  memory-org 模式的"双网络"要求同一行有 `epistemic`（hypothesis/supported/…）与 `entity_key`/`w_origin`。
  **最小改法**：`propose.mjs` 在 `applyCandidate` 成功 `insertCognition` 后，如果库已 `ensureKernel`（跑一次幂等），
  补一次 `UPDATE cognition SET epistemic=?, w_origin=?, observed_at=?, valid_from=?` —— 具体映射：
  - `kind=hypothesis` → `epistemic='hypothesis'`；有验证证据的 env_fact/procedure → `'supported'`（按 applyCandidate 的 verified 结果）；其余 `'unknown'`（与 memory-org ops 的 CREATE 默认 `'hypothesis'` 不同：F1 闸门已经做过状态判定，**不把 active 降成 hypothesis**——以免推翻现有 714 条 active 的状态语义）。
  - `w_origin`：propose 的 `origin` → memory-org 的 w_origin（induction→experience，analogy→inference，external→model_prior）。
- 修订：F1 的 `--revises` 已做「旧 lifecycle=superseded + 新 supersedes 回指」；memory-org 侧相当于 `REVISE + supersede`。
  **融合后统一走 F1 语义（lifecycle/supersedes），memory-org 的 ops 只用于需要版本快照/回滚的路径**（不被 propose 默认调用）。
- `cognition_commit` 插件**不用改**：它只负责把「已形成认识 + 运行时绑定证据」交给 propose CLI；融合在 CLI/库层。

**C. 把经历侧（双网络经验关联）接上同一库**
- `memory-org/retention/` 的夜间组织（p5_shadow 等价物）在**同一个 learning.db** 上跑即可（`ensureKernel` + `resolveEntity` + `visibleForEpisode` 都只依赖同一 db）。
  最小步：nightly 之后（或同一次 nightly 末）加一个可选阶段 `memoryOrgSweep(db, config)`，把「本晚新写入的 cognition」当 experience 节点做一次 link/entity 解析（生成 `located_in/belongs_to` 等边）——即 memory-org 的 "组织" 部分。
- 实体身份、supersedes 跟随用已有 `identity.mjs`/`supersede.mjs`，不新建表（kernel 表已是同一份 DDL）。

## 3. 明确不做 / 边界

- 不把 memory-org 的「影子库 + gemini-4-neon 组织器」并入 nightly 模型调用（成本 + 模型选择另议）。
- 不把 F1 的 `applyCandidate` 闸门替换成 memory-org ops 的 proposal 流程（F1 闸门有现有 714 条 active 的状态语义与测试）。
- 不迁移旧库/旧快照；不改 T5 shadow；不改 recall 引擎。
- memory-org 的 kernel 扩列对现有代码是**向后兼容**（默认值 w_origin='legacy'、epistemic='unknown'），旧代码读不到这些列也不受影响。

## 4. 顺序建议

1. 先等 F2 试点（mingt，1–2 周）结果 → 决定 F1 是否合并 main。
2. 合并 F1 到 main 后，再把 memory-org 合进 main（或先 `feat/cognition-memory-merge` 试合跑全量测试）。
3. 融合代码第一版只做 B 的 epistemic/w_origin 补齐 + C 的夜间组织可选阶段；不做 A/B 之外的改名。


## 5. 合并已执行（2026-12-25）

- dsh-learning 分支 `feat/cognition-memory-f1`：`bdeb697` merge experiments/memory-org（.gitignore 冲突一条，已解；411/411 测试通过）
- `79520b6` 融合 B 步：`cli/propose.mjs` 写入后 `kernelStamp` → `ensureKernel`（幂等扩列）+ 按 kind/status/origin 写
  `epistemic`（hypothesis→hypothesis；active→supported；其余 unknown）与 `w_origin`（induction→experience / analogy→inference / external→model_prior）；
  +1 测试（412/412 通过）。
- 已重新部署到处暑/芒果试点目录（`.../f1/` 含 `memory-org/`）；**未改**任何 profile/nightly 配置（行为不变）。
- 观察：处暑试点库已有 kernel 表列（来自 12-21 实验残留：epistemic/entity_key/entity_type 有，w_origin/boundary/provenance 无），
  首次 propose 写入时 `ensureKernel` 会补齐；老行保持 epistemic='unknown'、w_origin 默认 'legacy'。
- 未做（需另议）：夜间「经历组织」阶段（C 步，memoryOrgSweep）尚未接入 nightly；memory-org 的 ops CLI 仍只在手工/实验路径。


## 6. C 步已接入（2026-12-25）：夜间「经历组织」进 nightly

- 新模块 `learner/memory-org-night.mjs` → `runMemoryOrgNight(db, config)`：
  - 取最近有内容的新经历（`outcome<>'unknown'`），`p5_state`（memory-org identity.mjs）去重：new/pending/failed/changed 才处理，done+同 hash 跳过；
  - 组织模型（复用 research 档模型，输出预算 ≥1600）→ JSON 提案 → `memory-org/evolution/ops.mjs` `run()`（operation 行 + 事务 + undo）：
    create（含 entity+entity_key → `resolveEntity` 复用稳定实体）/ link / revise / merge / supersedes（+ supersede follow-up）；
  - 每 run 上界 `memoryOrgPerRun`（默认 6 经历）/ `memoryOrgMaxCalls`（默认 8 调用）；失败下一晚重试。
- nightly 在 `observe` 之后插入该阶段（**独立于 deep 开关**；试点期 deep=0 也组织；summary 加 `memoryOrg` 字段）。
- config：`DSH_LEARNING_MEMORY_ORG`（默认 1）/`_PER_RUN`/`_CALLS`/`_TIER`（默认 research）。
- tests `memory-org-night.test.mjs` 6 例；全量 **418/418** 通过（`5e0f0c1`）。
- 已部署处暑/芒果试点目录；处暑手动跑 1 次 `memoryOrg`（1 episode → done，proposals 0）。
- 待观察：真实 nightly 里 `memoryOrg` 的实际产出与成本（每经历 1 次 pro 档调用）。
