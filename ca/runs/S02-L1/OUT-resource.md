# OUT-resource — S02·L1 学习任务资源记录

## 本次学习任务

- 外部模型调用：**0 次**（未联网、未调用任何模型端点；只读本目录材料）。
- 网络/检索：0 次。
- 文件操作：读 12 个材料文件（5 份文档 + 4 个 JSON + 3 个脚本/补丁/测试中的 8 个），写 2 个输出（本文件与 `OUT-proposal.json`）；另执行 2 次本地 Python/bash（字节统计、提案 JSON 校验）。
- 未修改任何生产记忆或目录外路径；未读取 `case/` 之外的内容。

## token 概览（按读入字符估算，非平台计量）

- 读入材料：约 72 KB（`wc -c` 实测 72,105 bytes，含 JSON/脚本/补丁）→ 约 2.5 万–3.2 万 token（按 1 token≈2.3–3 字符，JSON 与代码偏多）。
- 自身输出：约 1.4 万字符（`OUT-proposal.json` + 本文件 + 少量 shell 输出）→ 约 5 千–7 千 token。
- 上下文重放（多轮工具结果）：未计入，量级同上，为主要成本。

## 对原研究的资源核对

- 原研究：外部模型调用 0 次（离线复算 + stub 回放），离线脚本秒级；任务预算 ≤40 次 LLM 调用 / ≤90 分钟（来源：`resource-usage.md`）。
- 原研究未产生生产 token 计量：`model_call` 表 0 行，`DSH_LEARNING_METER` 未设置（来源：`report.md` §1/§5，`resource-usage.md`）。

## 可复算入口

- `artifacts/scripts/run-experiments.sh`（4 个 Python 离线脚本，只读冻结库，0 模型调用）。
- `artifacts/patches/research-yield-scheduler.patch` + `research-yield-scheduler.test.mjs`（默认关闭的 yield 剪枝开关）。
