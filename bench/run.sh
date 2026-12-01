#!/usr/bin/env bash
# Usage: bench/run.sh <files> [lines per file] [probe|real] [replica true|false]
# probe: registers the read-cost probe for this run only and prints its timings.
# real: runs the repo's own evaluations (builder validate) over the generated tree.
set -euo pipefail
n="${1:-500}"
lines="${2:-2}"
mode="${3:-probe}"
replica="${4:-false}"
python3 - "$n" "$lines" <<'PY'
import os, sys
n, lines = int(sys.argv[1]), int(sys.argv[2])
os.makedirs("src/domain/bench", exist_ok=True)
for i in range(1, n + 1):
    body = ['import type { Order } from "../order";']
    body += [f"export const e{i}_{j} = (o: Order) => o.total * {j};" for j in range(1, max(lines, 2))]
    with open(f"src/domain/bench/entity{i}.ts", "w") as f:
        f.write("\n".join(body) + "\n")
PY
echo "generated $n files x $lines lines ($(du -sh src/domain/bench | cut -f1))"
start=$(date +%s)
if command -v free >/dev/null; then
  (while sleep 10; do echo "t+$(( $(date +%s) - start ))s used=$(free -m | awk 'NR==2{print $3}')MB top=$(ps -eo rss=,comm= --sort=-rss | head -1 | awk '{print int($1/1024)"MB "$2}')"; done) &
  sampler=$!
  trap 'kill $sampler 2>/dev/null' EXIT
fi
if [ "$mode" = real ]; then
  set +e
  builder validate --output=json > validate.json
  code=$?
  set -e
  jq -c '{findings: (.result.findings // [] | length), error: .error.code}' validate.json
  echo "validate exit: $code"
else
  jq '.collections.default["read-cost"] = {path: "./bench/read-cost", role: "evaluation"}' project-builder.json > project-builder.tmp && mv project-builder.tmp project-builder.json
  builder validate default:read-cost --replica="$replica" --output=json | jq -r '.result.findings[0].message // .error'
fi
echo "total wall time: $(( $(date +%s) - start ))s"
