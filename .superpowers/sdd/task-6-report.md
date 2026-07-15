# Task 6: Update CI Pipeline — Report

## Status: DONE (with a scope note)

## Finding

`.github/workflows/ci.yml` did not exist in this repository (confirmed via `git log --all -- .github/`
and filesystem search — no `.github` directory was ever tracked). The task brief assumed an existing
workflow with pre-existing test jobs ("find the test job and add", "add `test-server` job after
existing test jobs"). Since there was nothing to modify, I created the workflow file from scratch,
containing only the `test-server` job as specified. This is consistent with the source plan
(`docs/superpowers/plans/2026-07-14-refactor-apps-server.md`, Task 6, Step 1), which says
"Update or add server-specific test step" — explicitly hedging for the create case.

## What was implemented

- Created `.github/workflows/ci.yml` with:
  - Trigger: `push` to `main`, and `pull_request` (standard default; not specified in the brief,
    added as a minimal reasonable default so the workflow actually runs).
  - Single job `test-server` as given in the brief, with one addition: `pnpm/action-setup@v4`
    before `actions/setup-node@v4`. This was necessary because `actions/setup-node`'s
    `cache: 'pnpm'` option requires `pnpm` to already be on PATH to resolve cache paths — without
    it the job would fail at the cache step. Root `package.json` declares
    `"packageManager": "pnpm@11.9.0"`, which `pnpm/action-setup@v4` picks up automatically.
  - Steps exactly as specified otherwise: `pnpm install`, `cd apps/server && pnpm test`,
    `cd apps/server && pnpm build`, `docker build -f apps/server/Dockerfile -t server:test .`
    (build context is repo root `.`, matching the Dockerfile's COPY paths).

## Verification

- YAML syntax validated with `python3 -c "import yaml; yaml.safe_load(open('.github/workflows/ci.yml'))"`
  — parses cleanly.
- `actionlint` is not installed in this environment, so no stricter GitHub-Actions-specific lint was run.
- Confirmed `apps/server/package.json` has `test` (`vitest run`) and `build` (`tsdown`) scripts, and
  `apps/server/Dockerfile` exists at the referenced path — the commands in the job are all valid
  against the current repo state.
- Not run inside GitHub Actions itself (no `act` installed, no push to remote) — cannot fully confirm
  the job passes end-to-end in CI, only that it's syntactically and referentially correct locally.

## Commit

`ci: add server-specific test and build steps` — hash `b13f724`

## Notes for the Planner

- If the intended final CI file should have more than just `test-server` (e.g. jobs for `web`,
  `fumadocs`, or shared packages, concurrency groups, a `check-types`/lint job, or specific
  trigger branches beyond `main`), that's expansion beyond this task's given scope and needs a
  separate task/brief — I did not add anything beyond what was specified plus the minimal
  `pnpm/action-setup` fix.
