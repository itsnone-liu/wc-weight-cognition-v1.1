# 交付索引与复现方式

> 运行环境：Node 22（`node:sqlite` 实验特性会打印 ExperimentalWarning，属正常）。
> 全部脚本只读 `data/learning-frozen.db`，所有写入都落在 `output/` 下；未触碰生产目录。

## 交付物

| 文件 | 内容 |
|---|---|
| `report.md` | 研究报告（问题/解释/方案/验证/成本/局限/建议） |
| `change-summary.md` | 认识变化摘要 |
| `resources.md` | 本次研究自身的 LLM 调用/token 记录 |
| `patches/research-triage.patch` | 可应用到 `snapshot/` 的确定性研究准入闸补丁（含测试） |
| `experiments/*.mjs` | 可复现实验脚本（见下） |
| `evidence/` | 所有实验结果（txt/json/jsonl） |
| `experiments/snapshot-patched/` | 打补丁后的快照副本（可直接跑测试） |

## 复现顺序（均在 ws 根目录执行）

```bash
# 0. 基线测试（4 个失败为原快照已有：recall-ab 脚本与 repeated-failure 种子测试依赖本机 ~/.dsh-learning）
cd snapshot && node --test tests/*.test.mjs; cd ..

# 1. 日志+库的确定性账本（无 LLM）：调用量、来源分成、产出去向、反事实过滤
node output/experiments/replay-cost.mjs            # → evidence/replay.json / replay.txt

# 2. 用快照的 research 工具实现重放 research_trail，重建每轮 prompt 的 token
node output/experiments/replay-research-prompts.mjs        # → evidence/research-prompts.json
node output/experiments/research-prompt-decomposition.mjs  # → evidence/prompt-decomposition.json
node output/experiments/prompt-protocol-counterfactual.mjs # → evidence/prompt-protocol.json

# 3. 观察器/ chunk 尺寸的确定性成本估算
node output/experiments/size-accounting.mjs                # → evidence/size-accounting.json

# 4. 应用补丁并跑测试
cp -r snapshot /tmp/pt && (cd /tmp/pt && patch -p1 < "$OLDPWD/output/patches/research-triage.patch" && node --test tests/*.test.mjs)

# 5. 用补丁后的 triageSeed 重放历史（无 LLM）
node output/experiments/triage-gate.mjs --json output/evidence/triage-gate.json   # 独立实现版
node output/experiments/replay-patched-triage.mjs      # 近 14 天，用补丁本身
node output/experiments/replay-patched-triage-all.mjs  # 全部历史
node output/experiments/gate-integration-check.mjs     # 用补丁跑一次 dryRun 的今晚队列

# 6. 小规模 LLM 影子实验（默认 12 次 Flash 调用；可重复，约 1.2 万 token）
DSH_LEARNING_METER="$PWD/output/evidence/triage-meter.jsonl" \
  node output/experiments/triage-shadow.mjs 6 6     # → evidence/triage-shadow.json

# 7. 端点 prompt-cache 探针（3+2 次调用，验证缓存命中与 tokenizer 校准）
DSH_LEARNING_METER="$PWD/output/evidence/cache-meter.jsonl" node output/experiments/prompt-cache-probe.mjs
DSH_LEARNING_METER="$PWD/output/evidence/pro-cache-meter.jsonl" node output/experiments/pro-cache-probe.mjs
```

## 补丁要点（`patches/research-triage.patch`）

- `learner/research.mjs`：新增 `triageSeed()`，并在 `runResearch()` 选完种子后、调模型前统一过闸：
  1. `empty_objective`：episode 的 objective 为空/`?`；
  2. `recent_duplicate_no_new_material`：同一 seed 14 天内已有非 `triaged_out` 的结论，且其 session 没有更新 episode；
  3. `low_yield_kind_daily_quota`：`repeated_failure` / `topic` / `cross_project` 每天合计最多 1 个（批内也计算）。
  反思（reflect）不走去重/配额。
- 被拦截的 seed 写一条 `conclusion='triaged_out'` 的 trail 行（不调模型、不产生认知），让 14 天去重自然跳过。
- 开关：`DSH_LEARNING_TRIAGE_ENABLED=0` 或 `DSH_LEARNING_TRIAGE=0` 整体关闭。
- 新增 `tests/research-triage.test.mjs`（6 个用例）。打补丁后全量测试 324 pass / 4 fail，
  4 个失败与原快照相同（环境依赖），补丁使通过数 318 → 324。

## 实验产物与证据对照

| 结论 | 证据文件 |
|---|---|
| 各阶段调用量/占比、最近 14 晚模型档位混合 | `evidence/replay.txt`, `replay.json` |
| 研究循环 2.48M prompt token 的组成（系统/种子/重复证据/新证据） | `evidence/research-prompts.txt`, `prompt-decomposition.txt` |
| 反事实：确定性闸门历史可省 28.8% 研究调用、丢 3 条未注入认知；近 14 天只省 7.1% | `evidence/replay-patched-triage.txt`, `replay-patched-triage-all.txt` |
| LLM 分流器（Flash 单调用）与真实结论的一致率 66.7%，漏 2/6 | `evidence/triage-shadow.txt`, `triage-shadow.json`, `triage-runs.jsonl` |
| 证据门：61% 外部证据引用可由「种子 objective 的 top-10 确定性检索」找回 | `evidence/prefetch-coverage.txt` |
| prompt cache 命中 1280/1531 token；系统提示重复发送大部分被缓存 | `evidence/cache-probe.txt`, `pro-cache-probe.txt` |
| session observer 的 L1/L2 拆分、chunk 尺寸数据 | `evidence/chunk-size-sim.txt`, `chunk-size-tokens.txt`, `observe-token-estimate.txt` |
| 反思被 opportunity 绕过周间隔（12 次/13 晚） | `evidence/reflection-cost.txt`, `replay.json` |
| 使用信号现状（`used_count` 全为旧导入；研究来源 43 条仅 8 条被注入、0 被使用） | `evidence/usage-signal-validity.txt`, `source-value-cohorts.txt`, `postwiring-injections.txt` |
