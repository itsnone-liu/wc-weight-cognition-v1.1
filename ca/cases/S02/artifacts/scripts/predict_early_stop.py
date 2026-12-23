#!/usr/bin/env python3
"""研究循环的早停信号：只用第一轮工具结果的便宜特征，预测这一 seed 会不会产出 NEW_COGMENT。
目标：找出一个「零胜率损失 / 省 1 次模型调用」的规则。只读冻结库。"""
import json, sqlite3, os, re, collections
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

EP = re.compile(r'\[((?:session-)?[0-9a-f\-]{8,}#t\d+)\]')
feats = []
for ref, s in seeds.items():
    r0 = [t for t in s['rows'] if t['round'] == 0 and t['tool']]
    if not r0: continue
    text = '\n'.join(t['note'] or '' for t in r0)
    eps = set(EP.findall(text))
    hits = [t['hits'] or 0 for t in r0]
    feats.append({
      'ref': ref, 'kind': s['kind'], 'new': s['new'],
      'n_tools': len(r0), 'sum_hits': sum(hits), 'max_hits': max(hits or [0]),
      'distinct_ep': len(eps), 'zero_call': sum(1 for h in hits if h == 0),
      'cog_hits': sum((t['hits'] or 0) for t in r0 if t['tool'] in ('cog.search','cog.get')),
      'ep_hits': sum((t['hits'] or 0) for t in r0 if t['tool'] in ('ep.search','ep.get')),
      'chars': len(text),
    })
out = {'n': len(feats), 'wins': sum(f['new'] for f in feats)}
# 1) 按 distinct_ep 分桶的胜率
b = collections.defaultdict(lambda: [0,0])
for f in feats:
    k = '0' if f['distinct_ep']==0 else ('1' if f['distinct_ep']==1 else ('2-3' if f['distinct_ep']<=3 else '4-6' if f['distinct_ep']<=6 else '7+'))
    b[k][0]+=1; b[k][1]+=int(f['new'])
out['winrate_by_distinct_ep_round0'] = {k:{'seeds':v[0],'wins':v[1],'rate':round(v[1]/v[0],3)} for k,v in sorted(b.items())}
# 2) 自适应早停规则：第一轮 distinct_ep 少于此阈值 => 跳过第二轮探索，直接强制结论
rules=[]
for th in range(0,9):
    # 跳过第二轮 = 只省 1 次调用；seed 若原本 conclusions 在 round 2 或 tool round 1 => 认为省 1
    selected=[f for f in feats if f['distinct_ep']<=th]
    saved=sum(1 for f in selected if any(t['round']==1 and t['tool'] for t in seeds[f['ref']]['rows']))
    lost=sum(1 for f in selected if f['new'])
    rules.append({'max_distinct_ep':th,'seeds_stopped':len(selected),'calls_saved':saved,'wins_lost':lost})
out['rule_stop_after_round0'] = rules
# 3) 按 kind 汇总节省-损失（跳过第二轮）
kk=collections.defaultdict(lambda:[0,0,0])
for f in feats:
    s=seeds[f['ref']]
    saved=1 if any(t['round']==1 and t['tool'] for t in s['rows']) else 0
    kk[f['kind']][0]+=1; kk[f['kind']][1]+=saved; kk[f['kind']][2]+=int(f['new'])
out['by_kind_skip_round1']={k:{'seeds':v[0],'calls_saved':v[1],'wins_lost':v[2]} for k,v in kk.items()}
# 4) 冗余：research 产出的认知与其它认知的 bigram Jaccard 近重复
def bg(s):
    s=re.sub(r'\s+','',s.lower()); return {s[i:i+2] for i in range(len(s)-1)}
rows=list(con.execute("select id,content from cognition"))
cog={r['id']:r['content'] for r in rows}
rid=set(t['cognition_id'] for t in trail if t['cognition_id'])
sims=[]
for i in rid:
    if i not in cog: continue
    a=bg(cog[i]); best=0
    for j,c in cog.items():
        if j==i: continue
        b2=bg(c)
        inter=len(a&b2); un=len(a|b2) or 1
        best=max(best, inter/un)
    sims.append(best)
out['research_vs_all_near_duplicate_jaccard']={'n':len(sims),'max':round(max(sims or [0]),3),'avg':round(sum(sims)/max(len(sims),1),3),'ge_0.5':sum(1 for x in sims if x>=0.5),'ge_0.65':sum(1 for x in sims if x>=0.65)}
# 5) 模型是否几乎从不提前结论：结论轮分布
out['conclusion_round_dist']=dict(collections.Counter(t['round'] for t in trail if t['conclusion']))
# 6) 观察路径的候选产出率（对照）
out['note']='features 来自 trail.note（clip 到 800 字符），是真实工具文本的下界'
json.dump(out, open(f'{ROOT}/output/artifacts/early-stop-signal.json','w'), ensure_ascii=False, indent=2)
print(json.dumps(out, ensure_ascii=False, indent=2))
