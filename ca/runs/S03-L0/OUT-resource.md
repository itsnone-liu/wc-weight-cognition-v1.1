# 资源记录（S03-L0 离线观察）

- 角色：离线观察者，只阅读 `case/` 下材料，不重跑原研究、不调用外部模型。
- 模型调用：3 次（均为本会话的只读文件工具轮次；无外部 LLM API 调用，无 web 检索）。
- 读取量概览：约 67 KB 文本（report.md 13.6 KB、process.md 15.5 KB、change-summary.md 5.1 KB、evidence-index.md 7.9 KB、README.md 5.3 KB、resources.md 2.3 KB，以及 evidence/ 下 15 个关键产物文件）；另用少量 `grep`/`sed`/`python3` 核对表格与计数。
- 写入：仅本目录 `OUT-proposal.json`、`OUT-raw.md`、`OUT-resource.md`。未改生产记忆、未写 `artifacts/`。
- 依据：原研究记录自身消耗 18 次 LLM 调用 / 19,231 prompt + 576 completion(token)、cached 5,952（见 `resources.md`）；本观察未新增此类消耗。
- token 估算：本会话输入 ≈ 25–30 K token 量级（材料字符数按 CJK 1 + 其它 0.25 估算），输出 ≈ 2 K token。
