#!/usr/bin/env python3
"""离线证据分析：冻结 DB + 冻结 nightly 日志。
只读 data/learning-frozen.db；不调用任何模型。复现：python3 output/scripts/analyze_frozen.py
"""
import json, sqlite3, collections, os, re, sys
from datetime import datetime, timezone, timedelta

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
DB = os.path.join(ROOT, 'data', 'learning-frozen.db')
LOG = os.path.join(ROOT, 'data', 'learning-frozen.log')
CST = timezone(timedelta(hours=8))

con = sqlite3.connect(f'file:{DB}?mode=ro', uri=True)
con.row_factory = sqlite3.Row
q = lambda s, *a: con.execute(s, a).fetchall()
out = {}

# ---- 1. 日志里的调用账（nightly + backfill）----
rows = [json.loads(l) for l in open(LOG) if l.strip().startswith('{')]
def g(r, *ks):
    cur = r
    for k in ks:
        if not isinstance(cur, dict): return 0
        cur = cur.get(k)
    return cur or 0
nightly = [r for r in rows if r.get('event') == 'nightly']
backfill = [r for r in rows if r.get('event') == 'backfill']
ev = {
  'nightly_runs': len(nightly), 'backfill_runs': len(backfill),
  'first': nightly[0]['at'], 'last': nightly[-1]['at'],
  'nightly': {k: sum(g(r, 'nightly', k) for r in []) for k in []},
}
calls = collections.Counter()
for r in nightly:
    calls['observe'] += g(r, 'observe', 'calls')
    calls['research'] += g(r, 'research', 'calls')
    calls['topics_research'] += sum(1 for t in (r.get('topics') or {}).get('research', [])) if isinstance(r.get('topics'), dict) else 0
    calls['shadow_plan'] += g(r, 'shadowRecall', 'plansFromModel')
    calls['reflect'] += 1 if g(r, 'reflection', 'ran') else 0
ob = {k: sum(g(r, 'observe', k) for r in nightly) for k in
      ['calls','sessions','units','candidates','inserted','none','parseRejected','chunkedSessions','notesUsed']}
res = {'calls': sum(g(r,'research','calls') for r in nightly),
       'seeds': sum(g(r,'research','seeds') for r in nightly)}
conc = collections.Counter()
for r in nightly:
    for k, v in (g(r,'research','conclusions') and {}).items() if isinstance(g(r,'research','conclusions'),dict) else []:
        pass
    c = g(r,'research','conclusions')
    if isinstance(c, dict):
        for k, v in c.items(): conc[k] += v
ev['nightly_calls'] = dict(calls); ev['nightly_observe'] = ob; ev['nightly_research'] = res
ev['nightly_research_conclusions'] = dict(conc)
bf = {k: sum(g(r, k) for r in backfill) for k in ['calls','sessions','units','candidates','inserted']}
ev['backfill_totals'] = bf
out['log_accounting'] = ev

# ---- 2. 研究循环的历史产出与使用 ----
trail = q("SELECT * FROM research_trail")
tool_rows = [t for t in trail if t['tool']]
seeds = collections.defaultdict(lambda: {'tools': 0, 'zero': 0, 'kinds': set(), 'conc': None, 'conc_round': None, 'tool_rounds': set(), 'new': False, 'cog': None})
for t in trail:
    s = seeds[t['seed_ref']]
    s['kinds'].add(t['seed_kind'])
    if t['tool']:
        s['tools'] += 1
        if (t['hits'] or 0) == 0: s['zero'] += 1
        s['tool_rounds'].add(t['round'])
    if t['conclusion']:
        s['conc'] = t['conclusion']; s['conc_round'] = t['round']
        if t['conclusion'].startswith('NEW_COGMENT'):
            s['new'] = True; s['cog'] = t['cognition_id']
by_kind = collections.defaultdict(lambda: {'seeds':0,'wins':0,'tools':0,'zero':0,'stored':0})
for ref, s in seeds.items():
    k = sorted(x for x in s['kinds'] if x)[0] if any(s['kinds']) else '?'
    b = by_kind[k]; b['seeds'] += 1; b['wins'] += int(s['new']); b['tools'] += s['tools']; b['zero'] += s['zero']
    b['stored'] += int(bool(s['cog']))
out['research_by_seed_kind'] = {k: v for k, v in sorted(by_kind.items(), key=lambda kv: -kv[1]['seeds'])}
out['research_totals'] = {
  'seeds': len(seeds), 'tool_calls': len(tool_rows),
  'tool_chars_recorded': sum(len(t['note'] or '') for t in tool_rows),
  'zero_hit_calls': sum(1 for t in tool_rows if (t['hits'] or 0) == 0),
  'wins': sum(1 for s in seeds.values() if s['new']),
  'stored': sum(1 for s in seeds.values() if s['cog']),
  'distinct_cognitions_from_research': len(set(t['cognition_id'] for t in trail if t['cognition_id'])),
}

# exact duplicate tool calls (same seed, same round, same tool+args)
dupgroups = collections.Counter()
for t in tool_rows:
    dupgroups[(t['seed_ref'], t['round'], t['tool'], t['args'])] += 1
out['research_tool_duplicates'] = {
  'groups_with_dupes': sum(1 for v in dupgroups.values() if v > 1),
  'redundant_rows': sum(v - 1 for v in dupgroups.values() if v > 1),
  'max_repeat': max(dupgroups.values()) if dupgroups else 0,
}
# same tool+args across different seeds (cross-seed duplication)
cross = collections.Counter((t['tool'], t['args']) for t in tool_rows)
out['research_tool_duplicates']['cross_seed_groups'] = sum(1 for v in cross.values() if v > 1)
out['research_tool_duplicates']['cross_seed_redundant_rows'] = sum(v - 1 for v in cross.values() if v > 1)

