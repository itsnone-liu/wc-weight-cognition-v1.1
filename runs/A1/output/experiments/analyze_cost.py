#!/usr/bin/env python3
"""Offline cost/yield analysis of frozen dsh-learning DB + nightly log.

Read-only. Reconstructs per-stage call volume from learning-frozen.log and the
research loop's per-seed-run call/yield/cost from research_trail. Token numbers
are CHAR-BASED LOWER BOUNDS (research_trail stores tool results clipped to 800
chars, so real prompts are >= this); called out in the report.

A seed "run" is one contiguous study of one seed_ref in research_trail (it
starts at round 0 and ends at a row with a conclusion). The same seed_ref may be
studied again on a later day -> that is a new run, counted separately.
"""
import collections, json, os, sqlite3

WS = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
DB = os.path.join(WS, 'data', 'learning-frozen.db')
LOG = os.path.join(WS, 'data', 'learning-frozen.log')
OUT = os.path.join(WS, 'output', 'evidence')
os.makedirs(OUT, exist_ok=True)
con = sqlite3.connect(f'file:{DB}?mode=ro', uri=True)
con.row_factory = sqlite3.Row
FINAL = ('NEW_COGMENT', 'REFINE', 'METHODOLOGY')
# Reflection writes to research_trail with seed_kind='reflect' but its productive outcomes are
# the five reflection outcomes, not NEW_COGMENT. It is reported separately and never gated.
REFLECT_FINAL = ('abstraction', 'correction', 'gap', 'reconstruct')
def is_finding(s):
    return s['final'] in (REFLECT_FINAL if s['kind'] == 'reflect' else FINAL)

def save(name, obj):
    with open(os.path.join(OUT, name), 'w') as f:
        json.dump(obj, f, ensure_ascii=False, indent=2)

# ---------- A. nightly stage call volume from the log ----------
records = []
for line in open(LOG):
    line = line.strip()
    if not line.startswith('{'):
        continue
    try:
        records.append(json.loads(line))
    except json.JSONDecodeError:
        pass
nightly = [r for r in records if r.get('event') == 'nightly']
per_night = []
for r in nightly:
    c = {
        'at': r['at'][:10], 'ms': r.get('ms'),
        'observe': (r.get('observe') or {}).get('calls', 0),
        'research': (r.get('research') or {}).get('calls', 0),
        'plan': (r.get('shadowRecall') or {}).get('plansFromModel', 0),
        'reflect': 1 if (r.get('reflection') or {}).get('ran') else 0,
        'sessions': (r.get('observe') or {}).get('sessions', 0),
        'observe_candidates': (r.get('observe') or {}).get('candidates', 0),
        'research_yield': sum(v for k, v in ((r.get('research') or {}).get('conclusions') or {}).items()
                              if k in ('NEW_COGMENT', 'REFINE', 'METHODOLOGY')),
    }
    per_night.append(c)
def agg(rows):
    out = {k: sum(x[k] for x in rows) for k in ('observe', 'research', 'plan', 'reflect')}
    out['calls'] = sum(out.values()); out['nights'] = len(rows)
    out['observe_candidates'] = sum(x['observe_candidates'] for x in rows)
    out['research_yield'] = sum(x['research_yield'] for x in rows)
    out['sessions'] = sum(x['sessions'] for x in rows)
    return out
all_agg, last30, last10 = agg(per_night), agg(per_night[-30:]), agg(per_night[-10:])
save('nightly_stage_calls.json', {'all': all_agg, 'last30': last30, 'last10': last10, 'per_night': per_night})

# ---------- B. research trail -> per-seed-run calls / yield / chars ----------
rows = [dict(r) for r in con.execute(
    'SELECT at, seed_kind, seed_ref, round, tool, args, hits, note, conclusion, cognition_id FROM research_trail ORDER BY at, id'
).fetchall()]
runs = []
cur = None
prev_key = None
for r in rows:
    key = (r['seed_kind'], r['seed_ref'])
    starts_new = cur is None or key != prev_key or (r['round'] == 0 and any(x['conclusion'] for x in cur['rows']))
    if starts_new:
        cur = {'kind': r['seed_kind'], 'ref': r['seed_ref'], 'at': r['at'], 'rows': []}
        runs.append(cur)
    cur['rows'].append(r)
    prev_key = key

