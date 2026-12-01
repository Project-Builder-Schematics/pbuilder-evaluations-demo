#!/usr/bin/env bash
# Usage: bench/run.sh <files> [lines per file] [probe|real] [replica true|false] [big file bytes] [catch true|false]
# probe: registers the read-cost probe for this run only and prints its timings.
# real: runs the repo's own evaluations (builder validate) over the generated tree.
# big: also writes src/domain/bench/big.ts of about that many bytes (0 = none).
# catch: the probe skips files over the read limit (ReadTooLargeError) instead of failing.
set -euo pipefail
n="${1:-500}"
lines="${2:-2}"
mode="${3:-probe}"
replica="${4:-false}"
big="${5:-0}"
catch="${6:-true}"
python3 - "$n" "$lines" "$big" <<'PY'
import os, sys
n, lines, big = int(sys.argv[1]), int(sys.argv[2]), int(sys.argv[3])
os.makedirs("src/domain/bench", exist_ok=True)
for i in range(1, n + 1):
    body = ['import type { Order } from "../order";']
    body += [f"export const e{i}_{j} = (o: Order) => o.total * {j};" for j in range(1, max(lines, 2))]
    with open(f"src/domain/bench/entity{i}.ts", "w") as f:
        f.write("\n".join(body) + "\n")
if big:
    with open("src/domain/bench/big.ts", "w") as f:
        f.write('import type { Order } from "../order";\n')
        j, size = 0, 0
        while size < big:
            line = f"export const big_{j} = (o: Order) => o.total * {j};\n"
            f.write(line); size += len(line); j += 1
    print(f"big.ts: {os.path.getsize('src/domain/bench/big.ts')} bytes")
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
  jq -c '{findings: (.result.findings // [] | length), error: .error.code, message: (.error.runner_note // .error.message)}' validate.json
  echo "validate exit: $code"
else
  jq '.collections.default["read-cost"] = {path: "./bench/read-cost", role: "evaluation"}' project-builder.json > project-builder.tmp && mv project-builder.tmp project-builder.json
  builder validate default:read-cost --replica="$replica" --catch="$catch" --output=json | jq -r '.result.findings[0].message // .error'
fi
echo "total wall time: $(( $(date +%s) - start ))s"
