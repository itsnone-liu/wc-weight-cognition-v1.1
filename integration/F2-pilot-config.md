# F2 · mingt 生产性试点：部署配置 + 基线（2026-12-24）

按方案 §5 `F2`，试点机 = **mingt（小白马，Windows）**。分支 `feat/cognition-memory-f1`（未合并 main）。
本机生产（处暑）与 Alpha/系统 B 配置未动；其他机器未动。

## 1. 部署形态（全部在 mingt `D:\dsh\`）

| 项 | 值 |
|---|---|
| F1 代码 | `D:\dsh\f1\dsh-learning\`（dsh-learning `8d4758b`）+ `D:\dsh\f1\dsh-feishu\plugins\`（dsh-feishu `c3694c0`）|
| 现役旧代码（未动） | `D:\dsh\dsh-learning\`、`D:\dsh\dsh-feishu\` |
| 试点库 | `D:\dsh\learning\learning-f2.db`（基线 = `learning.db` 的 `VACUUM INTO` 一致快照）|
| 原生产库（未动） | `D:\dsh\learning\learning.db` |
| 试点 home | `D:\dsh\f1\home\` |
| 备份 | `D:\dsh\backup\f2-pilot-20261224-f2\`（ACL 限 dorgu/SYSTEM/Administrators）：`learning.db.vacuum.bak`、`profiles-feishu-cordis.patch.yml.orig`、`home-feishu-config.json`、`baseline-learning.json`、两枚 tar |
| 桥（feishu profile） | profile patch 已改：a1-recall / cognition-note / reflection-opportunity 指向 `D:\dsh\f1\...`，dbPath=`learning-f2.db`；桥进程 **已起**（`f2-feishu-bridge` 计划任务，SYSTEM，BootTrigger，运行 `D:\dsh\start-bridge.ps1`）|
| nightly（obs-only） | 计划任务 **`f2-learning-nightly`**（SYSTEM，每天 04:40，`D:\dsh\f1\run_nightly_f2.ps1`）|
| 工作中学习原则 | `D:\dsh\ws\AGENTS.md`（feishu 默认 cwd；`dsh-agent-instructions` 在 minimal preset 下注入；已用 headless 最小会话实测注入）|

### 试点开关（nightly）

- `DSH_LEARNING_DEEP_ENABLED=0` → **只 collect + observe**（research / topics / reflection 不跑；`research.skipped=deep_disabled`）。
  逐步恢复时改为 `1` 或去掉该行即可。已实测该开关生效（0 生效；修复了 `int()` 把 0 当非法的 bug，见 8d4758b）。
- `DSH_LEARNING_RESEARCH_SKIP_COVERED=0` → **关闭** research 语义近重复自动跳过（用户要求 2）。
- `DSH_LEARNING_SESSIONS=D:\dsh\home\sessions`、`DSH_LEARNING_ARCHIVE=D:\dsh\home\sessions-archive`、`DSH_LEARNING_EXTRA_ROOTS=D:\dsh\alpha\home\sessions`（沿用 12-18 的统一采集根）。
- 其余默认：`unitChunkChars=11000`、`observeMaxChars=800`、`unitMaxCalls=8`、active 上限走库内默认（未改容量策略；**不新增自动淘汰、不物理遗忘**）。

## 2. 基线（2026-12-24 18:02，`D:\dsh\learning\learning-f2.db` 快照实测）

- episode 6235 / cognition 461（active 118 · candidate 309 · retired 34）/ cognition_note 38（pending 32 · deferred 6）/
  sessions_learned 642 / cognition_rel 37 / recall_shadow 308 / research_trail 1351
- active 正文 49,906 字符；kind 分布 env_fact 32 / lesson 24 / insight 22 / procedure 20 / hypothesis 10 / preference 5 / framework 4 / methodology 1
- 机器分布：RainYun 4916 / mangzhong 978 / MINGT 341（12-18 三库合一后的统一库）
- 当前 F1 schema：库内目前**没有** `digest_note_cache`（首次 `openStore` 会幂等建）——基线快照保持原样

## 3. 冒烟/检查记录（F2 开始前，均在 mingt 试点库上做）

| 检查 | 结果 |
|---|---|
| `cognition_commit` 真实证据绑定 | 用 `exec.agent.session`（快照事件 seq 3 用户消息 + seq 7 tool/call）跑插件 → `evidence_refs=["session-evtest:3","session-evtest:7"]`，模型未传 evidence ✓ |
| candidate 修订与旧认知状态 | `--revises <id> --content 新说法` → 新 `cog_3f...` active + `supersedes=cog_a0...`；旧 `lifecycle=superseded`、status 仍 active（不立即退役）✓ |
| 补证据 | `--revises <id> --evidence 新ref` → `reinforced`，evidence 并集 2 条 ✓ |
| proposal CLI | `propose.mjs submit` 在试点库 `inserted` ✓（随后把试点库重置为干净基线，测试写入已清）|
| nightly 首次跑 | collect 40 ep / observe 4 calls / candidates 5–7 / `digestCacheHits` 字段存在；`research/reflection skipped=deep_disabled` ✓ |
| 网络 | ⚠️ mingt 的 Windows node fetch 对 token-plan 超时（IPv6 并发）→ 已在 llm.mjs 改 node:https + IPv4 优先 lookup（8d4758b 前 0a63676），mingt 实测端到端 OK |
| AGENTS.md 注入 | `discoverBaselineInstructionFiles(D:\dsh\ws)` → `AGENTS.md`；headless 最小会话实测系统注入 ✓ |

## 4. 快速回退（任一即可）

1. 桥 profile：用 `D:\dsh\backup\f2-pilot-20261224-f2\profiles-feishu-cordis.patch.yml.orig` 覆盖
   `D:\dsh\home\profiles\feishu\cordis.patch.yml`，重起桥（`Stop-ScheduledTask f2-feishu-bridge` → 起 `start-bridge.ps1`）。
2. 停试点夜间任务：`Disable-ScheduledTask -TaskName f2-learning-nightly`。
3. 试点库：`copy learning.db.vacuum.bak → learning-f2.db`（原生产 `learning.db` 从未被写过）。
4. 删 `D:\dsh\ws\AGENTS.md` 即撤销工作中学习原则。
5. 代码：`D:\dsh\f1\` 可整目录删除；旧 `D:\dsh\dsh-learning` / `D:\dsh\dsh-feishu` 一直在。

## 5. 试点观察口径（方案 §6）

- 看 **20–30 个自然会话**（不人为造任务）。记录：主动提交的认识质量（含 wrong 的比例）、对已有认识的补充/修订、
  observer 的实际补充（工作提交遗漏了哪些、observer 补了什么、重复了多少）、资源（调用数/token 不可精确→记录调用次数与时间）。
- 现有 observer 的 `stage=saved signal=reinforced/exact_duplicate` + `stage=propose` 是主要计数口径。
- 试点库 / 日志：`D:\dsh\learning\learning-f2.db`、`D:\dsh\f1\home\learning.log`、`D:\dsh\logs\bridge.stdout.log`。
