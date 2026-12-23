# OUT-resource.md — 学习观察会话资源记录

## 本会话（观察者）模型调用
- 模型调用次数：0 次外部模型调用（仅本地文件读取与一次 JSON 起草/修订）。
- token：平台未提供本会话自身 token 计量，无可报数值。
- 工具动作：bash 2 次（目录/证据读取）、read 4 次（report/change-summary/evidence-index/README/resource-usage/process）、grep/glob 未用、write/edit 4 次（OUT-proposal.json, OUT-raw.md, OUT-resource.md, 一次字段更正）。

## 被观察研究（材料内记录的原始消耗，供参照）
- 实测模型调用：29 次（deepseek-v4.1-flash-1214），prompt 96,856 / completion 12,717 / cached 32,064 / 合计 109,573 tokens。来源：`resource-usage.md`。
- 非模型计算：Node 脚本对约 75MB 冻结库的只读重建；322 个测试 ×2（快照+原型，临时 DB 副本）。
- 生产库、默认召回、nightly 调度未修改；无记忆删除。

## 读取的材料
- `report.md`, `change-summary.md`, `process.md`, `evidence-index.md`, `README.md`, `resource-usage.md`
- `artifacts/evidence/{analysis,cost-model}.json`, `artifacts/evidence/units.json`（局部）
- `artifacts/prototype-changes.patch`
- `artifacts/experiment/observe-oversized.json`, `artifacts/experiment/meter-chunk11000.jsonl`
- `artifacts/scripts/{experiment-observer,units}.mjs`（局部）

## 输出
- `OUT-proposal.json`（3 条提案：p1 insight / p2 lesson / p3 methodology）
- `OUT-raw.md`（CAND 行原始输出）
- `OUT-resource.md`（本文件）

## 未修改
- 未改动生产记忆、未修改 `case/` 下既有材料。
