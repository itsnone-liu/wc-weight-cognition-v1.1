// Reconstruct observer units from sessions_learned (rows that share a digest are one
// grouped unit) and estimate what each unit cost in model calls.
import { DatabaseSync } from 'node:sqlite';
import { planSessionUnit } from '../../snapshot/learner/sessionize.mjs';
const db = new DatabaseSync(process.argv[2] || 'data/learning-frozen.db', { readOnly: true });
const rows = db.prepare("SELECT session_id, notes, digest_mode, learn_state, learned_at, learned_until, machine_id, project FROM sessions_learned").all();
const units = new Map();
for (const r of rows) {
  // Only rows written by the SAME unit share the digest text (markSessionLearned is
  // called once per session of a unit, so learned_at differs per row).
  const key = r.notes && (r.notes.startsWith('grouped:') || r.digest_mode === 'chunked') ? r.notes : r.session_id;
  const u = units.get(key) || { notes: r.notes || '', mode: r.digest_mode, state: r.learn_state, sids: [], machine: r.machine_id, project: r.project, learned_at: r.learned_at };
  u.sids.push(r.session_id); units.set(key, u);
}
const epStmt = db.prepare('SELECT * FROM episode WHERE session_id = ? ORDER BY started_at');
const out = [];
const callsFor = (eps) => {
  const plan = planSessionUnit({}, eps, { chunkChars: 6000, episodeChars: 1600 });
  const chunks = plan.chunks.length;
  // direct: 1 observer call. chunked: chunks L1 note calls + 1 observer call (+ depth if > 9000 notes, rare)
  return { calls: chunks === 1 ? 1 : chunks + 1, chunks, chars: plan.chunks.reduce((a, c) => a + c.length, 0), mode: chunks === 1 ? 'direct' : 'chunked' };
};
for (const u of units.values()) {
  const eps = u.sids.flatMap((s) => epStmt.all(s)).sort((a, b) => (a.started_at || 0) - (b.started_at || 0));
  if (!eps.length) continue;
  const c = callsFor(eps);
  let attempts = 0, errors = 0, paths = 0; const tools = new Set();
  for (const e of eps) { let a = []; try { a = JSON.parse(e.attempts || '[]'); } catch {}
    attempts += a.length; for (const x of a) { if (x.isError) errors += 1; if (Array.isArray(x.paths) && x.paths.length) paths += 1; if (x.name) tools.add(x.name); } }
  out.push({ mode: c.mode, calls: c.calls, chunks: c.chunks, chars: c.chars, eps: eps.length, sessions: u.sids.length, state: u.state, attempts, errors, paths, tools: tools.size, project: u.project, learned_at: u.learned_at, failed: eps.filter((e) => e.outcome === 'failed').length });
}
const agg = (f) => {
  const g = {};
  for (const x of out) { const b = g[f(x)] ||= { units: 0, sessions: 0, calls: 0, chunks: 0, chars: 0 }; b.units++; b.sessions += x.sessions; b.calls += x.calls; b.chunks += x.chunks; b.chars += x.chars; }
  return g;
};
console.log(JSON.stringify({
  total: { units: out.length, sessions: out.reduce((a, x) => a + x.sessions, 0), calls: out.reduce((a, x) => a + x.calls, 0), chars: out.reduce((a, x) => a + x.chars, 0) },
  byState: agg((x) => x.state),
  byMode: agg((x) => x.mode),
  byModeAndState: agg((x) => `${x.mode}/${x.state}`),
  // What if the observer never ran on units that taught nothing? (oracle upper bound)
  oracleSkipNothing: (() => { const kept = out.filter((x) => x.state !== 'nothing'); return { units: kept.length, calls: kept.reduce((a, x) => a + x.calls, 0), callsSaved: out.filter((x) => x.state === 'nothing').reduce((a, x) => a + x.calls, 0) }; })(),
  // Simple deterministic gates (evaluated against learn_state as outcome proxy)
  gates: [
    ['failed=0', (x) => x.failed === 0],
    ['failed=0 && errors=0', (x) => x.failed === 0 && x.errors === 0],
    ['attempts<=3', (x) => x.attempts <= 3],
    ['eps<=2 && failed=0', (x) => x.eps <= 2 && x.failed === 0],
    ['eps<=2 && attempts<=3', (x) => x.eps <= 2 && x.attempts <= 3],
  ].map(([name, fn]) => {
    const skipped = out.filter(fn); const kept = out.filter((x) => !fn(x));
    return { name, skippedUnits: skipped.length, callsSaved: skipped.reduce((a, x) => a + x.calls, 0), skippedUnderstood: skipped.filter((x) => x.state === 'understood').length, keptCalls: kept.reduce((a, x) => a + x.calls, 0) };
  }),
  perUnit: out,
}, null, 2));
