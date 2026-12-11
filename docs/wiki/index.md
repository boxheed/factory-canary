# Wiki Index

## Project Overview
A small zero-dependency Node.js 22 CLI toolkit (`src/cli.js`) used to validate the `factory-engine` pipeline end-to-end.

- **Runtime:** Node.js 22 (zero external dependencies)
- **Entrypoint:** `node src/cli.js`
- **Verification:** `./scripts/verify.sh` (`node --check` on `src/**/*.js`, `node --test` on `tests/unit/*.test.js`)
- **Acceptance Suite:** `for t in tests/acceptance/*.sh; do bash "$t"; done`

## Concepts
- Initial project scaffold
