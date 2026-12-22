// Paired, small-scale live experiment on frozen slice-A sessions.
//
// Runs the production session observer against a TEMP COPY of the frozen DB only.
// The production paths (~/.dsh-learning, /root/.dsh) are never opened for writing.
//
// usage (env): DSH_LEARNING_DB=<temp copy>, DSH_LEARNING_METER=<jsonl>, DSH_LEARNING_UNIT_CHUNK_CHARS=6000|12000
import { openStore, ensureEpisodeIndex, backfillLearnState, sessionEpisodes } from '../../snapshot/store/db.mjs';
import { config } from '../../snapshot/config.mjs';
import { observeSessions } from '../../snapshot/learner/observe-session.mjs';
import { DatabaseSync } from 'node:sqlite';
import { writeFileSync } from 'node:fs';

const SESSIONS = [
  'session-189048b9-0579-48ab-9926-3f3110303d41', // 6 ep / 9.3k chars
  'session-655caab1-0727-402d-abe3-760155297667', // 10 ep / 13.8k chars
];
const dbPath = process.env.DSH_LEARNING_DB;
if (!dbPath || !dbPath.startsWith(process.cwd())) throw new Error(`refusing non-workspace DB: ${dbPath}`);
const db = openStore(dbPath);
// Reset ONLY the two target sessions in this temp copy so the observer has work.
for (const s of SESSIONS) {
  db.prepare('DELETE FROM sessions_learned WHERE session_id = ?').run(s);
  db.prepare('UPDATE episode SET observed_at = NULL WHERE session_id = ?').run(s);
}
ensureEpisodeIndex(db);
backfillLearnState(db);
const stats = await observeSessions(db, { ...config, unitChunkChars: config.unitChunkChars }, {
  limit: 2, maxCalls: 20, order: 'recent',
});
const after = {};
for (const s of SESSIONS) {
  after[s] = {
    learned: db.prepare('SELECT digest_mode,learn_state,episodes_learned FROM sessions_learned WHERE session_id=?').get(s),
    episodes: sessionEpisodes(db, s).length,
  };
}
const evidenceSessions = SESSIONS.flatMap((s) => {
  const rows = db.prepare('SELECT id,kind,scope,status,content,evidence_refs,created_at FROM cognition').all();
  return rows.filter((r) => { try { return JSON.parse(r.evidence_refs || '[]').some((x) => String(x).startsWith(s)); } catch { return false; } });
});
const result = { arm: process.env.ARM || null, chunkChars: config.unitChunkChars, model: config.llm.models.digest, stats, after, newCognitionIds: [...new Set(evidenceSessions.map((r) => r.id))] };
writeFileSync(process.env.OUT || 'observe-result.json', JSON.stringify(result, null, 2));
console.log(JSON.stringify({ arm: result.arm, chunkChars: result.chunkChars, calls: stats.calls, sessions: stats.sessions, candidates: stats.candidates, inserted: stats.inserted, chunked: stats.chunkedSessions, notesUsed: stats.notesUsed, errors: stats.errors, after }, null, 2));