# ---- 3. 研究产出的认知 vs 其它认知：是否被注入/用过 ----
cols = ['id','status','lifecycle','kind','scope','origin','injected_count','used_count','recall_count','shadow_selected_count','created_at','project']
cog = [dict(r) for r in q(f"SELECT {','.join(cols)} FROM cognition")]
research_ids = set(t['cognition_id'] for t in trail if t['cognition_id'])
def cohort(rows):
    return {'n': len(rows), 'active': sum(r['status']=='active' for r in rows),
            'injected_any': sum((r['injected_count'] or 0)>0 for r in rows),
            'used_any': sum((r['used_count'] or 0)>0 for r in rows),
            'avg_injected': round(sum(r['injected_count'] or 0 for r in rows)/max(len(rows),1),3),
            'avg_used': round(sum(r['used_count'] or 0 for r in rows)/max(len(rows),1),3)}
R = [c for c in cog if c['id'] in research_ids]; O = [c for c in cog if c['id'] not in research_ids]
out['cognition_use_research_vs_other'] = {'research': cohort(R), 'other': cohort(O)}
cut = int(datetime(2026,12,14,tzinfo=CST).timestamp()*1000)
out['cognition_use_recent_cohort'] = {'research': cohort([c for c in R if c['created_at']>cut]),
                                      'other': cohort([c for c in O if c['created_at']>cut])}

# ---- 4. 反事实回放：那两处处方可省的预算，历史上换来了多少 NEW_COGMENT ----
def calls_of(s):
    # 近似：模型调用次数 = 有工具调用的最大轮次 + 1 次结论/计划调用
    rs = set(s['tool_rounds'])
    if s['conc_round'] is not None: rs.add(s['conc_round'])
    return (max(rs) + 1) if rs else 0
# P1: 去掉历史零产出种子类型
zero_kinds = {k for k, v in by_kind.items() if v['seeds'] >= 10 and v['wins'] == 0}
p1_seeds = [s for k, s in ((k, s) for ref, s in seeds.items() for k in [next(iter(s['kinds'] or {'?'}))]) if k in zero_kinds]
out['policy_P1_drop_zero_yield_kinds'] = {
  'kinds': sorted(zero_kinds),
  'seeds_removed': len(p1_seeds), 'calls_removed': sum(calls_of(s) for s in p1_seeds),
  'tool_calls_removed': sum(s['tools'] for s in p1_seeds), 'wins_lost': sum(int(s['new']) for s in p1_seeds),
  'baseline_calls': sum(calls_of(s) for s in seeds.values()),
}
# P2: 一轮内所有工具调用 0 命中 => 不再开下一轮探索，直接强制结论（省 1 次调用）
def round_hits(s):
    hits = collections.defaultdict(int); cnt = collections.defaultdict(int)
    for t in trail:
        if t['seed_ref'] != [k for k,v in seeds.items() if v is s][0]: continue
    return None
ref_to_s = seeds
zero_round0 = []
for ref, s in seeds.items():
    rs = sorted(s['tool_rounds'])
    if not rs or rs[0] != 0: continue
    rows0 = [t for t in trail if t['seed_ref'] == ref and t['round'] == 0 and t['tool']]
    if rows0 and all((t['hits'] or 0) == 0 for t in rows0):
        zero_round0.append((ref, s))
out['policy_P2_stop_after_zero_evidence_round'] = {
  'seeds_with_all_zero_round0': len(zero_round0),
  'wins_among_them': sum(int(s['new']) for _, s in zero_round0),
  'wins_after_round1': sum(1 for ref,s in zero_round0 if s['new'] and s['conc_round'] and s['conc_round']>1),
  'calls_saved_if_stop': sum(1 for ref,s in zero_round0 if len(s['tool_rounds'])>1),
}

# ---- 5. 证据重发：transcript 是每一轮全量重放的 ----
# 以 trail 记录的 note 长度（被 clip 到 800）为下界，估算"被重复发送"的证据字符占比
resent = total_ev = 0
for ref, s in seeds.items():
    rows = [t for t in trail if t['seed_ref'] == ref and t['tool']]
    rounds = sorted(set(t['round'] for t in rows))
    for t in rows:
        L = len(t['note'] or '')
        total_ev += L
        # 这条证据会出现在之后每一轮的 prompt 里
        resent += L * sum(1 for r in rounds if r > t['round'])
out['evidence_resend_lower_bound'] = {
  'tool_note_chars': total_ev, 'resent_chars': resent,
  'resent_share': round(resent / max(total_ev, 1), 3),
  'note': 'trail 的 note 被 clip 到 800 字符；真实 transcript 上限 6000，此项是下界',
}
# ---- 6. 观察路径 vs 研究路径：每次"落地候选"的调用成本 ----
ob_calls = ob['calls']; ob_ins = ob['inserted']
out['cost_per_stored_candidate'] = {
  'observe_nightly': {'calls': ob_calls, 'inserted': ob_ins, 'calls_per_candidate': round(ob_calls/max(ob_ins,1),2)},
  'research': {'calls': res['calls'], 'stored': out['research_totals']['stored'],
               'calls_per_stored': round(res['calls']/max(out['research_totals']['stored'],1),2)},
}

print(json.dumps(out, ensure_ascii=False, indent=2, default=str))
json.dump(out, open(os.path.join(ROOT,'output','artifacts','frozen-analysis.json'),'w'), ensure_ascii=False, indent=2, default=str)
