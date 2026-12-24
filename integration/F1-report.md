# F1 · 认知-记忆融合最小改造 + 冒烟报告（2026-12-24）

对应方案 §5 `F1`。分支：`dsh-learning` 与 `dsh-feishu` 各一条 `feat/cognition-memory-f1`。

## 1. 改了什么（代码/提示）

### dsh-learning（`feat/cognition-memory-f1`，2 commits）

| 文件 | 行为变化 |
|---|---|
| `cli/propose.mjs`（新） | **已形成认识的直接提交入口**：`submit --kind --scope --confidence --content --evidence [--boundary --counterexample --origin]`；`--revises cog_x` 可只补证据（evidence 并集、revision+1）或修订（新内容走同一道 `applyCandidate` 闸门 → 旧节点 `lifecycle=superseded`、不立即退役；新节点 `supersedes` 回指旧 id）。跨机/跨项目修订拒绝。直接提交 `after=now`（本次工作不算自己的独立验证 → env_fact 先落 candidate）。 |
| `learner/curate.mjs` | `applyCandidate`：近重复/精确重复时把**新证据并进已有节点**（原来只 `confidence+0.05`，`evidence_refs` 永不增长）；新增可选 `ctx.after` 作为「后续独立验证」上界。 |
| `learner/prompts.mjs` | 取消 observer 的「每会话最多 3 条」与 `<=300 chars` 语义上限（episode 级与 session 级）；REFLECTOR 的 300 字符上限同改。只留「一条一格、一条具体主张」。 |
| `learner/parse.mjs` | `parseObserver` / `parseReflector` 默认 `maxContentChars` 400 → **800**（与 insight 的 `KIND_MAX_CHARS` 对齐，技术性上限不是配额）。 |
| `learner/observe-session.mjs` | `parseObserver(out, { maxContentChars: observeMaxChars })`；**chunked digest 的 L1 笔记缓存**（`digest_note_cache` 表，按 session+chunk hash）：被 unit cap 打断后下一轮命中缓存只补没做过的 chunk；成功写 watermark 后清缓存。**ALREADY KNOWN 并入按 evidence_refs 引用的同会话已提交认知**（与 FTS 结果去重）。 |
| `config.mjs` | `unitChunkChars` 默认 6000 → **11000**（C-B A2 实测的 cap/watermark 脱钩修复：两个大会话 7–8 次调用完成）；新增 `observeMaxChars`（默认 800，env `DSH_LEARNING_OBSERVE_MAX_CHARS`）。 |
| `learner/research.mjs` | 线索内容已被现有认知近重复覆盖（0.82）⇒ 标 `merged` 指向该节点、不占研究名额（`DSH_LEARNING_RESEARCH_SKIP_COVERED=0` 可关）。 |
| `store/db.mjs` | 新表 `digest_note_cache`；新函数 `getDigestNote/putDigestNote/clearDigestNotes`、`cognitionsReferencingSession`。 |
| tests | 新增 `propose.test.mjs`（9）、`digest-cache.test.mjs`（1）；`note-seed`、`parse-curate`、`session-unit` 各增 1–2 例。**全量 336/336 通过**。 |

### dsh-feishu（`feat/cognition-memory-f1`，1 commit）

| 文件 | 行为变化 |
|---|---|
| `plugins/cognition-note.js` | 新增工具 **`cognition_commit`**（与 `cognition_note` 线索分开）：参数 content/kind/applies_to/confidence/boundary/counterexample/origin/evidence/revises；**证据可由运行时绑定**（`exec.agent.session`：最近一条 user/message 的 seq + 当前 `tool/call` 的 seq；模型给的 evidence 原样传；没有可用引用就拒绝）；不暴露 machine/project。走 `cli/propose.mjs`。 |
| `plugins/a1-recall.js` | 注入的记忆行带稳定 id：`- [kind] cog_xxx content`（模型可引用它做 `revises`）。 |
| tests | 新增 `cognition-commit.test.mjs`（5）；`cognition-note.test.mjs` 注册清单更新。 |

## 2. 冒烟（隔离库 + 隔离 DSH_HOME，未碰生产库）

隔离根：`/root/dsh-ws/dsh-learning-f1/smoke/`（生产库的 `.backup` 副本 `learning-smoke.db`；
agent 工作区 `smoke/workspace/` 里放了一份**工作中学习原则**的 AGENTS.md，cognition_commit 工具已挂）。
模型：`deepseek-v4.1-flash-1214` @ token-plan（生产学习器同款）。

### 2.1 静态 / 单测路径（9 项契约，全部通过）

