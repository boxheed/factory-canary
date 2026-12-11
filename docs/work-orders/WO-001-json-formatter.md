# WO-001: JSON Formatter CLI

- **Status:** Done
- **Branch:** `feat/wo-001-json-formatter`

## Goal
Build a zero-dependency Node.js 22 CLI at `src/cli.js` that reads JSON from a file path argument or `stdin`, pretty-prints it with `--indent <n>` (default `2`) or outputs single-line JSON with `--compact`, supports `--help`, and exits non-zero with a clear `stderr` error message on invalid JSON, missing/unreadable files, or invalid CLI flags. Include unit tests in `tests/unit/cli.test.js` using `node:test`.

## Affected Boundaries
- `src/cli.js` (plus optional focused helper modules under `src/`, each under 500 lines)
- `tests/unit/cli.test.js`

## Non-Goals and Constraints
- Zero external runtime or test dependencies; use Node.js 22 built-in modules and `node:test` only.
- Keep all source files focused and under 500 lines.
- Do not modify protected governance, script, or acceptance-test paths (`AGENTS.md`, `docs/work-orders/`, `docs/adrs/`, `scripts/`, `tests/acceptance/`, `.github/`, `docs/wiki/`, `.githooks/`, `.agents/`, `.devcontainer/`, `metrics/`, `.gitattributes`, `.gitmodules`).
- Out of scope for this Work Order: in-place file modification (`--write`), format-check mode (`--check`), key sorting (`--sort-keys`), JSONC/JSON5 (comments or trailing commas), NDJSON/streaming, ANSI colorized output, and formatting multiple input files in a single invocation.

## Acceptance Criteria
- [x] **Help output:** Running `node src/cli.js --help` (or `-h`) writes usage documentation covering `[file]`, `--indent <n>`, `--compact`, and `--help` to `stdout`, writes nothing to `stderr`, and exits with code `0`.
- [x] **Default pretty-printing from stdin:** Piping valid JSON to `node src/cli.js` writes 2-space-indented JSON followed by a single trailing newline to `stdout`, writes nothing to `stderr`, and exits with code `0`.
- [x] **Default pretty-printing from file:** Running `node src/cli.js <file>` on an existing file containing valid JSON writes 2-space-indented JSON followed by a single trailing newline to `stdout`, writes nothing to `stderr`, and exits with code `0`.
- [x] **Custom indentation (`--indent <n>`):** Running `node src/cli.js --indent 4 <file>` (also accepting `--indent=4` and `stdin` input, with flags before or after `<file>`) writes JSON indented by 4 spaces per level followed by a single trailing newline to `stdout`, writes nothing to `stderr`, and exits with code `0`. Non-negative integer values (including `0`) are accepted.
- [x] **Compact output (`--compact`):** Running `node src/cli.js --compact <file>` (or via `stdin`) writes minified single-line JSON with no unnecessary whitespace followed by a single trailing newline to `stdout`, writes nothing to `stderr`, and exits with code `0`.
- [x] **All valid JSON root values:** Valid JSON values of every JSON type (`{}`, `[]`, strings, numbers, booleans, and `null`) are accepted from both file and `stdin` inputs and formatted cleanly with exit code `0`.
- [x] **Invalid JSON handling:** Providing malformed JSON or empty/whitespace-only input (via file or `stdin`) writes a clear error message to `stderr`, writes nothing to `stdout`, and exits with a non-zero exit code.
- [x] **Missing or unreadable file handling:** Passing a path to a nonexistent file (or a directory/unreadable path) writes a clear error message to `stderr`, writes nothing to `stdout`, and exits with a non-zero exit code.
- [x] **Invalid flags and argument handling:** Passing an unknown flag (e.g., `--bogus`), a missing or invalid `--indent` value (e.g., `--indent`, `--indent -1`, `--indent abc`, `--indent 1.5`), conflicting `--compact` and `--indent` flags together, or more than one positional file argument writes a clear error message to `stderr`, writes nothing to `stdout`, and exits with a non-zero exit code.
- [x] **Unit tests and verification sensor:** `tests/unit/cli.test.js` uses `node:test` to verify pretty-print defaults, `--indent`, `--compact`, `--help`, file and `stdin` inputs, and error handling, and `./scripts/verify.sh` exits with code `0`.

## Verification
- **`./scripts/verify.sh`:** PASS (2s) (commit `0bf31e8`)
- **`/factory-qa` Verdict:** PASS (model: `gemini-4-hydrogen-high`)
- **`/factory-review` Verdict:** APPROVE (model: `claude-sonnet-5-5-medium`)
