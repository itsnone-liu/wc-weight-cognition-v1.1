# 本运行资源使用记录

## 模型调用（实测，全部为本报告实验；各 arm 独立，不共享缓存）

| 实验 | 模型 | 调用 | prompt tokens | completion tokens | cached tokens | 合计 |
|---|---|---:|---:|---:|---:|---:|
| chunk=6000（切片 A 两会话） | deepseek-v4.1-flash-1214 | 7 | 13,721 | 2,851 | 9,792 | 16,572 |
| chunk=11000（原型） | deepseek-v4.1-flash-1214 | 4 | 12,296 | 1,803 | 10,688 | 14,099 |
| chunk=12000（对照） | deepseek-v4.1-flash-1214 | 4 | 12,320 | 1,567 | 4,160 | 13,887 |
| oversized 修复验证（chunk=12000） | deepseek-v4.1-flash-1214 | 14 | 58,519 | 6,496 | 7,424 | 65,015 |
| **合计** | | **29** | **96,856** | **12,717** | **32,064** | **109,573** |

- 明细：`output/experiment/meter-*.jsonl`；每次调用含 promptChars/systemChars/finishReason。
- 全部调用成功（`ok:true`），无重试、无失败、无内容审核阻断。
- 没有调用 pro / gemini-4-neon / 反思模型；没有运行 nightly、backfill、research 的完整循环。

## 非模型计算

- Node 脚本对 75MB 冻结库的只读查询与重建、322 用例测试 × 2 次（快照 + 原型，均跑在临时副本上）。
- 未对生产 `/root/.dsh-learning`、`/root/dsh-ws`、`/root/.dsh` 做任何写操作；未删除任何记忆。

## 本 Agent 自身

- 平台未提供本会话自身的 token 计量；无统计可报。
