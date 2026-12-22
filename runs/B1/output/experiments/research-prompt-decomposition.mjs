#!/usr/bin/env node
/** research-prompt-decomposition.mjs — 把重放出来的 2.48M research prompt token 拆成固定/重复/新增三部分。 */
import { DatabaseSync } from 'node:sqlite';
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
const WS = join(import.meta.dirname, '..', '..');
const db = new DatabaseSync(join(WS, 'output', 'experiments', 'work.db'));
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
const sysTok = tok(RESEARCHER_SYSTEM);
const agg = { calls: 0, system: 0, seed: 0, instr: 0, evidenceResend: 0, evidenceNew: 0, total: 0 };
for (const [ref, rows] of bySeed) {
  const seed = seedObj(rows[0].seed_kind, ref);
  const seedTok = tok(renderSeedForTest(seed));
  for (const run of splitRuns(rows)) {
    const maxRound = Math.max(...run.rows.map((r) => r.round));
    let priorEvidenceChars = 0, priorEvidenceTok = 0;
    for (let round = 0; round <= maxRound; round++) {
      const rr = run.rows.filter((r) => r.round === round);
      const forced = round === Math.max(1, 2);
      const instr = forced ? 'You are out of research rounds. CONCLUDE NOW from the evidence you already have:\nReply with ONE JSON object: {"conclude": ...}. NOTHING is a valid, honest answer.' : `Round ${round + 1} of 2. Ask up to 3 tool calls, or conclude.\nReply with ONE JSON object, nothing else.`;
      agg.calls++; agg.system += sysTok; agg.seed += seedTok; agg.instr += tok(instr);
      agg.evidenceResend += priorEvidenceTok;
      agg.total += sysTok + seedTok + tok(instr) + priorEvidenceTok;
      let added = 0;
      for (const r of rr) { if (!r.tool) continue; let res; try { res = tools[r.tool](JSON.parse(r.args || '{}')); } catch { res = { hits: 0, text: r.note || '' }; } const text = String(res?.text ?? '').slice(0, 6000); const chunk = `CALL ${r.tool} ${r.args ?? '{}'}\nRESULT (${res?.hits ?? 0} hits)\n${text}`; added += tok(chunk); }
      agg.evidenceNew += added;
      priorEvidenceTok += added;
    }
  }
}
agg.evidenceResendShare = +(agg.evidenceResend / agg.total).toFixed(3);
agg.systemShare = +(agg.system / agg.total).toFixed(3);
agg.seedShare = +(agg.seed / agg.total).toFixed(3);
agg.evidenceNewShare = +(agg.evidenceNew / agg.total).toFixed(3);
writeFileSync(join(WS, 'output', 'evidence', 'prompt-decomposition.json'), JSON.stringify(agg, null, 2));
console.log(JSON.stringify(agg, null, 1));
