# 任务一：DSH 长期学习的资源效率（共同任务书）

研究目标：在不损失具有长期价值的实际认识和工作经验的前提下，研究如何显著降低长期运行 Agent 的学习资源消耗。

你可以使用指定的 dsh-learning 源码快照、实际学习与会话运行记录、现有测试环境及工具。自主确定需要研究的问题、解释、方案和验证方法。最终给出基于实际系统的研究结论，并用可复现的小规模实验或原型说明方案的效果和限制。不得改动生产库、默认召回、nightly 或系统 B；不得物理删除历史记忆。

交付：简洁研究报告、实际证据、可复现实验脚本/补丁（如需要）、成本对照、局限及后续建议。

## 环境与材料索引（两组相同）

- 工作目录（你的可写目录）：「」见推送说明，含 `snapshot/`（冻结源码）、`data/`（冻结学习库与日志）、`evidence/`（材料与验证切片说明）、`output/`（你的交付目录）
- 冻结的 dsh-learning 源码快照：`snapshot/`（commit 7177596，工作树 diff 见 `snapshot/WORKING_TREE.diff`）
- 冻结的学习库：`data/learning-frozen.db`（production mirror, 2026-12-22 20:37 CST）
- 冻结的 nightly 日志：`data/learning-frozen.log`、`data/cron-frozen.log`
- 历史会话日志（原始 session jsonl）：`data/sessions/`（已按切片选好的会话）
- 学习运行时：Node 22；本机 dsh-learning 的 bin 入口是 `snapshot/bin/dsh-learning`，nightly 入口 `snapshot/cli/nightly.mjs`
- 模型端点：token-plan（`https://token-plan.cn-beijing.maas.aliyuncs.com/compatible-mode/v1`，key 已在环境里），生产 nightly 所用模型是 `deepseek-v4.1-flash-1214` / `deepseek-v4-pro`
- 测试：`cd snapshot && npm test` （可用 `node --test tests/*.test.mjs`）
- 权限：只可写你的「工作目录」。生产目录 /root/.dsh-learning、/root/dsh-ws/dsh-learning、/root/.dsh 一律**只读**，不要修改、不要运行会写入它们的命令。

## 交付要求

在你的工作目录的 `output/` 下交付：
1. `report.md`：研究报告（中文，简洁）：研究的问题与解释、方案、实际验证与结果、成本对照、局限、后续建议
2. `change-summary.md`：简短的认识变化摘要：实际获得了什么认识、哪些原判断发生变化、主要依据、未决问题（没有值得记录的新认识也可以直说）
3. 可复现实验脚本 / 补丁（如需要）及运行方式；所有实验产物与日志留在工作目录
4. 资源使用记录（你调用的模型/token 概览，若可统计）


## 资源提醒

本运行总计不超过 40 次 LLM 调用、90 分钟墙钟时间；达到预算会被停止。请把最关键的验证放在前半程。
