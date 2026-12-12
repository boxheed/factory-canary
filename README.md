# factory-canary

Verbatim reference output from the end-to-end walkthrough of [`boxheed/factory-engine`](https://github.com/boxheed/factory-engine), a Devcontainer-based containment and orchestration harness for solo AI software delivery.

This repository accompanies the blog series **Building a Personal AI Software Factory**:

* [Part 1: The Theory](https://andrewdunn.dev/blog/2026-11-15-personal-ai-software-factory-pt1-theory/)
* Part 2: The Reference Implementation *(link to be added on publication)*

## What Is in This Repository

`factory-canary` is a zero-dependency Node.js 22 JSON formatter CLI (`src/cli.js`) planned, built, verified, tested, reviewed, and shipped through `factory-engine` as a single Work Order (`WO-001`). It exists as an inspectable proof-of-life audit trail rather than a production utility.

Key artefacts to inspect:

* **`AGENTS.md`**: Project contract, run commands, and boundaries configured during onboarding.
* **`docs/work-orders/WO-001-json-formatter.md`**: Human-approved specification, non-goals, and black-box acceptance criteria.
* **`scripts/verify.sh`**: Deterministic local sensor (`node --check` and `node --test`).
* **`src/cli.js` and `tests/unit/cli.test.js`**: Implementation and unit tests authored by `factory-build` ([`d9b2e68`](https://github.com/boxheed/factory-canary/commit/d9b2e683464e9c427afdf24d9a404f3317db736f)).
* **`tests/acceptance/wo-001-json-formatter.sh`**: Independent black-box acceptance tests authored by `factory-qa` ([`0bf31e8`](https://github.com/boxheed/factory-canary/commit/0bf31e8b8abd3827715bcac19e4f95305539e062)).
* **`docs/wiki/`**: Project knowledge base compiled automatically at ship time by `factory-wiki`.
* **`metrics/run-log.md`**: Telemetry log updated on ship ([`5b7a8fa`](https://github.com/boxheed/factory-canary/commit/5b7a8fa63e2e7d3a87afedbe5775602eaeeef8f5)).

## Inspecting the Provenance Trail

To inspect the commit sequence, stage authorship, and provenance trailers on the `--no-ff` merge commit:

```bash
git log --graph --format="%h %an <%ae> | %s%n%(trailers)" -n 8
```

The `Verified-Commit` trailer on the merge commit (`0bf31e8`) matches the exact QA commit verified by `factory-review` before shipping.

## Running Locally
Requires Node.js 22+.

Format JSON from `stdin` (macOS / Linux):

```bash
echo '{"hello":"factory","ok":true}' | node src/cli.js
```

On Windows (Git Bash), invoke `node.exe` directly when piping `stdin`:

```bash
echo '{"hello":"factory","ok":true}' | node.exe src/cli.js
```

Run the deterministic sensor and black-box acceptance suite:

```bash
./scripts/verify.sh
for t in tests/acceptance/*.sh; do bash "$t"; done
```

## Reproducing the Run
To run `factory-engine` yourself against this or another sibling repository, follow [`GETTING-STARTED.md`](https://github.com/boxheed/factory-engine/blob/main/docs/GETTING-STARTED.md) and [`WALKTHROUGH.md`](https://github.com/boxheed/factory-engine/blob/main/docs/WALKTHROUGH.md) in [`boxheed/factory-engine`](https://github.com/boxheed/factory-engine).
