#!/usr/bin/env node
/** size-accounting.mjs — 确定性估算 nightly 各环节的 prompt 规模（无 LLM）。 */
import { DatabaseSync } from 'node:sqlite';
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
const WS = join(import.meta.dirname, '..', '..');
const db = new DatabaseSync(join(WS, 'data', 'learning-frozen.db'), { readOnly: true });
const prompts = await import(join(WS, 'snapshot', 'learner', 'prompts.mjs'));
const reflectMod = await import(join(WS, 'snapshot', 'learner', 'reflect.mjs'));
const isCjk = (c) => c >= '\u3000' && c <= '\u9fff';
const tok = (s) => { let c = 0, a = 0; for (const ch of s) (isCjk(ch) ? c++ : a++); return Math.round(c + a / 4); };
const sys = {
  observer: prompts.SESSION_OBSERVER_SYSTEM.length,
  summarizer: prompts.SUMMARIZER_SYSTEM.length,
  researcher: prompts.RESEARCHER_SYSTEM.length,
  reflectionTemplate: reflectMod.REFLECTION_PROMPT.length,
};
// session observe prompt (L2): header + digest(notes) + ALREADY KNOWN (<=6×~230) + emit line + system
const rows = db.prepare('SELECT notes, episodes_learned, digest_mode FROM sessions_learned').all();
let low = 0, high = 0;
for (const r of rows) {
  const digest = Math.max(0, (r.notes || '').length || 0); // notes truncated to 3800/4000
  low += digest + 400 + 300 + sys.observer;
  high += 9000 + 400 + 1500 + 300 + sys.observer;
}
// L1 note calls: 257 across all log; each sends ≤6000 chars chunk + system
const l1Calls = 257 + 503; // nightly + backfill (from log)
const l1TokensPer = tok('x'.repeat(0)) + Math.round(6000 * 0.55) + Math.round(sys.summarizer * 0.55);
// reflection material: use dry-run on the frozen db (read-only usage: openStore may write? use DatabaseSync readOnly & buildReflectionPrompt via gatherFacts)
const out = {
  systemPromptChars: sys,
  estimateMethod: 'session observe prompt = notes(digest, ≤9000) + 头部/已知认知/尾 + system；低界用留存 notes 长度，高界用 digest 上限 9000。token = CJK 1/字 + 其它 0.25/字。',
  observe: {
    sessions: rows.length,
    direct: rows.filter((r) => r.digest_mode === 'direct').length,
    chunked: rows.filter((r) => r.digest_mode === 'chunked').length,
    promptCharsLow: low, promptCharsHigh: high,
    promptTokensLow: Math.round(low * 0.55), promptTokensHigh: Math.round(high * 0.55),
    l1NoteCalls: l1Calls, l1TokensApprox: l1Calls * l1TokensPer,
  },
};
writeFileSync(join(WS, 'output', 'evidence', 'size-accounting.json'), JSON.stringify(out, null, 2));
console.log(JSON.stringify(out, null, 1));
