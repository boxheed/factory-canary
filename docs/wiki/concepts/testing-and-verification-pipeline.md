---
title: >-
    Testing and Verification Pipeline
category: concepts
tags: [testing, verification, qa, node-test, acceptance-tests]
relationships:
  - target: "[[concepts/cli-architecture]]"
    type: related_to
  - target: "[[concepts/cli-argument-and-error-handling]]"
    type: related_to
  - target: "[[references/wo-001-json-formatter]]"
    type: related_to
sources:
  - repo:workspace/docs/work-orders/WO-001-json-formatter.md
  - repo:workspace/commit/70def6f12b264d673edeef4fba8b8a5c943d72a3
summary: >-
    Three-tier verification architecture combining scripts/verify.sh, node:test unit tests (subprocess and injected I/O), and bash black-box acceptance tests.
provenance:
  extracted: 0.85
  inferred: 0.15
  ambiguous: 0.0
base_confidence: 0.54
lifecycle: draft
lifecycle_changed: 2026-12-11
tier: supporting
valid_from: 2026-12-11
created: 2026-12-11T22:17:09Z
updated: 2026-12-11T22:17:09Z
---

# Testing and Verification Pipeline

The repository pairs a fast deterministic verification sensor (`scripts/verify.sh`) with `node:test` unit tests (`tests/unit/cli.test.js`) and standalone bash black-box acceptance suites (`tests/acceptance/*.sh`), validated end-to-end on [[references/wo-001-json-formatter]].

## Key Ideas

- **Layer 1 — Deterministic Verify Sensor (`scripts/verify.sh`):** Runs `node --check` on every `*.js` file under `src/` followed by `node --test` on `tests/unit/*.test.js` (`2s` measured on `WO-001` in commit `70def6f`).
- **Layer 2 — Unit Test Suite (`tests/unit/cli.test.js`, 328 lines):** Uses Node.js 22's built-in `node:test` (`describe`, `it`, `before`, `after`) and `node:assert/strict` with zero external test libraries:
  - Exercises real subprocess invocations via `spawnSync(process.execPath, [CLI_PATH, ...args])` against temporary files and piped `stdin`.
  - Uses [[concepts/cli-architecture]]'s injectable `runCli(argv, io)` interface to test `EACCES` permission failures deterministically regardless of UID, alongside a conditional `chmod 000` subprocess test when `process.getuid() !== 0`.
  - Covers `--help`/`-h`, 2-space default formatting, `--indent <n>` / `--indent=<n>` (including `0`) before and after `[file]`, `--compact`, all JSON root types, invalid JSON, missing/directory/empty-string paths, invalid flags, and `--` option termination.
- **Layer 3 — Black-Box Acceptance Suite (`tests/acceptance/wo-001-json-formatter.sh`, 273 lines):** Authored during `/factory-qa` to test `node src/cli.js` strictly as an external CLI binary:
  - Asserts byte-exact `stdout` equality with `cmp -s`, empty `stderr` on exit `0`, and empty `stdout` with non-empty `stderr` on non-zero exits.
  - Verifies input file immutability and adds adversarial checks for multi-value JSON (`{"a":1}{"b":2}`), trailing garbage, spaced and Unicode/emoji filenames (`🚀`, `日本語`), 2,000-element chunked `stdin` payloads, `+2`/`1e2` indent rejections, and `--indent --compact` / `--indent --help` flag traps (see [[concepts/cli-argument-and-error-handling]]).
- **Separation of Concerns:** Keeping black-box acceptance tests outside `scripts/verify.sh` and under a `/factory-build`-protected path ensures independent QA validation after implementation without circular test coupling. ^[inferred]

## Open Questions

- Whether future Work Orders will retain one bash acceptance script per Work Order under `tests/acceptance/` or factor shared shell assertions into a helper library.

## Related

- [[concepts/cli-architecture]] — Exposes `runCli` I/O injection used by unit tests alongside `spawnSync`.
- [[concepts/cli-argument-and-error-handling]] — Specific flag and JSON failure modes asserted by unit and acceptance suites.
- [[references/wo-001-json-formatter]] — Work Order specifying unit test requirements and pipeline QA/review status.

## Sources

- `repo:workspace/docs/work-orders/WO-001-json-formatter.md` — Unit test and verification sensor requirements (`sha256:8f1e9ec71c181ea18e64866b7e3816957e9d31bad3934ef9c4426aa6dd346774`)
- `repo:workspace/commit/70def6f12b264d673edeef4fba8b8a5c943d72a3` — `tests/unit/cli.test.js` and `tests/acceptance/wo-001-json-formatter.sh` (`sha256:e9834a33b0cfd958f67189c4bdd3121e42e96d888d83c297c69c0c64b816b048`)
