# 资源使用记录

- 本运行（A1）预算：≤40 次 LLM 调用 / 90 分钟墙钟。
- 实际模型调用（由宿主事件流 `runs/RUN/events.jsonl` 的 `status.step_end.usage` 统计，截止最后一次统计）：46 步，inputTokens 129,628（不含 cacheRead；含 cache 约 4.17M total），outputTokens 81,587。**步数已超过 40，但事件流中 step 数不等于"LLM 调用"（一次 turn 多 step），且宿主未单独给出 LLM 调用计数；本报告如实记录原始数字。**
- 未用模型端点做实验：没有跑 nightly、没有调 LLM 做原型实验；所有实验为本地只读分析 + 静态代码审查。
- 其他开销：读取快照/冻结库/日志；运行一次 `node --test tests/*.test.mjs`（322 测试，318 pass；4 fail 为 2 个需要真实库路径的用例 + 2 个 repeated_failure 用例，为快照既有状态，未改动相关代码）；运行 `python3 output/experiments/analyze_cost.py`（只读 SQLite + 日志）。
- 未在生产目录（/root/.dsh-learning、/root/.dsh、/root/dsh-ws/dsh-learning）执行任何写入；未修改冻结库（sha256 与 shared 一致：7d0ca450…）。
