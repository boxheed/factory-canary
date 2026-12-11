#!/usr/bin/env bash
set -euo pipefail

# Black-box acceptance tests for WO-001: JSON Formatter CLI

TMP_DIR="$(mktemp -d /tmp/wo-001-qa.XXXXXX)"
cleanup() {
  chmod -R u+rwX "$TMP_DIR" 2>/dev/null || true
  rm -rf "$TMP_DIR"
}
trap cleanup EXIT

CLI=(node src/cli.js)
PASS_COUNT=0
FAIL_COUNT=0

OUT_FILE="$TMP_DIR/stdout.txt"
ERR_FILE="$TMP_DIR/stderr.txt"

run_cli() {
  local stdin_file="$1"
  shift
  local rc=0
  if [ -n "$stdin_file" ]; then
    "${CLI[@]}" "$@" <"$stdin_file" >"$OUT_FILE" 2>"$ERR_FILE" || rc=$?
  else
    "${CLI[@]}" "$@" </dev/null >"$OUT_FILE" 2>"$ERR_FILE" || rc=$?
  fi
  return "$rc"
}

assert_exact_file() {
  local actual_file="$1"
  local expected_file="$2"
  local label="$3"
  if cmp -s "$actual_file" "$expected_file"; then
    PASS_COUNT=$((PASS_COUNT + 1))
  else
    echo "FAIL [$label]: output mismatch" >&2
    echo "--- expected ---" >&2
    cat -A "$expected_file" >&2
    echo "--- actual ---" >&2
    cat -A "$actual_file" >&2
    FAIL_COUNT=$((FAIL_COUNT + 1))
  fi
}

assert_success() {
  local label="$1"
  local expected_file="$2"
  local stdin_file="$3"
  shift 3
  local rc=0
  run_cli "$stdin_file" "$@" || rc=$?
  if [ "$rc" -ne 0 ]; then
    echo "FAIL [$label]: expected exit 0, got $rc (stderr: $(cat "$ERR_FILE"))" >&2
    FAIL_COUNT=$((FAIL_COUNT + 1))
    return
  fi
  if [ -s "$ERR_FILE" ]; then
    echo "FAIL [$label]: expected empty stderr, got: $(cat "$ERR_FILE")" >&2
    FAIL_COUNT=$((FAIL_COUNT + 1))
    return
  fi
  assert_exact_file "$OUT_FILE" "$expected_file" "$label"
}

assert_error() {
  local label="$1"
  local stdin_file="$2"
  shift 2
  local rc=0
  run_cli "$stdin_file" "$@" || rc=$?
  if [ "$rc" -eq 0 ]; then
    echo "FAIL [$label]: expected non-zero exit code, got 0 (stdout: $(cat "$OUT_FILE"))" >&2
    FAIL_COUNT=$((FAIL_COUNT + 1))
    return
  fi
  if [ -s "$OUT_FILE" ]; then
    echo "FAIL [$label]: expected empty stdout on error, got: $(cat "$OUT_FILE")" >&2
    FAIL_COUNT=$((FAIL_COUNT + 1))
    return
  fi
  if [ ! -s "$ERR_FILE" ]; then
    echo "FAIL [$label]: expected non-empty error message on stderr" >&2
    FAIL_COUNT=$((FAIL_COUNT + 1))
    return
  fi
  PASS_COUNT=$((PASS_COUNT + 1))
}

# --- 1. Help output (--help and -h) ---
for flag in --help -h; do
  rc=0
  run_cli "" "$flag" || rc=$?
  if [ "$rc" -ne 0 ]; then
    echo "FAIL [help $flag]: expected exit 0, got $rc" >&2
    FAIL_COUNT=$((FAIL_COUNT + 1))
  elif [ -s "$ERR_FILE" ]; then
    echo "FAIL [help $flag]: expected empty stderr, got $(cat "$ERR_FILE")" >&2
    FAIL_COUNT=$((FAIL_COUNT + 1))
  else
    help_text="$(cat "$OUT_FILE")"
    missing=""
    for token in "[file]" "--indent" "--compact" "--help"; do
      if ! printf '%s' "$help_text" | grep -Fq -- "$token"; then
        missing="$missing $token"
      fi
    done
    if [ -n "$missing" ]; then
      echo "FAIL [help $flag]: missing usage tokens:$missing" >&2
      FAIL_COUNT=$((FAIL_COUNT + 1))
    else
      PASS_COUNT=$((PASS_COUNT + 1))
    fi
  fi
done

# --- Fixtures ---
SAMPLE_JSON="$TMP_DIR/sample.json"
printf '{"b":1,"a":[true,null,"hi"]}' >"$SAMPLE_JSON"

