---
title: >-
    WO-001: JSON Formatter CLI
category: references
tags: [work-order, json-formatter, cli, node22]
relationships:
  - target: "[[concepts/cli-architecture]]"
    type: related_to
  - target: "[[concepts/cli-argument-and-error-handling]]"
    type: related_to
  - target: "[[concepts/testing-and-verification-pipeline]]"
    type: related_to
sources:
  - repo:workspace/docs/work-orders/WO-001-json-formatter.md
  - repo:workspace/commit/70def6f12b264d673edeef4fba8b8a5c943d72a3
summary: >-
    Approved and merged Work Order WO-001 specifying a zero-dependency Node.js 22 JSON formatter CLI with unit tests, acceptance tests, and pipeline verification.
provenance:
  extracted: 0.90
  inferred: 0.10
  ambiguous: 0.0
base_confidence: 0.54
lifecycle: draft
lifecycle_changed: 2026-12-11
tier: supporting
valid_from: 2026-12-11
created: 2026-12-11T22:17:09Z
updated: 2026-12-11T22:17:09Z
---

# WO-001: JSON Formatter CLI

Work Order `WO-001` (`docs/work-orders/WO-001-json-formatter.md`) specifies the initial feature slice for this repository: a zero-dependency Node.js 22 JSON formatter CLI at `src/cli.js` with `node:test` unit tests in `tests/unit/cli.test.js`. Commit `70def6f` merged the completed implementation (`0bf31e8` on `feat/wo-001-json-formatter`) into `main`.

## Key Ideas

- **Goal & Entrypoint:** `src/cli.js` reads JSON from a `[file]` positional argument or `stdin`, pretty-prints with `--indent <n>` (default `2`) or minifies with `--compact`, exposes `--help`/`-h`, and exits non-zero with a `stderr` message on invalid JSON, unreadable files, or invalid flags (see [[concepts/cli-architecture]] and [[concepts/cli-argument-and-error-handling]]).
- **Affected Boundaries & Constraints:** Constrained to `src/cli.js` (plus optional focused helpers under `src/`), each under 500 lines, and `tests/unit/cli.test.js`, using Node.js 22 built-ins and `node:test` with zero external runtime or test dependencies.
- **Explicit Non-Goals:** Excludes in-place editing (`--write`), format checking (`--check`), key sorting (`--sort-keys`), JSONC/JSON5 (comments or trailing commas), NDJSON/streaming, ANSI colors, and formatting multiple files per invocation.
- **Merged Diff Footprint (`70def6f`):** Added 3 files totaling 829 insertions: `src/cli.js` (228 lines), `tests/unit/cli.test.js` (328 lines), and `tests/acceptance/wo-001-json-formatter.sh` (273 lines).
- **Factory Pipeline Provenance:** Commit `70def6f` records a single-attempt pass (`Factory-Attempts: 1`, `Verify-Sensor: PASS (2s)`, `QA-Verdict: PASS`, `Review-Verdict: APPROVE`, `Manual-Edits: no`, total duration `313s`) as part of [[concepts/testing-and-verification-pipeline]].
- **Protected Path Discipline:** Because `docs/work-orders/` is protected during `/factory-build`, the work-order markdown checkboxes remain `[ ]` and `Verification` fields read `Pending` even though merge commit `70def6f` records all checks passing. ^[inferred]

## Open Questions

- Whether future work orders will introduce optional formatter modes explicitly deferred from `WO-001` (such as `--check`, `--write`, or `--sort-keys`) without exceeding the single-file 500-line ceiling.

## Related

- [[concepts/cli-architecture]] — Module structure and I/O injection design implementing `WO-001`.
- [[concepts/cli-argument-and-error-handling]] — Flag parsing, indentation validation, and error contract details.
- [[concepts/testing-and-verification-pipeline]] — Unit, verify sensor, and black-box acceptance coverage for `WO-001`.

## Sources

- `repo:workspace/docs/work-orders/WO-001-json-formatter.md` — Approved Work Order specification (`sha256:8f1e9ec71c181ea18e64866b7e3816957e9d31bad3934ef9c4426aa6dd346774`)
- `repo:workspace/commit/70def6f12b264d673edeef4fba8b8a5c943d72a3` — Merged implementation and QA/review provenance (`sha256:e9834a33b0cfd958f67189c4bdd3121e42e96d888d83c297c69c0c64b816b048`)
