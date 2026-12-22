#!/usr/bin/env node
/**
 * triage-shadow.mjs — 小规模 LLM 实验：在「昂贵的研究者循环」之前加一次便宜的
 * 单调用分流（Flash，1 次调用，只看 seed 本身），看它能否在历史种子上
 * 以远低于完整循环的成本，预测「完整循环是否会产出新认知」。
 *
 * 这是回溯影子实验：种子与结论取自冻结库中已完成的真实研究（ground truth），
 * 不重跑 pro 研究、不修改冻结库；只在 output/ 下写日志。
 *
 * 用法: DSH_LEARNING_METER=... node triage-shadow.mjs [nNew] [nNothing]
 */
import { DatabaseSync } from 'node:sqlite';
import { readFileSync, writeFileSync, mkdirSync, existsSync, copyFileSync, appendFileSync } from 'node:fs';
import { join } from 'node:path';
import { config } from '../../snapshot/config.mjs';
import { complete } from '../../snapshot/learner/llm.mjs';

const WS = join(import.meta.dirname, '..', '..');
const OUT = join(WS, 'output', 'evidence');
mkdirSync(OUT, { recursive: true });
const WORK = join(WS, 'output', 'experiments', 'work.db');
if (!existsSync(WORK)) copyFileSync(join(WS, 'data', 'learning-frozen.db'), WORK);
const db = new DatabaseSync(WORK);
const { renderSeedForTest } = await import(join(WS, 'snapshot', 'learner', 'research.mjs'));
const nNew = Number(process.argv[2] ?? 6), nNothing = Number(process.argv[3] ?? 6);

// 同一 seed 只保留最近一次有结论的 run；只用 session seed（可渲染）、非空 objective、近期
const rows = db.prepare(`
  SELECT * FROM research_trail
   WHERE conclusion IS NOT NULL AND seed_ref LIKE 'session-%#t%' AND at >= ?
   ORDER BY at DESC`).all(Date.parse('2026-12-10T00:00:00Z'));
const bySeed = new Map();
for (const r of rows) { if (!bySeed.has(r.seed_ref)) bySeed.set(r.seed_ref, r); }
const cand = [];
for (const r of bySeed.values()) {
  const ep = db.prepare('SELECT * FROM episode WHERE episode_id = ?').get(r.seed_ref);
  if (!ep) continue;
  const obj = String(ep.objective ?? '').trim();
  if (!obj || obj === '?') continue;
  const calls = db.prepare('SELECT MAX(round) m FROM research_trail WHERE seed_ref = ? AND at >= ?').get(r.seed_ref, Date.parse('2026-12-10T00:00:00Z')).m + 1;
  const cog = r.cognition_id ? db.prepare('SELECT injected_count, used_count FROM cognition WHERE id = ?').get(r.cognition_id) : null;
  cand.push({ ref: r.seed_ref, kind: r.seed_kind, conclusion: r.conclusion, calls, cogId: r.cognition_id, injected: (cog?.injected_count ?? 0) > 0, ep });
}
const pick = (list, n) => list.slice(0, n);
const newOnes = pick(cand.filter((c) => c.conclusion === 'NEW_COGMENT').sort((a, b) => b.calls - a.calls), nNew);
const nothingOnes = pick(cand.filter((c) => c.conclusion === 'NOTHING').sort((a, b) => b.calls - a.calls), nNothing);
const sample = [...newOnes, ...nothingOnes];

const SYSTEM = `You are the triage gate in front of an expensive research loop of a coding agent's memory system.
The full loop costs about 3 model calls (a strong reasoning model) and up to 6 archive searches; it reads the
seed episode and may search past episodes, stored cognitions and session digests, then either proposes ONE
durable cognition or concludes NOTHING. NOTHING is the common outcome.

Decide whether THIS seed is worth spending that loop on, judging ONLY from the seed text below.
Say go=true only when the seed itself contains a concrete, durable, checkable claim/failure that could
plausibly be turned into a reusable cognition and is not obviously a one-off state. Say go=false when the
seed is too thin, transient, already self-evident from the text, or there is no question left to answer.
Reply with ONE JSON object: {"go":true|false,"confidence":0..1,"reason":"<=160 chars"}`;