EXP_2="$TMP_DIR/exp_2.json"
printf '{\n  "b": 1,\n  "a": [\n    true,\n    null,\n    "hi"\n  ]\n}\n' >"$EXP_2"

EXP_4="$TMP_DIR/exp_4.json"
printf '{\n    "b": 1,\n    "a": [\n        true,\n        null,\n        "hi"\n    ]\n}\n' >"$EXP_4"

EXP_0="$TMP_DIR/exp_0.json"
printf '{"b":1,"a":[true,null,"hi"]}\n' >"$EXP_0"

EXP_COMPACT="$TMP_DIR/exp_compact.json"
printf '{"b":1,"a":[true,null,"hi"]}\n' >"$EXP_COMPACT"

# --- 2. Default pretty-printing from stdin ---
assert_success "default stdin" "$EXP_2" "$SAMPLE_JSON"

# --- 3. Default pretty-printing from file ---
assert_success "default file" "$EXP_2" "" "$SAMPLE_JSON"

# Verify input file was not modified in-place
SAMPLE_BEFORE="$(cat "$SAMPLE_JSON")"
if [ "$SAMPLE_BEFORE" != '{"b":1,"a":[true,null,"hi"]}' ]; then
  echo "FAIL [immutability]: input file was modified" >&2
  FAIL_COUNT=$((FAIL_COUNT + 1))
else
  PASS_COUNT=$((PASS_COUNT + 1))
fi

# --- 4. Custom indentation (--indent <n> and --indent=<n>) ---
assert_success "indent 4 before file" "$EXP_4" "" --indent 4 "$SAMPLE_JSON"
assert_success "indent=4 before file" "$EXP_4" "" --indent=4 "$SAMPLE_JSON"
assert_success "indent 4 after file" "$EXP_4" "" "$SAMPLE_JSON" --indent 4
assert_success "indent=4 after file" "$EXP_4" "" "$SAMPLE_JSON" --indent=4
assert_success "indent 4 stdin" "$EXP_4" "$SAMPLE_JSON" --indent 4
assert_success "indent=4 stdin" "$EXP_4" "$SAMPLE_JSON" --indent=4
assert_success "indent 0 file" "$EXP_0" "" --indent 0 "$SAMPLE_JSON"
assert_success "indent=0 stdin" "$EXP_0" "$SAMPLE_JSON" --indent=0

# --- 5. Compact output (--compact) ---
assert_success "compact before file" "$EXP_COMPACT" "" --compact "$SAMPLE_JSON"
assert_success "compact after file" "$EXP_COMPACT" "" "$SAMPLE_JSON" --compact
assert_success "compact stdin" "$EXP_COMPACT" "$SAMPLE_JSON" --compact

# --- 6. All valid JSON root values (file & stdin) ---
check_root_value() {
  local name="$1"
  local raw="$2"
  local expected="$3"
  local in_f="$TMP_DIR/root_${name}.json"
  local exp_f="$TMP_DIR/root_${name}.exp"
  printf '%s' "$raw" >"$in_f"
  printf '%s\n' "$expected" >"$exp_f"
  assert_success "root $name file" "$exp_f" "" "$in_f"
  assert_success "root $name stdin" "$exp_f" "$in_f"
}

check_root_value "empty_obj" '{}' '{}'
check_root_value "empty_arr" '[]' '[]'
check_root_value "string" '"hello"' '"hello"'
check_root_value "number_int" '42' '42'
check_root_value "number_float" '-3.14' '-3.14'
check_root_value "bool_true" 'true' 'true'
check_root_value "bool_false" 'false' 'false'
check_root_value "null" 'null' 'null'

# --- 7. Invalid JSON handling ---
BAD_JSON="$TMP_DIR/bad.json"
printf '{"a": }' >"$BAD_JSON"
EMPTY_FILE="$TMP_DIR/empty.json"
: >"$EMPTY_FILE"
WS_FILE="$TMP_DIR/ws.json"
printf '   \n\t  \n' >"$WS_FILE"
TRAILING_COMMA="$TMP_DIR/trailing.json"
printf '{"a": 1,}' >"$TRAILING_COMMA"

assert_error "invalid json file" "" "$BAD_JSON"
assert_error "invalid json stdin" "$BAD_JSON"
assert_error "empty file" "" "$EMPTY_FILE"
assert_error "empty stdin" "$EMPTY_FILE"
assert_error "whitespace file" "" "$WS_FILE"
assert_error "whitespace stdin" "$WS_FILE"
assert_error "trailing comma json" "" "$TRAILING_COMMA"

