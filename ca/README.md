# C-A：认识成果提取与抽象实验（CA-1）

对应方案：`plan.md`（C-A v1.0 实验方案）。
本目录只包含 **CA-1（Q1 主实验）**：4 份匿名材料（S01–S04）× 两种学习策略（L0 现有提示 / L1 增量认识提示）= 8 次运行。

## 内容

- `readout.md` — 初步 readout（设计、结果、判定、失败与泄露记录）
- `plan.md` — 实验方案全文（冻结）
- `manifest.json` — 模型/预算/隔离/材料哈希
- `prompts/` — L0（生产 SESSION_OBSERVER_SYSTEM 原文）、L1（增量认识提示）、共同任务书
- `cases/S01–S04/` — 匿名研究材料包（report / change-summary / process / evidence-index / artifacts）
- `runs/S0x-{L0,L1}/` — 每次运行的 timing + 输出（OUT-proposal.json、OUT-raw.md、OUT-resource.md）
- `evaluations/KEYLIST.md` — 独立证据整理员冻结的关键认识清单（每份 12 项）
- `evaluations/per-pair/OUT-pair-S0x.md` — 4 对独立盲评报告（材料里只有 X-A/X-B，无组别）

## 关键结果（详见 readout）

4/4 对：L1 在关键认识覆盖、准确性、反例保留上都明显优于 L0（覆盖 完整计数：S01 5→11，S02 3→11，S03 2→11，S04 3→6）。
成本更高；判定「初步积极」（单模型/单任务/4 对，不做显著性；高能力模型提示试验）。

## 未做

CA-2（跨材料融合）、CA-3（成果优先 vs 完整重学）—— 计划中可选项，本轮未做。
