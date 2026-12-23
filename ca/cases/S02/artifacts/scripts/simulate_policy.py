#!/usr/bin/env python3
"""反事实回放：用冻结 research_trail 重放三种低成本调度策略。
只读 DS；输出 output/artifacts/policy-simulation.json。
"""
import json, sqlite3, os, collections
from datetime import datetime, timezone, timedelta
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
DB = os.path.join(ROOT, 'data', 'learning-frozen.db')
con = sqlite3.connect(f'file:{DB}?mode=ro', uri=True); con.row_factory = sqlite3.Row
trail = [dict(r) for r in con.execute('SELECT * FROM research_trail ORDER BY id')]

seeds = {}
for t in trail:
    ref = t['seed_ref']
    s = seeds.setdefault(ref, {'kind': t['seed_kind'], 'first_at': t['at'], 'tools': 0, 'zero': 0,
                               'rounds': set(), 'first_round_hits': [], 'conc': None, 'conc_round': None,
                               'new': False, 'cog': None, 'rows': []})
    s['rows'].append(t)
    if t['tool']:
        s['tools'] += 1; s['rounds'].add(t['round'])
        if (t['hits'] or 0) == 0: s['zero'] += 1
    if t['conclusion']:
        s['conc'] = t['conclusion']; s['conc_round'] = t['round']
        if t['conclusion'].startswith('NEW_COGMENT'): s['new'] = True; s['cog'] = t['cognition_id']

def model_calls(s):
    # 一次模型调用 = 一轮计划/结论；seed 实际用到的轮次 = max(tool round, conclusion round)+1
    rs = set(s['rounds'])
    if s['conc_round'] is not None: rs.add(s['conc_round'])
    return (max(rs) + 1) if rs else 0

base = {'seeds': len(seeds), 'calls': sum(model_calls(s) for s in seeds.values()),
        'tools': sum(s['tools'] for s in seeds.values()), 'wins': sum(int(s['new']) for s in seeds.values())}
out = {'baseline': base}

# ---- 观察量 1：同一 seed 被隔夜重复研究（14 天冷却之外）----
byfirst = sorted(seeds.items(), key=lambda kv: kv[1]['first_at'])
seen_after = collections.Counter()
repeats = []
for ref, s in byfirst:
    # 没有 seed 复用记录，但 trail 里同一 seed_ref 可能跨多天
    times = sorted(set(t['at'] for t in s['rows']))
    span = (times[-1] - times[0]) / 86400000 if times else 0
    if span >= 13: repeats.append({'ref': ref, 'kind': s['kind'], 'span_days': round(span,1), 'tools': s['tools'], 'new': s['new']})
out['repeat_researched_seeds'] = {'n': len(repeats), 'detail_head': repeats[:10]}

# ---- 观察量 2：第一轮工具命中数 -> 最终是否有 NEW_COGMENT ----
bucket = collections.defaultdict(lambda: {'seeds': 0, 'wins': 0, 'calls': 0})
for ref, s in seeds.items():
    r0 = [t for t in s['rows'] if t['round'] == 0 and t['tool']]
    if not r0: bucket['no_tool_round0']['seeds'] += 1; bucket['no_tool_round0']['wins'] += int(s['new']); continue
    h = sum((t['hits'] or 0) for t in r0)
    k = 'hits=0' if h == 0 else ('hits=1-5' if h <= 5 else 'hits>5')
    b = bucket[k]; b['seeds'] += 1; b['wins'] += int(s['new']); b['calls'] += model_calls(s)
out['first_round_evidence_vs_win'] = {k: {**v, 'winrate': round(v['wins']/max(v['seeds'],1),3)} for k, v in bucket.items()}

# ---- 策略 A：零证据首轮 -> 不再继续探索，直接强制结论（省 max(0, calls-2) 次调用）----
zero_r0 = [(ref, s) for ref, s in seeds.items()
           if (lambda r0: bool(r0) and all((t['hits'] or 0) == 0 for t in r0))([t for t in s['rows'] if t['round'] == 0 and t['tool']])]
