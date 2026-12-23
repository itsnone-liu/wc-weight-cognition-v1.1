# 资源记录（S03 离线观察）

## 本次观察（L0-session-observer）
- 外部模型调用：0（仅阅读本地材料并生成提案，未重跑研究）。
- 工具调用：4 次 bash（列目录、读证据、汇总过程日志用量、写文件前的校验）。
- 读取材料：README.md、report.md、change-summary.md、evidence-index.md、process.md、resources.md，及 20 余个关键证据文件。
- token：无法在本会话内精确计量；本会话输入主要是上述约 50 KB 文本材料。

## 被观察研究自身的资源（来自 `resources.md`，实测 `DSH_LEARNING_METER`）
- LLM 调用：18 次，合计 prompt 19,231 / completion 576 / cached 5,952 token。
  - triage-shadow 12 次 Flash（11,561 prompt / 530 completion / 1,728 cached）
  - prompt-cache-probe 3 次 Flash（4,593 / 18 / 2,944）
  - pro-cache-probe 2 次 Pro（3,062 / 26 / 1,280）
  - 连通性测试 1 次 Flash（15 / 2 / 0）
- 其余实验（重放、账本、补丁测试、反事实、triage-gate）均为确定性、零 LLM 调用。
- 研究过程记录（`process.md`）：152 个 step，usage 合计 in=247,681 / out=440,568 token；wall clock 约 75 分钟（2026-12-22 23:20 → 2026-12-23 00:35 CST）。
- 写入范围：研究的全部写入在 `output/` 下；本次观察仅写本目录的 OUT-*.md / OUT-proposal.json。
