#!/usr/bin/env bash
# 只读监控：当 run 的 LLM 调用数达到上限时写标记文件，由运行者自行停止（不 pkill 任何进程）
set -u
RUN_ID="$1"; MAXCALLS="${2:-40}"
RUN_ROOT="$EXP_HOME/runs/$RUN_ID"
while true; do
  if [ -f "$RUN_ROOT/meter.jsonl" ]; then
    n=$(wc -l < "$RUN_ROOT/meter.jsonl")
    if [ "$n" -ge "$MAXCALLS" ] && [ ! -f "$RUN_ROOT/budget-stop" ]; then
      date +%s%3N > "$RUN_ROOT/budget-stop"
      echo "budget reached: $n >= $MAXCALLS"
      exit 0
    fi
  fi
  sleep 5
done
