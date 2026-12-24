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
| 桥（feishu profile） | profile patch 已改：a1-recall / cognition-note / reflection-opportunity 指向 `D:\dsh\f1\...`，dbPath=`learning-f2.db`；**桥已停（Disabled）**——见 §1.1 ⚠️ |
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


### 1.1 ⚠️ 桥冲突：mingt 与 boris alpha-bridge 同一飞书 app（2026-12-24 晚发现，桥已停）

`mingt` 的桥用飞书 app「小白马」`cli_aaa9c8edbaf9dbeb`（`D:\dsh\env\bridge.env`），而 **boris 上的 alpha-bridge 也用同一个 app**
（`E:\dsh\env\alpha_feishu.env`，12-19 迁移时把 alpha 桥指到了小白马）。飞书同一 app 只能有一条长连接，两条会互踢。
⇒ 我 12-24 19:24 起的 `f2-feishu-bridge` 会把 boris alpha-bridge 踢下线 —— **已立即停掉并禁用**
（`f2-feishu-bridge` = Disabled，node 进程 0 个，loop 0 个；boris alpha-bridge 保持原样）。

**要试点，得先解决飞书入口（三选一，需用户定）：**

1. **给 mingt 桥一个独立飞书 app**（推荐）：用户在飞书开放平台建一个测试用 bot（app id/secret），写进 `D:\dsh\env\bridge.env`
   的 `FEISHU_APP_ID/FEISHU_APP_SECRET`，并给这个 bot 加 `D:\dsh\home\feishu\config.json` 的白名单 openid（按该 app 维度重新取）。
   然后 `Enable-ScheduledTask f2-feishu-bridge`。
2. **用户以飞书 `cli_aaa9c8` 小号在白马私聊发消息，由 mingt 桥接**——但会与 boris 互踢，**不可并行**；除非临时把 boris alpha-bridge 停掉（影响 Alpha 的主链路，不建议）。
3. **不用飞书，改走现成入口**：mingt 上的 `headless` profile（`dsh --profile headless --json -`）可以用——但试点要「自然发生的工作会话」，
   headless 需要人/任务来喂，不解决「没有工作来源」的问题。

> 另：用户 12-24 指出——mingt 现在**没有人在上面派活**（alpha 已迁 boris、CI 在汤圆），所以即使桥起来了也没人发消息。
> 试点需要一个真实的、日常使用的工作入口。**候选**：把试点改到**处暑本机**（feishu profile，已在用的日常入口，但与生产学习库/生产召回耦合，
> 需要隔离设置）；或 mingt 桥 + 用户自己用小白马 bot 做一些真实任务；或 boris 的 feishu 入口（alpha-bridge 是 alpha 专用，不接别的）。
> **待用户决定试点入口。**


---

# 2026-12-24 晚：试点改到两端「正在工作的 agent」= 处暑（本机）+ 芒果（芒种）

用户：试点换到在工作的 agent（处暑和芒果都换），mingt 不做试点。
mingt 的桥已停（Disabled... 见 §1.1），试点的学习入口现在在两台「正在跑 feishu 桥」的机器上。

## 处暑（本机，Linux）

| 项 | 值 |
|---|---|
| 试点库 | `/root/dsh-learning-pilot/learning-f2.db`（= 生产 `/root/.dsh-learning/learning.db` 的 `VACUUM INTO` 快照；1262 认知 / 6531 episode）|
| F1 代码 | `/root/dsh-learning-pilot/f1/`（dsh-learning F1）+ `/root/dsh-learning-pilot/f1-feishu/plugins/`（dsh-feishu F1，node_modules 软链到原 dsh-feishu）|
| 桥 profile | `/root/.dsh/profiles/feishu/cordis.patch.yml`：a1-recall / cognition-note / reflection-opportunity 指向 pilot 库 + F1 代码；加 `noteTools:false opportunityTools:false`（独立插件挂）|
| 桥 | `dsh-bridge.service` 已重启（21:21:36，PID 4135755）→ 日志确认 `cognition_commit` registered、db=`learning-f2.db` |
| 工作中学习原则 | `/root/dsh-ws/AGENTS.md`（feishu 默认 cwd；实测被注入：`Instructions from: dsh-ws/AGENTS.md`）|
| nightly | crontab：生产 `dsh-learning nightly` + 周报 digest 已注释；新增 `40 4 * * * /root/dsh-learning-pilot/run_nightly_f2.sh`（F1 代码 + 试点库，`DSH_LEARNING_DEEP_ENABLED=0`、`DSH_LEARNING_RESEARCH_SKIP_COVERED=0`）|
| 备份/回退 | `/root/dsh-learning-pilot/backup/cordis.patch.yml.orig-*`、`learning.env.orig-*`、`AGENTS.md.dsh-ws`；回退=恢复 profile + `systemctl restart dsh-bridge` + 恢复 crontab 那两行 |

