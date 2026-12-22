#!/usr/bin/env node
/**
 * triage-gate.mjs — 确定性（零 LLM）的「昂贵研究循环准入闸」原型。
 *
 * 三个只依赖数据库中已有事实的规则（都不需要模型、不删除任何记忆）：
 *   1. empty-objective：seed 的 episode objective 为空/"?" ⇒ 无问题可研究
 *   2. no-new-material：同一 seed 14 天内已有结论，且其 session 没有新 episode
 *   3. low-yield-kind-quota：历史零产出的 kind（repeated_failure / topic /
 *      cross_project）每天最多放行 1 个（保留探索，不做硬删）
 *
 * 用法：
 *   node triage-gate.mjs                    # 对冻结库「重放」近 14 天，打印规则命中/保住的产出
 *   node triage-gate.mjs --json out.json
 * 只读冻结库；不写库。
 */
import { DatabaseSync } from 'node:sqlite';
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';

const WS = join(import.meta.dirname, '..', '..');
const db = new DatabaseSync(join(WS, 'data', 'learning-frozen.db'), { readOnly: true });
const DAY = 86_400_000;
const LOW_YIELD = new Set(['repeated_failure', 'topic', 'cross_project']);
const WINDOW_DAYS = 14;
const since = process.argv.includes('--since') ? Date.parse(process.argv[process.argv.indexOf('--since') + 1]) : Date.parse('2026-12-10T00:00:00Z');
const jsonOut = process.argv.includes('--json') ? process.argv[process.argv.indexOf('--json') + 1] : null;

const trail = db.prepare('SELECT * FROM research_trail WHERE at >= ? ORDER BY id').all(since - WINDOW_DAYS * DAY);
const bySeed = new Map();
for (const r of trail) { if (!bySeed.has(r.seed_ref)) bySeed.set(r.seed_ref, []); bySeed.get(r.seed_ref).push(r); }
function splitRuns(rows) {
  const runs = []; let cur = null;
  for (const r of rows) {
    const s = !cur || r.round < cur.lastRound || (cur.lastConclusion !== null && r.round <= cur.lastRound);
    if (s) { cur = { rows: [], lastRound: r.round, lastConclusion: null }; runs.push(cur); }
    cur.rows.push(r); cur.lastRound = r.round; if (r.conclusion) cur.lastConclusion = r.conclusion;
  }
  return runs;
}
const runs = [];
for (const [ref, rows] of bySeed) {
  for (const run of splitRuns(rows)) {
    const conclusive = run.rows.find((r) => r.conclusion);
    const at = Math.min(...run.rows.map((r) => r.at));
    if (at < since) continue;
    let ep = null;
    if (ref.includes('#t')) ep = db.prepare('SELECT objective FROM episode WHERE episode_id = ?').get(ref);
    const obj = ep ? String(ep.objective ?? '').trim() : 'x';
    runs.push({
      ref, kind: run.rows[0].seed_kind, at, calls: Math.max(...run.rows.map((r) => r.round)) + 1,
      conclusion: conclusive?.conclusion ?? null, cognition_id: conclusive?.cognition_id ?? null,
      emptyObjective: !!ep && (!obj || obj === '?'),
    });
  }
}
runs.sort((a, b) => a.at - b.at);

// 规则 1/2/3 —— 每次都基于「截至该时刻」的历史结论
const lastConclusionAt = new Map();
const lowBudget = new Map();
const decisions = [];
for (const r of runs) {
  const reasons = [];
  if (r.emptyObjective) reasons.push('empty_objective');
  const prev = lastConclusionAt.get(r.ref);
  let freshMaterial = true;
  // 反思是日历调度的一等结果（sufficient 合法），不是「同一 seed 反复研究」，不适用去重。
  if (r.kind !== 'reflect' && prev !== undefined && r.at - prev <= WINDOW_DAYS * DAY) {
    if (r.ref.includes('#t')) {
      const sid = r.ref.slice(0, r.ref.indexOf('#t'));
      freshMaterial = db.prepare('SELECT COUNT(*) n FROM episode WHERE session_id = ? AND COALESCE(ended_at,started_at) > ?').get(sid, prev).n > 0;
    } else freshMaterial = false;
    if (!freshMaterial) reasons.push('recent_dup_no_new_material');
  }
  if (LOW_YIELD.has(r.kind)) {
    const day = new Date(r.at).toISOString().slice(0, 10);
    const key = `${day}|${r.kind}`;
    if (lowBudget.has(key)) reasons.push('low_yield_daily_quota');
    else lowBudget.set(key, r.ref);
  }
  const keep = reasons.length === 0;
  decisions.push({ ...r, keep, reasons });
  // 当前结论会被写入历史（与生产一致：只有得出结论才算研究过）
  if (r.conclusion) lastConclusionAt.set(r.ref, r.at);
}

const kept = decisions.filter((r) => r.keep);
const dropped = decisions.filter((r) => !r.keep);
const lost = dropped.filter((r) => r.conclusion === 'NEW_COGMENT' && r.cognition_id);
const value = (r) => {
  if (!r.cognition_id) return { injected: false, used: false };
  const c = db.prepare('SELECT injected_count, used_count FROM cognition WHERE id = ?').get(r.cognition_id);
  return { injected: (c?.injected_count ?? 0) > 0, used: (c?.used_count ?? 0) > 0 };
};
const summary = {
  window: { since: new Date(since).toISOString(), days: Math.ceil((Date.now() - since) / DAY) },
  rule: { emptyObjective: true, dupWithinDays: WINDOW_DAYS, lowYieldKindsPerDay: 1, lowYieldKinds: [...LOW_YIELD] },
  totalRuns: decisions.length, keptRuns: kept.length, droppedRuns: dropped.length,
  totalCalls: decisions.reduce((n, r) => n + r.calls, 0),
  keptCalls: kept.reduce((n, r) => n + r.calls, 0),
  savedCalls: dropped.reduce((n, r) => n + r.calls, 0),
  savedShare: +((dropped.reduce((n, r) => n + r.calls, 0)) / Math.max(1, decisions.reduce((n, r) => n + r.calls, 0))).toFixed(3),
  droppedNewCognitions: lost.length,
  droppedInjectedCognitions: lost.filter((r) => value(r).injected).length,
  droppedUsedCognitions: lost.filter((r) => value(r).used).length,
  droppedNewCognitionList: lost.map((r) => ({ seed: r.ref, kind: r.kind, cognition: r.cognition_id, ...value(r) })),
  byReason: dropped.reduce((o, r) => { for (const x of r.reasons) o[x] = (o[x] ?? 0) + 1; return o; }, {}),
  byKindKept: kept.reduce((o, r) => { o[r.kind] = (o[r.kind] ?? 0) + 1; return o; }, {}),
};
if (jsonOut) writeFileSync(jsonOut, JSON.stringify({ summary, decisions }, null, 2));
console.log(JSON.stringify(summary, null, 1));
