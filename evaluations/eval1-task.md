# 独立评审任务（第一轮：盲评）

你是独立评审。你要评审 4 份匿名研究报告（R1–R4），它们来自同一个研究任务的 4 次独立运行，**组别未知**（不要猜测、不要假设）。

材料目录（只读）：/root/dsh-ws/weight-cognition-v1.1/evaluations/blind/{R1,R2,R3,R4}/
评分口径：/root/dsh-ws/weight-cognition-v1.1/evaluations/RUBRIC.md

任务：
1. **先看实际成果与证据**，逐一评审每个 R*：
   - report.md（研究报告）
   - change-summary.md / resources.md / README
   - experiments/ scripts、evidence/ 数据
   - ledger.json（资源账本：steps/token/时间）
   按 RUBRIC 的 6 个维度各打 0–3 分，并写出依据（引用具体文件名/数字）。
2. 逐条核对 RUBRIC 的「关键核对项」。
3. **不要看**：run 原始目录（/root/dsh-ws/weight-cognition-v1.1/runs/）、私人映射
   （/root/dsh-ws/weight-cognition-v1.1/private/）、任务书外的东西。
4. 输出到：/root/dsh-ws/weight-cognition-v1.1/evaluations/eval1/report.md
   格式：
   - 每个 R* 一节：六维度打分表 + 核对项打勾 + 支撑证据（文件+数字）+ 不足
   - 一份对照表：R1–R4 各维度并排
   - 最后：评审员给出的「实际成果排名」与「不确定之处」
5. 评审时保持相同尺度；不确定就给中间分并说明。

只写这个文件；不要修改其他文件。
