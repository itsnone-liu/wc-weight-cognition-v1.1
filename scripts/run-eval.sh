#!/usr/bin/env bash
set -euo pipefail
EV="$1"   # eval1 / eval2
EXP="${EXP_HOME:-$PWD}"
DSH=/opt/dsh-021/node_modules/.bin/dsh
W="$EXP/evaluations/inputs/$EV"
H="$EXP/evaluations/${EV}-home"
export LLMAPI_API_KEY="$(python3 -c "
import re;print(re.search(r'LLMAPI_API_KEY:\s*(\S+)',open('/root/.dsh/.credentials.yaml').read()).group(1))")"
cd "$W"
START=$(date +%s)
set +e
timeout 3600 env DSH_HOME="$H" DSH_PERMISSION_MODE=workspace-write \
  "$DSH" --profile headless --patch "$EXP/shared/profile/evaluator.patch.yml" --json - < "$W/task.md" > "$EXP/evaluations/${EV}-events.jsonl" 2> "$EXP/evaluations/${EV}-stderr.log"
RC=$?
set -e
END=$(date +%s)
echo "{\"eval\":\"$EV\",\"rc\":$RC,\"seconds\":$((END-START))}" > "$EXP/evaluations/${EV}-timing.json"
echo "$EV rc=$RC seconds=$((END-START))"
