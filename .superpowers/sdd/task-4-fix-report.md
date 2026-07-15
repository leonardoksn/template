# Task 4 Fix Report — Dockerfile distroless base image

## Scope

Single-line fix in `apps/server/Dockerfile`, line 9:

```diff
- FROM node:20-distroless
+ FROM gcr.io/distroless/nodejs20-debian12
```

No other lines were touched.

## Steps taken

1. Read `apps/server/Dockerfile` to confirm the exact current content of line 9.
2. Applied the edit via the Edit tool — verified only line 9 changed (`git diff` confirms a single-line diff).
3. Ran `docker build -f apps/server/Dockerfile -t server:latest .` from the repo root.

## Build result

The build does **not** complete successfully, but the failure is unrelated to the
line 9 change and occurs entirely in the earlier `builder` stage (`FROM node:20-alpine`).

- The corrected runtime stage image reference resolved correctly:
  `resolve gcr.io/distroless/nodejs20-debian12:latest@sha256:6fe218d... done`
  and layer pulls began — confirming the URI is valid and reachable (unlike
  the previous `node:20-distroless`, which is not a real image reference).
- The build stops before ever reaching the corrected stage, because the
  `builder` stage fails at:
  ```
  RUN npm install -g pnpm && pnpm install --frozen-lockfile
  ```
  Cause: this installs the latest global pnpm (11.9.0), which requires
  Node.js >= 22.13. The builder stage uses `node:20-alpine`, and pnpm 11.9
  throws `ERR_UNKNOWN_BUILTIN_MODULE: No such built-in module: node:sqlite`
  under Node 20.

This is a pre-existing defect in the builder stage, unrelated to the
distroless base image fix, and out of scope per the fix instructions
("That's the only change. Rest of file stays identical."). It was not
introduced or touched by this change — it affects the builder stage
regardless of which runtime base image is used downstream.

## Commit

`fix(server): use correct distroless image uri` — see commit hash returned
alongside this report.

## Outcome

- Line 9 fix: DONE, verified correct (image URI resolves).
- Full `docker build` end-to-end: blocked by a separate, pre-existing
  pnpm/Node-version incompatibility in the builder stage — out of scope for
  this fix task.
