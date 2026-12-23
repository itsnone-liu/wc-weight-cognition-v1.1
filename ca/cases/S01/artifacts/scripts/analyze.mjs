// Deterministic budget analysis over the frozen learning DB + nightly log.
// No model calls: everything here is re-analysis of recorded decisions.
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import { planSessionUnit } from '../../snapshot/learner/sessionize.mjs';

const dbPath = process.argv[2] || 'data/learning-frozen.db';
const logPath = process.argv[3] || 'data/learning-frozen.log';
const db = new DatabaseSync(dbPath, { readOnly: true });
const out = {};

// ── 1. nightly log: calls & outcomes by stage ──────────────────────────────
const lines = readFileSync(logPath, 'utf8').split('\n').filter(Boolean);
const records = lines.map((l) => { try { return JSON.parse(l); } catch { return null; } }).filter(Boolean);
const nights = records.filter((o) => o.event === 'nightly' && o.observe && o.research);
const sumNight = (arr) => {
  const s = { nights: arr.length, obsCalls: 0, obsInserted: 0, obsCandidates: 0, resCalls: 0, resSeeds: 0, resNew: 0, resNothing: 0, resOther: 0, resToolCalls: 0, reflCalls: 0, reflRan: 0, collectBytes: 0 };
  for (const n of arr) {
    s.obsCalls += n.observe.calls || 0; s.obsInserted += n.observe.inserted || 0; s.obsCandidates += n.observe.candidates || 0;
    s.resCalls += n.research?.calls || 0; s.resSeeds += n.research?.seeds || 0; s.resToolCalls += n.research?.toolCalls || 0;
    const c = n.research?.conclusions || {};
    s.resNew += c.NEW_COGMENT || 0; s.resNothing += c.NOTHING || 0;
    for (const k of Object.keys(c)) if (!['NEW_COGMENT', 'NOTHING'].includes(k)) s.resOther += c[k];
    if (n.reflection?.ran) { s.reflRan += 1; s.reflCalls += 1; }
    s.collectBytes += n.collect?.bytes || 0;
  }
  return s;
};
out.nightly = { all: sumNight(nights), last30: sumNight(nights.slice(-30)), last14: sumNight(nights.slice(-14)), last7: sumNight(nights.slice(-7)) };

// ── 2. research_trail: replay policy counterfactuals ──────────────────────
const trail = db.prepare('SELECT * FROM research_trail ORDER BY id').all();
const seeds = new Map();
for (const r of trail) {
  const k = `${r.seed_kind}|${r.seed_ref}`;
  const o = seeds.get(k) || { kind: r.seed_kind, ref: r.seed_ref, rounds: new Set(), toolRows: 0, conclusion: null, conclusionRound: null, cognitionId: null, at: null, question: null };
  o.rounds.add(r.round); o.toolRows += r.tool ? 1 : 0;
  if (r.conclusion) { o.conclusion = r.conclusion; o.conclusionRound = r.round; o.cognitionId = r.cognition_id; o.at = r.at; }
  if (r.question) o.question = r.question;
  seeds.set(k, o);
}
const seedList = [...seeds.values()];
const callsOf = (s) => s.rounds.size; // every round with any row consumed one completion
const policy = (fn) => {
  const kept = seedList.filter(fn);
  return {
    seeds: kept.length,
    calls: kept.reduce((a, s) => a + callsOf(s), 0),
    newCogs: kept.filter((s) => s.conclusion === 'NEW_COGMENT').length,
    nothing: kept.filter((s) => s.conclusion === 'NOTHING').length,
    other: kept.filter((s) => !['NEW_COGMENT', 'NOTHING'].includes(s.conclusion)).length,
  };
};
const baseline = policy(() => true);
out.researchReplay = {
  baseline,
  roundCap1: policy((s) => {
    // counterfactual: seed would have been forced to conclude after round 0.
    // We can only observe the real outcome; a seed whose real conclusion came at round>=1
    // would have been cut earlier. Count retained NEW only when it happened at round 0.
    if (s.conclusionRound === 0) return true;
    return s.rounds.size <= 2; // one call = round 0 only (2 tool-calls rows still round 0)
  }),
};
// simpler exact policy stats
const byCallRound = {};
for (const s of seedList) {
  const key = s.conclusion || 'none';
  const r = s.conclusionRound;
  const b = byCallRound[`concRound=${r}`] ||= { seeds: 0, calls: 0, new: 0, nothing: 0, other: 0 };
  b.seeds++; b.calls += callsOf(s);
  if (key === 'NEW_COGMENT') b.new++; else if (key === 'NOTHING') b.nothing++; else b.other++;
}
out.researchByConclusionRound = byCallRound;
const byKind = {};
for (const s of seedList) {
  const b = byKind[s.kind] ||= { seeds: 0, calls: 0, toolRows: 0, new: 0, nothing: 0, other: 0 };
  b.seeds++; b.calls += callsOf(s); b.toolRows += s.toolRows;
  if (s.conclusion === 'NEW_COGMENT') b.new++; else if (s.conclusion === 'NOTHING') b.nothing++; else b.other++;
}
out.researchByKind = byKind;
// round-2 new: what kinds & do they overlap existing cognitions?
const cogs = db.prepare('SELECT id,kind,status,content,created_at,evidence_refs,scope,project FROM cognition').all();
const byId = new Map(cogs.map((c) => [c.id, c]));
const grams = (s) => { const t = String(s).replace(/\s+/g, ''); const g = new Set(); for (let i = 0; i < t.length - 1; i += 1) g.add(t.slice(i, i + 2)); return g; };
const sim = (a, b) => { let n = 0; for (const x of a) if (b.has(x)) n += 1; return n / (a.size + b.size - n || 1); };
const sessionSet = (refs) => { try { return new Set(JSON.parse(refs || '[]').map((x) => String(x).split('#')[0])); } catch { return new Set(); } };
const researchCogs = trail.filter((r) => r.cognition_id).map((r) => ({ ...r, cog: byId.get(r.cognition_id) })).filter((r) => r.cog);
out.researchCogs = { n: researchCogs.length, kinds: {}, round2Kinds: {} };
for (const r of researchCogs) {
  out.researchCogs.kinds[r.cog.kind] = (out.researchCogs.kinds[r.cog.kind] || 0) + 1;
  if (r.round >= 1) out.researchCogs.round2Kinds[r.cog.kind] = (out.researchCogs.round2Kinds[r.cog.kind] || 0) + 1;
}
// duplication of research NEW against any pre-existing cognition (bigram > 0.5)
let dupAny = 0, dupAnyRound2 = 0;
const dupExamples = [];
for (const r of researchCogs) {
  const g = grams(r.cog.content);
  let best = 0, bestId = null;
  for (const c of cogs) {
    if (c.id === r.cog.id) continue;
    if (c.created_at > r.cog.created_at) continue;
    const s = sim(g, grams(c.content));
    if (s > best) { best = s; bestId = c.id; }
  }
  if (best > 0.5) { dupAny++; if (r.round >= 1) dupAnyRound2++; if (dupExamples.length < 8) dupExamples.push({ cog: r.cog.id, seedKind: r.seed_kind, round: r.round, best: Number(best.toFixed(2)), prior: bestId }); }
}
out.researchCogs.dupAnyPriorOver05 = dupAny;
out.researchCogs.dupAnyPriorOver05Round2 = dupAnyRound2;
out.researchCogs.dupExamples = dupExamples;
// same-session prior cognition
let sameSessionPrior = 0;
for (const r of researchCogs) {
  const sess = sessionSet(r.cog.evidence_refs);
  const prior = cogs.filter((c) => c.id !== r.cog.id && c.created_at < r.cog.created_at && [...sessionSet(c.evidence_refs)].some((s) => sess.has(s)));
  if (prior.length) sameSessionPrior++;
}
out.researchCogs.sameSessionPriorCognition = sameSessionPrior;

