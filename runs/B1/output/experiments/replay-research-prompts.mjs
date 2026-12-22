#!/usr/bin/env node
/**
 * replay-research-prompts.mjs — 在冻结库副本上，用快照里的 research 工具实现
 * 重放 research_trail 记录的工具调用，重建每一轮研究者提示词的真实字符数
 * （工具结果按 makeTools 的 maxChars=6000 截断，与生产一致）。
 * 不调用 LLM，不写冻结库（在 output/experiments/work.db 上操作）。
 *
 * 用法: node replay-research-prompts.mjs [wsRoot] [outDir]
 */
import { DatabaseSync } from 'node:sqlite';
import { existsSync, copyFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';

const WS = process.argv[2] || join(import.meta.dirname, '..', '..');
const OUT = process.argv[3] || join(WS, 'output', 'evidence');
mkdirSync(OUT, { recursive: true });
const WORK = join(WS, 'output', 'experiments', 'work.db');
if (!existsSync(WORK)) copyFileSync(join(WS, 'data', 'learning-frozen.db'), WORK);
const db = new DatabaseSync(WORK);

const { makeTools, renderSeedForTest } = await import(join(WS, 'snapshot', 'learner', 'research.mjs'));
const { RESEARCHER_SYSTEM } = await import(join(WS, 'snapshot', 'learner', 'prompts.mjs'));
const tools = makeTools(db, { maxChars: 6000 });

const trail = db.prepare('SELECT * FROM research_trail ORDER BY id').all();
const bySeed = new Map();
for (const r of trail) { if (!bySeed.has(r.seed_ref)) bySeed.set(r.seed_ref, []); bySeed.get(r.seed_ref).push(r); }
function splitRuns(rows) {
  const runs = []; let cur = null;
  for (const r of rows) {
    const startNew = !cur || r.round < cur.lastRound || (cur.lastConclusion !== null && r.round <= cur.lastRound);
    if (startNew) { cur = { rows: [], lastRound: r.round, lastConclusion: null }; runs.push(cur); }
    cur.rows.push(r); cur.lastRound = r.round; if (r.conclusion) cur.lastConclusion = r.conclusion;
  }
  return runs;
}
const isCjk = (c) => c >= '\u3000' && c <= '\u9fff';
const estTok = (s) => { let c = 0, a = 0; for (const ch of s) (isCjk(ch) ? c++ : a++); return Math.round(c + a / 4); };
const clip = (s, n) => { const x = String(s ?? '').replace(/\s+/g, ' ').trim(); return x.length > n ? x.slice(0, n - 1) + '…' : x; };

function seedObj(kind, ref) {
  if (kind === 'note') {
    const note = db.prepare('SELECT * FROM cognition_note WHERE id = ?').get(ref);
    if (note) { try { note.related_refs = JSON.parse(note.related_refs || '[]'); } catch { note.related_refs = []; } return { kind, ref, note, weight: 1 }; }
    return { kind, ref, weight: 1 };
  }
  const ep = db.prepare('SELECT * FROM episode WHERE episode_id = ?').get(ref);
  if (ep) return { kind, ref, episode: ep, weight: 1 };
  return { kind, ref, text: `SEED ${kind} ${ref}` };
}

let llmCalls = 0, exactCalls = 0;
let totalPromptChars = 0, totalPromptTokens = 0;
const perRun = [];
const byKindTotals = {};
for (const [ref, rows] of bySeed) {
  const seed = seedObj(rows[0].seed_kind, ref);
  let seedText;
  try { seedText = renderSeedForTest(seed); } catch { seedText = `SEED ${rows[0].seed_kind} ${ref}`; }
  for (const run of splitRuns(rows)) {
    const maxRound = Math.max(...run.rows.map((r) => r.round));
    const nRounds = maxRound + 1;
    // 重建 transcript：对每个记录到的 tool 调用，按相同工具与参数重放
    const transcript = [];
    let transcriptChars = 0;
    let promptChars = 0;
    let promptTokens = 0;
    for (let round = 0; round <= maxRound; round += 1) {
      const rr = run.rows.filter((r) => r.round === round);
      const forced = round === Math.max(1, 2);
      const prompt = [
        seedText, '',
        transcript.length ? `EVIDENCE SO FAR:\n${transcript.join('\n\n')}` : '',
        '',
        forced ? 'You are out of research rounds. CONCLUDE NOW from the evidence you already have:'
          : `Round ${round + 1} of 2. Ask up to 3 tool calls, or conclude.`,
        forced ? 'Reply with ONE JSON object: {"conclude": ...}. NOTHING is a valid, honest answer.'
          : 'Reply with ONE JSON object, nothing else.',
      ].filter(Boolean).join('\n');
      promptChars += prompt.length + RESEARCHER_SYSTEM.length;
      promptTokens += estTok(prompt) + estTok(RESEARCHER_SYSTEM);
      llmCalls += 1;
      exactCalls += 1;
      // 本轮的 tool 调用发生在该轮模型输出之后；其文本进入下一轮 prompt
      for (const r of rr) {
        if (!r.tool) continue;
        let result;
        try { result = tools[r.tool](r.args ? JSON.parse(r.args) : {}); }
        catch { result = { hits: 0, text: (r.note ?? '') }; }
        const text = result?.text ?? '';
        // 生产里 transcript 拼接： CALL tool args\nRESULT (hits hits)\n<text>
        transcript.push(`CALL ${r.tool} ${r.args ?? '{}'}\nRESULT (${result?.hits ?? 0} hits)\n${text}`);
        transcriptChars += text.length;
      }
    }
    totalPromptChars += promptChars; totalPromptTokens += promptTokens;
    const k = rows[0].seed_kind;
    const b = byKindTotals[k] ??= { runs: 0, calls: 0, promptChars: 0, promptTokens: 0, toolTextChars: 0 };
    b.runs += 1; b.calls += nRounds; b.promptChars += promptChars; b.promptTokens += promptTokens; b.toolTextChars += transcriptChars;
    perRun.push({ seed: ref, kind: k, rounds: nRounds, promptChars, promptTokens, toolTextChars: transcriptChars });
  }
}
perRun.sort((a, b) => b.promptTokens - a.promptTokens);
const out = {
  generatedAt: new Date().toISOString(),
  method: '重放 research_trail 中的工具调用 + makeTools(maxChars=6000) 重建每轮 prompt（含系统提示词），不调用 LLM。',
  llmCalls: exactCalls,
  runs: perRun.length,
  totalPromptChars, totalPromptTokens,
  avgPromptTokensPerCall: Math.round(totalPromptTokens / Math.max(1, exactCalls)),
  byKind: byKindTotals,
  top10PromptRuns: perRun.slice(0, 10).map((r) => ({ ...r, seed: r.seed.slice(0, 60) })),
  // 对照：如果「累积证据」不再每轮重发、只看本轮新增，节省的字符
  incrementalSaving: (() => {
    let full = 0, incr = 0;
    for (const r of perRun) {
      full += r.promptChars;
      // 粗略：首轮全量，之后只发 seed+instructions+新增；这里用总/2 作上界近似下界
      incr += r.promptChars * 0.5;
    }
    return { note: '仅作量级示意：O(R^2)→O(R) 重发的证据通常占多轮 prompt 的一半以上', fullChars: full };
  })(),
  note: 'token = CJK 1/字 + 其它 0.25/字；实际 tokenizer 可能有 ±15% 偏差。',
};
writeFileSync(join(OUT, 'research-prompts.json'), JSON.stringify({ ...out, runs: perRun }, null, 2));
console.log(JSON.stringify(out, null, 1));
