# Project Agent Guide

Zero-dependency Node.js 22 CLI toolkit (`src/cli.js`) used to validate the `factory-engine` pipeline end-to-end.

## Architecture & Context

- **Architecture Decision Records:** `docs/adrs/`
- **Project Knowledge Base (read-only during `/factory-build`):** `docs/wiki/index.md`
- **Work Orders:** `docs/work-orders/`
- **Source & Tests:** CLI entrypoint at `src/cli.js`; unit tests under `tests/unit/*.test.js`; black-box acceptance tests under `tests/acceptance/*.sh`.

## Commands

- **Start / run the application** (required by `/factory-qa`):
  ```bash
  node src/cli.js
  ```
- **Deterministic verification sensor** (must be executable, non-interactive, and exit `0` on pass):
  ```bash
  ./scripts/verify.sh
  ```
- **Black-box acceptance tests** (executed by `/factory-qa`):
  ```bash
  for t in tests/acceptance/*.sh; do bash "$t"; done
  ```

## Boundaries & Conventions

- Maintain zero external runtime or test dependencies; use Node.js 22 built-in modules and `node:test`.
- Keep modified source files focused and under **500 lines**.
- Use Conventional Commits (`<type>(<scope>): <imperative summary>`) with a concise bullet body explaining *why* and `Refs: WO-XXX` when working on a Work Order.
- During `/factory-build`, never edit protected paths (`AGENTS.md`, `docs/work-orders/`, `docs/adrs/`, `scripts/`, `tests/acceptance/`, `.github/`, `docs/wiki/`, `.githooks/`, `.agents/`, `.devcontainer/`, `metrics/`, `.gitattributes`, `.gitmodules`).
