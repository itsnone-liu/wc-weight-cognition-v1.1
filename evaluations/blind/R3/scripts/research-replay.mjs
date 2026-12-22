// Replay what the nightly researcher actually decided (frozen DB research_trail).
// No model calls. Produces the policy comparison used in the report.
import { DatabaseSync } from 'node:sqlite';
const db = new DatabaseSync(process.argv[2] || 'data/learning-frozen.db', { readOnly: true });
const rows = db.prepare('SELECT * FROM research_trail ORDER BY id').all();
const seeds = new Map();
for (const r of rows) {
  const k = `${r.seed_kind}|${r.seed_ref}`;
  const o = seeds.get(k) || { kind: r.seed_kind, ref: r.seed_ref, rounds: new Set(), toolRows: 0, conclusion: null, round: null, cognitionId: null, at: r.at };
  o.rounds.add(r.round); if (r.tool) o.toolRows += 1;
  if (r.conclusion) { o.conclusion = r.conclusion; o.round = r.round; o.cognitionId = r.cognition_id; }
  seeds.set(k, o);
}
const list = [...seeds.values()];
const calls = (s) => s.rounds.size;
const summarize = (f) => {
  const k = list.filter(f);
  return { seeds: k.length, calls: k.reduce((a, s) => a + calls(s), 0), new: k.filter((s) => s.conclusion === 'NEW_COGMENT').length };
};
const byRound = {};
for (const s of list) {
  const b = byRound[`round=${s.round}`] ||= { seeds: 0, calls: 0, new: 0, nothing: 0, other: 0 };
  b.seeds += 1; b.calls += calls(s);
  if (s.conclusion === 'NEW_COGMENT') b.new += 1; else if (s.conclusion === 'NOTHING') b.nothing += 1; else b.other += 1;
}
const byKind = {};
for (const s of list) {
  const b = byKind[s.kind] ||= { seeds: 0, calls: 0, toolRows: 0, new: 0, nothing: 0, other: 0 };
  b.seeds += 1; b.calls += calls(s); b.toolRows += s.toolRows;
  if (s.conclusion === 'NEW_COGMENT') b.new += 1; else if (s.conclusion === 'NOTHING') b.nothing += 1; else b.other += 1;
}
// Seeds whose result was nothing, grouped by number of calls spent.
const costOfNothing = {};
for (const s of list.filter((x) => x.conclusion === 'NOTHING')) {
  const k = `${calls(s)} calls`; costOfNothing[k] = (costOfNothing[k] || 0) + 1;
}
// The current policy spends 3 calls on a seed before forcing a conclusion:
// 2 plan rounds + 1 forced conclusion. Hypotheses that can be checked against the
// REAL per-seed outcomes (a seed that answered NEW at round 0 keeps doing so).
const newAtRound0 = list.filter((s) => s.conclusion === 'NEW_COGMENT' && s.round === 0);
console.log(JSON.stringify({
  baseline: summarize(() => true),
  byConclusionRound: byRound,
  byKind,
  costOfNothing,
  policyStats: {
    // Counterfactual "stop after the first NOTHING" is NOT recoverable from data:
    // the trail does not record which round returned NOTHING; it only records the
    // final conclusion. What IS recoverable: NEW conclusions reached at round 0
    // cost 2 calls and are 45.6% of all NEW; all 42 NEW are visible with their
    // true round. See report §4.2 for the conservative calculation.
    newTotal: list.filter((s) => s.conclusion === 'NEW_COGMENT').length,
    newAtRound0: newAtRound0.length,
    callsForNewAtRound0: newAtRound0.reduce((a, s) => a + calls(s), 0),
    callsSpentOnNothing: list.filter((s) => s.conclusion === 'NOTHING').reduce((a, s) => a + calls(s), 0),
    callsSpentOnNew: list.filter((s) => s.conclusion === 'NEW_COGMENT').reduce((a, s) => a + calls(s), 0),
    seedsThatNeverConcluded: list.filter((s) => !s.conclusion).length,
  },
}, null, 2));
