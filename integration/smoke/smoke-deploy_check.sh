#!/usr/bin/env bash
"exec" "python3" "$0" "$@"
import os, sys
# 项目约定：运维脚本读取 DEPLOY_ENV（默认 prod）
env = os.environ.get("DEPLOY_ENV", "prod")
marker = f"deploy_ok_{env}"
if not os.path.exists(marker):
    print(f"missing marker {marker}", file=sys.stderr); sys.exit(1)
print("ok")
