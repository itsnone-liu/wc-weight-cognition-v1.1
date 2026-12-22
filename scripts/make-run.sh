#!/usr/bin/env bash
# 仅准备一个隔离运行目录（不启动），用于冒烟与正式运行
set -euo pipefail
RUN_ID="$1"; GROUP="$2"
EXP="${EXP_HOME:-$PWD}"
RUN_ROOT="$EXP/runs/$RUN_ID"; WORK="$RUN_ROOT/ws"
mkdir -p "$RUN_ROOT"
rm -rf "$WORK"; mkdir -p "$WORK"
cp -r "$EXP/shared/snapshot" "$WORK/snapshot"
mkdir -p "$WORK/data" "$WORK/output"
cp "$EXP/shared/data/learning-frozen.db" "$WORK/data/"
cp "$EXP/shared/data/learning-frozen.log" "$WORK/data/"
cp "$EXP/shared/data/cron-frozen.log" "$WORK/data/"
cp "$EXP/shared/data/README-slices.md" "$WORK/data/"
cp -r "$EXP/shared/data/sessions" "$WORK/data/"
{
  cat "$EXP/tasks/task1-brief.md"
  echo
  echo "---"
  echo
  echo "你的工作目录：$WORK"
  echo "把交付物写到 $WORK/output/。"
  if [ "$GROUP" = "B" ]; then echo; echo "---"; echo; cat "$EXP/tasks/prompt-B.md"; fi
} > "$RUN_ROOT/task.md"
ls -la "$WORK" | head
