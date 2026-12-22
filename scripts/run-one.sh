#!/usr/bin/env bash
# 任务一 单次研究运行：把已经 make-run.sh 准备好的目录用 0.2.1 headless 跑起来
# 模型：gemini-4-neon（llmapi 路由，overlay 里配置），所有 4 次正式运行相同
# 用法: run-one.sh <RUN_ID> <TIMEOUT_SEC>
set -euo pipefail
RUN_ID="$1"; TIMEOUT="${2:-5400}"
EXP="${EXP_HOME:-$PWD}"
DSH=/opt/dsh-021/node_modules/.bin/dsh
RUN_ROOT="$EXP/runs/$RUN_ID"
WORK="$RUN_ROOT/ws"
HOME_DIR="$RUN_ROOT/dsh-home"
mkdir -p "$HOME_DIR"
METER="$RUN_ROOT/meter.jsonl"; : > "$METER"

export LLMAPI_API_KEY="$(python3 -c "
import re;print(re.search(r'LLMAPI_API_KEY:\s*(\S+)',open('/root/.dsh/.credentials.yaml').read()).group(1))")"
cd "$WORK"
START=$(date +%s)
set +e
timeout "$TIMEOUT" env DSH_HOME="$HOME_DIR" DSH_PERMISSION_MODE=workspace-write DSH_LEARNING_METER="$METER" \
  "$DSH" --profile headless --patch "$EXP/shared/profile/cordis.patch.yml" --json - < "$RUN_ROOT/task.md" > "$RUN_ROOT/events.jsonl" 2> "$RUN_ROOT/stderr.log"
RC=$?
set -e
END=$(date +%s)
echo "{\"run\":\"$RUN_ID\",\"rc\":$RC,\"start\":$START,\"end\":$END,\"seconds\":$((END-START)),\"model\":\"gemini-4-neon\",\"route\":\"llmapi\"}" > "$RUN_ROOT/timing.json"
echo "$RUN_ID rc=$RC seconds=$((END-START))"
