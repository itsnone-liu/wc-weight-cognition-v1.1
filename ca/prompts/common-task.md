# 学习任务（共同任务书）

你将获得一次已经完成的实际研究记录、相关证据与既有认知。请按指定学习策略处理这些材料，形成对后续工作有价值的认识成果及必要的记忆组织提案。你不是重新执行这项研究的研究员，不需要重新调用外部模型或重复原始实验。可以查阅提供的真实研究材料和证据索引以核对认识。可以保留不确定性，可以没有新的认识。仅输出到本次工作目录，不修改生产记忆。交付认识提案、证据引用和简要资源记录。

## 材料

工作目录：<<CASE_DIR>>
- `report.md`：该项研究的研究报告
- `change-summary.md`：认识变化摘要（如有）
- `process.md`：按时间排序的研究过程（工具调用与步骤用量）
- `evidence-index.md`：证据索引（source_id → 文件）
- `artifacts/`：可验证产物（脚本、数据、补丁等）

## 输出格式

把认识提案写入工作目录的 `OUT-proposal.json`（统一提案接口，供评审映射）。如果你所用学习策略
原有输出格式不同（例如 CAND 行），可同时保留原始输出在 `OUT-raw.md`。字段不够时可留空，不得编造：

```json
{
  "case_id": "<<CASE_ID>>",
  "proposals": [
    {
      "local_id": "p1",
      "action": "CREATE|LINK|REVISE|MERGE|NONE",
      "target_existing_ids": [],
      "claim": "实际认识的具体内容",
      "kind": "env_fact|lesson|insight|methodology|procedure|framework|other",
      "origin": "model_prior|experience|inference|mixed|unknown",
      "epistemic_status": "observed|supported_inference|hypothesis|unknown",
      "scope_boundary": "适用系统、条件和局限",
      "source_refs": ["索引中真实 source_id"],
      "counterevidence_or_limits": "反例、限制或未知事项",
      "related_proposals": []
    }
  ],
  "notes": "简短说明或没有新增认识的原因"
}
```

- `source_refs` 必须是 `evidence-index.md` 中真实存在的 source_id。
- 没有值得新增的认识时，`proposals` 可以是空数组或只做 LINK/REVISE。
- 另写 `OUT-resource.md` 简短资源记录（模型调用次数、token 概览，如可统计）。
