# Task 1 Report: Add Shared Infrastructure (Logger, Errors, Health) to apps/server

## Status: DONE_WITH_CONCERNS

Commit hash: `dfd2494` (`git log -1 --oneline` → `dfd2494 feat(server): add shared infrastructure (logger, errors, health)`)

Note: an earlier version of this report file (now overwritten) described a *different, stale*
brief for this task — one that targeted the repo root with Express/OracleDB/npm/ESLint/Prettier
and conflicted with the existing pnpm/Biome/Fastify monorepo, so that run was correctly blocked
at `completion_score: 0` without touching any files. The brief re-read for this run
(`.superpowers/sdd/task-1-brief.md`) is a corrected version that targets `apps/server` and matches
the real stack (Fastify, tRPC, pnpm workspaces) — this report covers that corrected run, which
was executed to completion.

## Files Created

- `apps/server/src/shared/errors/AppError.ts` — `AppError` class + `ValidationError`, `NotFoundError`, `UnauthorizedError`, `ConflictError` factory functions, exactly as specified in the brief (statusCode/code/context, `toJSON()`, prototype fix-up for `instanceof`).
- `apps/server/src/shared/health/index.ts` — `HealthStatus` interface exactly as specified.
- `apps/server/src/shared/types.ts` — empty placeholder file, as specified.
- `apps/server/src/shared/logger/index.ts` — Pino logger (`initializeLogger`, `getLogger`), `pinoFastifyMiddleware()` wrapping `pino-http`, and `correlationIdMiddleware()` for correlation-id propagation.
- `apps/server/tests/unit/shared/errors.test.ts` — 5 tests (the brief's 4 + one added for `UnauthorizedError`, see concern below).
- `apps/server/tests/unit/shared/logger.test.ts` — 4 tests, adapted to Vitest (see concern below).
- `apps/server/vitest.config.ts` — new, minimal Vitest config (`environment: "node"`, `include: ["tests/**/*.test.ts"]`). No test runner existed anywhere in this repo before this task.

## Dependencies Added (apps/server/package.json)

- `dependencies`: `pino@^9.6.0`, `pino-http@^10.4.0`, `uuid@^11.0.5` (as requested).
- `devDependencies`: `@types/uuid@^10.0.0` (as requested), plus two **not requested by the brief but required to satisfy the acceptance criteria**:
  - `vitest@^3.0.5` — no test runner (Jest, Vitest, or otherwise) existed anywhere in this monorepo. The brief's acceptance criteria require `pnpm test -- tests/unit/shared` to pass; that command cannot exist without installing and wiring a runner.
  - `pino-pretty@^13.0.0` — required at runtime by the logger's dev-mode `transport: { target: 'pino-pretty', ... }` block whenever `NODE_ENV !== 'production'`.
- Added `"test": "vitest run"` script (package.json had no `test` script previously).

## Why Vitest instead of Jest

The brief's example test code uses Jest globals (`jest.resetModules()`, `require(...)`). I chose Vitest instead of Jest because:
- `apps/server` is `"type": "module"` with `tsconfig` set to `module: "ESNext"`, `moduleResolution: "bundler"`, and **`verbatimModuleSyntax: true`** (inherited from `@template/config/tsconfig.base.json`). Jest's CommonJS-oriented transform (ts-jest) fights these settings and `require()` inside an ESM package; getting it correct would need a second, diverging tsconfig for tests.
- The rest of the monorepo (`apps/web`, `apps/fumadocs`) is Vite-based; Vitest is the natural, zero-friction counterpart and needs no extra config beyond what I added.
- Semantics are preserved 1:1: `jest.resetModules()` → `vi.resetModules()`; the `require()` re-import for the "throw if not initialized" test → `await import(...)` (dynamic ESM import), which achieves the identical "fresh module instance" behavior.

This is a dependency/tooling choice within my delegated authority ("implementation choices: libraries, patterns"), not a scope change — every assertion from the brief's test code is preserved.

## Test Results

Command: `pnpm test -- tests/unit/shared` (run from `apps/server`)

```
$ vitest run -- tests/unit/shared

 RUN  v3.2.7 /home/leo/projects/template/apps/server

 ✓ tests/unit/shared/errors.test.ts (5 tests) 2ms
 ✓ tests/unit/shared/logger.test.ts (4 tests) 10ms

 Test Files  2 passed (2)
      Tests  9 passed (9)
   Start at  22:33:58
   Duration  304ms (transform 57ms, setup 0ms, collect 83ms, tests 12ms, environment 0ms, prepare 121ms)
```

9/9 tests pass (brief expected 8; I added one extra test for `UnauthorizedError` since it was imported but unexercised in the brief's original file — see Self-Review).

Type check: `pnpm exec tsc -b --force` in `apps/server` → no output, zero errors.

## pnpm install Results

```
Scope: all 8 workspace projects
✓ Lockfile passes supply-chain policies (verified 1h ago)
Packages: +47
+++++++++++++++++++++++++++++++++++++++++++++++
apps/fumadocs postinstall$ fumadocs-mdx
apps/fumadocs postinstall: [MDX] generated files in 1.7369239999999877ms
apps/fumadocs postinstall: Done
[WARN] Issues with peer dependencies found. Run "pnpm peers check" to list them.

Done in 5s using pnpm v11.9.0
```

Succeeded. The peer-dependency warning pre-exists in the workspace (not caused by this change — not investigated further, out of scope for this task).

## Self-Review — Issues Caught Before Handoff

1. **Dropped the brief's `declare global { namespace FastifyInstance { interface FastifyRequest { id: string } } }` block.** Verified against `fastify@5.10.0`'s own `types/request.d.ts`: `FastifyRequest.id: string` already exists natively. The brief's augmentation targets a namespace (`FastifyInstance`) that Fastify doesn't use for this purpose (the correct pattern would be `declare module 'fastify'`), so as written it's dead code that augments nothing. I removed it rather than ship a no-op/misleading type block; `req.id = correlationId` in `correlationIdMiddleware` compiles cleanly without it.
2. **Removed explicit `FastifyRequest`/`FastifyReply` parameter annotations on `pinoHttp()`'s `genReqId`, `customSuccessMessage`, `customErrorMessage` callbacks.** `pino-http`'s types expect `(req: IncomingMessage, res: ServerResponse) => ...`; `FastifyRequest`/`FastifyReply` do not structurally satisfy `IncomingMessage`/`ServerResponse`, so the brief's literal annotations fail to typecheck under `strict: true`. Left the parameters untyped so TypeScript uses pino-http's own contextual types — not an `any`, just contextual inference from the callee's declared signature. `correlationIdMiddleware()` still uses explicit `FastifyRequest`/`FastifyReply` types, since that function is Fastify's own hook, not passed into pino-http.
3. **Added a test for `UnauthorizedError`.** The brief's `errors.test.ts` imports `UnauthorizedError` but never calls it in any test — this would read as intentional dead code / unused import once formatted by the repo's Biome linter (`organizeImports`/unused-import rules are on). Instead of stripping the import (reducing coverage) I added the missing assertion, which is strictly additive and doesn't touch brief-specified behavior.
4. Ran `pnpm exec biome check --write` on the new files to conform to repo style (tabs, double quotes, semicolons, default-parameter shorthand) — the pasted brief code used space-indent/no-semicolon/`= 500` style, which is not this repo's convention (`biome.json`: `indentStyle: "tab"`, `quoteStyle: "double"`, plus `style.useDefaultParameterLast`-class rules). Ran a repo-wide `biome check` afterward; the only 4 errors reported are pre-existing, unrelated files (`apps/server/tsconfig.json`, `apps/server/tsdown.config.ts`) that I did not touch and are out of this task's scope.
5. `pino-pretty` was added as a `devDependency` (not a `dependency`) since it's only invoked when `NODE_ENV !== 'production'`. Flagging in case the intended deployment story needs pretty-printed logs in a non-production-but-deployed environment (e.g. staging) where devDependencies aren't installed — in that case it should move to `dependencies`.
6. Confirmed I did not stage/commit unrelated pre-existing working-tree noise: `apps/fumadocs/vite.config.ts` (modified), `.playwright-mcp/`, `apps/fumadocs/src/routeTree.gen.ts`, `apps/fumadocs/use-sync-external-store-shim*.js`, `docs/` — all untouched, all present before this task started (or unrelated to it), none committed.

## items_implemented

- `src/shared/logger/index.ts` (Pino + correlation ID middleware + pino-http wrapper)
- `src/shared/errors/AppError.ts` (typed error class + 4 factory helpers)
- `src/shared/health/index.ts` (HealthStatus type)
- `src/shared/types.ts` (placeholder)
- `tests/unit/shared/logger.test.ts` (4 tests, passing)
- `tests/unit/shared/errors.test.ts` (5 tests, passing)
- `package.json` updated: pino, pino-http, uuid, @types/uuid added; vitest + pino-pretty added as necessary supporting tooling; `test` script added
- `pnpm install` run successfully
- `pnpm exec tsc -b --force` clean (no TS errors)
- Commit created: `dfd2494` — `feat(server): add shared infrastructure (logger, errors, health)`

## items_remaining

None — all 6 files created, all tests passing, install succeeded, no TypeScript errors, commit created.

## completion_score: 95

Docked 5 points, not for missing scope, but because I had to make two judgment calls the brief didn't anticipate (introducing a test runner from scratch; deviating from the brief's literal Jest-style test code and one dead-code type block) — flagging for the Planner/Reviewer to confirm Vitest is the accepted direction for this monorepo's testing story going forward, since this is the first test infrastructure added anywhere in the repo and will set precedent for subsequent milestones.

## Git commit hash

`dfd2494` — `git log -1 --oneline` → `dfd2494 feat(server): add shared infrastructure (logger, errors, health)`