（crontab 曾因 sed 操作失误整表被覆盖，已从 `/tmp/cron.bak.1798123084` 全量恢复 36 行：原 32 行 + 注释掉的 prod nightly/digest + 新试点行。生产 nightly 现在不跑。）

## 芒果（芒种，DESKTOP-N0HHQN3，ssh -i ~/.ssh/pc_ed25519 -p 2222 pc@100.84.28.40）

| 项 | 值 |
|---|---|
| 试点库 | `D:\dsh-learning-pilot\learning-f2.db`（= `D:\dsh-learning\var\learning.db` 快照；651 认知 / 4927 episode）|
| F1 代码 | `D:\dsh-learning-pilot\f1\` + `D:\dsh-learning-pilot\f1-feishu\`（node_modules 用 junction 指向 `D:\qjcNetDiskDownload\dsh-feishu\node_modules`）|
| 桥 profile | `C:\Users\pc\.dsh\profiles\feishu\cordis.patch.yml`：三件套 → pilot 库 + F1 代码（a1-recall 加 memoryCliPath/memoryTools，noteTools/opportunityTools=false）；**该 profile 的 minimal→standard preset：`agentPreset=standard`** |
| 桥 | `dsh-feishu-restart` 任务已重起（22:41:15，PID 23380）→ 日志确认 `cognition_commit` registered、db=`learning-f2.db` |
| 工作中学习原则 | 追加到 `D:\AI-Teaching-Assistant\AGENTS.md`（默认 cwd；原文件已备份到 `D:\dsh-learning-pilot\backup\AGENTS.md.orig`）|
| nightly | `D:\dsh-install\run_learning_nightly.ps1` 已被替换为试点脚本（指向 pilot 库、deep=0、skip_covered=0）；原脚本备份 `D:\dsh-learning-pilot\backup\run_learning_nightly.ps1.orig`；任务 `dsh-learning-nightly` 不变 |
| 备份/回退 | `D:\dsh-learning-pilot\backup\`：`feishu-cordis.patch.yml.orig`、`learning.env.orig`、`AGENTS.md.orig`、`run_learning_nightly.ps1.orig`、`learning.db.snapshot` |

**注意**：芒果 feishu 桥用飞书 app `cli_aa0c0ac4d3615d25`（与处暑 `cli_aa0f9fa058395cc7`、小白马 `cli_aaa9c8edbaf9dbeb` 都不同）——不存在互踢问题。

## 两台都做了的（与之前 mingt 一致）
- 不新增自动淘汰 / 物理遗忘（容量策略未改）
- research 语义近重复自动跳过：关（`DSH_LEARNING_RESEARCH_SKIP_COVERED=0`）
- 试点 nightly 只 collect+observe（深研究/反思暂时关闭，F2 后按观察逐步恢复）
- observer 的行为：`observeMaxChars=800`、`unitChunkChars=11000`、chunk 缓存 —— 均由 F1 代码带来


## 每日健康检查（2026-12-24 加）

- **处暑**：cron `10 9 * * * /root/dsh-learning-pilot/check_f2_health.sh` → 写 `/root/dsh-learning-pilot/home/health.log`
  （一行 JSON：pilot/prod 的 cog/ep/note/learned、24h stage/inject、lastInject、dbMB、status；+ warn 计数）。
  查：桥活着、试点库可读、nightly 日志新鲜（>36h 报）、桥日志 24h 错误、cognition_commit 是否在桥日志出现（7d）、
  生产库 cutover 后是否还有注入。
- **芒果**：计划任务 `f2-learning-health`（每天 09:10，SYSTEM）→ `D:\dsh-learning-pilot\mz_health.ps1` → 写 `/dsh-learning-pilot/home/health.log`。
  查同样内容（prod lastInject 以 22:41 CST 为 cutover 阈值）。

## ⚠️ 芒果试点库被清空过一次（2026-12-24 22:51，已恢复）

- 22:39 建好试点库（651 认知/4927 ep）→ 22:41 桥重启加载 F1 插件（db=learning-f2.db）→ **22:51 该库变成 253 KB schema-only（cog=0, 1 note）**；
  没有找到是哪个进程干的（nightly 任务 4:40 未触发，无 pilot nightly 日志；非 F1 代码的路径会删除——它只做 CREATE IF NOT EXISTS）。
  最可能的解释：桥进程（或某个 CLI 子进程）在 windows 上打开该库时 WAL 丢失/首次打开重建。
- 已从 `D:\dsh-learning-pilot\backup\learning.db.snapshot` 恢复（651/4927），桥重新拉起（PID 26612），
  之后 health.log 记录 `warn=0`、`bridge=1`、pilot=651/4927。
- 待观察：若再发生，需查 `openStore` 是否在 WAL 模式下被多个进程并发打开导致主库文件被截断（sqlite WAL 恢复场景）。
