# 回读记录（OUT-readback）

## 结论先说

回读了 `full/` 下的过程材料与全部证据/实验/脚本产物。报告与摘要的主结论（chunk 路径是成本主因、11000 重建 -41% 调用、cap 造成停摆、research 产出率按 seed 类型分化）在原始证据中成立；但回读发现了几处报告没有说清或与原始材料冲突的地方，其中两处影响上线决策：**11000 臂有一次 `finishReason=length` 的输出截断**，以及**报告把“69 个本可直读”与实际阈值 11000 只翻转 45 个 unit 混写了**。另有若干计数/归属不一致。

## 实际回读了什么，为什么

初始只读了 `case/` 的 report、change-summary、evidence-index、README。报告里有若干关键数字无法仅凭摘要核查（例如 93% 的构成、1668→984 的分母、69/197 的定义、40 次空转、`unitMaxCaps` 行为），且 evidence-index 指向完整过程材料，因此打开 `full/` 回读：

| 文件 | 为什么回读 | 发现/核实 |
|---|---|---|
| `full/process.md` | 确认实验顺序、是否有被报告省略的失败或重做（尤其 pre-check 原型反复） | 确认 pre-check 原型曾因 2 个测试冲突被回退；最终方案只改 chunk 默认值（step 70–72、79）。`process.md` 自身的综合结论仍沿用报告的 69/197 口径。 |
| `full/resource-usage.md` | 核对 29 次实测调用的 token 与是否包含生产调用 | 29 次为 4 个实验臂，合计 109,573 tokens；不含生产 nightly。 |
| `full/artifacts/evidence/units.json` | 核查 302 unit、93%、`tiny_group` 占比、direct/chunked 的 learn_state 分布 | 核实 total 302/1546/1538 与 chunked 1433（93.2%）。**但**：chunked grouped unit 中 7–10 session 的为 105/197（53.3%），10-session 的 102/197（51.8%），**都不到报告 §5.5 说的“60% 以上”**；direct unit 97/105 是 nothing、仅 7 understood，提示 direct 产出可能不同（报告未讨论）。 |
| `full/artifacts/evidence/cost-model.json` | 核对 6000→11000 的调用/字符/直接 unit 数 | 核实 1668→984、9598124→8462079、105→150；但 105→150 是 **+45**，不是 69。13000 才是 174。 |
| `full/artifacts/evidence/research-replay.json`、`analysis.json` | 核对 557 次调用、42 NEW、78.5%、按 seed 类型 | 全部核实；另得 active 近似重复对 28 个（>0.6），但报告中“289 条中 29 条（10%）”在 evidence JSON 里没有对应输出。 |
| `full/artifacts/experiment/observe-*.json`、`meter-*.jsonl`、`run-*.stdout/stderr` | 核对实测调用/token、产出、是否截断、`unitCapped` | 核实 7/4/4/14 次调用与 token 合计（16,572 / 14,099 / 13,887 / 65,015）。**发现 `meter-chunk11000.jsonl` 第 1 条 `finishReason:"length"`，completionTokens=700**；同输入在 12000 臂 `stop`、completion=476。11000 臂因此只有 5 条候选，6000/12000 各 6 条。报告写“无截断”，与原始 meter 冲突（若指“无 digest_truncated 内部事件”则需区分）。 |
| `full/artifacts/experiment/meter-oversized.jsonl` | 核实“14 次一次学完” | 核实 14 条、均 `ok:true`、0 截断；`observe-oversized.json` 的 `unitCapped=0`、learned 42/52 集。但注意：**超大会话实验用的是 chunk=12000**（`experiment-oversized.mjs` 与 README 命令），不是首选方案的 11000；报告 §3.3 与“chunk 提到 11000 后两者计划调用 7–8 次”的确定性结论混写，11000 下 8 次的那个没有余量。 |
| `full/artifacts/scripts/*.mjs` | 核对单位重建、成本模型、实验参数与“超限 unit 留到下一晚”的逻辑 | `units.mjs` 中 chunked 调用 = chunks+1（>9000 字符 notes 时另加深度层）；`cost-model.mjs` 有 L1 深度归约，故 1668 与 units 的 1538 差 130，两点口径差解释成立。`experiment-oversized.mjs` / `experiment-observer.mjs` 都硬编码会话集合并从环境变量取 chunkChars，README 对齐。 |
| `full/artifacts/prototype-changes.patch` | 确认原型确实只改一行 | 确认 `unitChunkChars 6000→11000` 一行。 |
| `full/report.md`、`change-summary.md`、`evidence-index.md`、`README.md` | 只需确认与 `case/` 的副本是否一致 | 用 `sha256sum` 确认**逐字节相同**，没有未同步的修订版；没有额外阅读其内容（hash 即证）。 |

没有回读：`full/` 中不存在的冻结库/日志/快照源码（`snapshot/`、`data/` 不在这个工作目录），因此生产日志里的“5 个 cap × 8 = 40 次调用”“12-17/12-18~21”只能引用报告，无法独立复核。`full/artifacts/.gitignore` 只按索引列出，未读内容。

## 报告里没有（或与报告计数不一致）的发现

1. **输出级截断（新、且直接影响上线）**：11000 臂 direct 调用 `finishReason=length`（completion 700）；报告/摘要的“无截断”只在“没有 `digest_truncated` 事件”意义上成立。11000 的收益正是把更多 unit 送进 direct，这一风险随 unit 变大而上升。
2. **“69 个本可直读”与 11000 的真实收益错配**：69 对应 ≤13000 字符，11000 只翻转 45 个 unit（105→150）；报告 §1.2 写“有 69 个本可以一次读完……把阈值提到 11000 后 direct 从 105 增至 150”，读者容易把 69 当 11000 的收益。
3. **§5.5 的 tiny_group 占比不到 60%**：7–10 session 的 grouped unit 为 105/197（53.3%），10-session 为 102/197（51.8%）。
4. **direct 与 chunked 的 learn_state 分布差异未讨论**：direct 97/105 是 nothing（且 direct 的 32 个 unit 是 1 集、32 个是 10 集短会话；短会话本身信息少），chunked 109/197 understood。这是选择偏差（大/小、grouped 与否），不能说明 direct 更差，但它是 Q01 的直接证据缺口。
5. **超大会话修复用的是 12000，不是 11000**：原型首选是 11000；11000 下两个会话计划调用为 8 和 7，“8”的那个没有 cap 余量。报告 §3.3 的“14 次学完”只在 12000 上实测。
6. **§3.3 与 §1 的停摆晚数不一致**：§1 是 0717b300 一晚 + 25533126 四晚（5 个 cap），§3.3 说“这两个会话各卡了 4–5 晚”。
7. **289/29 去重数字在证据文件中没有来源**（analysis.json 只给 activeNearDuplicatePairsOver06=28、research dupAnyPriorOver05=1）；该数字无法从交付证据复现。
8. **生产 token 计量缺失**再次被原始 meter 结构印证：meter 有 `promptTokens/completionTokens/cachedTokens/finishReason`，但只通过 `DSH_LEARNING_METER` 写到实验 jsonl，没有落库；“调用次数是唯一可靠账本”成立。

## 没改动的边界

只读回 `full/`，未执行研究中的任何脚本、未写生产库、未调用模型；没有把报告里的“研究建议”当作已验证事实。
