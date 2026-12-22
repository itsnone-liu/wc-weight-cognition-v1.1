import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { openStore, recordTrail } from '../store/db.mjs';
import { seedYieldPriors, filterSeedsByYield } from '../learner/research.mjs';

const mk = () => openStore(join(mkdtempSync(join(tmpdir(), 'dshl-yield-')), 'learning.db'));

test('yield priors count only decided seeds and the filter is opt-in', () => {
  const db = mk();
  for (let i = 0; i < 12; i += 1) {
    recordTrail(db, { seed_kind: 'topic', seed_ref: `t${i}`, conclusion: 'NOTHING' });
  }
  for (let i = 0; i < 12; i += 1) {
    recordTrail(db, { seed_kind: 'note', seed_ref: `n${i}`,
      conclusion: i < 6 ? 'NEW_COGMENT' : 'NOTHING' });
  }
  recordTrail(db, { seed_kind: 'topic', seed_ref: 't-open' }); // 未决，不计入
  const priors = seedYieldPriors(db);
  assert.equal(priors.get('topic').decided, 12);
  assert.equal(priors.get('note').wins, 6);
  assert.equal(priors.get('topic').rate, 0);

  const seeds = [{ kind: 'topic', ref: 'a' }, { kind: 'note', ref: 'b' }, { kind: 'new_kind', ref: 'c' }];
  const r = filterSeedsByYield(db, seeds, { minRate: 0.05, minSamples: 10 });
  assert.deepEqual(r.seeds.map((s) => s.ref), ['b', 'c']);
  assert.deepEqual(r.dropped.map((s) => s.ref), ['a']);
  assert.equal(filterSeedsByYield(db, seeds, { minRate: 0 }).seeds.length, 3);
  assert.equal(filterSeedsByYield(db, [{ kind: 'topic', ref: 'x' }], { minRate: 0.05, minSamples: 10 }).seeds.length, 1);
});
