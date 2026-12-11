---
title: >-
    CLI Argument Parsing and Error Semantics
category: concepts
tags: [cli, parsing, validation, error-handling, json]
relationships:
  - target: "[[concepts/cli-architecture]]"
    type: related_to
  - target: "[[references/wo-001-json-formatter]]"
    type: implements
  - target: "[[concepts/testing-and-verification-pipeline]]"
    type: related_to
sources:
  - repo:workspace/docs/work-orders/WO-001-json-formatter.md
  - repo:workspace/commit/70def6f12b264d673edeef4fba8b8a5c943d72a3
summary: >-
    Flag parsing, strict safe-integer --indent validation, RFC 8259 JSON parsing, and uniform stderr error contracts in the JSON formatter CLI.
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

# CLI Argument Parsing and Error Semantics

The parsing and validation layer in [[concepts/cli-architecture]] (`parseArgs`, `parseIndent`, and `formatJson` in `src/cli.js`) enforces strict POSIX-style CLI argument rules and clean `stdout`/`stderr` stream separation as required by [[references/wo-001-json-formatter]].

## Key Ideas

- **Order-Independent Flags & `--` Terminator:** Options (`--indent <n>`, `--indent=<n>`, `--compact`, `-h`, `--help`) are accepted either before or after the optional `[file]` positional argument. Passing `--` stops option parsing so dash-prefixed filenames (such as `-dash.json`) are treated as `[file]` rather than unknown flags.
- **Help Precedence:** Encountering `-h` or `--help` while `parsingOptions` is active returns `{ help: true, ... }` immediately, writing `USAGE` (covering `[file]`, `--indent <n>`, `--compact`, and `--help`) to `stdout` with empty `stderr` and exit code `0`. Note that `--indent --help` fails first because `--indent` consumes `--help` as its value and rejects it in `parseIndent`.
- **Strict Non-Negative Safe Integer Indentation:** `parseIndent` validates raw strings against `/^\d+$/` and `Number.isSafeInteger(parsed)`. This explicitly accepts `0` (and larger safe integers like `4`) while rejecting negatives (`-1`), floats (`1.5`), explicit plus signs (`+2`), scientific notation (`1e2`), empty strings, and non-numeric strings rather than relying on permissive `Number()` or `parseInt()` coercion. ^[inferred]
- **Flag Conflict & Multi-File Rejection:** Combining `--compact` with `--indent` (including `--indent=0`) throws `CliError` after scanning arguments; supplying `--compact=true`, unknown flags, or more than one positional file argument also fails with `CliError`.
- **Empty Input & Strict JSON Root Handling:** `formatJson` rejects empty or whitespace-only inputs (`rawInput.trim() === ''`) before calling `JSON.parse`, supports all valid JSON root types (`{}`, `[]`, string, number, boolean, `null`) with a single trailing `\n`, and rejects trailing commas, multi-value streams (`{"a":1}{"b":2}`), and trailing non-whitespace tokens.
- **Stream Hygiene Contract:** Successful invocations write only formatted output (or usage text) to `stdout` with zero bytes on `stderr` and exit `0`; failed invocations write `Error: <message>\n` to `stderr`, leave `stdout` empty, and exit `1`.

## Open Questions

- None identified for `WO-001`; all edge-case behaviors are locked in by [[concepts/testing-and-verification-pipeline]].

## Related

- [[concepts/cli-architecture]] — Module layout and `runCli` error boundary hosting these parsers.
- [[references/wo-001-json-formatter]] — Source acceptance criteria defining flag and JSON error behavior.
- [[concepts/testing-and-verification-pipeline]] — Unit and adversarial acceptance tests verifying each rejection case.

## Sources

- `repo:workspace/docs/work-orders/WO-001-json-formatter.md` — Acceptance criteria for flags, root types, and errors (`sha256:8f1e9ec71c181ea18e64866b7e3816957e9d31bad3934ef9c4426aa6dd346774`)
- `repo:workspace/commit/70def6f12b264d673edeef4fba8b8a5c943d72a3` — `parseIndent`, `parseArgs`, and `formatJson` implementation and tests (`sha256:e9834a33b0cfd958f67189c4bdd3121e42e96d888d83c297c69c0c64b816b048`)
