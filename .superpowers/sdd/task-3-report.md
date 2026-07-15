# Task 3 Report: Add OracleDB Pool (Optional Infrastructure)

## Status: DONE_WITH_CONCERNS

## Files Created

- `apps/server/src/infrastructure/database/pool.ts` — pool lifecycle
  (`initializePool`, `getPool`, `closePool`), using `getLogger()` and
  `env` from `@template/env/server`.
- `apps/server/src/infrastructure/database/connection.ts` — connection
  wrapper (`getConnection`, `releaseConnection`).
- `apps/server/tests/integration/database.test.ts` — pool integration
  test (pool-not-initialized guard).
- `apps/server/docker-compose.yml` — local `gvenzl/oracle-xe:latest`
  service for manual/integration testing.

## Files Updated

- `apps/server/package.json` — added `oracledb: ^6.0.0` (dependency)
  and `@types/oracledb: ^6.10.0` (devDependency, required — see
  Deviations).
- `apps/server/.env.example` — created (did not exist before) with
  `CORS_ORIGIN` plus the OracleDB/pool vars from the brief.
- `packages/env/src/server.ts` — added `DB_HOST`, `DB_PORT`, `DB_USER`,
  `DB_PASSWORD`, `DB_SERVICE_NAME`, `DB_POOL_MIN`, `DB_POOL_MAX`,
  `DB_TIMEOUT` to the server env schema, all with defaults matching
  `.env.example`/docker-compose (see Deviations — not in the brief's
  file list but required for the given code to compile).
- `pnpm-workspace.yaml` — `oracledb: true` added to `allowBuilds` by
  `pnpm approve-builds` (oracledb's install script only prints Thin
  vs Thick mode info; no native build was required).
- `pnpm-lock.yaml` — updated by `pnpm install`.

## Deviations from the brief (and why)