const results = [];
for (const c of sample) {
  const seedText = renderSeedForTest({ kind: c.kind, ref: c.ref, episode: c.ep, weight: 1 });
  const prompt = [
    seedText, '',
    'Shown to the full researcher: the seed above, plus the system prompt and tool surface',
    '(ep.search / ep.get / cog.search / cog.get / sess.digest / pattern.repeats / stats / note.list),',
    'up to 2 planning rounds then one forced conclusion. The seed episode itself is embedded above.',
    '', 'Should the full loop be run on this seed?',
  ].join('\n');
  const llm = { ...config.llm, model: config.llm.models.extract };
  let parsed = null, raw = '', usage = null, error = null;
  try {
    const out = await complete(prompt, llm, { system: SYSTEM, temperature: 0 });
    raw = out.text; usage = out.usage;
    const m = raw.match(/\{[\s\S]*\}/);
    parsed = m ? JSON.parse(m[0]) : null;
  } catch (e) { error = String(e?.message ?? e); }
  const rec = {
    seed: c.ref, kind: c.kind, actualConclusion: c.conclusion, actualCalls: c.calls,
    actualInjected: c.injected, actualCog: c.cogId,
    go: parsed?.go ?? null, confidence: parsed?.confidence ?? null, reason: parsed?.reason ?? null,
    promptChars: prompt.length + SYSTEM.length, usage, error,
  };
  results.push(rec);
  console.log(JSON.stringify({ seed: rec.seed.slice(0, 44), actual: rec.actualConclusion, calls: rec.actualCalls, go: rec.go, conf: rec.confidence, tokens: usage?.total_tokens ?? null, reason: rec.reason }));
  appendFileSync(join(OUT, 'triage-runs.jsonl'), JSON.stringify({ at: Date.now(), ...rec }) + '\n');
}

const withGo = results.filter((r) => r.go !== null);
const tp = withGo.filter((r) => r.go && r.actualConclusion === 'NEW_COGMENT').length;
const fn = withGo.filter((r) => !r.go && r.actualConclusion === 'NEW_COGMENT').length;
const fp = withGo.filter((r) => r.go && r.actualConclusion === 'NOTHING').length;
const tn = withGo.filter((r) => !r.go && r.actualConclusion === 'NOTHING').length;
const tok = results.reduce((n, r) => n + (r.usage?.total_tokens ?? 0), 0);
const actualCallsAvoided = withGo.filter((r) => !r.go).reduce((n, r) => n + r.actualCalls, 0);
const actualCallsAll = withGo.reduce((n, r) => n + r.actualCalls, 0);
const summary = {
  generatedAt: new Date().toISOString(),
  design: `回溯影子实验：${newOnes.length} 个 NEW_COGMENT 种子 + ${nothingOnes.length} 个 NOTHING 种子（2026-12-10 后，非空 objective，同一 seed 只取最近一次）`,
  triageModel: config.llm.models.extract, triageCalls: results.length, triageTokens: tok,
  triageTokensAvg: Math.round(tok / Math.max(1, results.length)),
  confusion: { truePositive: tp, falseNegative: fn, falsePositive: fp, trueNegative: tn },
  agreement: +((tp + tn) / Math.max(1, withGo.length)).toFixed(3),
  precisionGo: tp + fp ? +(tp / (tp + fp)).toFixed(3) : null,
  recallGo: tp + fn ? +(tp / (tp + fn)).toFixed(3) : null,
  fullLoopCallsOnSample: actualCallsAll,
  fullLoopCallsSkippedByGate: actualCallsAvoided,
  note: 'triage 只看 seed；完整循环的结论是 ground truth。样本小（n≈12），只用于判断方向，不作统计显著性结论。',
  results,
};
writeFileSync(join(OUT, 'triage-shadow.json'), JSON.stringify(summary, null, 2));
console.log(JSON.stringify({ triageTokens: tok, avg: summary.triageTokensAvg, confusion: summary.confusion, agreement: summary.agreement, skippedCalls: actualCallsAvoided, totalCalls: actualCallsAll }, null, 1));
