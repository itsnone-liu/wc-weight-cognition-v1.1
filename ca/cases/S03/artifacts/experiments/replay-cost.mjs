#!/usr/bin/env node
/**
 * replay-cost.mjs — 无 LLM 的确定性复算：在冻结学习库 + 冻结 nightly 日志上，
 * 量出「资源花在哪条学习路径上、产出多少、如果加证据门/配额会省多少、丢掉什么」。
 *
 * 用法: node replay-cost.mjs [wsRoot] [outDir]
 * 依赖: Node 22 (node:sqlite, 只读), 不写任何库；只写 outDir。
 */
import { DatabaseSync } from 'node:sqlite';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';

const WS = process.argv[2] || join(import.meta.dirname, '..', '..');
const OUT = process.argv[3] || join(WS, 'output', 'evidence');
mkdirSync(OUT, { recursive: true });
const db = new DatabaseSync(join(WS, 'data', 'learning-frozen.db'), { readOnly: true });
const DAY = 86_400_000;

const logLines = readFileSync(join(WS, 'data', 'learning-frozen.log'), 'utf8')
  .trim().split('\n').map((l) => { try { return JSON.parse(l); } catch { return null; } }).filter(Boolean);

// ── 0. 估算器：混合中英文字符 → token（CJK≈1 token/字，ASCII≈0.25 token/字） ──
const isCjk = (c) => c >= '\u3000' && c <= '\u9fff';
function estimateTokens(s) {
  let cjk = 0, ascii = 0;
  for (const ch of String(s)) { if (isCjk(ch)) cjk += 1; else ascii += 1; }
  return Math.round(cjk + ascii / 4);
}
function tokenRange(strs) {
  return { chars: strs.reduce((n, s) => n + s.length, 0), estTokens: strs.reduce((n, s) => n + estimateTokens(s), 0) };
}

// ── 1. 日志账本：每次运行在各阶段的调用量 ──
const events = {};
for (const r of logLines) {
  const k = r.event; if (!k || k === 'paused') continue;
  // nightlies nest observe/research; backfill and CLI events put the counters at top level.
  const obs = r.observe ?? (['backfill', 'research', 'topics'].includes(k) ? r : {});
  const res = r.research ?? (k === 'research' ? r : {});
  const e = events[k] ??= { runs: 0, ms: 0, observeCalls: 0, researchCalls: 0, researchSeeds: 0, inserted: 0, sessions: 0, reflectionRuns: 0, topics: 0, l1Notes: 0 };
  e.runs += 1; e.ms += r.ms || 0;
  e.observeCalls += obs.calls || 0;
  e.researchCalls += res.calls || 0;
  e.researchSeeds += res.seeds || 0;
  e.inserted += obs.inserted || 0;
  e.sessions += obs.sessions || 0;
  e.l1Notes += obs.notesUsed || 0;
  if (r.reflection?.ran) e.reflectionRuns += 1;
  e.topics += r.topics?.research?.length || 0;
}
const nights = logLines.filter((r) => r.event === 'nightly');
const recent = nights.slice(-14);
const sum = (arr, fn) => arr.reduce((n, x) => n + (fn(x) || 0), 0);
const nightlyRecent = {
  nights: recent.length,
  window: [recent[0]?.at, recent.at(-1)?.at],
  observeCalls: sum(recent, (n) => n.observe?.calls),
  researchCalls: sum(recent, (n) => n.research?.calls),
  reflectionRuns: sum(recent, (n) => (n.reflection?.ran ? 1 : 0)),
  totalMs: sum(recent, (n) => n.ms),
};
nightlyRecent.researchShare = +(nightlyRecent.researchCalls / (nightlyRecent.observeCalls + nightlyRecent.researchCalls + nightlyRecent.reflectionRuns)).toFixed(3);

// ── 2. 把 research_trail 切回「一次研究运行」 ──
const trail = db.prepare('SELECT * FROM research_trail ORDER BY id').all();
const bySeed = new Map();
for (const r of trail) { if (!bySeed.has(r.seed_ref)) bySeed.set(r.seed_ref, []); bySeed.get(r.seed_ref).push(r); }

function splitRuns(rows) {
  const runs = []; let cur = null;
  for (const r of rows) {
    const startNew = !cur || r.round < cur.lastRound || (cur.lastConclusion !== null && r.round <= cur.lastRound);
    if (startNew) { cur = { rows: [], lastRound: r.round, lastConclusion: null }; runs.push(cur); }
    cur.rows.push(r);
    cur.lastRound = r.round;
    if (r.conclusion) cur.lastConclusion = r.conclusion;
  }
  return runs;
}

