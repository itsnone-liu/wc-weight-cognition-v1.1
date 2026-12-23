#!/usr/bin/env python3
"""把调用账换算成字符/token 账，并给出调度策略的 Pareto 前沿。只读冻结库。"""
import json, sqlite3, os, collections
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
con = sqlite3.connect(f'file:{ROOT}/data/learning-frozen.db?mode=ro', uri=True); con.row_factory = sqlite3.Row
trail = [dict(r) for r in con.execute('SELECT * FROM research_trail ORDER BY id')]
seeds = {}
for t in trail:
    s = seeds.setdefault(t['seed_ref'], {'kind': t['seed_kind'], 'rows': [], 'new': False, 'conc_round': None})
    s['rows'].append(t)
    if t['conclusion']:
        s['conc_round'] = t['round']
        if t['conclusion'].startswith('NEW_COGMENT'): s['new'] = True

def calls_of(s):
    rs = set(t['round'] for t in s['rows'] if t['tool'])
    if s['conc_round'] is not None: rs.add(s['conc_round'])
    return (max(rs) + 1) if rs else 0

# --- 字符成本模型（保守：以 trail.note 的 800 字符截断值为每次工具结果的下界代理）---
# researchSeed 的真实提示 = seed 文本 + 此前所有工具结果全文 + 指令
# trail.note 是 clip(result.text, 800)，所以实际 transcript 是下界。
# 用两种缩放：下界 = note 原长；修正 = note 长度按 cap 还原（note==800 视为 3000 估计，其余按原长）
def est(note):
    L = len(note or '')
    return 3000 if L >= 800 else L
res_prompt_chars = 0; res_calls = 0
for ref, s in seeds.items():
    rows = s['rows']; tools = [t for t in rows if t['tool']]
    rs = sorted(set(t['round'] for t in tools))
    if s['conc_round'] is not None: rs = sorted(set(rs) | {s['conc_round']})
    if not rs: continue
    # 每轮 prompt 都带截至上一轮的全部证据
    for r in rs:
        prior = [t for t in tools if t['round'] < r]
        res_prompt_chars += 600 + sum(est(t['note']) for t in prior) + 500
        res_calls += 1
# observe: 每次调用 prompt ≈ digest chars + header + related（相关块约 1200）
# sessions_learned.notes 是 digest 文本前 3800 字符
obs = con.execute("select notes, episodes_learned from sessions_learned where notes is not null").fetchall()
notes_chars = [len(r['notes'] or '') for r in obs]
ob_prompt_chars = sum(min(c, 3800) + 1400 for c in notes_chars)   # 下界（digest 更长时被截）
out = {
 'research': {'calls': res_calls, 'prompt_chars_lower': res_prompt_chars,
              'prompt_chars_est': res_prompt_chars, 'avg_prompt_chars': round(res_prompt_chars/max(res_calls,1))},
 'observe': {'calls': len(notes_chars), 'prompt_chars_lower': ob_prompt_chars},
 'note': 'research 的字符数是下界（note 被 800 截断，cap 还原为 3000）；observe 用 sessions_learned.notes 前 3800 + 1400 估计，同样是下界。'
}
# --- 研究循环第二轮以后重发证据的单字符账 ---
resend = 0; total_ev = 0
for ref, s in seeds.items():
    tools = [t for t in s['rows'] if t['tool']]
    rounds = sorted(set(t['round'] for t in tools))
    for t in tools:
        L = est(t['note']); total_ev += L
        resend += L * sum(1 for r in rounds if r > t['round'])
out['evidence_resend_est'] = {'evidence_chars_est': total_ev, 'resent_chars_est': resend, 'share': round(resend/max(total_ev,1),3)}
# --- 策略前沿：按 kind 的在线收益（用更早 seed 的先验）阈值扫描 ---
order = sorted(seeds.items(), key=lambda kv: kv[1]['rows'][0]['at'])
def run(th):
    st = collections.defaultdict(lambda: {'n':0,'wins':0,'calls':0})
    kept=set()
    for ref,s in order:
        k=s['kind']; v=st[k]
        exploit = v['n']>=5
        rate = (v['wins']+0.5)/(v['n']+2.5)
        avg_calls = (v['calls']/v['n']) if v['n'] else 2.5
        take = (not exploit) or (rate/max(avg_calls,1.0) >= th)
        if take:
            kept.add(ref); v['n']+=1; v['wins']+=int(s['new']); v['calls']+=calls_of(s)
    return {'th':th,'kept':len(kept),'calls':sum(calls_of(seeds[r]) for r in kept),
            'wins':sum(int(seeds[r]['new']) for r in kept)}
base_calls=sum(calls_of(s) for s in seeds.values()); base_wins=sum(int(s['new']) for s in seeds.values())
front=[run(th) for th in [0.0,0.01,0.02,0.03,0.04,0.06,0.08,0.10,0.15]]
out['policy_frontier'] = {'baseline':{'calls':base_calls,'wins':base_wins},'points':front}
# --- 硬规则：去掉 topic + repeated_failure ---
dead={'topic','repeated_failure'}
dk=[s for s in seeds.values() if s['kind'] in dead]
out['hard_drop_dead_kinds']={'calls':base_calls-sum(calls_of(s) for s in dk),'calls_saved':sum(calls_of(s) for s in dk),
  'wins':base_wins-sum(int(s['new']) for s in dk),'wins_lost':sum(int(s['new']) for s in dk),'seeds':len(dk)}
# --- 去掉 note 的固定上限对积压的影响（描述）---
notes=con.execute("select status,count(*) c from cognition_note group by 1").fetchall()
out['notes_by_status']={r['status']:r['c'] for r in notes}
json.dump(out, open(f'{ROOT}/output/artifacts/token-model.json','w'), ensure_ascii=False, indent=2)
print(json.dumps(out, ensure_ascii=False, indent=2))