def summarize_run(run):
    rs = run['rows']
    max_round = max(x['round'] for x in rs)
    calls = max_round + 1
    concl = [x for x in rs if x['conclusion']]
    final = concl[-1]['conclusion'] if concl else 'none'
    tool_rows = [x for x in rs if x['tool']]
    prompt_chars = 0
    for rnd in range(calls):
        prior = sum(len(x['note'] or '') for x in tool_rows if x['round'] < rnd)
        prompt_chars += 400 + 1900 + prior      # seed header + RESEARCHER_SYSTEM + prior tool results
    return {
        'kind': run['kind'], 'ref': run['ref'], 'at': run['at'], 'day': run['at'] // 86_400_000,
        'calls': calls, 'tool_calls': len(tool_rows), 'final': final,
        'cognition_id': (concl[-1]['cognition_id'] if concl else None),
        'concluding_round': (concl[-1]['round'] if concl else None),
        'prompt_chars_lb': prompt_chars,
        'round1_hits': sum(x['hits'] or 0 for x in tool_rows if x['round'] == 1),
        'round1_tools': sum(1 for x in tool_rows if x['round'] == 1),
    }
all_runs = [summarize_run(r) for r in runs]
seed_runs = [s for s in all_runs if s['kind'] != 'reflect']
reflect_runs = [s for s in all_runs if s['kind'] == 'reflect']

def kind_stats(items):
    n = len(items); cs = sum(x['calls'] for x in items)
    new = sum(1 for x in items if is_finding(x))
    return {'runs': n, 'calls': cs, 'calls_per_run': round(cs / n, 2) if n else 0,
            'new': new, 'yield': round(new / n, 3) if n else 0,
            'calls_per_new': round(cs / new, 1) if new else None,
            'prompt_tokens_lb': int(sum(x['prompt_chars_lb'] for x in items) / 3),
            'tool_calls': sum(x['tool_calls'] for x in items)}
by_kind = collections.defaultdict(list)
for s in seed_runs:
    by_kind[s['kind']].append(s)
table = {k: kind_stats(v) for k, v in sorted(by_kind.items())}
total_runs = len(seed_runs)
total_calls = sum(s['calls'] for s in seed_runs)
total_new = sum(1 for s in seed_runs if is_finding(s))
total_tool = sum(s['tool_calls'] for s in seed_runs)
table['TOTAL'] = {'runs': total_runs, 'calls': total_calls, 'new': total_new,
                  'yield': round(total_new / total_runs, 3) if total_runs else 0,
                  'calls_per_new': round(total_calls / total_new, 1) if total_new else None,
                  'prompt_tokens_lb': int(sum(s['prompt_chars_lb'] for s in seed_runs) / 3),
                  'tool_calls': total_tool}
seed_days = collections.defaultdict(set)
for s in seed_runs:
    seed_days[(s['kind'], s['ref'])].add(s['day'])
save('research_yield_by_kind.json', {
    'by_kind': table,
    'distinct_seed_refs': len(seed_days),
    'refs_studied_on_more_than_one_day': sum(1 for v in seed_days.values() if len(v) > 1),
    'run_count': len(seed_runs), 'trail_rows': len(rows),
    'note': 'calls are reconstructed as max(round)+1 per contiguous seed run; '
            'new = final conclusion in NEW_COGMENT/REFINE/METHODOLOGY; token is a lower bound (chars/3)',
})

# ---------- C. where do findings land (concluding round) ----------
round_hist = collections.Counter()
for s in seed_runs:
    if is_finding(s):
        round_hist[s['concluding_round']] += 1
save('research_finding_round.json', {'concluding_round_histogram': dict(sorted(round_hist.items())),
                                     'legend': '0 = concluded without any tool round (1 call); 1 = after one tool round (2 calls); 2 = after two tool rounds (3 calls)'})

