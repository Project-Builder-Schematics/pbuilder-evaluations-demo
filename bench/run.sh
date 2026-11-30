#!/usr/bin/env bash
# Generates N domain files, registers the read-cost probe for this run only, and prints its timings.
set -euo pipefail
n="${1:-500}"
mkdir -p src/domain/bench
for i in $(seq 1 "$n"); do
  printf 'import type { Order } from "../order";\nexport const e%s = (o: Order) => o.total * %s;\n' "$i" "$i" > "src/domain/bench/entity$i.ts"
done
jq '.collections.default["read-cost"] = {path: "./bench/read-cost", role: "evaluation"}' project-builder.json > project-builder.tmp && mv project-builder.tmp project-builder.json
start=$(date +%s)
if command -v free >/dev/null; then
  (while sleep 10; do echo "t+$(( $(date +%s) - start ))s used=$(free -m | awk 'NR==2{print $3}')MB top=$(ps -eo rss=,comm= --sort=-rss | head -1 | awk '{print int($1/1024)"MB "$2}')"; done) &
  sampler=$!
  trap 'kill $sampler 2>/dev/null' EXIT
fi
builder validate default:read-cost --output=json | jq -r '.result.findings[0].message // .error'
echo "total wall time: $(( $(date +%s) - start ))s"
