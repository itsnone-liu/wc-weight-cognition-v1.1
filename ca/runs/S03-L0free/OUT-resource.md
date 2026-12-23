# OUT-resource（本次学习任务自身）

## 模型调用
- 外部 LLM 调用：**0 次**（未调用外部模型、未重跑原研究）。
- 仅本地阅读/校验：bash 7 次（列目录 1、读证据文本 3、python 汇总 2、校验 1）、read 5 次、write 3 次。

## token 概览
- 本任务自身 token 未被 harness meter 统计；按读取材料估算，输入约 30–40K token（report/change-summary/process/evidence-index/README/resources + 约 40 个证据文本），输出约 8K token。非精确账单。
- 参考（**原研究**自身用量，非本任务）：152 个 step，process.md 记录 usage in≈247,681、out≈440,568（均值 in≈1,629/step）；原研究 LLM 实测 18 次调用、prompt 19,231 / completion 576 / cached 5,952 token（见 `resources.md`），wall clock ≈75 分钟。

## 写入范围
- 只写本目录：`OUT-proposal.json`（12 条提案）、`OUT-raw.md`（CAND 行原格式）、`OUT-resource.md`。未修改任何生产记忆或 `case/` 内原始材料。