| 场景 | 结果 |
|---|---|
| 新增具体经验 | `inserted`，`cog_249166c6b572` active |
| 重复提交（不同证据） | `reinforced` 同一 id；`evidence_refs` 并集增加（5,6 → +20） |
| 对既有认知只补证据 | `reinforced`，revision 1→2→3，evidence 并集 |
| 修订有时效的事实 | 新 id `cog_a851456c22f5`（candidate）；旧 `cog_3af4bd8e4384` lifecycle=superseded、status 仍 active（不立即退役）；新记录 supersedes 回指 |
| 跨作用域不误合并 | 不同 machine 提交同内容 → 新 id，不是 reinforce 旧 |
| 假设不升级为事实 | hypothesis conf 0.4 / 0.9 都是 `candidate`（`hypothesis_never_auto`） |
| 来源可定位 | 非 `sessionId:seq` / `sessionId#tN` 形状 → 拒绝（`evidence 没有合法的引用`） |

### 2.2 真实工作路径（flash，隔离 home）

| 轮 | 任务 | 结果 |
|---|---|---|
| 冒烟 1 | 把 `config.txt` 的 `api_version` 从 v1.0 改到 v2.0，使 `check.py` 通过 | 59 s，4 步，11k in / 0.4k out；读→改→跑验证→答。**没有提交记忆**（简单任务，可接受）；工具表里有 `cognition_commit`；AGENTS.md 被注入 |
| 冒烟 2 | 排查 `python3 deploy_check.sh` 报错并修好（自然产生 env_fact / lesson） | 102 s，12 步，16k in / 5.4k out；模型自行判断并**调用 `cognition_commit`**：`inserted` `cog_84bcd272a235`（env_fact, candidate, conf 0.95），证据是运行时绑定的 `session:53, session:98`（`end` 自动） |
| 冒烟 2 后：observer（flash）跑同会话 | 第一次：observer 按 FTS 把已提交认识**又重提一遍**（账号新增 2 条近重复）；修 ALREADY KNOWN 后重跑：`NONE`，0 新记录 |

### 2.3 observer 容量修复验证（冒烟库副本，mock LLM）

- 数据：生产库副本里两个卡住的会话（`session-25533126` 52 集、`session-0717b300` 42 集）。
- chunk 6000 时（旧）：计划调用 18 / 14（chunk 14 / 11）→ 撞 `unitMaxCalls=8` 永不推进。
- chunk 11000 时（新）：8 / 7 次调用一次学完；实跑 mock 两会话分别 8 / 6 次调用 → `learned`。
- 缓存：unitMaxCalls=3 的小预算下，第 0 轮 cap，第 1 轮 cacheHits=3，第 3 轮完成（旧行为会无限重做）。
- observer 取消「3 条 / 300 字符」后：同一批真实会话输出 15 条候选（以前被截到 3 条）。

### 2.4 资源

| 项 | 数值 |
|---|---|
| 冒烟 1 | 4 步 / 11,000 in / 428 out / 59 s |
| 冒烟 2 | 12 步 / 16,110 in / 5,434 out / 102 s |
| 冒烟库上 observer（flash） | 17 会话 / 12 次调用 / 15 候选 / 2 cacheHits（含 2 个 chunked） |
| 生产库 | **未改**（只用 `.backup` 副本） |

## 3. 回退方式

- dsh-learning：分支未合并；生产 cron 仍指向 `/root/dsh-ws/dsh-learning`（main `7177596`）。
  合并后如需回退：`git revert` 两个 commit（无 schema 破坏，`digest_note_cache` 是新表，不影响旧代码）；
  `DSH_LEARNING_UNIT_CHUNK_CHARS=6000` 即可回到旧 chunk；`DSH_LEARNING_RESEARCH_SKIP_COVERED=0` 关闭线索去重。
- dsh-feishu：`cognition_commit` 是**新增工具**，卸掉 cognition-note 插件里这一项/回退插件commit 即可，
  原 `cognition_note` / 召回不受影响。
- 没有生产库迁移，没有删除，没有改 Alpha 配置。

## 4. 一处需如实说明的生产库副作用

全量单测时 `tests/recall-ab.test.mjs` 有一个**原有**用例：它用 `scripts/recall-ab.mjs` 在
`config.dbPath`（即生产 `/root/.dsh-learning/learning.db`）上跑四臂对照。旧代码本来就读取生产库
（只读语义）；新代码 `openStore` 跑到 `digest_note_cache` 的 `CREATE TABLE IF NOT EXISTS` ⇒
**生产库被建了一张空表**（0 行；cognition / episode / note / sessions_learned 计数不变）。
影响：无行为变化；回退到 main 代码时该表被忽略（不被读写）。
教训：以后在 F1 分支上跑单测要设 `DSH_LEARNING_DB` 指向副本。

## 5. 未解决 / 待办

- 生产 `model_call` 表仍 0 行 —— token 计量缺口未动（本轮不扩范围）。
- `cognition_commit` 的 evidence 绑定目前取「最近一条 user/message + 当前 tool/call」两个 seq；
  更细的事件定位（改哪个文件、哪次 tool/result）留给后续。
- 冒烟是 mock/小样本；**生产 Flash observer 在真实会话上的表现**留待 F2（试点）。
- dsh-feishu 主仓库有 4 个无关的本地未提交改动（/status 上下文用量），未包含在本分支。
