# Wiki Index

## Project Overview
A small zero-dependency Node.js 22 CLI toolkit (`src/cli.js`) used to validate the `factory-engine` pipeline end-to-end. Currently implements the WO-001 JSON formatter CLI (`--indent`, `--compact`, `--help`, file and `stdin` input) verified by `node:test` unit tests and bash acceptance tests.

- **Runtime:** Node.js 22 (zero external dependencies)
- **Entrypoint:** `node src/cli.js`
- **Verification:** `./scripts/verify.sh` (`node --check` on `src/**/*.js`, `node --test` on `tests/unit/*.test.js`)
- **Acceptance Suite:** `for t in tests/acceptance/*.sh; do bash "$t"; done`

## Concepts
- [[concepts/cli-architecture]] — Module design of `src/cli.js` with injectable I/O, chunked stream/file reading, and centralized `CliError` boundary ( #architecture #cli #module #node22 #dependency-injection)
- [[concepts/cli-argument-and-error-handling]] — Order-independent flag parsing, safe-integer `--indent` validation, strict JSON root formatting, and `stdout`/`stderr` contracts ( #cli #parsing #validation #error-handling #json)
- [[concepts/testing-and-verification-pipeline]] — Three-tier verification combining `scripts/verify.sh`, `node:test` unit tests, and bash black-box acceptance suites ( #testing #verification #qa #node-test #acceptance-tests)

## References
- [[references/wo-001-json-formatter]] — Approved Work Order WO-001 specification and merged `70def6f` pipeline provenance for the JSON Formatter CLI ( #work-order #json-formatter #cli #node22)
