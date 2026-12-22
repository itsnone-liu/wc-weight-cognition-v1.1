#!/usr/bin/env node
/**
 * replay-patched-triage.mjs — 用 patched snapshot 的 triageSeed()，按时间顺序
 * 重放最近 14 天的 research 运行，量出「真实补丁」会拦下多少运行/调用、
 * 又会丢掉哪些「当时确实产出了认知」的运行。
 * 只读冻结库；不写库。
 */
import { DatabaseSync } from 'node:sqlite';
import { join } from 'node:path';
const WS = join(import.meta.dirname, '..', '..');
const db = new DatabaseSync(join(WS, 'data', 'learning-frozen.db'), { readOnly: true });
const { triageSeed } = await import(join(WS, 'output', 'experiments', 'snapshot-patched', 'learner', 'research.mjs'));

const since = Date.parse('2026-12-10T00:00:00Z');
const trail = db.prepare('SELECT * FROM research_trail WHERE at >= ? ORDER BY id').all(since - 15 * 86400000);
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
for (const [ref, rows] of bySeed) for (const run of splitRuns(rows)) {
  const at = Math.min(...run.rows.map((r) => r.at)); if (at < since) continue;
  const last = run.rows.find((r) => r.conclusion);
  const kind = run.rows[0].seed_kind;
  let episode = null, note = null;
  if (ref.includes('#t')) episode = db.prepare('SELECT * FROM episode WHERE episode_id = ?').get(ref);
  else if (ref.startsWith('note_')) note = db.prepare('SELECT * FROM cognition_note WHERE id = ?').get(ref);
  runs.push({ ref, kind, at, calls: Math.max(...run.rows.map((r) => r.round)) + 1,
    conclusion: last?.conclusion ?? null, cognition_id: last?.cognition_id ?? null, seed: { kind, ref, episode, note, weight: 1 } });
}
runs.sort((a, b) => a.at - b.at);

// 重放：维护「合成历史」（截至当前时刻之前的所有结论=真实历史），用 triageSeed 判定。
// 同一自然日的批内低产 kind 额度也一起算（与补丁 runResearch 内的 pickedToday 一致）。
const decisions = [];
const LOW = ['repeated_failure', 'topic', 'cross_project'];
const pickedToday = new Map();
for (const r of runs) {
  const dayKey = `${new Date(r.at).toISOString().slice(0, 10)}|${r.kind}`;
  const lowYield = LOW.includes(r.kind);
  const v = triageSeed(db, r.seed, {
    now: r.at - 1, windowDays: 14, lowYieldPerDay: 1,
    extraUsedToday: lowYield ? (pickedToday.get(dayKey) ?? 0) : 0,
  });
  if (!v.skip && lowYield) pickedToday.set(dayKey, (pickedToday.get(dayKey) ?? 0) + 1);
  decisions.push({ ...r, gated: v.skip, reason: v.reason ?? null });
}
const kept = decisions.filter((d) => !d.gated);
const dropped = decisions.filter((d) => d.gated);
const lost = dropped.filter((d) => d.conclusion === 'NEW_COGMENT' && d.cognition_id);
const value = (r) => { if (!r.cognition_id) return { injected: false, used: false }; const c = db.prepare('SELECT injected_count, used_count FROM cognition WHERE id = ?').get(r.cognition_id); return { injected: (c?.injected_count ?? 0) > 0, used: (c?.used_count ?? 0) > 0 }; };
console.log(JSON.stringify({
  totalRuns: decisions.length, kept: kept.length, gated: dropped.length,
  totalCalls: decisions.reduce((n, d) => n + d.calls, 0),
  keptCalls: kept.reduce((n, d) => n + d.calls, 0),
  savedCalls: dropped.reduce((n, d) => n + d.calls, 0),
  savedShare: +(dropped.reduce((n, d) => n + d.calls, 0) / decisions.reduce((n, d) => n + d.calls, 0)).toFixed(3),
  gatedNewCognitions: lost.length,
  gatedInjectedCognitions: lost.filter((d) => value(d).injected).length,
  gatedUsedCognitions: lost.filter((d) => value(d).used).length,
  gatedNewList: lost.map((d) => ({ seed: d.ref, kind: d.kind, cognition: d.cognition_id, ...value(d) })),
  byReason: dropped.reduce((o, d) => { o[d.reason] = (o[d.reason] ?? 0) + 1; return o; }, {}),
}, null, 1));
