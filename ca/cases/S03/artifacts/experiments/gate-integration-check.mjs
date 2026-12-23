#!/usr/bin/env node
/**
 * gate-integration-check.mjs — 用 patched snapshot 跑一次 runResearch（dryRun 模式：
 * selectSeeds + triage 闸 + 不调模型、不写库），看今晚真实的 seed 队列有多少被
 * 零成本挡掉。在 work.db 的副本 gate-check.db 上跑，seed 采样用固定 day。
 */
import { copyFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
const WS = join(import.meta.dirname, '..', '..');
const PATCHED = join(WS, 'output', 'experiments', 'snapshot-patched');
const DB = join(WS, 'output', 'experiments', 'gate-check.db');
copyFileSync(join(WS, 'data', 'learning-frozen.db'), DB);
process.env.DSH_LEARNING_DB = DB;
process.env.DSH_LEARNING_HOME = join(WS, 'output', 'experiments');
const { openStore } = await import(join(PATCHED, 'store', 'db.mjs'));
const { runResearch, selectSeeds, triageSeed } = await import(join(PATCHED, 'learner', 'research.mjs'));
const { config } = await import(join(PATCHED, 'config.mjs'));
const db = openStore(DB);
const day = '2026-12-22';
const seeds = selectSeeds(db, { n: 6, openPercent: config.researchOpenSampleRatio, day, respectHistory: true, foreignSeeds: config.researchForeignSeeds, noteSeeds: config.researchNoteSeeds });
const verdicts = seeds.map((s) => {
  const v = triageSeed(db, s, { now: Date.now(), windowDays: config.researchTriage.windowDays, lowYieldPerDay: config.researchTriage.lowYieldPerDay, lowYieldKinds: config.researchTriage.lowYieldKinds });
  return { ref: s.ref.slice(0, 60), kind: s.kind, gated: v.skip, reason: v.reason ?? null };
});
// 再用 dryRun 走一遍 runResearch，验证 stats.triaged 与不调模型
const stats = await runResearch(db, config, { seeds: 6, dryRun: true, day, completeFn: async () => { throw new Error('must not call model in dryRun'); } });
console.log(JSON.stringify({ day, selected: seeds.length, verdicts, statsTriaged: stats.triaged, dryRunCalls: stats.calls }, null, 1));
