import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { openStore, upsertEpisode, recordTrail } from '../store/db.mjs';
import { triageSeed, selectSeeds, runResearch } from '../learner/research.mjs';

const mk = () => openStore(join(mkdtempSync(join(tmpdir(), 'dshl-triage-')), 'learning.db'));
const ep = (n, { session = 'sA', outcome = 'ok', project = 'proj', objective = `objective ${n}`, digest = 'bash:aaa' } = {}) => ({
  episode_id: `${session}#t${n}`, session_id: session, machine_id: 'm1', project,
  started_at: Date.now() - 3_600_000 + n * 60_000,
  ended_at: Date.now() - 3_600_000 + n * 60_000 + 1000,
  objective, result: `result ${n}`,
  attempts: JSON.stringify([{ seq: 1, name: 'bash', digest, args: 'ls', isError: outcome === 'failed' }]),
  outcome, evidence_refs: JSON.stringify([{ session_id: session, seq: n }]), raw_bytes: 10,
});

test('triage: empty objective is skipped without a model call', () => {
  const db = mk();
  const d = ep(1, { objective: '?' });
  upsertEpisode(db, d);
  const seed = { kind: 'unexplained_failure', ref: d.episode_id, episode: d, weight: 1 };
  assert.deepEqual(triageSeed(db, seed), { skip: true, reason: 'empty_objective' });
});

test('triage: a seed with a recent conclusion and no new episodes is skipped', () => {
  const db = mk();
  const d = ep(1);
  upsertEpisode(db, d);
  recordTrail(db, { seed_kind: 'unexplained_failure', seed_ref: d.episode_id, round: 2, conclusion: 'NOTHING' });
  const seed = { kind: 'unexplained_failure', ref: d.episode_id, episode: d, weight: 1 };
  assert.equal(triageSeed(db, seed).reason, 'recent_duplicate_no_new_material');
});

test('triage: a new episode in the same session re-opens the seed', () => {
  const db = mk();
  const d = ep(1);
  upsertEpisode(db, d);
  recordTrail(db, { seed_kind: 'unexplained_failure', seed_ref: d.episode_id, round: 2, conclusion: 'NOTHING' });
  const later = ep(2);
  later.started_at = Date.now();
  later.ended_at = Date.now() + 1000;
  upsertEpisode(db, later);
  const seed = { kind: 'unexplained_failure', ref: d.episode_id, episode: d, weight: 1 };
  assert.equal(triageSeed(db, seed).skip, false);
});

test('triage: low-yield kinds get one slot per day, first one passes', () => {
  const db = mk();
  const d1 = ep(1), d2 = ep(2);
  upsertEpisode(db, d1); upsertEpisode(db, d2);
  const s1 = { kind: 'topic', ref: 'topic-1', weight: 1 };
  const s2 = { kind: 'topic', ref: 'topic-2', weight: 1 };
  assert.equal(triageSeed(db, s1).skip, false);
  recordTrail(db, { seed_kind: 'topic', seed_ref: 'topic-1', round: 2, conclusion: 'NOTHING' });
  assert.equal(triageSeed(db, s2).reason, 'low_yield_kind_daily_quota');
});

test('triage: reflection seeds are never gated', () => {
  const db = mk();
  assert.equal(triageSeed(db, { kind: 'reflect', ref: 'periodic', weight: 1 }).skip, false);
});

test('runResearch: gated seeds are recorded as triaged_out and non-gated seeds are still researched', async () => {
  const db = mk();
  for (let i = 0; i < 3; i += 1) upsertEpisode(db, ep(i, { session: 'sA', objective: '?' }));
  upsertEpisode(db, ep(9, { session: 'sB', objective: 'real question' }));
  const cfg = {
    llm: { maxPromptChars: 14_000, models: { research: 'strong-model' }, model: 'flash' },
    researchRounds: 2, researchCallsPerSeed: 6, researchEvidenceChars: 6000,
    researchSeedsPerRun: 4, researchOpenSampleRatio: 100, researchNoteSeeds: 0,
    researchTriage: { enabled: true, windowDays: 14, lowYieldPerDay: 1, lowYieldKinds: [] },
  };
  let calls = 0;
  const completeFn = async () => { calls += 1; return '{"conclude":{"type":"NOTHING"}}'; };
  const stats = await runResearch(db, cfg, { seeds: 4, completeFn, openPercent: 100, noteSeeds: 0, foreignSeeds: 0, day: '2026-12-22' });
  assert.ok(stats.triaged.skipped >= 1, 'empty-objective seeds must be gated');
  assert.ok(calls > 0, 'the seed with a real question still reaches the model');
  assert.ok(stats.triaged.skipped === 3, `expected 3 gated, got ${stats.triaged.skipped}`);
});
