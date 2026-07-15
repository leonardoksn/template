# Task 4: Refactor Server Dockerfile — Report

## Status: DONE_WITH_CONCERNS

## What was done

`apps/server/Dockerfile` was overwritten with the exact multi-stage distroless
content specified in the task (verbatim, no deviation).

Previous content (single-stage, `node:24-slim`, installs whole workspace
including devDependencies into the runtime image) was replaced with a
builder + runtime split as instructed.

## Validation performed

```
docker build -f apps/server/Dockerfile -t server:latest .
```

Result: **build fails**. Root cause is in the specified Dockerfile content
itself, not in the writing of the file:

### 1. Final stage base image does not exist

```
FROM node:20-distroless
```

`node:20-distroless` is not a published tag on Docker Hub / `docker.io`.
Docker reports:

```
ERROR: docker.io/library/node:20-distroless: not found
```

There is no official `node:*-distroless` tag under the `library/node`
Docker Hub namespace. The closest real equivalent is Google's separately
hosted distroless project, e.g. `gcr.io/distroless/nodejs20-debian12`
(different registry, different repo name, and it ships only a Node runtime
— no npm/pnpm, no shell, which also affects how the HEALTHCHECK's `node -e`
probe and any `pnpm`-based CMD would need to be structured).

### 2. Builder stage: Node/pnpm version mismatch

Isolated the builder stage alone (`--target builder`) to confirm it was a
separate issue:

```
docker build -f apps/server/Dockerfile --target builder -t server:builder-test .
```

Fails during `pnpm install --frozen-lockfile`:

```
warn: This version of pnpm requires at least Node.js v22.13
warn: The current version of Node.js is v20.20.2
Error [ERR_UNKNOWN_BUILTIN_MODULE]: No such built-in module: node:sqlite
```

Root's `package.json` pins `"packageManager": "pnpm@11.9.0"`, which requires
Node.js >= 22.13. The specified builder image `node:20-alpine` only provides
Node 20.20.2, so pnpm itself crashes before installing any dependencies.

## Why this wasn't silently fixed

The task instructions were explicit: "Exact content to write" — I treated
that as a hard constraint (not my decision to make as implementer) and
wrote the Dockerfile verbatim rather than substituting a working base image
on my own judgment. Both defects are inherent to the given spec content,
not introduced by how I applied it.

## Suggested corrections (for planner/reviewer to decide, not applied)

- Builder stage: use `node:22-alpine` (or newer) to satisfy pnpm's engine
  requirement, matching the workspace's pinned `pnpm@11.9.0`.
- Runtime stage: either
  - use a real distroless image, e.g.
    `gcr.io/distroless/nodejs20-debian12` (and adjust HEALTHCHECK, since
    distroless images have no shell/`npm`/`pnpm` — only `node` is present,
    which the given HEALTHCHECK and CMD already assume), or
  - use `node:22-alpine` for both stages for a minimal-but-not-strictly-distroless
    image, consistent with the builder version fix above.

## Files changed

- `/home/leo/projects/template/apps/server/Dockerfile` (rewritten per exact
  spec)

## Commit

Committed as instructed (file matches exact specified content); build
failure is a pre-existing defect in the spec, documented above and in the
commit body for traceability.