out['policy_A_stop_after_zero_evidence_round0'] = {
    'seeds': len(zero_r0),
    'wins': sum(int(s['new']) for _, s in zero_r0),
    'wins_from_round_gt0': sum(1 for _, s in zero_r0 if s['new'] and s['conc_round'] and s['conc_round'] > 0),
    'calls_saved': sum(max(0, model_calls(s) - 2) for _, s in zero_r0),
    'calls_total_these_seeds': sum(model_calls(s) for _, s in zero_r0),
    'note': '省下的是第 2 轮及之后的计划调用；结论调用仍保留；0 命中的首轮仍保留',
}

# ---- 策略 B：按 seed_kind 的“历史先验产出/成本”做 ε-greedy 预算分配 ----
# 严格在线：每个 seed 的判断只用“更早结束”的同 kind seed 的结果；初始各给 5 个探索名额。
state = collections.defaultdict(lambda: {'n': 0, 'wins': 0, 'calls': 0})
decisions = []
order = sorted(seeds.items(), key=lambda kv: kv[1]['first_at'])
for ref, s in order:
    st = state[s['kind']]
    explore = st['n'] < 5
    rate = (st['wins'] + 0.5) / (st['n'] + 2.5)      # Beta(0.5,2) 平滑
    # 预期每调用产出：平滑胜率 / 该 kind 历史平均调用数
    avg_calls = (st['calls'] / st['n']) if st['n'] else 2.5
    per_call = rate / max(avg_calls, 1.0)
    take = explore or per_call >= 0.04
    decisions.append({'ref': ref, 'kind': s['kind'], 'take': take, 'prior_rate': round(rate,3)})
    if take:
        st['n'] += 1; st['wins'] += int(s['new']); st['calls'] += model_calls(s)
kept = {d['ref'] for d in decisions if d['take']}
out['policy_B_online_yield_scheduler'] = {
    'seed_kept': len(kept), 'calls_kept': sum(model_calls(seeds[r]) for r in kept),
    'wins_kept': sum(int(seeds[r]['new']) for r in kept),
    'calls_saved': base['calls'] - sum(model_calls(seeds[r]) for r in kept),
    'wins_lost': base['wins'] - sum(int(seeds[r]['new']) for r in kept),
    'by_kind_kept': dict(collections.Counter(seeds[r]['kind'] for r in kept)),
}

# ---- 策略 C：工具结果缓存（同 seed 内完全相同的 tool+args 只发一次）
# 它不减少模型调用次数，但减少每一轮重发的 transcript 字符；用 trail.note(<=800) 估算下界。
dup_chars = 0; dup_rows = 0
for ref, s in seeds.items():
    seen = set()
    for t in s['rows']:
        if not t['tool']: continue
        key = (t['tool'], t['args'])
        if key in seen:
            dup_rows += 1; dup_chars += len(t['note'] or '')
        else: seen.add(key)
out['policy_C_tool_result_cache'] = {'duplicate_tool_rows': dup_rows, 'note_chars_lower_bound': dup_chars,
    'scope': 'si同 seed 内完全相同的 tool+args'}

# ---- 策略 D：按 seed_kind 硬停用（历史 0 产出且 >=10 个 seed 的 kind）----
dead = {'topic', 'repeated_failure'}  # 数据见 by_kind
dk = [s for s in seeds.values() if s['kind'] in dead]
out['policy_D_disable_dead_kinds'] = {
    'kinds': sorted(dead), 'seeds': len(dk), 'calls_saved': sum(model_calls(s) for s in dk),
    'wins_lost': sum(int(s['new']) for s in dk), 'wins_lost_ids': [s['cog'] for s in dk if s['cog']],
}

json.dump(out, open(os.path.join(ROOT, 'output', 'artifacts', 'policy-simulation.json'), 'w'), ensure_ascii=False, indent=2)
print(json.dumps(out, ensure_ascii=False, indent=2))
