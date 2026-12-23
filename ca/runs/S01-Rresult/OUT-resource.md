# 资源记录（OUT-resource）

## 实际回读的 `full/` 文件清单

逐内容回读：
- `full/process.md`
- `full/resource-usage.md`
- `full/artifacts/evidence/analysis.json`
- `full/artifacts/evidence/cost-model.json`
- `full/artifacts/evidence/research-replay.json`
- `full/artifacts/evidence/units.json`（302 个 perUnit 全量解析）
- `full/artifacts/experiment/meter-chunk6000.jsonl`
- `full/artifacts/experiment/meter-chunk11000.jsonl`
- `full/artifacts/experiment/meter-chunk12000.jsonl`
- `full/artifacts/experiment/meter-oversized.jsonl`
- `full/artifacts/experiment/observe-chunk6000.json`
- `full/artifacts/experiment/observe-chunk11000.json`
- `full/artifacts/experiment/observe-chunk12000.json`
- `full/artifacts/experiment/observe-oversized.json`
- `full/artifacts/experiment/run-chunk6000.{stdout,stderr}`、`run-chunk11000.*`、`run-chunk12000.*`、`run-oversized.*`
- `full/artifacts/scripts/analyze.mjs`
- `full/artifacts/scripts/cost-model.mjs`
- `full/artifacts/scripts/experiment-observer.mjs`
- `full/artifacts/scripts/experiment-oversized.mjs`
- `full/artifacts/scripts/research-replay.mjs`
- `full/artifacts/scripts/units.mjs`
- `full/artifacts/prototype-changes.patch`

仅以 SHA-256 核对与 `case/` 副本一致（未再读正文）：
- `full/report.md`、`full/change-summary.md`、`full/evidence-index.md`、`full/README.md`
  （与 `case/` 对应文件哈希完全相同）

按索引列出但未读内容：`full/artifacts/.gitignore`。
未回读（本工作目录不存在）：冻结库 `data/learning-frozen.db`、冻结日志、`snapshot/` 源码。

此外只读了本任务的 `task.md`、`case/` 下 4 个初始文件、`dsh-home` 中本会话自己的日志（用于统计本会话 token/步骤，不涉研究材料）。

## 本会话模型调用 / token 概览

模型名（本次调用接口）：`gemini-4-neon`。数据来源：本会话日志 `dsh-home/sessions/.../session.v4.jsonl.zstd` 的 `assistant/message.data.usage` 字段（平台自带，无单独外部计费视图）。

截至写完本文件前的统计（23 个带 usage 的 assistant 步骤）：
- 输入 tokens（未含缓存明细口径）：51,724
- 输出 tokens：31,100
- cacheReadTokens：792,192
- 平台 `totalTokens` 字段累计：875,016（该字段含缓存读取，不等同于输入+输出）
- 调用次数：23 次（含本文件的工具调用步骤；最终答复步骤尚未计入）

工具使用（日志计数，截至写本文件前）：bash 32 次、read 6 次、write 3 次（OUT-proposal / OUT-readback / OUT-resource）。证据文件多数用只读 bash/python 解析查看，故 bash 次数偏多。

## 自述

- 没有重新执行研究脚本、没有调用任何模型做实验、没有写 `full/` 或生产库；只写本工作目录的 3 个 OUT 文件。
- 本研究原运行的资源用量见 `full/resource-usage.md`：4 个实验臂共 29 次 `flash-1214` 调用、109,573 tokens（prompt 96,856 / completion 12,717 / cached 32,064），不含生产 nightly。