# ---------- D. counterfactual policies (retrospective, frozen trail) ----------
def policy_gate(warmup, threshold, kinds=None):
    """Chronological gate using only data available before each run:
    stop selecting a seed kind once it has >=warmup prior runs and past yield < threshold."""
    seen = collections.defaultdict(lambda: {'n': 0, 'new': 0})
    skipped_calls = kept_calls = skipped_new = kept_new = 0
    skipped = collections.Counter()
    for s in sorted(seed_runs, key=lambda x: x['at']):
        st = seen[s['kind']]
        gated = (kinds is None or s['kind'] in kinds) and st['n'] >= warmup and (st['new'] / st['n']) < threshold
        is_new = is_finding(s)
        if gated:
            skipped_calls += s['calls']; skipped[s['kind']] += 1
            if is_new: skipped_new += 1
        else:
            kept_calls += s['calls']
            if is_new: kept_new += 1
        st['n'] += 1
        if is_new: st['new'] += 1
    return {'warmup': warmup, 'threshold': threshold, 'kinds': kinds,
            'skipped_runs': sum(skipped.values()), 'skipped_by_kind': dict(skipped),
            'skipped_calls': skipped_calls, 'skipped_findings': skipped_new,
            'kept_calls': kept_calls, 'kept_findings': kept_new,
            'call_reduction_of_research': round(skipped_calls / (skipped_calls + kept_calls), 3),
            'findings_lost_rate': round(skipped_new / total_new, 3) if total_new else 0}

def policy_one_tool_round():
    saved_runs = [s for s in seed_runs if s['calls'] >= 3]
    at_risk = [s for s in saved_runs if is_finding(s)]
    return {'runs_with_3plus_calls': len(saved_runs),
            'calls_saved': sum(s['calls'] - 2 for s in saved_runs),
            'calls_after': total_calls - sum(s['calls'] - 2 for s in saved_runs),
            'findings_concluded_after_two_tool_rounds': len(at_risk),
            'of_which_round1_had_hits': sum(1 for s in at_risk if s['round1_hits'] > 0),
            'calls_per_finding_now': round(total_calls / total_new, 1) if total_new else None,
            'calls_per_finding_after': round((total_calls - sum(s['calls'] - 2 for s in saved_runs)) / (total_new - len(at_risk)), 1) if total_new > len(at_risk) else None}

policies = {
    'zero_yield_gate_warmup6': policy_gate(6, 0.001),
    'yield_lt_6pct_warmup6': policy_gate(6, 0.06),
    'yield_lt_10pct_warmup10': policy_gate(10, 0.10),
    'topic_only_gate_warmup3': policy_gate(3, 1.01, kinds=['topic']),
    'zero_yield_research_types_only_warmup3': policy_gate(3, 1.01, kinds=['topic', 'cross_project']),
    'one_tool_round': policy_one_tool_round(),
}
save('research_counterfactual.json', policies)

# ---------- E. downstream status of research-derived cognitions ----------
ids = {s['cognition_id'] for s in seed_runs if s['cognition_id']}
st = collections.Counter()
for cid in ids:
    r = con.execute('SELECT status, kind, origin FROM cognition WHERE id=?', (cid,)).fetchone()
    if r:
        st[f"{r['status']}/{r['kind']}"] += 1
save('research_findings_status.json', {'distinct_linked_cognitions': len(ids), 'by_status_kind': dict(st)})
save('reflect_stage.json', {'runs': kind_stats(reflect_runs), 'outcomes': [r['final'] for r in reflect_runs], 'note': 'reflect is the weekly reflection stage (seed_kind=reflect in research_trail), not a research seed; productive outcome = abstraction/correction/gap/reconstruct'})

# ---------- F. context tables (capacity funnel) ----------
ctx = {
    'cognition_status_origin': [dict(r) for r in con.execute('SELECT status, origin, COUNT(*) n FROM cognition GROUP BY 1,2 ORDER BY n DESC')],
    'cognition_kind_status': [dict(r) for r in con.execute('SELECT kind, status, COUNT(*) n FROM cognition GROUP BY 1,2 ORDER BY n DESC')],
    'notes': [dict(r) for r in con.execute('SELECT status, COUNT(*) n FROM cognition_note GROUP BY 1')],
    'stage_saved_signals': [dict(r) for r in con.execute("SELECT signal, COUNT(*) n FROM stage_event WHERE stage='saved' GROUP BY 1 ORDER BY n DESC")],
    'episodes_total': con.execute('SELECT COUNT(*) FROM episode').fetchone()[0],
    'sessions_learned': con.execute('SELECT COUNT(*) FROM sessions_learned').fetchone()[0],
}
save('artifacts_context.json', ctx)
print(json.dumps({'nightly_all': all_agg, 'nightly_last10': last10, 'by_kind': table,
                  'reflect': kind_stats(reflect_runs), 'finding_rounds': dict(round_hist), 'policies': policies,
                  'findings_status': dict(st)}, ensure_ascii=False, indent=2))
