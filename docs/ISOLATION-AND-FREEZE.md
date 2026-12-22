# 隔离与冻结记录（任务一执行前）

## 环境核查结果（实测）
- dsh CLI：`/root/.nvm/.../dsh` 是 0.1.0-rc.7，**不能**在本机启动（`.credentials.yaml` version 应为字符串，实为数字）。
  `/opt/dsh-021/node_modules/.bin/dsh` 是 **0.2.1-rc.3**，可用（`--profile headless --json --session-id`）。
- 实验子 Agent 用 headless 0.2.1 + **独立 DSH_HOME** + 独立 cwd；实测 `DSH_HOME` 控制 sessions 落盘位置（`$DSH_HOME/sessions/...`），
  使用独立 home 时会话记录不会进生产 `/root/.dsh/sessions`。
- headless 组合会从 `/root/.dsh/profiles/headless/cordis.patch.yml` 继承三个生产记忆插件（a1-recall/cognition-note/reflection-opportunity），
  指向生产 `learning.db`。**实验 overlay 已把它们 disabled**（`shared/profile/cordis.patch.yml` 末尾），
  实测隔离会话里无 memory/cognition 工具；不写生产库。
- 默认路由：overlay 把 `agent-default-model` 设为 `exp-tokenplan / deepseek-v4-pro`（token-plan 端点，所有 4 次运行同模型）。
  未设 `DEEPSEEK_API_KEY` 时启动会报 `MISSING_CREDENTIAL: deepseek-official`——这是生产路由，不要碰；overlay 覆盖后走 exp-tokenplan。
- 生产合规：本轮未改生产库、未改 /root/dsh-ws/dsh-learning、未改 dsh-feishu。dsh-learning git 里 `config.mjs` 原有未提交改动
  （model 名 `deepseek-v4.1-flash` → `deepseek-v4.1-flash-1214`）是**冻结前就存在**的，保持原样。
- 生产状态快照：`learning.db` 20:54 时间戳动过（分钟粒度），episode 6485 / learned_at 1797885732270 与 20:37 快照相同（无新写入）。

## 计量
- 只改冻结快照 `shared/snapshot/learner/llm.mjs`：若 `DSH_LEARNING_METER` 设了路径，每次模型调用 append 一行 JSON
  （ok、model、promptTokens、completionTokens、cachedTokens、finishReason；失败 ok:false + status）。
- 生产代码无此变量 ⇒ 行为不变。4 次运行同快照同口径。
- 另有 DSH 事件流 `--json` 的 `status.step_end.usage` 作为子 Agent 自身 token 的独立核对来源。

## 预算（每次研究运行，4 次相同）
- 模型调用：≤ 40 次朗调用（met 计量层计数）/ 运行
- 墙钟：≤ 90 分钟
- 工具：相同（headless 默认工具集，含 bash/read/write/edit/grep/glob/web_*）
- 外部资料：web 相同权限（如用到，记录）
- 提前完成可停，不强制耗完。
