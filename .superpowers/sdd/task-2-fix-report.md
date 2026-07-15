# Task 2 Fix Report: Correlation ID Mismatch

## What changed and why

**File modified:** `apps/server/src/index.ts`

**Root cause confirmed:** Fastify's `genReqId` (constructor option, line ~32)
derives `req.id` from the `x-correlation-id` header if present, or a fresh
`uuidv4()` otherwise — and this happens *before* any `onRequest` hook runs,
because Fastify binds the per-request child logger to that id at request
creation time. The old `correlationIdMiddleware()` (from
`src/shared/logger/index.ts`), registered as an `onRequest` hook, independently
ran its own `(req.headers["x-correlation-id"] as string) || uuidv4()` and
overwrote `req.id` with the result. When no client header was supplied, this
produced a *second, different* UUID — the child logger (and thus every log
line for that request) still carried the first UUID from `genReqId`, while
`req.id` (and the `x-correlation-id` response header, since it read from
`req.id`) now carried the second, unrelated UUID. Result: response header
UUID ≠ log UUID for the same request.

**Fix applied:**
1. Removed the `correlationIdMiddleware` import (no longer used in
   `index.ts`; the function itself is untouched in `shared/logger/index.ts`,
   per Task 1 scope boundaries).
2. Replaced the hook registration:
   ```ts
   fastify.addHook("onRequest", async (req, res) => {
     res.header("x-correlation-id", req.id);
   });
   ```
   This only echoes the already-correct `req.id` (set by `genReqId`) back to
   the client — no second UUID is ever generated.

## Test results

Command: `pnpm test -- tests/integration` (run from `apps/server`)

```
 ✓ tests/unit/shared/errors.test.ts (5 tests) 3ms
 ✓ tests/unit/shared/logger.test.ts (4 tests) 13ms
 ✓ tests/integration/health.test.ts (2 tests) 46ms

 Test Files  3 passed (3)
      Tests  11 passed (11)
```

Health tests: 2/2 passing, unchanged. `logger.test.ts`'s direct unit test of
`correlationIdMiddleware()` also still passes (that function itself was not
modified, only its usage site in `index.ts` was removed).

## Manual curl + log verification

Started `pnpm dev` in background, waited 2s, then issued a request **without**
an `x-correlation-id` header (the exact case the bug affected):

```
$ curl -sD - http://localhost:3000/health/live
HTTP/1.1 200 OK
access-control-allow-origin: http://localhost:3001
access-control-allow-credentials: true
x-correlation-id: 87ac88a4-e204-403a-9018-0255ab8e95b0
content-type: application/json; charset=utf-8
...
```

Server log for that same request:

```
[2026-07-14 22:50:32.795 -0300] INFO: incoming request
    reqId: "87ac88a4-e204-403a-9018-0255ab8e95b0"
    req: { "method": "GET", "url": "/health/live", ... }
[2026-07-14 22:50:32.799 -0300] INFO: request completed
    reqId: "87ac88a4-e204-403a-9018-0255ab8e95b0"
    res: { "statusCode": 200 }
    responseTime: 3.309...
```

- **UUID-A** (response header): `87ac88a4-e204-403a-9018-0255ab8e95b0`
- **UUID-B** (log `reqId`, both "incoming request" and "request completed"):
  `87ac88a4-e204-403a-9018-0255ab8e95b0`
- **UUID-A === UUID-B**  ✅ — confirmed identical. An operator can now grep
  server logs using the UUID returned in the response header.

Sent `SIGTERM` to the dev server afterward; graceful shutdown fired
(`Graceful shutdown initiated` → `Fastify closed`) and the process exited
cleanly. No lingering `tsx watch` / `node index.ts` process remained.

## Type check

Command: `pnpm exec tsc -b --force` (run from `apps/server`)

Output: clean, no errors (exit code 0).

## Commit

```
3a1ad80 fix(server): stop regenerating correlation id in onRequest hook
```

1 file changed: `apps/server/src/index.ts` (2 deletions, 9 insertions).
`shared/logger/index.ts` (Task 1) left unchanged, as instructed.

## Self-review

- No new test assertions added, per instructions (health tests already cover
  the 200 status; existing `logger.test.ts` unit test already covers
  `correlationIdMiddleware()` in isolation).
- No TODOs, no skipped tests, no placeholder mocks.
- Verified fix end-to-end (curl response header vs. server log), not just by
  reading the code.
- Confirmed no generated artifacts (`dist/`, `node_modules/`) were staged.
