// Live experiment: the two slice-V sessions that keep hitting unitMaxCalls=8.
//
// Production trace (frozen log): session-0717b300 and session-25533126 consumed 8
// observer calls on 5 nights without advancing their watermark. This runs the same
// observer against a TEMP DB copy with chunkChars=12000 and the default unit cap 8,
// to see whether the adaptive direct/chunk threshold alone lets them finish.
import { openStore, ensureEpisodeIndex, backfillLearnState, sessionEpisodes } from '../../snapshot/store/db.mjs';
import { config } from '../../snapshot/config.mjs';
import { observeSessions } from '../../snapshot/learner/observe-session.mjs';
import { writeFileSync } from 'node:fs';

const SESSIONS = [
  'session-0717b300-87f2-4862-9dbe-2239fa51e135', // 42 ep / 58.4k chars
  'session-25533126-5c26-45da-ab5c-1377f00f3c8a', // 52 ep / 71.9k chars
];
const dbPath = process.env.DSH_LEARNING_DB;
if (!dbPath || !dbPath.startsWith(process.cwd())) throw new Error(`refusing non-workspace DB: ${dbPath}`);
const db = openStore(dbPath);
for (const s of SESSIONS) {
  db.prepare('DELETE FROM sessions_learned WHERE session_id = ?').run(s);
  db.prepare('UPDATE episode SET observed_at = NULL WHERE session_id = ?').run(s);
}
ensureEpisodeIndex(db);
backfillLearnState(db);
const stats = await observeSessions(db, { ...config, unitChunkChars: config.unitChunkChars }, {
  limit: 2, maxCalls: 40, order: 'recent',
});
const after = {};
for (const s of SESSIONS) after[s] = {
  episodes: sessionEpisodes(db, s).length,
  learned: db.prepare('SELECT digest_mode,learn_state,episodes_learned,learned_until FROM sessions_learned WHERE session_id=?').get(s),
};
writeFileSync(process.env.OUT || 'oversized-result.json', JSON.stringify({ arm: 'oversized-chunk12000', chunkChars: config.unitChunkChars, stats, after }, null, 2));
console.log(JSON.stringify({ arm: 'oversized-chunk12000', chunkChars: config.unitChunkChars, calls: stats.calls, sessions: stats.sessions, candidates: stats.candidates, inserted: stats.inserted, unitCapped: stats.unitCapped, chunked: stats.chunkedSessions, notesUsed: stats.notesUsed, errors: stats.errors, after }, null, 2));
