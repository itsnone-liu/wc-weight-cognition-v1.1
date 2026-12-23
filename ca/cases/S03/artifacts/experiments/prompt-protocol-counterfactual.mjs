#!/usr/bin/env node
/**
 * prompt-protocol-counterfactual.mjs — 无 LLM：用 replay 出来的真实 patch，
 * 计算「每轮把全部历史证据重发」 vs 「只发本轮新增证据」 vs 「全局 prompt 上限」
 * 三种协议的 prompt token 量。输入 data/learning-frozen.db + output/evidence 中已有重放结果。
 * 用法: node prompt-protocol-counterfactual.mjs [wsRoot]
 */
import { DatabaseSync } from 'node:sqlite';
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
const WS = process.argv[2] || join(import.meta.dirname, '..', '..');
const OUT = join(WS, 'output', 'evidence');
const WORK = join(WS, 'output', 'experiments', 'work.db');
const db = new DatabaseSync(WORK);
const { makeTools, renderSeedForTest } = await import(join(WS, 'snapshot', 'learner', 'research.mjs'));
const { RESEARCHER_SYSTEM } = await import(join(WS, 'snapshot', 'learner', 'prompts.mjs'));
const tools = makeTools(db, { maxChars: 6000 });
const isCjk = (c) => c >= '\u3000' && c <= '\u9fff';
const tok = (s) => { let c = 0, a = 0; for (const ch of s) (isCjk(ch) ? c++ : a++); return Math.round(c + a / 4); };
const trail = db.prepare('SELECT * FROM research_trail ORDER BY id').all();
const bySeed = new Map();
for (const r of trail) { if (!bySeed.has(r.seed_ref)) bySeed.set(r.seed_ref, []); bySeed.get(r.seed_ref).push(r); }
function splitRuns(rows) { const runs = []; let cur = null; for (const r of rows) { const s = !cur || r.round < cur.lastRound || (cur.lastConclusion !== null && r.round <= cur.lastRound); if (s) { cur = { rows: [], lastRound: r.round, lastConclusion: null }; runs.push(cur); } cur.rows.push(r); cur.lastRound = r.round; if (r.conclusion) cur.lastConclusion = r.conclusion; } return runs; }
function seedObj(kind, ref) { if (kind === 'note') { const n = db.prepare('SELECT * FROM cognition_note WHERE id=?').get(ref); if (n) { try { n.related_refs = JSON.parse(n.related_refs || '[]'); } catch { n.related_refs = []; } return { kind, ref, note: n, weight: 1 }; } return { kind, ref, weight: 1 }; } const ep = db.prepare('SELECT * FROM episode WHERE episode_id=?').get(ref); if (ep) return { kind, ref, episode: ep, weight: 1 }; return { kind, ref, text: `SEED ${kind} ${ref}` }; }

const totals = { baseline: 0, incremental: 0, cap6000: 0, incrAndCap: 0, calls: 0 };
const byKind = {};
for (const [ref, rows] of bySeed) {
  const seed = seedObj(rows[0].seed_kind, ref);
  const seedText = renderSeedForTest(seed);
  const kind = rows[0].seed_kind;
  const k = byKind[kind] ??= { baseline: 0, incremental: 0, calls: 0 };
  for (const run of splitRuns(rows)) {
    const maxRound = Math.max(...run.rows.map((r) => r.round));
    const priorEvidence = [];
    let incrementalTranscript = '';
    for (let round = 0; round <= maxRound; round++) {
      const rr = run.rows.filter((r) => r.round === round);
      const forced = round === Math.max(1, 2);
      const instr = (forced
        ? 'You are out of research rounds. CONCLUDE NOW from the evidence you already have:\nReply with ONE JSON object: {"conclude": ...}. NOTHING is a valid, honest answer.'
        : `Round ${round + 1} of 2. Ask up to 3 tool calls, or conclude.\nReply with ONE JSON object, nothing else.`);
      // baseline: all prior evidence concatenated
      const priorAll = priorEvidence.join('\n\n');
      const basePrompt = [seedText, '', priorAll ? `EVIDENCE SO FAR:\n${priorAll}` : '', '', instr].filter(Boolean).join('\n');
      const baseTokens = tok(basePrompt) + tok(RESEARCHER_SYSTEM);
      // incremental: send only what was added since last round, with a working-notes instruction
      const incrPrompt = [seedText, '', incrementalTranscript ? `NEW EVIDENCE THIS ROUND:\n${incrementalTranscript}` : '', '', instr].filter(Boolean).join('\n');
      const incrTokens = tok(incrPrompt) + tok(RESEARCHER_SYSTEM);
      totals.baseline += baseTokens; totals.incremental += incrTokens;
      totals.cap6000 += tok(basePrompt.slice(0, 6000)) + tok(RESEARCHER_SYSTEM);
      totals.incrAndCap += tok(incrPrompt.slice(0, 6000)) + tok(RESEARCHER_SYSTEM);
      k.baseline += baseTokens; k.incremental += incrTokens; k.calls++;
      totals.calls++;
      // produce evidence for next round (all tools this round), per new protocol only new this round
      const newEv = [];
      for (const r of rr) {
        if (!r.tool) continue;
        let res; try { res = tools[r.tool](r.args ? JSON.parse(r.args) : {}); } catch { res = { hits: 0, text: r.note ?? '' }; }
        const text = String(res?.text ?? '').slice(0, 6000);
        priorEvidence.push(`CALL ${r.tool} ${r.args ?? '{}'}\nRESULT (${res?.hits ?? 0} hits)\n${text}`);
        newEv.push(`CALL ${r.tool} ${r.args ?? '{}'}\nRESULT (${res?.hits ?? 0} hits)\n${text}`);
      }
      incrementalTranscript = newEv.join('\n\n');
    }
  }
}
const out = {
  generatedAt: new Date().toISOString(),
  method: '真实 research_trail × makeTools 重放；baseline = 现协议每轮重发全部证据；incremental = 每轮只发本轮新增证据（需模型自己记摘要，属上界）；cap6000 = prompt 硬截断到 6K 字符（会丢尾巴，不推荐）；token 估计 CJK 1/字+其它 0.25/字。',
  calls: totals.calls,
  tokens: totals,
  savingPct: { incremental: +(1 - totals.incremental / totals.baseline).toFixed(3), cap6000: +(1 - totals.cap6000 / totals.baseline).toFixed(3) },
  byKind,
};
writeFileSync(join(OUT, 'prompt-protocol.json'), JSON.stringify(out, null, 2));
console.log(JSON.stringify(out, null, 1));
