#!/usr/bin/env bash
set -euo pipefail

shopt -s nullglob

# 1. Syntax check all *.js files under src/
if [[ -d src ]]; then
  mapfile -d '' -t src_files < <(find src -type f -name '*.js' -print0 | sort -z)
  if (( ${#src_files[@]} > 0 )); then
    echo "[verify] syntax checking ${#src_files[@]} JS file(s) under src/"
    for file in "${src_files[@]}"; do
      node --check "$file"
    done
  else
    echo "[verify] no *.js files under src/ — skipping syntax check"
  fi
else
  echo "[verify] src/ not present — skipping syntax check"
fi

# 2. Run unit tests under tests/unit/*.test.js if present
unit_tests=(tests/unit/*.test.js)
if (( ${#unit_tests[@]} > 0 )); then
  echo "[verify] running ${#unit_tests[@]} unit test file(s)"
  node --test "${unit_tests[@]}"
else
  echo "[verify] no tests/unit/*.test.js files — skipping unit tests"
fi

echo "[verify] checks passed"