// ── 3. L1 chunk overhead: sessions that were chunked but would fit directly ─
const learned = db.prepare("SELECT session_id, digest_mode, learn_state, notes FROM sessions_learned WHERE digest_mode='chunked'").all();
const epStmt = db.prepare('SELECT * FROM episode WHERE session_id = ? ORDER BY started_at');
let chunkedTotal = 0, chunkedWouldFit = 0, chunksForFit = 0, charsSavedIfDirect = 0;
const fitExamples = [];
const MAX_DIRECT = 13000; // prompt ceiling 14000 minus header/system/tail
for (const s of learned) {
  const eps = epStmt.all(s.session_id);
  if (!eps.length) continue;
  chunkedTotal += 1;
  // production params
  const plan = planSessionUnit({ session_id: s.session_id }, eps, { chunkChars: 6000, episodeChars: 1600 });
  const total = plan.chunks.reduce((a, c) => a + c.length, 0);
  if (total <= MAX_DIRECT) {
    chunkedWouldFit += 1;
    chunksForFit += plan.chunks.length;
    // L1 calls = chunks; L2 = 1. Direct = 1. Char overhead: L1 inputs (full trace)
    // plus L2 notes (<=900/chunk) are paid on top of a single direct input of `total`.
    charsSavedIfDirect += total + Math.min(900, 900) * plan.chunks.length; // conservative: L1 reads full trace + L2 reads notes
    if (fitExamples.length < 8) fitExamples.push({ session: s.session_id, episodes: eps.length, chars: total, chunks: plan.chunks.length, state: s.learn_state });
  }
}
out.l1ChunkOverhead = {
  chunkedSessions: chunkedTotal,
  wouldFitDirectUnder13000Chars: chunkedWouldFit,
  pctWouldFit: chunkedTotal ? +(100 * chunkedWouldFit / chunkedTotal).toFixed(1) : 0,
  l1CallsSpentOnThem: chunksForFit,
  callsSavedIfDirect: chunksForFit, // direct path is 1 L2 call instead of chunks+1
  inputCharsOverhead: charsSavedIfDirect,
  examples: fitExamples,
};

// ── 4. store duplication / capacity ───────────────────────────────────────
const active = cogs.filter((c) => c.status === 'active');
let dupPairs = 0;
const activeGrams = active.map((c) => grams(c.content));
for (let i = 0; i < active.length; i += 1) for (let j = i + 1; j < active.length; j += 1) if (sim(activeGrams[i], activeGrams[j]) > 0.6) dupPairs += 1;
out.store = {
  cognitions: cogs.length,
  active: active.length,
  activeChars: active.reduce((a, c) => a + c.content.length, 0),
  activeNearDuplicatePairsOver06: dupPairs,
  activeStatusMix: active.reduce((a, c) => { a[c.kind] = (a[c.kind] || 0) + 1; return a; }, {}),
};

console.log(JSON.stringify(out, null, 2));
