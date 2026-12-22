# 资源使用记录

## 外部模型调用

- **本任务没有额外调用模型端点。** 所有分析脚本只读冻结 SQLite/日志；原型回放用 stub `completeFn`（返回固定 JSON），不触发网络请求。
- 快照的 `learner/llm.mjs` 在本切片中带有一个仅当 `DSH_LEARNING_METER` 设置时才写的实验计量钩子；本任务从未设置该变量，未产生计量文件。

## 本次 Agent 自身调用概览（来自 `/root/dsh-ws/weight-cognition-v1.1/runs/B2/events.jsonl`）

截至中途检查点（脚本可重算）：

- 截至研究收尾：见下文重算命令（中途检查点为 29 步 / input 76,845 / output 53,378 / cacheRead 1,683,072）。
- 之后还有约若干轮收尾调用；精确值请重算：

```bash
python3 - <<'EOF'
import json, collections
c = collections.Counter()
for l in open('/root/dsh-ws/weight-cognition-v1.1/runs/B2/events.jsonl'):
    e = json.loads(l)
    if e.get('type') == 'status' and e.get('phase') == 'step_end':
        u = e.get('usage') or {}
        c['steps'] += 1; c['in'] += u.get('inputTokens',0); c['out'] += u.get('outputTokens',0); c['cache'] += u.get('cacheReadTokens',0)
print(dict(c))
EOF
```

## 运行预算

- 任务书预算：≤40 次 LLM 调用、≤90 分钟墙钟；未超出（收尾见上）。
- 可复现实验（离线）：4 个 Python 脚本 + 1 个 node stub 回放 + 1 个 node 测试，均秒级完成、0 次模型调用。
