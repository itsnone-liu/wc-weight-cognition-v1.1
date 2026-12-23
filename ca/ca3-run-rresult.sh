#!/usr/bin/env bash
# CA-3 R-result: 先给成果；full/ 仅按需回读
set -euo pipefail
RUNID="$1"; CASE="$2"; TIMEOUT="${3:-2100}"
CA=/root/dsh-ws/weight-cognition-ca
DSH=/opt/dsh-021/node_modules/.bin/dsh
R=/run/ca/$RUNID
rm -rf "$R"; mkdir -p "$R"
cp "$CA/ca3/task-Rresult.md" "$R/task.md"
# case/ = 只含成果文件（report/change-summary/evidence-index/README/resources）
cp -r "$CA/ca3/case-$CASE" "$R/case"
# full/ = 完整材料包
cp -r "$CA/cases/$CASE" "$R/full"
export LLMAPI_API_KEY="$(python3 -c "
import re;print(re.search(r'LLMAPI_API_KEY:\s*(\S+)',open('/root/.dsh/.credentials.yaml').read()).group(1))")"
cd "$R"
START=$(date +%s)
set +e
timeout "$TIMEOUT" env DSH_HOME="$R/dsh-home" DSH_PERMISSION_MODE=workspace-write \
  "$DSH" --profile headless --patch "$CA/shared/experiment-profile.patch.yml" --json - \
  < "$R/task.md" > "$CA/runs/$RUNID/events.jsonl" 2> "$CA/runs/$RUNID/stderr.log"
RC=$?
set -e
echo "{\"run\":\"$RUNID\",\"rc\":$RC,\"seconds\":$(( $(date +%s) - START )),\"isolated_root\":\"$R\"}" > "$CA/runs/$RUNID/timing.json"
echo "$RUNID rc=$RC"
