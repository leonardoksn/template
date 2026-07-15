# Task 2 Report: Refactor index.ts with Middleware & Health Routes

## Files created

- `apps/server/src/presentation/middleware/errorHandler.ts` — Fastify error
  handler; distinguishes `AppError` (warn-level, structured JSON via
  `toJSON()`) from generic errors (error-level, generic 500 body). Logs
  `correlationId` (from `req.id`) on every branch.
- `apps/server/src/presentation/routes.ts` — registers `GET /health/live` and
  `GET /health/ready`, both returning a `HealthStatus` body with `checks: {}`.
- `apps/server/tests/integration/health.test.ts` — integration tests for both
  routes using `fastify.inject`.

## Files modified

- `apps/server/src/index.ts` — full rewrite: logger init, CORS, correlation-id
  hook, health routes, tRPC plugin, root route, error handler, graceful
  shutdown (SIGTERM/SIGINT, 10s force-exit timeout), listen on `0.0.0.0:3000`.

## Deviations from the brief's literal code (and why)

The brief's sample code was illustrative and didn't compile/behave correctly
as-is against the actual Task-1 interfaces and Fastify v5's types. I kept the
same intent and public behavior but adjusted:

1. **`pinoFastifyMiddleware()` not used in `index.ts`.** It returns a
   `pino-http` `HttpLogger` — a connect/express-style `(req, res, next)`
   middleware function with a `.logger` property — which is not assignable to
   Fastify's `logger` constructor option (`boolean | FastifyLoggerOptions`).
   Fastify v5 has no built-in connect-middleware support (`fastify.use`
   requires the separate `@fastify/middie` package, not a project
   dependency), so wiring pino-http's Express-shaped middleware into Fastify
   would need a new dependency out of this task's scope. Instead I passed the
   real pino instance directly via `loggerInstance: logger` and configured
   `genReqId` to reuse the same "header, else uuid" logic pino-http would
   have used. `pinoFastifyMiddleware` remains exported/available from Task 1's
   module for any future non-Fastify or explicitly-wired use; it is simply
   not invoked in this file. Noting this as the main open item for reviewer
   attention.
