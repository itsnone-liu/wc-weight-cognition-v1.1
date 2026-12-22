#!/usr/bin/env bash
# 一键复现：四个离线分析脚本（只读冻结库，0 次模型调用）。
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
cd "$ROOT"
mkdir -p output/artifacts
python3 output/scripts/analyze_frozen.py   > output/artifacts/frozen-analysis.txt
python3 output/scripts/simulate_policy.py  > output/artifacts/policy-simulation.txt
python3 output/scripts/predict_early_stop.py > output/artifacts/early-stop-signal.txt
python3 output/scripts/token_model.py      > output/artifacts/token-model.txt
echo "done -> output/artifacts/"
