# 可复现实验

所有实验只读冻结材料，不联网、不改生产。

## 1. 成本与产出重算（已执行）

```bash
cd <工作目录>
python3 output/experiments/analyze_cost.py
```

- 输入：`data/learning-frozen.db`（sha256 7d0ca450…，与 shared 一致）、`data/learning-frozen.log`。
- 输出（写入 `output/evidence/`）：
  - `nightly_stage_calls.json` — 38 个 nightly 的阶段调用数（all / last30 / last10 / per_night）
  - `research_yield_by_kind.json` — 按种子类型的运行数、调用数、新认识数、产出率、每次新认识调用
  - `research_finding_round.json` — 新认识落在第几轮工具之后
  - `research_counterfactual.json` — 两种门控策略的回溯效果
  - `research_findings_status.json` — research 产出的认知现在的状态
  - `observe_funnel_last10.json`
  - `analyze_stdout.txt` / `analyze_stderr.txt`
- 口径说明：`research_trail` 的一行不总是对应一次 LLM 调用（工具调用行 `tool` 非空、结论行 `tool` 为空且 `conclusion` 非空）；脚本按"最大 round + 1"还原每个种子运行的 LLM 调用数；token 用 prompt 字符/3 估算，是**下界**（工具结果在 trail 里截断到 800 字符），报告中已标注。

## 2. 建议的前瞻验证（未执行，仅给出方法）

在隔离 home 的 nightly 上跑 2–4 周，A/B 两组：A=现行种子配额；B=仅停投历史 0 产出的 `topic`/`cross_project`（其余配额不变）。每晚记录 `DSH_LEARNING_METER` 的真实 prompt/completion token 与 `research_trail` 的新认识数，比较"总 token / 新认识"和关键认识保留度。该实验需要模型端点与写权限，本次未做（预算与隔离要求）。

## 3. 已有快照测试

```bash
cd snapshot && node --test tests/*.test.mjs   # 322 tests, 318 pass（4 fail 为既有环境依赖用例）
```
