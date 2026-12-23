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
- `evaluations/per-pair/OUT-pair-S03-free.md` — CA-1 补充：S03 解除 L0 容量限制（L0free）vs S03-L1 的盲评
- `fusion/` — CA-2 跨研究融合（F0 现有反思提示 / F1 增量提示）两份输出 + 盲评 `evaluations/OUT-fusion-review.md`
- `runs/S03-L0free/` — CA-1 补充运行输出
- `prompts/L0-free.txt` — 解除限制版 L0 提示

## 关键结果（详见 readout）

4/4 对：L1 在关键认识覆盖、准确性、反例保留上都明显优于 L0（覆盖 完整计数：S01 5→11，S02 3→11，S03 2→11，S04 3→6）。
成本更高；判定「初步积极」（单模型/单任务/4 对，不做显著性；高能力模型提示试验）。

## 补充与 CA-2（后续）

- **CA-1 补充（S03 L0free）**：解除 L0 的 3 条/300 字符限制后，S03-L0free 覆盖 11 完整 vs S03-L1 10 完整——基本持平。
  ⇒ CA-1 的覆盖率优势主要来自容量限制，而非认识策略本身（见 readout 补充 1）。
- **CA-2（融合）**：F0 8 common / 8 conflicts，F1 15 common / 9 conflicts；盲评 F1 更有增量（修正 S03「44.2% 重发」结论、
  发现口径不自洽）——局部积极（探索性，见 readout 补充 2）。

## 未做

CA-3（成果优先 vs 完整重学）、生产模型（flash）复验、无材料重建探针 —— 未做。

- **CA-3（成果优先 vs 完整重学）**：S01/S03 各一对，R-result 覆盖 6/9 完整 vs R-full 8/10，0 错但**成本未降**（S03 更贵）——不支持以省成本为由推广，见 readout 补充 3。

- **生产 Flash 复验（S03：L0/L0free/L1）**：完整 2 / 7 / 10 —— Flash 能做基础学习，L1 在 Flash 上仍有增量。见 readout 补充 4。