# --- 8. Missing or unreadable file handling ---
assert_error "missing file" "" "$TMP_DIR/does-not-exist.json"
mkdir -p "$TMP_DIR/subdir"
assert_error "directory path" "" "$TMP_DIR/subdir"

if [ "$(id -u)" -ne 0 ]; then
  UNREADABLE="$TMP_DIR/unreadable.json"
  printf '{"a":1}' >"$UNREADABLE"
  chmod 000 "$UNREADABLE"
  assert_error "unreadable file" "" "$UNREADABLE"
fi

# --- 9. Invalid flags and argument handling ---
assert_error "unknown flag --bogus" "" --bogus "$SAMPLE_JSON"
assert_error "unknown short flag -x" "" -x "$SAMPLE_JSON"
assert_error "missing indent value" "" --indent
assert_error "missing indent value before file" "$SAMPLE_JSON" --indent
assert_error "negative indent" "" --indent -1 "$SAMPLE_JSON"
assert_error "negative indent equals" "" --indent=-1 "$SAMPLE_JSON"
assert_error "alpha indent" "" --indent abc "$SAMPLE_JSON"
assert_error "alpha indent equals" "" --indent=abc "$SAMPLE_JSON"
assert_error "float indent" "" --indent 1.5 "$SAMPLE_JSON"
assert_error "float indent equals" "" --indent=1.5 "$SAMPLE_JSON"
assert_error "empty indent equals" "" --indent= "$SAMPLE_JSON"
assert_error "empty indent arg" "" --indent "" "$SAMPLE_JSON"
assert_error "conflicting compact and indent" "" --compact --indent 2 "$SAMPLE_JSON"
assert_error "conflicting indent and compact" "" --indent 4 --compact "$SAMPLE_JSON"
assert_error "conflicting compact and indent=0" "" --compact --indent=0 "$SAMPLE_JSON"
assert_error "multiple positional files" "" "$SAMPLE_JSON" "$SAMPLE_JSON"

# --- 10. Adversarial edge-case checks ---
# Adversarial 1: Multi-value / trailing garbage after valid JSON must fail
MULTI_JSON="$TMP_DIR/multi.json"
printf '{"a":1}{"b":2}' >"$MULTI_JSON"
assert_error "adversarial trailing json object" "" "$MULTI_JSON"
assert_error "adversarial trailing json object stdin" "$MULTI_JSON"

TRAILING_GARBAGE="$TMP_DIR/garbage.json"
printf '{"a":1} trailing' >"$TRAILING_GARBAGE"
assert_error "adversarial trailing garbage" "" "$TRAILING_GARBAGE"

# Adversarial 2: File path with spaces + unicode & escaped characters + large chunked stdin
SPACE_FILE="$TMP_DIR/my spaced file.json"
printf '{"emoji":"🚀","cjk":"日本語","esc":"line1\\n\\"q\\"\\\\"}' >"$SPACE_FILE"
SPACE_EXP="$TMP_DIR/space.exp"
printf '{\n  "emoji": "🚀",\n  "cjk": "日本語",\n  "esc": "line1\\n\\"q\\"\\\\"\n}\n' >"$SPACE_EXP"
assert_success "adversarial spaced filename + unicode" "$SPACE_EXP" "" "$SPACE_FILE"

LARGE_IN="$TMP_DIR/large.json"
LARGE_EXP="$TMP_DIR/large.exp"
node -e '
  const arr = Array.from({length: 2000}, (_, i) => ({id: i, tag: "item-" + i}));
  const raw = JSON.stringify(arr);
  const exp = JSON.stringify(arr, null, 2) + "\n";
  require("fs").writeFileSync(process.argv[1], raw);
  require("fs").writeFileSync(process.argv[2], exp);
' "$LARGE_IN" "$LARGE_EXP"
assert_success "adversarial large stdin payload" "$LARGE_EXP" "$LARGE_IN"

# Adversarial 3: Invalid indent variants (+2, 1e2, NaN, whitespace) and --indent followed by another flag
assert_error "adversarial indent +2" "" --indent +2 "$SAMPLE_JSON"
assert_error "adversarial indent 1e2" "" --indent 1e2 "$SAMPLE_JSON"
assert_error "adversarial indent followed by --compact" "$SAMPLE_JSON" --indent --compact
assert_error "adversarial indent followed by --help" "" --indent --help

echo "[acceptance] wo-001-json-formatter: $PASS_COUNT passed, $FAIL_COUNT failed"
if [ "$FAIL_COUNT" -ne 0 ]; then
  exit 1
fi
