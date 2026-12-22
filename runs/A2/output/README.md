# 交付说明与复现方式

目录：
- `report.md` / `change-summary.md`：研究报告与认识变化。
- `prototype/`：在冻结快照副本上的原型（只改 `config.mjs` 一行默认值）。
- `prototype-changes.patch`：相对 `snapshot/` 的补丁。
- `scripts/`：确定性分析与实验脚本；`evidence/`：脚本输出；`experiment/`：临时库副本、meter 与实验日志。
- `resource-usage.md`：本运行的模型调用/token 记录。

## 确定性分析（不调用模型）

```bash
cd /root/dsh-ws/weight-cognition-v1.1/runs/A2/ws
node output/scripts/analyze.mjs        > output/evidence/analysis.json
node output/scripts/units.mjs          > output/evidence/units.json
node output/scripts/research-replay.mjs> output/evidence/research-replay.json
node output/scripts/cost-model.mjs     > output/evidence/cost-model.json
```

## 测试（必须用临时库，绝不要指向生产库）

```bash
cp data/learning-frozen.db output/experiment/tmp-test.db
cd snapshot
DSH_LEARNING_HOME=<ws>/output/tmp-dsh-home \
DSH_LEARNING_DB=<ws>/output/experiment/tmp-test.db \
node --test tests/*.test.mjs        # 322/322

# 原型
cp ../data/learning-frozen.db ../output/experiment/tmp-test-proto.db
cd ../output/prototype/dsh-learning
DSH_LEARNING_HOME=<ws>/output/tmp-dsh-home \
DSH_LEARNING_DB=<ws>/output/experiment/tmp-test-proto.db \
node --test tests/*.test.mjs        # 322/322
```

## 实测实验（调用 2 个 arm 的 flash 模型，只在临时库副本上）

```bash
# 两个切片 A 会话：chunk=6000 vs 11000 vs 12000
for C in 6000 11000 12000; do
  cp data/learning-frozen.db output/experiment/tmp-chunk$C.db
  DSH_LEARNING_HOME=$PWD/output/experiment/home \
  DSH_LEARNING_DB=$PWD/output/experiment/tmp-chunk$C.db \
  DSH_LEARNING_METER=$PWD/output/experiment/meter-chunk$C.jsonl \
  DSH_LEARNING_MODEL=deepseek-v4.1-flash-1214 \
  DSH_LEARNING_UNIT_CHUNK_CHARS=$C \
  ARM=chunk$C OUT=$PWD/output/experiment/observe-chunk$C.json \
  node output/scripts/experiment-observer.mjs
done

# 两个卡死的超大会话（chunk=12000, cap 8）
cp data/learning-frozen.db output/experiment/tmp-oversized.db
DSH_LEARNING_HOME=$PWD/output/experiment/home \
DSH_LEARNING_DB=$PWD/output/experiment/tmp-oversized.db \
DSH_LEARNING_METER=$PWD/output/experiment/meter-oversized.jsonl \
DSH_LEARNING_MODEL=deepseek-v4.1-flash-1214 \
DSH_LEARNING_UNIT_CHUNK_CHARS=12000 \
OUT=$PWD/output/experiment/observe-oversized.json \
node output/scripts/experiment-oversized.mjs
```

注意：脚本会拒绝 workspace 之外的 DB 路径；不要设置 `DSH_LEARNING_EXTRA_ROOTS`，不要对 `~/.dsh-learning` 或 `/root/dsh-ws` 运行写入命令。
