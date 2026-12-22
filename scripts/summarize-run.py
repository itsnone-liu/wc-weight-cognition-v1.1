#!/usr/bin/env python3
"""汇总单个 run 的资源账本：events.jsonl usage + meter.jsonl + timing + deliverables."""
import json, os, sys, glob
run_dir = sys.argv[1]
ev = os.path.join(run_dir, 'events.jsonl')
steps = 0; tin = 0; tout = 0; cache = 0; calls = {}
tool_calls = {}
final_text = ''
for line in open(ev, errors='ignore'):
    try: d = json.loads(line)
    except Exception: continue
    if d.get('type') == 'status' and d.get('usage'):
        steps += 1
        u = d['usage']
        tin += u.get('inputTokens', 0) or 0
        tout += u.get('outputTokens', 0) or 0
        cache += u.get('cacheReadTokens', 0) or 0
    if d.get('type') == 'tool_call':
        tool_calls[d.get('tool')] = tool_calls.get(d.get('tool'), 0) + 1
    if d.get('type') == 'final':
        final_text = d.get('text', '')
meter = []
mp = os.path.join(run_dir, 'meter.jsonl')
if os.path.exists(mp):
    for line in open(mp):
        line = line.strip()
        if line:
            try: meter.append(json.loads(line))
            except Exception: pass
timing = {}
tp = os.path.join(run_dir, 'timing.json')
if os.path.exists(tp): timing = json.load(open(tp))
outdir = os.path.join(run_dir, 'ws', 'output')
files = []
if os.path.isdir(outdir):
    for root, dirs, fs in os.walk(outdir):
        for f in fs:
            p = os.path.join(root, f)
            files.append({'path': os.path.relpath(p, outdir), 'bytes': os.path.getsize(p)})
ledger = {
    'run': os.path.basename(run_dir.rstrip('/')),
    'wall_seconds': timing.get('seconds'),
    'rc': timing.get('rc'),
    'agent_steps': steps,
    'agent_input_tokens': tin,
    'agent_output_tokens': tout,
    'agent_cache_read_tokens': cache,
    'tool_calls': tool_calls,
    'deliverables': files,
    'final_answer_chars': len(final_text),
    'meter_calls': len(meter),
    'meter_prompt_tokens': sum(m.get('promptTokens') or 0 for m in meter),
    'meter_completion_tokens': sum(m.get('completionTokens') or 0 for m in meter),
}
json.dump(ledger, open(os.path.join(run_dir, 'ledger.json'), 'w'), ensure_ascii=False, indent=2)
print(json.dumps(ledger, ensure_ascii=False)[:600])
