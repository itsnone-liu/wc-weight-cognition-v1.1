# 冻结后修订 2（H1 阶段，用户决定）

时间：2026-12-22 21:52 CST

## 原因
用户指出：方案 §3.1 明确建议实验子 Agent 用 `gemini-4-neon`，主持方第一版用了
`deepseek-v4-pro`（token-plan）——用户要求「必须换」。
→ 采用方案建议：实验子 Agent 全部改用 **gemini-4-neon @ llmapi**。

## 处置
- 已完成的 3 次运行（A1/A2/B1，deepseek-v4-pro）**作废**，移入
  `runs/_abandoned-model-change/`，不计入正式样本（错误记录保留，不隐瞒）。
- 4 次正式运行（A1/A2/B1/B2）统一用 gemini-4-neon；其他条件（任务书、B 组提示、
  材料切片、计量口径、预算 40 调用/90 分钟、隔离方式）不变。
- 实际路由核对：`/v1/models` 列表含 gemini-4-neon；headless 冒烟 1 步 → 正常返回。

## 遗留风险
- gemini-4-neon 路由经 llmapi，计费/速度与 token-plan 不同；计量仍用同一 `DSH_LEARNING_METER`
  + events usage 两路。
- 方案建议评审模型 `mimo-v2.6-pro` 实测 401，不可用 → 评审将用 `gemini-4-neon` 以外的
  可用高能力模型（`claude-sonnet-5-5`@llmapi），并记录替代。
