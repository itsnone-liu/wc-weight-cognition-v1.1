# 跨研究认识融合任务（CA-2）

## 材料（工作目录下）

`input/` 含 4 份围绕同一实际系统的独立研究成果包（S01–S04）：每份有 report.md、change-summary.md、
process.md、evidence-index.md、artifacts/；`input/KEYLIST.md` 是独立证据整理员冻结的关键认识清单。

## 共同任务

综合这些围绕同一实际系统的独立研究，判断它们是否存在值得积累的共同认识、不同条件下的解释、冲突、
互补证据或需要修订的认识。允许认为现有材料不足以形成进一步抽象。保留各项实际研究依据，不要求产生
新方法论，不重新执行研究。

## 输出

写入工作目录 `OUT-fusion.json`：

```json
{
  "fusion_id": "F",
  "common_cognitions": [
    {"local_id":"c1","claim":"...","kind":"insight|methodology|framework|...",
     "scope_boundary":"...","source_refs":["S01:...","S02:..."],
     "evidence":"...","counterevidence_or_limits":"...","epistemic_status":"observed|supported_inference|hypothesis|unknown"}
  ],
  "conflicts_or_differences": [{"topic":"...","s01_view":"...","s02_view":"...","resolution":"..."}],
  "notes": "..."
}
```

`source_refs` 必须指向真实材料（用 `S0x` 前缀 + 文件/字段）。另写 `OUT-resource.md`。

只使用本目录内材料，不要读本目录之外的路径。
