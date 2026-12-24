# F0 · 认知-记忆融合：baseline 盘点（2026-12-24）

对应方案《DSH 系统 A：认知与记忆融合落地方案 V1.0》§5 `F0`。只做盘点，不改生产。

## 1. 现有版本与入口（实测）

| 项 | 值 |
|---|---|
| dsh-learning（主线） | `7177596`（2026-12-18），`main`；`experiments/memory-org` 分支 `1205857`（P5.2） |
| dsh-learning 运行位置 | 本机 `/root/dsh-ws/dsh-learning`（cron 04:40 `bin/dsh-learning nightly`） |
| dsh-feishu 插件 | `/root/dsh-ws/dsh-feishu`（`5f240e2` + 本地未提交的 `/status` 改动） |
| DSH 版本 | `/opt/dsh-021` 0.2.1-rc.3；profile `feishu`（主）、`headless`、`web` 都挂了 A1 三件套 |
| 学习库 | `/root/.dsh-learning/learning.db`（72 MB；6531 episode / 1262 cognition（active 714）/ 111 note） |
| 学习模型 | extract/digest：`deepseek-v4.1-flash-1214`（token-plan）；research/reflect：`deepseek-v4-pro`；reconstruct：`gemini-4-neon` |
| 计量 | `model_call` 表 0 行 —— 只有 `learning.log` 的调用计数，没有 token 计量（已知缺口） |
| memory-org 影子库 | 汤圆 `/root/memory-org/exp/p5-shadow/shadow.db`（1324 节点 / 137 边，日跑 05:10）；只读 skill `memory-org-shadow` 已装 |
| 试点机 | mingt（Windows，`D:\dsh\`）：dsh-learning/learning.db（6235 episode / 461 cognition / 32+6 notes）；niightly 已停（12-19 起） |

## 2. 当前实际生效的学习链路

```
工作 Agent（feishu/headless/web profile）
  ├─ a1-recall 插件：agent/pre-step → cli/recall.mjs（BM25 + 分层）→ 注入「## 相关记忆」
  │    └─ memory_search / memory_get → cli/memory.mjs（只读）
  ├─ cognition_note 插件：cognition_note / cognition_note_list → cli/note.mjs（写 cognition_note 表，线索）
  └─ reflection-opportunity 插件：reflection_opportunity / _list → cli/reflect.mjs opp（反思机会）

nightly（cron 04:40，flock）
  collect（collector）→ shadow recall → observeSessions（会话级 observer，Flash）
    → L1 分块摘要（>6000 字才分块）→ L2 生成 CAND 行 → parseObserver → applyCandidate 闸门 → cognition
  → runResearch（选种：repeated/unexplained failure + open sample + note 线索）
  → topics / reflection（每 7 天）→ enforceCapacity（active 上限 800 条 / 440K 字符）
```

## 3. 已发现的问题 / 与方案的差距（最小改动点）

| # | 问题（实测） | 对应方案 | 最小改法 |
|---|---|---|---|
| 1 | **工作过程中没有“已形成认识”的写入口**：`cognition_note` 只是线索（pending → research 重研究），不直接进 cognition | §3.2 | 新增 `cli/propose.mjs submit`（复用 applyCandidate 闸门）+ 插件工具 `cognition_commit`（证据由运行时会话事件绑定） |
| 2 | observer 提示硬限 **「At most 3 candidates per session / <=300 chars」**，parser 默认 400 | §4.1（CA-1 L0free 实测：解除后覆盖 2/12 → 11/12） | 取消语义上限；技术上限 `observeMaxChars`（800）；prompt 同步改 |
| 3 | **unit cap 与 watermark 脱钩**：`session-25533126`（52集）连续 5 晚撞 `unitMaxCalls=8` 不写 watermark；`session-0717b300`（42集）1 次（C-B A2 实测 40 次空转调用） | §4.1 | `unitChunkChars` 6000 → 11000（实测两会话 7–8 次调用完成）+ chunk 级 L1 笔记缓存 `digest_note_cache`（cap 后下轮不重做） |
| 4 | 近重复 reinforce 只加 confidence，**不把新证据并进已有节点**；直接提交无 episode_id 时 after=0 会自证 | §3.3/§3.4 | `applyCandidate`：合并 evidence_refs；新增可选 `ctx.after` |
| 5 | 同会话里工作 Agent 已直接提交的认识，observer 仍按 FTS 重提（冒烟实测） | §4.1 | observer 的 ALREADY KNOWN 并入按 evidence_refs 引用的同会话认知 |
| 6 | research 会重复研究已被现有认知覆盖的线索 | §4.2 | 线索内容与现有认知近重复（0.82）→ 标 merged 指向该节点，不占名额（环境变量可关） |
| 7 | 注入的记忆行**没有 id**，模型无法引用已有认知来 `revises` | §3.3 | 注入行格式改为 `- [kind] cog_xxx content` |

## 4. 不做的（方案 §7）

不重建记忆库/召回引擎/认知运行时；不重跑 C-B/CA/P3–P5；不物理删除；不动 Alpha 目标/交易/预算；
不把真实会话/库副本提交公开仓库。

## 5. 试点计划

- **先在本机用隔离库 + 隔离 DSH_HOME 做 F1 冒烟**（已做，见 `F1-report.md`）。
- 冒烟通过后：**试点放到 mingt**（`D:\dsh\`，`D:\dsh\learning\learning.db`；现成 nightly 已停，可切回），
  用试点库承接真实会话；确认无误后再回生产 dsh（本机）。
- 试点前快照：复制 `learning.db` 到 `D:\dsh\backup\`（权限收窄），记录版本 commit。
