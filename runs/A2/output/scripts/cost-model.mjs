// Deterministic estimate of the observer's input volume under two chunk sizes.
// Uses the same planSessionUnit() that production uses; tokens are estimated with
// the chars/token ratio measured on this endpoint (2.6 chars/token, live meter).
import { DatabaseSync } from 'node:sqlite';
import { planSessionUnit } from '../../snapshot/learner/sessionize.mjs';
const db = new DatabaseSync(process.argv[2] || 'data/learning-frozen.db', { readOnly: true });
const rows = db.prepare("SELECT session_id, notes, digest_mode FROM sessions_learned").all();
const units = new Map();
for (const r of rows) {
  let key;
  if (/^grouped:/.test(r.notes || '')) key = `G|${r.digest_mode}|${r.notes}`;
  else if (r.digest_mode === 'chunked' && r.notes) key = `C|${r.notes}`;
  else key = `S|${r.session_id}`;
  const u = units.get(key) || { sids: [] }; u.sids.push(r.session_id); units.set(key, u);
}
const epStmt = db.prepare('SELECT * FROM episode WHERE session_id = ? ORDER BY started_at');
const U = [];
for (const u of units.values()) {
  const eps = u.sids.flatMap((s) => epStmt.all(s)).sort((a, b) => (a.started_at || 0) - (b.started_at || 0));
  if (eps.length) U.push(eps);
}
const L1_SYS = 688, L2_SYS = 2336, NOTE = 900, DIGEST_CAP = 9000, DEPTH_CAP = 3;
function plan(eps, C) {
  const p = planSessionUnit({}, eps, { chunkChars: C, episodeChars: 1600 });
  const textChars = p.chunks.reduce((a, c) => a + c.length, 0);
  if (p.chunks.length === 1) {
    return { calls: 1, chars: textChars + L2_SYS + 600, direct: 1 };
  }
  let calls = p.chunks.length;            // L1 calls
  let chars = textChars + p.chunks.length * L1_SYS; // L1 input
  let notes = p.chunks.length;
  let depth = 0;
  while (notes * NOTE > DIGEST_CAP && depth < DEPTH_CAP) {
    const groups = Math.ceil(notes / 6);
    calls += groups;                       // L1 calls must also summarize the notes
    chars += groups * 6 * NOTE + groups * L1_SYS;
    notes = groups; depth += 1;
  }
  const digest = Math.min(notes * NOTE, DIGEST_CAP);
  calls += 1; chars += digest + L2_SYS + 600; // final observer call
  return { calls, chars, direct: 0 };
}
const CHARS_PER_TOKEN = 2.6;
const out = {};
for (const C of [6000, 9000, 11000, 12000, 13000]) {
  let calls = 0, chars = 0, direct = 0;
  for (const eps of U) { const p = plan(eps, C); calls += p.calls; chars += p.chars; direct += p.direct; }
  out[C] = { calls, directUnits: direct, inputChars: chars, estPromptTokens: Math.round(chars / CHARS_PER_TOKEN) };
}
console.log(JSON.stringify({ units: U.length, chunkResults: out, charsPerToken: CHARS_PER_TOKEN }, null, 2));