1. **`packages/env/src/server.ts` update (not listed in the brief).**
   The exact `pool.ts` code from the brief reads `env.DB_USER`,
   `env.DB_HOST`, etc. `@template/env/server` uses `@t3-oss/env-core`
   with an explicit Zod schema — any key not declared in the schema
   does not exist on the returned `env` object, so this would not
   compile without the schema update. Added all 8 keys with defaults
   equal to the `.env.example`/docker-compose values, so existing
   `.env` files elsewhere in the monorepo (which don't set `DB_*`)
   keep working unchanged.

2. **Pool option names: `poolMin`/`poolMax`/`queueTimeout` instead of
   `min`/`max`/`waitTimeout`.** The brief's exact `pool.ts` snippet
   passes `min`, `max`, and `waitTimeout` to `oracledb.createPool()`.
   Against the real `oracledb` v6 types (`@types/oracledb@6.10.4`,
   matching the installed `oracledb@6.10.0`), `PoolAttributes` has no
   such properties — the real names are `poolMin`, `poolMax` (pool
   size) and `queueTimeout` (ms a caller waits for a free connection,
   which is what `DB_TIMEOUT=10000` semantically maps to; the
   idle-connection-reaping option, `poolTimeout`, is in seconds and
   is a different concept). Using the brief's literal names produced
   3 TypeScript errors (`TS2353` unknown property, plus two cascading
   errors from `createPool`'s overload resolution failing). Renamed
   only these 3 keys; logic, control flow, and all other code is
   unchanged from the brief.

3. **`@types/oracledb` added as a devDependency (not in the brief).**
   `oracledb`'s own package has no bundled types (`TS7016`). Added
   `@types/oracledb@^6.10.0` to match the installed runtime version.

4. **docker-compose.yml: dropped the top-level `version: '3.8'` key**
   (obsolete/warns under Compose v2, which is what's installed —
   `Docker Compose version 5.3.1`) and **changed the healthcheck
   command** from the brief's
   `sqlplus -L system/oracle@//localhost:1521/XEPDB1 as sysdba` to
   `healthcheck.sh` (the built-in health-check script shipped in the
   `gvenzl/oracle-xe` image, on `PATH` inside the container). The
   brief's `sqlplus` invocation is not valid syntax for `sqlplus`
   (`as sysdba` needs to be part of the connect string, e.g.
   `... as sysdba` is not how the CLI takes it, and it's also
   spawned as a foreground REPL with no query piped in, so it would
   hang until timeout every single check). Verified `healthcheck.sh`
   actually works: the container reached
   `docker inspect --format='{{.State.Health.Status}}'` → `healthy`.
   All other fields (image, ports, volumes, env, memory limit,
   interval/timeout/retries/start_period) are unchanged from the
   brief.

None of these change the pool/connection *logic* given in the brief —
only type-correctness fixes required to make that exact logic compile
against the real library, plus one infra file needed to satisfy the
env import the brief's own code depends on.

## Test Results

`pnpm test -- tests/integration/database.test.ts` (run from
`apps/server`, both before and after starting the real Oracle
container):

```
✓ tests/unit/shared/errors.test.ts (5 tests)
✓ tests/unit/shared/logger.test.ts (4 tests)
✓ tests/integration/database.test.ts (1 test)
✓ tests/integration/health.test.ts (2 tests)

Test Files  4 passed (4)
     Tests  12 passed (12)
```

Note: the server's `test` script is `vitest run` (no `--` passthrough
for a path filter wired up), so the `-- tests/integration/...` suffix
did not narrow vitest to a single file — the whole suite ran instead.
The target test (`database.test.ts`) is in that run and passed both
times; I did not modify `package.json`'s `test` script since that was
out of scope for this task.

## Docker Compose Results

```
docker compose up -d
  → pulled gvenzl/oracle-xe:latest, created network/volume/container,
    container started

docker inspect --format='{{.State.Health.Status}}' server-oracle-1
  → healthy (first poll)

docker compose down
  → container and network removed cleanly
docker volume rm server_oracle_data
  → removed (test-only volume, no data worth persisting)
```

Additionally ran the brief's "optional" step: a throwaway script
(not committed) that called `initializePool()`, `getConnection()`,
executed `SELECT 1 AS ONE FROM DUAL`, then `releaseConnection()` and
`closePool()` against the live container. Output:

```
INFO: Database pool initialized {min:5, max:15, connectString:"localhost:1521/XEPDB1"}
QUERY RESULT: [[1]]
INFO: Database pool closed gracefully
```

Confirms the pool and connection wrapper work end-to-end against a
real Oracle instance. Script was deleted after the check; nothing
from it is in the working tree.

## TypeScript Check Results

```
cd apps/server && pnpm exec tsc -b --force
→ 0 errors
```

Note: running `tsc -b --force` from the **repo root** surfaces ~200
pre-existing errors in `packages/ui` (JSX-without-`--jsx` flag,
`TS17004`) and generates stray in-place `.js` build artifacts across
several unrelated packages/apps due to how the root project references
are configured. This is **pre-existing** and unrelated to this task —
verified via `git log` that the offending files (e.g. `tooltip.tsx`)
were last touched in the `initial commit`, before Task 1–3. I ran the
root-level build once by mistake, found the stray artifacts it left
behind (in `apps/fumadocs`, `apps/web`, `packages/api`, `packages/ui`,
`packages/env`, and two files under
`apps/server/src/infrastructure/database/`), and deleted every stray
`.js`/`.tsbuildinfo` file it produced before committing. `git status`
was re-verified clean of any such artifacts prior to `git add`/commit.
Scoped to `apps/server` (the task's actual target), the build is
clean.

## Self-Review Notes

- No `any` types introduced; `strict: true` inherited from
  `@template/config/tsconfig.base.json` and honored.
- No TODOs, no skipped tests, no placeholder mocks.
- `oracledb` resolves to `6.10.0` under the `^6.0.0` range from the
  brief (installed in Thin mode — no Oracle Instant Client needed for
  local dev or CI).
- `.gitignore` already covers `.env*` (with `!.env.example`
  exception) at both repo root and `apps/server` level, and already
  excludes `node_modules/`, `dist/`; nothing generated by this task
  was staged.
- Only files relevant to Task 3 were staged and committed;
  `apps/fumadocs/vite.config.ts` (modified before this task started,
  per the initial git status) and other pre-existing untracked paths
  (`.playwright-mcp/`, `.superpowers/`, `docs/`, fumadocs
  routeTree/shim files) were deliberately left out of the commit.
- Concern worth flagging to the reviewer: item 2 above (pool option
  renames) is a **functional correctness fix**, not a stylistic one —
  the brief's literal code would not compile and, if it somehow had
  (e.g. under `any`), would have silently ignored the pool sizing and
  timeout configuration entirely. Please confirm the `queueTimeout`
  mapping (ms, "how long a caller waits for a free connection") is
  the intended semantics for `DB_TIMEOUT`, as opposed to `poolTimeout`
  (seconds, "how long an idle connection survives before being
  closed").

## Git Commit

```
765be91 feat(server): add oracledb pool infrastructure
```

9 files changed, 167 insertions(+):
- `apps/server/.env.example` (new)
- `apps/server/docker-compose.yml` (new)
- `apps/server/package.json` (modified)
- `apps/server/src/infrastructure/database/connection.ts` (new)
- `apps/server/src/infrastructure/database/pool.ts` (new)
- `apps/server/tests/integration/database.test.ts` (new)
- `packages/env/src/server.ts` (modified)
- `pnpm-lock.yaml` (modified)
- `pnpm-workspace.yaml` (modified)