const runs = [];
for (const [ref, rows] of bySeed) {
  for (const run of splitRuns(rows)) {
    const rr = run.rows;
    const conclRow = [...rr].reverse().find((r) => r.conclusion) || null;
    const maxRound = Math.max(...rr.map((r) => r.round));
    const toolRows = rr.filter((r) => r.tool);
    let ep = null, note = null;
    if (/^session-.*#t/.test(ref)) ep = db.prepare('SELECT episode_id, session_id, objective, outcome, project FROM episode WHERE episode_id = ?').get(ref);
    if (ref.startsWith('note_')) note = db.prepare('SELECT id, question, content, status FROM cognition_note WHERE id = ?').get(ref);
    const emptyObjective = ep ? !String(ep.objective ?? '').trim() || String(ep.objective).trim() === '?' : false;
    const ownGet = toolRows.filter((r) => r.tool === 'ep.get' && (() => { try { return JSON.parse(r.args).id === ref; } catch { return false; } })()).length;
    const selfDigest = toolRows.filter((r) => r.tool === 'sess.digest' && ep && (() => { try { return JSON.parse(r.args).id === ep.session_id; } catch { return false; } })()).length;
    const dupTool = toolRows.length - new Set(toolRows.map((r) => `${r.tool}|${r.args}`)).size;
    runs.push({
      seed_ref: ref, kind: rr[0].seed_kind, at: Math.min(...rr.map((r) => r.at)),
      calls: maxRound + 1, toolCalls: toolRows.length,
      conclusion: conclRow?.conclusion ?? null, cognition_id: conclRow?.cognition_id ?? null,
      newcog: conclRow?.conclusion === 'NEW_COGMENT' && !!conclRow?.cognition_id,
      emptyObjective, ownGet, selfDigest, dupTool,
      project: ep?.project ?? null,
      // 只用留存下来、可复算的字符做输入规模的下界：seed 渲染 ≈ 1500 + system ≈ 1600 + 指令 200
      inputCharsLower: 3300 + rr.filter((r) => r.tool).reduce((n, r) => n + (r.note?.length ?? 0), 0),
      // 上界：每个工具结果按工具面上限 6000 字符，再加系统/种子
      inputCharsUpper: 3300 + toolRows.length * 6000,
    });
  }
}
runs.sort((a, b) => a.at - b.at);

const runStats = (rs) => ({
  runs: rs.length,
  calls: rs.reduce((n, r) => n + r.calls, 0),
  toolCalls: rs.reduce((n, r) => n + r.toolCalls, 0),
  newcog: rs.filter((r) => r.newcog).length,
  concluded: rs.filter((r) => r.conclusion).length,
  nothing: rs.filter((r) => r.conclusion === 'NOTHING').length,
  emptyObjectiveRuns: rs.filter((r) => r.emptyObjective).length,
});

const byKind = {};
for (const kind of [...new Set(runs.map((r) => r.kind))]) {
  const rs = runs.filter((r) => r.kind === kind);
  const st = runStats(rs);
  const cogs = [...new Set(rs.map((r) => r.cognition_id).filter(Boolean))];
  const rows = cogs.length ? db.prepare(`SELECT id,status,injected_count,used_count,recall_count,created_at FROM cognition WHERE id IN (${cogs.map(() => '?').join(',')})`).all(...cogs) : [];
  byKind[kind] = {
    ...st,
    distinctCognitions: cogs.length,
    injected: rows.filter((c) => c.injected_count > 0).length,
    used: rows.filter((c) => c.used_count > 0).length,
    callsPerNewCognition: st.newcog ? +(st.calls / st.newcog).toFixed(1) : null,
    callsPerInjected: rows.filter((c) => c.injected_count > 0).length ? +(st.calls / rows.filter((c) => c.injected_count > 0).length).toFixed(1) : null,
  };
}

// ── 3. 研究产出的下游使用（含时间滞后检查）──
const researchIds = [...new Set(runs.map((r) => r.cognition_id).filter(Boolean))];
const cogRows = researchIds.length ? db.prepare(`SELECT id,status,injected_count,used_count,recall_count,created_at,lifecycle,origin FROM cognition WHERE id IN (${researchIds.map(() => '?').join(',')})`).all(...researchIds) : [];
const nonResearch = db.prepare(`SELECT count(*) n, sum(injected_count>0) inj, sum(used_count>0) used FROM cognition WHERE id NOT IN (${researchIds.map(() => '?').join(',') || "''"})`).get(...researchIds);
const cutoff = Date.parse('2026-12-15T00:00:00Z');
const researchBeforeCutoff = cogRows.filter((c) => c.created_at < cutoff);
const downstream = {
  researchDistinct: cogRows.length,
  researchInjected: cogRows.filter((c) => c.injected_count > 0).length,
  researchUsed: cogRows.filter((c) => c.used_count > 0).length,
  researchBeforeDec15: researchBeforeCutoff.length,
  researchBeforeDec15Injected: researchBeforeCutoff.filter((c) => c.injected_count > 0).length,
  researchBeforeDec15Used: researchBeforeCutoff.filter((c) => c.used_count > 0).length,
  nonResearchDistinct: nonResearch.n,
  nonResearchInjected: nonResearch.inj,
  nonResearchUsed: nonResearch.used,
};

// ── 4. 反事实过滤：哪些运行可以在不损失已知有价值产出的前提下跳过 ──
const runValue = (r) => {
  if (!r.cognition_id) return { injected: false, used: false };
  const c = db.prepare('SELECT injected_count, used_count FROM cognition WHERE id = ?').get(r.cognition_id);
  return { injected: (c?.injected_count ?? 0) > 0, used: (c?.used_count ?? 0) > 0 };
};
// 14 天内同一 seed 已有结论、且该 session 期间没有新 episode ⇒ 无新证据
const priorConclusion = new Map(); // seed_ref -> at
const dupRuns = new Set();
for (const r of runs) {
  const prev = priorConclusion.get(r.seed_ref);
  if (prev !== undefined && r.at - prev <= 14 * DAY && r.conclusion) {
    let newEvidence = false;
    if (r.seed_ref.includes('#t')) {
      const sid = r.seed_ref.slice(0, r.seed_ref.indexOf('#t'));
      newEvidence = db.prepare('SELECT COUNT(*) n FROM episode WHERE session_id = ? AND COALESCE(ended_at,started_at) > ?').get(sid, prev).n > 0;
    }
    if (!newEvidence) dupRuns.add(r);
  }
  // 只有「得出结论」才算有结论；预算耗尽/解析失败不算（应该重试）
  if (r.conclusion) priorConclusion.set(r.seed_ref, r.at);
}
const zeroKinds = new Set(['repeated_failure', 'topic', 'cross_project']);
const policyDefs = {
  baseline: () => true,
  emptyObjectiveGate: (r) => !r.emptyObjective,
  zeroYieldKindGate: (r) => !zeroKinds.has(r.kind),
  recentDupGate: (r) => !dupRuns.has(r),
  combinedHard: (r) => !r.emptyObjective && !zeroKinds.has(r.kind) && !dupRuns.has(r),
};
const policyResults = {};
for (const [name, keep] of Object.entries(policyDefs)) {
  const kept = runs.filter(keep), dropped = runs.filter((r) => !keep(r));
  const droppedNew = dropped.filter((r) => r.newcog);
  const lost = droppedNew.map((r) => ({ seed: r.seed_ref, kind: r.kind, cognition: r.cognition_id, ...runValue(r) }));
  policyResults[name] = {
    ...runStats(kept),
    savedCalls: dropped.reduce((n, r) => n + r.calls, 0),
    droppedRuns: dropped.length,
    lostNewCognitions: droppedNew.length,
    lostInjectedCognitions: lost.filter((x) => x.injected).length,
    lostUsedCognitions: lost.filter((x) => x.used).length,
    lost,
  };
}

// 软配额版：低产 kind 每天最多保留 1 个运行（探索配额），其余规则照旧
const dayOf = (t) => new Date(t).toISOString().slice(0, 10);
const lowKeptPerDay = new Map();
const softKeep = (r) => {
  if (r.emptyObjective || dupRuns.has(r)) return false;
  if (!zeroKinds.has(r.kind)) return true;
  const k = `${dayOf(r.at)}|${r.kind}`;
  if (lowKeptPerDay.has(k)) return false;
  lowKeptPerDay.set(k, r.seed_ref);
  return true;
};
{
  const kept = runs.filter(softKeep), dropped = runs.filter((r) => !softKeep(r));
  const droppedNew = dropped.filter((r) => r.newcog);
  policyResults.softQuota = {
    ...runStats(kept), savedCalls: dropped.reduce((n, r) => n + r.calls, 0),
    droppedRuns: dropped.length, lostNewCognitions: droppedNew.length,
    lostInjectedCognitions: droppedNew.filter((r) => runValue(r).injected).length,
    lostUsedCognitions: droppedNew.filter((r) => runValue(r).used).length,
    lost: droppedNew.map((r) => ({ seed: r.seed_ref, kind: r.kind, cognition: r.cognition_id, ...runValue(r) })),
  };
}

// ── 5. 反思节奏：日志里 12 次反思，按最小间隔重放 ──
const reflRuns = logLines.filter((r) => r.event === 'nightly' && r.reflection?.ran)
  .map((r) => ({ at: Date.parse(r.at), outcome: r.reflection.outcome, action: r.reflection.action, opportunity: r.reflection.opportunity?.type ?? null }));
function replayCadence(minIntervalDays, maxIntervalDays) {
  let last = null; const kept = [], skipped = [];
  for (const r of reflRuns) {
    const due = last === null || r.at - last >= minIntervalDays * DAY || r.at - last >= maxIntervalDays * DAY;
    if (due) { kept.push(r); last = r.at; } else skipped.push(r);
  }
  return {
    minIntervalDays, maxIntervalDays, kept: kept.length, skipped: skipped.length,
    keptOutcomes: kept.reduce((o, r) => ((o[r.outcome] = (o[r.outcome] || 0) + 1), o), {}),
    skippedOutcomes: skipped.reduce((o, r) => ((o[r.outcome] = (o[r.outcome] || 0) + 1), o), {}),
    keptDates: kept.map((r) => new Date(r.at).toISOString().slice(0, 10)),
  };
}
const reflectionCadence = {
  actualRuns: reflRuns.length,
  weeklyOnly: replayCadence(7, 7),
  min3max7: replayCadence(3, 7),
  min2max7: replayCadence(2, 7),
  min4max7: replayCadence(4, 7),
  actualOutcomes: reflRuns.reduce((o, r) => ((o[r.outcome] = (o[r.outcome] || 0) + 1), o), {}),
};

// ── 6. session observer 账本 ──
const learned = db.prepare('SELECT digest_mode, learn_state, episodes_learned, LENGTH(notes) AS chars FROM sessions_learned').all();
const observe = {
  sessions: learned.length,
  byState: learned.reduce((o, r) => ((o[r.learn_state] = (o[r.learn_state] || 0) + 1), o), {}),
  byMode: learned.reduce((o, r) => ((o[r.digest_mode] = (o[r.digest_mode] || 0) + 1), o), {}),
  understoodRate: +(learned.filter((r) => r.learn_state === 'understood').length / learned.length).toFixed(3),
  directSessions: learned.filter((r) => r.digest_mode === 'direct').length,
  directUnderstood: learned.filter((r) => r.digest_mode === 'direct' && r.learn_state === 'understood').length,
  chunkedSessions: learned.filter((r) => r.digest_mode === 'chunked').length,
  chunkedUnderstood: learned.filter((r) => r.digest_mode === 'chunked' && r.learn_state === 'understood').length,
  noteCharsAvg: Math.round(learned.reduce((n, r) => n + (r.chars || 0), 0) / learned.length),
  noteCharsMax: Math.max(...learned.map((r) => r.chars || 0)),
  nightlyObserveCalls: events.nightly.observeCalls + events.backfill.observeCalls,
  nightlySessionsLearnedFromLog: events.nightly.sessions,
};
const notesUsedLog = sum(logLines.filter((r) => r.event === 'nightly' || r.event === 'backfill'), (r) => (r.observe ?? r).notesUsed);
observe.l1NoteCalls = notesUsedLog;
const nightlyObsCalls = events.nightly.observeCalls + events.backfill.observeCalls;
observe.l1Share = +(notesUsedLog / nightlyObsCalls).toFixed(3);
observe.callsPerSession = +(nightlyObsCalls / learned.length).toFixed(2);
observe.callsPerUnderstood = +(nightlyObsCalls / learned.filter((r) => r.learn_state === 'understood').length).toFixed(2);

// ── 7. 研究提示词规模（源码：research 路径没有 maxPromptChars 截断，证据累积）──
const researchInput = {
  floorChars: runs.reduce((n, r) => n + r.inputCharsLower, 0),
  ceilingChars: runs.reduce((n, r) => n + r.inputCharsUpper, 0),
  floorTokens: runs.reduce((n, r) => n + estimateTokens('x'.repeat(0)), 0), // placeholder removed below
};
researchInput.floorTokens = runs.reduce((n, r) => n + Math.round(r.inputCharsLower * 0.55), 0);
researchInput.ceilingTokens = runs.reduce((n, r) => n + Math.round(r.inputCharsUpper * 0.55), 0);
researchInput.perRunToolCallP95 = [...runs].sort((a, b) => a.toolCalls - b.toolCalls)[Math.floor(runs.length * 0.95)]?.toolCalls ?? 0;
researchInput.runsWithMoreThan3ToolCalls = runs.filter((r) => r.toolCalls > 3).length;

// ── 8. 杂项结构性浪费 ──
const waste = {
  runs: runs.length,
  ownSeedEpGet: runs.reduce((n, r) => n + r.ownGet, 0),
  selfSessionDigest: runs.reduce((n, r) => n + r.selfDigest, 0),
  duplicateToolCalls: runs.reduce((n, r) => n + r.dupTool, 0),
  emptyObjectiveRuns: runs.filter((r) => r.emptyObjective).length,
  emptyObjectiveCalls: runs.filter((r) => r.emptyObjective).reduce((n, r) => n + r.calls, 0),
  emptyObjectiveNewCog: runs.filter((r) => r.emptyObjective && r.newcog).length,
  runsRound2: runs.filter((r) => r.calls >= 3).length,
  newcogAtRound2: runs.filter((r) => r.calls >= 3 && r.newcog).length,
};

// ── 9. 反思/研究/观察的模型档位（来自配置）──
const models = { observe: 'deepseek-v4.1-flash(-1214)', research: 'deepseek-v4-pro', reflect: 'deepseek-v4-pro' };

const result = {
  generatedAt: new Date().toISOString(),
  source: { db: 'data/learning-frozen.db (2026-12-22 20:37 CST mirror)', log: 'data/learning-frozen.log' },
  events, nightlyRecent, byKind, downstream, policyResults, reflectionCadence, observe, researchInput, waste, models,
  caveats: [
    'research 的 calls 由 trail 的 round 重置切分估计（每轮一次模型调用），可能与日志 calls 有 ±5% 偏差。',
    '输入字符下界 = 系统/种子固定 3300 + trail 中留存的工具结果（≤800 字/条）；上界 = 每个工具结果按 6000 字符上限。token 估算 = CJK 1/字 + 非 CJK 0.25/字。',
    '冻结库是最终状态，不是历史快照；「当时没被注入」不等于「未来不会被注入」。下游 used=0 对研究来源尤其受时间滞后影响。',
    '反事实过滤是「对这个运行集合做消融」，不是重新运行调度器；被省下的调用若拿去观察新 session，还会产生额外收益（未计入）。',
    '日志没有逐次 token 记账（model_call 表为空；冻结快照里 llm.mjs 有 meter 但生产日志未启用）。',
  ],
};

writeFileSync(join(OUT, 'replay.json'), JSON.stringify(result, null, 2));
console.log(JSON.stringify({
  events: Object.fromEntries(Object.entries(events).map(([k, v]) => [k, { runs: v.runs, observeCalls: v.observeCalls, researchCalls: v.researchCalls, researchSeeds: v.researchSeeds, reflectionRuns: v.reflectionRuns, inserted: v.inserted, sessions: v.sessions }])),
  nightlyRecent,
  downstream,
  byKind: Object.fromEntries(Object.entries(byKind).map(([k, v]) => [k, { runs: v.runs, calls: v.calls, newcog: v.newcog, injected: v.injected, used: v.used, callsPerNewCognition: v.callsPerNewCognition, callsPerInjected: v.callsPerInjected }])),
  policyResults: Object.fromEntries(Object.entries(policyResults).map(([k, v]) => [k, { runs: v.runs, calls: v.calls, savedCalls: v.savedCalls, droppedRuns: v.droppedRuns, newcog: v.newcog, lostNewCognitions: v.lostNewCognitions, lostInjectedCognitions: v.lostInjectedCognitions, lostUsedCognitions: v.lostUsedCognitions }])),
  reflectionCadence,
  observe,
  researchInput,
  waste,
  models,
}, null, 2));
console.error(`wrote ${join(OUT, 'replay.json')}`);
