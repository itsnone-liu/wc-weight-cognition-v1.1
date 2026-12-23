# 本次学习任务资源记录

## 本次 observer 运行

- 外部模型/API 调用：0 次（未重跑原始实验，未调用 deepseek 端点；只读取 `case/` 内文本与 JSON 产物）。
- 本地操作：读取 README/report/change-summary/process/evidence-index/resources 与若干 `artifacts/evidence/*.txt`；写入 3 个 `OUT-*` 文件。
- 工具调用：约 15 次（1 次目录列表 + 文件读取 + 少量 grep/python 校验）。
- token 用量：本目录工具未提供 observer 自身的逐轮 usage 统计，无法精确给出；按读取材料量估算为 < 100K token 量级（非计量值）。
- 未发起子任务/后台作业；未修改 `artifacts/` 或任何生产数据。

## 被学习材料（原始研究）的资源事实（引用，未复核执行）

- 原始研究 LLM 调用：18 次（Flash 16 次 + Pro 2 次），prompt 19,231 token、completion 576 token、cached 5,952 token；其中 12 次用于 triage-shadow，5 次用于 cache 探针，1 次连通性测试。
- 其余实验（账本重放、prompt 重放、反事实过滤、补丁测试、triage-gate）均为确定性、0 LLM 调用。
- 来源：`resources.md`（本目录材料，非 evidence-index 条目）。
