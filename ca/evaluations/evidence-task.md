# 证据整理任务（冻结关键认识清单，CA-1）

你是独立的证据整理员。你要为 4 份 C-B 研究材料（S01–S04）分别列出 **6–12 项有实际长期价值的
原子认识单元**，另列少量明显通用、容易重建的道理作为"冗余识别参考"。

## 材料
工作目录下 `cases/S01..S04/`：每份含 report.md、change-summary.md、process.md、evidence-index.md、artifacts/。
（不要看任何 run 输出、提案、评审结果；不要看其他目录。）

## 每个认识单元记录
- `id`（如 S01-K1）
- `content`：认识内容（原子化，一句话）
- `why`：为什么值得保留
- `source`：实际来源（文件/数字，可定位）
- `evidence_level`：direct_evidence / supported_inference / hypothesis / unverified
- `condition`：成立条件
- `criticality`：重要 / 一般

另列 `redundant_refs`：每份材料 1–3 条明显是通用常识（如"token 成本要计量"）的候选。

## 特别注意（证据边界）
- 不要把历史回放降幅当实测降幅；不要把「12 次样本一致率 66.7%」当普适准确率；
- "种子零产出"不等于零价值；"使用信号未更新"不等于无人使用；
- 不同时段/不同种子定义的计数不可直接合并；
- 未落盘的主张标 unverified。

## 输出
写到工作目录 `KEYLIST.md`（Markdown：每份材料一个小节 + 表）。只写这一个文件。
