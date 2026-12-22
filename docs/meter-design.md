# 资源计量设计（任务一，冻结前草稿）

## 为什么需要
生产 `learning.db.model_call` 表为空（0 行）；`learning.log` 只记 nightly 的调用计数
（observe.calls / research.calls），**无 token 数**。任务一要求「同一验证经历及同等事实材料下
核算总调用数、真实输入/输出 token、运行时间、失败重试、存储及额外成本」。
⇒ 主持方必须在**隔离副本**上加一层计量，不能依赖既有日志。

## 做法
在冻结快照 `shared/snapshot/learner/llm.mjs` 的 `complete()` 里插入一条 append-only
JSONL 记录（文件路径来自 `DSH_LEARNING_METER` 环境变量；未设 ⇒ 行为与生产完全一致）。
**插入点：成功响应拿到 usage 之后**，只记录：
- at（epoch ms）、model、usage.prompt_tokens、usage.completion_tokens、usage.total_tokens、
  prompt 字符数、system 字符数、finishReason
- 失败路径（HTTP 错误 / 超时 / 重试）也记一行 `ok:false` + status/attempt（重试算一次调用）

这层只改**快照副本**，不碰生产文件（生产库、生产 dsh-learning 仓库均不修改）。
同一快照在 4 次运行中共享同一份 `llm.mjs`（由主持方控制），所以 A/B 的计量口径完全相同。

## 统计口径
- 总调用数 = 所有 `ok:true` + `ok:false` 行数
- 输入 token = Σ usage.prompt_tokens（含缓存命中，**按 total 计**；另记 cache_read 可选）
- 输出 token = Σ usage.completion_tokens
- 运行时间 = run 脚本 start/end（host）。子 agent 若自带计时以审核为准
- 失败重试 = ok:false 计数
