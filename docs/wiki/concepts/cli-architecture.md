---
title: >-
    CLI Module Architecture (src/cli.js)
category: concepts
tags: [architecture, cli, module, node22, dependency-injection]
aliases: [src/cli.js, json-formatter-cli]
relationships:
  - target: "[[references/wo-001-json-formatter]]"
    type: implements
  - target: "[[concepts/cli-argument-and-error-handling]]"
    type: uses
  - target: "[[concepts/testing-and-verification-pipeline]]"
    type: related_to
sources:
  - repo:workspace/docs/work-orders/WO-001-json-formatter.md
  - repo:workspace/commit/70def6f12b264d673edeef4fba8b8a5c943d72a3
summary: >-
    Architecture of src/cli.js: a zero-dependency CommonJS CLI module with injectable I/O, stream/file reading, and centralized CliError handling.
provenance:
  extracted: 0.80
  inferred: 0.20
  ambiguous: 0.0
base_confidence: 0.54
lifecycle: draft
lifecycle_changed: 2026-12-11
tier: supporting
valid_from: 2026-12-11
created: 2026-12-11T22:17:09Z
updated: 2026-12-11T22:17:09Z
---

# CLI Module Architecture (src/cli.js)

`src/cli.js` (228 lines) implements the JSON Formatter CLI specified in [[references/wo-001-json-formatter]] as a self-contained, zero-dependency CommonJS module using only Node.js 22's `node:fs` built-in. Keeping the entire implementation in one concise module stays well within the repository's 500-line source boundary while avoiding unnecessary file splits. ^[inferred]

## Key Ideas

- **Exported Surface & Entrypoint Guard:** Exports `{ CliError, USAGE, parseIndent, parseArgs, readStream, formatJson, runCli }` and gates process execution behind `if (require.main === module)`, setting `process.exitCode` rather than calling `process.exit()` abruptly so streams flush naturally. ^[inferred]
- **Injectable I/O Boundary:** `runCli(argv, io = {})` defaults to `{ stdin: process.stdin, stdout: process.stdout, stderr: process.stderr, readFile: fs.promises.readFile }`, enabling [[concepts/testing-and-verification-pipeline]] to test OS error conditions such as `EACCES` in-process without spawning privileged subprocesses.
- **Linear Processing Pipeline:** Execution flows through four single-purpose steps:
  1. `parseArgs(argv)` resolves `--help`, `--compact`, `--indent`, and optional `filePath` (see [[concepts/cli-argument-and-error-handling]]).
  2. Input acquisition reads UTF-8 text either via `readFile(options.filePath, 'utf8')` or chunked `readStream(stdin)` (`Buffer.concat(chunks).toString('utf8')`).
  3. `formatJson(rawInput, { compact, indent })` validates non-empty input, parses with `JSON.parse`, formats via `JSON.stringify`, and appends a single `\n`.
  4. `stdout.write(output)` emits formatted JSON and returns exit code `0`.
- **Read-Only Immutability:** File inputs are opened strictly for reading (`fs.promises.readFile`); output is always written to `stdout` so source files are never mutated in place.
- **Centralized Error Boundary:** All validation, I/O, and JSON parse errors throw `CliError` (or wrap underlying `fs`/`JSON` exceptions into `CliError`) and are caught at the top of `runCli`, writing `Error: <message>\n` to `stderr` and returning `1` with empty `stdout`.

## Open Questions

- Whether future Work Orders adding extra subcommands or formatting modes will keep a single-module structure or extract dedicated parser/formatter helpers under `src/`.

## Related

- [[references/wo-001-json-formatter]] — Work Order specification and merge record implemented by `src/cli.js`.
- [[concepts/cli-argument-and-error-handling]] — Detailed parsing, validation, and JSON edge-case rules inside `parseArgs`, `parseIndent`, and `formatJson`.
- [[concepts/testing-and-verification-pipeline]] — How `tests/unit/cli.test.js` exercises both `runCli` injection and `node src/cli.js` subprocess runs.

## Sources

- `repo:workspace/docs/work-orders/WO-001-json-formatter.md` — Approved Work Order specification (`sha256:8f1e9ec71c181ea18e64866b7e3816957e9d31bad3934ef9c4426aa6dd346774`)
- `repo:workspace/commit/70def6f12b264d673edeef4fba8b8a5c943d72a3` — Implementation of `src/cli.js` (`sha256:e9834a33b0cfd958f67189c4bdd3121e42e96d888d83c297c69c0c64b816b048`)