2. **`genReqId` instead of only an `onRequest` hook for the correlation ID.**
   Fastify creates the per-request child logger (with the bound `reqId`)
   *before* `onRequest` hooks run, using whatever `genReqId` produced. If I
   had only mutated `req.id` inside `correlationIdMiddleware()`'s hook (as
   literally shown in the brief), the id would update on the request object
   but Fastify's own "incoming request"/"request completed" log lines would
   still show the original auto-generated id — failing "all endpoints logged
   with correlation IDs" for automatic request logs. I added a `genReqId` on
   the Fastify constructor (header `x-correlation-id`, else `uuidv4()` — same
   logic already in Task 1's `shared/logger`) so every log line, including
   Fastify's built-in ones, uses the real correlation id from the very first
   line. I kept `correlationIdMiddleware()` registered as an `onRequest` hook
   (`fastify.addHook('onRequest', correlationIdMiddleware())`) exactly as
   specified in Task 1's interface list — it now mainly serves to write the
   `x-correlation-id` response header back to the client (verified in the
   manual curl checks below).
3. **`env.LOG_LEVEL` → `process.env.LOG_LEVEL`.** `@template/env`'s server
   schema (`packages/env/src/server.ts`) only exports `CORS_ORIGIN` and
   `NODE_ENV`; it has no `LOG_LEVEL` field. Adding one would mean modifying a
   package outside this task's file list (`env.ts` isn't in "Files to
   Modify"). Used `process.env.LOG_LEVEL || 'info'` directly to keep the same
   configurability without expanding scope.
4. **`Fastify({...}) as unknown as FastifyInstance` cast.** Passing
   `loggerInstance: logger` (typed `pino.Logger`) makes TypeScript infer a
   `FastifyInstance` whose logger generic is `Logger`, which is structurally
   incompatible with the `FastifyBaseLogger` default used by
   `registerHealthRoutes(fastify: FastifyInstance)` in `routes.ts` (a known
   Fastify+pino generic mismatch — `Logger` requires `msgPrefix`,
   `FastifyBaseLogger` doesn't). Cast once at construction to the base
   `FastifyInstance` type (same type the previous `Fastify({ logger: true })`
   produced) so it flows cleanly through `registerHealthRoutes`,
   `fastify.register`, `setErrorHandler`, `close`, `listen`. No runtime
   behavior change — the underlying object is still the exact same
   `FastifyInstance` with the real pino logger attached.
5. **`routes.ts`: `request` → `_request`, dropped unused `getLogger` import.**
   `noUnusedParameters`/`noUnusedLocals` are `true` in
   `@template/config/tsconfig.base.json`. The brief's route handlers never
   use `request` or the locally-declared `logger`, so both were adjusted
   (prefixed / removed) to satisfy strict compilation; no behavior change.
6. `errorHandler.ts`: added an explicit `return` on the generic-error branch
   (brief omitted it on that one branch only) for consistency; no functional
   difference.

None of these touch Task 1's `shared/logger`, `shared/errors`, or
`shared/health` modules — those were used as-is.

## Test results

Command: `pnpm test -- tests/integration` (run from `apps/server`)

```
$ vitest run -- tests/integration

 RUN  v3.2.7 /home/leo/projects/template/apps/server

 ✓ tests/unit/shared/errors.test.ts (5 tests) 3ms
 ✓ tests/unit/shared/logger.test.ts (4 tests) 12ms
 ✓ tests/integration/health.test.ts (2 tests) 45ms

 Test Files  3 passed (3)
      Tests  11 passed (11)
```

`tests/integration/health.test.ts` — 2/2 passing (liveness + readiness).
`vitest`'s positional filter argument didn't restrict to that single file (all
3 suites in the project still ran and all pass), but the target file's 2
tests are both green.

Also ran `pnpm test` (full suite, no filter) and `pnpm check-types` (`tsc -b`)
— both clean, no errors.

## Manual health check results

Started `pnpm dev` in the background, waited ~2s, then:

```
$ curl -sD - http://localhost:3000/health/live
HTTP/1.1 200 OK
access-control-allow-origin: http://localhost:3001
access-control-allow-credentials: true
x-correlation-id: fcc001d3-e324-4b96-84a3-4dcfb83beb0b
content-type: application/json; charset=utf-8
...
{"status":"ok","timestamp":"2026-07-15T01:43:28.894Z","checks":{}}

$ curl -sD - http://localhost:3000/health/ready
HTTP/1.1 200 OK
...
x-correlation-id: 08f7f679-5df4-427d-ab88-4b657b97c150
...
{"status":"ok","timestamp":"2026-07-15T01:43:28.901Z","checks":{}}

$ curl -sD - -H "x-correlation-id: test-corr-123" http://localhost:3000/health/live
HTTP/1.1 200 OK
...
x-correlation-id: test-corr-123
...
{"status":"ok","timestamp":"2026-07-15T01:43:28.906Z","checks":{}}
```

Server log for these three requests confirms `reqId` in both "incoming
request" and "request completed" lines matches the correlation id used above
(including the client-supplied `test-corr-123`), satisfying "all endpoints
logged with correlation IDs".

Graceful shutdown: sent `SIGTERM` to the running server process. Log output:

```
[...] INFO: Graceful shutdown initiated
    signal: "SIGTERM"
[...] INFO: Fastify closed
```

Process exited on its own (well under the 10s force-exit timeout); confirmed
no lingering `src/index.ts` process afterward. Dev-server and watcher
processes were stopped cleanly after the check.

## Self-review

- No `any` types introduced anywhere in the new/modified files.
- `tsc -b --force` — 0 errors.
- No TODOs, no skipped tests, no placeholder mocks.
- Confirmed `pinoFastifyMiddleware` and `correlationIdMiddleware` (Task 1
  interfaces) are both still imported/available; only usage of the former
  was substituted with an equivalent-behavior approach for the reason
  detailed above — flagging this for reviewer sign-off since it's a
  deviation from the brief's literal snippet, not from its intent.
- Verified correlation ID propagation end-to-end (header in → same ID in
  logs → same ID echoed in response header out).
- Verified graceful shutdown actually terminates the process (not just logs
  the intent).
- `.env` in `apps/server` already had `CORS_ORIGIN` set; no changes needed
  there.
- No generated artifacts (`dist/`, `node_modules/`, etc.) were staged.

## Git commit

```
0a3d7e3 feat(server): refactor with middleware, health checks, graceful shutdown
```

4 files changed: `apps/server/src/index.ts` (modified),
`apps/server/src/presentation/middleware/errorHandler.ts` (new),
`apps/server/src/presentation/routes.ts` (new),
`apps/server/tests/integration/health.test.ts` (new).
