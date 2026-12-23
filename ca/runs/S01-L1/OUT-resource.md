# 资源记录（L1 学习任务）

## 本会话自身的模型调用

- 单次会话内完成，无子代理、无外部模型调用、无网络检索。
- 平台未提供本次会话的 token 计量，tokens 不可统计。

## 读过的材料（仅本目录）

- `README.md`、`report.md`、`change-summary.md`、`process.md`、`evidence-index.md`、`resource-usage.md`
- `artifacts/evidence/`：`analysis.json`、`cost-model.json`、`research-replay.json`、`units.json`（用脚本聚合，未全量展开 102KB 细节）
- `artifacts/experiment/`：`observe-chunk6000/11000/12000/oversized.json`、4 个 `meter-*.jsonl`、`run-*.stdout/stderr`
- `artifacts/scripts/`：`analyze.mjs`、`units.mjs`、`cost-model.mjs`、`research-replay.mjs`、`experiment-observer.mjs`、`experiment-oversized.mjs`
- `artifacts/prototype-changes.patch`、`artifacts/.gitignore`

## 本地操作

- 只读核对 + 10 余次本地 Python/JSON 聚合（复算调用数、字符数、缓存命中率、grouped/tiny 占比、round-2 边际产出）。
- 写入：`OUT-proposal.json`、`OUT-resource.md`（均在本次工作目录内）。未修改任何生产记忆或 artifacts。

## 研究本身的资源（供对照，非本会话消耗）

- 原研究报告记录：4 个实验 arm 共 29 次模型调用，109,573 tokens（prompt 96,856 / completion 12,717 / cached 32,064），模型为 deepseek-v4.1-flash-1214；另加确定性脚本与 322×2 测试（未知 token 计）。
- 原研究自身过程 trace：103 步，累计 in≈173,806 / out≈256,849 tokens（来自 `process.md` 的 step usage 汇总，非本会话消耗）。
